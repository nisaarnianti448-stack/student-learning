import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Compass,
  Layers,
  Lock,
  Play,
  Sparkles,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getStudentDashboardData } from "@/lib/services/learning-path.service";
import { formatForDisplay } from "@/lib/engine";
import {
  ChapterStatusBadge,
  PackageBadge,
} from "@/components/ui/StatusBadge";

export const metadata: Metadata = {
  title: "Dashboard Belajar — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "ADMIN") redirect("/admin");

  const data = await getStudentDashboardData(user.id);

  return (
    <>
      {data.mode === "INITIAL" ? (
          /* ================================================================
             STATE 1: DASHBOARD AWAL (Sebelum Pretest Selesai)
             ================================================================ */
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
                Tahap Diagnostik Awal
              </p>
              <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
                Selamat Datang, {user.name}
              </h1>
              <p className="mt-1 text-sm text-[#4B6B7C]">
                Selesaikan Pretest terlebih dahulu untuk memetakan penguasaan
                awal dan menyusun jalur pembelajaran personal Anda.
              </p>
            </div>

            {/* Banner Utama Pretest */}
            <section className="relative overflow-hidden rounded-2xl border border-[#D8E6F2] bg-[#EAF2F8] p-6 sm:p-8">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -bottom-12 h-56 w-56 text-[#3D5A80]/15"
                viewBox="0 0 200 200"
                fill="none"
              >
                <circle cx="100" cy="100" r="85" stroke="currentColor" strokeWidth="1.5" />
                <circle cx="100" cy="100" r="55" stroke="currentColor" strokeWidth="1.5" />
              </svg>

              <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#98B4C7] bg-white px-3.5 py-1 text-xs font-semibold text-[#3D5A80]">
                    <ClipboardList className="h-3.5 w-3.5" />
                    {data.pretest?.status === "IN_PROGRESS"
                      ? "Status Pretest: Sedang Berlangsung"
                      : data.pretest?.status === "TIMEOUT_INCOMPLETE"
                        ? "Status Pretest: Terkunci (Waktu Habis)"
                        : "Status Pretest: Belum Dikerjakan"}
                  </div>

                  <h2 className="mt-4 text-xl font-bold text-[#0D1B2A] sm:text-2xl">
                    Pretest Diagnostik Kompleksitas Algoritma
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
                    Terdiri dari <strong className="text-[#0D1B2A]">36 soal pilihan ganda (A–D)</strong>{" "}
                    yang mencakup <strong className="text-[#0D1B2A]">6 bab</strong>{" "}
                    (6 soal per bab, urut Bab 1 hingga Bab 6). Durasi pengerjaan{" "}
                    <strong className="font-mono text-[#0D1B2A] tabular-nums">
                      {Math.round(data.settings.pretestTimerSec / 60)} menit
                    </strong>
                    . Pastikan seluruh 36 soal terjawab sebelum mengirim.
                  </p>
                </div>

                <div className="shrink-0">
                  {data.pretest?.status === "TIMEOUT_INCOMPLETE" ? (
                    <div className="max-w-xs rounded-xl border border-[#E8BBB5] bg-[#FBEAE8] p-4 text-xs text-[#8E2E26]">
                      <div className="flex items-center gap-2 font-semibold">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        Sesi Pretest Terkunci
                      </div>
                      <p className="mt-1.5 leading-relaxed">
                        Waktu pengerjaan habis sebelum seluruh 36 soal selesai
                        dijawab. Silakan hubungi dosen/Admin agar sesi Pretest
                        Anda dibuka kembali.
                      </p>
                    </div>
                  ) : (
                    <Link
                      href="/assessments/pretest"
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A]"
                    >
                      <Play className="h-4 w-4" />
                      {data.pretest?.status === "IN_PROGRESS"
                        ? "Lanjutkan Pretest"
                        : "Mulai Pretest"}
                    </Link>
                  )}
                </div>
              </div>
            </section>

            {/* 3 Kartu Placeholder */}
            <section className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-[#D8E6F2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2F8] text-[#3D5A80]">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[#F2EFE7] px-2.5 py-0.5 text-[11px] font-medium text-[#4B6B7C]">
                    Menunggu Pretest
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#0D1B2A]">
                  Mastery Awal
                </h3>
                <p className="mt-1.5 text-sm text-[#4B6B7C]">
                  Nilai penguasaan awal untuk 6 bab dan 18 indikator akan
                  dihitung otomatis setelah Pretest selesai.
                </p>
              </div>

              <div className="rounded-xl border border-[#D8E6F2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2F8] text-[#3D5A80]">
                    <Compass className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[#F2EFE7] px-2.5 py-0.5 text-[11px] font-medium text-[#4B6B7C]">
                    Menunggu Pretest
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#0D1B2A]">
                  Bab Prioritas
                </h3>
                <p className="mt-1.5 text-sm text-[#4B6B7C]">
                  Sistem memilih bab dengan nilai <em>mastery</em> terendah dan
                  merekomendasikan paket bantuan Fuzzy Mamdani.
                </p>
              </div>

              <div className="rounded-xl border border-[#D8E6F2] bg-white p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2F8] text-[#3D5A80]">
                    <Layers className="h-4 w-4" />
                  </span>
                  <span className="rounded-full bg-[#F2EFE7] px-2.5 py-0.5 text-[11px] font-medium text-[#4B6B7C]">
                    Menunggu Pretest
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#0D1B2A]">
                  Urutan Belajar
                </h3>
                <p className="mt-1.5 text-sm text-[#4B6B7C]">
                  Jalur belajar adaptif Bab 1–6 akan terbuka bertahap mengikuti
                  ketuntasan tiap bab prioritas.
                </p>
              </div>
            </section>
          </div>
        ) : (
          /* ================================================================
             STATE 2: DASHBOARD JALUR BELAJAR (Pasca-Pretest)
             ================================================================ */
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
                  Jalur Pembelajaran Personal
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
                  Dashboard Jalur Belajar
                </h1>
              </div>
              <div className="text-xs text-[#4B6B7C]">
                Ambang ketuntasan bab &amp; setiap indikator:{" "}
                <span className="font-mono font-semibold text-[#0D1B2A] tabular-nums">
                  70.00
                </span>
              </div>
            </div>

            {/* Banner Posttest (Muncul bila Posttest sudah terbuka) */}
            {data.posttestUnlocked && (
              <section
                className={`flex flex-col justify-between gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center ${
                  data.posttestCompleted
                    ? "border-[#B8DACB] bg-[#E8F3EE]"
                    : "border-[#3D5A80]/40 bg-[#EAF2F8]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <span
                    className={`mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      data.posttestCompleted
                        ? "bg-white text-[#1F5E46]"
                        : "bg-[#3D5A80] text-white"
                    }`}
                  >
                    {data.posttestCompleted ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <Award className="h-5 w-5" />
                    )}
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-[#0D1B2A]">
                      {data.posttestCompleted
                        ? "Posttest Telah Diselesaikan"
                        : "Posttest Sudah Terbuka!"}
                    </h2>
                    <p className="mt-0.5 text-sm text-[#4B6B7C]">
                      {data.posttestCompleted
                        ? "Anda telah menuntaskan seluruh rangkaian pembelajaran dan Posttest. Lihat ringkasan peningkatan belajar Anda."
                        : data.settings.learningPhaseClosed
                          ? "Admin telah menutup tahap pembelajaran dan membuka akses Posttest (36 soal)."
                          : "Seluruh 6 bab telah mencapai status akhir. Silakan kerjakan Posttest (36 soal) untuk mengevaluasi hasil belajar Anda."}
                    </p>
                  </div>
                </div>

                {data.posttestCompleted ? (
                  <Link
                    href="/results"
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#0D1B2A] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1B263B]"
                  >
                    Lihat Hasil Belajar
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    href="/assessments/posttest"
                    className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A]"
                  >
                    <Play className="h-4 w-4" />
                    {data.posttest?.status === "IN_PROGRESS"
                      ? "Lanjutkan Posttest"
                      : "Mulai Posttest"}
                  </Link>
                )}
              </section>
            )}

            {/* Kartu Bento Atas (Asimetris 2:1) */}
            <section className="grid gap-5 lg:grid-cols-12">
              {/* Kiri (2/3): Kartu Fokus Gelap — Bab Prioritas Aktif */}
              <div className="relative overflow-hidden rounded-2xl bg-[#0D1B2A] p-6 text-white sm:p-7 lg:col-span-8">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -bottom-12 h-64 w-64 text-[#3D5A80]/30"
                  viewBox="0 0 200 200"
                  fill="none"
                >
                  <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="1.5" />
                  <circle cx="100" cy="100" r="60" stroke="currentColor" strokeWidth="1.5" />
                  <path
                    d="M15 135 Q 75 85, 130 120 T 195 90"
                    stroke="#98B4C7"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                  />
                </svg>

                {data.activeChapter ? (
                  <div className="relative z-10 flex h-full flex-col justify-between gap-6">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B263B] px-3 py-1 text-xs font-semibold text-[#C8D9E6]">
                          <Sparkles className="h-3.5 w-3.5 text-[#98B4C7]" />
                          Bab Prioritas Aktif
                        </span>
                        <span className="rounded-md bg-[#3D5A80]/40 px-2 py-0.5 font-mono text-xs font-semibold text-[#C8D9E6]">
                          {data.activeChapter.code}
                        </span>
                        {data.activeChapter.recommendedPackageType && (
                          <PackageBadge
                            packageType={data.activeChapter.recommendedPackageType}
                          />
                        )}
                      </div>

                      <h2 className="mt-4 text-xl font-bold text-white sm:text-2xl">
                        Bab {data.activeChapter.number}: {data.activeChapter.title}
                      </h2>

                      <div className="mt-4 grid grid-cols-3 gap-2.5 sm:max-w-lg">
                        {data.activeChapter.indicators.map((ind) => (
                          <div
                            key={ind.id}
                            className="rounded-lg border border-[#1B263B] bg-[#1B263B]/80 px-3 py-2"
                          >
                            <span className="block font-mono text-[11px] text-[#98B4C7]">
                              {ind.code}
                            </span>
                            <span className="mt-0.5 block text-sm font-bold text-white tabular-nums">
                              {formatForDisplay(ind.masteryValue)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#1B263B] pt-5">
                      <div>
                        <span className="block text-xs text-[#98B4C7]">
                          Mastery Bab Saat Ini
                        </span>
                        <span className="text-2xl font-bold text-white tabular-nums">
                          {formatForDisplay(data.activeChapter.masteryValue)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        {data.activeChapter.quizCompleted ? (
                          <>
                            <Link
                              href={`/chapters/${data.activeChapter.code}/material`}
                              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#98B4C7]/50 px-5 text-sm font-medium text-[#C8D9E6] transition-colors hover:bg-[#1B263B]"
                            >
                              <BookOpen className="h-4 w-4" />
                              Tinjau Materi
                            </Link>
                            <Link
                              href={`/chapters/${data.activeChapter.code}/formative`}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C8D9E6] px-6 text-sm font-semibold text-[#0D1B2A] transition-colors hover:bg-white"
                            >
                              Lanjut Formatif (Putaran{" "}
                              {data.activeChapter.formativeRoundsCompleted + 1}/2)
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                          </>
                        ) : (
                          <>
                            <Link
                              href={`/chapters/${data.activeChapter.code}/material`}
                              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C8D9E6] px-6 text-sm font-semibold text-[#0D1B2A] transition-colors hover:bg-white"
                            >
                              {data.activeChapter.materialConfirmedAt
                                ? `Buka Materi Bab ${data.activeChapter.number}`
                                : `Mulai Bab ${data.activeChapter.number}`}
                              <ArrowRight className="h-4 w-4" />
                            </Link>
                            {data.activeChapter.materialConfirmedAt && (
                              <Link
                                href={`/chapters/${data.activeChapter.code}/quiz`}
                                className="inline-flex h-11 items-center gap-2 rounded-full border border-[#98B4C7]/60 bg-[#3D5A80] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#4B6B7C]"
                              >
                                Mulai Kuis Bab
                              </Link>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="relative z-10 flex h-full flex-col justify-between gap-4">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B263B] px-3 py-1 text-xs font-semibold text-[#C8D9E6]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#98B4C7]" />
                        Tahap Pembelajaran Bab Selesai
                      </span>
                      <h2 className="mt-4 text-2xl font-bold text-white">
                        {data.posttestCompleted
                          ? "Seluruh Rangkaian Belajar Tuntas"
                          : "Tidak Ada Bab Aktif Tersisa"}
                      </h2>
                      <p className="mt-2 max-w-xl text-sm text-[#C8D9E6]">
                        {data.posttestCompleted
                          ? "Anda tetap dapat membuka kembali materi seluruh bab dalam mode baca serta meninjau ringkasan Hasil Belajar."
                          : "Seluruh bab telah mencapai status akhir atau tahap belajar telah ditutup. Lanjutkan ke Posttest untuk mengukur peningkatan penguasaan Anda."}
                      </p>
                    </div>
                    <div>
                      <Link
                        href={data.posttestCompleted ? "/results" : "/assessments/posttest"}
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-[#C8D9E6] px-6 text-sm font-semibold text-[#0D1B2A] hover:bg-white"
                      >
                        {data.posttestCompleted
                          ? "Lihat Hasil Belajar"
                          : "Kerjakan Posttest"}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* Kanan (1/3): Kartu Ringkasan Progres */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#D8E6F2] bg-white p-6 lg:col-span-4">
                <div>
                  <h2 className="text-sm font-semibold text-[#4B6B7C]">
                    Ringkasan Progres
                  </h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-[#EAF2F8] p-4">
                      <span className="block text-xs text-[#4B6B7C]">
                        Bab Tuntas
                      </span>
                      <span className="mt-1 block text-2xl font-bold text-[#0D1B2A] tabular-nums">
                        {data.summary.masteredCount}
                        <span className="text-sm font-medium text-[#4B6B7C]">
                          /{data.summary.totalChapters}
                        </span>
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F2EFE7] p-4">
                      <span className="block text-xs text-[#4B6B7C]">
                        Rata-rata Mastery
                      </span>
                      <span className="mt-1 block text-2xl font-bold text-[#0D1B2A] tabular-nums">
                        {data.summary.averageMastery !== null
                          ? formatForDisplay(data.summary.averageMastery)
                          : "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-[#D8E6F2] pt-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-[#4B6B7C]">Skor Pretest</span>
                    <span className="font-mono font-semibold text-[#0D1B2A] tabular-nums">
                      {data.pretest?.score !== null &&
                      data.pretest?.score !== undefined
                        ? formatForDisplay(data.pretest.score)
                        : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#4B6B7C]">Bab Selesai</span>
                    <span className="font-mono font-semibold text-[#0D1B2A] tabular-nums">
                      {data.summary.finishedCount} / {data.summary.totalChapters}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#4B6B7C]">Status Posttest</span>
                    <span className="font-medium text-[#3D5A80]">
                      {data.posttestCompleted
                        ? "Selesai"
                        : data.posttestUnlocked
                          ? "Terbuka"
                          : "Terkunci"}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Tabel 6 Bab */}
            <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
              <div className="flex flex-col justify-between gap-2 border-b border-[#D8E6F2] px-6 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-[#0D1B2A]">
                    Daftar 6 Bab &amp; Status Jalur Belajar
                  </h2>
                  <p className="text-xs text-[#4B6B7C]">
                    Bab berstatus Menunggu terkunci hingga menjadi Bab Prioritas
                    berikutnya. Bab yang telah selesai tetap dapat dibaca ulang.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-xs font-semibold text-[#4B6B7C] uppercase">
                    <tr>
                      <th className="px-5 py-3.5">Prioritas</th>
                      <th className="px-5 py-3.5">Bab &amp; Indikator</th>
                      <th className="px-5 py-3.5 text-right">Mastery</th>
                      <th className="px-5 py-3.5">Paket Bantuan</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8E6F2]">
                    {data.chapters.map((ch) => (
                      <tr
                        key={ch.chapterId}
                        className="transition-colors hover:bg-[#EAF2F8]/35"
                      >
                        <td className="px-5 py-4 font-mono text-xs font-semibold text-[#4B6B7C] tabular-nums">
                          {ch.priorityOrder !== null ? `#${ch.priorityOrder}` : "—"}
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                              {ch.code}
                            </span>
                            <span className="font-semibold text-[#0D1B2A]">
                              {ch.title}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {ch.indicators.map((ind) => (
                              <span
                                key={ind.id}
                                className="rounded bg-[#EAF2F8] px-2 py-0.5 font-mono text-[11px] text-[#4B6B7C] tabular-nums"
                              >
                                {ind.code}: {formatForDisplay(ind.masteryValue)}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-right font-mono text-base font-bold text-[#0D1B2A] tabular-nums">
                          {formatForDisplay(ch.masteryValue)}
                        </td>
                        <td className="px-5 py-4">
                          {ch.recommendedPackageType ? (
                            <PackageBadge packageType={ch.recommendedPackageType} />
                          ) : (
                            <span className="text-xs text-[#98B4C7]">
                              Belum dievaluasi
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          <ChapterStatusBadge status={ch.status} />
                        </td>
                        <td className="px-5 py-4 text-right">
                          {!ch.isUnlocked ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#98B4C7]">
                              <Lock className="h-3.5 w-3.5" />
                              Terkunci
                            </span>
                          ) : ch.isReadOnly ? (
                            <Link
                              href={`/chapters/${ch.code}/material`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#98B4C7] bg-white px-4 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              Baca Materi
                            </Link>
                          ) : (
                            <Link
                              href={
                                ch.quizCompleted
                                  ? `/chapters/${ch.code}/formative`
                                  : `/chapters/${ch.code}/material`
                              }
                              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3D5A80] px-4 text-xs font-semibold text-white hover:bg-[#0D1B2A]"
                            >
                              {ch.quizCompleted ? "Lanjut Formatif" : "Pelajari"}
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
    </>
  );
}
