"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Edit3,
  History,
  Plus,
  Save,
  Search,
  X,
} from "lucide-react";
import { MarkdownMath } from "@/components/material/MarkdownMath";

export interface QuestionVersionDTO {
  id: string;
  version: string;
  questionText: string;
  optionsJson: Record<string, string>;
  correctOption: "A" | "B" | "C" | "D";
  explanation: string;
  changeNote: string | null;
  createdAt: string;
}

export interface AdminQuestionItem {
  id: string;
  code: string;
  assessmentType: "PRETEST" | "QUIZ" | "FORMATIVE" | "POSTTEST";
  chapterId: string;
  indicatorId: string;
  chapterCode: string;
  chapterNumber: number;
  indicatorCode: string;
  category: "KONSEP_INTERPRETASI" | "PROSEDUR_PERHITUNGAN";
  difficulty: "MUDAH" | "SEDANG" | "SULIT";
  referenceTimeSec: number;
  fixedPosition: number;
  formativePacket: number | null;
  expertStatus: "DRAF" | "LAYAK" | "REVISI";
  currentVersion: string;
  activeVersion: QuestionVersionDTO | null;
  versions: QuestionVersionDTO[];
}

export interface ChapterFilterOption {
  id: string;
  number: number;
  code: string;
  title: string;
  indicators: Array<{ id: string; code: string; subchapter: string }>;
}

