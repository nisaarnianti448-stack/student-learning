export type NGainCategory = "TINGGI" | "SEDANG" | "RENDAH" | "NEGATIF" | "UNDEFINED";

export interface NGainResult {
  value: number | null;
  status: "DEFINED" | "UNDEFINED";
  category: NGainCategory;
}

export interface DescriptiveStats {
  n: number;
  min: number | null;
  max: number | null;
  mean: number | null;
  sampleSD: number | null;
  populationSD: number | null;
}

export interface PrePostStudentRecord {
  userId: string;
  pretestScore: number | null;
  posttestScore: number | null;
}

export interface PrePostRowAnalysis {
  userId: string;
  pretestScore: number | null;
  posttestScore: number | null;
  scoreDiff: number | null;
  nGain: NGainResult;
  isCompletePair: boolean;
}

export interface PrePostCohortSummary {
  nTarget: number;
  nActive: number;
  nCompletePairs: number;
  nEligibleNGain: number;
  nUndefinedNGain: number;
  pretestStats: DescriptiveStats;
  posttestStats: DescriptiveStats;
  scoreDiffStats: DescriptiveStats;
  nGainStats: DescriptiveStats;
  rows: PrePostRowAnalysis[];
}

/**
 * Selisih skor (Posttest - Pretest) dalam poin.
 */
export function calculateScoreDiff(pretest: number, posttest: number): number {
  return posttest - pretest;
}

/**
 * Menghitung N-Gain individual:
 * g_j = (Y_j - X_j) / (100 - X_j) untuk X_j < 100.
 * - Jika X_j === 100 (atau >= 100), kembalikan value: null & status: "UNDEFINED" (jangan bagi nol).
 * - Nilai N-Gain negatif dipertahankan apa adanya (tidak diklem ke 0).
 */
export function calculateNGain(pretest: number, posttest: number): NGainResult {
  if (!Number.isFinite(pretest) || !Number.isFinite(posttest)) {
    throw new Error("Skor pretest dan posttest harus berupa angka valid.");
  }

  if (pretest >= 100) {
    return {
      value: null,
      status: "UNDEFINED",
      category: "UNDEFINED",
    };
  }

  const value = (posttest - pretest) / (100 - pretest);
  let category: NGainCategory;
  if (value < 0) {
    category = "NEGATIF";
  } else if (value < 0.3) {
    category = "RENDAH";
  } else if (value < 0.7) {
    category = "SEDANG";
  } else {
    category = "TINGGI";
  }

  return {
    value,
    status: "DEFINED",
    category,
  };
}

/**
 * Menghitung statistik deskriptif (n, min, max, mean, sampleSD, populationSD).
 */
export function calculateDescriptiveStats(values: readonly number[]): DescriptiveStats {
  const n = values.length;
  if (n === 0) {
    return {
      n: 0,
      min: null,
      max: null,
      mean: null,
      sampleSD: null,
      populationSD: null,
    };
  }

  let min = values[0];
  let max = values[0];
  let sum = 0;

  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
    sum += v;
  }

  const mean = sum / n;
  let sumSqDiff = 0;
  for (const v of values) {
    const diff = v - mean;
    sumSqDiff += diff * diff;
  }

  const populationSD = Math.sqrt(sumSqDiff / n);
  const sampleSD = n > 1 ? Math.sqrt(sumSqDiff / (n - 1)) : null;

  return {
    n,
    min,
    max,
    mean,
    sampleSD,
    populationSD,
  };
}

/**
 * Ringkasan analisis Pretest–Posttest dan N-Gain untuk kebutuhan Export Bab IV (Sheet 1).
 * Nilai N-Gain negatif tetap masuk ke dalam rata-rata N-Gain individual;
 * hanya pasangan dengan X_j === 100 (`UNDEFINED`) yang dikeluarkan dari perhitungan rata-rata N-Gain.
 */
export function summarizePrePostCohort(
  records: readonly PrePostStudentRecord[]
): PrePostCohortSummary {
  const rows: PrePostRowAnalysis[] = [];
  const completePretests: number[] = [];
  const completePosttests: number[] = [];
  const completeDiffs: number[] = [];
  const eligibleNGains: number[] = [];

  let nActive = 0;
  let nCompletePairs = 0;
  let nUndefinedNGain = 0;

  for (const rec of records) {
    const hasPre = rec.pretestScore !== null && Number.isFinite(rec.pretestScore);
    const hasPost = rec.posttestScore !== null && Number.isFinite(rec.posttestScore);

    if (hasPre || hasPost) nActive++;

    if (hasPre && hasPost) {
      nCompletePairs++;
      const pre = rec.pretestScore!;
      const post = rec.posttestScore!;
      const diff = calculateScoreDiff(pre, post);
      const nGain = calculateNGain(pre, post);

      completePretests.push(pre);
      completePosttests.push(post);
      completeDiffs.push(diff);

      if (nGain.status === "DEFINED" && nGain.value !== null) {
        eligibleNGains.push(nGain.value);
      } else {
        nUndefinedNGain++;
      }

      rows.push({
        userId: rec.userId,
        pretestScore: pre,
        posttestScore: post,
        scoreDiff: diff,
        nGain,
        isCompletePair: true,
      });
    } else {
      rows.push({
        userId: rec.userId,
        pretestScore: rec.pretestScore,
        posttestScore: rec.posttestScore,
        scoreDiff: null,
        nGain: { value: null, status: "UNDEFINED", category: "UNDEFINED" },
        isCompletePair: false,
      });
    }
  }

  return {
    nTarget: records.length,
    nActive,
    nCompletePairs,
    nEligibleNGain: eligibleNGains.length,
    nUndefinedNGain,
    pretestStats: calculateDescriptiveStats(completePretests),
    posttestStats: calculateDescriptiveStats(completePosttests),
    scoreDiffStats: calculateDescriptiveStats(completeDiffs),
    nGainStats: calculateDescriptiveStats(eligibleNGains),
    rows,
  };
}
