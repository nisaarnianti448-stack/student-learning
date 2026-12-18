"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  KeyRound,
  RotateCcw,
  Save,
  Search,
  X,
} from "lucide-react";
import { formatForDisplay } from "@/lib/engine";
import {
  ChapterStatusBadge,
  PackageBadge,
  type ChapterStatusBadgeValue,
  type PackageTypeBadgeValue,
} from "@/components/ui/StatusBadge";

export interface AdminStudentListItem {
  id: string;
  name: string;
  nim: string;
  email: string;
  consentAcceptedAt: string | null;
  fieldNotes: string | null;
  createdAt: string;
  pretest: {
    id: string;
    status: string;
    score: number | null;
    submittedAt: string | null;
  } | null;
  posttest: {
    id: string;
    status: string;
    score: number | null;
    submittedAt: string | null;
  } | null;
  scoreDiff: number | null;
  tuntasCount: number;
  finishedCount: number;
  totalChapters: number;
  averageMastery: number | null;
}

interface StudentDetailResponse {
  id: string;
  name: string;
  nim: string;
  email: string;
  fieldNotes: string | null;
  chapterProgresses: Array<{
    id: string;
    masteryValue: number;
    formativeRoundsCompleted: number;
    recommendedPackageType: PackageTypeBadgeValue | null;
    status: ChapterStatusBadgeValue;
    chapter: { number: number; code: string; title: string };
  }>;
  fuzzyRecommendationLogs: Array<{
    id: string;
    masteryInput: number;
    tbActual: number | null;
    tbClamped: number | null;
    eabInput: number | null;
    centroidOutput: number | null;
    recommendedPackage: PackageTypeBadgeValue | null;
    status: string;
    createdAt: string;
    chapter: { code: string; title: string };
    configVersion: { version: string };
  }>;
  assessmentSessions: Array<{
    id: string;
    assessmentType: string;
    status: string;
    score: number | null;
    correctCount: number | null;
    totalQuestions: number;
    formativeRound: number | null;
    startedAt: string;
    chapter: { code: string } | null;
    targetIndicator: { code: string } | null;
  }>;
}

