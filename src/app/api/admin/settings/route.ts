import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { getSystemSettings } from "@/lib/services/learning-path.service";
import { reopenLearningPhaseGlobally } from "@/lib/services/admin.service";

const updateSettingsSchema = z.object({
  pretestTimerSec: z.number().int().min(60).max(14400).optional(),
  quizTimerSec: z.number().int().min(60).max(7200).optional(),
  formativeTimerSec: z.number().int().min(60).max(7200).optional(),
  posttestTimerSec: z.number().int().min(60).max(14400).optional(),
  posttestGlobalOpen: z.boolean().optional(),
  learningPhaseClosed: z.boolean().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const settings = await getSystemSettings(prisma);
    return ok(settings);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = updateSettingsSchema.parse(body);

    // Jika Admin membuka kembali tahap belajar (learningPhaseClosed: false), pulihkan bab BELUM_SELESAI
    if (input.learningPhaseClosed === false) {
      const reopened = await reopenLearningPhaseGlobally(admin.id);
      if (
        input.pretestTimerSec !== undefined ||
        input.quizTimerSec !== undefined ||
        input.formativeTimerSec !== undefined ||
        input.posttestTimerSec !== undefined ||
        input.posttestGlobalOpen !== undefined
      ) {
        const updated = await prisma.systemSetting.update({
          where: { id: 1 },
          data: {
            ...(input.pretestTimerSec !== undefined
              ? { pretestTimerSec: input.pretestTimerSec }
              : {}),
            ...(input.quizTimerSec !== undefined
              ? { quizTimerSec: input.quizTimerSec }
              : {}),
            ...(input.formativeTimerSec !== undefined
              ? { formativeTimerSec: input.formativeTimerSec }
              : {}),
            ...(input.posttestTimerSec !== undefined
              ? { posttestTimerSec: input.posttestTimerSec }
              : {}),
            ...(input.posttestGlobalOpen !== undefined
              ? { posttestGlobalOpen: input.posttestGlobalOpen }
              : {}),
            updatedById: admin.id,
          },
        });
        return ok(updated);
      }
      return ok(reopened.settings);
    }

    const updated = await prisma.systemSetting.upsert({
      where: { id: 1 },
      update: {
        ...input,
        updatedById: admin.id,
      },
      create: {
        id: 1,
        learningPhaseClosed: input.learningPhaseClosed ?? false,
        posttestGlobalOpen: input.posttestGlobalOpen ?? false,
        pretestTimerSec: input.pretestTimerSec ?? 3600,
        quizTimerSec: input.quizTimerSec ?? 600,
        formativeTimerSec: input.formativeTimerSec ?? 600,
        posttestTimerSec: input.posttestTimerSec ?? 3600,
        updatedById: admin.id,
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
