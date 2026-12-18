"use client";

import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
} from "lucide-react";
import { formatForDisplay } from "@/lib/engine";
import {
  ChapterStatusBadge,
  type ChapterStatusBadgeValue,
} from "@/components/ui/StatusBadge";
import type { SubmitAssessmentResult } from "@/lib/services/assessment.service";

export function PostSubmitSummary({
  result,
}: {
  result: SubmitAssessmentResult;
}) {
  if (result.status === "TIMEOUT_INCOMPLETE") {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-2xl border border-[#E8BBB5] bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAE8] text-[#8E2E26]">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-[#0D1B2A]">
            Waktu Pretest Habis — Sesi Terkunci
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
            Waktu pengerjaan berakhir saat baru{" "}
            <strong className="font-mono text-[#0D1B2A] tabular-nums">
              {result.answeredCount} / {result.totalQuestions}
            </strong>{" "}
            soal terjawab. Seluruh jawaban Anda tetap tersimpan dengan aman.
            Silakan hubungi dosen/Admin agar sesi Pretest dibuka kembali untuk
            melengkapi sisa soal.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const label =
    result.assessmentType === "QUIZ"
      ? `Ringkasan Kuis Bab (${result.chapterCode ?? ""})`
      : result.assessmentType === "FORMATIVE"
        ? `Ringkasan Formatif Adaptif (${result.chapterCode ?? ""})`
        : "Ringkasan Asesmen";

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:py-14">
      <div className="rounded-2xl border border-[#D8E6F2] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E6F2] pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3D5A80] uppercase">
              <ClipboardCheck className="h-4 w-4" />
              {label}
            </span>
            {result.chapterTitle && (
              <h1 className="mt-1 text-xl font-bold text-[#0D1B2A] sm:text-2xl">
                {result.chapterTitle}
              </h1>
            )}
          </div>
          {result.chapterStatus && (
            <ChapterStatusBadge
              status={result.chapterStatus as ChapterStatusBadgeValue}
            />
          )}
        </div>

        {/* Skor & Perubahan Mastery Bab */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl bg-[#EAF2F8] p-5">
            <span className="block text-xs font-semibold text-[#4B6B7C] uppercase">
              Skor Asesmen
            </span>
            <p className="mt-2 text-3xl font-bold text-[#0D1B2A] tabular-nums">
              {result.score !== null ? formatForDisplay(result.score) : "—"}
            </p>
            <p className="mt-1 text-xs text-[#4B6B7C] tabular-nums">
              {result.correctCount ?? 0} benar dari {result.totalQuestions} soal
            </p>
          </div>

          <div className="rounded-xl bg-[#0D1B2A] p-5 text-white">
            <span className="block text-xs font-semibold text-[#98B4C7] uppercase">
              Mastery Bab
            </span>
            <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
              {result.chapterMasteryBefore !== null && (
                <>
                  <span className="text-base text-[#98B4C7]">
                    {formatForDisplay(result.chapterMasteryBefore)}
                  </span>
                  <span className="text-[#98B4C7]">→</span>
                </>
              )}
              <span className="text-3xl font-bold text-white">
                {result.chapterMasteryAfter !== null
                  ? formatForDisplay(result.chapterMasteryAfter)
                  : "—"}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#C8D9E6]">
              Ambang ketuntasan bab &amp; tiap indikator: 70.00
            </p>
          </div>
        </div>

        {/* 3 Progress Bar Indikator dengan Garis Ambang 70 */}
        {result.indicatorDeltas.length > 0 && (
          <div className="mt-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#0D1B2A]">
                Pembaruan Mastery per Indikator (EMA)
              </h2>
              <span className="font-mono text-xs text-[#4B6B7C]">
                Garis ambang: 70
              </span>
            </div>

            <div className="space-y-3.5">
              {result.indicatorDeltas.map((ind) => {
                const pct = Math.max(0, Math.min(100, ind.newMastery));
                const passed = ind.newMastery >= 70;
                return (
                  <div
                    key={ind.indicatorId}
                    className="rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/35 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono font-semibold text-white">
                          {ind.indicatorCode}
                        </span>
                        {ind.updated ? (
                          <span className="text-[#3D5A80] font-medium">
                            Diperbarui
                          </span>
                        ) : (
                          <span className="text-[#4B6B7C]">Tetap</span>
                        )}
                      </div>
                      <span className="font-mono font-semibold text-[#0D1B2A] tabular-nums">
                        {formatForDisplay(ind.previousMastery)} →{" "}
                        <span
                          className={
                            passed ? "text-[#1F5E46]" : "text-[#8A5A14]"
                          }
                        >
                          {formatForDisplay(ind.newMastery)}
                        </span>
                      </span>
                    </div>

                    {/* Bar + Vertical Threshold Marker at 70% */}
                    <div className="relative mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[#D8E6F2]">
                      <div
                        className={`h-full rounded-full transition-all ${
                          passed ? "bg-[#1F5E46]" : "bg-[#3D5A80]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <div
                        title="Ambang ketuntasan 70"
                        className="absolute inset-y-0 w-0.5 bg-[#0D1B2A]"
                        style={{ left: "70%" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Pesan Status & CTA Utama (Tanpa kunci jawaban / pembahasan — AGENTS.md B.2) */}
        <div className="mt-7 flex flex-col items-start justify-between gap-4 border-t border-[#D8E6F2] pt-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-2 text-xs text-[#4B6B7C]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D5A80]" />
            <span>
              {result.nextAction.type === "START_FORMATIVE"
                ? `Indikator ${result.nextAction.targetIndicatorCode} masih di bawah ambang 70. Lanjutkan ke Asesmen Formatif Adaptif (Putaran ${result.nextAction.nextRound}/2).`
                : result.chapterStatus === "TUNTAS"
                  ? "Selamat! Bab ini telah memenuhi kriteria ketuntasan (>= 70 pada bab dan seluruh indikator)."
                  : result.chapterStatus === "SELESAI_PERLU_PENGUATAN"
                    ? "Anda telah menyelesaikan 2 putaran formatif. Bab dicatat selesai dengan catatan perlu penguatan."
                    : "Hasil asesmen telah tersimpan di profil belajar Anda."}
            </span>
          </div>

          {result.nextAction.type === "START_FORMATIVE" ? (
            <Link
              href={`/chapters/${result.nextAction.chapterCode}/formative`}
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
            >
              Lanjut Formatif: {result.nextAction.targetIndicatorCode}
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/dashboard"
              className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
            >
              Kembali ke Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
