import prisma from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import {
  DEFAULT_FUZZY_CONFIG_V1,
  calculateChapterMastery,
  calculateErrorAttemptBurden,
  calculateInitialIndicatorMastery,
  calculateScoreDiff,
  calculateTimeBurdenFromItems,
  isPosttestUnlocked,
  rankEligibleChapters,
  runFuzzyMamdani,
  selectPriorityChapter,
  type FuzzyEngineConfig,
  type FuzzyMembershipParams,
  type FuzzyRule,
  type FuzzyThresholds,
  type EmaWeights,
} from "@/lib/engine";
import type { Prisma } from "@/generated/prisma/client";

export type DbClient = Prisma.TransactionClient | typeof prisma;

export interface ActiveFuzzyConfigRecord {
  id: string;
  config: FuzzyEngineConfig;
}

/**
 * Mengambil konfigurasi Fuzzy aktif dari database dan memetakannya ke FuzzyEngineConfig.
 */
export async function getActiveFuzzyConfig(
  db: DbClient = prisma
): Promise<ActiveFuzzyConfigRecord> {
  const row =
    (await db.fuzzyConfigVersion.findFirst({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
    })) ??
    (await db.fuzzyConfigVersion.findFirst({
      orderBy: { createdAt: "desc" },
    }));

  if (!row) {
    throw new AppError(
      500,
      "FUZZY_CONFIG_MISSING",
      "Konfigurasi Fuzzy Mamdani belum tersedia di database. Jalankan seeding terlebih dahulu."
    );
  }

  const membershipParams =
    (row.membershipParamsJson as unknown as FuzzyMembershipParams) ??
    DEFAULT_FUZZY_CONFIG_V1.membershipParams;
  const rules =
    (row.rulesJson as unknown as FuzzyRule[]) ?? DEFAULT_FUZZY_CONFIG_V1.rules;
  const thresholds = {
    ...DEFAULT_FUZZY_CONFIG_V1.thresholds,
    ...((row.thresholdsJson as unknown as Partial<FuzzyThresholds>) ?? {}),
  };
  const emaWeights = {
    ...DEFAULT_FUZZY_CONFIG_V1.emaWeights,
    ...((row.emaWeightsJson as unknown as Partial<EmaWeights>) ?? {}),
  };

  return {
    id: row.id,
    config: {
      version: row.version,
      membershipParams,
      rules,
      thresholds,
      emaWeights,
    },
  };
}

/**
 * Mengambil pengaturan sistem global (singleton id = 1) dengan fallback default aman.
 */
export async function getSystemSettings(db: DbClient = prisma) {
  const setting = await db.systemSetting.findUnique({ where: { id: 1 } });
  return (
    setting ?? {
      id: 1,
      learningPhaseClosed: false,
      posttestGlobalOpen: false,
      pretestTimerSec: 3600,
      quizTimerSec: 600,
      formativeTimerSec: 600,
      posttestTimerSec: 3600,
      updatedById: null,
      updatedAt: new Date(),
    }
  );
}

/**
 * Menjalankan inferensi Fuzzy Mamdani TEPAT 1 KALI sebelum mahasiswa mempelajari bab prioritas.
 * Idempoten berkat unique constraint (userId, chapterId) pada FuzzyRecommendationLog.
 */
