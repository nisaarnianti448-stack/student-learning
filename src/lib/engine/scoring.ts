import type { EmaWeights } from "./types";

export const DEFAULT_EMA_WEIGHTS: EmaWeights = {
  previousWeight: 0.4,
  latestWeight: 0.6,
};

/**
 * Menghitung skor asesmen skala 0–100:
 * S = (B / N) * 100, dengan N > 0.
 */
export function calculateScore(correctCount: number, totalCount: number): number {
  if (!Number.isFinite(totalCount) || totalCount <= 0) {
    throw new Error("totalCount harus lebih besar dari 0.");
  }
  if (!Number.isFinite(correctCount) || correctCount < 0 || correctCount > totalCount) {
    throw new Error("correctCount harus berada di rentang [0, totalCount].");
  }
  return (correctCount / totalCount) * 100;
}

/**
 * Mastery awal indikator pasca-Pretest: M_{i,0} = P_i.
 */
export function calculateInitialIndicatorMastery(
  correctCount: number,
  totalCount: number
): number {
  return calculateScore(correctCount, totalCount);
}

/**
 * Pembaruan mastery indikator menggunakan Exponential Moving Average (EMA):
 * M_{i,baru} = w_prev * M_{i,sebelumnya} + w_latest * S_{i,terbaru}
 * Default: 0.4 * M_prev + 0.6 * S_latest.
 * Mempertahankan presisi floating-point penuh.
 */
export function updateIndicatorMasteryEMA(
  previousMastery: number,
  latestScore: number,
  weights: EmaWeights = DEFAULT_EMA_WEIGHTS
): number {
  if (!Number.isFinite(previousMastery) || !Number.isFinite(latestScore)) {
    throw new Error("previousMastery dan latestScore harus berupa angka valid.");
  }
  const { previousWeight, latestWeight } = weights;
  if (
    !Number.isFinite(previousWeight) ||
    !Number.isFinite(latestWeight) ||
    previousWeight < 0 ||
    latestWeight < 0 ||
    Math.abs(previousWeight + latestWeight - 1) > 1e-9
  ) {
    throw new Error("Bobot EMA harus non-negatif dan berjumlah 1.0.");
  }
  return previousWeight * previousMastery + latestWeight * latestScore;
}

/**
 * Menghitung mastery bab sebagai rata-rata berbobot sama dari indikator-indikatornya:
 * M_c = (M_{c,1} + M_{c,2} + M_{c,3}) / 3.
 */
export function calculateChapterMastery(indicatorMasteries: readonly number[]): number {
  if (indicatorMasteries.length === 0) {
    throw new Error("indicatorMasteries tidak boleh kosong.");
  }
  let sum = 0;
  for (const val of indicatorMasteries) {
    if (!Number.isFinite(val)) {
      throw new Error("Semua nilai mastery indikator harus berupa angka valid.");
    }
    sum += val;
  }
  return sum / indicatorMasteries.length;
}

/**
 * Pembulatan khusus tampilan UI (2 angka di belakang koma).
 * PENTING: Jangan digunakan sebelum pemetaan paket Fuzzy atau uji ambang ketuntasan.
 */
export function roundForDisplay(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function formatForDisplay(value: number, decimals = 2): string {
  return roundForDisplay(value, decimals).toFixed(decimals);
}
