import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  GitBranch,
  Layers,
  Sparkles,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { PackageBadge } from "@/components/ui/StatusBadge";

const CURRICULUM_CHAPTERS = [
  {
    code: "B1",
    title: "Dasar Analisis Kompleksitas Algoritma",
    indicators: ["B1-I1", "B1-I2", "B1-I3"],
    summary:
      "Efisiensi waktu & ruang, identifikasi operasi dasar, serta analisis best, average, dan worst case.",
  },
  {
    code: "B2",
    title: "Pertumbuhan Fungsi dan Notasi Asimtotik",
    indicators: ["B2-I1", "B2-I2", "B2-I3"],
    summary:
      "Perbandingan laju pertumbuhan fungsi, definisi formal Big-O, Big-Omega, Big-Theta, dan sifat asimtotik.",
  },
  {
    code: "B3",
    title: "Analisis Algoritma Iteratif",
    indicators: ["B3-I1", "B3-I2", "B3-I3"],
    summary:
      "Perumusan notasi sigma pada kalang tunggal, kalang bersarang independen/dependen, dan kelas efisiensinya.",
  },
  {
    code: "B4",
    title: "Analisis Algoritma Rekursif",
    indicators: ["B4-I1", "B4-I2", "B4-I3"],
    summary:
      "Penyusunan relasi rekurensi, metode substitusi mundur, pohon rekursi, dan penerapan Teorema Master.",
  },
  {
    code: "B5",
    title: "Kompleksitas Pencarian Linear",
    indicators: ["B5-I1", "B5-I2", "B5-I3"],
    summary:
      "Mekanisme pencarian sekuensial, analisis kasus terbaik, terburuk, serta ekspektasi kasus rata-rata.",
  },
  {
    code: "B6",
    title: "Kompleksitas Algoritma Pengurutan",
    indicators: ["B6-I1", "B6-I2", "B6-I3"],
    summary:
      "Analisis kompleksitas pengurutan dasar (Bubble, Selection, Insertion) hingga Divide-and-Conquer (Merge, Quick).",
  },
];

const LEARNING_STEPS = [
  {
    step: "01",
    title: "Pretest Diagnostik",
    desc: "36 soal terstruktur (6 soal/bab) memetakan mastery awal 18 indikator beserta waktu & pola kesalahan.",
  },
  {
    step: "02",
    title: "Prioritas & Fuzzy Mamdani",
    desc: "Bab ber-mastery terendah dipilih otomatis dan diberi 1 paket bantuan (Remedial, Reinforcement, atau Advance).",
  },
  {
    step: "03",
    title: "Materi & Latihan Mandiri",
    desc: "Belajar konsep, pseudocode, contoh bertahap, serta 3 latihan interaktif berpembahasan (tidak memengaruhi mastery).",
  },
  {
    step: "04",
    title: "Kuis & Formatif Adaptif",
    desc: "Kuis 6 soal memperbarui mastery (EMA 0,4/0,6). Indikator < 70 mendapat evaluasi formatif terarah hingga 2 putaran.",
  },
  {
    step: "05",
    title: "Posttest & Hasil Belajar",
    desc: "36 soal sebanding mengevaluasi peningkatan penguasaan serta menampilkan rekap skor dan ketuntasan 6 bab.",
  },
];