export async function ensureFuzzyRecommendationForChapter(
  tx: DbClient,
  userId: string,
  chapterId: string
) {
  const existing = await tx.fuzzyRecommendationLog.findUnique({
    where: { userId_chapterId: { userId, chapterId } },
  });
  if (existing) {
    return existing;
  }

  const [chapterProgress, pretestSession, activeFuzzy] = await Promise.all([
    tx.chapterProgress.findUnique({
      where: { userId_chapterId: { userId, chapterId } },
    }),
    tx.assessmentSession.findFirst({
      where: {
        userId,
        assessmentType: "PRETEST",
        status: "SUBMITTED",
      },
      orderBy: { submittedAt: "desc" },
    }),
    getActiveFuzzyConfig(tx),
  ]);

  if (!chapterProgress || !pretestSession) {
    throw new AppError(
      400,
      "PRETEST_REQUIRED",
      "Data Pretest atau progres bab belum tersedia untuk inferensi Fuzzy."
    );
  }

  const chapterResponses = await tx.assessmentResponse.findMany({
    where: {
      sessionId: pretestSession.id,
      question: { chapterId },
    },
    include: {
      question: {
        select: {
          category: true,
          referenceTimeSec: true,
        },
      },
    },
  });

  const tbResult = calculateTimeBurdenFromItems(
    chapterResponses.map((r) => ({
      durationSec: r.durationSec,
      referenceTimeSec: r.question.referenceTimeSec,
      opened: r.openedAt !== null,
    })),
    activeFuzzy.config.thresholds.timeBurdenClampMax
  );

  let kiTotal = 0;
  let kiErrors = 0;
  let ppTotal = 0;
  let ppErrors = 0;
  let allAnswersGraded = chapterResponses.length > 0;

  for (const resp of chapterResponses) {
    if (resp.isCorrect === null) {
      allAnswersGraded = false;
    }
    if (resp.question.category === "KONSEP_INTERPRETASI") {
      kiTotal++;
      if (resp.isCorrect === false) kiErrors++;
    } else {
      ppTotal++;
      if (resp.isCorrect === false) ppErrors++;
    }
  }

  const eabResult = calculateErrorAttemptBurden({
    kiErrors: allAnswersGraded ? kiErrors : null,
    kiTotal,
    ppErrors: allAnswersGraded ? ppErrors : null,
    ppTotal,
    completedRounds: 0, // Evaluasi awal sebelum belajar bab (R_c = 0 => AT_n = 0)
    maxRounds: activeFuzzy.config.thresholds.maxFormativeRounds,
    isDataComplete: allAnswersGraded,
  });

  if (!tbResult.isValid || !eabResult.isValid || tbResult.tbActual === null || eabResult.eab === null) {
    const incompleteLog = await tx.fuzzyRecommendationLog.create({
      data: {
        userId,
        chapterId,
        sourceSessionId: pretestSession.id,
        configVersionId: activeFuzzy.id,
        masteryInput: chapterProgress.masteryValue,
        tbActual: tbResult.tbActual,
        tbClamped: tbResult.tbClamped,
        ceErrorPct: eabResult.ceErrorPct,
        peErrorPct: eabResult.peErrorPct,
        atBurden: eabResult.atBurden,
        eabInput: eabResult.eab,
        centroidOutput: null,
        recommendedPackage: null,
        status: "BELUM_TERSEDIA",
        traceJson: {
          reason: tbResult.invalidReason ?? eabResult.invalidReason ?? "Data masukan tidak lengkap.",
          tbResult,
          eabResult,
        } as unknown as Prisma.InputJsonValue,
      },
    });
    return incompleteLog;
  }

  const fuzzyResult = runFuzzyMamdani(
    {
      mastery: chapterProgress.masteryValue,
      timeBurdenActual: tbResult.tbActual,
      errorAttemptBurden: eabResult.eab,
    },
    activeFuzzy.config
  );

  const createdLog = await tx.fuzzyRecommendationLog.create({
    data: {
      userId,
      chapterId,
      sourceSessionId: pretestSession.id,
      configVersionId: activeFuzzy.id,
      masteryInput: chapterProgress.masteryValue,
      tbActual: tbResult.tbActual,
      tbClamped: tbResult.tbClamped,
      ceErrorPct: eabResult.ceErrorPct,
      peErrorPct: eabResult.peErrorPct,
      atBurden: eabResult.atBurden,
      eabInput: eabResult.eab,
      centroidOutput: fuzzyResult.centroidRaw,
      recommendedPackage: fuzzyResult.recommendedPackage,
      status: fuzzyResult.status,
      traceJson: fuzzyResult.trace as unknown as Prisma.InputJsonValue,
    },
  });

  if (fuzzyResult.recommendedPackage) {
    await tx.chapterProgress.update({
      where: { userId_chapterId: { userId, chapterId } },
      data: { recommendedPackageType: fuzzyResult.recommendedPackage },
    });
  }

  return createdLog;
}

/**
 * Menginisialisasi Learner Model (18 IndicatorMastery, 6 ChapterProgress, MasteryHistory)
 * segera setelah sesi Pretest selesai (SUBMITTED), lalu menentukan Bab Prioritas pertama
 * dan menjalankan inferensi Fuzzy Mamdani untuk bab tersebut.
 */
