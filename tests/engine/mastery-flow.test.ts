import { describe, expect, it } from "vitest";
import {
  determineNextChapterAction,
  evaluateChapterCompletion,
  isPosttestUnlocked,
  rankEligibleChapters,
  selectFormativeQuestions,
  selectFormativeTarget,
  selectPriorityChapter,
  type ChapterRankInput,
  type FormativeQuestionCandidate,
} from "@/lib/engine";

describe("ranking & mastery-flow — prioritas bab, ketuntasan, formatif, dan posttest", () => {
  it("mengurutkan bab prioritas dari mastery terendah dengan tie-breaker nomor bab terkecil", () => {
    const chapters: ChapterRankInput[] = [
      { chapterId: "c1", chapterNumber: 1, chapterCode: "B1", masteryValue: 50, status: "MENUNGGU" },
      { chapterId: "c2", chapterNumber: 2, chapterCode: "B2", masteryValue: 33.33, status: "TUNTAS" },
      { chapterId: "c3", chapterNumber: 3, chapterCode: "B3", masteryValue: 50, status: "MENUNGGU" },
      { chapterId: "c4", chapterNumber: 4, chapterCode: "B4", masteryValue: 66.67, status: "MENUNGGU" },
      { chapterId: "c5", chapterNumber: 5, chapterCode: "B5", masteryValue: 33.33, status: "SELESAI_PERLU_PENGUATAN" },
      { chapterId: "c6", chapterNumber: 6, chapterCode: "B6", masteryValue: 16.67, status: "BELUM_SELESAI" },
    ];

    const ranked = rankEligibleChapters(chapters);
    expect(ranked.map((c) => c.chapterCode)).toEqual(["B1", "B3", "B4"]);

    const priority = selectPriorityChapter(chapters);
    expect(priority?.chapterCode).toBe("B1");

    // Jika semua bab sudah berakhir -> null
    const allDone = chapters.map((c) => ({ ...c, status: "TUNTAS" as const }));
    expect(selectPriorityChapter(allDone)).toBeNull();
  });

  it("menolak status TUNTAS jika rata-rata bab >= 70 tetapi ada indikator < 70 (kasus Bab 1)", () => {
    const indicators = [
      { indicatorId: "i1", indicatorCode: "B1-I1", orderIndex: 1, masteryValue: 30 },
      { indicatorId: "i2", indicatorCode: "B1-I2", orderIndex: 2, masteryValue: 80 },
      { indicatorId: "i3", indicatorCode: "B1-I3", orderIndex: 3, masteryValue: 100 },
    ];

    const evalRes = evaluateChapterCompletion(true, 70, indicators, 70);
    expect(evalRes.isMastered).toBe(false);
    expect(evalRes.chapterMeetsThreshold).toBe(true);
    expect(evalRes.allIndicatorsMeetThreshold).toBe(false);
    expect(evalRes.failingIndicatorCodes).toEqual(["B1-I1"]);

    // Wajib masuk Formatif Putaran 1 menyasar B1-I1
    const nextAction = determineNextChapterAction({
      quizCompleted: true,
      chapterMastery: 70,
      indicators,
      formativeRoundsCompleted: 0,
    });
    expect(nextAction.action).toBe("START_FORMATIVE");
    if (nextAction.action === "START_FORMATIVE") {
      expect(nextAction.nextFormativeRound).toBe(1);
      expect(nextAction.targetIndicator.indicatorCode).toBe("B1-I1");
    }
  });

  it("memecah seri pemilihan indikator formatif sesuai urutan kisi-kisi (I1 -> I2 -> I3)", () => {
    const target = selectFormativeTarget([
      { indicatorId: "i3", indicatorCode: "B2-I3", orderIndex: 3, masteryValue: 40 },
      { indicatorId: "i1", indicatorCode: "B2-I1", orderIndex: 1, masteryValue: 50 },
      { indicatorId: "i2", indicatorCode: "B2-I2", orderIndex: 2, masteryValue: 40 },
    ]);
    expect(target?.indicatorCode).toBe("B2-I2");
  });

  it("menetapkan SELESAI_PERLU_PENGUATAN setelah 2 putaran formatif bila masih belum tuntas", () => {
    const res = determineNextChapterAction({
      quizCompleted: true,
      chapterMastery: 76,
      indicators: [
        { indicatorId: "i1", indicatorCode: "B1-I1", orderIndex: 1, masteryValue: 67.2 },
        { indicatorId: "i2", indicatorCode: "B1-I2", orderIndex: 2, masteryValue: 80 },
        { indicatorId: "i3", indicatorCode: "B1-I3", orderIndex: 3, masteryValue: 100 },
      ],
      formativeRoundsCompleted: 2,
      maxFormativeRounds: 2,
    });
    expect(res.nextStatus).toBe("SELESAI_PERLU_PENGUATAN");
    expect(res.action).toBe("CHAPTER_FINISHED_NEEDS_REINFORCEMENT");
  });

  it("memilih 5 soal formatif dari Paket 1 lalu Paket 2 tanpa pengulangan ID dan mengurutkan fixedPosition", () => {
    const makePacket = (packet: number): FormativeQuestionCandidate[] =>
      [5, 2, 4, 1, 3].map((pos) => ({
        id: `q-p${packet}-${pos}`,
        code: `F-B1-I1-P${packet}-0${pos}`,
        indicatorId: "i1",
        formativePacket: packet,
        fixedPosition: pos,
        expertStatus: "LAYAK",
      }));

    const candidates = [...makePacket(1), ...makePacket(2)];

    // Putaran 1: memilih Paket 1 urut fixedPosition 1..5
    const round1 = selectFormativeQuestions({
      candidates,
      targetIndicatorId: "i1",
      answeredQuestionIds: new Set(),
      usedPacketsForIndicator: new Set(),
    });
    expect(round1.status).toBe("OK");
    if (round1.status === "OK") {
      expect(round1.packetUsed).toBe(1);
      expect(round1.questions.map((q) => q.fixedPosition)).toEqual([1, 2, 3, 4, 5]);
    }

    // Putaran 2 pada indikator sama: memilih Paket 2 tanpa pengulangan ID
    const answered = new Set(round1.questions.map((q) => q.id));
    const round2 = selectFormativeQuestions({
      candidates,
      targetIndicatorId: "i1",
      answeredQuestionIds: answered,
      usedPacketsForIndicator: new Set([1]),
    });
    expect(round2.status).toBe("OK");
    if (round2.status === "OK") {
      expect(round2.packetUsed).toBe(2);
      for (const q of round2.questions) {
        expect(answered.has(q.id)).toBe(false);
      }
    }

    // Jika semua soal sudah pernah dijawab -> STOK_TIDAK_MEMADAI
    const allAnswered = new Set(candidates.map((q) => q.id));
    const exhausted = selectFormativeQuestions({
      candidates,
      targetIndicatorId: "i1",
      answeredQuestionIds: allAnswered,
    });
    expect(exhausted.status).toBe("STOK_TIDAK_MEMADAI");
  });

  it("membuka akses Posttest saat seluruh 6 bab berakhir ATAU sakelar global Admin aktif", () => {
    expect(
      isPosttestUnlocked({
        chapterStatuses: [
          "TUNTAS",
          "TUNTAS",
          "SELESAI_PERLU_PENGUATAN",
          "TUNTAS",
          "TUNTAS",
          "PRIORITAS",
        ],
        posttestGlobalOpen: false,
        learningPhaseClosed: false,
      })
    ).toBe(false);

    expect(
      isPosttestUnlocked({
        chapterStatuses: [
          "TUNTAS",
          "TUNTAS",
          "SELESAI_PERLU_PENGUATAN",
          "TUNTAS",
          "TUNTAS",
          "TUNTAS",
        ],
        posttestGlobalOpen: false,
        learningPhaseClosed: false,
      })
    ).toBe(true);

    expect(
      isPosttestUnlocked({
        chapterStatuses: ["PRIORITAS", "MENUNGGU"],
        posttestGlobalOpen: true,
        learningPhaseClosed: false,
      })
    ).toBe(true);
  });
});
