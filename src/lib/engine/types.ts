export type PackageType = "REMEDIAL" | "REINFORCEMENT" | "ADVANCE";

export type LinguisticLevel = "RENDAH" | "SEDANG" | "TINGGI";

export type ChapterStatusType =
  | "MENUNGGU"
  | "PRIORITAS"
  | "SEDANG_DIPELAJARI"
  | "TUNTAS"
  | "SELESAI_PERLU_PENGUATAN"
  | "BELUM_SELESAI";

export type MembershipCurve =
  | { shape: "left_shoulder"; params: [number, number] }
  | { shape: "triangle"; params: [number, number, number] }
  | { shape: "right_shoulder"; params: [number, number] };

export interface VariableMembershipSet<K extends string> {
  domain: [number, number];
  sets: Record<K, MembershipCurve>;
}

export interface FuzzyMembershipParams {
  mastery: {
    domain: [number, number];
    RENDAH: MembershipCurve;
    SEDANG: MembershipCurve;
    TINGGI: MembershipCurve;
  };
  timeBurden: {
    domain: [number, number];
    RENDAH: MembershipCurve;
    SEDANG: MembershipCurve;
    TINGGI: MembershipCurve;
  };
  errorAttemptBurden: {
    domain: [number, number];
    RENDAH: MembershipCurve;
    SEDANG: MembershipCurve;
    TINGGI: MembershipCurve;
  };
  output: {
    domain: [number, number];
    REMEDIAL: MembershipCurve;
    REINFORCEMENT: MembershipCurve;
    ADVANCE: MembershipCurve;
  };
}

export interface FuzzyRule {
  code: string;
  mastery: LinguisticLevel;
  timeBurden: LinguisticLevel;
  errorAttemptBurden: LinguisticLevel;
  output: PackageType;
}

export interface FuzzyThresholds {
  remedialUpperBound: number;
  reinforcementUpperBound: number;
  masteryThreshold: number;
  maxFormativeRounds: number;
  timeBurdenClampMax: number;
  defuzzificationPoints: number;
  defuzzificationStep: number;
}

export interface EmaWeights {
  previousWeight: number;
  latestWeight: number;
}

export interface FuzzyEngineConfig {
  version: string;
  membershipParams: FuzzyMembershipParams;
  rules: FuzzyRule[];
  thresholds: FuzzyThresholds;
  emaWeights: EmaWeights;
}