export async function initializeLearningPathFromPretest(
  tx: DbClient,
  userId: string,
  pretestSessionId: string
) {
  const [chapters, responses] = await Promise.all([
    tx.chapter.findMany({
      orderBy: { number: "asc" },
      include: {
        indicators: {
          orderBy: { orderIndex: "asc" },
        },
      },
    }),
    tx.assessmentResponse.findMany({
      where: { sessionId: pretestSessionId },
      include: {
        question: {
          select: {
            chapterId: true,
            indicatorId: true,
          },
        },
      },
    }),
  ]);

  const byIndicator = new Map<string, { correct: number; total: number }>();
  for (const r of responses) {
    const entry = byIndicator.get(r.question.indicatorId) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (r.isCorrect) entry.correct += 1;
    byIndicator.set(r.question.indicatorId, entry);
  }

  const chapterRankInputs: Array<{
    chapterId: string;
    chapterNumber: number;
    chapterCode: string;
    masteryValue: number;
    status: "MENUNGGU";
  }> = [];

  for (const ch of chapters) {
    const indicatorValues: number[] = [];

    for (const ind of ch.indicators) {
      const stat = byIndicator.get(ind.id) ?? { correct: 0, total: 0 };
      const masteryVal =
        stat.total > 0
          ? calculateInitialIndicatorMastery(stat.correct, stat.total)
          : 0;
      indicatorValues.push(masteryVal);

      await tx.indicatorMastery.upsert({
        where: { userId_indicatorId: { userId, indicatorId: ind.id } },
        update: { masteryValue: masteryVal },
        create: {
          userId,
          indicatorId: ind.id,
          masteryValue: masteryVal,
        },
      });

      await tx.masteryHistory.create({
        data: {
          userId,
          chapterId: ch.id,
          indicatorId: ind.id,
          sourceSessionId: pretestSessionId,
          stage: "PRETEST",
          previousValue: null,
          newValue: masteryVal,
        },
      });
    }

    const chapterMastery =
      indicatorValues.length > 0 ? calculateChapterMastery(indicatorValues) : 0;

    await tx.chapterProgress.upsert({
      where: { userId_chapterId: { userId, chapterId: ch.id } },
      update: {
        masteryValue: chapterMastery,
        status: "MENUNGGU",
      },
      create: {
        userId,
        chapterId: ch.id,
        masteryValue: chapterMastery,
        quizCompleted: false,
        formativeRoundsCompleted: 0,
        status: "MENUNGGU",
      },
    });

    await tx.masteryHistory.create({
      data: {
        userId,
        chapterId: ch.id,
        indicatorId: null,
        sourceSessionId: pretestSessionId,
        stage: "PRETEST",
        previousValue: null,
        newValue: chapterMastery,
      },
    });

    chapterRankInputs.push({
      chapterId: ch.id,
      chapterNumber: ch.number,
      chapterCode: ch.code,
      masteryValue: chapterMastery,
      status: "MENUNGGU",
    });
  }

  const priority = selectPriorityChapter(chapterRankInputs);
  if (!priority) {
    return null;
  }

  await tx.chapterProgress.update({
    where: { userId_chapterId: { userId, chapterId: priority.chapterId } },
    data: { status: "PRIORITAS" },
  });

  const fuzzyLog = await ensureFuzzyRecommendationForChapter(
    tx,
    userId,
    priority.chapterId
  );

  return {
    priorityChapterCode: priority.chapterCode,
    priorityChapterId: priority.chapterId,
    recommendedPackage: fuzzyLog.recommendedPackage,
  };
}

/**
 * Memilih bab prioritas berikutnya apabila tidak ada bab yang sedang aktif
 * (PRIORITAS / SEDANG_DIPELAJARI), lalu menjalankan Fuzzy Mamdani 1× untuk bab terpilih.
 */
export async function advancePriorityChapterIfNeeded(
  tx: DbClient,
  userId: string
) {
  const settings = await getSystemSettings(tx);
  if (settings.learningPhaseClosed) {
    return null;
  }

  const progresses = await tx.chapterProgress.findMany({
    where: { userId },
    include: {
      chapter: {
        select: { id: true, number: true, code: true, title: true },
      },
    },
  });

  const existingActive = progresses.find(
    (p) => p.status === "PRIORITAS" || p.status === "SEDANG_DIPELAJARI"
  );
  if (existingActive) {
    return {
      chapterId: existingActive.chapterId,
      chapterCode: existingActive.chapter.code,
      chapterTitle: existingActive.chapter.title,
    };
  }

  const next = selectPriorityChapter(
    progresses.map((p) => ({
      chapterId: p.chapterId,
      chapterNumber: p.chapter.number,
      chapterCode: p.chapter.code,
      chapterTitle: p.chapter.title,
      masteryValue: p.masteryValue,
      status: p.status,
    }))
  );

  if (!next) {
    return null;
  }

  await tx.chapterProgress.update({
    where: { userId_chapterId: { userId, chapterId: next.chapterId } },
    data: { status: "PRIORITAS" },
  });

  await ensureFuzzyRecommendationForChapter(tx, userId, next.chapterId);

  return {
    chapterId: next.chapterId,
    chapterCode: next.chapterCode,
    chapterTitle: next.chapterTitle,
  };
}

/**
 * Mengambil seluruh data untuk Dashboard Awal & Dashboard Jalur Belajar (`/dashboard`).
 */