export function AdminStudentsClient({
  initialStudents,
}: {
  initialStudents: AdminStudentListItem[];
}) {
  const [students, setStudents] = useState<AdminStudentListItem[]>(initialStudents);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"ALL" | "LOCKED" | "PRETEST_DONE" | "POSTTEST_DONE">("ALL");

  const [selectedDetail, setSelectedDetail] = useState<StudentDetailResponse | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [notesDraft, setNotesDraft] = useState("");
  const [savingNotes, setSavingNotes] = useState(false);

  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    name: string;
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [copiedPwd, setCopiedPwd] = useState(false);

  async function refreshList() {
    const res = await fetch("/api/admin/students");
    if (res.ok) {
      const json = await res.json();
      setStudents(json.data.students);
    }
  }

  async function openDetail(studentId: string) {
    setLoadingDetail(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/students/${studentId}`);
      if (res.ok) {
        const json = await res.json();
        setSelectedDetail(json.data);
        setNotesDraft(json.data.fieldNotes ?? "");
      }
    } finally {
      setLoadingDetail(false);
    }
  }

  async function handleSaveNotes() {
    if (!selectedDetail) return;
    setSavingNotes(true);
    setActionFeedback(null);
    try {
      const res = await fetch(`/api/admin/students/${selectedDetail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fieldNotes: notesDraft.trim() || null }),
      });
      if (res.ok) {
        setActionFeedback("Catatan lapangan berhasil disimpan.");
        await refreshList();
      }
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleReopenPretest(studentId: string) {
    setActionFeedback(null);
    const res = await fetch(`/api/admin/students/${studentId}/reopen-pretest`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ extraMinutes: 30 }),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionFeedback(json?.error?.message ?? "Gagal membuka kembali Pretest.");
      return;
    }
    setActionFeedback(
      "Sesi Pretest berhasil dibuka kembali selama 30 menit ke depan."
    );
    await refreshList();
    if (selectedDetail?.id === studentId) {
      await openDetail(studentId);
    }
  }

  async function handleResetPassword(studentId: string) {
    setActionFeedback(null);
    setCopiedPwd(false);
    const res = await fetch(`/api/admin/students/${studentId}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (!res.ok) {
      setActionFeedback(json?.error?.message ?? "Gagal mereset kata sandi.");
      return;
    }
    setResetResult({
      name: json.data.name,
      email: json.data.email,
      temporaryPassword: json.data.temporaryPassword,
    });
  }

  const filtered = students.filter((s) => {
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const hit =
        s.name.toLowerCase().includes(q) ||
        s.nim.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if (filter === "LOCKED") return s.pretest?.status === "TIMEOUT_INCOMPLETE";
    if (filter === "PRETEST_DONE") return s.pretest?.status === "SUBMITTED";
    if (filter === "POSTTEST_DONE") return s.posttest?.status === "SUBMITTED";
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
          Kontrol Peserta &amp; Sesi
        </p>
        <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
          Monitoring Mahasiswa
        </h1>
        <p className="mt-1 text-sm text-[#4B6B7C]">
          Pantau progres Pretest, jalur belajar 6 bab, log rekomendasi Fuzzy,
          buka kembali Pretest terkunci, dan reset kata sandi manual tanpa SMTP.
        </p>
      </div>

      {actionFeedback && (
        <div className="rounded-xl border border-[#B8DACB] bg-[#E8F3EE] px-4 py-3 text-sm text-[#1F5E46]">
          {actionFeedback}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#D8E6F2] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#98B4C7]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, NIM, atau email..."
            className="h-10 w-full rounded-full border border-[#98B4C7] bg-white pr-4 pl-10 text-sm focus:border-[#3D5A80] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["ALL", `Semua (${students.length})`],
              ["LOCKED", "Pretest Terkunci"],
              ["PRETEST_DONE", "Selesai Pretest"],
              ["POSTTEST_DONE", "Selesai Posttest"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`h-9 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                filter === val
                  ? "bg-[#3D5A80] text-white"
                  : "border border-[#D8E6F2] bg-white text-[#4B6B7C] hover:bg-[#EAF2F8]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Students Table */}
      <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-xs font-semibold text-[#4B6B7C] uppercase">
              <tr>
                <th className="px-5 py-3.5">NIM &amp; Mahasiswa</th>
                <th className="px-5 py-3.5">Pretest</th>
                <th className="px-5 py-3.5">Progres Bab</th>
                <th className="px-5 py-3.5">Posttest &amp; Selisih</th>
                <th className="px-5 py-3.5 text-right">Aksi Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8E6F2]">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-5 py-10 text-center text-sm text-[#4B6B7C]"
                  >
                    Belum ada data mahasiswa yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-[#EAF2F8]/35">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#0D1B2A]">{s.name}</p>
                      <p className="font-mono text-xs text-[#4B6B7C]">
                        {s.nim} · {s.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      {!s.pretest ? (
                        <span className="text-xs text-[#98B4C7]">Belum mulai</span>
                      ) : s.pretest.status === "TIMEOUT_INCOMPLETE" ? (
                        <span className="inline-flex rounded-full border border-[#E8BBB5] bg-[#FBEAE8] px-2.5 py-0.5 text-xs font-semibold text-[#8E2E26]">
                          Terkunci Timeout
                        </span>
                      ) : s.pretest.status === "SUBMITTED" ? (
                        <span className="font-mono font-bold text-[#0D1B2A] tabular-nums">
                          {s.pretest.score !== null
                            ? formatForDisplay(s.pretest.score)
                            : "—"}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#3D5A80]">
                          Sedang dikerjakan
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-[#1F5E46]">
                        {s.tuntasCount} tuntas
                      </span>{" "}
                      / {s.totalChapters || 6} bab
                      {s.averageMastery !== null && (
                        <span className="block text-[#4B6B7C]">
                          Avg: {formatForDisplay(s.averageMastery)}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs tabular-nums">
                      {s.posttest?.status === "SUBMITTED" &&
                      s.posttest.score !== null ? (
                        <div>
                          <span className="text-sm font-bold text-[#0D1B2A]">
                            {formatForDisplay(s.posttest.score)}
                          </span>
                          {s.scoreDiff !== null && (
                            <span className="ml-2 text-[#3D5A80]">
                              ({s.scoreDiff >= 0 ? "+" : ""}
                              {formatForDisplay(s.scoreDiff)})
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#98B4C7]">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openDetail(s.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#98B4C7] bg-white px-3 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Detail
                        </button>
                        {s.pretest?.status === "TIMEOUT_INCOMPLETE" && (
                          <button
                            type="button"
                            onClick={() => void handleReopenPretest(s.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#3D5A80] px-3 text-xs font-semibold text-white hover:bg-[#0D1B2A]"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Buka Pretest
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleResetPassword(s.id)}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#D8E6F2] bg-[#EAF2F8] px-3 text-xs font-semibold text-[#3D5A80] hover:bg-[#D8E6F2]"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          Reset PW
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Detail Perjalanan Mahasiswa */}
      {(selectedDetail || loadingDetail) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 p-4"
          onClick={() => setSelectedDetail(null)}
        >
          <div
            className="max-h-[88vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#D8E6F2] bg-white p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {loadingDetail || !selectedDetail ? (
              <p className="py-12 text-center text-sm text-[#4B6B7C]">
                Memuat detail perjalanan belajar...
              </p>
            ) : (
              <div className="space-y-6">
                <div className="flex items-start justify-between gap-4 border-b border-[#D8E6F2] pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-[#0D1B2A]">
                      {selectedDetail.name}
                    </h2>
                    <p className="font-mono text-xs text-[#4B6B7C]">
                      {selectedDetail.nim} · {selectedDetail.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedDetail(null)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D8E6F2] text-[#0D1B2A]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Progres 6 Bab */}
                <div>
                  <h3 className="text-sm font-bold text-[#0D1B2A]">
                    Progres 6 Bab
                  </h3>
                  <div className="mt-2 overflow-x-auto rounded-xl border border-[#D8E6F2]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#EAF2F8] font-semibold text-[#4B6B7C]">
                        <tr>
                          <th className="px-3 py-2.5">Bab</th>
                          <th className="px-3 py-2.5 text-right">Mastery</th>
                          <th className="px-3 py-2.5">Paket</th>
                          <th className="px-3 py-2.5 text-center">Formatif</th>
                          <th className="px-3 py-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D8E6F2]">
                        {selectedDetail.chapterProgresses.map((cp) => (
                          <tr key={cp.id}>
                            <td className="px-3 py-2.5 font-medium text-[#0D1B2A]">
                              <span className="mr-1.5 font-mono font-bold">
                                {cp.chapter.code}
                              </span>
                              {cp.chapter.title}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono font-bold tabular-nums">
                              {formatForDisplay(cp.masteryValue)}
                            </td>
                            <td className="px-3 py-2.5">
                              {cp.recommendedPackageType ? (
                                <PackageBadge
                                  packageType={cp.recommendedPackageType}
                                />
                              ) : (
                                "—"
                              )}
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono tabular-nums">
                              {cp.formativeRoundsCompleted}/2
                            </td>
                            <td className="px-3 py-2.5">
                              <ChapterStatusBadge status={cp.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Log Rekomendasi Fuzzy */}
                <div>
                  <h3 className="text-sm font-bold text-[#0D1B2A]">
                    Riwayat Rekomendasi Fuzzy Mamdani
                  </h3>
                  {selectedDetail.fuzzyRecommendationLogs.length === 0 ? (
                    <p className="mt-2 text-xs text-[#4B6B7C]">
                      Belum ada log inferensi Fuzzy.
                    </p>
                  ) : (
                    <div className="mt-2 overflow-x-auto rounded-xl border border-[#D8E6F2]">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#EAF2F8] font-semibold text-[#4B6B7C]">
                          <tr>
                            <th className="px-3 py-2">Bab</th>
                            <th className="px-3 py-2 text-right">Mastery</th>
                            <th className="px-3 py-2 text-right">TB (Akt/Clamp)</th>
                            <th className="px-3 py-2 text-right">EAB</th>
                            <th className="px-3 py-2 text-right">z*</th>
                            <th className="px-3 py-2">Paket</th>
                            <th className="px-3 py-2">Versi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D8E6F2] font-mono tabular-nums">
                          {selectedDetail.fuzzyRecommendationLogs.map((log) => (
                            <tr key={log.id}>
                              <td className="px-3 py-2 font-bold">
                                {log.chapter.code}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {formatForDisplay(log.masteryInput)}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {log.tbActual !== null
                                  ? `${formatForDisplay(log.tbActual)} / ${formatForDisplay(log.tbClamped ?? log.tbActual)}`
                                  : "—"}
                              </td>
                              <td className="px-3 py-2 text-right">
                                {log.eabInput !== null
                                  ? formatForDisplay(log.eabInput)
                                  : "—"}
                              </td>
                              <td className="px-3 py-2 text-right font-bold">
                                {log.centroidOutput !== null
                                  ? formatForDisplay(log.centroidOutput)
                                  : "—"}
                              </td>
                              <td className="px-3 py-2 font-sans">
                                {log.recommendedPackage ? (
                                  <PackageBadge
                                    packageType={log.recommendedPackage}
                                  />
                                ) : (
                                  log.status
                                )}
                              </td>
                              <td className="px-3 py-2">
                                {log.configVersion.version}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Catatan Lapangan */}
                <div>
                  <label className="block text-sm font-bold text-[#0D1B2A]">
                    Catatan Lapangan / Kendala Teknis
                  </label>
                  <textarea
                    rows={3}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Catat kendala koneksi, perpindahan perangkat, atau catatan uji coba..."
                    className="mt-2 w-full rounded-xl border border-[#98B4C7] p-3 text-sm focus:border-[#3D5A80] focus:outline-none"
                  />
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      disabled={savingNotes}
                      onClick={() => void handleSaveNotes()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3D5A80] px-4 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                    >
                      <Save className="h-3.5 w-3.5" />
                      {savingNotes ? "Menyimpan..." : "Simpan Catatan"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Password Sementara */}
      {resetResult && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 px-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-lg font-bold text-[#0D1B2A]">
              Kata Sandi Berhasil Direset
            </h2>
            <p className="mt-1 text-xs text-[#4B6B7C]">
              Berikan kata sandi sementara ini kepada{" "}
              <strong className="text-[#0D1B2A]">{resetResult.name}</strong> (
              {resetResult.email}):
            </p>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-[#D8E6F2] bg-[#EAF2F8] px-4 py-3">
              <code className="font-mono text-base font-bold text-[#0D1B2A]">
                {resetResult.temporaryPassword}
              </code>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText(
                    resetResult.temporaryPassword
                  );
                  setCopiedPwd(true);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#3D5A80]"
              >
                {copiedPwd ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Disalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Salin
                  </>
                )}
              </button>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setResetResult(null)}
                className="inline-flex h-10 items-center rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
