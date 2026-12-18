import { describe, expect, it } from "vitest";
import {
  calculateChapterMastery,
  calculateErrorAttemptBurden,
  calculateInitialIndicatorMastery,
  calculateScore,
  calculateTimeBurden,
  calculateTimeBurdenFromItems,
  formatForDisplay,
  roundForDisplay,
  updateIndicatorMasteryEMA,
} from "@/lib/engine";

describe("scoring & burden — verifikasi contoh Bab 1 (Tabel 3.11 & 3.15)", () => {
  it("menghitung skor 0–100 dengan benar dan menolak input tidak valid", () => {
    expect(calculateScore(0, 2)).toBe(0);
    expect(calculateScore(1, 2)).toBe(50);
    expect(calculateScore(2, 2)).toBe(100);
    expect(calculateScore(18, 36)).toBe(50);
    expect(calculateScore(3, 5)).toBe(60);

    expect(() => calculateScore(0, 0)).toThrow();
    expect(() => calculateScore(-1, 5)).toThrow();
    expect(() => calculateScore(6, 5)).toThrow();
  });

  it("mereplikasi perjalanan mastery Bab 1: Pretest -> Kuis -> Formatif 1 & 2 (toleransi <= 0.01)", () => {
    // 1. Pretest Bab 1 (2 soal per indikator)
    const preI1 = calculateInitialIndicatorMastery(0, 2); // 0
    const preI2 = calculateInitialIndicatorMastery(1, 2); // 50
    const preI3 = calculateInitialIndicatorMastery(2, 2); // 100
    const preBab1 = calculateChapterMastery([preI1, preI2, preI3]);

    expect(preI1).toBe(0);
    expect(preI2).toBe(50);
    expect(preI3).toBe(100);
    expect(preBab1).toBeCloseTo(50, 5);

    // 2. Beban Waktu & Kesalahan Pretest Bab 1 (t_ref = 310 dtk, t_aktual = 465 dtk -> TB = 1.50)
    const tb = calculateTimeBurdenFromItems([
      { durationSec: 55, referenceTimeSec: 35, opened: true },
      { durationSec: 50, referenceTimeSec: 35, opened: true },
      { durationSec: 75, referenceTimeSec: 50, opened: true },
      { durationSec: 75, referenceTimeSec: 50, opened: true },
      { durationSec: 105, referenceTimeSec: 70, opened: true },
      { durationSec: 105, referenceTimeSec: 70, opened: true },
    ]);
    expect(tb.isValid).toBe(true);
    expect(tb.referenceTotalSec).toBe(310);
    expect(tb.actualTotalSec).toBe(465);
    expect(tb.tbActual).toBeCloseTo(1.5, 5);
    expect(tb.tbClamped).toBeCloseTo(1.5, 5);
    expect(tb.wasClamped).toBe(false);

    // EAB: 3 soal KI (1 salah -> 33.33%), 3 soal PP (2 salah -> 66.67%), R_c = 0 -> AT = 0%
    const eab = calculateErrorAttemptBurden({
      kiErrors: 1,
      kiTotal: 3,
      ppErrors: 2,
      ppTotal: 3,
      completedRounds: 0,
    });
    expect(eab.isValid).toBe(true);
    expect(eab.ceErrorPct).toBeCloseTo(33.333333, 4);
    expect(eab.peErrorPct).toBeCloseTo(66.666667, 4);
    expect(eab.atBurden).toBe(0);
    expect(eab.eab).toBeCloseTo(33.333333, 4);
    expect(roundForDisplay(eab.eab!)).toBe(33.33);

    // 3. Pasca-Kuis Bab 1 (skor kuis: I1=50, I2=100, I3=100; EMA 0.4/0.6)
    const quizI1 = updateIndicatorMasteryEMA(preI1, calculateScore(1, 2)); // 0.4*0 + 0.6*50 = 30
    const quizI2 = updateIndicatorMasteryEMA(preI2, calculateScore(2, 2)); // 0.4*50 + 0.6*100 = 80
    const quizI3 = updateIndicatorMasteryEMA(preI3, calculateScore(2, 2)); // 0.4*100 + 0.6*100 = 100
    const quizBab1 = calculateChapterMastery([quizI1, quizI2, quizI3]); // (30+80+100)/3 = 70

    expect(quizI1).toBeCloseTo(30, 5);
    expect(quizI2).toBeCloseTo(80, 5);
    expect(quizI3).toBeCloseTo(100, 5);
    expect(quizBab1).toBeCloseTo(70, 5);

    // 4. Pasca-Formatif Putaran 1 pada I1 (skor 60 -> 3/5 benar); I2 & I3 tetap
    const f1I1 = updateIndicatorMasteryEMA(quizI1, calculateScore(3, 5)); // 0.4*30 + 0.6*60 = 48
    const f1Bab1 = calculateChapterMastery([f1I1, quizI2, quizI3]); // (48+80+100)/3 = 76
    expect(f1I1).toBeCloseTo(48, 5);
    expect(f1Bab1).toBeCloseTo(76, 5);

    // 5. Pasca-Formatif Putaran 2 pada I1 (misal skor 100 -> 5/5 benar); I2 & I3 tetap
    const f2I1 = updateIndicatorMasteryEMA(f1I1, calculateScore(5, 5)); // 0.4*48 + 0.6*100 = 79.2
    const f2Bab1 = calculateChapterMastery([f2I1, quizI2, quizI3]); // (79.2+80+100)/3 = 86.4
    expect(f2I1).toBeCloseTo(79.2, 5);
    expect(f2Bab1).toBeCloseTo(86.4, 5);
    expect(formatForDisplay(f2Bab1)).toBe("86.40");
  });

  it("melakukan clamping Time Burden > 2 ke 2 sambil menyimpan nilai aktualnya", () => {
    const res = calculateTimeBurden(775, 310); // 2.50
    expect(res.isValid).toBe(true);
    expect(res.tbActual).toBeCloseTo(2.5, 5);
    expect(res.tbClamped).toBe(2);
    expect(res.wasClamped).toBe(true);
  });

  it("menandai Time Burden tidak valid bila ada butir belum pernah dibuka", () => {
    const res = calculateTimeBurdenFromItems([
      { durationSec: 40, referenceTimeSec: 35, opened: true },
      { durationSec: 0, referenceTimeSec: 35, opened: false },
    ]);
    expect(res.isValid).toBe(false);
    expect(res.tbActual).toBeNull();
    expect(res.tbClamped).toBeNull();
  });

  it("menangani EAB saat seluruh soal benar (0%) dan saat hanya satu kategori tersedia", () => {
    const allCorrect = calculateErrorAttemptBurden({
      kiErrors: 0,
      kiTotal: 3,
      ppErrors: 0,
      ppTotal: 3,
      completedRounds: 0,
    });
    expect(allCorrect.isValid).toBe(true);
    expect(allCorrect.ceErrorPct).toBe(0);
    expect(allCorrect.peErrorPct).toBe(0);
    expect(allCorrect.atBurden).toBe(0);
    expect(allCorrect.eab).toBe(0);

    // Hanya kategori KI tersedia (N_PP = 0) dan 1 putaran selesai (AT = 50)
    const partialCat = calculateErrorAttemptBurden({
      kiErrors: 1,
      kiTotal: 2,
      ppErrors: null,
      ppTotal: 0,
      completedRounds: 1,
    });
    expect(partialCat.isValid).toBe(true);
    expect(partialCat.componentsCount).toBe(2);
    expect(partialCat.ceErrorPct).toBe(50);
    expect(partialCat.peErrorPct).toBeNull();
    expect(partialCat.atBurden).toBe(50);
    expect(partialCat.eab).toBe(50);

    // Data tidak lengkap
    const incomplete = calculateErrorAttemptBurden({
      kiErrors: null,
      kiTotal: 3,
      ppErrors: 1,
      ppTotal: 3,
      completedRounds: 0,
    });
    expect(incomplete.isValid).toBe(false);
    expect(incomplete.eab).toBeNull();
  });
});