export async function getStudentDashboardData(userId: string) {
  const [
    settings,
    submittedPretest,
    latestPretest,
    submittedPosttest,
    latestPosttest,
    chapterProgresses,
    indicatorMasteries,
  ] = await Promise.all([
    getSystemSettings(prisma),
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "PRETEST", status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        correctCount: true,
        totalQuestions: true,
        startedAt: true,
        expiresAt: true,
        submittedAt: true,
      },
    }),
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "PRETEST" },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        correctCount: true,
        totalQuestions: true,
        startedAt: true,
        expiresAt: true,
        submittedAt: true,
      },
    }),
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "POSTTEST", status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        correctCount: true,
        totalQuestions: true,
        startedAt: true,
        expiresAt: true,
        submittedAt: true,
      },
    }),
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "POSTTEST" },
      orderBy: { startedAt: "desc" },
      select: {
        id: true,
        status: true,
        score: true,
        correctCount: true,
        totalQuestions: true,
        startedAt: true,
        expiresAt: true,
        submittedAt: true,
      },
    }),
    prisma.chapterProgress.findMany({
      where: { userId },
      include: {
        chapter: {
          select: {
            id: true,
            number: true,
            code: true,
            title: true,
          },
        },
      },
      orderBy: {
        chapter: { number: "asc" },
      },
    }),
    prisma.indicatorMastery.findMany({
      where: { userId },
      include: {
        indicator: {
          select: {
            id: true,
            code: true,
            chapterId: true,
            orderIndex: true,
            subchapter: true,
          },
        },
      },
    }),
  ]);

  const pretestSession = submittedPretest ?? latestPretest;
  const posttestSession = submittedPosttest ?? latestPosttest;

  const pretestCompleted = pretestSession?.status === "SUBMITTED";
  const posttestCompleted = posttestSession?.status === "SUBMITTED";

  if (!pretestCompleted) {
    return {
      mode: "INITIAL" as const,
      settings: {
        learningPhaseClosed: settings.learningPhaseClosed,
        posttestGlobalOpen: settings.posttestGlobalOpen,
        pretestTimerSec: settings.pretestTimerSec,
      },
      pretest: pretestSession,
      posttest: posttestSession,
      posttestUnlocked: false,
      activeChapter: null,
      chapters: [],
      summary: {
        masteredCount: 0,
        finishedCount: 0,
        totalChapters: 6,
        averageMastery: null,
      },
    };
  }

  const indicatorsByChapter = new Map<
    string,
    Array<{ id: string; code: string; orderIndex: number; subchapter: string; masteryValue: number }>
  >();

  for (const im of indicatorMasteries) {
    const list = indicatorsByChapter.get(im.indicator.chapterId) ?? [];
    list.push({
      id: im.indicator.id,
      code: im.indicator.code,
      orderIndex: im.indicator.orderIndex,
      subchapter: im.indicator.subchapter,
      masteryValue: im.masteryValue,
    });
    indicatorsByChapter.set(im.indicator.chapterId, list);
  }
  for (const list of indicatorsByChapter.values()) {
    list.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  // Hitung urutan prioritas dinamis untuk bab yang masih belum berakhir
  const rankedEligible = rankEligibleChapters(
    chapterProgresses.map((cp) => ({
      chapterId: cp.chapterId,
      chapterNumber: cp.chapter.number,
      chapterCode: cp.chapter.code,
      masteryValue: cp.masteryValue,
      status: cp.status,
    }))
  );
  const rankOrderMap = new Map<string, number>();
  rankedEligible.forEach((ch, idx) => rankOrderMap.set(ch.chapterId, idx + 1));

  const chapters = chapterProgresses.map((cp) => {
    const isUnlocked = cp.status !== "MENUNGGU";
    const isReadOnly =
      cp.status === "TUNTAS" ||
      cp.status === "SELESAI_PERLU_PENGUATAN" ||
      cp.status === "BELUM_SELESAI";

    return {
      chapterId: cp.chapterId,
      number: cp.chapter.number,
      code: cp.chapter.code,
      title: cp.chapter.title,
      masteryValue: cp.masteryValue,
      status: cp.status,
      priorityOrder: rankOrderMap.get(cp.chapterId) ?? null,
      quizCompleted: cp.quizCompleted,
      formativeRoundsCompleted: cp.formativeRoundsCompleted,
      materialConfirmedAt: cp.materialConfirmedAt,
      recommendedPackageType: cp.recommendedPackageType,
      isUnlocked,
      isReadOnly,
      indicators: indicatorsByChapter.get(cp.chapterId) ?? [],
    };
  });

  const activeChapter =
    chapters.find(
      (c) => c.status === "PRIORITAS" || c.status === "SEDANG_DIPELAJARI"
    ) ?? null;

  const posttestUnlocked = isPosttestUnlocked({
    chapterStatuses: chapters.map((c) => c.status),
    totalChaptersExpected: 6,
    posttestGlobalOpen: settings.posttestGlobalOpen,
    learningPhaseClosed: settings.learningPhaseClosed,
  });

  const masteredCount = chapters.filter((c) => c.status === "TUNTAS").length;
  const finishedCount = chapters.filter(
    (c) =>
      c.status === "TUNTAS" ||
      c.status === "SELESAI_PERLU_PENGUATAN" ||
      c.status === "BELUM_SELESAI"
  ).length;
  const averageMastery =
    chapters.length > 0
      ? chapters.reduce((acc, c) => acc + c.masteryValue, 0) / chapters.length
      : null;

  return {
    mode: "LEARNING_PATH" as const,
    settings: {
      learningPhaseClosed: settings.learningPhaseClosed,
      posttestGlobalOpen: settings.posttestGlobalOpen,
      pretestTimerSec: settings.pretestTimerSec,
    },
    pretest: pretestSession,
    posttest: posttestSession,
    posttestUnlocked,
    posttestCompleted,
    activeChapter,
    chapters,
    summary: {
      masteredCount,
      finishedCount,
      totalChapters: chapters.length,
      averageMastery,
    },
  };
}

