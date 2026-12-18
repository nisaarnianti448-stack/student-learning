import crypto from "node:crypto";
import prisma from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { AppError } from "@/lib/api-response";
import {
  advancePriorityChapterIfNeeded,
  getSystemSettings,
} from "@/lib/services/learning-path.service";
import { submitAssessmentSession } from "@/lib/services/assessment.service";
import { calculateScoreDiff } from "@/lib/engine";

/**
 * Ringkasan KPI real-time & progres keseluruhan untuk Dashboard Admin (`/admin`).
 */
export async function getAdminDashboardOverview() {
  const [
    settings,
    activeFuzzyConfig,
    totalStudents,
    pretestSessions,
    posttestSessions,
    chapterProgresses,
    chapters,
    questionStatusCounts,
  ] = await Promise.all([
    getSystemSettings(prisma),
    prisma.fuzzyConfigVersion.findFirst({
      where: { isActive: true },
      select: { id: true, version: true, createdAt: true },
    }),
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.assessmentSession.findMany({
      where: { assessmentType: "PRETEST" },
      select: { userId: true, status: true, score: true },
    }),
    prisma.assessmentSession.findMany({
      where: { assessmentType: "POSTTEST" },
      select: { userId: true, status: true, score: true },
    }),
    prisma.chapterProgress.findMany({
      select: { chapterId: true, status: true, masteryValue: true },
    }),
    prisma.chapter.findMany({
      orderBy: { number: "asc" },
      select: { id: true, number: true, code: true, title: true },
    }),
    prisma.question.groupBy({
      by: ["expertStatus"],
      _count: { _all: true },
    }),
  ]);

  const pretestCompletedUsers = new Set(
    pretestSessions.filter((s) => s.status === "SUBMITTED").map((s) => s.userId)
  );
  const pretestLockedUsers = new Set(
    pretestSessions
      .filter((s) => s.status === "TIMEOUT_INCOMPLETE")
      .map((s) => s.userId)
  );
  const posttestCompletedUsers = new Set(
    posttestSessions
      .filter((s) => s.status === "SUBMITTED")
      .map((s) => s.userId)
  );

  const chapterStats = chapters.map((ch) => {
    const rows = chapterProgresses.filter((cp) => cp.chapterId === ch.id);
    const tuntas = rows.filter((r) => r.status === "TUNTAS").length;
    const penguatan = rows.filter(
      (r) => r.status === "SELESAI_PERLU_PENGUATAN"
    ).length;
    const aktif = rows.filter(
      (r) => r.status === "PRIORITAS" || r.status === "SEDANG_DIPELAJARI"
    ).length;
    const belumSelesai = rows.filter((r) => r.status === "BELUM_SELESAI").length;
    const avgMastery =
      rows.length > 0
        ? rows.reduce((sum, r) => sum + r.masteryValue, 0) / rows.length
        : null;

    return {
      chapterId: ch.id,
      number: ch.number,
      code: ch.code,
      title: ch.title,
      totalTracked: rows.length,
      tuntas,
      penguatan,
      aktif,
      belumSelesai,
      averageMastery: avgMastery,
    };
  });

  const questionCounts = {
    DRAF: 0,
    LAYAK: 0,
    REVISI: 0,
    TOTAL: 0,
  };
  for (const row of questionStatusCounts) {
    questionCounts[row.expertStatus] = row._count._all;
    questionCounts.TOTAL += row._count._all;
  }

  return {
    settings,
    activeFuzzyConfig,
    kpi: {
      totalStudents,
      pretestCompleted: pretestCompletedUsers.size,
      pretestTimeoutLocked: pretestLockedUsers.size,
      posttestCompleted: posttestCompletedUsers.size,
      questionCounts,
    },
    chapterStats,
  };
}

/**
 * Sakelar Global "Tutup Tahap Belajar & Buka Posttest":
 * 1. Menutup tahap pembelajaran & membuka Posttest global pada SystemSetting.
 * 2. Otomatis mensubmit seluruh sesi QUIZ & FORMATIVE yang sedang IN_PROGRESS
 *    dengan status AUTO_SUBMITTED_PHASE_CLOSED.
 * 3. Menandai seluruh ChapterProgress yang belum berakhir menjadi BELUM_SELESAI.
 */
