import type { ChapterStatusType } from "./types";

export interface IndicatorMasteryItem {
  indicatorId: string;
  indicatorCode: string;
  orderIndex: number;
  masteryValue: number;
}

export interface ChapterCompletionResult {
  isMastered: boolean;
  quizCompleted: boolean;
  chapterMeetsThreshold: boolean;
  allIndicatorsMeetThreshold: boolean;
  failingIndicatorCodes: string[];
}

export interface NextChapterActionInput {
  quizCompleted: boolean;
  chapterMastery: number;
  indicators: readonly IndicatorMasteryItem[];
  formativeRoundsCompleted: number;
  maxFormativeRounds?: number;
  threshold?: number;
}

export type NextChapterActionResult =
  | {
      nextStatus: "SEDANG_DIPELAJARI";
      action: "TAKE_QUIZ";
      targetIndicator: null;
      nextFormativeRound: null;
    }
  | {
      nextStatus: "TUNTAS";
      action: "CHAPTER_MASTERED";
      targetIndicator: null;
      nextFormativeRound: null;
    }
  | {
      nextStatus: "SELESAI_PERLU_PENGUATAN";
      action: "CHAPTER_FINISHED_NEEDS_REINFORCEMENT";
      targetIndicator: null;
      nextFormativeRound: null;
    }
  | {
      nextStatus: "SEDANG_DIPELAJARI";
      action: "START_FORMATIVE";
      targetIndicator: IndicatorMasteryItem;
      nextFormativeRound: number;
    };

export interface FormativeQuestionCandidate {
  id: string;
  code: string;
  indicatorId: string;
  formativePacket: number | null;
  fixedPosition: number;
  expertStatus: "DRAF" | "LAYAK" | "REVISI";
}

export type FormativeSelectionResult<T extends FormativeQuestionCandidate> =
  | {
      status: "OK";
      packetUsed: number;
      questions: T[];
    }
  | {
      status: "STOK_TIDAK_MEMADAI";
      availableCount: number;
      requiredCount: number;
      questions: T[];
    };

/**
 * Kriteria ketuntasan bab (T = 70):
 * Tuntas_c <=> (Kuis_c selesai) AND (M_c >= T) AND (semua M_{c,i} >= T).
 */
export function evaluateChapterCompletion(
  quizCompleted: boolean,
  chapterMastery: number,
  indicators: readonly IndicatorMasteryItem[],
  threshold = 70
): ChapterCompletionResult {
  const chapterMeetsThreshold = chapterMastery >= threshold;
  const failingIndicatorCodes = indicators
    .filter((ind) => ind.masteryValue < threshold)
    .map((ind) => ind.indicatorCode);
  const allIndicatorsMeetThreshold =
    indicators.length > 0 && failingIndicatorCodes.length === 0;

  return {
    isMastered:
      quizCompleted && chapterMeetsThreshold && allIndicatorsMeetThreshold,
    quizCompleted,
    chapterMeetsThreshold,
    allIndicatorsMeetThreshold,
    failingIndicatorCodes,
  };
}

/**
 * Memilih 1 indikator sasaran untuk Asesmen Formatif Adaptif:
 * - Hanya indikator dengan masteryValue < threshold (70)
 * - Urutkan masteryValue terkecil (ASC)
 * - Tie-breaker: orderIndex terkecil sesuai kisi-kisi (I1 -> I2 -> I3)
 */
export function selectFormativeTarget<T extends IndicatorMasteryItem>(
  indicators: readonly T[],
  threshold = 70
): T | null {
  const failing = indicators
    .filter((ind) => ind.masteryValue < threshold)
    .sort((a, b) => {
      if (a.masteryValue !== b.masteryValue) {
        return a.masteryValue - b.masteryValue;
      }
      return a.orderIndex - b.orderIndex;
    });

  return failing.length > 0 ? failing[0] : null;
}

/**
 * Menentukan status bab dan aksi berikutnya setelah Kuis atau Formatif selesai.
 */
