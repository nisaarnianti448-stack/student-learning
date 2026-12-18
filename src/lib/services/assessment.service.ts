import prisma from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import {
  calculateChapterMastery,
  calculateScore,
  determineNextChapterAction,
  isPosttestUnlocked,
  selectFormativeQuestions,
  updateIndicatorMasteryEMA,
} from "@/lib/engine";
import {
  advancePriorityChapterIfNeeded,
  getActiveFuzzyConfig,
  getSystemSettings,
  initializeLearningPathFromPretest,
  type DbClient,
} from "@/lib/services/learning-path.service";
import type { AssessmentType, SessionStatus } from "@/generated/prisma/client";

/**
 * DTO soal asesmen mahasiswa — SECARA EKSPLISIT membuang `correctOption` & `explanation`
 * (AGENTS.md Aturan B.2: Anti-Kebocoran Kunci Jawaban).
 */
export interface StudentAssessmentQuestionDTO {
  questionId: string;
  questionVersionId: string;
  code: string;
  chapterNumber: number;
  chapterCode: string;
  indicatorCode: string;
  fixedPosition: number;
  displayOrder: number;
  questionText: string;
  options: Record<string, string>;
  selectedOption: string | null;
  durationSec: number;
  openedAt: string | null;
}

export interface ActiveSessionPayload {
  sessionId: string;
  assessmentType: AssessmentType;
  status: SessionStatus;
  chapterCode: string | null;
  chapterTitle: string | null;
  targetIndicatorCode: string | null;
  formativeRound: number | null;
  formativePacket: number | null;
  startedAt: string;
  expiresAt: string;
  serverTime: string;
  totalQuestions: number;
  questions: StudentAssessmentQuestionDTO[];
}

export interface SaveProgressItemInput {
  questionId: string;
  selectedOption?: "A" | "B" | "C" | "D" | null;
  durationDeltaSec?: number;
  opened?: boolean;
}

export interface SubmitAssessmentOptions {
  isTimeoutAutoSubmit?: boolean;
  isPhaseCloseAutoSubmit?: boolean;
  pendingItems?: SaveProgressItemInput[];
}

export interface IndicatorMasteryDelta {
  indicatorId: string;
  indicatorCode: string;
  orderIndex: number;
  previousMastery: number;
  newMastery: number;
  updated: boolean;
}

export interface SubmitAssessmentResult {
  sessionId: string;
  assessmentType: AssessmentType;
  status: SessionStatus;
  score: number | null;
  correctCount: number | null;
  answeredCount: number;
  totalQuestions: number;
  submittedAt: string | null;
  chapterCode: string | null;
  chapterTitle: string | null;
  chapterMasteryBefore: number | null;
  chapterMasteryAfter: number | null;
  chapterStatus: string | null;
  indicatorDeltas: IndicatorMasteryDelta[];
  nextAction:
    | { type: "GO_DASHBOARD" }
    | { type: "PRETEST_LOCKED_TIMEOUT" }
    | { type: "START_FORMATIVE"; chapterCode: string; targetIndicatorCode: string; nextRound: number }
    | { type: "GO_RESULTS" };
}

/**
 * Mengambil payload sesi beserta daftar soal tanpa kunci/pembahasan,
 * terurut tetap (Pretest/Posttest: Bab 1 -> 6 lalu fixedPosition; Quiz/Formative: fixedPosition).
 */
async function loadSessionPayload(
  db: DbClient,
  sessionId: string
): Promise<ActiveSessionPayload> {
  const session = await db.assessmentSession.findUnique({
    where: { id: sessionId },
    include: {
      chapter: { select: { code: true, title: true } },
      targetIndicator: { select: { code: true } },
      responses: {
        include: {
          question: {
            include: {
              chapter: { select: { number: true, code: true } },
              indicator: { select: { code: true } },
            },
          },
          questionVersion: {
            select: {
              id: true,
              questionText: true,
              optionsJson: true,
              // SENGAJA TIDAK MEMILIH correctOption & explanation
            },
          },
        },
      },
    },
  });

  if (!session) {
    throw new AppError(404, "SESSION_NOT_FOUND", "Sesi asesmen tidak ditemukan.");
  }

  // Urutan tetap sesuai kisi-kisi (AGENTS.md B.1 — jangan pernah diacak)
  const sortedResponses = [...session.responses].sort((a, b) => {
    if (a.question.chapter.number !== b.question.chapter.number) {
      return a.question.chapter.number - b.question.chapter.number;
    }
    return a.question.fixedPosition - b.question.fixedPosition;
  });

  const questions: StudentAssessmentQuestionDTO[] = sortedResponses.map(
    (resp, idx) => ({
      questionId: resp.questionId,
      questionVersionId: resp.questionVersionId,
      code: resp.question.code,
      chapterNumber: resp.question.chapter.number,
      chapterCode: resp.question.chapter.code,
      indicatorCode: resp.question.indicator.code,
      fixedPosition: resp.question.fixedPosition,
      displayOrder: idx + 1,
      questionText: resp.questionVersion.questionText,
      options: resp.questionVersion.optionsJson as Record<string, string>,
      selectedOption: resp.selectedOption,
      durationSec: resp.durationSec,
      openedAt: resp.openedAt ? resp.openedAt.toISOString() : null,
    })
  );

  return {
    sessionId: session.id,
    assessmentType: session.assessmentType,
    status: session.status,
    chapterCode: session.chapter?.code ?? null,
    chapterTitle: session.chapter?.title ?? null,
    targetIndicatorCode: session.targetIndicator?.code ?? null,
    formativeRound: session.formativeRound,
    formativePacket: session.formativePacket,
    startedAt: session.startedAt.toISOString(),
    expiresAt: session.expiresAt.toISOString(),
    serverTime: new Date().toISOString(),
    totalQuestions: session.totalQuestions,
    questions,
  };
}

