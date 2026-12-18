import type { FuzzyEngineConfig } from "./types";

/**
 * Konfigurasi default Fuzzy Mamdani v1.0 (PRD.md Subbab 4.4 & Proposal Bab III).
 * Didefinisikan sebagai konstanta murni agar modul `src/lib/engine/` bebas dari I/O filesystem/DB.
 */
export const DEFAULT_FUZZY_CONFIG_V1: FuzzyEngineConfig = {
  version: "v1.0",
  membershipParams: {
    mastery: {
      domain: [0, 100],
      RENDAH: { shape: "left_shoulder", params: [40, 60] },
      SEDANG: { shape: "triangle", params: [45, 65, 85] },
      TINGGI: { shape: "right_shoulder", params: [70, 90] },
    },
    timeBurden: {
      domain: [0, 2],
      RENDAH: { shape: "left_shoulder", params: [0.75, 1.0] },
      SEDANG: { shape: "triangle", params: [0.8, 1.0, 1.35] },
      TINGGI: { shape: "right_shoulder", params: [1.1, 1.5] },
    },
    errorAttemptBurden: {
      domain: [0, 100],
      RENDAH: { shape: "left_shoulder", params: [20, 40] },
      SEDANG: { shape: "triangle", params: [30, 50, 70] },
      TINGGI: { shape: "right_shoulder", params: [45, 80] },
    },
    output: {
      domain: [0, 100],
      REMEDIAL: { shape: "left_shoulder", params: [15, 40] },
      REINFORCEMENT: { shape: "triangle", params: [25, 50, 75] },
      ADVANCE: { shape: "right_shoulder", params: [60, 85] },
    },
  },
  rules: [
    { code: "R01", mastery: "RENDAH", timeBurden: "RENDAH", errorAttemptBurden: "RENDAH", output: "REMEDIAL" },
    { code: "R02", mastery: "RENDAH", timeBurden: "RENDAH", errorAttemptBurden: "SEDANG", output: "REMEDIAL" },
    { code: "R03", mastery: "RENDAH", timeBurden: "RENDAH", errorAttemptBurden: "TINGGI", output: "REMEDIAL" },
    { code: "R04", mastery: "RENDAH", timeBurden: "SEDANG", errorAttemptBurden: "RENDAH", output: "REMEDIAL" },
    { code: "R05", mastery: "RENDAH", timeBurden: "SEDANG", errorAttemptBurden: "SEDANG", output: "REMEDIAL" },
    { code: "R06", mastery: "RENDAH", timeBurden: "SEDANG", errorAttemptBurden: "TINGGI", output: "REMEDIAL" },
    { code: "R07", mastery: "RENDAH", timeBurden: "TINGGI", errorAttemptBurden: "RENDAH", output: "REMEDIAL" },
    { code: "R08", mastery: "RENDAH", timeBurden: "TINGGI", errorAttemptBurden: "SEDANG", output: "REMEDIAL" },
    { code: "R09", mastery: "RENDAH", timeBurden: "TINGGI", errorAttemptBurden: "TINGGI", output: "REMEDIAL" },
    { code: "R10", mastery: "SEDANG", timeBurden: "RENDAH", errorAttemptBurden: "RENDAH", output: "REINFORCEMENT" },
    { code: "R11", mastery: "SEDANG", timeBurden: "RENDAH", errorAttemptBurden: "SEDANG", output: "REINFORCEMENT" },
    { code: "R12", mastery: "SEDANG", timeBurden: "RENDAH", errorAttemptBurden: "TINGGI", output: "REINFORCEMENT" },
    { code: "R13", mastery: "SEDANG", timeBurden: "SEDANG", errorAttemptBurden: "RENDAH", output: "REINFORCEMENT" },
    { code: "R14", mastery: "SEDANG", timeBurden: "SEDANG", errorAttemptBurden: "SEDANG", output: "REINFORCEMENT" },
    { code: "R15", mastery: "SEDANG", timeBurden: "SEDANG", errorAttemptBurden: "TINGGI", output: "REMEDIAL" },
    { code: "R16", mastery: "SEDANG", timeBurden: "TINGGI", errorAttemptBurden: "RENDAH", output: "REINFORCEMENT" },
    { code: "R17", mastery: "SEDANG", timeBurden: "TINGGI", errorAttemptBurden: "SEDANG", output: "REMEDIAL" },
    { code: "R18", mastery: "SEDANG", timeBurden: "TINGGI", errorAttemptBurden: "TINGGI", output: "REMEDIAL" },
    { code: "R19", mastery: "TINGGI", timeBurden: "RENDAH", errorAttemptBurden: "RENDAH", output: "ADVANCE" },
    { code: "R20", mastery: "TINGGI", timeBurden: "RENDAH", errorAttemptBurden: "SEDANG", output: "ADVANCE" },
    { code: "R21", mastery: "TINGGI", timeBurden: "RENDAH", errorAttemptBurden: "TINGGI", output: "REINFORCEMENT" },
    { code: "R22", mastery: "TINGGI", timeBurden: "SEDANG", errorAttemptBurden: "RENDAH", output: "ADVANCE" },
    { code: "R23", mastery: "TINGGI", timeBurden: "SEDANG", errorAttemptBurden: "SEDANG", output: "REINFORCEMENT" },
    { code: "R24", mastery: "TINGGI", timeBurden: "SEDANG", errorAttemptBurden: "TINGGI", output: "REINFORCEMENT" },
    { code: "R25", mastery: "TINGGI", timeBurden: "TINGGI", errorAttemptBurden: "RENDAH", output: "REINFORCEMENT" },
    { code: "R26", mastery: "TINGGI", timeBurden: "TINGGI", errorAttemptBurden: "SEDANG", output: "REINFORCEMENT" },
    { code: "R27", mastery: "TINGGI", timeBurden: "TINGGI", errorAttemptBurden: "TINGGI", output: "REINFORCEMENT" },
  ],
  thresholds: {
    remedialUpperBound: 35,
    reinforcementUpperBound: 65,
    masteryThreshold: 70,
    maxFormativeRounds: 2,
    timeBurdenClampMax: 2,
    defuzzificationPoints: 1001,
    defuzzificationStep: 0.1,
  },
  emaWeights: {
    previousWeight: 0.4,
    latestWeight: 0.6,
  },
};
