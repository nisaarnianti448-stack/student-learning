import type { Metadata } from "next";
import { AssessmentRunner } from "@/components/assessment/AssessmentRunner";

export const metadata: Metadata = {
  title: "Asesmen Formatif Adaptif — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function ChapterFormativePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const chapterCode = code.trim().toUpperCase();

  return (
    <AssessmentRunner
      assessmentType="FORMATIVE"
      chapterCode={chapterCode}
      title={`Formatif Adaptif ${chapterCode}`}
    />
  );
}