/**
 * Mengambil paket materi bantuan hasil rekomendasi Fuzzy + 3 latihan mandiri (termasuk kunci & pembahasan
 * khusus untuk PracticeExercise, terisolasi penuh dari asesmen).
 */
export async function getChapterMaterialData(userId: string, chapterCode: string) {
  const normalizedCode = chapterCode.trim().toUpperCase();
  const chapter = await prisma.chapter.findUnique({
    where: { code: normalizedCode },
    include: {
      indicators: { orderBy: { orderIndex: "asc" } },
    },
  });

  if (!chapter) {
    throw new AppError(404, "CHAPTER_NOT_FOUND", `Bab ${normalizedCode} tidak ditemukan.`);
  }

  const [progress, settings] = await Promise.all([
    prisma.chapterProgress.findUnique({
      where: { userId_chapterId: { userId, chapterId: chapter.id } },
    }),
    getSystemSettings(prisma),
  ]);

  if (!progress) {
    throw new AppError(
      403,
      "PRETEST_REQUIRED",
      "Selesaikan Pretest terlebih dahulu sebelum mengakses materi bab."
    );
  }

  if (progress.status === "MENUNGGU") {
    throw new AppError(
      403,
      "CHAPTER_LOCKED",
      `Bab ${chapter.number} masih terkunci. Selesaikan Bab Prioritas aktif terlebih dahulu.`
    );
  }

  let packageType = progress.recommendedPackageType;
  let fuzzyLog = await prisma.fuzzyRecommendationLog.findUnique({
    where: { userId_chapterId: { userId, chapterId: chapter.id } },
    select: {
      status: true,
      recommendedPackage: true,
      centroidOutput: true,
    },
  });

  if (
    !fuzzyLog &&
    (progress.status === "PRIORITAS" || progress.status === "SEDANG_DIPELAJARI")
  ) {
    const created = await ensureFuzzyRecommendationForChapter(
      prisma,
      userId,
      chapter.id
    );
    fuzzyLog = {
      status: created.status,
      recommendedPackage: created.recommendedPackage,
      centroidOutput: created.centroidOutput,
    };
    packageType = created.recommendedPackage;
  }

  if (!packageType) {
    throw new AppError(
      422,
      "RECOMMENDATION_UNAVAILABLE",
      "Rekomendasi paket bantuan belum tersedia karena data masukan Fuzzy belum lengkap. Hubungi Admin."
    );
  }

  const supportPackage = await prisma.supportPackage.findUnique({
    where: {
      chapterId_packageType: {
        chapterId: chapter.id,
        packageType,
      },
    },
    include: {
      practiceExercises: {
        orderBy: { orderIndex: "asc" },
        include: {
          indicator: {
            select: { code: true, subchapter: true },
          },
        },
      },
    },
  });

  if (!supportPackage) {
    throw new AppError(
      404,
      "SUPPORT_PACKAGE_NOT_FOUND",
      `Paket bantuan ${packageType} untuk Bab ${chapter.number} belum tersedia.`
    );
  }

  const isReadOnly =
    settings.learningPhaseClosed ||
    progress.status === "TUNTAS" ||
    progress.status === "SELESAI_PERLU_PENGUATAN" ||
    progress.status === "BELUM_SELESAI";

  return {
    chapter: {
      id: chapter.id,
      number: chapter.number,
      code: chapter.code,
      title: chapter.title,
      conceptSummary: chapter.conceptSummary,
      indicators: chapter.indicators,
    },
    progress: {
      status: progress.status,
      masteryValue: progress.masteryValue,
      quizCompleted: progress.quizCompleted,
      formativeRoundsCompleted: progress.formativeRoundsCompleted,
      materialConfirmedAt: progress.materialConfirmedAt,
      recommendedPackageType: packageType,
    },
    isReadOnly,
    canStartQuiz:
      !isReadOnly &&
      !progress.quizCompleted &&
      progress.materialConfirmedAt !== null,
    canStartFormative:
      !isReadOnly &&
      progress.quizCompleted &&
      progress.status === "SEDANG_DIPELAJARI" &&
      progress.formativeRoundsCompleted < 2,
    supportPackage: {
      id: supportPackage.id,
      code: supportPackage.code,
      packageType: supportPackage.packageType,
      content: supportPackage.contentJson,
      practiceExercises: supportPackage.practiceExercises.map((ex) => ({
        id: ex.id,
        code: ex.code,
        orderIndex: ex.orderIndex,
        indicatorCode: ex.indicator.code,
        questionText: ex.questionText,
        options: ex.optionsJson,
        // Kunci & pembahasan hanya diizinkan pada PracticeExercise (AGENTS.md B.2)
        correctOption: ex.correctOption,
        explanation: ex.explanation,
        feedback: ex.feedback,
      })),
    },
  };
}

