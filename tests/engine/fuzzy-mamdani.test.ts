import { describe, expect, it } from "vitest";
import {
  DEFAULT_FUZZY_CONFIG_V1,
  FUZZY_VERIFICATION_PRESETS,
  evaluateMembership,
  mapCentroidToPackage,
  runFuzzyMamdani,
  type FuzzyEngineConfig,
  type LinguisticLevel,
} from "@/lib/engine";

/**
 * Verifikator manual independen sesuai rumus eksplisit PRD Subbab 4.4:
 * Menghitung centroid diskret 1.001 titik (k = 0..1000, z_k = k * 0.1)
 * langsung dari kurva keluaran Remedial (15, 40), Reinforcement (25, 50, 75), Advance (60, 85)
 * tanpa berbagi implementasi dengan `runFuzzyMamdani`.
 */
function independentManualCentroid1001(
  alphaRem: number,
  alphaReinf: number,
  alphaAdv: number
): number {
  const leftShoulder = (z: number, a: number, b: number) =>
    z <= a ? 1 : z >= b ? 0 : (b - z) / (b - a);
  const triangle = (z: number, a: number, b: number, c: number) =>
    z <= a || z >= c ? 0 : z === b ? 1 : z < b ? (z - a) / (b - a) : (c - z) / (c - b);
  const rightShoulder = (z: number, a: number, b: number) =>
    z <= a ? 0 : z >= b ? 1 : (z - a) / (b - a);

  let num = 0;
  let den = 0;
  for (let k = 0; k <= 1000; k++) {
    const z = k * 0.1;
    const mu = Math.max(
      Math.min(alphaRem, leftShoulder(z, 15, 40)),
      Math.min(alphaReinf, triangle(z, 25, 50, 75)),
      Math.min(alphaAdv, rightShoulder(z, 60, 85))
    );
    num += z * mu;
    den += mu;
  }
  return num / den;
}

