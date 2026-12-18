import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import type { Prisma } from "@/generated/prisma/client";

const optionsSchema = z.object({
  A: z.string().min(1),
  B: z.string().min(1),
  C: z.string().min(1),
  D: z.string().min(1),
});

const sectionSchema = z.object({
  indicatorCode: z.string().min(1),
  title: z.string().min(1),
  explanationMarkdown: z.string(),
  pseudocode: z.string().optional(),
  exampleCode: z.string().min(1),
  exampleMarkdown: z.string(),
});

const packageContentSchema = z.object({
  conceptSummary: z.string(),
  sections: z.array(sectionSchema).min(1),
  keyTakeawayTitle: z.string(),
  keyTakeawayMarkdown: z.string(),
  referenceNote: z.string(),
});

const patchMaterialSchema = z.discriminatedUnion("target", [
  z.object({
    target: z.literal("CHAPTER"),
    chapterId: z.string().min(1),
    title: z.string().trim().min(2),
    conceptSummary: z.string().trim().min(1),
  }),
  z.object({
    target: z.literal("INDICATOR"),
    indicatorId: z.string().min(1),
    subchapter: z.string().trim().min(1),
    description: z.string().trim().min(1),
    rpsMeeting: z.string().trim().min(1),
  }),
  z.object({
    target: z.literal("PACKAGE"),
    packageId: z.string().min(1),
    contentJson: packageContentSchema,
  }),
  z.object({
    target: z.literal("EXERCISE"),
    exerciseId: z.string().min(1),
    questionText: z.string().trim().min(1),
    optionsJson: optionsSchema,
    correctOption: z.enum(["A", "B", "C", "D"]),
    explanation: z.string().trim().min(1),
    feedback: z.string().nullable().optional(),
  }),
]);

const createExerciseSchema = z.object({
  packageId: z.string().min(1),
  indicatorId: z.string().min(1),
  code: z.string().trim().min(3),
  orderIndex: z.number().int().min(1).max(10),
  questionText: z.string().trim().min(1),
  optionsJson: optionsSchema,
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(1),
  feedback: z.string().nullable().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const chapters = await prisma.chapter.findMany({
      orderBy: { number: "asc" },
      include: {
        indicators: {
          orderBy: { orderIndex: "asc" },
        },
        supportPackages: {
          orderBy: { code: "asc" },
          include: {
            practiceExercises: {
              orderBy: { orderIndex: "asc" },
              include: {
                indicator: { select: { id: true, code: true } },
              },
            },
          },
        },
      },
    });

    return ok({ chapters });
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

    const input = createExerciseSchema.parse(body);

    const created = await prisma.practiceExercise.create({
      data: {
        packageId: input.packageId,
        indicatorId: input.indicatorId,
        code: input.code,
        orderIndex: input.orderIndex,
        questionText: input.questionText,
        optionsJson: input.optionsJson as Prisma.InputJsonValue,
        correctOption: input.correctOption,
        explanation: input.explanation,
        feedback: input.feedback ?? null,
      },
    });

    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON valid.");
    }

    const input = patchMaterialSchema.parse(body);

    if (input.target === "CHAPTER") {
      const updated = await prisma.chapter.update({
        where: { id: input.chapterId },
        data: {
          title: input.title,
          conceptSummary: input.conceptSummary,
        },
      });
      return ok(updated);
    }

    if (input.target === "INDICATOR") {
      const updated = await prisma.indicator.update({
        where: { id: input.indicatorId },
        data: {
          subchapter: input.subchapter,
          description: input.description,
          rpsMeeting: input.rpsMeeting,
        },
      });
      return ok(updated);
    }

    if (input.target === "PACKAGE") {
      const updated = await prisma.supportPackage.update({
        where: { id: input.packageId },
        data: {
          contentJson: input.contentJson as unknown as Prisma.InputJsonValue,
        },
      });
      return ok(updated);
    }

    const updated = await prisma.practiceExercise.update({
      where: { id: input.exerciseId },
      data: {
        questionText: input.questionText,
        optionsJson: input.optionsJson as Prisma.InputJsonValue,
        correctOption: input.correctOption,
        explanation: input.explanation,
        feedback: input.feedback ?? null,
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