/**
 * Mencatat konfirmasi "Saya telah mempelajari materi ini" agar tombol Mulai Kuis aktif.
 */
export async function confirmChapterMaterial(userId: string, chapterCode: string) {
  const normalizedCode = chapterCode.trim().toUpperCase();
  const chapter = await prisma.chapter.findUnique({
    where: { code: normalizedCode },
    select: { id: true, number: true, code: true },
  });

  if (!chapter) {
    throw new AppError(404, "CHAPTER_NOT_FOUND", `Bab ${normalizedCode} tidak ditemukan.`);
  }

  const settings = await getSystemSettings(prisma);
  if (settings.learningPhaseClosed) {
    throw new AppError(
      409,
      "LEARNING_PHASE_CLOSED",
      "Tahap pembelajaran telah ditutup oleh Admin. Silakan lanjutkan ke Posttest."
    );
  }

  const progress = await prisma.chapterProgress.findUnique({
    where: { userId_chapterId: { userId, chapterId: chapter.id } },
  });

  if (!progress) {
    throw new AppError(403, "PRETEST_REQUIRED", "Selesaikan Pretest terlebih dahulu.");
  }

  if (progress.status === "MENUNGGU") {
    throw new AppError(403, "CHAPTER_LOCKED", "Bab ini belum menjadi Bab Prioritas aktif.");
  }

  const now = progress.materialConfirmedAt ?? new Date();
  const nextStatus =
    progress.status === "PRIORITAS" ? "SEDANG_DIPELAJARI" : progress.status;

  const updated = await prisma.chapterProgress.update({
    where: { userId_chapterId: { userId, chapterId: chapter.id } },
    data: {
      materialConfirmedAt: now,
      status: nextStatus,
    },
  });

  return {
    chapterCode: chapter.code,
    status: updated.status,
    materialConfirmedAt: updated.materialConfirmedAt,
    canStartQuiz: !updated.quizCompleted && updated.materialConfirmedAt !== null,
  };
}

/**
 * Mengambil rekap Hasil Belajar (`/results`): Skor Pretest, Skor Posttest, Selisih Skor,
 * dan tabel rekap 6 bab (mastery akhir, putaran formatif, status akhir bab).
 */
export async function getStudentResultsData(userId: string) {
  const [pretestSession, posttestSession, chapterProgresses] = await Promise.all([
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "PRETEST", status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      select: { id: true, score: true, correctCount: true, totalQuestions: true, submittedAt: true },
    }),
    prisma.assessmentSession.findFirst({
      where: { userId, assessmentType: "POSTTEST", status: "SUBMITTED" },
      orderBy: { submittedAt: "desc" },
      select: { id: true, score: true, correctCount: true, totalQuestions: true, submittedAt: true },
    }),
    prisma.chapterProgress.findMany({
      where: { userId },
      include: {
        chapter: {
          select: { number: true, code: true, title: true },
        },
      },
      orderBy: { chapter: { number: "asc" } },
    }),
  ]);

  const pretestScore = pretestSession?.score ?? null;
  const posttestScore = posttestSession?.score ?? null;
  const scoreDiff =
    pretestScore !== null && posttestScore !== null
      ? calculateScoreDiff(pretestScore, posttestScore)
      : null;

  return {
    pretest: pretestSession,
    posttest: posttestSession,
    pretestScore,
    posttestScore,
    scoreDiff,
    chapters: chapterProgresses.map((cp) => ({
      chapterNumber: cp.chapter.number,
      chapterCode: cp.chapter.code,
      chapterTitle: cp.chapter.title,
      masteryValue: cp.masteryValue,
      quizCompleted: cp.quizCompleted,
      materialConfirmedAt: cp.materialConfirmedAt,
      formativeRoundsCompleted: cp.formativeRoundsCompleted,
      recommendedPackageType: cp.recommendedPackageType,
      status: cp.status,
    })),
  };
}

export type SidebarStepStatus = "COMPLETED" | "AVAILABLE" | "IN_PROGRESS" | "LOCKED";

export interface StudentSidebarNavItem {
  key:
    | "dashboard"
    | "pretest"
    | "material"
    | "quiz"
    | "formative"
    | "posttest"
    | "results";
  label: string;
  href: string | null;
  status: SidebarStepStatus;
  helperText: string;
  stepNumber?: number;
}

export interface StudentNavState {
  items: StudentSidebarNavItem[];
  finishedChapters: number;
  totalChapters: number;
  activeChapterCode: string | null;
}

/**
 * Menghitung status ketersediaan & keterangan urutan jobdesk 7 menu sidebar mahasiswa
 * langsung dari state PostgreSQL (Pretest -> Materi -> Quiz -> Formatif -> Posttest).
 */