describe("fuzzy-mamdani — spesifikasi PRD Subbab 4.4 & 8 skenario verifikasi", () => {
  it("mengevaluasi fungsi keanggotaan bahu kiri, segitiga, dan bahu kanan dengan presisi", () => {
    const { mastery } = DEFAULT_FUZZY_CONFIG_V1.membershipParams;

    // Bahu kiri (40, 60)
    expect(evaluateMembership(0, mastery.RENDAH)).toBe(1);
    expect(evaluateMembership(40, mastery.RENDAH)).toBe(1);
    expect(evaluateMembership(50, mastery.RENDAH)).toBeCloseTo(0.5, 6);
    expect(evaluateMembership(60, mastery.RENDAH)).toBe(0);
    expect(evaluateMembership(100, mastery.RENDAH)).toBe(0);

    // Segitiga (45, 65, 85)
    expect(evaluateMembership(45, mastery.SEDANG)).toBe(0);
    expect(evaluateMembership(55, mastery.SEDANG)).toBeCloseTo(0.5, 6);
    expect(evaluateMembership(65, mastery.SEDANG)).toBe(1);
    expect(evaluateMembership(75, mastery.SEDANG)).toBeCloseTo(0.5, 6);
    expect(evaluateMembership(85, mastery.SEDANG)).toBe(0);

    // Bahu kanan (70, 90)
    expect(evaluateMembership(70, mastery.TINGGI)).toBe(0);
    expect(evaluateMembership(80, mastery.TINGGI)).toBeCloseTo(0.5, 6);
    expect(evaluateMembership(90, mastery.TINGGI)).toBe(1);
    expect(evaluateMembership(100, mastery.TINGGI)).toBe(1);
  });

  it("memuat tepat 27 aturan unik R01–R27 yang mencakup seluruh kombinasi 3x3x3", () => {
    const rules = DEFAULT_FUZZY_CONFIG_V1.rules;
    expect(rules).toHaveLength(27);

    const levels: LinguisticLevel[] = ["RENDAH", "SEDANG", "TINGGI"];
    const combos = new Set(
      rules.map((r) => `${r.mastery}|${r.timeBurden}|${r.errorAttemptBurden}`)
    );
    expect(combos.size).toBe(27);

    for (const m of levels) {
      for (const tb of levels) {
        for (const eab of levels) {
          expect(combos.has(`${m}|${tb}|${eab}`)).toBe(true);
        }
      }
    }

    // Spot-check aturan kritis dari tabel PRD 4.4.B
    const byCode = new Map(rules.map((r) => [r.code, r]));
    expect(byCode.get("R01")?.output).toBe("REMEDIAL");
    expect(byCode.get("R14")?.output).toBe("REINFORCEMENT");
    expect(byCode.get("R15")?.output).toBe("REMEDIAL");
    expect(byCode.get("R16")?.output).toBe("REINFORCEMENT");
    expect(byCode.get("R17")?.output).toBe("REMEDIAL");
    expect(byCode.get("R19")?.output).toBe("ADVANCE");
    expect(byCode.get("R21")?.output).toBe("REINFORCEMENT");
    expect(byCode.get("R22")?.output).toBe("ADVANCE");
    expect(byCode.get("R23")?.output).toBe("REINFORCEMENT");
    expect(byCode.get("R27")?.output).toBe("REINFORCEMENT");
  });

  it("menggunakan tepat 1.001 titik diskret (0.0 .. 100.0, Δz = 0.1) dan centroid eksak 50.00 pada Reinforcement murni", () => {
    // M=65 (100% Sedang), TB=0.70 (100% Rendah), EAB=50 (100% Sedang + 0.143 Tinggi)
    // Hanya R11 & R12 aktif -> keduanya REINFORCEMENT dengan max alpha = 1.0
    const res = runFuzzyMamdani(
      { mastery: 65, timeBurdenActual: 0.7, errorAttemptBurden: 50 },
      DEFAULT_FUZZY_CONFIG_V1,
      { includeAggregatedCurve: true }
    );
    expect(res.status).toBe("VALID");
    expect(res.trace.defuzzification.pointsCount).toBe(1001);
    expect(res.trace.defuzzification.step).toBeCloseTo(0.1, 10);
    expect(res.trace.aggregatedCurve).toHaveLength(1001);
    expect(res.trace.aggregatedCurve![0].z).toBe(0);
    expect(res.trace.aggregatedCurve![1000].z).toBe(100);
    expect(res.trace.outputMaxAlpha).toEqual({
      REMEDIAL: 0,
      REINFORCEMENT: 1,
      ADVANCE: 0,
    });
    expect(res.centroidRaw).toBeCloseTo(50, 5);
    expect(res.recommendedPackage).toBe("REINFORCEMENT");
  });

  it("meloloskan seluruh 8 skenario verifikasi (Tabel 3.8) dengan toleransi numerik <= 0.01", () => {
    expect(FUZZY_VERIFICATION_PRESETS).toHaveLength(8);

    const resultsById = new Map<string, ReturnType<typeof runFuzzyMamdani>>();

    for (const preset of FUZZY_VERIFICATION_PRESETS) {
      const res = runFuzzyMamdani(preset.inputs, DEFAULT_FUZZY_CONFIG_V1);
      resultsById.set(preset.id, res);

      expect(res.status).toBe("VALID");
      expect(res.centroidRaw).not.toBeNull();
      expect(res.recommendedPackage).toBe(preset.expectedPackage);

      // Verifikasi terhadap implementasi manual independen 1.001 titik (toleransi <= 0.01)
      const manualZ = independentManualCentroid1001(
        res.trace.outputMaxAlpha.REMEDIAL,
        res.trace.outputMaxAlpha.REINFORCEMENT,
        res.trace.outputMaxAlpha.ADVANCE
      );
      expect(Math.abs(res.centroidRaw! - manualZ)).toBeLessThanOrEqual(0.01);
    }

    // Verifikasi 3 skenario representatif (S1, S2, S3) & simetri bahu kiri/kanan (15,40) <-> (60,85)
    expect(resultsById.get("S1")!.centroidRaw!).toBeCloseTo(14.67, 2);
    expect(resultsById.get("S2")!.centroidRaw!).toBeCloseTo(50.0, 2);
    expect(resultsById.get("S3")!.centroidRaw!).toBeCloseTo(85.33, 2);
    expect(
      resultsById.get("S1")!.centroidRaw! + resultsById.get("S3")!.centroidRaw!
    ).toBeCloseTo(100, 5);

    // Verifikasi 4 titik batas berada tepat di kedua sisi ambang 35 dan 65
    const s4 = resultsById.get("S4")!;
    const s5 = resultsById.get("S5")!;
    expect(s4.centroidRaw!).toBeLessThan(35);
    expect(s4.centroidRaw!).toBeGreaterThan(32);
    expect(s5.centroidRaw!).toBeGreaterThanOrEqual(35);
    expect(s5.centroidRaw!).toBeLessThan(38);

    const s6 = resultsById.get("S6")!;
    const s7 = resultsById.get("S7")!;
    expect(s6.centroidRaw!).toBeLessThan(65);
    expect(s6.centroidRaw!).toBeGreaterThan(62);
    expect(s7.centroidRaw!).toBeGreaterThanOrEqual(65);
    expect(s7.centroidRaw!).toBeLessThan(68);

    // Verifikasi S8 (contoh Bab 1: M=50, TB=1.50, EAB=33.33) mengaktifkan 4 aturan overlap
    const s8 = resultsById.get("S8")!;
    expect(s8.trace.activeRules.map((r) => r.code)).toEqual([
      "R07",
      "R08",
      "R16",
      "R17",
    ]);
    expect(s8.trace.outputMaxAlpha.REMEDIAL).toBeCloseTo(1 / 3, 5);
    expect(s8.trace.outputMaxAlpha.REINFORCEMENT).toBeCloseTo(0.25, 5);
    expect(s8.trace.outputMaxAlpha.ADVANCE).toBe(0);
    expect(s8.centroidRaw!).toBeCloseTo(33.35, 2);
    expect(s8.recommendedPackage).toBe("REMEDIAL");
  });

  it("memetakan paket menggunakan centroid mentah SEBELUM pembulatan 2 angka desimal", () => {
    // 34.996 dibulatkan menjadi 35.00 untuk tampilan, tetapi WAJIB tetap REMEDIAL (< 35)
    expect(mapCentroidToPackage(34.996)).toBe("REMEDIAL");
    expect(mapCentroidToPackage(34.9999)).toBe("REMEDIAL");
    expect(mapCentroidToPackage(35.0)).toBe("REINFORCEMENT");

    // 64.996 dibulatkan menjadi 65.00 untuk tampilan, tetapi WAJIB tetap REINFORCEMENT (< 65)
    expect(mapCentroidToPackage(64.996)).toBe("REINFORCEMENT");
    expect(mapCentroidToPackage(64.9999)).toBe("REINFORCEMENT");
    expect(mapCentroidToPackage(65.0)).toBe("ADVANCE");
  });

  it("melakukan clamping Time Burden > 2 saat fuzzifikasi tanpa menghilangkan tbActual", () => {
    const resClamped = runFuzzyMamdani({
      mastery: 50,
      timeBurdenActual: 2.85,
      errorAttemptBurden: 33.33,
    });
    const resAtTwo = runFuzzyMamdani({
      mastery: 50,
      timeBurdenActual: 2.0,
      errorAttemptBurden: 33.33,
    });

    expect(resClamped.trace.inputs.timeBurdenActual).toBe(2.85);
    expect(resClamped.trace.inputs.timeBurdenClamped).toBe(2);
    expect(resClamped.trace.inputs.timeBurdenWasClamped).toBe(true);
    expect(resClamped.centroidRaw).toBe(resAtTwo.centroidRaw);
    expect(resClamped.recommendedPackage).toBe(resAtTwo.recommendedPackage);
  });

  it("mencatat status NO_ACTIVE_RULE jika tidak ada aturan yang aktif", () => {
    const emptyRulesConfig: FuzzyEngineConfig = {
      ...DEFAULT_FUZZY_CONFIG_V1,
      rules: [],
    };
    const res = runFuzzyMamdani(
      { mastery: 50, timeBurdenActual: 1.0, errorAttemptBurden: 50 },
      emptyRulesConfig
    );
    expect(res.status).toBe("NO_ACTIVE_RULE");
    expect(res.centroidRaw).toBeNull();
    expect(res.centroidDisplay).toBeNull();
    expect(res.recommendedPackage).toBeNull();
  });
});
