import type { Metadata } from "next";
import { AssessmentRunner } from "@/components/assessment/AssessmentRunner";

export const metadata: Metadata = {
  title: "Kuis Bab — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function ChapterQuizPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const chapterCode = code.trim().toUpperCase();

  return (
    <AssessmentRunner
      assessmentType="QUIZ"
      chapterCode={chapterCode}
      title={`Kuis Bab ${chapterCode}`}
    />
  );
}
