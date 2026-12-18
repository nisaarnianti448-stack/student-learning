import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import type {
  AssessmentType,
  Difficulty,
  ExpertStatus,
  Prisma,
  QuestionCategory,
} from "@/generated/prisma/client";

const optionsSchema = z.object({
  A: z.string().min(1),
  B: z.string().min(1),
  C: z.string().min(1),
  D: z.string().min(1),
});

const createQuestionSchema = z.object({
  code: z.string().trim().min(3).max(40),
  assessmentType: z.enum(["PRETEST", "QUIZ", "FORMATIVE", "POSTTEST"]),
  chapterId: z.string().min(1),
  indicatorId: z.string().min(1),
  category: z.enum(["KONSEP_INTERPRETASI", "PROSEDUR_PERHITUNGAN"]),
  difficulty: z.enum(["MUDAH", "SEDANG", "SULIT"]),
  referenceTimeSec: z.number().int().min(10).max(600),
  fixedPosition: z.number().int().min(1).max(36),
  formativePacket: z.number().int().min(1).max(2).nullable().optional(),
  expertStatus: z.enum(["DRAF", "LAYAK", "REVISI"]).default("DRAF"),
  questionText: z.string().trim().min(3),
  optionsJson: optionsSchema,
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(1),
  changeNote: z.string().max(300).optional(),
});

const patchQuestionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("BULK_STATUS"),
    questionIds: z.array(z.string().min(1)).min(1),
    expertStatus: z.enum(["DRAF", "LAYAK", "REVISI"]),
  }),
  z.object({
    action: z.literal("UPDATE_QUESTION"),
    questionId: z.string().min(1),
    category: z.enum(["KONSEP_INTERPRETASI", "PROSEDUR_PERHITUNGAN"]).optional(),
    difficulty: z.enum(["MUDAH", "SEDANG", "SULIT"]).optional(),
    referenceTimeSec: z.number().int().min(10).max(600).optional(),
    fixedPosition: z.number().int().min(1).max(36).optional(),
    formativePacket: z.number().int().min(1).max(2).nullable().optional(),
    expertStatus: z.enum(["DRAF", "LAYAK", "REVISI"]).optional(),
    questionText: z.string().trim().min(3).optional(),
    optionsJson: optionsSchema.optional(),
    correctOption: z.enum(["A", "B", "C", "D"]).optional(),
    explanation: z.string().trim().min(1).optional(),
    changeNote: z.string().max(300).optional(),
  }),
]);

