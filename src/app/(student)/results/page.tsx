import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Award, BookOpen, Lock, TrendingUp } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getStudentResultsData } from "@/lib/services/learning-path.service";
import { formatForDisplay } from "@/lib/engine";
import {
  ChapterStatusBadge,
  PackageBadge,
} from "@/components/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Hasil Belajar — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function StudentResultsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");

  const data = await getStudentResultsData(user.id);

  const formattedDiff =
    data.scoreDiff !== null
      ? `${data.scoreDiff >= 0 ? "+" : ""}${formatForDisplay(data.scoreDiff)} poin`
      : "—";

  return (
    <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
              Rekap Evaluasi Pembelajaran
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
              Hasil Belajar Mahasiswa
            </h1>
            <p className="mt-1 text-sm text-[#4B6B7C]">
              Perbandingan skor Pretest, Posttest, dan pencapaian ketuntasan pada
              seluruh 6 bab Kompleksitas Algoritma.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] transition-colors hover:bg-[#EAF2F8]"
          >
            <ArrowLeft className="h-4 w-4" />
            Ke Dashboard
          </Link>
        </div>

        {/* 3 Kartu Skor Utama */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4B6B7C] uppercase">
                Skor Pretest
              </span>
              <BookOpen className="h-4 w-4 text-[#3D5A80]" />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
              {data.pretestScore !== null
                ? formatForDisplay(data.pretestScore)
                : "—"}
            </p>
            <p className="mt-1.5 text-xs text-[#4B6B7C]">
              {data.pretest
                ? `${data.pretest.correctCount ?? 0} benar dari ${data.pretest.totalQuestions} soal`
                : "Pretest belum diselesaikan"}
            </p>
          </div>

          <div className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#4B6B7C] uppercase">
                Skor Posttest
              </span>
              <Award className="h-4 w-4 text-[#3D5A80]" />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
              {data.posttestScore !== null
                ? formatForDisplay(data.posttestScore)
                : "—"}
            </p>
            <p className="mt-1.5 text-xs text-[#4B6B7C]">
              {data.posttest
                ? `${data.posttest.correctCount ?? 0} benar dari ${data.posttest.totalQuestions} soal`
                : "Posttest belum diselesaikan"}
            </p>
          </div>

          <div className="rounded-2xl bg-[#0D1B2A] p-6 text-white">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#98B4C7] uppercase">
                Selisih Skor
              </span>
              <TrendingUp className="h-4 w-4 text-[#C8D9E6]" />
            </div>
            <p className="mt-3 text-3xl font-bold text-white tabular-nums">
              {formattedDiff}
            </p>
            <p className="mt-1.5 text-xs text-[#C8D9E6]">
              {data.scoreDiff !== null
                ? "Perubahan skor Posttest dibanding Pretest"
                : "Tersedia setelah Pretest dan Posttest selesai"}
            </p>
          </div>
        </section>

        {/* Tabel Rekap 6 Bab */}
        <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
          <div className="border-b border-[#D8E6F2] px-6 py-4">
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Rekap Penguasaan 6 Bab
            </h2>
            <p className="text-xs text-[#4B6B7C]">
              Menampilkan nilai mastery akhir, jumlah putaran formatif adaptif,
              dan status akhir setiap bab.
            </p>
          </div>

          {data.chapters.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#4B6B7C]">
              Belum ada rekap bab. Selesaikan Pretest terlebih dahulu di{" "}
              <Link
                href="/dashboard"
                className="font-semibold text-[#3D5A80] hover:underline"
              >
                Dashboard
              </Link>
              .
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-xs font-semibold text-[#4B6B7C] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Bab</th>
                    <th className="px-5 py-3.5">Paket Bantuan</th>
                    <th className="px-5 py-3.5 text-right">Mastery Akhir</th>
                    <th className="px-5 py-3.5 text-center">Putaran Formatif</th>
                    <th className="px-5 py-3.5">Status Akhir</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8E6F2]">
                  {data.chapters.map((ch) => {
                    const isPriorityActive =
                      ch.status === "PRIORITAS" ||
                      ch.status === "SEDANG_DIPELAJARI";
                    const isFinished =
                      ch.status === "TUNTAS" ||
                      ch.status === "SELESAI_PERLU_PENGUATAN" ||
                      ch.status === "BELUM_SELESAI";
                    const continueHref = ch.quizCompleted
                      ? `/chapters/${ch.chapterCode}/formative`
                      : `/chapters/${ch.chapterCode}/material`;

                    return (
                      <tr key={ch.chapterCode} className="hover:bg-[#EAF2F8]/35">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2.5">
                            <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                              {ch.chapterCode}
                            </span>
                            <span className="font-semibold text-[#0D1B2A]">
                              {ch.chapterTitle}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {ch.recommendedPackageType ? (
                            <PackageBadge packageType={ch.recommendedPackageType} />
                          ) : (
                            <span className="text-xs text-[#98B4C7]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-base font-bold text-[#0D1B2A] tabular-nums">
                          {formatForDisplay(ch.masteryValue)}
                        </td>
                        <td className="px-5 py-4 text-center font-mono text-sm text-[#1B263B] tabular-nums">
                          {ch.formativeRoundsCompleted} / 2
                        </td>
                        <td className="px-5 py-4">
                          <ChapterStatusBadge status={ch.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isPriorityActive ? (
                            <Link
                              href={continueHref}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3D5A80] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#0D1B2A]"
                            >
                              Selesaikan
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          ) : isFinished ? (
                            <Link
                              href={`/chapters/${ch.chapterCode}/material`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#98B4C7] bg-white px-4 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              Baca Materi
                            </Link>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs text-[#98B4C7]">
                              <Lock className="h-3.5 w-3.5" />
                              Terkunci
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
  );
}
