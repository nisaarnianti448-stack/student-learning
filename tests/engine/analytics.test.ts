import { describe, expect, it } from "vitest";
import {
  calculateDescriptiveStats,
  calculateNGain,
  calculateScoreDiff,
  summarizePrePostCohort,
} from "@/lib/engine";

describe("analytics — N-Gain, nilai negatif, pretest = 100, dan statistik deskriptif", () => {
  it("menghitung N-Gain normal, negatif, dan UNDEFINED saat Pretest = 100", () => {
    // Normal (Tinggi): Pre=50, Post=85 -> (85-50)/(100-50) = 0.70
    const high = calculateNGain(50, 85);
    expect(high.status).toBe("DEFINED");
    expect(high.value).toBeCloseTo(0.7, 6);
    expect(high.category).toBe("TINGGI");

    // Normal (Sedang): Pre=40, Post=70 -> 30/60 = 0.50
    const med = calculateNGain(40, 70);
    expect(med.value).toBeCloseTo(0.5, 6);
    expect(med.category).toBe("SEDANG");

    // Normal (Rendah): Pre=50, Post=60 -> 10/50 = 0.20
    const low = calculateNGain(50, 60);
    expect(low.value).toBeCloseTo(0.2, 6);
    expect(low.category).toBe("RENDAH");

    // Negatif: Pre=60, Post=50 -> -10/40 = -0.25 (dipertahankan apa adanya)
    const neg = calculateNGain(60, 50);
    expect(neg.status).toBe("DEFINED");
    expect(neg.value).toBeCloseTo(-0.25, 6);
    expect(neg.category).toBe("NEGATIF");

    // Pretest = 100 -> UNDEFINED / null (tidak dibagi nol)
    const undef = calculateNGain(100, 100);
    expect(undef.status).toBe("UNDEFINED");
    expect(undef.value).toBeNull();
    expect(undef.category).toBe("UNDEFINED");

    const undefDrop = calculateNGain(100, 90);
    expect(undefDrop.status).toBe("UNDEFINED");
    expect(undefDrop.value).toBeNull();
  });

  it("menghitung statistik deskriptif (n, min, max, mean, sampleSD, populationSD)", () => {
    const empty = calculateDescriptiveStats([]);
    expect(empty.n).toBe(0);
    expect(empty.mean).toBeNull();
    expect(empty.sampleSD).toBeNull();

    const single = calculateDescriptiveStats([80]);
    expect(single.n).toBe(1);
    expect(single.mean).toBe(80);
    expect(single.sampleSD).toBeNull();
    expect(single.populationSD).toBe(0);

    // Data [10, 20, 30]: mean = 20, sampleSD = 10
    const stats = calculateDescriptiveStats([10, 20, 30]);
    expect(stats.n).toBe(3);
    expect(stats.min).toBe(10);
    expect(stats.max).toBe(30);
    expect(stats.mean).toBe(20);
    expect(stats.sampleSD).toBeCloseTo(10, 6);
    expect(stats.populationSD).toBeCloseTo(Math.sqrt(200 / 3), 6);
  });

  it("mempertahankan N-Gain negatif dalam rata-rata kohort dan mengecualikan pretest = 100", () => {
    const summary = summarizePrePostCohort([
      { userId: "u1", pretestScore: 50, posttestScore: 85 }, // diff +35, g = +0.70
      { userId: "u2", pretestScore: 60, posttestScore: 50 }, // diff -10, g = -0.25 (negatif dipertahankan)
      { userId: "u3", pretestScore: 100, posttestScore: 100 }, // diff 0, g = UNDEFINED (dikeluarkan)
      { userId: "u4", pretestScore: 40, posttestScore: null }, // tidak lengkap
      { userId: "u5", pretestScore: null, posttestScore: null }, // belum aktif
    ]);

    expect(calculateScoreDiff(50, 85)).toBe(35);
    expect(summary.nTarget).toBe(5);
    expect(summary.nActive).toBe(4);
    expect(summary.nCompletePairs).toBe(3);
    expect(summary.nEligibleNGain).toBe(2);
    expect(summary.nUndefinedNGain).toBe(1);

    // Rata-rata N-Gain individual: (0.70 + (-0.25)) / 2 = 0.225
    expect(summary.nGainStats.n).toBe(2);
    expect(summary.nGainStats.mean).toBeCloseTo(0.225, 6);
    expect(summary.nGainStats.min).toBeCloseTo(-0.25, 6);
    expect(summary.nGainStats.max).toBeCloseTo(0.7, 6);
  });
});