/**
 * Mencari QuestionVersion terbaru yang sesuai dengan `question.currentVersion`.
 */
function resolveCurrentVersion<
  T extends { id: string; currentVersion: string; versions: Array<{ id: string; version: string; createdAt: Date }> },
>(question: T): { id: string } {
  const exact = question.versions.find((v) => v.version === question.currentVersion);
  if (exact) return exact;
  const sorted = [...question.versions].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  );
  if (sorted.length === 0) {
    throw new AppError(
      500,
      "QUESTION_VERSION_MISSING",
      `Snapshot versi soal tidak ditemukan untuk questionId=${question.id}.`
    );
  }
  return sorted[0];
}

/**
 * Memulai sesi asesmen baru atau melanjutkan sesi `IN_PROGRESS` yang masih aktif.
 */
export async function startOrResumeAssessment(
  userId: string,
  input: {
    assessmentType: AssessmentType;
    chapterCode?: string;
  }
): Promise<ActiveSessionPayload> {
  const now = new Date();
  const settings = await getSystemSettings(prisma);

  // =========================================================================
  // 1. PRETEST
  // =========================================================================
  if (input.assessmentType === "PRETEST") {
    const submittedPretest = await prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "PRETEST", status: "SUBMITTED" },
    });
    if (submittedPretest) {
      throw new AppError(409, "ALREADY_SUBMITTED", "Anda sudah menyelesaikan Pretest.");
    }

    const existing = await prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "PRETEST" },
      orderBy: { startedAt: "desc" },
    });

    if (existing) {
      if (existing.status === "SUBMITTED") {
        throw new AppError(409, "ALREADY_SUBMITTED", "Anda sudah menyelesaikan Pretest.");
      }
      if (existing.status === "TIMEOUT_INCOMPLETE") {
        throw new AppError(
          423,
          "PRETEST_LOCKED_TIMEOUT",
          "Waktu Pretest Anda telah habis sebelum seluruh 36 soal terjawab. Hubungi Admin untuk membuka kembali sesi Pretest."
        );
      }
      if (existing.status === "IN_PROGRESS") {
        if (now >= existing.expiresAt) {
          const result = await submitAssessmentSession(userId, existing.id, {
            isTimeoutAutoSubmit: true,
          });
          if (result.status === "TIMEOUT_INCOMPLETE") {
            throw new AppError(
              423,
              "PRETEST_LOCKED_TIMEOUT",
              "Waktu Pretest telah habis sebelum seluruh soal terjawab. Hubungi Admin untuk membuka kembali sesi Pretest."
            );
          }
          throw new AppError(409, "ALREADY_SUBMITTED", "Pretest Anda sudah otomatis terkirim karena waktu habis.");
        }
        return loadSessionPayload(prisma, existing.id);
      }
    }

    const questions = await prisma.question.findMany({
      where: { assessmentType: "PRETEST", expertStatus: "LAYAK" },
      include: {
        chapter: { select: { number: true } },
        versions: { select: { id: true, version: true, createdAt: true } },
      },
      orderBy: [{ chapter: { number: "asc" } }, { fixedPosition: "asc" }],
    });

    if (questions.length === 0) {
      throw new AppError(
        422,
        "QUESTION_BANK_EMPTY",
        "Bank soal Pretest berstatus LAYAK belum tersedia di database."
      );
    }

    const expiresAt = new Date(now.getTime() + settings.pretestTimerSec * 1000);

    const createdSession = await prisma.$transaction(async (tx) => {
      // Serialisasi start sesi per user+type dengan advisory lock agar React StrictMode / double-click tidak membuat sesi ganda
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:PRETEST`}))`;

      const existingLocked = await tx.assessmentSession.findFirst({
        where: { userId, assessmentType: "PRETEST" },
        orderBy: { startedAt: "asc" },
      });
      if (existingLocked) {
        if (existingLocked.status === "SUBMITTED") {
          throw new AppError(409, "ALREADY_SUBMITTED", "Anda sudah menyelesaikan Pretest.");
        }
        if (existingLocked.status === "TIMEOUT_INCOMPLETE") {
          throw new AppError(
            423,
            "PRETEST_LOCKED_TIMEOUT",
            "Waktu Pretest Anda telah habis sebelum seluruh 36 soal terjawab. Hubungi Admin untuk membuka kembali sesi Pretest."
          );
        }
        if (existingLocked.status === "IN_PROGRESS") {
          return existingLocked;
        }
      }

      const sess = await tx.assessmentSession.create({
        data: {
          userId,
          assessmentType: "PRETEST",
          status: "IN_PROGRESS",
          startedAt: now,
          expiresAt,
          totalQuestions: questions.length,
        },
      });

      await tx.assessmentResponse.createMany({
        data: questions.map((q) => ({
          sessionId: sess.id,
          questionId: q.id,
          questionVersionId: resolveCurrentVersion(q).id,
          durationSec: 0,
        })),
      });

      return sess;
    });

    return loadSessionPayload(prisma, createdSession.id);
  }

  // =========================================================================
  // 2. POSTTEST
  // =========================================================================
  if (input.assessmentType === "POSTTEST") {
    const existing = await prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "POSTTEST" },
      orderBy: { startedAt: "desc" },
    });

    if (existing) {
      if (existing.status === "SUBMITTED") {
        throw new AppError(409, "ALREADY_SUBMITTED", "Anda sudah menyelesaikan Posttest.");
      }
      if (existing.status === "IN_PROGRESS") {
        if (now >= existing.expiresAt) {
          await submitAssessmentSession(userId, existing.id, {
            isTimeoutAutoSubmit: true,
          });
          throw new AppError(409, "ALREADY_SUBMITTED", "Posttest Anda sudah otomatis terkirim karena waktu habis.");
        }
        return loadSessionPayload(prisma, existing.id);
      }
    }

    const chapterProgresses = await prisma.chapterProgress.findMany({
      where: { userId },
      select: { status: true },
    });

    const unlocked = isPosttestUnlocked({
      chapterStatuses: chapterProgresses.map((c) => c.status),
      totalChaptersExpected: 6,
      posttestGlobalOpen: settings.posttestGlobalOpen,
      learningPhaseClosed: settings.learningPhaseClosed,
    });

    if (!unlocked) {
      throw new AppError(
        403,
        "POSTTEST_LOCKED",
        "Posttest belum terbuka. Selesaikan seluruh 6 bab terlebih dahulu atau tunggu Admin membuka Posttest."
      );
    }

    const questions = await prisma.question.findMany({
      where: { assessmentType: "POSTTEST", expertStatus: "LAYAK" },
      include: {
        chapter: { select: { number: true } },
        versions: { select: { id: true, version: true, createdAt: true } },
      },
      orderBy: [{ chapter: { number: "asc" } }, { fixedPosition: "asc" }],
    });

    if (questions.length === 0) {
      throw new AppError(
        422,
        "QUESTION_BANK_EMPTY",
        "Bank soal Posttest berstatus LAYAK belum tersedia di database."
      );
    }

    const expiresAt = new Date(now.getTime() + settings.posttestTimerSec * 1000);

    const createdSession = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:POSTTEST`}))`;

      const existingLocked = await tx.assessmentSession.findFirst({
        where: { userId, assessmentType: "POSTTEST" },
        orderBy: { startedAt: "asc" },
      });
      if (existingLocked) {
        if (existingLocked.status === "SUBMITTED") {
          throw new AppError(409, "ALREADY_SUBMITTED", "Anda sudah menyelesaikan Posttest.");
        }
        if (existingLocked.status === "IN_PROGRESS") {
          return existingLocked;
        }
      }

      const sess = await tx.assessmentSession.create({
        data: {
          userId,
          assessmentType: "POSTTEST",
          status: "IN_PROGRESS",
          startedAt: now,
          expiresAt,
          totalQuestions: questions.length,
        },
      });

      await tx.assessmentResponse.createMany({
        data: questions.map((q) => ({
          sessionId: sess.id,
          questionId: q.id,
          questionVersionId: resolveCurrentVersion(q).id,
          durationSec: 0,
        })),
      });

      return sess;
    });

    return loadSessionPayload(prisma, createdSession.id);
  }

  // =========================================================================
  // 3. QUIZ & FORMATIVE (Memerlukan chapterCode dan tahap belajar terbuka)
  // =========================================================================
  if (settings.learningPhaseClosed) {
    throw new AppError(
      409,
      "LEARNING_PHASE_CLOSED",
      "Tahap pembelajaran telah ditutup oleh Admin. Silakan mengerjakan Posttest."
    );
  }

  const normalizedCode = input.chapterCode?.trim().toUpperCase();
  if (!normalizedCode) {
    throw new AppError(400, "CHAPTER_CODE_REQUIRED", "Kode bab (mis. B1) wajib disertakan.");
  }

  const chapter = await prisma.chapter.findUnique({
    where: { code: normalizedCode },
    include: {
      indicators: { orderBy: { orderIndex: "asc" } },
    },
  });
  if (!chapter) {
    throw new AppError(404, "CHAPTER_NOT_FOUND", `Bab ${normalizedCode} tidak ditemukan.`);
  }

  const progress = await prisma.chapterProgress.findUnique({
    where: { userId_chapterId: { userId, chapterId: chapter.id } },
  });
  if (!progress) {
    throw new AppError(403, "PRETEST_REQUIRED", "Selesaikan Pretest terlebih dahulu.");
  }
  if (progress.status === "MENUNGGU") {
    throw new AppError(403, "CHAPTER_LOCKED", `Bab ${chapter.number} masih terkunci.`);
  }
  if (
    progress.status === "TUNTAS" ||
    progress.status === "SELESAI_PERLU_PENGUATAN" ||
    progress.status === "BELUM_SELESAI"
  ) {
    throw new AppError(409, "CHAPTER_ALREADY_FINISHED", `Bab ${chapter.number} sudah berakhir.`);
  }

  // ---- 3A. QUIZ ----
  if (input.assessmentType === "QUIZ") {
    if (progress.quizCompleted) {
      throw new AppError(409, "QUIZ_ALREADY_COMPLETED", `Kuis Bab ${chapter.number} sudah diselesaikan.`);
    }
    if (!progress.materialConfirmedAt) {
      throw new AppError(
        403,
        "MATERIAL_NOT_CONFIRMED",
        "Centang konfirmasi 'Saya telah mempelajari materi ini' terlebih dahulu sebelum memulai Kuis."
      );
    }

    const existingQuiz = await prisma.assessmentSession.findFirst({
      where: {
        userId,
        assessmentType: "QUIZ",
        chapterId: chapter.id,
        status: "IN_PROGRESS",
      },
      orderBy: { startedAt: "desc" },
    });

    if (existingQuiz) {
      if (now >= existingQuiz.expiresAt) {
        await submitAssessmentSession(userId, existingQuiz.id, {
          isTimeoutAutoSubmit: true,
        });
        throw new AppError(409, "ALREADY_SUBMITTED", "Sesi Kuis Anda telah berakhir dan otomatis tersubmit.");
      }
      return loadSessionPayload(prisma, existingQuiz.id);
    }

    const questions = await prisma.question.findMany({
      where: {
        assessmentType: "QUIZ",
        chapterId: chapter.id,
        expertStatus: "LAYAK",
      },
      include: {
        versions: { select: { id: true, version: true, createdAt: true } },
      },
      orderBy: { fixedPosition: "asc" },
    });

    if (questions.length === 0) {
      throw new AppError(
        422,
        "QUESTION_BANK_EMPTY",
        `Bank soal Kuis Bab ${chapter.number} berstatus LAYAK belum tersedia.`
      );
    }

    const expiresAt = new Date(now.getTime() + settings.quizTimerSec * 1000);

    const createdSession = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:QUIZ:${chapter.id}`}))`;

      const existingLocked = await tx.assessmentSession.findFirst({
        where: {
          userId,
          assessmentType: "QUIZ",
          chapterId: chapter.id,
          status: "IN_PROGRESS",
        },
      });
      if (existingLocked) return existingLocked;

      await tx.chapterProgress.update({
        where: { userId_chapterId: { userId, chapterId: chapter.id } },
        data: { status: "SEDANG_DIPELAJARI" },
      });

      const sess = await tx.assessmentSession.create({
        data: {
          userId,
          assessmentType: "QUIZ",
          chapterId: chapter.id,
          status: "IN_PROGRESS",
          startedAt: now,
          expiresAt,
          totalQuestions: questions.length,
        },
      });

      await tx.assessmentResponse.createMany({
        data: questions.map((q) => ({
          sessionId: sess.id,
          questionId: q.id,
          questionVersionId: resolveCurrentVersion(q).id,
          durationSec: 0,
        })),
      });

      return sess;
    });

    return loadSessionPayload(prisma, createdSession.id);
  }

  // ---- 3B. FORMATIVE ----
  if (!progress.quizCompleted) {
    throw new AppError(
      403,
      "QUIZ_REQUIRED",
      "Selesaikan Kuis Bab terlebih dahulu sebelum mengikuti Asesmen Formatif Adaptif."
    );
  }

  const existingFormative = await prisma.assessmentSession.findFirst({
    where: {
      userId,
      assessmentType: "FORMATIVE",
      chapterId: chapter.id,
      status: "IN_PROGRESS",
    },
    orderBy: { startedAt: "desc" },
  });

  if (existingFormative) {
    if (now >= existingFormative.expiresAt) {
      await submitAssessmentSession(userId, existingFormative.id, {
        isTimeoutAutoSubmit: true,
      });
      throw new AppError(
        409,
        "ALREADY_SUBMITTED",
        "Sesi Formatif sebelumnya telah berakhir dan otomatis tersubmit. Muat ulang untuk melihat status terbaru."
      );
    }
    return loadSessionPayload(prisma, existingFormative.id);
  }

  const [activeFuzzy, indicatorMasteries, prevFormativeSessions, prevResponses] =
    await Promise.all([
      getActiveFuzzyConfig(prisma),
      prisma.indicatorMastery.findMany({
        where: {
          userId,
          indicatorId: { in: chapter.indicators.map((i) => i.id) },
        },
      }),
      prisma.assessmentSession.findMany({
        where: {
          userId,
          assessmentType: "FORMATIVE",
          chapterId: chapter.id,
        },
        select: { targetIndicatorId: true, formativePacket: true },
      }),
      prisma.assessmentResponse.findMany({
        where: {
          session: {
            userId,
            assessmentType: "FORMATIVE",
          },
        },
        select: { questionId: true },
      }),
    ]);

  const masteryMap = new Map(
    indicatorMasteries.map((im) => [im.indicatorId, im.masteryValue])
  );

  const actionDecision = determineNextChapterAction({
    quizCompleted: progress.quizCompleted,
    chapterMastery: progress.masteryValue,
    indicators: chapter.indicators.map((ind) => ({
      indicatorId: ind.id,
      indicatorCode: ind.code,
      orderIndex: ind.orderIndex,
      masteryValue: masteryMap.get(ind.id) ?? 0,
    })),
    formativeRoundsCompleted: progress.formativeRoundsCompleted,
    maxFormativeRounds: activeFuzzy.config.thresholds.maxFormativeRounds,
    threshold: activeFuzzy.config.thresholds.masteryThreshold,
  });

  if (actionDecision.action !== "START_FORMATIVE") {
    throw new AppError(
      409,
      "FORMATIVE_NOT_REQUIRED",
      "Bab ini tidak lagi memerlukan Asesmen Formatif Adaptif."
    );
  }

  const targetIndicator = actionDecision.targetIndicator;
  const usedPackets = new Set<number>(
    prevFormativeSessions
      .filter(
        (s) =>
          s.targetIndicatorId === targetIndicator.indicatorId &&
          s.formativePacket !== null
      )
      .map((s) => s.formativePacket!)
  );

  const candidateQuestions = await prisma.question.findMany({
    where: {
      assessmentType: "FORMATIVE",
      indicatorId: targetIndicator.indicatorId,
    },
    include: {
      versions: { select: { id: true, version: true, createdAt: true } },
    },
  });

  const selection = selectFormativeQuestions({
    candidates: candidateQuestions,
    targetIndicatorId: targetIndicator.indicatorId,
    answeredQuestionIds: new Set(prevResponses.map((r) => r.questionId)),
    usedPacketsForIndicator: usedPackets,
    requiredCount: 5,
  });

  if (selection.status === "STOK_TIDAK_MEMADAI") {
    throw new AppError(
      422,
      "STOK_TIDAK_MEMADAI",
      `Stok butir soal formatif LAYAK untuk indikator ${targetIndicator.indicatorCode} tidak mencukupi (${selection.availableCount}/${selection.requiredCount}). Hubungi Admin.`
    );
  }

  const expiresAt = new Date(now.getTime() + settings.formativeTimerSec * 1000);

  const createdSession = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${userId}:FORMATIVE:${chapter.id}`}))`;

    const existingLocked = await tx.assessmentSession.findFirst({
      where: {
        userId,
        assessmentType: "FORMATIVE",
        chapterId: chapter.id,
        status: "IN_PROGRESS",
      },
    });
    if (existingLocked) return existingLocked;

    const sess = await tx.assessmentSession.create({
      data: {
        userId,
        assessmentType: "FORMATIVE",
        chapterId: chapter.id,
        targetIndicatorId: targetIndicator.indicatorId,
        formativeRound: actionDecision.nextFormativeRound,
        formativePacket: selection.packetUsed,
        status: "IN_PROGRESS",
        startedAt: now,
        expiresAt,
        totalQuestions: selection.questions.length,
      },
    });

    await tx.assessmentResponse.createMany({
      data: selection.questions.map((q) => ({
        sessionId: sess.id,
        questionId: q.id,
        questionVersionId: resolveCurrentVersion(q).id,
        durationSec: 0,
      })),
    });

    return sess;
  });

  return loadSessionPayload(prisma, createdSession.id);
}

