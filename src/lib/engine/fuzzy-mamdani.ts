import { DEFAULT_FUZZY_CONFIG_V1 } from "./default-config";
import { roundForDisplay } from "./scoring";
import type {
  FuzzyEngineConfig,
  FuzzyThresholds,
  LinguisticLevel,
  MembershipCurve,
  PackageType,
} from "./types";

export interface FuzzyInputs {
  mastery: number;
  timeBurdenActual: number;
  errorAttemptBurden: number;
}

export interface FuzzyRunOptions {
  /** Sertakan 1.001 titik kurva agregasi untuk visualisasi SVG di Simulator Admin */
  includeAggregatedCurve?: boolean;
}

export interface RuleEvaluationTrace {
  code: string;
  mastery: LinguisticLevel;
  timeBurden: LinguisticLevel;
  errorAttemptBurden: LinguisticLevel;
  output: PackageType;
  muMastery: number;
  muTimeBurden: number;
  muErrorAttemptBurden: number;
  alpha: number;
}

export interface AggregatedCurvePoint {
  z: number;
  mu: number;
}

export interface FuzzyMamdaniTrace {
  configVersion: string;
  inputs: {
    mastery: number;
    timeBurdenActual: number;
    timeBurdenClamped: number;
    timeBurdenWasClamped: boolean;
    errorAttemptBurden: number;
  };
  fuzzification: {
    mastery: Record<LinguisticLevel, number>;
    timeBurden: Record<LinguisticLevel, number>;
    errorAttemptBurden: Record<LinguisticLevel, number>;
  };
  activeRules: RuleEvaluationTrace[];
  allRules: RuleEvaluationTrace[];
  outputMaxAlpha: Record<PackageType, number>;
  defuzzification: {
    pointsCount: number;
    step: number;
    numerator: number;
    denominator: number;
  };
  aggregatedCurve?: AggregatedCurvePoint[];
}

export interface FuzzyMamdaniResult {
  status: "VALID" | "NO_ACTIVE_RULE";
  /** Nilai centroid mentah presisi penuh (digunakan untuk pemetaan paket) */
  centroidRaw: number | null;
  /** Nilai centroid dibulatkan 2 desimal khusus untuk tampilan UI */
  centroidDisplay: number | null;
  /** Paket bantuan hasil pemetaan dari centroidRaw sebelum pembulatan */
  recommendedPackage: PackageType | null;
  trace: FuzzyMamdaniTrace;
}

export interface FuzzyVerificationPreset {
  id: string;
  name: string;
  category: "REPRESENTATIF" | "TITIK_BATAS_35" | "TITIK_BATAS_65" | "TUMPANG_TINDIH";
  description: string;
  inputs: FuzzyInputs;
  expectedPackage: PackageType;
}

/**
 * Evaluasi derajat keanggotaan μ(x) untuk bahu kiri, segitiga, dan bahu kanan.
 */
export function evaluateMembership(x: number, curve: MembershipCurve): number {
  if (!Number.isFinite(x)) {
    throw new Error("Nilai masukan x untuk evaluateMembership harus berupa angka valid.");
  }

  if (curve.shape === "left_shoulder") {
    const [a, b] = curve.params;
    if (b <= a) throw new Error("Parameter bahu kiri harus memenuhi a < b.");
    if (x <= a) return 1;
    if (x >= b) return 0;
    return (b - x) / (b - a);
  }

  if (curve.shape === "right_shoulder") {
    const [a, b] = curve.params;
    if (b <= a) throw new Error("Parameter bahu kanan harus memenuhi a < b.");
    if (x <= a) return 0;
    if (x >= b) return 1;
    return (x - a) / (b - a);
  }

  // triangle
  const [a, b, c] = curve.params;
  if (!(a < b && b < c)) {
    throw new Error("Parameter segitiga harus memenuhi a < b < c.");
  }
  if (x <= a || x >= c) return 0;
  if (x === b) return 1;
  if (x < b) return (x - a) / (b - a);
  return (c - x) / (c - b);
}

/**
 * Pemetaan nilai centroid mentah z* (SEBELUM pembulatan) ke paket bantuan:
 * - 0 <= z* < 35   -> REMEDIAL
 * - 35 <= z* < 65  -> REINFORCEMENT
 * - 65 <= z* <= 100 -> ADVANCE
 */
export function mapCentroidToPackage(
  centroidRaw: number,
  thresholds: Pick<
    FuzzyThresholds,
    "remedialUpperBound" | "reinforcementUpperBound"
  > = DEFAULT_FUZZY_CONFIG_V1.thresholds
): PackageType {
  if (centroidRaw < thresholds.remedialUpperBound) {
    return "REMEDIAL";
  }
  if (centroidRaw < thresholds.reinforcementUpperBound) {
    return "REINFORCEMENT";
  }
  return "ADVANCE";
}

