import type { ChapterStatusType } from "./types";

export interface ChapterRankInput {
  chapterId: string;
  chapterNumber: number;
  chapterCode: string;
  masteryValue: number;
  status: ChapterStatusType;
}

const TERMINAL_CHAPTER_STATUSES: ReadonlySet<ChapterStatusType> = new Set([
  "TUNTAS",
  "SELESAI_PERLU_PENGUATAN",
  "BELUM_SELESAI",
]);

export function isChapterEligibleForRanking(status: ChapterStatusType): boolean {
  return !TERMINAL_CHAPTER_STATUSES.has(status);
}

/**
 * Mengurutkan seluruh bab yang memenuhi syarat (belum berakhir) berdasarkan:
 * 1. Nilai mastery bab terendah (ASC)
 * 2. Tie-breaker: nomor urut bab terkecil (1 -> 6)
 */
export function rankEligibleChapters<T extends ChapterRankInput>(
  chapters: readonly T[]
): T[] {
  return chapters
    .filter((ch) => isChapterEligibleForRanking(ch.status))
    .sort((a, b) => {
      if (a.masteryValue !== b.masteryValue) {
        return a.masteryValue - b.masteryValue;
      }
      return a.chapterNumber - b.chapterNumber;
    });
}

/**
 * Memilih 1 bab prioritas aktif (c* = argmin M_c, tie-breaker nomor bab terkecil).
 * Mengembalikan null jika seluruh bab sudah berakhir.
 */
export function selectPriorityChapter<T extends ChapterRankInput>(
  chapters: readonly T[]
): T | null {
  const ranked = rankEligibleChapters(chapters);
  return ranked.length > 0 ? ranked[0] : null;
}