function ExpertStatusBadge({ status }: { status: "DRAF" | "LAYAK" | "REVISI" }) {
  if (status === "LAYAK") {
    return (
      <span className="inline-flex rounded-full border border-[#B8DACB] bg-[#E8F3EE] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#1F5E46]">
        LAYAK
      </span>
    );
  }
  if (status === "REVISI") {
    return (
      <span className="inline-flex rounded-full border border-[#E8BBB5] bg-[#FBEAE8] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#8E2E26]">
        REVISI
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full border border-[#EBD2A3] bg-[#FBF3E4] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#8A5A14]">
      DRAF
    </span>
  );
}

export function AdminQuestionsClient({
  initialQuestions,
  chapters,
}: {
  initialQuestions: AdminQuestionItem[];
  chapters: ChapterFilterOption[];
}) {
  const [questions, setQuestions] = useState<AdminQuestionItem[]>(initialQuestions);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [chapterFilter, setChapterFilter] = useState("ALL");
  const [indicatorFilter, setIndicatorFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [packetFilter, setPacketFilter] = useState("ALL");

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [bannerErr, setBannerErr] = useState<string | null>(null);

  // Edit Modal State
  const [editing, setEditing] = useState<AdminQuestionItem | null>(null);
  const [editTab, setEditTab] = useState<"FORM" | "PREVIEW" | "HISTORY">("FORM");
  const [editForm, setEditForm] = useState({
    category: "KONSEP_INTERPRETASI" as AdminQuestionItem["category"],
    difficulty: "MUDAH" as AdminQuestionItem["difficulty"],
    referenceTimeSec: 35,
    fixedPosition: 1,
    formativePacket: null as number | null,
    expertStatus: "DRAF" as AdminQuestionItem["expertStatus"],
    questionText: "",
    optionsJson: { A: "", B: "", C: "", D: "" },
    correctOption: "A" as "A" | "B" | "C" | "D",
    explanation: "",
    changeNote: "",
  });
  const [savingEdit, setSavingEdit] = useState(false);

  // Create Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    code: "",
    assessmentType: "PRETEST" as AdminQuestionItem["assessmentType"],
    chapterId: chapters[0]?.id ?? "",
    indicatorId: chapters[0]?.indicators[0]?.id ?? "",
    category: "KONSEP_INTERPRETASI" as AdminQuestionItem["category"],
    difficulty: "MUDAH" as AdminQuestionItem["difficulty"],
    referenceTimeSec: 35,
    fixedPosition: 1,
    formativePacket: 1 as number | null,
    expertStatus: "DRAF" as AdminQuestionItem["expertStatus"],
    questionText: "",
    optionsJson: { A: "", B: "", C: "", D: "" },
    correctOption: "A" as "A" | "B" | "C" | "D",
    explanation: "",
  });
  const [savingCreate, setSavingCreate] = useState(false);

  const availableIndicators = useMemo(() => {
    if (chapterFilter === "ALL") {
      return chapters.flatMap((c) => c.indicators);
    }
    return chapters.find((c) => c.code === chapterFilter)?.indicators ?? [];
  }, [chapters, chapterFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (typeFilter !== "ALL" && item.assessmentType !== typeFilter) return false;
      if (chapterFilter !== "ALL" && item.chapterCode !== chapterFilter) return false;
      if (indicatorFilter !== "ALL" && item.indicatorCode !== indicatorFilter) return false;
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) return false;
      if (difficultyFilter !== "ALL" && item.difficulty !== difficultyFilter) return false;
      if (statusFilter !== "ALL" && item.expertStatus !== statusFilter) return false;
      if (packetFilter !== "ALL") {
        if (String(item.formativePacket ?? "") !== packetFilter) return false;
      }
      if (q) {
        const hitCode = item.code.toLowerCase().includes(q);
        const hitText = (item.activeVersion?.questionText ?? "")
          .toLowerCase()
          .includes(q);
        if (!hitCode && !hitText) return false;
      }
      return true;
    });
  }, [
    questions,
    search,
    typeFilter,
    chapterFilter,
    indicatorFilter,
    categoryFilter,
    difficultyFilter,
    statusFilter,
    packetFilter,
  ]);

  async function refreshQuestions() {
    const res = await fetch("/api/admin/questions");
    if (!res.ok) return;
    const json = await res.json();
    const mapped: AdminQuestionItem[] = json.data.questions.map(
      (q: {
        id: string;
        code: string;
        assessmentType: AdminQuestionItem["assessmentType"];
        chapterId: string;
        indicatorId: string;
        chapter: { code: string; number: number };
        indicator: { code: string };
        category: AdminQuestionItem["category"];
        difficulty: AdminQuestionItem["difficulty"];
        referenceTimeSec: number;
        fixedPosition: number;
        formativePacket: number | null;
        expertStatus: AdminQuestionItem["expertStatus"];
        currentVersion: string;
        activeVersion: QuestionVersionDTO | null;
        versions: QuestionVersionDTO[];
      }) => ({
        id: q.id,
        code: q.code,
        assessmentType: q.assessmentType,
        chapterId: q.chapterId,
        indicatorId: q.indicatorId,
        chapterCode: q.chapter.code,
        chapterNumber: q.chapter.number,
        indicatorCode: q.indicator.code,
        category: q.category,
        difficulty: q.difficulty,
        referenceTimeSec: q.referenceTimeSec,
        fixedPosition: q.fixedPosition,
        formativePacket: q.formativePacket,
        expertStatus: q.expertStatus,
        currentVersion: q.currentVersion,
        activeVersion: q.activeVersion,
        versions: q.versions,
      })
    );
    setQuestions(mapped);
  }

  function toggleSelectAllFiltered() {
    const allSelected =
      filtered.length > 0 && filtered.every((f) => selectedIds.has(f.id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((f) => f.id)));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleBulkStatus(targetStatus: "DRAF" | "LAYAK" | "REVISI") {
    if (selectedIds.size === 0) return;
    setBulkLoading(true);
    setBannerMsg(null);
    setBannerErr(null);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "BULK_STATUS",
          questionIds: Array.from(selectedIds),
          expertStatus: targetStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerErr(json?.error?.message ?? "Gagal mengubah status massal.");
        return;
      }
      setBannerMsg(
        `Berhasil memperbarui ${json.data.updatedCount} butir soal menjadi status ${targetStatus}.`
      );
      setSelectedIds(new Set());
      await refreshQuestions();
    } finally {
      setBulkLoading(false);
    }
  }

  function openEditModal(item: AdminQuestionItem) {
    const v = item.activeVersion;
    setEditing(item);
    setEditTab("FORM");
    setEditForm({
      category: item.category,
      difficulty: item.difficulty,
      referenceTimeSec: item.referenceTimeSec,
      fixedPosition: item.fixedPosition,
      formativePacket: item.formativePacket,
      expertStatus: item.expertStatus,
      questionText: v?.questionText ?? "",
      optionsJson: {
        A: v?.optionsJson?.A ?? "",
        B: v?.optionsJson?.B ?? "",
        C: v?.optionsJson?.C ?? "",
        D: v?.optionsJson?.D ?? "",
      },
      correctOption: v?.correctOption ?? "A",
      explanation: v?.explanation ?? "",
      changeNote: "",
    });
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingEdit(true);
    setBannerMsg(null);
    setBannerErr(null);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_QUESTION",
          questionId: editing.id,
          category: editForm.category,
          difficulty: editForm.difficulty,
          referenceTimeSec: editForm.referenceTimeSec,
          fixedPosition: editForm.fixedPosition,
          formativePacket:
            editing.assessmentType === "FORMATIVE"
              ? editForm.formativePacket
              : null,
          expertStatus: editForm.expertStatus,
          questionText: editForm.questionText,
          optionsJson: editForm.optionsJson,
          correctOption: editForm.correctOption,
          explanation: editForm.explanation,
          changeNote: editForm.changeNote.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerErr(json?.error?.message ?? "Gagal memperbarui butir soal.");
        return;
      }
      setEditing(null);
      setBannerMsg(
        json.data.versionCreated
          ? `Soal ${editing.code} diperbarui — snapshot baru v${json.data.currentVersion} otomatis dibuat.`
          : `Metadata soal ${editing.code} berhasil diperbarui.`
      );
      await refreshQuestions();
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleCreateQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSavingCreate(true);
    setBannerMsg(null);
    setBannerErr(null);
    try {
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...createForm,
          formativePacket:
            createForm.assessmentType === "FORMATIVE"
              ? createForm.formativePacket ?? 1
              : null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerErr(json?.error?.message ?? "Gagal menambahkan soal baru.");
        return;
      }
      setCreateOpen(false);
      setBannerMsg(`Soal baru ${json.data.code} (v1.0) berhasil ditambahkan.`);
      await refreshQuestions();
    } finally {
      setSavingCreate(false);
    }
  }

  const countByStatus = useMemo(() => {
    const c = { DRAF: 0, LAYAK: 0, REVISI: 0 };
    for (const q of questions) c[q.expertStatus]++;
    return c;
  }, [questions]);

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((f) => selectedIds.has(f.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Bank Soal &amp; Question Versioning
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Manajemen Bank Soal ({questions.length} Butir)
          </h1>
          <p className="mt-1 font-mono text-xs text-[#4B6B7C] tabular-nums">
            LAYAK: <strong className="text-[#1F5E46]">{countByStatus.LAYAK}</strong>{" "}
            · DRAF: <strong className="text-[#8A5A14]">{countByStatus.DRAF}</strong>{" "}
            · REVISI: <strong className="text-[#8E2E26]">{countByStatus.REVISI}</strong>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A]"
        >
          <Plus className="h-4 w-4" />
          Tambah Soal Baru
        </button>
      </div>

      {bannerMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#B8DACB] bg-[#E8F3EE] px-4 py-3 text-xs font-medium text-[#1F5E46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {bannerMsg}
        </div>
      )}
      {bannerErr && (
        <div className="rounded-xl border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-3 text-xs font-medium text-[#8E2E26]">
          {bannerErr}
        </div>
      )}

      {/* Filter Bar */}
      <section className="space-y-3 rounded-2xl border border-[#D8E6F2] bg-white p-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98B4C7]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari ID soal (mis. P-B1-01) atau isi teks soal..."
              className="h-10 w-full rounded-full border border-[#98B4C7] bg-white pr-4 pl-10 text-xs focus:border-[#3D5A80] focus:outline-none"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#98B4C7] bg-white px-3 text-xs"
          >
            <option value="ALL">Semua Asesmen</option>
            <option value="PRETEST">Pretest</option>
            <option value="QUIZ">Kuis Bab</option>
            <option value="FORMATIVE">Formatif Adaptif</option>
            <option value="POSTTEST">Posttest</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#98B4C7] bg-white px-3 text-xs"
          >
            <option value="ALL">Semua Status Ahli</option>
            <option value="DRAF">DRAF</option>
            <option value="LAYAK">LAYAK</option>
            <option value="REVISI">REVISI</option>
          </select>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-5">
          <select
            value={chapterFilter}
            onChange={(e) => {
              setChapterFilter(e.target.value);
              setIndicatorFilter("ALL");
            }}
            className="h-9 rounded-lg border border-[#D8E6F2] bg-[#EAF2F8]/50 px-2.5 text-xs"
          >
            <option value="ALL">Semua Bab</option>
            {chapters.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.title}
              </option>
            ))}
          </select>

          <select
            value={indicatorFilter}
            onChange={(e) => setIndicatorFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D8E6F2] bg-[#EAF2F8]/50 px-2.5 text-xs"
          >
            <option value="ALL">Semua Indikator</option>
            {availableIndicators.map((ind) => (
              <option key={ind.code} value={ind.code}>
                {ind.code}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D8E6F2] bg-[#EAF2F8]/50 px-2.5 text-xs"
          >
            <option value="ALL">Semua Kategori</option>
            <option value="KONSEP_INTERPRETASI">Konsep/Interpretasi</option>
            <option value="PROSEDUR_PERHITUNGAN">Prosedur/Perhitungan</option>
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D8E6F2] bg-[#EAF2F8]/50 px-2.5 text-xs"
          >
            <option value="ALL">Semua Kesulitan</option>
            <option value="MUDAH">Mudah (35 dtk)</option>
            <option value="SEDANG">Sedang (50 dtk)</option>
            <option value="SULIT">Sulit (70 dtk)</option>
          </select>

          <select
            value={packetFilter}
            onChange={(e) => setPacketFilter(e.target.value)}
            className="h-9 rounded-lg border border-[#D8E6F2] bg-[#EAF2F8]/50 px-2.5 text-xs"
          >
            <option value="ALL">Semua Paket Formatif</option>
            <option value="1">Paket 1</option>
            <option value="2">Paket 2</option>
          </select>
        </div>
      </section>

      {/* Bulk Status Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D8E6F2] bg-[#EAF2F8] px-4 py-3 text-xs">
        <div className="flex items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 font-semibold text-[#0D1B2A]">
            <input
              type="checkbox"
              checked={allFilteredSelected}
              onChange={toggleSelectAllFiltered}
              className="h-4 w-4 accent-[#3D5A80]"
            />
            Pilih semua yang tampil ({filtered.length})
          </label>
          {selectedIds.size > 0 && (
            <span className="rounded-full bg-[#0D1B2A] px-2.5 py-0.5 font-mono font-bold text-white tabular-nums">
              {selectedIds.size} dipilih
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#4B6B7C]">Ubah Status Ahli Massal:</span>
          <button
            type="button"
            disabled={selectedIds.size === 0 || bulkLoading}
            onClick={() => void handleBulkStatus("LAYAK")}
            className="h-8 rounded-full bg-[#1F5E46] px-3.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Set LAYAK
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0 || bulkLoading}
            onClick={() => void handleBulkStatus("REVISI")}
            className="h-8 rounded-full bg-[#8E2E26] px-3.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
          >
            Set REVISI
          </button>
          <button
            type="button"
            disabled={selectedIds.size === 0 || bulkLoading}
            onClick={() => void handleBulkStatus("DRAF")}
            className="h-8 rounded-full border border-[#8A5A14] bg-[#FBF3E4] px-3.5 text-xs font-semibold text-[#8A5A14] disabled:opacity-40"
          >
            Set DRAF
          </button>
        </div>
      </div>

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] font-semibold text-[#4B6B7C] uppercase">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAllFiltered}
                    aria-label="Pilih semua baris"
                    className="h-4 w-4 accent-[#3D5A80]"
                  />
                </th>
                <th className="px-3 py-3">ID &amp; Asesmen</th>
                <th className="px-3 py-3">Indikator</th>
                <th className="px-3 py-3">Cuplikan Teks Soal</th>
                <th className="px-3 py-3">Metadata</th>
                <th className="px-3 py-3">Versi</th>
                <th className="px-3 py-3">Status Ahli</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8E6F2]">
              {filtered.map((q) => (
                <tr key={q.id} className="hover:bg-[#EAF2F8]/35">
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(q.id)}
                      onChange={() => toggleOne(q.id)}
                      className="h-4 w-4 accent-[#3D5A80]"
                    />
                  </td>
                  <td className="px-3 py-3">
                    <span className="block font-mono font-bold text-[#0D1B2A]">
                      {q.code}
                    </span>
                    <span className="text-[11px] text-[#4B6B7C]">
                      {q.assessmentType}
                      {q.formativePacket ? ` · P${q.formativePacket}` : ""} · Pos{" "}
                      {q.fixedPosition}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono font-semibold text-[#3D5A80]">
                    {q.indicatorCode}
                  </td>
                  <td className="max-w-md px-3 py-3 text-[#1B263B]">
                    <p className="line-clamp-2">
                      {q.activeVersion?.questionText ?? "—"}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-[11px] text-[#4B6B7C]">
                    <span className="block">
                      {q.category === "KONSEP_INTERPRETASI" ? "Konsep" : "Prosedur"}
                    </span>
                    <span className="font-mono tabular-nums">
                      {q.difficulty} · {q.referenceTimeSec}s · Kunci:{" "}
                      <strong className="text-[#0D1B2A]">
                        {q.activeVersion?.correctOption ?? "—"}
                      </strong>
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono font-semibold text-[#0D1B2A]">
                    v{q.currentVersion}
                  </td>
                  <td className="px-3 py-3">
                    <ExpertStatusBadge status={q.expertStatus} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => openEditModal(q)}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#98B4C7] bg-white px-3 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Edit & Versioning Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 p-4"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#D8E6F2] bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#D8E6F2] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#0D1B2A] px-2.5 py-0.5 font-mono text-xs font-bold text-white">
                    {editing.code}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#3D5A80]">
                    v{editing.currentVersion} · {editing.indicatorCode}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#4B6B7C]">
                  Mengubah teks soal, opsi A–D, kunci, atau pembahasan otomatis
                  membuat snapshot <code>QuestionVersion</code> baru.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8E6F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 flex gap-2">
              {(
                [
                  ["FORM", "Editor Soal"],
                  ["PREVIEW", "Preview KaTeX"],
                  ["HISTORY", `Riwayat Versi (${editing.versions.length})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEditTab(k)}
                  className={`h-9 rounded-full px-4 text-xs font-semibold ${
                    editTab === k
                      ? "bg-[#3D5A80] text-white"
                      : "border border-[#D8E6F2] bg-white text-[#4B6B7C]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {editTab === "HISTORY" ? (
              <div className="mt-4 space-y-3">
                {editing.versions.map((v) => (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/40 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#0D1B2A]">
                        <History className="h-3.5 w-3.5 text-[#3D5A80]" />
                        v{v.version}
                        {v.version === editing.currentVersion && (
                          <span className="rounded bg-[#3D5A80] px-1.5 py-0.5 text-[10px] text-white">
                            AKTIF
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[#4B6B7C]">
                        Kunci: {v.correctOption}
                      </span>
                    </div>
                    <p className="mt-2 text-[#1B263B]">{v.questionText}</p>
                    {v.changeNote && (
                      <p className="mt-1.5 text-[11px] text-[#4B6B7C]">
                        Catatan: {v.changeNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : editTab === "PREVIEW" ? (
              <div className="mt-4 space-y-4 rounded-xl border border-[#D8E6F2] bg-[#EAF2F8]/35 p-5">
                <MarkdownMath content={editForm.questionText} />
                <div className="space-y-2">
                  {(["A", "B", "C", "D"] as const).map((k) => (
                    <div
                      key={k}
                      className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                        editForm.correctOption === k
                          ? "border-[#B8DACB] bg-[#E8F3EE]"
                          : "border-[#D8E6F2] bg-white"
                      }`}
                    >
                      <strong className="mr-2 font-mono">{k}.</strong>
                      <span className="inline-block align-top">
                        <MarkdownMath content={editForm.optionsJson[k]} className="text-sm" />
                      </span>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg bg-white p-3 text-xs">
                  <strong className="block text-[#0D1B2A]">Pembahasan:</strong>
                  <MarkdownMath content={editForm.explanation} className="mt-1 text-xs" />
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveEdit} className="mt-4 space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-semibold text-[#1B263B]">Status Ahli</label>
                    <select
                      value={editForm.expertStatus}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          expertStatus: e.target.value as AdminQuestionItem["expertStatus"],
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                    >
                      <option value="DRAF">DRAF</option>
                      <option value="LAYAK">LAYAK</option>
                      <option value="REVISI">REVISI</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#1B263B]">Kategori</label>
                    <select
                      value={editForm.category}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          category: e.target.value as AdminQuestionItem["category"],
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                    >
                      <option value="KONSEP_INTERPRETASI">Konsep/Interpretasi</option>
                      <option value="PROSEDUR_PERHITUNGAN">Prosedur/Perhitungan</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold text-[#1B263B]">Kesulitan</label>
                    <select
                      value={editForm.difficulty}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          difficulty: e.target.value as AdminQuestionItem["difficulty"],
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                    >
                      <option value="MUDAH">Mudah</option>
                      <option value="SEDANG">Sedang</option>
                      <option value="SULIT">Sulit</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="font-semibold text-[#1B263B]">
                      Waktu Acuan (dtk)
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={600}
                      value={editForm.referenceTimeSec}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          referenceTimeSec: Number(e.target.value),
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#1B263B]">Posisi Tetap</label>
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={editForm.fixedPosition}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          fixedPosition: Number(e.target.value),
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-[#1B263B]">Kunci Jawaban</label>
                    <select
                      value={editForm.correctOption}
                      onChange={(e) =>
                        setEditForm((f) => ({
                          ...f,
                          correctOption: e.target.value as "A" | "B" | "C" | "D",
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5 font-mono font-bold"
                    >
                      <option value="A">A</option>
                      <option value="B">B</option>
                      <option value="C">C</option>
                      <option value="D">D</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-[#1B263B]">Teks Soal</label>
                  <textarea
                    rows={3}
                    required
                    value={editForm.questionText}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, questionText: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#98B4C7] p-2.5"
                  />
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {(["A", "B", "C", "D"] as const).map((k) => (
                    <div key={k}>
                      <label className="font-mono font-semibold text-[#1B263B]">
                        Opsi {k}
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.optionsJson[k]}
                        onChange={(e) =>
                          setEditForm((f) => ({
                            ...f,
                            optionsJson: { ...f.optionsJson, [k]: e.target.value },
                          }))
                        }
                        className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="font-semibold text-[#1B263B]">Pembahasan</label>
                  <textarea
                    rows={2}
                    required
                    value={editForm.explanation}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, explanation: e.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-[#98B4C7] p-2.5"
                  />
                </div>

                <div>
                  <label className="font-semibold text-[#1B263B]">
                    Catatan Revisi (Opsional)
                  </label>
                  <input
                    type="text"
                    value={editForm.changeNote}
                    onChange={(e) =>
                      setEditForm((f) => ({ ...f, changeNote: e.target.value }))
                    }
                    placeholder="Contoh: Klarifikasi redaksi sesuai masukan validator ahli"
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                  />
                </div>

                <div className="flex justify-end gap-2 border-t border-[#D8E6F2] pt-4">
                  <button
                    type="button"
                    onClick={() => setEditing(null)}
                    className="h-10 rounded-full border border-[#98B4C7] px-5 font-semibold text-[#1B263B]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-5 font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingEdit ? "Menyimpan..." : "Simpan Perubahan"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Modal Tambah Soal Baru */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 p-4"
          onClick={() => setCreateOpen(false)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#D8E6F2] bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#D8E6F2] pb-3">
              <h2 className="text-base font-bold text-[#0D1B2A]">
                Tambah Butir Soal Baru (v1.0)
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D8E6F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateQuestion} className="mt-4 space-y-3 text-xs">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="font-semibold">ID Soal (Unik)</label>
                  <input
                    type="text"
                    required
                    value={createForm.code}
                    onChange={(e) =>
                      setCreateForm((f) => ({ ...f, code: e.target.value }))
                    }
                    placeholder="Contoh: F-B1-I1-11"
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold">Jenis Asesmen</label>
                  <select
                    value={createForm.assessmentType}
                    onChange={(e) =>
                      setCreateForm((f) => ({
                        ...f,
                        assessmentType: e.target
                          .value as AdminQuestionItem["assessmentType"],
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                  >
                    <option value="PRETEST">PRETEST</option>
                    <option value="QUIZ">QUIZ</option>
                    <option value="FORMATIVE">FORMATIVE</option>
                    <option value="POSTTEST">POSTTEST</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Status Ahli</label>
                  <select
                    value={createForm.expertStatus}
                    onChange={(e) =>
                      setCreateForm((f) => ({
                        ...f,
                        expertStatus: e.target
                          .value as AdminQuestionItem["expertStatus"],
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                  >
                    <option value="DRAF">DRAF</option>
                    <option value="LAYAK">LAYAK</option>
                    <option value="REVISI">REVISI</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold">Bab</label>
                  <select
                    value={createForm.chapterId}
                    onChange={(e) => {
                      const nextCh = chapters.find((c) => c.id === e.target.value);
                      setCreateForm((f) => ({
                        ...f,
                        chapterId: e.target.value,
                        indicatorId: nextCh?.indicators[0]?.id ?? "",
                      }));
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                  >
                    {chapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Indikator</label>
                  <select
                    value={createForm.indicatorId}
                    onChange={(e) =>
                      setCreateForm((f) => ({ ...f, indicatorId: e.target.value }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                  >
                    {(
                      chapters.find((c) => c.id === createForm.chapterId)
                        ?.indicators ?? []
                    ).map((ind) => (
                      <option key={ind.id} value={ind.id}>
                        {ind.code} — {ind.subchapter}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className="font-semibold">Kategori</label>
                  <select
                    value={createForm.category}
                    onChange={(e) =>
                      setCreateForm((f) => ({
                        ...f,
                        category: e.target.value as AdminQuestionItem["category"],
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2"
                  >
                    <option value="KONSEP_INTERPRETASI">Konsep</option>
                    <option value="PROSEDUR_PERHITUNGAN">Prosedur</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Kesulitan</label>
                  <select
                    value={createForm.difficulty}
                    onChange={(e) => {
                      const d = e.target.value as AdminQuestionItem["difficulty"];
                      const t = d === "SULIT" ? 70 : d === "SEDANG" ? 50 : 35;
                      setCreateForm((f) => ({
                        ...f,
                        difficulty: d,
                        referenceTimeSec: t,
                      }));
                    }}
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2"
                  >
                    <option value="MUDAH">Mudah</option>
                    <option value="SEDANG">Sedang</option>
                    <option value="SULIT">Sulit</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold">Posisi</label>
                  <input
                    type="number"
                    min={1}
                    max={36}
                    value={createForm.fixedPosition}
                    onChange={(e) =>
                      setCreateForm((f) => ({
                        ...f,
                        fixedPosition: Number(e.target.value),
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2 font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold">Kunci</label>
                  <select
                    value={createForm.correctOption}
                    onChange={(e) =>
                      setCreateForm((f) => ({
                        ...f,
                        correctOption: e.target.value as "A" | "B" | "C" | "D",
                      }))
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2 font-mono font-bold"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold">Teks Soal</label>
                <textarea
                  rows={3}
                  required
                  value={createForm.questionText}
                  onChange={(e) =>
                    setCreateForm((f) => ({ ...f, questionText: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#98B4C7] p-2.5"
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {(["A", "B", "C", "D"] as const).map((k) => (
                  <div key={k}>
                    <label className="font-mono font-semibold">Opsi {k}</label>
                    <input
                      type="text"
                      required
                      value={createForm.optionsJson[k]}
                      onChange={(e) =>
                        setCreateForm((f) => ({
                          ...f,
                          optionsJson: { ...f.optionsJson, [k]: e.target.value },
                        }))
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] px-2.5"
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="font-semibold">Pembahasan</label>
                <textarea
                  rows={2}
                  required
                  value={createForm.explanation}
                  onChange={(e) =>
                    setCreateForm((f) => ({ ...f, explanation: e.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-[#98B4C7] p-2.5"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-[#D8E6F2] pt-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-10 rounded-full border border-[#98B4C7] px-5 font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCreate}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3D5A80] px-5 font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {savingCreate ? "Menyimpan..." : "Buat Butir Soal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