/**
 * Helper internal untuk menerapkan perubahan jawaban & durasi akumulatif pada sesi aktif.
 */
async function applyProgressItems(
  tx: DbClient,
  sessionId: string,
  items: readonly SaveProgressItemInput[],
  now: Date
) {
  if (items.length === 0) return;

  const existingResponses = await tx.assessmentResponse.findMany({
    where: {
      sessionId,
      questionId: { in: items.map((i) => i.questionId) },
    },
    select: {
      id: true,
      questionId: true,
      openedAt: true,
    },
  });

  const existingByQuestionId = new Map(
    existingResponses.map((r) => [r.questionId, r])
  );

  for (const item of items) {
    const existing = existingByQuestionId.get(item.questionId);
    if (!existing) continue;

    // Batasi delta per-request agar tidak terjadi anomali lonjakan timer klien
    const rawDelta = item.durationDeltaSec ?? 0;
    const safeDelta = Number.isFinite(rawDelta)
      ? Math.max(0, Math.min(Math.round(rawDelta), 600))
      : 0;

    const shouldMarkOpened =
      existing.openedAt === null &&
      (item.opened === true ||
        item.selectedOption !== undefined ||
        safeDelta > 0);

    await tx.assessmentResponse.update({
      where: { id: existing.id },
      data: {
        ...(item.selectedOption !== undefined
          ? { selectedOption: item.selectedOption }
          : {}),
        ...(safeDelta > 0 ? { durationSec: { increment: safeDelta } } : {}),
        ...(shouldMarkOpened ? { openedAt: now } : {}),
      },
    });
  }
}

