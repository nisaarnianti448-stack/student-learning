export interface TimeBurdenItem {
  durationSec: number | null | undefined;
  referenceTimeSec: number;
  /** Menandakan apakah butir pernah dibuka oleh mahasiswa (openedAt !== null) */
  opened?: boolean;
}

export interface TimeBurdenResult {
  isValid: boolean;
  actualTotalSec: number | null;
  referenceTotalSec: number;
  /** Nilai aktual TB = t_aktual / t_referensi (disimpan apa adanya di database) */
  tbActual: number | null;
  /** Nilai TB setelah clamping ke [0, clampMax] untuk fuzzifikasi */
  tbClamped: number | null;
  wasClamped: boolean;
  invalidReason?: string;
}

export interface ErrorAttemptBurdenInput {
  kiErrors: number | null;
  kiTotal: number;
  ppErrors: number | null;
  ppTotal: number;
  /** Jumlah putaran formatif selesai pada bab (0 saat evaluasi awal pasca-Pretest) */
  completedRounds: number;
  maxRounds?: number;
  /** Opsional: set false bila catatan jawaban per kategori belum lengkap */
  isDataComplete?: boolean;
}

export interface ErrorAttemptBurdenResult {
  isValid: boolean;
  ceErrorPct: number | null;
  peErrorPct: number | null;
  atBurden: number;
  componentsCount: number;
  eab: number | null;
  invalidReason?: string;
}

/**
 * Menghitung Time Burden (TB_c) dari daftar butir soal pada satu bab.
 * - Valid hanya jika seluruh butir memiliki catatan waktu aktual, pernah dibuka (bila `opened` disediakan),
 *   dan total waktu acuan > 0.
 * - Jika TB > clampMax (default 2), `tbClamped` diklem ke 2 sementara `tbActual` dipertahankan utuh.
 */
export function calculateTimeBurdenFromItems(
  items: readonly TimeBurdenItem[],
  clampMax = 2
): TimeBurdenResult {
  if (items.length === 0) {
    return {
      isValid: false,
      actualTotalSec: null,
      referenceTotalSec: 0,
      tbActual: null,
      tbClamped: null,
      wasClamped: false,
      invalidReason: "Daftar butir kosong.",
    };
  }

  let referenceTotalSec = 0;
  let actualTotalSec = 0;

  for (const item of items) {
    if (!Number.isFinite(item.referenceTimeSec) || item.referenceTimeSec <= 0) {
      return {
        isValid: false,
        actualTotalSec: null,
        referenceTotalSec: 0,
        tbActual: null,
        tbClamped: null,
        wasClamped: false,
        invalidReason: "Waktu acuan butir harus > 0.",
      };
    }
    referenceTotalSec += item.referenceTimeSec;

    if (item.opened === false) {
      return {
        isValid: false,
        actualTotalSec: null,
        referenceTotalSec,
        tbActual: null,
        tbClamped: null,
        wasClamped: false,
        invalidReason: "Terdapat butir yang belum pernah dibuka saat waktu habis.",
      };
    }

    if (
      item.durationSec === null ||
      item.durationSec === undefined ||
      !Number.isFinite(item.durationSec) ||
      item.durationSec < 0
    ) {
      return {
        isValid: false,
        actualTotalSec: null,
        referenceTotalSec,
        tbActual: null,
        tbClamped: null,
        wasClamped: false,
        invalidReason: "Catatan durasi aktual per butir tidak lengkap.",
      };
    }

    actualTotalSec += item.durationSec;
  }

  return calculateTimeBurden(actualTotalSec, referenceTotalSec, clampMax);
}

/**
 * Menghitung Time Burden (TB_c) langsung dari total durasi aktual & total waktu acuan.
 */
