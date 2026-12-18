import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import {
  AdminMaterialsClient,
  type AdminMaterialChapter,
} from "@/components/admin/AdminMaterialsClient";

export const metadata: Metadata = {
  title: "Manajemen Materi & Paket Bantuan — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminMaterialsPage() {
  const chapters = await prisma.chapter.findMany({
    orderBy: { number: "asc" },
    include: {
      indicators: { orderBy: { orderIndex: "asc" } },
      supportPackages: {
        orderBy: { code: "asc" },
        include: {
          practiceExercises: {
            orderBy: { orderIndex: "asc" },
            include: { indicator: { select: { code: true } } },
          },
        },
      },
    },
  });

  const serialized: AdminMaterialChapter[] = chapters.map((ch) => ({
    id: ch.id,
    number: ch.number,
    code: ch.code,
    title: ch.title,
    conceptSummary: ch.conceptSummary,
    indicators: ch.indicators,
    supportPackages: ch.supportPackages.map((pkg) => ({
      id: pkg.id,
      code: pkg.code,
      packageType: pkg.packageType,
      contentJson:
        pkg.contentJson as unknown as AdminMaterialChapter["supportPackages"][number]["contentJson"],
      practiceExercises: pkg.practiceExercises.map((ex) => ({
        id: ex.id,
        code: ex.code,
        orderIndex: ex.orderIndex,
        indicatorCode: ex.indicator.code,
        questionText: ex.questionText,
        optionsJson: ex.optionsJson as Record<string, string>,
        correctOption: ex.correctOption as "A" | "B" | "C" | "D",
        explanation: ex.explanation,
        feedback: ex.feedback,
      })),
    })),
  }));

  return <AdminMaterialsClient initialChapters={serialized} />;
}