export function determineNextChapterAction(
  input: NextChapterActionInput
): NextChapterActionResult {
  const threshold = input.threshold ?? 70;
  const maxFormativeRounds = input.maxFormativeRounds ?? 2;

  if (!input.quizCompleted) {
    return {
      nextStatus: "SEDANG_DIPELAJARI",
      action: "TAKE_QUIZ",
      targetIndicator: null,
      nextFormativeRound: null,
    };
  }

  const completion = evaluateChapterCompletion(
    input.quizCompleted,
    input.chapterMastery,
    input.indicators,
    threshold
  );

  if (completion.isMastered) {
    return {
      nextStatus: "TUNTAS",
      action: "CHAPTER_MASTERED",
      targetIndicator: null,
      nextFormativeRound: null,
    };
  }

  if (input.formativeRoundsCompleted >= maxFormativeRounds) {
    return {
      nextStatus: "SELESAI_PERLU_PENGUATAN",
      action: "CHAPTER_FINISHED_NEEDS_REINFORCEMENT",
      targetIndicator: null,
      nextFormativeRound: null,
    };
  }

  const targetIndicator = selectFormativeTarget(input.indicators, threshold);
  if (!targetIndicator) {
    // Fallback defensif bila rata-rata bab < 70 secara numerik tetapi semua indikator >= 70
    return {
      nextStatus: "TUNTAS",
      action: "CHAPTER_MASTERED",
      targetIndicator: null,
      nextFormativeRound: null,
    };
  }

  return {
    nextStatus: "SEDANG_DIPELAJARI",
    action: "START_FORMATIVE",
    targetIndicator,
    nextFormativeRound: input.formativeRoundsCompleted + 1,
  };
}

/**
 * Memilih 5 soal formatif dari paket (Paket 1 lalu Paket 2) untuk indikator sasaran:
 * - Hanya soal dengan expertStatus === "LAYAK"
 * - Tidak mengulang ID soal yang pernah dikerjakan mahasiswa
 * - Urutan tetap berdasarkan fixedPosition ASC (tidak diacak)
 * - Jika stok layak yang tersisa < requiredCount (5), kembalikan status STOK_TIDAK_MEMADAI
 */
export function selectFormativeQuestions<T extends FormativeQuestionCandidate>(params: {
  candidates: readonly T[];
  targetIndicatorId: string;
  answeredQuestionIds: ReadonlySet<string>;
  usedPacketsForIndicator?: ReadonlySet<number>;
  requiredCount?: number;
}): FormativeSelectionResult<T> {
  const requiredCount = params.requiredCount ?? 5;
  const usedPackets = params.usedPacketsForIndicator ?? new Set<number>();

  const eligible = params.candidates.filter(
    (q) =>
      q.indicatorId === params.targetIndicatorId &&
      q.expertStatus === "LAYAK" &&
      !params.answeredQuestionIds.has(q.id)
  );

  // Prioritaskan paket yang belum pernah dipakai (Paket 1 -> Paket 2)
  const packetOrder = [1, 2].sort((a, b) => {
    const aUsed = usedPackets.has(a) ? 1 : 0;
    const bUsed = usedPackets.has(b) ? 1 : 0;
    if (aUsed !== bUsed) return aUsed - bUsed;
    return a - b;
  });

  for (const packet of packetOrder) {
    const packetQuestions = eligible
      .filter((q) => q.formativePacket === packet)
      .sort((a, b) => a.fixedPosition - b.fixedPosition);

    if (packetQuestions.length >= requiredCount) {
      return {
        status: "OK",
        packetUsed: packet,
        questions: packetQuestions.slice(0, requiredCount),
      };
    }
  }

  return {
    status: "STOK_TIDAK_MEMADAI",
    availableCount: eligible.length,
    requiredCount,
    questions: eligible.sort((a, b) => a.fixedPosition - b.fixedPosition),
  };
}

/**
 * Mengecek apakah Posttest sudah terbuka untuk mahasiswa:
 * Terbuka bila seluruh 6 bab berstatus akhir (TUNTAS / SELESAI_PERLU_PENGUATAN)
 * ATAU sakelar global Admin aktif.
 */
export function isPosttestUnlocked(params: {
  chapterStatuses: readonly ChapterStatusType[];
  totalChaptersExpected?: number;
  posttestGlobalOpen: boolean;
  learningPhaseClosed: boolean;
}): boolean {
  if (params.posttestGlobalOpen || params.learningPhaseClosed) {
    return true;
  }
  const expected = params.totalChaptersExpected ?? 6;
  if (params.chapterStatuses.length < expected) {
    return false;
  }
  return params.chapterStatuses.every(
    (status) => status === "TUNTAS" || status === "SELESAI_PERLU_PENGUATAN"
  );
}