/**
 * Menjalankan mesin inferensi Fuzzy Mamdani:
 * 1. Clamping Time Burden (> 2 diklem ke 2 saat fuzzifikasi, nilai aktual tetap dicatat)
 * 2. Fuzzifikasi 3 variabel masukan (Mastery, TB, EAB)
 * 3. Evaluasi 27 aturan JIKA–MAKA dengan operator MIN (α_r)
 * 4. Implikasi (MIN) & Agregasi (MAX) pada 1.001 titik diskret (0.0 .. 100.0, langkah 0.1)
 * 5. Defuzzifikasi centroid diskret z* dan pemetaan paket SEBELUM pembulatan
 */
export function runFuzzyMamdani(
  inputs: FuzzyInputs,
  config: FuzzyEngineConfig = DEFAULT_FUZZY_CONFIG_V1,
  options: FuzzyRunOptions = {}
): FuzzyMamdaniResult {
  const { membershipParams, rules, thresholds } = config;
  const clampMax = thresholds.timeBurdenClampMax;
  const tbActual = inputs.timeBurdenActual;
  const tbClamped = Math.min(Math.max(tbActual, 0), clampMax);
  const tbWasClamped = tbActual > clampMax;

  const masteryMu: Record<LinguisticLevel, number> = {
    RENDAH: evaluateMembership(inputs.mastery, membershipParams.mastery.RENDAH),
    SEDANG: evaluateMembership(inputs.mastery, membershipParams.mastery.SEDANG),
    TINGGI: evaluateMembership(inputs.mastery, membershipParams.mastery.TINGGI),
  };

  const timeBurdenMu: Record<LinguisticLevel, number> = {
    RENDAH: evaluateMembership(tbClamped, membershipParams.timeBurden.RENDAH),
    SEDANG: evaluateMembership(tbClamped, membershipParams.timeBurden.SEDANG),
    TINGGI: evaluateMembership(tbClamped, membershipParams.timeBurden.TINGGI),
  };

  const eabMu: Record<LinguisticLevel, number> = {
    RENDAH: evaluateMembership(
      inputs.errorAttemptBurden,
      membershipParams.errorAttemptBurden.RENDAH
    ),
    SEDANG: evaluateMembership(
      inputs.errorAttemptBurden,
      membershipParams.errorAttemptBurden.SEDANG
    ),
    TINGGI: evaluateMembership(
      inputs.errorAttemptBurden,
      membershipParams.errorAttemptBurden.TINGGI
    ),
  };

  const outputMaxAlpha: Record<PackageType, number> = {
    REMEDIAL: 0,
    REINFORCEMENT: 0,
    ADVANCE: 0,
  };

  const allRules: RuleEvaluationTrace[] = rules.map((rule) => {
    const muMastery = masteryMu[rule.mastery];
    const muTimeBurden = timeBurdenMu[rule.timeBurden];
    const muErrorAttemptBurden = eabMu[rule.errorAttemptBurden];
    const alpha = Math.min(muMastery, muTimeBurden, muErrorAttemptBurden);

    if (alpha > outputMaxAlpha[rule.output]) {
      outputMaxAlpha[rule.output] = alpha;
    }

    return {
      code: rule.code,
      mastery: rule.mastery,
      timeBurden: rule.timeBurden,
      errorAttemptBurden: rule.errorAttemptBurden,
      output: rule.output,
      muMastery,
      muTimeBurden,
      muErrorAttemptBurden,
      alpha,
    };
  });

  const activeRules = allRules.filter((r) => r.alpha > 0);

  // Defuzzifikasi Centroid Diskret 1.001 titik (z_k = 0.0, 0.1, ..., 100.0)
  const pointsCount = thresholds.defuzzificationPoints;
  const [outMin, outMax] = membershipParams.output.domain;
  const span = outMax - outMin;
  const step = pointsCount > 1 ? span / (pointsCount - 1) : 0;

  let numerator = 0;
  let denominator = 0;
  const aggregatedCurve: AggregatedCurvePoint[] | undefined =
    options.includeAggregatedCurve ? [] : undefined;

  for (let k = 0; k < pointsCount; k++) {
    // Hindari akumulasi drift floating-point: gunakan perkalian langsung lalu bagi (pointsCount - 1)
    const z = pointsCount > 1 ? outMin + (k * span) / (pointsCount - 1) : outMin;

    const muRem =
      outputMaxAlpha.REMEDIAL > 0
        ? Math.min(
            outputMaxAlpha.REMEDIAL,
            evaluateMembership(z, membershipParams.output.REMEDIAL)
          )
        : 0;
    const muReinf =
      outputMaxAlpha.REINFORCEMENT > 0
        ? Math.min(
            outputMaxAlpha.REINFORCEMENT,
            evaluateMembership(z, membershipParams.output.REINFORCEMENT)
          )
        : 0;
    const muAdv =
      outputMaxAlpha.ADVANCE > 0
        ? Math.min(
            outputMaxAlpha.ADVANCE,
            evaluateMembership(z, membershipParams.output.ADVANCE)
          )
        : 0;

    const muAgg = Math.max(muRem, muReinf, muAdv);
    numerator += z * muAgg;
    denominator += muAgg;

    if (aggregatedCurve) {
      aggregatedCurve.push({ z, mu: muAgg });
    }
  }

  const trace: FuzzyMamdaniTrace = {
    configVersion: config.version,
    inputs: {
      mastery: inputs.mastery,
      timeBurdenActual: tbActual,
      timeBurdenClamped: tbClamped,
      timeBurdenWasClamped: tbWasClamped,
      errorAttemptBurden: inputs.errorAttemptBurden,
    },
    fuzzification: {
      mastery: masteryMu,
      timeBurden: timeBurdenMu,
      errorAttemptBurden: eabMu,
    },
    activeRules,
    allRules,
    outputMaxAlpha,
    defuzzification: {
      pointsCount,
      step,
      numerator,
      denominator,
    },
    ...(aggregatedCurve ? { aggregatedCurve } : {}),
  };

  if (denominator === 0) {
    return {
      status: "NO_ACTIVE_RULE",
      centroidRaw: null,
      centroidDisplay: null,
      recommendedPackage: null,
      trace,
    };
  }

  const centroidRaw = numerator / denominator;
  const centroidDisplay = roundForDisplay(centroidRaw, 2);
  // PENTING: pemetaan paket wajib menggunakan centroidRaw sebelum pembulatan
  const recommendedPackage = mapCentroidToPackage(centroidRaw, thresholds);

  return {
    status: "VALID",
    centroidRaw,
    centroidDisplay,
    recommendedPackage,
    trace,
  };
}