/**
 * Smart Auto-Save (`PATCH` / `POST` via sendBeacon `/api/assessments/[sessionId]/save`):
 * Menyimpan jawaban & akumulasi durationSec per butir tanpa polling berat.
 */
export async function saveAssessmentProgress(
  userId: string,
  sessionId: string,
  items: readonly SaveProgressItemInput[]
) {
  const now = new Date();
  const session = await prisma.assessmentSession.findFirst({
    where: { id: sessionId, userId },
    select: { id: true, status: true, expiresAt: true },
  });

  if (!session) {
    throw new AppError(404, "SESSION_NOT_FOUND", "Sesi asesmen tidak ditemukan.");
  }

  if (session.status !== "IN_PROGRESS") {
    throw new AppError(
      409,
      "SESSION_NOT_ACTIVE",
      "Sesi asesmen sudah tidak aktif sehingga jawaban tidak dapat diubah."
    );
  }

  // Beri toleransi 10 detik untuk sendBeacon/auto-save terakhir di detik 00:00
  if (now.getTime() > session.expiresAt.getTime() + 10_000) {
    throw new AppError(
      409,
      "SESSION_EXPIRED",
      "Waktu pengerjaan sesi telah habis."
    );
  }

  await prisma.$transaction(async (tx) => {
    await applyProgressItems(tx, sessionId, items, now);
  });

  return {
    sessionId,
    savedItemsCount: items.length,
    savedAt: now.toISOString(),
    serverTime: now.toISOString(),
  };
}