export default async function HomePage() {
  const user = await getCurrentUser().catch(() => null);
  const dashboardHref = user?.role === "ADMIN" ? "/admin" : "/dashboard";

  return (
    <div className="min-h-screen bg-white text-[#1B263B]">
      {/* Top Utility Bar */}
      <div className="bg-[#0D1B2A] px-4 py-2 text-xs text-[#C8D9E6]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <span>Teknik Informatika — UIN Maulana Malik Ibrahim Malang</span>
          <span className="hidden font-mono text-[11px] text-[#98B4C7] sm:inline">
            Semester 4 · Kompleksitas Algoritma
          </span>
        </div>
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-[#D8E6F2] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D1B2A] font-mono text-sm font-bold text-white">
              KA
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold text-[#0D1B2A]">
                Kompleksitas Algoritma
              </span>
              <span className="block text-[11px] text-[#4B6B7C]">
                Personalized Learning Path
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#1B263B] md:flex">
            <a href="#tentang" className="transition-colors hover:text-[#3D5A80]">
              Tentang
            </a>
            <a href="#materi" className="transition-colors hover:text-[#3D5A80]">
              Materi
            </a>
            <a href="#alur" className="transition-colors hover:text-[#3D5A80]">
              Alur Belajar
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href={dashboardHref}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0D1B2A]"
              >
                {user.role === "ADMIN" ? "Panel Admin" : "Ke Dashboard"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-medium text-[#1B263B] transition-colors hover:bg-[#EAF2F8]"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  className="inline-flex h-10 items-center rounded-full bg-[#3D5A80] px-5 text-sm font-medium text-white transition-colors hover:bg-[#0D1B2A]"
                >
                  Daftar
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[#D8E6F2] bg-[#EAF2F8]">
        {/* Lightweight geometric wave SVG */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-24 h-[420px] w-[420px] text-[#3D5A80]/10"
          viewBox="0 0 400 400"
          fill="none"
        >
          <circle cx="200" cy="200" r="180" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="135" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="200" cy="200" r="90" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="M20 260 Q 130 180, 230 250 T 390 190"
            stroke="#3D5A80"
            strokeOpacity="0.2"
            strokeWidth="2"
          />
        </svg>

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#98B4C7] bg-white px-4 py-1.5 text-xs font-semibold text-[#3D5A80]">
              <Sparkles className="h-3.5 w-3.5" />
              Berbasis Fuzzy Mamdani &amp; Pemodelan Mastery Indikator
            </span>

            <h1 className="mt-6 text-4xl leading-[1.15] font-bold tracking-tight text-[#0D1B2A] sm:text-[44px]">
              Pembelajaran Kompleksitas Algoritma yang Beradaptasi dengan Cara
              Anda Memahami Materi
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#4B6B7C]">
              Atasi miskonsepsi notasi asimtotik, sumasi iteratif, hingga relasi
              rekurensi melalui jalur belajar personal. Sistem mengurutkan bab
              prioritas dari penguasaan terendah, merekomendasikan paket bantuan
              tepat sasaran, dan memperkuat indikator yang belum tuntas secara
              terukur.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href={user ? dashboardHref : "/register"}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A]"
              >
                {user ? "Lanjutkan Belajar" : "Mulai Belajar Sekarang"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#alur"
                className="inline-flex h-11 items-center rounded-full border border-[#98B4C7] bg-white px-6 text-sm font-semibold text-[#1B263B] transition-colors hover:bg-[#D8E6F2]/50"
              >
                Lihat Alur Pembelajaran
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-6 border-t border-[#C8D9E6] pt-6 text-sm text-[#4B6B7C]">
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-[#0D1B2A] tabular-nums">
                  6
                </span>
                <span>Bab Kurikulum</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-[#0D1B2A] tabular-nums">
                  18
                </span>
                <span>Indikator &amp; Paket Bantuan</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-lg font-bold text-[#0D1B2A] tabular-nums">
                  27
                </span>
                <span>Aturan Inferensi Fuzzy</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Editorial Bento Grid — 3 Pilar Personalisasi */}
      <section id="tentang" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Pilar Personalisasi
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Tiga Keputusan Adaptif yang Saling Terhubung
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
            Bukan sekadar menampilkan nilai akhir—setiap tahapan belajar dipandu
            oleh model penguasaan pada tingkat indikator.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-12">
          {/* Card 1: White */}
          <article className="flex flex-col justify-between rounded-xl border border-[#D8E6F2] bg-white p-6 lg:col-span-4">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#EAF2F8] text-[#3D5A80]">
                <BarChart3 className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-[#0D1B2A]">
                1. Ranking Mastery Bab
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
                Setelah Pretest, sistem mengurutkan seluruh bab yang belum tuntas
                dari nilai <em>mastery</em> terendah (dengan pemecah seri nomor
                bab terkecil) agar Anda fokus pada materi paling membutuhkan.
              </p>
            </div>
            <div className="mt-6 border-t border-[#D8E6F2] pt-4 font-mono text-xs text-[#4B6B7C]">
              c* = argmin M_c · tie-breaker B1 → B6
            </div>
          </article>

          {/* Card 2: Warm Beige */}
          <article className="flex flex-col justify-between rounded-xl border border-[#D8E6F2] bg-[#F2EFE7] p-6 lg:col-span-4">
            <div>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-white text-[#4B6B7C]">
                <GitBranch className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-[#0D1B2A]">
                2. Rekomendasi Fuzzy Mamdani
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
                Sebelum mempelajari bab prioritas, mesin Fuzzy Mamdani
                mengevaluasi <strong>Mastery</strong>,{" "}
                <strong>Time Burden</strong>, dan{" "}
                <strong>Error-Attempt Burden</strong> pada 27 aturan dengan
                centroid diskret 1.001 titik.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-2 border-t border-[#4B6B7C]/20 pt-4">
              <PackageBadge packageType="REMEDIAL" />
              <PackageBadge packageType="REINFORCEMENT" />
              <PackageBadge packageType="ADVANCE" />
            </div>
          </article>

          {/* Card 3: Dark Navy Accent */}
          <article className="relative flex flex-col justify-between overflow-hidden rounded-xl bg-[#0D1B2A] p-6 text-white lg:col-span-4">
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 h-40 w-40 text-[#3D5A80]/30"
              viewBox="0 0 120 120"
              fill="none"
            >
              <circle cx="60" cy="60" r="52" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="60" cy="60" r="32" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <div className="relative z-10">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#1B263B] text-[#C8D9E6]">
                <BookOpenCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-white">
                3. Formatif Adaptif Terarah
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#C8D9E6]">
                Jika pasca-kuis masih ada indikator di bawah ambang ketuntasan{" "}
                <span className="font-mono text-white">70</span>, sistem menyajikan
                5 soal khusus pada indikator terlemah (maks. 2 putaran) sambil
                memperbarui <em>mastery</em> lewat EMA.
              </p>
            </div>
            <div className="relative z-10 mt-6 border-t border-[#1B263B] pt-4 font-mono text-xs text-[#98B4C7]">
              M_baru = 0.4·M_lama + 0.6·S_terbaru
            </div>
          </article>
        </div>
      </section>

      {/* Cakupan 6 Bab Materi */}
      <section
        id="materi"
        className="border-y border-[#D8E6F2] bg-[#EAF2F8]/60 py-16 lg:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
                Struktur Kurikulum
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
                6 Bab · 18 Indikator Pembelajaran
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#4B6B7C]">
              <Layers className="h-4 w-4 text-[#3D5A80]" />
              Masing-masing dilengkapi 3 paket bantuan &amp; latihan mandiri
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CURRICULUM_CHAPTERS.map((ch) => (
              <div
                key={ch.code}
                className="rounded-xl border border-[#D8E6F2] bg-white p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#0D1B2A] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                    {ch.code}
                  </span>
                  <div className="flex gap-1">
                    {ch.indicators.map((ind) => (
                      <span
                        key={ind}
                        className="rounded bg-[#EAF2F8] px-1.5 py-0.5 font-mono text-[11px] text-[#3D5A80]"
                      >
                        {ind}
                      </span>
                    ))}
                  </div>
                </div>
                <h3 className="mt-4 text-base font-semibold text-[#0D1B2A]">
                  {ch.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
                  {ch.summary}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alur Pembelajaran */}
      <section id="alur" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Tahapan Belajar
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Alur Pembelajaran Adaptif Mahasiswa
          </h2>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-5">
          {LEARNING_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-[#D8E6F2] bg-white p-5"
            >
              <span className="font-mono text-xs font-bold text-[#3D5A80] tabular-nums">
                TAHAP {item.step}
              </span>
              <h3 className="mt-2 text-sm font-semibold text-[#0D1B2A]">
                {item.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#4B6B7C]">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[#0D1B2A] p-8 text-white sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-[#C8D9E6]">
              <CheckCircle2 className="h-4 w-4 text-[#98B4C7]" />
              Siap mengikuti pembelajaran terpersonalisasi?
            </div>
            <h3 className="mt-2 text-xl font-bold text-white">
              Daftar dengan NIM &amp; Email Anda untuk memulai Pretest
            </h3>
          </div>
          <Link
            href={user ? dashboardHref : "/register"}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#C8D9E6] px-6 text-sm font-semibold text-[#0D1B2A] transition-colors hover:bg-white"
          >
            {user ? "Buka Dashboard" : "Buat Akun Mahasiswa"}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#0D1B2A] py-8 text-xs text-[#98B4C7]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p>
            © 2026 Kompleksitas Algoritma — Personalized Learning Path (Fuzzy
            Mamdani).
          </p>
          <p className="text-[#C8D9E6]">
            Prodi Teknik Informatika · UIN Maulana Malik Ibrahim Malang
          </p>
        </div>
      </footer>
    </div>
  );
}
