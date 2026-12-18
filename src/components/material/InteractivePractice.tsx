"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, Info, RotateCcw, XCircle } from "lucide-react";
import { MarkdownMath } from "@/components/material/MarkdownMath";

export interface PracticeExerciseItem {
  id: string;
  code: string;
  orderIndex: number;
  indicatorCode: string;
  questionText: string;
  options: Record<string, string>;
  correctOption: string;
  explanation: string;
  feedback?: string | null;
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

/**
 * 3 Soal Latihan Mandiri Interaktif (L1–L3) pada Halaman Materi Bantuan.
 * Terisolasi penuh dari database asesmen (AGENTS.md B.3):
 * tidak pernah mengubah IndicatorMastery, ChapterProgress, TB, maupun EAB.
 */
export function InteractivePractice({
  exercises,
  isRemedial,
}: {
  exercises: PracticeExerciseItem[];
  isRemedial: boolean;
}) {
  const [selectedMap, setSelectedMap] = useState<Record<string, string>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});

  if (exercises.length === 0) {
    return null;
  }

  return (
    <section
      id="latihan-mandiri"
      className="scroll-mt-24 rounded-2xl border border-[#D8E6F2] bg-white p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#D8E6F2] pb-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2F8] px-3 py-1 text-xs font-semibold text-[#3D5A80]">
            <HelpCircle className="h-3.5 w-3.5" />
            Latihan Mandiri Interaktif (Opsional)
          </span>
          <h2 className="mt-2.5 text-lg font-bold text-[#0D1B2A]">
            Uji Pemahaman Sebelum Kuis ({exercises.length} Soal)
          </h2>
          <p className="mt-1 text-xs text-[#4B6B7C]">
            Latihan ini dilengkapi kunci jawaban dan pembahasan langsung. Hasil
            latihan mandiri <strong>tidak memengaruhi</strong> nilai{" "}
            <em>mastery</em>, <em>Time Burden</em>, maupun status ketuntasan bab.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-6">
        {exercises.map((ex, idx) => {
          const selected = selectedMap[ex.id] ?? null;
          const isChecked = checkedMap[ex.id] === true;
          const isCorrect =
            selected !== null &&
            selected.toUpperCase() === ex.correctOption.toUpperCase();

          return (
            <article
              key={ex.id}
              className="rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/35 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                    {ex.code}
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-medium text-[#3D5A80]">
                    {ex.indicatorCode}
                  </span>
                </div>
                <span className="text-xs font-medium text-[#4B6B7C] tabular-nums">
                  Latihan {idx + 1} / {exercises.length}
                </span>
              </div>

              <div className="mt-3">
                <MarkdownMath content={ex.questionText} />
              </div>

              <div className="mt-4 space-y-2">
                {OPTION_KEYS.map((key) => {
                  const text = ex.options[key];
                  if (!text) return null;
                  const isSelected = selected === key;
                  const isCorrectKey =
                    ex.correctOption.toUpperCase() === key;

                  let cardClass =
                    "border-[#D8E6F2] bg-white text-[#1B263B] hover:border-[#3D5A80] hover:bg-[#EAF2F8]/50";
                  if (isChecked) {
                    if (isCorrectKey) {
                      cardClass =
                        "border-[#B8DACB] bg-[#E8F3EE] text-[#1F5E46]";
                    } else if (isSelected && !isCorrectKey) {
                      cardClass =
                        "border-[#E8BBB5] bg-[#FBEAE8] text-[#8E2E26]";
                    } else {
                      cardClass = "border-[#D8E6F2] bg-white/70 text-[#4B6B7C]";
                    }
                  } else if (isSelected) {
                    cardClass =
                      "border-[#3D5A80] bg-[#EAF2F8] text-[#0D1B2A] ring-1 ring-[#3D5A80]";
                  }

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={isChecked}
                      onClick={() =>
                        setSelectedMap((prev) => ({ ...prev, [ex.id]: key }))
                      }
                      className={`flex min-h-[44px] w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D5A80] disabled:cursor-default ${cardClass}`}
                    >
                      <span
                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${
                          isSelected
                            ? "bg-[#3D5A80] text-white"
                            : "border border-[#98B4C7] bg-white text-[#1B263B]"
                        }`}
                      >
                        {key}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MarkdownMath content={text} className="text-sm" />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {!isChecked ? (
                  <button
                    type="button"
                    disabled={!selected}
                    onClick={() =>
                      setCheckedMap((prev) => ({ ...prev, [ex.id]: true }))
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#0D1B2A] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cek Jawaban
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckedMap((prev) => ({ ...prev, [ex.id]: false }));
                      setSelectedMap((prev) => {
                        const copy = { ...prev };
                        delete copy[ex.id];
                        return copy;
                      });
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#98B4C7] bg-white px-4 text-xs font-medium text-[#1B263B] hover:bg-[#EAF2F8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Coba Lagi
                  </button>
                )}
              </div>

              {isChecked && (
                <div className="mt-4 space-y-2.5">
                  <div
                    className={`rounded-lg border p-4 text-sm ${
                      isCorrect
                        ? "border-[#B8DACB] bg-[#E8F3EE] text-[#1F5E46]"
                        : "border-[#E8BBB5] bg-[#FBEAE8] text-[#8E2E26]"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                      {isCorrect
                        ? `Benar! Kunci jawaban: ${ex.correctOption}`
                        : `Belum tepat. Kunci jawaban yang benar: ${ex.correctOption}`}
                    </div>
                    <div className="mt-2 border-t border-current/15 pt-2 text-[#1B263B]">
                      <span className="mb-1 block text-xs font-semibold text-[#0D1B2A] uppercase">
                        Pembahasan
                      </span>
                      <MarkdownMath content={ex.explanation} className="text-sm" />
                    </div>
                  </div>

                  {(ex.feedback || isRemedial) && ex.feedback && (
                    <div className="rounded-lg border border-[#4B6B7C]/25 border-l-[3px] border-l-[#4B6B7C] bg-[#F2EFE7] p-3.5 text-xs text-[#1B263B]">
                      <div className="flex items-center gap-1.5 font-semibold text-[#0D1B2A]">
                        <Info className="h-3.5 w-3.5 text-[#4B6B7C]" />
                        Umpan Balik Pendamping
                      </div>
                      <p className="mt-1 leading-relaxed text-[#4B6B7C]">
                        {ex.feedback}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