/**
 * Preset 8 skenario verifikasi Fuzzy Mamdani (Tabel 3.8 PRD.md):
 * - 3 skenario paket utama (Remedial, Reinforcement, Advance)
 * - 4 skenario di kedua sisi batas 35 dan 65
 * - 1 skenario tumpang tindih multi-aturan (contoh Bab 1 & overlap transisi)
 */
export const FUZZY_VERIFICATION_PRESETS: readonly FuzzyVerificationPreset[] = [
  {
    id: "S1",
    name: "S1 — Remedial Representatif",
    category: "REPRESENTATIF",
    description: "Mastery rendah, beban waktu tinggi, beban kesalahan tinggi (aktivasi penuh Remedial).",
    inputs: { mastery: 25, timeBurdenActual: 1.6, errorAttemptBurden: 85 },
    expectedPackage: "REMEDIAL",
  },
  {
    id: "S2",
    name: "S2 — Reinforcement Representatif",
    category: "REPRESENTATIF",
    description: "Mastery sedang, beban waktu rendah, beban kesalahan sedang (aktivasi penuh Reinforcement, centroid eksak 50.00).",
    inputs: { mastery: 65, timeBurdenActual: 0.7, errorAttemptBurden: 50 },
    expectedPackage: "REINFORCEMENT",
  },
  {
    id: "S3",
    name: "S3 — Advance Representatif",
    category: "REPRESENTATIF",
    description: "Mastery tinggi, beban waktu rendah, beban kesalahan rendah (aktivasi penuh Advance).",
    inputs: { mastery: 95, timeBurdenActual: 0.6, errorAttemptBurden: 10 },
    expectedPackage: "ADVANCE",
  },
  {
    id: "S4",
    name: "S4 — Sisi Bawah Batas 35 (Remedial)",
    category: "TITIK_BATAS_35",
    description: "Titik transisi tepat di bawah ambang 35 (z* < 35) sehingga dipetakan ke Remedial.",
    inputs: { mastery: 52, timeBurdenActual: 1.0, errorAttemptBurden: 25 },
    expectedPackage: "REMEDIAL",
  },
  {
    id: "S5",
    name: "S5 — Sisi Atas Batas 35 (Reinforcement)",
    category: "TITIK_BATAS_35",
    description: "Titik transisi tepat di atas ambang 35 (z* >= 35) sehingga dipetakan ke Reinforcement.",
    inputs: { mastery: 53, timeBurdenActual: 1.0, errorAttemptBurden: 25 },
    expectedPackage: "REINFORCEMENT",
  },
  {
    id: "S6",
    name: "S6 — Sisi Bawah Batas 65 (Reinforcement)",
    category: "TITIK_BATAS_65",
    description: "Titik transisi tepat di bawah ambang 65 (z* < 65) sehingga dipetakan ke Reinforcement.",
    inputs: { mastery: 77, timeBurdenActual: 0.85, errorAttemptBurden: 25 },
    expectedPackage: "REINFORCEMENT",
  },
  {
    id: "S7",
    name: "S7 — Sisi Atas Batas 65 (Advance)",
    category: "TITIK_BATAS_65",
    description: "Titik transisi tepat di atas ambang 65 (z* >= 65) sehingga dipetakan ke Advance.",
    inputs: { mastery: 78, timeBurdenActual: 0.85, errorAttemptBurden: 25 },
    expectedPackage: "ADVANCE",
  },
  {
    id: "S8",
    name: "S8 — Tumpang Tindih Multi-Aturan (Contoh Bab 1)",
    category: "TUMPANG_TINDIH",
    description: "Skenario contoh Bab 1 (M=50, TB=1.50, EAB=33.33) yang mengaktifkan beberapa aturan Remedial & Reinforcement sekaligus.",
    inputs: { mastery: 50, timeBurdenActual: 1.5, errorAttemptBurden: 100 / 3 },
    expectedPackage: "REMEDIAL",
  },
];
