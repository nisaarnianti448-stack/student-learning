"use client";

import { useState } from "react";
import { CheckCircle2, Code2, Edit3, Eye, Save } from "lucide-react";
import { MarkdownMath } from "@/components/material/MarkdownMath";
import {
  InteractivePractice,
  type PracticeExerciseItem,
} from "@/components/material/InteractivePractice";
import {
  PackageBadge,
  type PackageTypeBadgeValue,
} from "@/components/ui/StatusBadge";

interface SectionItem {
  indicatorCode: string;
  title: string;
  explanationMarkdown: string;
  pseudocode?: string;
  exampleCode: string;
  exampleMarkdown: string;
}

interface PackageContent {
  conceptSummary: string;
  sections: SectionItem[];
  keyTakeawayTitle: string;
  keyTakeawayMarkdown: string;
  referenceNote: string;
}

export interface AdminMaterialChapter {
  id: string;
  number: number;
  code: string;
  title: string;
  conceptSummary: string;
  indicators: Array<{
    id: string;
    code: string;
    orderIndex: number;
    subchapter: string;
    description: string;
    rpsMeeting: string;
  }>;
  supportPackages: Array<{
    id: string;
    code: string;
    packageType: PackageTypeBadgeValue;
    contentJson: PackageContent;
    practiceExercises: Array<{
      id: string;
      code: string;
      orderIndex: number;
      indicatorCode: string;
      questionText: string;
      optionsJson: Record<string, string>;
      correctOption: "A" | "B" | "C" | "D";
      explanation: string;
      feedback: string | null;
    }>;
  }>;
}

const PACKAGE_ORDER: PackageTypeBadgeValue[] = [
  "REMEDIAL",
  "REINFORCEMENT",
  "ADVANCE",
];