export function buildStudentNavStateFromDashboard(
  dashboard: Awaited<ReturnType<typeof getStudentDashboardData>>
): StudentNavState {
  const pretestSubmitted = dashboard.pretest?.status === "SUBMITTED";
  const pretestInProgress = dashboard.pretest?.status === "IN_PROGRESS";
  const pretestLockedTimeout =
    dashboard.pretest?.status === "TIMEOUT_INCOMPLETE";

  const posttestSubmitted = dashboard.posttest?.status === "SUBMITTED";
  const posttestInProgress = dashboard.posttest?.status === "IN_PROGRESS";

  const activeCh = dashboard.activeChapter;
  const finishedChapters = dashboard.summary.finishedCount;
  const totalChapters = dashboard.summary.totalChapters || 6;
  const allChaptersDone = pretestSubmitted && finishedChapters >= totalChapters;
  const phaseClosed = dashboard.settings.learningPhaseClosed;

  // 1. Pretest
  let pretestItem: StudentSidebarNavItem;
  if (pretestSubmitted) {
    pretestItem = {
      key: "pretest",
      label: "Pretest",
      href: null,
      status: "COMPLETED",
      helperText:
        dashboard.pretest?.score != null
          ? `Selesai · Skor ${dashboard.pretest.score.toFixed(2)}`
          : "Sudah diselesaikan",
      stepNumber: 1,
    };
  } else if (pretestLockedTimeout) {
    pretestItem = {
      key: "pretest",
      label: "Pretest",
      href: null,
      status: "LOCKED",
      helperText: "Terkunci waktu habis · Hubungi Admin",
      stepNumber: 1,
    };
  } else if (pretestInProgress) {
    pretestItem = {
      key: "pretest",
      label: "Pretest",
      href: "/assessments/pretest",
      status: "IN_PROGRESS",
      helperText: "Sedang berlangsung · Lanjutkan",
      stepNumber: 1,
    };
  } else {
    pretestItem = {
      key: "pretest",
      label: "Pretest",
      href: "/assessments/pretest",
      status: "AVAILABLE",
      helperText: "Wajib dikerjakan pertama (36 soal)",
      stepNumber: 1,
    };
  }

  // 2. Materi Paket Bantuan
  let materialItem: StudentSidebarNavItem;
  if (!pretestSubmitted) {
    materialItem = {
      key: "material",
      label: "Materi Paket Bantuan",
      href: null,
      status: "LOCKED",
      helperText: "Selesaikan Pretest terlebih dahulu",
      stepNumber: 2,
    };
  } else if (activeCh) {
    const pkgName =
      activeCh.recommendedPackageType === "REMEDIAL"
        ? "Remedial"
        : activeCh.recommendedPackageType === "ADVANCE"
          ? "Advance"
          : activeCh.recommendedPackageType === "REINFORCEMENT"
            ? "Reinforcement"
            : "";
    materialItem = {
      key: "material",
      label: "Materi Paket Bantuan",
      href: `/chapters/${activeCh.code}/material`,
      status: activeCh.materialConfirmedAt ? "COMPLETED" : "AVAILABLE",
      helperText: activeCh.materialConfirmedAt
        ? `Bab ${activeCh.number} (${pkgName}) · Sudah dibaca`
        : `Bab ${activeCh.number} (${pkgName}) · Baca & konfirmasi`,
      stepNumber: 2,
    };
  } else {
    materialItem = {
      key: "material",
      label: "Materi Paket Bantuan",
      href: "/chapters/B1/material",
      status: "COMPLETED",
      helperText: phaseClosed
        ? "Tahap belajar ditutup · Mode baca"
        : "Semua 6 bab selesai · Mode baca",
      stepNumber: 2,
    };
  }

  // 3. Quiz Bab
  let quizItem: StudentSidebarNavItem;
  if (!pretestSubmitted) {
    quizItem = {
      key: "quiz",
      label: "Quiz Bab",
      href: null,
      status: "LOCKED",
      helperText: "Selesaikan Pretest terlebih dahulu",
      stepNumber: 3,
    };
  } else if (phaseClosed) {
    quizItem = {
      key: "quiz",
      label: "Quiz Bab",
      href: null,
      status: "LOCKED",
      helperText: "Tahap belajar ditutup · Lanjut Posttest",
      stepNumber: 3,
    };
  } else if (activeCh) {
    if (activeCh.quizCompleted) {
      quizItem = {
        key: "quiz",
        label: "Quiz Bab",
        href: null,
        status: "COMPLETED",
        helperText: `Kuis Bab ${activeCh.number} sudah selesai`,
        stepNumber: 3,
      };
    } else if (!activeCh.materialConfirmedAt) {
      quizItem = {
        key: "quiz",
        label: "Quiz Bab",
        href: null,
        status: "LOCKED",
        helperText: `Konfirmasi materi Bab ${activeCh.number} dulu`,
        stepNumber: 3,
      };
    } else {
      quizItem = {
        key: "quiz",
        label: "Quiz Bab",
        href: `/chapters/${activeCh.code}/quiz`,
        status: "AVAILABLE",
        helperText: `Siap dikerjakan · Bab ${activeCh.number} (6 soal)`,
        stepNumber: 3,
      };
    }
  } else {
    quizItem = {
      key: "quiz",
      label: "Quiz Bab",
      href: null,
      status: "COMPLETED",
      helperText: "Seluruh kuis 6 bab selesai",
      stepNumber: 3,
    };
  }

  // 4. Formatif Adaptif
  let formativeItem: StudentSidebarNavItem;
  if (!pretestSubmitted) {
    formativeItem = {
      key: "formative",
      label: "Formatif Adaptif",
      href: null,
      status: "LOCKED",
      helperText: "Selesaikan Pretest terlebih dahulu",
      stepNumber: 4,
    };
  } else if (phaseClosed) {
    formativeItem = {
      key: "formative",
      label: "Formatif Adaptif",
      href: null,
      status: "LOCKED",
      helperText: "Tahap belajar ditutup · Lanjut Posttest",
      stepNumber: 4,
    };
  } else if (activeCh) {
    if (!activeCh.quizCompleted) {
      formativeItem = {
        key: "formative",
        label: "Formatif Adaptif",
        href: null,
        status: "LOCKED",
        helperText: `Selesaikan Quiz Bab ${activeCh.number} dulu`,
        stepNumber: 4,
      };
    } else {
      formativeItem = {
        key: "formative",
        label: "Formatif Adaptif",
        href: `/chapters/${activeCh.code}/formative`,
        status: "AVAILABLE",
        helperText: `Bab ${activeCh.number} · Putaran ${activeCh.formativeRoundsCompleted + 1}/2 (5 soal)`,
        stepNumber: 4,
      };
    }
  } else {
    formativeItem = {
      key: "formative",
      label: "Formatif Adaptif",
      href: null,
      status: "COMPLETED",
      helperText: "Tahap pembelajaran 6 bab selesai",
      stepNumber: 4,
    };
  }

  // 5. Posttest
  let posttestItem: StudentSidebarNavItem;
  if (posttestSubmitted) {
    posttestItem = {
      key: "posttest",
      label: "Posttest",
      href: null,
      status: "COMPLETED",
      helperText:
        dashboard.posttest?.score != null
          ? `Selesai · Skor ${dashboard.posttest.score.toFixed(2)}`
          : "Sudah diselesaikan",
      stepNumber: 5,
    };
  } else if (!pretestSubmitted) {
    posttestItem = {
      key: "posttest",
      label: "Posttest",
      href: null,
      status: "LOCKED",
      helperText: "Selesaikan Pretest & 6 bab dulu",
      stepNumber: 5,
    };
  } else if (!dashboard.posttestUnlocked) {
    posttestItem = {
      key: "posttest",
      label: "Posttest",
      href: null,
      status: "LOCKED",
      helperText: `Selesaikan 6 bab dulu (${finishedChapters}/${totalChapters})`,
      stepNumber: 5,
    };
  } else if (posttestInProgress) {
    posttestItem = {
      key: "posttest",
      label: "Posttest",
      href: "/assessments/posttest",
      status: "IN_PROGRESS",
      helperText: "Sedang berlangsung · Lanjutkan",
      stepNumber: 5,
    };
  } else {
    posttestItem = {
      key: "posttest",
      label: "Posttest",
      href: "/assessments/posttest",
      status: "AVAILABLE",
      helperText: allChaptersDone
        ? "Terbuka · 36 soal evaluasi akhir"
        : "Dibuka oleh Admin · 36 soal",
      stepNumber: 5,
    };
  }

  return {
    finishedChapters,
    totalChapters,
    activeChapterCode: activeCh?.code ?? null,
    items: [
      {
        key: "dashboard",
        label: "Dashboard",
        href: "/dashboard",
        status: "AVAILABLE",
        helperText: pretestSubmitted
          ? `Progres ${finishedChapters}/${totalChapters} bab`
          : "Ringkasan & status awal",
      },
      pretestItem,
      materialItem,
      quizItem,
      formativeItem,
      posttestItem,
      {
        key: "results",
        label: "Hasil Ujian",
        href: "/results",
        status: posttestSubmitted ? "COMPLETED" : "AVAILABLE",
        helperText: posttestSubmitted
          ? "Rekap Pretest, Posttest & 6 bab"
          : pretestSubmitted
            ? "Lihat skor Pretest & progres bab"
            : "Rekap nilai & ketuntasan bab",
      },
    ],
  };
}

export async function getStudentNavState(userId: string): Promise<StudentNavState> {
  const dashboard = await getStudentDashboardData(userId);
  return buildStudentNavStateFromDashboard(dashboard);
}