export function calculateTimeBurden(
  actualTotalSec: number | null | undefined,
  referenceTotalSec: number,
  clampMax = 2
): TimeBurdenResult {
  if (!Number.isFinite(referenceTotalSec) || referenceTotalSec <= 0) {
    return {
      isValid: false,
      actualTotalSec: null,
      referenceTotalSec: 0,
      tbActual: null,
      tbClamped: null,
      wasClamped: false,
      invalidReason: "Total waktu acuan harus > 0.",
    };
  }

  if (
    actualTotalSec === null ||
    actualTotalSec === undefined ||
    !Number.isFinite(actualTotalSec) ||
    actualTotalSec < 0
  ) {
    return {
      isValid: false,
      actualTotalSec: null,
      referenceTotalSec,
      tbActual: null,
      tbClamped: null,
      wasClamped: false,
      invalidReason: "Total durasi aktual tidak valid atau belum lengkap.",
    };
  }

  const tbActual = actualTotalSec / referenceTotalSec;
  const wasClamped = tbActual > clampMax;
  const tbClamped = Math.min(Math.max(tbActual, 0), clampMax);

  return {
    isValid: true,
    actualTotalSec,
    referenceTotalSec,
    tbActual,
    tbClamped,
    wasClamped,
  };
}

/**
 * Menghitung Error-Attempt Burden (EAB_c):
 * - AT_n = (R_c / R_max) * 100  (R_max = 2)
 * - CE_n = (E_KI / N_KI) * 100  (jika N_KI > 0)
 * - PE_n = (E_PP / N_PP) * 100  (jika N_PP > 0)
 * - EAB_c = rata-rata seluruh komponen tersedia pada V_c.
 */
export function calculateErrorAttemptBurden(
  input: ErrorAttemptBurdenInput
): ErrorAttemptBurdenResult {
  const maxRounds = input.maxRounds ?? 2;
  if (!Number.isFinite(maxRounds) || maxRounds <= 0) {
    throw new Error("maxRounds harus > 0.");
  }

  const atBurden = Math.min(Math.max((input.completedRounds / maxRounds) * 100, 0), 100);

  if (input.isDataComplete === false) {
    return {
      isValid: false,
      ceErrorPct: null,
      peErrorPct: null,
      atBurden,
      componentsCount: 0,
      eab: null,
      invalidReason: "Catatan jawaban per kategori belum lengkap.",
    };
  }

  if (input.kiTotal <= 0 && input.ppTotal <= 0) {
    return {
      isValid: false,
      ceErrorPct: null,
      peErrorPct: null,
      atBurden,
      componentsCount: 0,
      eab: null,
      invalidReason: "Tidak ada butir kategori KI maupun PP pada cakupan bab.",
    };
  }

  let ceErrorPct: number | null = null;
  if (input.kiTotal > 0) {
    if (
      input.kiErrors === null ||
      !Number.isFinite(input.kiErrors) ||
      input.kiErrors < 0 ||
      input.kiErrors > input.kiTotal
    ) {
      return {
        isValid: false,
        ceErrorPct: null,
        peErrorPct: null,
        atBurden,
        componentsCount: 0,
        eab: null,
        invalidReason: "Jumlah kesalahan kategori Konsep/Interpretasi tidak valid atau belum lengkap.",
      };
    }
    ceErrorPct = (input.kiErrors / input.kiTotal) * 100;
  }

  let peErrorPct: number | null = null;
  if (input.ppTotal > 0) {
    if (
      input.ppErrors === null ||
      !Number.isFinite(input.ppErrors) ||
      input.ppErrors < 0 ||
      input.ppErrors > input.ppTotal
    ) {
      return {
        isValid: false,
        ceErrorPct: null,
        peErrorPct: null,
        atBurden,
        componentsCount: 0,
        eab: null,
        invalidReason: "Jumlah kesalahan kategori Prosedur/Perhitungan tidak valid atau belum lengkap.",
      };
    }
    peErrorPct = (input.ppErrors / input.ppTotal) * 100;
  }

  const components: number[] = [];
  if (ceErrorPct !== null) components.push(ceErrorPct);
  if (peErrorPct !== null) components.push(peErrorPct);
  components.push(atBurden);

  const eab = components.reduce((acc, v) => acc + v, 0) / components.length;

  return {
    isValid: true,
    ceErrorPct,
    peErrorPct,
    atBurden,
    componentsCount: components.length,
    eab,
  };
}
