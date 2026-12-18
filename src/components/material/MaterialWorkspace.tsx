"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  Lightbulb,
  ListTree,
} from "lucide-react";
import { MarkdownMath } from "@/components/material/MarkdownMath";
import {
  InteractivePractice,
  type PracticeExerciseItem,
} from "@/components/material/InteractivePractice";
import {
  ChapterStatusBadge,
  type ChapterStatusBadgeValue,
  type PackageTypeBadgeValue,
} from "@/components/ui/StatusBadge";

interface SupportPackageSection {
  indicatorCode: string;
  title: string;
  explanationMarkdown: string;
  pseudocode?: string;
  exampleCode: string;
  exampleMarkdown: string;
}

interface SupportPackageContent {
  conceptSummary: string;
  sections: SupportPackageSection[];
  keyTakeawayTitle: string;
  keyTakeawayMarkdown: string;
  referenceNote: string;
}

export interface MaterialWorkspaceProps {
  chapter: {
    number: number;
    code: string;
    title: string;
    conceptSummary: string;
  };
  progress: {
    status: ChapterStatusBadgeValue;
    masteryValue: number;
    quizCompleted: boolean;
    formativeRoundsCompleted: number;
    materialConfirmedAt: string | null;
    recommendedPackageType: PackageTypeBadgeValue;
  };
  isReadOnly: boolean;
  canStartQuiz: boolean;
  canStartFormative: boolean;
  supportPackage: {
    code: string;
    packageType: PackageTypeBadgeValue;
    content: SupportPackageContent;
    practiceExercises: PracticeExerciseItem[];
  };
}

const PACKAGE_BANNER_STYLE: Record<
  PackageTypeBadgeValue,
  {
    wrapper: string;
    accent: string;
    title: string;
    subtitle: string;
    microcopy: string;
  }
> = {
  REMEDIAL: {
    wrapper: "border-[#4B6B7C]/30 bg-[#F2EFE7] text-[#0D1B2A]",
    accent: "bg-[#4B6B7C] text-white",
    title: "Paket Remedial",
    subtitle: "Penguatan Konsep Dasar & Contoh Bertahap",
    microcopy:
      "Dirancang untuk membangun pemahaman konsep inti langkah demi langkah dengan contoh bertahap dan umpan balik pendamping.",
  },
  REINFORCEMENT: {
    wrapper: "border-[#3D5A80]/30 bg-[#EAF2F8] text-[#0D1B2A]",
    accent: "bg-[#3D5A80] text-white",
    title: "Paket Reinforcement",
    subtitle: "Pemantapan Penerapan & Variasi Kasus",
    microcopy:
      "Dirancang untuk memperkuat ketepatan analisis kompleksitas melalui variasi contoh kasus dan latihan terarah.",
  },
  ADVANCE: {
    wrapper: "border-[#98B4C7]/40 bg-[#1B263B] text-white",
    accent: "bg-[#C8D9E6] text-[#0D1B2A]",
    title: "Paket Advance",
    subtitle: "Pengayaan Penalaran & Analisis Lanjut",
    microcopy:
      "Dirancang untuk memperdalam ketajaman analisis asimtotik, pembuktian, dan perbandingan efisiensi pada kasus lanjut.",
  },
};

