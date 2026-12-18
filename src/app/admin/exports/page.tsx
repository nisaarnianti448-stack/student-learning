import type { Metadata } from "next";
import { Download, FileSpreadsheet, FileText, Info } from "lucide-react";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "Export Data Penelitian — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminExportsPage() {
  const [studentCount, progressCount, fuzzyLogCount, responseCount] =
    await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.chapterProgress.count(),
      prisma.fuzzyRecommendationLog.count(),
      prisma.assessmentResponse.count(),
    ]);

  const sheets = [
    {
      key: "prepost",
      title: "Sheet 1 — Ringkasan Pre-Post & N-Gain",
      countLabel: `${studentCount} mahasiswa`,
      desc: "ID pengguna, NIM, Nama, Skor Pretest, Skor Posttest, Selisih Skor, N-Gain individual (UNDEFINED jika Pretest = 100; nilai negatif tetap masuk rata-rata), kelengkapan pasangan, dan statistik deskriptif Bab IV.",
    },
    {
      key: "mastery",
      title: "Sheet 2 — Perjalanan Mastery & Status Bab",
      countLabel: `${progressCount} baris progres`,
      desc: "Mastery awal Pretest, pasca-Kuis, pasca-Formatif 1 & 2, mastery akhir bab, mastery 3 indikator, jumlah putaran formatif, paket bantuan, dan status akhir untuk seluruh 6 bab per mahasiswa.",
    },
    {
      key: "fuzzy",
      title: "Sheet 3 — Riwayat Rekomendasi Fuzzy Mamdani",
      countLabel: `${fuzzyLogCount} log inferensi`,
      desc: "Mastery input, TB aktual & TB clamped, CE (%), PE (%), AT (%), EAB input, centroid z* presisi penuh & 2 desimal, paket rekomendasi, status log, dan versi konfigurasi Fuzzy.",
    },
    {
      key: "responses",
      title: "Sheet 4 — Log Respons Per Butir",
      countLabel: `${responseCount} respons butir`,
      desc: "ID sesi, ID pengguna, jenis asesmen, bab & indikator, ID & versi soal, kategori, kesulitan, jawaban dipilih, benar/salah, durasi aktual (detik), waktu acuan, dan waktu dibuka.",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
          Arsip &amp; Analisis Bab IV
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
          Export Data Penelitian (XLSX &amp; CSV)
        </h1>
        <p className="mt-1 text-sm text-[#4B6B7C]">
          Unduh seluruh dataset penelitian terstruktur langsung dari PostgreSQL
          untuk verifikasi manual, uji kesesuaian ahli, dan analisis N-Gain.
        </p>
      </div>

      {/* Primary Multi-Sheet XLSX Card */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0D1B2A] p-6 text-white sm:p-8">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-10 h-56 w-56 text-[#3D5A80]/30"
          viewBox="0 0 200 200"
          fill="none"
        >
          <circle cx="100" cy="100" r="85" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="100" cy="100" r="55" stroke="currentColor" strokeWidth="1.5" />
        </svg>

        <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B263B] px-3 py-1 text-xs font-semibold text-[#C8D9E6]">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Workbook Multi-Sheet Excel (.xlsx)
            </span>
            <h2 className="mt-3 text-xl font-bold text-white sm:text-2xl">
              Unduh Paket Lengkap 4 Sheet Penelitian Bab IV
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#C8D9E6]">
              Berisi seluruh 4 lembar kerja terformat rapi (header beku, desimal
              terstandar, dan tabel statistik deskriptif otomatis pada Sheet 1).
              Disarankan untuk mengunduh backup ini segera setelah setiap
              pertemuan kelas selesai.
            </p>
          </div>

          <a
            href="/api/admin/exports/research?format=xlsx"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-[#C8D9E6] px-7 text-sm font-bold text-[#0D1B2A] transition-colors hover:bg-white"
          >
            <Download className="h-4 w-4" />
            Unduh XLSX (4 Sheet)
          </a>
        </div>
      </section>

      {/* Individual CSV Cards */}
      <section className="grid gap-4 md:grid-cols-2">
        {sheets.map((s) => (
          <div
            key={s.key}
            className="flex flex-col justify-between rounded-2xl border border-[#D8E6F2] bg-white p-6"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#EAF2F8] text-[#3D5A80]">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="rounded-full bg-[#EAF2F8] px-3 py-1 font-mono text-xs font-semibold text-[#3D5A80] tabular-nums">
                  {s.countLabel}
                </span>
              </div>
              <h3 className="mt-4 text-base font-bold text-[#0D1B2A]">
                {s.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[#4B6B7C]">
                {s.desc}
              </p>
            </div>

            <div className="mt-5 border-t border-[#D8E6F2] pt-4">
              <a
                href={`/api/admin/exports/research?format=csv&sheet=${s.key}`}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#98B4C7] bg-white px-5 text-xs font-semibold text-[#1B263B] transition-colors hover:bg-[#EAF2F8]"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh CSV ({s.key}.csv)
              </a>
            </div>
          </div>
        ))}
      </section>

      {/* Catatan Aturan N-Gain */}
      <div className="flex items-start gap-3 rounded-xl border border-[#D8E6F2] border-l-[3px] border-l-[#3D5A80] bg-[#EAF2F8] p-4 text-xs text-[#1B263B]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#3D5A80]" />
        <p className="leading-relaxed">
          <strong>Ketentuan Integritas Data N-Gain:</strong> Jika skor Pretest
          mahasiswa bernilai <span className="font-mono font-bold">100</span>,
          N-Gain dicatat <span className="font-mono font-bold">UNDEFINED</span>{" "}
          (tidak dibagi nol) dan dikeluarkan dari rata-rata N-Gain individual.
          Nilai N-Gain negatif tetap dipertahankan apa adanya dalam perhitungan
          rata-rata kohort.
        </p>
      </div>
    </div>
  );
}