export async function closeLearningPhaseGlobally(adminUserId: string) {
  // 1. Kunci setting terlebih dahulu agar tidak ada sesi Kuis/Formatif baru yang dimulai
  const updatedSetting = await prisma.systemSetting.upsert({
    where: { id: 1 },
    update: {
      learningPhaseClosed: true,
      posttestGlobalOpen: true,
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      learningPhaseClosed: true,
      posttestGlobalOpen: true,
      pretestTimerSec: 3600,
      quizTimerSec: 600,
      formativeTimerSec: 600,
      posttestTimerSec: 3600,
      updatedById: adminUserId,
    },
  });

  // 2. Auto-submit semua sesi QUIZ & FORMATIVE yang masih IN_PROGRESS
  const activeSessions = await prisma.assessmentSession.findMany({
    where: {
      status: "IN_PROGRESS",
      assessmentType: { in: ["QUIZ", "FORMATIVE"] },
    },
    select: { id: true, userId: true },
  });

  let autoSubmittedCount = 0;
  for (const sess of activeSessions) {
    try {
      await submitAssessmentSession(sess.userId, sess.id, {
        isPhaseCloseAutoSubmit: true,
      });
      autoSubmittedCount++;
    } catch (err) {
      console.error(
        `[closeLearningPhaseGlobally] Gagal auto-submit sesi ${sess.id}:`,
        err
      );
    }
  }

  // 3. Tandai seluruh bab yang belum berakhir sebagai BELUM_SELESAI
  const markedChapters = await prisma.chapterProgress.updateMany({
    where: {
      status: { in: ["MENUNGGU", "PRIORITAS", "SEDANG_DIPELAJARI"] },
    },
    data: {
      status: "BELUM_SELESAI",
    },
  });

  return {
    settings: updatedSetting,
    autoSubmittedSessions: autoSubmittedCount,
    chaptersMarkedIncomplete: markedChapters.count,
  };
}

/**
 * Membuka kembali tahap pembelajaran (Mode Normal) & memulihkan bab berstatus BELUM_SELESAI
 * kembali ke jalur belajar aktif (MENUNGGU / SEDANG_DIPELAJARI + memilih ulang Bab PRIORITAS).
 */
export async function reopenLearningPhaseGlobally(adminUserId: string) {
  const updatedSetting = await prisma.systemSetting.upsert({
    where: { id: 1 },
    update: {
      learningPhaseClosed: false,
      posttestGlobalOpen: false,
      updatedById: adminUserId,
    },
    create: {
      id: 1,
      learningPhaseClosed: false,
      posttestGlobalOpen: false,
      pretestTimerSec: 3600,
      quizTimerSec: 600,
      formativeTimerSec: 600,
      posttestTimerSec: 3600,
      updatedById: adminUserId,
    },
  });

  const incompleteRows = await prisma.chapterProgress.findMany({
    where: { status: "BELUM_SELESAI" },
    select: {
      id: true,
      userId: true,
      quizCompleted: true,
      materialConfirmedAt: true,
    },
  });

  if (incompleteRows.length > 0) {
    const affectedUserIds = new Set<string>();

    await prisma.$transaction(async (tx) => {
      for (const row of incompleteRows) {
        affectedUserIds.add(row.userId);
        const restoredStatus =
          row.quizCompleted || row.materialConfirmedAt !== null
            ? "SEDANG_DIPELAJARI"
            : "MENUNGGU";
        await tx.chapterProgress.update({
          where: { id: row.id },
          data: { status: restoredStatus },
        });
      }

      for (const uid of affectedUserIds) {
        await advancePriorityChapterIfNeeded(tx, uid);
      }
    });
  }

  return {
    settings: updatedSetting,
    restoredChaptersCount: incompleteRows.length,
  };
}

/**
 * Daftar mahasiswa untuk halaman Monitoring & Kontrol Sesi (`/admin/students`).
 */
export async function getAdminStudentsList(params?: { search?: string }) {
  const q = params?.search?.trim();
  const students = await prisma.user.findMany({
    where: {
      role: "STUDENT",
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { nim: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      nim: true,
      email: true,
      consentAcceptedAt: true,
      fieldNotes: true,
      createdAt: true,
      assessmentSessions: {
        where: { assessmentType: { in: ["PRETEST", "POSTTEST"] } },
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          assessmentType: true,
          status: true,
          score: true,
          submittedAt: true,
        },
      },
      chapterProgresses: {
        select: {
          status: true,
          masteryValue: true,
          formativeRoundsCompleted: true,
        },
      },
    },
  });

  return students.map((s) => {
    const pretest =
      s.assessmentSessions.find((x) => x.assessmentType === "PRETEST") ?? null;
    const posttest =
      s.assessmentSessions.find((x) => x.assessmentType === "POSTTEST") ?? null;
    const tuntasCount = s.chapterProgresses.filter(
      (c) => c.status === "TUNTAS"
    ).length;
    const finishedCount = s.chapterProgresses.filter(
      (c) =>
        c.status === "TUNTAS" ||
        c.status === "SELESAI_PERLU_PENGUATAN" ||
        c.status === "BELUM_SELESAI"
    ).length;
    const avgMastery =
      s.chapterProgresses.length > 0
        ? s.chapterProgresses.reduce((a, b) => a + b.masteryValue, 0) /
          s.chapterProgresses.length
        : null;

    return {
      id: s.id,
      name: s.name,
      nim: s.nim,
      email: s.email,
      consentAcceptedAt: s.consentAcceptedAt,
      fieldNotes: s.fieldNotes,
      createdAt: s.createdAt,
      pretest,
      posttest,
      scoreDiff:
        pretest?.score != null && posttest?.score != null
          ? calculateScoreDiff(pretest.score, posttest.score)
          : null,
      tuntasCount,
      finishedCount,
      totalChapters: s.chapterProgresses.length,
      averageMastery: avgMastery,
    };
  });
}

