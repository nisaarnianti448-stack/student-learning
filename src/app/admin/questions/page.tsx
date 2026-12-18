import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import {
  AdminQuestionsClient,
  type AdminQuestionItem,
  type ChapterFilterOption,
} from "@/components/admin/AdminQuestionsClient";

export const metadata: Metadata = {
  title: "Manajemen Bank Soal — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const [questions, chapters] = await Promise.all([
    prisma.question.findMany({
      orderBy: [
        { assessmentType: "asc" },
        { chapter: { number: "asc" } },
        { indicator: { orderIndex: "asc" } },
        { formativePacket: "asc" },
        { fixedPosition: "asc" },
      ],
      include: {
        chapter: { select: { code: true, number: true } },
        indicator: { select: { code: true } },
        versions: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.chapter.findMany({
      orderBy: { number: "asc" },
      include: {
        indicators: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, code: true, subchapter: true },
        },
      },
    }),
  ]);

  const serializedQuestions: AdminQuestionItem[] = questions.map((q) => {
    const versions = q.versions.map((v) => ({
      id: v.id,
      version: v.version,
      questionText: v.questionText,
      optionsJson: v.optionsJson as Record<string, string>,
      correctOption: v.correctOption as "A" | "B" | "C" | "D",
      explanation: v.explanation,
      changeNote: v.changeNote,
      createdAt: v.createdAt.toISOString(),
    }));
    const activeVersion =
      versions.find((v) => v.version === q.currentVersion) ?? versions[0] ?? null;

    return {
      id: q.id,
      code: q.code,
      assessmentType: q.assessmentType,
      chapterId: q.chapterId,
      indicatorId: q.indicatorId,
      chapterCode: q.chapter.code,
      chapterNumber: q.chapter.number,
      indicatorCode: q.indicator.code,
      category: q.category,
      difficulty: q.difficulty,
      referenceTimeSec: q.referenceTimeSec,
      fixedPosition: q.fixedPosition,
      formativePacket: q.formativePacket,
      expertStatus: q.expertStatus,
      currentVersion: q.currentVersion,
      activeVersion,
      versions,
    };
  });

  const serializedChapters: ChapterFilterOption[] = chapters.map((c) => ({
    id: c.id,
    number: c.number,
    code: c.code,
    title: c.title,
    indicators: c.indicators,
  }));

  return (
    <AdminQuestionsClient
      initialQuestions={serializedQuestions}
      chapters={serializedChapters}
    />
  );
}
