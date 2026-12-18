import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import {
  DEFAULT_FUZZY_CONFIG_V1,
  FUZZY_VERIFICATION_PRESETS,
  runFuzzyMamdani,
  type EmaWeights,
  type FuzzyEngineConfig,
  type FuzzyMembershipParams,
  type FuzzyRule,
  type FuzzyThresholds,
} from "@/lib/engine";
import { getActiveFuzzyConfig } from "@/lib/services/learning-path.service";

const singleSimSchema = z.object({
  mode: z.literal("SINGLE").default("SINGLE"),
  configVersionId: z.string().optional(),
  mastery: z.number().min(0).max(100),
  timeBurdenActual: z.number().min(0).max(20),
  errorAttemptBurden: z.number().min(0).max(100),
  includeAggregatedCurve: z.boolean().default(true),
});

const batchRowSchema = z.object({
  label: z.string().optional(),
  mastery: z.number().min(0).max(100),
  timeBurdenActual: z.number().min(0).max(20),
  errorAttemptBurden: z.number().min(0).max(100),
  expertPackage: z.enum(["REMEDIAL", "REINFORCEMENT", "ADVANCE"]).optional(),
});

const batchSimSchema = z.object({
  mode: z.literal("BATCH"),
  configVersionId: z.string().optional(),
  rows: z.array(batchRowSchema).min(1).max(500),
});

const simulatorRequestSchema = z.union([batchSimSchema, singleSimSchema]);

async function loadEngineConfigByIdOrActive(
  configVersionId?: string
): Promise<FuzzyEngineConfig> {
  if (!configVersionId) {
    const active = await getActiveFuzzyConfig(prisma);
    return active.config;
  }

  const row = await prisma.fuzzyConfigVersion.findUnique({
    where: { id: configVersionId },
  });
  if (!row) {
    throw new AppError(
      404,
      "CONFIG_NOT_FOUND",
      "Versi konfigurasi Fuzzy tidak ditemukan."
    );
  }

  return {
    version: row.version,
    membershipParams:
      (row.membershipParamsJson as unknown as FuzzyMembershipParams) ??
      DEFAULT_FUZZY_CONFIG_V1.membershipParams,
    rules:
      (row.rulesJson as unknown as FuzzyRule[]) ?? DEFAULT_FUZZY_CONFIG_V1.rules,
    thresholds: {
      ...DEFAULT_FUZZY_CONFIG_V1.thresholds,
      ...((row.thresholdsJson as unknown as Partial<FuzzyThresholds>) ?? {}),
    },
    emaWeights: {
      ...DEFAULT_FUZZY_CONFIG_V1.emaWeights,
      ...((row.emaWeightsJson as unknown as Partial<EmaWeights>) ?? {}),
    },
  };
}

export async function GET() {
  try {
    await requireAdmin();
    const versions = await prisma.fuzzyConfigVersion.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, version: true, isActive: true, createdAt: true },
    });

    return ok({
      versions,
      presets: FUZZY_VERIFICATION_PRESETS,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = simulatorRequestSchema.parse(body);
    const config = await loadEngineConfigByIdOrActive(input.configVersionId);

    if (input.mode === "BATCH") {
      let comparedCount = 0;
      let matchCount = 0;

      const results = input.rows.map((row, idx) => {
        const res = runFuzzyMamdani(
          {
            mastery: row.mastery,
            timeBurdenActual: row.timeBurdenActual,
            errorAttemptBurden: row.errorAttemptBurden,
          },
          config,
          { includeAggregatedCurve: false }
        );

        let isMatch: boolean | null = null;
        if (row.expertPackage) {
          comparedCount += 1;
          isMatch = res.recommendedPackage === row.expertPackage;
          if (isMatch) matchCount += 1;
        }

        return {
          index: idx + 1,
          label: row.label ?? `Baris ${idx + 1}`,
          inputs: {
            mastery: row.mastery,
            timeBurdenActual: row.timeBurdenActual,
            timeBurdenClamped: res.trace.inputs.timeBurdenClamped,
            errorAttemptBurden: row.errorAttemptBurden,
          },
          status: res.status,
          centroidRaw: res.centroidRaw,
          centroidDisplay: res.centroidDisplay,
          recommendedPackage: res.recommendedPackage,
          expertPackage: row.expertPackage ?? null,
          isMatch,
          activeRuleCodes: res.trace.activeRules.map((r) => r.code),
        };
      });

      return ok({
        mode: "BATCH",
        configVersion: config.version,
        totalRows: results.length,
        comparedCount,
        matchCount,
        agreementPct:
          comparedCount > 0 ? (matchCount / comparedCount) * 100 : null,
        results,
      });
    }

    const result = runFuzzyMamdani(
      {
        mastery: input.mastery,
        timeBurdenActual: input.timeBurdenActual,
        errorAttemptBurden: input.errorAttemptBurden,
      },
      config,
      { includeAggregatedCurve: input.includeAggregatedCurve }
    );

    return ok({
      mode: "SINGLE",
      configVersion: config.version,
      configThresholds: config.thresholds,
      outputMembershipParams: config.membershipParams.output,
      result,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
