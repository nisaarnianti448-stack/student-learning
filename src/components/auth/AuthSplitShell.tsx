import Link from "next/link";
import type { ReactNode } from "react";

const CHAPTER_LIST = [
  { code: "B1", title: "Dasar Analisis Kompleksitas" },
  { code: "B2", title: "Pertumbuhan Fungsi & Notasi Asimtotik" },
  { code: "B3", title: "Analisis Algoritma Iteratif" },
  { code: "B4", title: "Analisis Algoritma Rekursif" },
  { code: "B5", title: "Kompleksitas Pencarian Linear" },
  { code: "B6", title: "Kompleksitas Algoritma Pengurutan" },
];

export function AuthSplitShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#EAF2F8]">
      {/* Top Utility Bar */}
      <div className="bg-[#0D1B2A] px-4 py-2 text-center text-xs text-[#C8D9E6]">
        Teknik Informatika — UIN Maulana Malik Ibrahim Malang
      </div>

      <main className="mx-auto flex min-h-[calc(100vh-36px)] max-w-5xl items-center justify-center px-4 py-10 sm:px-6">
        <div className="grid w-full overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white lg:grid-cols-12">
          {/* Left Branding Panel (Desktop) */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0D1B2A] p-8 text-white lg:col-span-5 lg:flex">
            {/* Subtle geometric wave SVG */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute -right-14 -bottom-14 h-72 w-72 text-[#3D5A80]/25"
              viewBox="0 0 200 200"
              fill="none"
            >
              <circle cx="100" cy="100" r="90" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="100" cy="100" r="65" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="100" cy="100" r="40" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M10 130 Q 65 90, 120 125 T 195 100"
                stroke="#98B4C7"
                strokeWidth="1.5"
                strokeOpacity="0.45"
              />
            </svg>

            <div className="relative z-10">
              <Link href="/" className="inline-flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#98B4C7]/40 bg-[#1B263B] font-mono text-sm font-bold text-white">
                  KA
                </span>
                <span className="text-sm font-semibold tracking-tight text-white">
                  Kompleksitas Algoritma
                </span>
              </Link>

              <p className="mt-8 text-xs font-medium tracking-wider text-[#98B4C7] uppercase">
                Personalized Learning Path
              </p>
              <h2 className="mt-2 text-2xl leading-snug font-bold text-white">
                Belajar Efisiensi Algoritma Sesuai Profil Penguasaan Anda
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#C8D9E6]">
                Sistem memetakan penguasaan per indikator melalui Pretest, memilih
                paket bantuan secara adaptif dengan Fuzzy Mamdani, dan menguatkan
                kompetensi lewat asesmen formatif terarah.
              </p>
            </div>

            <div className="relative z-10 mt-8 border-t border-[#1B263B] pt-6">
              <p className="mb-3 text-xs font-medium text-[#98B4C7]">
                Cakupan 6 Bab · 18 Indikator
              </p>
              <ul className="space-y-2 text-xs text-[#C8D9E6]">
                {CHAPTER_LIST.map((ch) => (
                  <li key={ch.code} className="flex items-center gap-2.5">
                    <span className="rounded bg-[#1B263B] px-1.5 py-0.5 font-mono text-[11px] text-[#98B4C7]">
                      {ch.code}
                    </span>
                    <span className="truncate">{ch.title}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>

          {/* Right Form Panel */}
          <section className="p-6 sm:p-8 lg:col-span-7 lg:p-10">
            <div className="mb-6 flex items-center justify-between lg:hidden">
              <Link href="/" className="inline-flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D1B2A] font-mono text-xs font-bold text-white">
                  KA
                </span>
                <span className="text-sm font-bold text-[#0D1B2A]">
                  Kompleksitas Algoritma
                </span>
              </Link>
            </div>

            <div>
              <h1 className="text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[#4B6B7C]">{subtitle}</p>
            </div>

            <div className="mt-6">{children}</div>
          </section>
        </div>
      </main>
    </div>
  );
}