/**
 * Membentuk respons idempoten apabila sesi sudah pernah disubmit oleh request paralel sebelumnya.
 */
async function buildExistingSubmitResult(
  tx: DbClient,
  sessionId: string
): Promise<SubmitAssessmentResult> {
  const session = await tx.assessmentSession.findUnique({
    where: { id: sessionId },
    include: {
      chapter: { select: { id: true, code: true, title: true } },
      responses: { select: { selectedOption: true } },
    },
  });

  if (!session) {
    throw new AppError(404, "SESSION_NOT_FOUND", "Sesi asesmen tidak ditemukan.");
  }

  const answeredCount = session.responses.filter(
    (r) => r.selectedOption !== null
  ).length;

  let chapterStatus: string | null = null;
  let chapterMasteryAfter: number | null = null;
  if (session.chapterId) {
    const cp = await tx.chapterProgress.findUnique({
      where: {
        userId_chapterId: {
          userId: session.userId,
          chapterId: session.chapterId,
        },
      },
    });
    chapterStatus = cp?.status ?? null;
    chapterMasteryAfter = cp?.masteryValue ?? null;
  }

  let nextAction: SubmitAssessmentResult["nextAction"] = { type: "GO_DASHBOARD" };
  if (session.status === "TIMEOUT_INCOMPLETE") {
    nextAction = { type: "PRETEST_LOCKED_TIMEOUT" };
  } else if (session.assessmentType === "POSTTEST") {
    nextAction = { type: "GO_RESULTS" };
  }

  return {
    sessionId: session.id,
    assessmentType: session.assessmentType,
    status: session.status,
    score: session.score,
    correctCount: session.correctCount,
    answeredCount,
    totalQuestions: session.totalQuestions,
    submittedAt: session.submittedAt ? session.submittedAt.toISOString() : null,
    chapterCode: session.chapter?.code ?? null,
    chapterTitle: session.chapter?.title ?? null,
    chapterMasteryBefore: null,
    chapterMasteryAfter,
    chapterStatus,
    indicatorDeltas: [],
    nextAction,
  };
}

