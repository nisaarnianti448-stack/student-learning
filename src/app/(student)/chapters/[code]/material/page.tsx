import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getChapterMaterialData } from "@/lib/services/learning-path.service";
import { AppError } from "@/lib/api-response";
import {
  MaterialWorkspace,
  type MaterialWorkspaceProps,
} from "@/components/material/MaterialWorkspace";

export const metadata: Metadata = {
  title: "Materi Bantuan — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function ChapterMaterialPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");

  const { code } = await params;

  let data: Awaited<ReturnType<typeof getChapterMaterialData>> | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getChapterMaterialData(user.id, code);
  } catch (err) {
    errorMessage =
      err instanceof AppError
        ? err.message
        : "Materi bab tidak dapat dimuat saat ini.";
  }

  if (errorMessage || !data) {
    return (
      <div className="mx-auto max-w-xl py-12">
        <div className="rounded-2xl border border-[#D8E6F2] bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAE8] text-[#8E2E26]">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-[#0D1B2A]">
            Materi Belum Dapat Diakses
          </h1>
          <p className="mt-2 text-sm text-[#4B6B7C]">{errorMessage}</p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <MaterialWorkspace
      chapter={{
        number: data.chapter.number,
        code: data.chapter.code,
        title: data.chapter.title,
        conceptSummary: data.chapter.conceptSummary,
      }}
      progress={{
        status: data.progress.status,
        masteryValue: data.progress.masteryValue,
        quizCompleted: data.progress.quizCompleted,
        formativeRoundsCompleted: data.progress.formativeRoundsCompleted,
        materialConfirmedAt: data.progress.materialConfirmedAt
          ? data.progress.materialConfirmedAt.toISOString()
          : null,
        recommendedPackageType: data.progress.recommendedPackageType,
      }}
      isReadOnly={data.isReadOnly}
      canStartQuiz={data.canStartQuiz}
      canStartFormative={data.canStartFormative}
      supportPackage={{
        code: data.supportPackage.code,
        packageType: data.supportPackage.packageType,
        content:
          data.supportPackage
            .content as unknown as MaterialWorkspaceProps["supportPackage"]["content"],
        practiceExercises: data.supportPackage.practiceExercises.map((ex) => ({
          ...ex,
          options: ex.options as Record<string, string>,
        })),
      }}
    />
  );
}