/**
 * Detail lengkap perjalanan belajar 1 mahasiswa (untuk inspeksi & audit Admin).
 */
export async function getAdminStudentDetail(studentId: string) {
  const student = await prisma.user.findFirst({
    where: { id: studentId, role: "STUDENT" },
    select: {
      id: true,
      name: true,
      nim: true,
      email: true,
      consentAcceptedAt: true,
      fieldNotes: true,
      createdAt: true,
      assessmentSessions: {
        orderBy: { startedAt: "desc" },
        include: {
          chapter: { select: { code: true, title: true } },
          targetIndicator: { select: { code: true } },
        },
      },
      chapterProgresses: {
        orderBy: { chapter: { number: "asc" } },
        include: {
          chapter: { select: { number: true, code: true, title: true } },
        },
      },
      indicatorMasteries: {
        orderBy: { indicator: { code: "asc" } },
        include: {
          indicator: {
            select: { code: true, subchapter: true, chapterId: true },
          },
        },
      },
      fuzzyRecommendationLogs: {
        orderBy: { createdAt: "asc" },
        include: {
          chapter: { select: { number: true, code: true, title: true } },
          configVersion: { select: { version: true } },
        },
      },
      masteryHistories: {
        orderBy: { createdAt: "asc" },
        include: {
          chapter: { select: { code: true } },
          indicator: { select: { code: true } },
        },
      },
    },
  });

  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data mahasiswa tidak ditemukan.");
  }

  return student;
}

/**
 * Membuka kembali sesi Pretest yang terkunci karena waktu habis (`TIMEOUT_INCOMPLETE`).
 */
export async function reopenStudentPretest(
  studentId: string,
  extraMinutes?: number
) {
  const settings = await getSystemSettings(prisma);
  const session = await prisma.assessmentSession.findFirst({
    where: {
      userId: studentId,
      assessmentType: "PRETEST",
      status: "TIMEOUT_INCOMPLETE",
    },
    orderBy: { startedAt: "desc" },
  });

  if (!session) {
    throw new AppError(
      404,
      "NO_LOCKED_PRETEST",
      "Mahasiswa ini tidak memiliki sesi Pretest berstatus TIMEOUT_INCOMPLETE."
    );
  }

  const durationSec =
    extraMinutes && extraMinutes > 0
      ? Math.round(extraMinutes * 60)
      : settings.pretestTimerSec;
  const newExpiresAt = new Date(Date.now() + durationSec * 1000);

  const updated = await prisma.assessmentSession.update({
    where: { id: session.id },
    data: {
      status: "IN_PROGRESS",
      expiresAt: newExpiresAt,
      submittedAt: null,
    },
    select: {
      id: true,
      status: true,
      expiresAt: true,
    },
  });

  return updated;
}

/**
 * Reset password mahasiswa secara manual oleh Admin tanpa SMTP.
 */
export async function resetStudentPassword(
  studentId: string,
  customPassword?: string
) {
  const student = await prisma.user.findFirst({
    where: { id: studentId, role: "STUDENT" },
    select: { id: true, name: true, nim: true, email: true },
  });

  if (!student) {
    throw new AppError(404, "STUDENT_NOT_FOUND", "Data mahasiswa tidak ditemukan.");
  }

  const plainPassword =
    customPassword && customPassword.trim().length >= 8
      ? customPassword.trim()
      : `KA-${crypto.randomBytes(4).toString("hex")}`;

  const passwordHash = await hashPassword(plainPassword);

  await prisma.user.update({
    where: { id: student.id },
    data: { passwordHash },
  });

  return {
    studentId: student.id,
    name: student.name,
    nim: student.nim,
    email: student.email,
    temporaryPassword: plainPassword,
  };
}