export function AdminMaterialsClient({
  initialChapters,
}: {
  initialChapters: AdminMaterialChapter[];
}) {
  const [chapters, setChapters] = useState<AdminMaterialChapter[]>(initialChapters);
  const [selectedChapterCode, setSelectedChapterCode] = useState(
    initialChapters[0]?.code ?? "B1"
  );
  const [selectedPkgType, setSelectedPkgType] =
    useState<PackageTypeBadgeValue>("REMEDIAL");
  const [mode, setMode] = useState<"EDIT" | "PREVIEW">("EDIT");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeChapter =
    chapters.find((c) => c.code === selectedChapterCode) ?? chapters[0];
  const activePkg =
    activeChapter?.supportPackages.find(
      (p) => p.packageType === selectedPkgType
    ) ?? activeChapter?.supportPackages[0];

  function updateLocalPackageContent(updater: (c: PackageContent) => PackageContent) {
    if (!activeChapter || !activePkg) return;
    setChapters((prev) =>
      prev.map((ch) =>
        ch.id !== activeChapter.id
          ? ch
          : {
              ...ch,
              supportPackages: ch.supportPackages.map((pkg) =>
                pkg.id !== activePkg.id
                  ? pkg
                  : { ...pkg, contentJson: updater(pkg.contentJson) }
              ),
            }
      )
    );
  }

  function updateLocalExercise(
    exId: string,
    updater: (
      ex: AdminMaterialChapter["supportPackages"][number]["practiceExercises"][number]
    ) => AdminMaterialChapter["supportPackages"][number]["practiceExercises"][number]
  ) {
    if (!activeChapter || !activePkg) return;
    setChapters((prev) =>
      prev.map((ch) =>
        ch.id !== activeChapter.id
          ? ch
          : {
              ...ch,
              supportPackages: ch.supportPackages.map((pkg) =>
                pkg.id !== activePkg.id
                  ? pkg
                  : {
                      ...pkg,
                      practiceExercises: pkg.practiceExercises.map((ex) =>
                        ex.id === exId ? updater(ex) : ex
                      ),
                    }
              ),
            }
      )
    );
  }

  async function handleSavePackage() {
    if (!activePkg) return;
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/materials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "PACKAGE",
          packageId: activePkg.id,
          contentJson: activePkg.contentJson,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? "Gagal menyimpan paket materi.");
        return;
      }
      setFeedback(`Paket ${activePkg.code} berhasil disimpan ke database.`);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveExercise(
    ex: AdminMaterialChapter["supportPackages"][number]["practiceExercises"][number]
  ) {
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/admin/materials", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "EXERCISE",
          exerciseId: ex.id,
          questionText: ex.questionText,
          optionsJson: ex.optionsJson,
          correctOption: ex.correctOption,
          explanation: ex.explanation,
          feedback: ex.feedback,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.error?.message ?? `Gagal menyimpan latihan ${ex.code}.`);
        return;
      }
      setFeedback(`Latihan mandiri ${ex.code} berhasil disimpan.`);
    } finally {
      setSaving(false);
    }
  }

  if (!activeChapter || !activePkg) {
    return (
      <div className="rounded-2xl border border-[#D8E6F2] bg-white p-8 text-center text-sm text-[#4B6B7C]">
        Data materi dan paket bantuan belum tersedia di database.
      </div>
    );
  }

  const content = activePkg.contentJson;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Kurikulum · 6 Bab · 18 Paket Bantuan · 54 Latihan Mandiri
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Manajemen Materi &amp; Paket Bantuan
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMode("EDIT")}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold ${
              mode === "EDIT"
                ? "bg-[#3D5A80] text-white"
                : "border border-[#98B4C7] bg-white text-[#1B263B]"
            }`}
          >
            <Edit3 className="h-3.5 w-3.5" />
            Mode Editor
          </button>
          <button
            type="button"
            onClick={() => setMode("PREVIEW")}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold ${
              mode === "PREVIEW"
                ? "bg-[#3D5A80] text-white"
                : "border border-[#98B4C7] bg-white text-[#1B263B]"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview Mahasiswa
          </button>
        </div>
      </div>

      {/* Chapter Tabs */}
      <div className="flex flex-wrap gap-2">
        {chapters.map((ch) => (
          <button
            key={ch.code}
            type="button"
            onClick={() => {
              setSelectedChapterCode(ch.code);
              setFeedback(null);
              setErrorMsg(null);
            }}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-colors ${
              ch.code === activeChapter.code
                ? "border-[#0D1B2A] bg-[#0D1B2A] text-white"
                : "border-[#D8E6F2] bg-white text-[#1B263B] hover:bg-[#EAF2F8]"
            }`}
          >
            <span className="font-mono">{ch.code}</span>
            <span className="hidden sm:inline">{ch.title}</span>
          </button>
        ))}
      </div>

      {/* Package Selector Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D8E6F2] bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {PACKAGE_ORDER.map((type) => {
            const pkg = activeChapter.supportPackages.find(
              (p) => p.packageType === type
            );
            if (!pkg) return null;
            const active = pkg.packageType === activePkg.packageType;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => {
                  setSelectedPkgType(type);
                  setFeedback(null);
                  setErrorMsg(null);
                }}
                className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#EAF2F8] ring-2 ring-[#3D5A80]"
                    : "border border-[#D8E6F2] bg-white hover:bg-[#EAF2F8]/50"
                }`}
              >
                <span className="font-mono text-[#4B6B7C]">{pkg.code}</span>
                <PackageBadge packageType={pkg.packageType} />
              </button>
            );
          })}
        </div>

        {mode === "EDIT" && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSavePackage()}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "Menyimpan..." : `Simpan Paket ${activePkg.code}`}
          </button>
        )}
      </div>

      {feedback && (
        <div className="flex items-center gap-2 rounded-xl border border-[#B8DACB] bg-[#E8F3EE] px-4 py-3 text-xs font-medium text-[#1F5E46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {feedback}
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-3 text-xs font-medium text-[#8E2E26]">
          {errorMsg}
        </div>
      )}

      {mode === "PREVIEW" ? (
        /* PREVIEW TAMPILAN MAHASISWA */
        <div className="space-y-6 rounded-2xl border border-[#D8E6F2] bg-[#EAF2F8]/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E6F2] pb-4">
            <div>
              <span className="font-mono text-xs font-semibold text-[#3D5A80]">
                Preview Mahasiswa · {activeChapter.code} · {activePkg.code}
              </span>
              <h2 className="mt-1 text-xl font-bold text-[#0D1B2A]">
                Bab {activeChapter.number}: {activeChapter.title}
              </h2>
            </div>
            <PackageBadge packageType={activePkg.packageType} showSubtitle />
          </div>

          <div className="rounded-xl border border-[#D8E6F2] border-l-[3px] border-l-[#3D5A80] bg-[#EAF2F8] p-5">
            <h3 className="text-xs font-bold text-[#0D1B2A] uppercase">
              Dasar Konsep
            </h3>
            <div className="mt-2">
              <MarkdownMath content={content.conceptSummary} />
            </div>
          </div>

          {content.sections.map((sec) => (
            <div
              key={sec.indicatorCode}
              className="rounded-2xl border border-[#D8E6F2] bg-white p-6"
            >
              <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                {sec.indicatorCode}
              </span>
              <h3 className="mt-2 text-lg font-bold text-[#0D1B2A]">
                {sec.title}
              </h3>
              {sec.explanationMarkdown && (
                <div className="mt-2.5">
                  <MarkdownMath content={sec.explanationMarkdown} />
                </div>
              )}
              {sec.pseudocode && (
                <div className="mt-4 overflow-hidden rounded-xl bg-[#1B263B]">
                  <div className="flex items-center gap-2 bg-[#0D1B2A] px-4 py-2 text-xs text-[#C8D9E6]">
                    <Code2 className="h-3.5 w-3.5" /> Pseudocode
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs text-[#EAF2F8]">
                    <code>{sec.pseudocode}</code>
                  </pre>
                </div>
              )}
              <div className="mt-4 rounded-xl border border-[#4B6B7C]/20 border-l-[3px] border-l-[#4B6B7C] bg-[#F2EFE7] p-5">
                <span className="font-mono text-xs font-bold text-[#0D1B2A]">
                  Contoh {sec.exampleCode}
                </span>
                <div className="mt-2">
                  <MarkdownMath content={sec.exampleMarkdown} />
                </div>
              </div>
            </div>
          ))}

          <InteractivePractice
            exercises={activePkg.practiceExercises.map(
              (ex): PracticeExerciseItem => ({
                id: ex.id,
                code: ex.code,
                orderIndex: ex.orderIndex,
                indicatorCode: ex.indicatorCode,
                questionText: ex.questionText,
                options: ex.optionsJson,
                correctOption: ex.correctOption,
                explanation: ex.explanation,
                feedback: ex.feedback,
              })
            )}
            isRemedial={activePkg.packageType === "REMEDIAL"}
          />
        </div>
      ) : (
        /* MODE EDITOR TERSTRUKTUR */
        <div className="space-y-6">
          {/* Dasar Konsep */}
          <section className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-sm font-bold text-[#0D1B2A]">
              Dasar Konsep Paket ({activePkg.code})
            </h2>
            <textarea
              rows={3}
              value={content.conceptSummary}
              onChange={(e) =>
                updateLocalPackageContent((c) => ({
                  ...c,
                  conceptSummary: e.target.value,
                }))
              }
              className="mt-2 w-full rounded-xl border border-[#98B4C7] p-3 text-sm focus:border-[#3D5A80] focus:outline-none"
            />
          </section>

          {/* 3 Seksi Indikator */}
          {content.sections.map((sec, idx) => (
            <section
              key={sec.indicatorCode}
              className="space-y-4 rounded-2xl border border-[#D8E6F2] bg-white p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E6F2] pb-3">
                <span className="rounded bg-[#0D1B2A] px-2.5 py-1 font-mono text-xs font-semibold text-white">
                  {sec.indicatorCode}
                </span>
                <span className="font-mono text-xs text-[#4B6B7C]">
                  Contoh: {sec.exampleCode}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Judul Subbagian
                </label>
                <input
                  type="text"
                  value={sec.title}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      sections: c.sections.map((s, i) =>
                        i === idx ? { ...s, title: e.target.value } : s
                      ),
                    }))
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#98B4C7] px-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Penjelasan Materi (Markdown + KaTeX)
                </label>
                <textarea
                  rows={3}
                  value={sec.explanationMarkdown}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      sections: c.sections.map((s, i) =>
                        i === idx
                          ? { ...s, explanationMarkdown: e.target.value }
                          : s
                      ),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#98B4C7] p-3 font-mono text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Pseudocode (Opsional)
                </label>
                <textarea
                  rows={4}
                  value={sec.pseudocode ?? ""}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      sections: c.sections.map((s, i) =>
                        i === idx
                          ? {
                              ...s,
                              pseudocode: e.target.value || undefined,
                            }
                          : s
                      ),
                    }))
                  }
                  placeholder="Biarkan kosong jika bagian ini tidak memakai blok pseudocode"
                  className="mt-1 w-full rounded-xl border border-[#98B4C7] bg-[#1B263B] p-3 font-mono text-xs text-[#EAF2F8] placeholder:text-[#98B4C7]/60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Contoh Bertahap {sec.exampleCode} (Markdown + KaTeX + Tabel)
                </label>
                <textarea
                  rows={4}
                  value={sec.exampleMarkdown}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      sections: c.sections.map((s, i) =>
                        i === idx
                          ? { ...s, exampleMarkdown: e.target.value }
                          : s
                      ),
                    }))
                  }
                  className="mt-1 w-full rounded-xl border border-[#98B4C7] bg-[#F2EFE7]/50 p-3 font-mono text-xs"
                />
              </div>
            </section>
          ))}

          {/* Catatan Penekanan */}
          <section className="space-y-3 rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-sm font-bold text-[#0D1B2A]">
              Catatan Penekanan &amp; Rujukan
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Judul Kotak Penekanan
                </label>
                <input
                  type="text"
                  value={content.keyTakeawayTitle}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      keyTakeawayTitle: e.target.value,
                    }))
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#98B4C7] px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Rujukan RPS / Slide
                </label>
                <input
                  type="text"
                  value={content.referenceNote}
                  onChange={(e) =>
                    updateLocalPackageContent((c) => ({
                      ...c,
                      referenceNote: e.target.value,
                    }))
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-[#98B4C7] px-3 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1B263B]">
                Isi Catatan Penekanan
              </label>
              <textarea
                rows={2}
                value={content.keyTakeawayMarkdown}
                onChange={(e) =>
                  updateLocalPackageContent((c) => ({
                    ...c,
                    keyTakeawayMarkdown: e.target.value,
                  }))
                }
                className="mt-1 w-full rounded-xl border border-[#98B4C7] p-3 font-mono text-xs"
              />
            </div>
          </section>

          {/* 3 Latihan Mandiri Paket Ini */}
          <section className="space-y-4 rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Latihan Mandiri Paket {activePkg.code} (
              {activePkg.practiceExercises.length} Soal)
            </h2>

            {activePkg.practiceExercises.map((ex) => (
              <div
                key={ex.id}
                className="space-y-3 rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/35 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-xs font-semibold text-white">
                      {ex.code}
                    </span>
                    <span className="font-mono text-xs text-[#3D5A80]">
                      {ex.indicatorCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveExercise(ex)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#3D5A80] px-4 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                  >
                    <Save className="h-3 w-3" />
                    Simpan {ex.code}
                  </button>
                </div>

                <textarea
                  rows={2}
                  value={ex.questionText}
                  onChange={(e) =>
                    updateLocalExercise(ex.id, (x) => ({
                      ...x,
                      questionText: e.target.value,
                    }))
                  }
                  className="w-full rounded-lg border border-[#98B4C7] bg-white p-2.5 text-xs"
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  {(["A", "B", "C", "D"] as const).map((k) => (
                    <div key={k} className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#0D1B2A]">
                        {k}.
                      </span>
                      <input
                        type="text"
                        value={ex.optionsJson[k] ?? ""}
                        onChange={(e) =>
                          updateLocalExercise(ex.id, (x) => ({
                            ...x,
                            optionsJson: {
                              ...x.optionsJson,
                              [k]: e.target.value,
                            },
                          }))
                        }
                        className="h-9 flex-1 rounded-lg border border-[#98B4C7] bg-white px-2.5 text-xs"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#4B6B7C]">
                      Kunci
                    </label>
                    <select
                      value={ex.correctOption}
                      onChange={(e) =>
                        updateLocalExercise(ex.id, (x) => ({
                          ...x,
                          correctOption: e.target.value as "A" | "B" | "C" | "D",
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 font-mono text-xs"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-[#4B6B7C]">
                      Pembahasan
                    </label>
                    <input
                      type="text"
                      value={ex.explanation}
                      onChange={(e) =>
                        updateLocalExercise(ex.id, (x) => ({
                          ...x,
                          explanation: e.target.value,
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#4B6B7C]">
                    Umpan Balik Pendamping (Opsional / Remedial)
                  </label>
                  <input
                    type="text"
                    value={ex.feedback ?? ""}
                    onChange={(e) =>
                      updateLocalExercise(ex.id, (x) => ({
                        ...x,
                        feedback: e.target.value || null,
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 text-xs"
                  />
                </div>
              </div>
            ))}
          </section>
        </div>
      )}
    </div>
  );
}
