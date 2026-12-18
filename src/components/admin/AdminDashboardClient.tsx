"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  FileQuestion,
  Lock,
  Save,
  ShieldAlert,
  Unlock,
  Users,
} from "lucide-react";
import { formatForDisplay } from "@/lib/engine";

interface OverviewData {
  settings: {
    learningPhaseClosed: boolean;
    posttestGlobalOpen: boolean;
    pretestTimerSec: number;
    quizTimerSec: number;
    formativeTimerSec: number;
    posttestTimerSec: number;
  };
  activeFuzzyConfig: {
    id: string;
    version: string;
    createdAt: string;
  } | null;
  kpi: {
    totalStudents: number;
    pretestCompleted: number;
    pretestTimeoutLocked: number;
    posttestCompleted: number;
    questionCounts: {
      DRAF: number;
      LAYAK: number;
      REVISI: number;
      TOTAL: number;
    };
  };
  chapterStats: Array<{
    chapterId: string;
    number: number;
    code: string;
    title: string;
    totalTracked: number;
    tuntas: number;
    penguatan: number;
    aktif: number;
    belumSelesai: number;
    averageMastery: number | null;
  }>;
}

export function AdminDashboardClient({
  initialData,
}: {
  initialData: OverviewData;
}) {
  const [data, setData] = useState<OverviewData>(initialData);
  const [pretestMin, setPretestMin] = useState(
    Math.round(initialData.settings.pretestTimerSec / 60)
  );
  const [quizMin, setQuizMin] = useState(
    Math.round(initialData.settings.quizTimerSec / 60)
  );
  const [formativeMin, setFormativeMin] = useState(
    Math.round(initialData.settings.formativeTimerSec / 60)
  );
  const [posttestMin, setPosttestMin] = useState(
    Math.round(initialData.settings.posttestTimerSec / 60)
  );

  const [savingTimers, setSavingTimers] = useState(false);
  const [timerMsg, setTimerMsg] = useState<string | null>(null);

  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [confirmCheck, setConfirmCheck] = useState(false);
  const [confirmWord, setConfirmWord] = useState("");
  const [closingPhase, setClosingPhase] = useState(false);
  const [phaseMsg, setPhaseMsg] = useState<string | null>(null);
  const [phaseError, setPhaseError] = useState<string | null>(null);

  async function refreshOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const json = await res.json();
      setData(json.data);
    }
  }

  async function handleSaveTimers(e: React.FormEvent) {
    e.preventDefault();
    setSavingTimers(true);
    setTimerMsg(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pretestTimerSec: Math.max(1, pretestMin) * 60,
          quizTimerSec: Math.max(1, quizMin) * 60,
          formativeTimerSec: Math.max(1, formativeMin) * 60,
          posttestTimerSec: Math.max(1, posttestMin) * 60,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setTimerMsg(json?.error?.message ?? "Gagal menyimpan timer.");
        return;
      }
      setData((prev) => ({ ...prev, settings: json.data }));
      setTimerMsg("Pengaturan durasi timer berhasil disimpan.");
    } finally {
      setSavingTimers(false);
    }
  }

  async function handleCloseLearningPhase() {
    if (!confirmCheck || confirmWord.trim().toUpperCase() !== "TUTUP") return;
    setClosingPhase(true);
    setPhaseError(null);
    setPhaseMsg(null);
    try {
      const res = await fetch("/api/admin/phase/close-learning", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: true }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPhaseError(json?.error?.message ?? "Gagal menutup tahap pembelajaran.");
        return;
      }
      setCloseModalOpen(false);
      setConfirmCheck(false);
      setConfirmWord("");
      setPhaseMsg(
        `Tahap belajar ditutup & Posttest dibuka. ${json.data.autoSubmittedSessions} sesi aktif di-auto-submit, ${json.data.chaptersMarkedIncomplete} bab ditandai BELUM_SELESAI.`
      );
      await refreshOverview();
    } finally {
      setClosingPhase(false);
    }
  }

  async function handleReopenLearningPhase() {
    setPhaseError(null);
    setPhaseMsg(null);
    const res = await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        learningPhaseClosed: false,
        posttestGlobalOpen: false,
      }),
    });
    if (res.ok) {
      setPhaseMsg("Tahap pembelajaran dibuka kembali (mode normal).");
      await refreshOverview();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Dashboard Peneliti &amp; Dosen
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Ringkasan &amp; Kontrol Penelitian
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-[#D8E6F2] bg-white px-3 py-1 font-mono font-semibold text-[#0D1B2A]">
            Fuzzy Aktif: {data.activeFuzzyConfig?.version ?? "—"}
          </span>
          <span
            className={`rounded-full px-3 py-1 font-semibold ${
              data.settings.learningPhaseClosed
                ? "border border-[#EBD2A3] bg-[#FBF3E4] text-[#8A5A14]"
                : "border border-[#B8DACB] bg-[#E8F3EE] text-[#1F5E46]"
            }`}
          >
            {data.settings.learningPhaseClosed
              ? "Tahap Belajar Ditutup · Posttest Terbuka"
              : "Tahap Belajar Aktif"}
          </span>
        </div>
      </div>

      {/* KPI Grid */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4B6B7C] uppercase">
            <span>Mahasiswa Terdaftar</span>
            <Users className="h-4 w-4 text-[#3D5A80]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
            {data.kpi.totalStudents}
          </p>
          <Link
            href="/admin/students"
            className="mt-2 inline-block text-xs font-semibold text-[#3D5A80] hover:underline"
          >
            Lihat monitoring mahasiswa →
          </Link>
        </div>

        <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4B6B7C] uppercase">
            <span>Selesai Pretest</span>
            <CheckCircle2 className="h-4 w-4 text-[#1F5E46]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
            {data.kpi.pretestCompleted}
          </p>
          {data.kpi.pretestTimeoutLocked > 0 ? (
            <p className="mt-2 text-xs font-medium text-[#8E2E26]">
              {data.kpi.pretestTimeoutLocked} sesi terkunci waktu habis
            </p>
          ) : (
            <p className="mt-2 text-xs text-[#4B6B7C]">
              Tidak ada sesi terkunci timeout
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4B6B7C] uppercase">
            <span>Selesai Posttest</span>
            <Award className="h-4 w-4 text-[#3D5A80]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
            {data.kpi.posttestCompleted}
          </p>
          <Link
            href="/admin/exports"
            className="mt-2 inline-block text-xs font-semibold text-[#3D5A80] hover:underline"
          >
            Export data Bab IV →
          </Link>
        </div>

        <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4B6B7C] uppercase">
            <span>Status Bank Soal</span>
            <FileQuestion className="h-4 w-4 text-[#3D5A80]" />
          </div>
          <p className="mt-3 text-3xl font-bold text-[#0D1B2A] tabular-nums">
            {data.kpi.questionCounts.LAYAK}
            <span className="text-base font-medium text-[#4B6B7C]">
              /{data.kpi.questionCounts.TOTAL} LAYAK
            </span>
          </p>
          <p className="mt-2 font-mono text-xs text-[#4B6B7C] tabular-nums">
            DRAF: {data.kpi.questionCounts.DRAF} · REVISI:{" "}
            {data.kpi.questionCounts.REVISI}
          </p>
        </div>
      </section>

      {/* Alert bila seluruh soal masih DRAF */}
      {data.kpi.questionCounts.TOTAL > 0 && data.kpi.questionCounts.LAYAK === 0 && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#EBD2A3] bg-[#FBF3E4] px-5 py-4 text-sm text-[#8A5A14] sm:flex-row sm:items-center">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <strong>Perhatian Bank Soal:</strong> Saat ini belum ada soal
              berstatus <span className="font-mono font-bold">LAYAK</span>{" "}
              ({data.kpi.questionCounts.DRAF} soal masih berstatus{" "}
              <span className="font-mono">DRAF</span>). Mahasiswa baru bisa
              mengerjakan asesmen setelah soal ditetapkan{" "}
              <span className="font-mono font-bold">LAYAK</span>.
            </div>
          </div>
          <Link
            href="/admin/questions"
            className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0D1B2A] px-4 text-xs font-semibold text-white hover:bg-[#1B263B]"
          >
            Kelola Status Ahli
          </Link>
        </div>
      )}

      {/* Kontrol Global: Hard Timer + Sakelar Fase Belajar */}
      <section className="grid gap-6 lg:grid-cols-12">
        {/* Pengaturan Hard Timer */}
        <form
          onSubmit={handleSaveTimers}
          className="rounded-2xl border border-[#D8E6F2] bg-white p-6 lg:col-span-7"
        >
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#3D5A80]" />
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Konfigurasi Hard Timer Asesmen (Menit)
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#4B6B7C]">
            Berlaku untuk sesi baru yang dimulai setelah perubahan disimpan.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#1B263B]">
                Pretest (36 soal · acuan 31 mnt)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={pretestMin}
                onChange={(e) => setPretestMin(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1B263B]">
                Kuis Bab (6 soal · acuan 5 mnt 10 dtk)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={quizMin}
                onChange={(e) => setQuizMin(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1B263B]">
                Formatif Adaptif (5 soal)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={formativeMin}
                onChange={(e) => setFormativeMin(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1B263B]">
                Posttest (36 soal · acuan 31 mnt)
              </label>
              <input
                type="number"
                min={1}
                max={240}
                value={posttestMin}
                onChange={(e) => setPosttestMin(Number(e.target.value))}
                className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
              />
            </div>
          </div>

          {timerMsg && (
            <p className="mt-3 text-xs font-medium text-[#1F5E46]">{timerMsg}</p>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={savingTimers}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {savingTimers ? "Menyimpan..." : "Simpan Timer"}
            </button>
          </div>
        </form>

        {/* Sakelar Global Tahap Pembelajaran */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#D8E6F2] bg-white p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#8A5A14]" />
              <h2 className="text-base font-bold text-[#0D1B2A]">
                Kontrol Global Tahap Pembelajaran
              </h2>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#4B6B7C]">
              Gunakan sakelar ini saat jadwal pertemuan kelas memasuki sesi{" "}
              <strong>Posttest serentak</strong>. Semua sesi Kuis/Formatif aktif
              otomatis disubmit, bab belum berakhir ditandai{" "}
              <span className="font-mono text-[#0D1B2A]">BELUM_SELESAI</span>,
              dan akses Posttest terbuka untuk seluruh mahasiswa.
            </p>

            {phaseMsg && (
              <div className="mt-3 rounded-lg border border-[#B8DACB] bg-[#E8F3EE] p-3 text-xs text-[#1F5E46]">
                {phaseMsg}
              </div>
            )}
            {phaseError && (
              <div className="mt-3 rounded-lg border border-[#E8BBB5] bg-[#FBEAE8] p-3 text-xs text-[#8E2E26]">
                {phaseError}
              </div>
            )}
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[#D8E6F2] pt-4">
            {!data.settings.learningPhaseClosed ? (
              <button
                type="button"
                onClick={() => setCloseModalOpen(true)}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0D1B2A] px-5 text-xs font-semibold text-white hover:bg-[#1B263B]"
              >
                <Lock className="h-4 w-4" />
                Tutup Tahap Belajar &amp; Buka Posttest
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReopenLearningPhase}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#98B4C7] bg-white px-5 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
              >
                <Unlock className="h-4 w-4" />
                Buka Kembali Tahap Belajar (Mode Normal)
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Tabel Progres 6 Bab */}
      <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
        <div className="border-b border-[#D8E6F2] px-6 py-4">
          <h2 className="text-base font-bold text-[#0D1B2A]">
            Sebaran Progres &amp; Mastery per Bab (B1–B6)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-xs font-semibold text-[#4B6B7C] uppercase">
              <tr>
                <th className="px-5 py-3">Bab</th>
                <th className="px-5 py-3 text-right">Tercatat</th>
                <th className="px-5 py-3 text-right">Tuntas</th>
                <th className="px-5 py-3 text-right">Penguatan</th>
                <th className="px-5 py-3 text-right">Aktif</th>
                <th className="px-5 py-3 text-right">Belum Selesai</th>
                <th className="px-5 py-3 text-right">Rata-rata Mastery</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8E6F2]">
              {data.chapterStats.map((ch) => (
                <tr key={ch.chapterId} className="hover:bg-[#EAF2F8]/35">
                  <td className="px-5 py-3.5">
                    <span className="mr-2 rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                      {ch.code}
                    </span>
                    <span className="font-medium text-[#0D1B2A]">{ch.title}</span>
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                    {ch.totalTracked}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#1F5E46] tabular-nums">
                    {ch.tuntas}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#8A5A14] tabular-nums">
                    {ch.penguatan}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#3D5A80] tabular-nums">
                    {ch.aktif}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono text-[#4B6B7C] tabular-nums">
                    {ch.belumSelesai}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-bold text-[#0D1B2A] tabular-nums">
                    {ch.averageMastery !== null
                      ? formatForDisplay(ch.averageMastery)
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Dialog Konfirmasi Ganda Tutup Tahap Belajar */}
      {closeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 px-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-lg font-bold text-[#0D1B2A]">
              Konfirmasi Ganda: Tutup Tahap Belajar
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#4B6B7C]">
              Tindakan ini akan otomatis mensubmit seluruh sesi Kuis &amp;
              Formatif yang sedang berlangsung, menandai bab belum berakhir
              menjadi <strong className="font-mono">BELUM_SELESAI</strong>, dan
              membuka Posttest untuk seluruh mahasiswa.
            </p>

            <div className="mt-4 space-y-3">
              <label className="flex cursor-pointer items-start gap-2.5 rounded-lg bg-[#FBF3E4] p-3 text-xs font-medium text-[#8A5A14]">
                <input
                  type="checkbox"
                  checked={confirmCheck}
                  onChange={(e) => setConfirmCheck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0D1B2A]"
                />
                <span>
                  Saya memahami dampaknya dan siap mengalihkan seluruh mahasiswa
                  ke tahap Posttest.
                </span>
              </label>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Ketik <span className="font-mono text-[#8E2E26]">TUTUP</span>{" "}
                  untuk mengonfirmasi:
                </label>
                <input
                  type="text"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.target.value)}
                  placeholder="TUTUP"
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm uppercase"
                />
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCloseModalOpen(false);
                  setConfirmCheck(false);
                  setConfirmWord("");
                }}
                className="inline-flex h-10 items-center rounded-full border border-[#98B4C7] bg-white px-5 text-xs font-semibold text-[#1B263B]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  closingPhase ||
                  !confirmCheck ||
                  confirmWord.trim().toUpperCase() !== "TUTUP"
                }
                onClick={handleCloseLearningPhase}
                className="inline-flex h-10 items-center rounded-full bg-[#8E2E26] px-5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
              >
                {closingPhase ? "Memproses..." : "Ya, Tutup & Buka Posttest"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