export function MaterialWorkspace({
  chapter,
  progress,
  isReadOnly,
  canStartQuiz: initialCanStartQuiz,
  canStartFormative,
  supportPackage,
}: MaterialWorkspaceProps) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(
    Boolean(progress.materialConfirmedAt)
  );
  const [canStartQuiz, setCanStartQuiz] = useState(initialCanStartQuiz);
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  const banner = PACKAGE_BANNER_STYLE[supportPackage.packageType];
  const content = supportPackage.content;
  const sections = Array.isArray(content?.sections) ? content.sections : [];

  async function handleConfirmToggle(checked: boolean) {
    if (!checked) return; // Konfirmasi sekali dicentang tercatat di server
    setConfirmError(null);
    setConfirming(true);
    try {
      const res = await fetch(`/api/chapters/${chapter.code}/confirm-material`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setConfirmError(
          json?.error?.message ?? "Gagal menyimpan konfirmasi materi."
        );
        return;
      }
      setConfirmed(true);
      setCanStartQuiz(Boolean(json?.data?.canStartQuiz));
      router.refresh();
    } catch {
      setConfirmError("Gagal terhubung ke server. Coba kembali.");
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div>
      {/* Top Breadcrumb */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#3D5A80] hover:text-[#0D1B2A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <ChapterStatusBadge status={progress.status} />
          {isReadOnly && (
            <span className="rounded-full border border-[#D8E6F2] bg-white px-3 py-1 text-xs font-medium text-[#4B6B7C]">
              Mode Baca
            </span>
          )}
        </div>
      </div>

      {/* 2-Column Layout: Left Main Content + Right Sticky Anchor */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Main Column */}
        <div className="space-y-6 lg:col-span-9">
          {/* Header & Supportive Package Banner */}
          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-[#0D1B2A] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                Bab {chapter.number} · {chapter.code}
              </span>
              <span className="rounded-md border border-[#D8E6F2] bg-white px-2.5 py-1 font-mono text-xs font-medium text-[#4B6B7C]">
                {supportPackage.code}
              </span>
            </div>

            <h1 className="text-2xl font-bold text-[#0D1B2A] sm:text-[30px]">
              {chapter.title}
            </h1>

            <div className={`rounded-2xl border p-5 ${banner.wrapper}`}>
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold ${banner.accent}`}
                >
                  {banner.title}
                </span>
                <span className="text-sm font-semibold">{banner.subtitle}</span>
              </div>
              <p
                className={`mt-2 text-sm leading-relaxed ${
                  supportPackage.packageType === "ADVANCE"
                    ? "text-[#C8D9E6]"
                    : "text-[#4B6B7C]"
                }`}
              >
                {banner.microcopy}
              </p>
            </div>
          </header>

          {/* Dasar Konsep */}
          <section
            id="dasar-konsep"
            className="scroll-mt-24 rounded-xl border border-[#D8E6F2] border-l-[3px] border-l-[#3D5A80] bg-[#EAF2F8] p-6"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-[#0D1B2A]">
              <BookOpen className="h-4 w-4 text-[#3D5A80]" />
              Dasar Konsep Bab {chapter.number}
            </div>
            <div className="mt-3">
              <MarkdownMath
                content={content?.conceptSummary || chapter.conceptSummary}
              />
            </div>
          </section>

          {/* 3 Bagian Indikator + Pseudocode + Contoh Bertahap */}
          {sections.map((sec, idx) => (
            <section
              key={sec.indicatorCode}
              id={`indikator-${sec.indicatorCode}`}
              className="scroll-mt-24 rounded-2xl border border-[#D8E6F2] bg-white p-6"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#0D1B2A] px-2.5 py-0.5 font-mono text-xs font-semibold text-white">
                  {sec.indicatorCode}
                </span>
                <span className="text-xs font-medium text-[#4B6B7C]">
                  Bagian {idx + 1} dari {sections.length}
                </span>
              </div>

              <h2 className="mt-2.5 text-xl font-semibold text-[#0D1B2A]">
                {sec.title}
              </h2>

              <div className="mt-3">
                <MarkdownMath content={sec.explanationMarkdown} />
              </div>

              {sec.pseudocode && sec.pseudocode.trim().length > 0 && (
                <div className="mt-5 overflow-hidden rounded-xl border border-[#1B263B] bg-[#1B263B]">
                  <div className="flex items-center gap-2 border-b border-[#3D5A80]/40 bg-[#0D1B2A] px-4 py-2 text-xs font-medium text-[#C8D9E6]">
                    <Code2 className="h-3.5 w-3.5 text-[#98B4C7]" />
                    Pseudocode — {sec.indicatorCode}
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-[13.5px] leading-[1.6] text-[#EAF2F8]">
                    <code>{sec.pseudocode}</code>
                  </pre>
                </div>
              )}

              {/* Kotak Contoh Bertahap (Warm Beige) */}
              <div className="mt-5 rounded-xl border border-[#4B6B7C]/20 border-l-[3px] border-l-[#4B6B7C] bg-[#F2EFE7] p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wide text-[#0D1B2A] uppercase">
                    Contoh Pengerjaan Bertahap
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#4B6B7C]">
                    {sec.exampleCode}
                  </span>
                </div>
                <div className="mt-3">
                  <MarkdownMath content={sec.exampleMarkdown} />
                </div>
              </div>
            </section>
          ))}

          {/* Kotak Catatan Penekanan */}
          {content?.keyTakeawayMarkdown && (
            <section
              id="catatan-penekanan"
              className="scroll-mt-24 rounded-xl border border-[#D8E6F2] border-l-[3px] border-l-[#3D5A80] bg-[#EAF2F8] p-6"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#0D1B2A]">
                <Lightbulb className="h-4 w-4 text-[#3D5A80]" />
                {content.keyTakeawayTitle || "Catatan Penekanan"}
              </div>
              <div className="mt-2.5">
                <MarkdownMath content={content.keyTakeawayMarkdown} />
              </div>
              {content.referenceNote && (
                <p className="mt-3 border-t border-[#C8D9E6] pt-2.5 text-xs text-[#4B6B7C]">
                  {content.referenceNote}
                </p>
              )}
            </section>
          )}

          {/* 3 Soal Latihan Mandiri Interaktif */}
          <InteractivePractice
            exercises={supportPackage.practiceExercises}
            isRemedial={supportPackage.packageType === "REMEDIAL"}
          />

          {/* Konfirmasi & CTA Kuis / Formatif */}
          <section
            id="konfirmasi-kuis"
            className="scroll-mt-24 rounded-2xl border border-[#D8E6F2] bg-white p-6"
          >
            {isReadOnly ? (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-[#0D1B2A]">
                    Mode Baca Ulang Materi
                  </h2>
                  <p className="mt-1 text-sm text-[#4B6B7C]">
                    Bab ini telah mencapai status akhir atau tahap pembelajaran
                    telah ditutup. Anda tetap dapat meninjau materi dan latihan
                    mandiri kapan saja.
                  </p>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
                >
                  Ke Dashboard
                </Link>
              </div>
            ) : canStartFormative ? (
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-base font-bold text-[#0D1B2A]">
                    Kuis Bab {chapter.number} Sudah Selesai
                  </h2>
                  <p className="mt-1 text-sm text-[#4B6B7C]">
                    Masih ada indikator di bawah ambang ketuntasan 70. Lanjutkan
                    ke Asesmen Formatif Adaptif (Putaran{" "}
                    {progress.formativeRoundsCompleted + 1}/2).
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 items-center rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                  >
                    Ke Dashboard
                  </Link>
                  <Link
                    href={`/chapters/${chapter.code}/formative`}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
                  >
                    Mulai Formatif Adaptif
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-bold text-[#0D1B2A]">
                    Konfirmasi Penyelesaian Materi
                  </h2>
                  <p className="mt-1 text-sm text-[#4B6B7C]">
                    Centang pernyataan di bawah ini untuk mengaktifkan tombol{" "}
                    <strong>Mulai Kuis Bab {chapter.number}</strong> (6 soal
                    pilihan ganda).
                  </p>
                </div>

                {confirmError && (
                  <div className="rounded-lg border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-2.5 text-xs text-[#8E2E26]">
                    {confirmError}
                  </div>
                )}

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/60 px-4 py-3.5 text-sm font-medium text-[#0D1B2A]">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    disabled={confirmed || confirming}
                    onChange={(e) => handleConfirmToggle(e.target.checked)}
                    className="h-5 w-5 rounded border-[#98B4C7] accent-[#3D5A80]"
                  />
                  <span className="flex items-center gap-2">
                    Saya telah mempelajari materi ini
                    {confirmed && (
                      <CheckCircle2 className="h-4 w-4 text-[#1F5E46]" />
                    )}
                    {confirming && (
                      <span className="text-xs font-normal text-[#4B6B7C]">
                        (Menyimpan...)
                      </span>
                    )}
                  </span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Link
                    href="/dashboard"
                    className="inline-flex h-11 items-center gap-2 rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                  >
                    Ke Dashboard
                  </Link>

                  {canStartQuiz ? (
                    <Link
                      href={`/chapters/${chapter.code}/quiz`}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A]"
                    >
                      Mulai Kuis Bab {chapter.number}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex h-11 cursor-not-allowed items-center gap-2 rounded-full bg-[#C8D9E6] px-7 text-sm font-semibold text-[#4B6B7C]"
                    >
                      Mulai Kuis Bab {chapter.number}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Sticky Anchor Right Column (Desktop) */}
        <aside className="hidden lg:col-span-3 lg:block">
          <nav
            aria-label="Daftar isi materi"
            className="sticky top-24 rounded-2xl border border-[#D8E6F2] bg-white p-5"
          >
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#4B6B7C] uppercase">
              <ListTree className="h-4 w-4 text-[#3D5A80]" />
              Daftar Isi
            </div>
            <ul className="mt-3 space-y-1.5 text-xs">
              <li>
                <a
                  href="#dasar-konsep"
                  className="block rounded-lg px-2.5 py-2 font-medium text-[#1B263B] hover:bg-[#EAF2F8] hover:text-[#3D5A80]"
                >
                  Dasar Konsep
                </a>
              </li>
              {sections.map((sec) => (
                <li key={sec.indicatorCode}>
                  <a
                    href={`#indikator-${sec.indicatorCode}`}
                    className="block rounded-lg px-2.5 py-2 text-[#4B6B7C] hover:bg-[#EAF2F8] hover:text-[#0D1B2A]"
                  >
                    <span className="font-mono font-semibold text-[#3D5A80]">
                      {sec.indicatorCode}
                    </span>{" "}
                    <span className="line-clamp-1">{sec.title}</span>
                  </a>
                </li>
              ))}
              {content?.keyTakeawayMarkdown && (
                <li>
                  <a
                    href="#catatan-penekanan"
                    className="block rounded-lg px-2.5 py-2 font-medium text-[#1B263B] hover:bg-[#EAF2F8] hover:text-[#3D5A80]"
                  >
                    Catatan Penekanan
                  </a>
                </li>
              )}
              <li>
                <a
                  href="#latihan-mandiri"
                  className="block rounded-lg px-2.5 py-2 font-medium text-[#1B263B] hover:bg-[#EAF2F8] hover:text-[#3D5A80]"
                >
                  Latihan Mandiri ({supportPackage.practiceExercises.length})
                </a>
              </li>
              <li>
                <a
                  href="#konfirmasi-kuis"
                  className="block rounded-lg px-2.5 py-2 font-semibold text-[#3D5A80] hover:bg-[#EAF2F8]"
                >
                  Konfirmasi &amp; Kuis
                </a>
              </li>
            </ul>
          </nav>
        </aside>
      </div>
    </div>
  );
}
