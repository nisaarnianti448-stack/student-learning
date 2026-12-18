import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import type { Prisma } from "@/generated/prisma/client";

const leftOrRightCurveSchema = z.object({
  shape: z.enum(["left_shoulder", "right_shoulder"]),
  params: z.tuple([z.number(), z.number()]).refine(([a, b]) => a < b, {
    error: "Parameter bahu harus memenuhi a < b.",
  }),
});

const triangleCurveSchema = z.object({
  shape: z.literal("triangle"),
  params: z
    .tuple([z.number(), z.number(), z.number()])
    .refine(([a, b, c]) => a < b && b < c, {
      error: "Parameter segitiga harus memenuhi a < b < c.",
    }),
});

const curveSchema = z.union([leftOrRightCurveSchema, triangleCurveSchema]);

const membershipParamsSchema = z.object({
  mastery: z.object({
    domain: z.tuple([z.number(), z.number()]),
    RENDAH: curveSchema,
    SEDANG: curveSchema,
    TINGGI: curveSchema,
  }),
  timeBurden: z.object({
    domain: z.tuple([z.number(), z.number()]),
    RENDAH: curveSchema,
    SEDANG: curveSchema,
    TINGGI: curveSchema,
  }),
  errorAttemptBurden: z.object({
    domain: z.tuple([z.number(), z.number()]),
    RENDAH: curveSchema,
    SEDANG: curveSchema,
    TINGGI: curveSchema,
  }),
  output: z.object({
    domain: z.tuple([z.number(), z.number()]),
    REMEDIAL: curveSchema,
    REINFORCEMENT: curveSchema,
    ADVANCE: curveSchema,
  }),
});

const ruleSchema = z.object({
  code: z.string().min(2),
  mastery: z.enum(["RENDAH", "SEDANG", "TINGGI"]),
  timeBurden: z.enum(["RENDAH", "SEDANG", "TINGGI"]),
  errorAttemptBurden: z.enum(["RENDAH", "SEDANG", "TINGGI"]),
  output: z.enum(["REMEDIAL", "REINFORCEMENT", "ADVANCE"]),
});

const postFuzzyConfigSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ACTIVATE_VERSION"),
    configVersionId: z.string().min(1),
  }),
  z.object({
    action: z.literal("CREATE_VERSION"),
    version: z.string().trim().min(2).max(30).optional(),
    description: z.string().max(1000).optional(),
    activateImmediately: z.boolean().default(true),
    membershipParamsJson: membershipParamsSchema,
    rulesJson: z.array(ruleSchema).length(27, "Basis aturan Fuzzy harus memuat tepat 27 aturan (R01–R27)."),
    thresholdsJson: z.object({
      remedialUpperBound: z.number().min(0).max(100),
      reinforcementUpperBound: z.number().min(0).max(100),
      masteryThreshold: z.number().min(0).max(100),
      maxFormativeRounds: z.number().int().min(1).max(5),
      timeBurdenClampMax: z.number().positive(),
      defuzzificationPoints: z.literal(1001),
      defuzzificationStep: z.literal(0.1),
    }),
    emaWeightsJson: z
      .object({
        previousWeight: z.number().min(0).max(1),
        latestWeight: z.number().min(0).max(1),
      })
      .refine((w) => Math.abs(w.previousWeight + w.latestWeight - 1) < 1e-6, {
        error: "Jumlah bobot EMA (previousWeight + latestWeight) harus sama dengan 1.0.",
      }),
  }),
]);

export async function GET() {
  try {
    await requireAdmin();
    const versions = await prisma.fuzzyConfigVersion.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { recommendationLogs: true },
        },
      },
    });
    return ok({ versions });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * Immutability Konfigurasi Fuzzy (AGENTS.md A.6):
 * Tidak pernah menimpa baris FuzzyConfigVersion yang ada;
 * setiap perubahan selalu membuat versi baru.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = postFuzzyConfigSchema.parse(body);

    if (input.action === "ACTIVATE_VERSION") {
      const target = await prisma.fuzzyConfigVersion.findUnique({
        where: { id: input.configVersionId },
      });
      if (!target) {
        throw new AppError(404, "CONFIG_NOT_FOUND", "Versi konfigurasi Fuzzy tidak ditemukan.");
      }

      const activated = await prisma.$transaction(async (tx) => {
        await tx.fuzzyConfigVersion.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
        return tx.fuzzyConfigVersion.update({
          where: { id: target.id },
          data: { isActive: true },
        });
      });

      return ok(activated);
    }

    if (
      input.thresholdsJson.remedialUpperBound >=
      input.thresholdsJson.reinforcementUpperBound
    ) {
      throw new AppError(
        400,
        "INVALID_THRESHOLDS",
        "Batas atas Remedial harus lebih kecil daripada batas atas Reinforcement."
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const existingVersions = await tx.fuzzyConfigVersion.findMany({
        select: { version: true },
      });
      const existingSet = new Set(existingVersions.map((v) => v.version));

      let versionLabel = input.version;
      if (!versionLabel) {
        let minor = existingVersions.length;
        versionLabel = `v1.${minor}`;
        while (existingSet.has(versionLabel)) {
          minor += 1;
          versionLabel = `v1.${minor}`;
        }
      } else if (existingSet.has(versionLabel)) {
        throw new AppError(
          409,
          "VERSION_EXISTS",
          `Versi ${versionLabel} sudah ada. Gunakan nomor versi baru (konfigurasi Fuzzy bersifat immutable).`
        );
      }

      if (input.activateImmediately) {
        await tx.fuzzyConfigVersion.updateMany({
          where: { isActive: true },
          data: { isActive: false },
        });
      }

      return tx.fuzzyConfigVersion.create({
        data: {
          version: versionLabel,
          isActive: input.activateImmediately,
          membershipParamsJson:
            input.membershipParamsJson as unknown as Prisma.InputJsonValue,
          rulesJson: input.rulesJson as unknown as Prisma.InputJsonValue,
          thresholdsJson:
            input.thresholdsJson as unknown as Prisma.InputJsonValue,
          emaWeightsJson:
            input.emaWeightsJson as unknown as Prisma.InputJsonValue,
          description: input.description ?? null,
        },
      });
    });

    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