/**
 * Atomic Submit (`POST /api/assessments/[sessionId]/submit`) — AGENTS.md Aturan B.4:
 * Menggunakan prisma.$transaction + atomic conditional update (`where: { id, userId, status: 'IN_PROGRESS' }`)
 * untuk mencegah double submit / race condition.
 */
export async function submitAssessmentSession(
  userId: string,
  sessionId: string,
  options: SubmitAssessmentOptions = {}
): Promise<SubmitAssessmentResult> {
  const now = new Date();

  return prisma.$transaction(
    async (tx) => {
    const session = await tx.assessmentSession.findFirst({
      where: { id: sessionId, userId },
      include: {
        chapter: {
          include: {
            indicators: { orderBy: { orderIndex: "asc" } },
          },
        },
        targetIndicator: { select: { id: true, code: true } },
      },
    });

    if (!session) {
      throw new AppError(404, "SESSION_NOT_FOUND", "Sesi asesmen tidak ditemukan.");
    }

    if (session.status !== "IN_PROGRESS") {
      return buildExistingSubmitResult(tx, sessionId);
    }

    // Simpan perubahan pending terakhir (mis. durasi soal terakhir) sebelum mengunci sesi
    if (options.pendingItems && options.pendingItems.length > 0) {
      await applyProgressItems(tx, sessionId, options.pendingItems, now);
    }

    const responses = await tx.assessmentResponse.findMany({
      where: { sessionId },
      include: {
        question: {
          select: {
            id: true,
            chapterId: true,
            indicatorId: true,
          },
        },
        questionVersion: {
          select: {
            correctOption: true,
          },
        },
      },
    });

    const answeredCount = responses.filter(
      (r) => r.selectedOption !== null
    ).length;
    const isTimerExpired = now.getTime() >= session.expiresAt.getTime();
    const isAutoSubmit =
      options.isTimeoutAutoSubmit === true ||
      options.isPhaseCloseAutoSubmit === true ||
      isTimerExpired;

    if (!isAutoSubmit && answeredCount < session.totalQuestions) {
      throw new AppError(
        400,
        "INCOMPLETE_ANSWERS",
        `Masih ada ${session.totalQuestions - answeredCount} soal yang belum dijawab. Lengkapi seluruh soal sebelum mengirim.`
      );
    }

    let targetStatus: SessionStatus = "SUBMITTED";
    if (options.isPhaseCloseAutoSubmit) {
      targetStatus = "AUTO_SUBMITTED_PHASE_CLOSED";
    } else if (
      session.assessmentType === "PRETEST" &&
      answeredCount < session.totalQuestions
    ) {
      targetStatus = "TIMEOUT_INCOMPLETE";
    }

    // ATOMIC CONDITIONAL UPDATE (Anti Double Submit)
    const updated = await tx.assessmentSession.updateMany({
      where: { id: sessionId, userId, status: "IN_PROGRESS" },
      data: {
        status: targetStatus,
        submittedAt: now,
      },
    });

    if (updated.count === 0) {
      return buildExistingSubmitResult(tx, sessionId);
    }

    // Jika Pretest kehabisan waktu sebelum 36 soal lengkap -> kunci hingga dibuka ulang Admin
    if (targetStatus === "TIMEOUT_INCOMPLETE") {
      return {
        sessionId: session.id,
        assessmentType: session.assessmentType,
        status: "TIMEOUT_INCOMPLETE",
        score: null,
        correctCount: null,
        answeredCount,
        totalQuestions: session.totalQuestions,
        submittedAt: now.toISOString(),
        chapterCode: null,
        chapterTitle: null,
        chapterMasteryBefore: null,
        chapterMasteryAfter: null,
        chapterStatus: null,
        indicatorDeltas: [],
        nextAction: { type: "PRETEST_LOCKED_TIMEOUT" },
      };
    }

    // Penilaian server-side berdasarkan snapshot QuestionVersion.correctOption
    let correctCount = 0;
    for (const resp of responses) {
      const isCorrect =
        resp.selectedOption !== null &&
        resp.selectedOption.toUpperCase() ===
          resp.questionVersion.correctOption.toUpperCase();
      if (isCorrect) correctCount++;

      await tx.assessmentResponse.update({
        where: { id: resp.id },
        data: { isCorrect },
      });
    }

    const score =
      session.totalQuestions > 0
        ? calculateScore(correctCount, session.totalQuestions)
        : 0;

    await tx.assessmentSession.update({
      where: { id: sessionId },
      data: { score, correctCount },
    });

    // =========================================================================
    // POST-SUBMIT DOMAIN LOGIC PER JENIS ASESMEN
    // =========================================================================
    if (session.assessmentType === "PRETEST") {
      await initializeLearningPathFromPretest(tx, userId, sessionId);

      return {
        sessionId: session.id,
        assessmentType: "PRETEST",
        status: targetStatus,
        score,
        correctCount,
        answeredCount,
        totalQuestions: session.totalQuestions,
        submittedAt: now.toISOString(),
        chapterCode: null,
        chapterTitle: null,
        chapterMasteryBefore: null,
        chapterMasteryAfter: null,
        chapterStatus: null,
        indicatorDeltas: [],
        nextAction: { type: "GO_DASHBOARD" },
      };
    }

    if (session.assessmentType === "POSTTEST") {
      // PRD 4.5: Posttest tidak memicu Fuzzy baru dan tidak mengubah mastery/jalur belajar
      return {
        sessionId: session.id,
        assessmentType: "POSTTEST",
        status: targetStatus,
        score,
        correctCount,
        answeredCount,
        totalQuestions: session.totalQuestions,
        submittedAt: now.toISOString(),
        chapterCode: null,
        chapterTitle: null,
        chapterMasteryBefore: null,
        chapterMasteryAfter: null,
        chapterStatus: null,
        indicatorDeltas: [],
        nextAction: { type: "GO_RESULTS" },
      };
    }

    // QUIZ atau FORMATIVE (selalu terikat pada chapter)
    if (!session.chapterId || !session.chapter) {
      throw new AppError(500, "CHAPTER_CONTEXT_MISSING", "Sesi tidak memiliki referensi bab.");
    }

    const chapter = session.chapter;
    const [activeFuzzy, chapterProgress, existingIndMasteries] = await Promise.all([
      getActiveFuzzyConfig(tx),
      tx.chapterProgress.findUnique({
        where: { userId_chapterId: { userId, chapterId: chapter.id } },
      }),
      tx.indicatorMastery.findMany({
        where: {
          userId,
          indicatorId: { in: chapter.indicators.map((i) => i.id) },
        },
      }),
    ]);

    if (!chapterProgress) {
      throw new AppError(500, "CHAPTER_PROGRESS_MISSING", "Progres bab tidak ditemukan.");
    }

    const prevMasteryMap = new Map(
      existingIndMasteries.map((im) => [im.indicatorId, im.masteryValue])
    );
    const chapterMasteryBefore = chapterProgress.masteryValue;
    const emaWeights = activeFuzzy.config.emaWeights;
    const indicatorDeltas: IndicatorMasteryDelta[] = [];

    if (session.assessmentType === "QUIZ") {
      // Hitung skor per indikator dari 6 soal kuis (2 soal/indikator)
      const byInd = new Map<string, { correct: number; total: number }>();
      for (const resp of responses) {
        const isCorrect =
          resp.selectedOption !== null &&
          resp.selectedOption.toUpperCase() ===
            resp.questionVersion.correctOption.toUpperCase();
        const stat = byInd.get(resp.question.indicatorId) ?? { correct: 0, total: 0 };
        stat.total += 1;
        if (isCorrect) stat.correct += 1;
        byInd.set(resp.question.indicatorId, stat);
      }

      const newIndicatorMasteries: number[] = [];

      for (const ind of chapter.indicators) {
        const prev = prevMasteryMap.get(ind.id) ?? 0;
        const stat = byInd.get(ind.id) ?? { correct: 0, total: 0 };
        const latestIndScore =
          stat.total > 0 ? calculateScore(stat.correct, stat.total) : 0;
        const updatedVal = updateIndicatorMasteryEMA(prev, latestIndScore, emaWeights);
        newIndicatorMasteries.push(updatedVal);

        await tx.indicatorMastery.upsert({
          where: { userId_indicatorId: { userId, indicatorId: ind.id } },
          update: { masteryValue: updatedVal },
          create: { userId, indicatorId: ind.id, masteryValue: updatedVal },
        });

        await tx.masteryHistory.create({
          data: {
            userId,
            chapterId: chapter.id,
            indicatorId: ind.id,
            sourceSessionId: sessionId,
            stage: "QUIZ",
            previousValue: prev,
            newValue: updatedVal,
          },
        });

        indicatorDeltas.push({
          indicatorId: ind.id,
          indicatorCode: ind.code,
          orderIndex: ind.orderIndex,
          previousMastery: prev,
          newMastery: updatedVal,
          updated: true,
        });
      }

      const chapterMasteryAfter = calculateChapterMastery(newIndicatorMasteries);

      await tx.masteryHistory.create({
        data: {
          userId,
          chapterId: chapter.id,
          indicatorId: null,
          sourceSessionId: sessionId,
          stage: "QUIZ",
          previousValue: chapterMasteryBefore,
          newValue: chapterMasteryAfter,
        },
      });

      const decision = determineNextChapterAction({
        quizCompleted: true,
        chapterMastery: chapterMasteryAfter,
        indicators: indicatorDeltas.map((d) => ({
          indicatorId: d.indicatorId,
          indicatorCode: d.indicatorCode,
          orderIndex: d.orderIndex,
          masteryValue: d.newMastery,
        })),
        formativeRoundsCompleted: chapterProgress.formativeRoundsCompleted,
        maxFormativeRounds: activeFuzzy.config.thresholds.maxFormativeRounds,
        threshold: activeFuzzy.config.thresholds.masteryThreshold,
      });

      const finalChapterStatus = options.isPhaseCloseAutoSubmit
        ? "BELUM_SELESAI"
        : decision.nextStatus;

      await tx.chapterProgress.update({
        where: { userId_chapterId: { userId, chapterId: chapter.id } },
        data: {
          masteryValue: chapterMasteryAfter,
          quizCompleted: true,
          status: finalChapterStatus,
        },
      });

      if (finalChapterStatus === "TUNTAS") {
        await advancePriorityChapterIfNeeded(tx, userId);
      }

      return {
        sessionId: session.id,
        assessmentType: "QUIZ",
        status: targetStatus,
        score,
        correctCount,
        answeredCount,
        totalQuestions: session.totalQuestions,
        submittedAt: now.toISOString(),
        chapterCode: chapter.code,
        chapterTitle: chapter.title,
        chapterMasteryBefore,
        chapterMasteryAfter,
        chapterStatus: finalChapterStatus,
        indicatorDeltas,
        nextAction:
          !options.isPhaseCloseAutoSubmit && decision.action === "START_FORMATIVE"
            ? {
                type: "START_FORMATIVE",
                chapterCode: chapter.code,
                targetIndicatorCode: decision.targetIndicator.indicatorCode,
                nextRound: decision.nextFormativeRound,
              }
            : { type: "GO_DASHBOARD" },
      };
    }

    // ---- FORMATIVE: hanya indikator sasaran yang diperbarui EMA ----
    const targetIndicatorId = session.targetIndicatorId;
    if (!targetIndicatorId) {
      throw new AppError(500, "TARGET_INDICATOR_MISSING", "Sesi formatif tidak memiliki indikator sasaran.");
    }

    const roundNumber = session.formativeRound ?? chapterProgress.formativeRoundsCompleted + 1;
    const masteryStage = roundNumber === 1 ? "FORMATIVE_1" : "FORMATIVE_2";
    const newIndicatorMasteries: number[] = [];

    for (const ind of chapter.indicators) {
      const prev = prevMasteryMap.get(ind.id) ?? 0;
      if (ind.id === targetIndicatorId) {
        const updatedVal = updateIndicatorMasteryEMA(prev, score, emaWeights);
        newIndicatorMasteries.push(updatedVal);

        await tx.indicatorMastery.upsert({
          where: { userId_indicatorId: { userId, indicatorId: ind.id } },
          update: { masteryValue: updatedVal },
          create: { userId, indicatorId: ind.id, masteryValue: updatedVal },
        });

        await tx.masteryHistory.create({
          data: {
            userId,
            chapterId: chapter.id,
            indicatorId: ind.id,
            sourceSessionId: sessionId,
            stage: masteryStage,
            previousValue: prev,
            newValue: updatedVal,
          },
        });

        indicatorDeltas.push({
          indicatorId: ind.id,
          indicatorCode: ind.code,
          orderIndex: ind.orderIndex,
          previousMastery: prev,
          newMastery: updatedVal,
          updated: true,
        });
      } else {
        newIndicatorMasteries.push(prev);
        indicatorDeltas.push({
          indicatorId: ind.id,
          indicatorCode: ind.code,
          orderIndex: ind.orderIndex,
          previousMastery: prev,
          newMastery: prev,
          updated: false,
        });
      }
    }

    const chapterMasteryAfter = calculateChapterMastery(newIndicatorMasteries);
    const updatedRoundsCompleted = chapterProgress.formativeRoundsCompleted + 1;

    await tx.masteryHistory.create({
      data: {
        userId,
        chapterId: chapter.id,
        indicatorId: null,
        sourceSessionId: sessionId,
        stage: masteryStage,
        previousValue: chapterMasteryBefore,
        newValue: chapterMasteryAfter,
      },
    });

    const decision = determineNextChapterAction({
      quizCompleted: true,
      chapterMastery: chapterMasteryAfter,
      indicators: indicatorDeltas.map((d) => ({
        indicatorId: d.indicatorId,
        indicatorCode: d.indicatorCode,
        orderIndex: d.orderIndex,
        masteryValue: d.newMastery,
      })),
      formativeRoundsCompleted: updatedRoundsCompleted,
      maxFormativeRounds: activeFuzzy.config.thresholds.maxFormativeRounds,
      threshold: activeFuzzy.config.thresholds.masteryThreshold,
    });

    const finalChapterStatus = options.isPhaseCloseAutoSubmit
      ? "BELUM_SELESAI"
      : decision.nextStatus;

    await tx.chapterProgress.update({
      where: { userId_chapterId: { userId, chapterId: chapter.id } },
      data: {
        masteryValue: chapterMasteryAfter,
        formativeRoundsCompleted: updatedRoundsCompleted,
        status: finalChapterStatus,
      },
    });

    if (
      finalChapterStatus === "TUNTAS" ||
      finalChapterStatus === "SELESAI_PERLU_PENGUATAN"
    ) {
      await advancePriorityChapterIfNeeded(tx, userId);
    }

    return {
      sessionId: session.id,
      assessmentType: "FORMATIVE",
      status: targetStatus,
      score,
      correctCount,
      answeredCount,
      totalQuestions: session.totalQuestions,
      submittedAt: now.toISOString(),
      chapterCode: chapter.code,
      chapterTitle: chapter.title,
      chapterMasteryBefore,
      chapterMasteryAfter,
      chapterStatus: finalChapterStatus,
      indicatorDeltas,
      nextAction:
        !options.isPhaseCloseAutoSubmit && decision.action === "START_FORMATIVE"
          ? {
              type: "START_FORMATIVE",
              chapterCode: chapter.code,
              targetIndicatorCode: decision.targetIndicator.indicatorCode,
              nextRound: decision.nextFormativeRound,
            }
          : { type: "GO_DASHBOARD" },
    };
    },
    { maxWait: 10_000, timeout: 20_000 }
  );
}