function incrementMinorVersion(currentVersion: string, existingVersions: Set<string>): string {
  const parts = currentVersion.split(".");
  const major = parseInt(parts[0] ?? "1", 10);
  let minor = parseInt(parts[1] ?? "0", 10);
  const safeMajor = Number.isFinite(major) ? major : 1;
  minor = Number.isFinite(minor) ? minor + 1 : 1;

  let candidate = `${safeMajor}.${minor}`;
  while (existingVersions.has(candidate)) {
    minor += 1;
    candidate = `${safeMajor}.${minor}`;
  }
  return candidate;
}

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);

    const assessmentType = searchParams.get("assessmentType") as AssessmentType | null;
    const chapterCode = searchParams.get("chapterCode");
    const indicatorCode = searchParams.get("indicatorCode");
    const category = searchParams.get("category") as QuestionCategory | null;
    const difficulty = searchParams.get("difficulty") as Difficulty | null;
    const expertStatus = searchParams.get("expertStatus") as ExpertStatus | null;
    const formativePacketRaw = searchParams.get("formativePacket");
    const search = searchParams.get("search")?.trim();

    const where: Prisma.QuestionWhereInput = {
      ...(assessmentType ? { assessmentType } : {}),
      ...(chapterCode ? { chapter: { code: chapterCode.toUpperCase() } } : {}),
      ...(indicatorCode ? { indicator: { code: indicatorCode.toUpperCase() } } : {}),
      ...(category ? { category } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(expertStatus ? { expertStatus } : {}),
      ...(formativePacketRaw ? { formativePacket: parseInt(formativePacketRaw, 10) } : {}),
      ...(search
        ? {
            OR: [
              { code: { contains: search, mode: "insensitive" } },
              {
                versions: {
                  some: {
                    questionText: { contains: search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [questions, chapters] = await Promise.all([
      prisma.question.findMany({
        where,
        orderBy: [
          { assessmentType: "asc" },
          { chapter: { number: "asc" } },
          { indicator: { orderIndex: "asc" } },
          { formativePacket: "asc" },
          { fixedPosition: "asc" },
        ],
        include: {
          chapter: { select: { id: true, number: true, code: true, title: true } },
          indicator: { select: { id: true, code: true, orderIndex: true, subchapter: true } },
          versions: {
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      prisma.chapter.findMany({
        orderBy: { number: "asc" },
        include: {
          indicators: { orderBy: { orderIndex: "asc" }, select: { id: true, code: true, subchapter: true } },
        },
      }),
    ]);

    return ok({
      count: questions.length,
      questions: questions.map((q) => {
        const activeVersion =
          q.versions.find((v) => v.version === q.currentVersion) ?? q.versions[0] ?? null;
        return {
          ...q,
          activeVersion,
        };
      }),
      chapters,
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

    const input = createQuestionSchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      const question = await tx.question.create({
        data: {
          code: input.code,
          assessmentType: input.assessmentType,
          chapterId: input.chapterId,
          indicatorId: input.indicatorId,
          category: input.category,
          difficulty: input.difficulty,
          referenceTimeSec: input.referenceTimeSec,
          fixedPosition: input.fixedPosition,
          formativePacket:
            input.assessmentType === "FORMATIVE"
              ? (input.formativePacket ?? 1)
              : null,
          expertStatus: input.expertStatus,
          currentVersion: "1.0",
        },
      });

      const version = await tx.questionVersion.create({
        data: {
          questionId: question.id,
          version: "1.0",
          questionText: input.questionText,
          optionsJson: input.optionsJson as Prisma.InputJsonValue,
          correctOption: input.correctOption,
          explanation: input.explanation,
          changeNote: input.changeNote ?? "Butir baru ditambahkan oleh Admin",
        },
      });

      return { ...question, activeVersion: version };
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

    const input = patchQuestionSchema.parse(body);

    if (input.action === "BULK_STATUS") {
      const res = await prisma.question.updateMany({
        where: { id: { in: input.questionIds } },
        data: { expertStatus: input.expertStatus },
      });
      return ok({
        updatedCount: res.count,
        expertStatus: input.expertStatus,
      });
    }

    // UPDATE_QUESTION dengan auto-versioning (AGENTS.md B.5)
    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.question.findUnique({
        where: { id: input.questionId },
        include: { versions: { orderBy: { createdAt: "desc" } } },
      });

      if (!existing) {
        throw new AppError(404, "QUESTION_NOT_FOUND", "Butir soal tidak ditemukan.");
      }

      const currentVer =
        existing.versions.find((v) => v.version === existing.currentVersion) ??
        existing.versions[0];

      const nextText = input.questionText ?? currentVer?.questionText ?? "";
      const nextOpts =
        input.optionsJson ??
        ((currentVer?.optionsJson as Record<string, string>) ?? {
          A: "",
          B: "",
          C: "",
          D: "",
        });
      const nextKey = input.correctOption ?? currentVer?.correctOption ?? "A";
      const nextExp = input.explanation ?? currentVer?.explanation ?? "";

      const contentChanged =
        !currentVer ||
        nextText !== currentVer.questionText ||
        JSON.stringify(nextOpts) !== JSON.stringify(currentVer.optionsJson) ||
        nextKey !== currentVer.correctOption ||
        nextExp !== currentVer.explanation;

      let nextVersionString = existing.currentVersion;
      let createdVersion = currentVer ?? null;

      if (contentChanged) {
        const existingSet = new Set(existing.versions.map((v) => v.version));
        nextVersionString = incrementMinorVersion(existing.currentVersion, existingSet);
        createdVersion = await tx.questionVersion.create({
          data: {
            questionId: existing.id,
            version: nextVersionString,
            questionText: nextText,
            optionsJson: nextOpts as Prisma.InputJsonValue,
            correctOption: nextKey,
            explanation: nextExp,
            changeNote: input.changeNote ?? `Revisi substansial ke versi ${nextVersionString}`,
          },
        });
      }

      const savedQuestion = await tx.question.update({
        where: { id: existing.id },
        data: {
          ...(input.category ? { category: input.category } : {}),
          ...(input.difficulty ? { difficulty: input.difficulty } : {}),
          ...(input.referenceTimeSec !== undefined
            ? { referenceTimeSec: input.referenceTimeSec }
            : {}),
          ...(input.fixedPosition !== undefined
            ? { fixedPosition: input.fixedPosition }
            : {}),
          ...(input.formativePacket !== undefined
            ? { formativePacket: input.formativePacket }
            : {}),
          ...(input.expertStatus ? { expertStatus: input.expertStatus } : {}),
          currentVersion: nextVersionString,
        },
      });

      return {
        ...savedQuestion,
        versionCreated: contentChanged,
        activeVersion: createdVersion,
      };
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
