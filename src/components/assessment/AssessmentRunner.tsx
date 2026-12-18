"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  Loader2,
  Send,
} from "lucide-react";
import { MarkdownMath } from "@/components/material/MarkdownMath";
import { CountdownTimer } from "@/components/assessment/CountdownTimer";
import { QuestionNav } from "@/components/assessment/QuestionNav";
import { PostSubmitSummary } from "@/components/assessment/PostSubmitSummary";
import type {
  ActiveSessionPayload,
  SaveProgressItemInput,
  SubmitAssessmentResult,
} from "@/lib/services/assessment.service";

interface AssessmentRunnerProps {
  assessmentType: "PRETEST" | "QUIZ" | "FORMATIVE" | "POSTTEST";
  chapterCode?: string;
  title: string;
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

export function AssessmentRunner({
  assessmentType,
  chapterCode,
  title,
}: AssessmentRunnerProps) {
  const router = useRouter();

  const [session, setSession] = useState<ActiveSessionPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, "A" | "B" | "C" | "D">>({});
  const [currentIndex, setCurrentIndex] = useState(0);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<{ code?: string; message: string } | null>(null);

  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedLabel, setLastSavedLabel] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitAssessmentResult | null>(null);

  // Refs untuk pelacakan durasi akumulatif & smart auto-save tanpa polling 1-2 dtk
  const sessionIdRef = useRef<string | null>(null);
  const activeQuestionIdRef = useRef<string | null>(null);
  const activeStartMsRef = useRef<number | null>(null);
  const pendingDurationRef = useRef<Map<string, number>>(new Map());
  const pendingAnswersRef = useRef<Map<string, "A" | "B" | "C" | "D">>(new Map());
  const openedMarkedRef = useRef<Set<string>>(new Set());
  const submittingRef = useRef(false);

  const captureActiveElapsed = useCallback(() => {
    const qId = activeQuestionIdRef.current;
    const started = activeStartMsRef.current;
    if (!qId || started === null) return;

    const elapsedSec = Math.floor((Date.now() - started) / 1000);
    if (elapsedSec > 0) {
      const prev = pendingDurationRef.current.get(qId) ?? 0;
      pendingDurationRef.current.set(qId, prev + elapsedSec);
      activeStartMsRef.current = started + elapsedSec * 1000;
    }
  }, []);

  const drainPendingItems = useCallback(
    (extraOpenedQuestionId?: string): SaveProgressItemInput[] => {
      captureActiveElapsed();

      const itemMap = new Map<string, SaveProgressItemInput>();

      for (const [qId, opt] of pendingAnswersRef.current.entries()) {
        itemMap.set(qId, { questionId: qId, selectedOption: opt, opened: true });
      }
      pendingAnswersRef.current.clear();

      for (const [qId, delta] of pendingDurationRef.current.entries()) {
        if (delta <= 0) continue;
        const existing = itemMap.get(qId) ?? { questionId: qId };
        existing.durationDeltaSec = (existing.durationDeltaSec ?? 0) + delta;
        existing.opened = true;
        itemMap.set(qId, existing);
      }
      pendingDurationRef.current.clear();

      if (extraOpenedQuestionId && !openedMarkedRef.current.has(extraOpenedQuestionId)) {
        openedMarkedRef.current.add(extraOpenedQuestionId);
        const existing = itemMap.get(extraOpenedQuestionId) ?? {
          questionId: extraOpenedQuestionId,
        };
        existing.opened = true;
        itemMap.set(extraOpenedQuestionId, existing);
      }

      return Array.from(itemMap.values());
    },
    [captureActiveElapsed]
  );

  const flushSave = useCallback(
    async (extraOpenedQuestionId?: string) => {
      const sId = sessionIdRef.current;
      if (!sId || submittingRef.current) return;

      const items = drainPendingItems(extraOpenedQuestionId);
      if (items.length === 0) return;

      setSaveState("saving");
      try {
        const res = await fetch(`/api/assessments/${sId}/save`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items }),
        });

        if (res.ok) {
          const nowTime = new Date();
          setLastSavedLabel(
            nowTime.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })
          );
          setSaveState("saved");
        } else {
          setSaveState("error");
        }
      } catch {
        setSaveState("error");
      }
    },
    [drainPendingItems]
  );

  const flushWithBeacon = useCallback(() => {
    const sId = sessionIdRef.current;
    if (!sId || submittingRef.current) return;

    const items = drainPendingItems();
    if (items.length === 0) return;

    const payload = JSON.stringify({ items });
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon(`/api/assessments/${sId}/save`, blob);
    }
  }, [drainPendingItems]);

  // Mulai / lanjutkan sesi asesmen
  useEffect(() => {
    let cancelled = false;

    async function initSession() {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch("/api/assessments/start", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            assessmentType,
            ...(chapterCode ? { chapterCode } : {}),
          }),
        });

        const json = await res.json();
        if (cancelled) return;

        if (!res.ok) {
          setLoadError({
            code: json?.error?.code,
            message:
              json?.error?.message ?? "Sesi asesmen tidak dapat dimulai saat ini.",
          });
          return;
        }

        const data = json.data as ActiveSessionPayload;
        sessionIdRef.current = data.sessionId;

        const initialAnswers: Record<string, "A" | "B" | "C" | "D"> = {};
        for (const q of data.questions) {
          if (
            q.selectedOption === "A" ||
            q.selectedOption === "B" ||
            q.selectedOption === "C" ||
            q.selectedOption === "D"
          ) {
            initialAnswers[q.questionId] = q.selectedOption;
          }
          if (q.openedAt) {
            openedMarkedRef.current.add(q.questionId);
          }
        }

        setAnswers(initialAnswers);
        setSession(data);

        // Tandai soal pertama dibuka dan mulai stopwatch lokal
        if (data.questions.length > 0) {
          const firstQ = data.questions[0].questionId;
          activeQuestionIdRef.current = firstQ;
          activeStartMsRef.current = Date.now();
          if (!openedMarkedRef.current.has(firstQ)) {
            void flushSave(firstQ);
          }
        }
      } catch {
        if (!cancelled) {
          setLoadError({
            message: "Gagal terhubung ke server. Periksa koneksi internet Anda.",
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void initSession();
    return () => {
      cancelled = true;
    };
  }, [assessmentType, chapterCode, flushSave]);

  // Page Visibility API: jeda durasi saat tab hidden + kirim via sendBeacon; lanjutkan saat visible
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        flushWithBeacon();
        activeStartMsRef.current = null;
      } else if (activeQuestionIdRef.current && !submittingRef.current) {
        activeStartMsRef.current = Date.now();
      }
    };

    const onPageHide = () => {
      flushWithBeacon();
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [flushWithBeacon]);

  // Cadangan auto-save tiap 30 detik HANYA bila ada perubahan (AGENTS.md C.3)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!document.hidden && !submittingRef.current && sessionIdRef.current) {
        void flushSave();
      }
    }, 30_000);
    return () => window.clearInterval(interval);
  }, [flushSave]);

  const handleNavigate = useCallback(
    (nextIndex: number) => {
      if (!session) return;
      if (nextIndex < 0 || nextIndex >= session.questions.length) return;
      if (nextIndex === currentIndex) return;

      // Tangkap durasi soal sebelumnya sebelum pindah nomor
      captureActiveElapsed();
      const nextQId = session.questions[nextIndex].questionId;
      activeQuestionIdRef.current = nextQId;
      activeStartMsRef.current = document.hidden ? null : Date.now();
      setCurrentIndex(nextIndex);

      void flushSave(nextQId);
    },
    [session, currentIndex, captureActiveElapsed, flushSave]
  );

  const handleSelectOption = useCallback(
    (questionId: string, option: "A" | "B" | "C" | "D") => {
      setAnswers((prev) => ({ ...prev, [questionId]: option }));
      pendingAnswersRef.current.set(questionId, option);
      setSubmitError(null);
      void flushSave(questionId);
    },
    [flushSave]
  );

  const executeSubmit = useCallback(
    async (isTimeoutAutoSubmit: boolean) => {
      const sId = sessionIdRef.current;
      if (!sId || submittingRef.current) return;

      submittingRef.current = true;
      setSubmitting(true);
      setSubmitError(null);
      setConfirmOpen(false);

      const pendingItems = drainPendingItems();

      try {
        const res = await fetch(`/api/assessments/${sId}/submit`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            isTimeoutAutoSubmit,
            pendingItems,
          }),
        });

        const json = await res.json();
        if (!res.ok) {
          submittingRef.current = false;
          setSubmitError(
            json?.error?.message ?? "Gagal mengirim jawaban. Silakan coba lagi."
          );
          return;
        }

        const result = json.data as SubmitAssessmentResult;

        if (result.assessmentType === "PRETEST" && result.status === "SUBMITTED") {
          router.replace("/dashboard");
          router.refresh();
          return;
        }

        if (result.assessmentType === "POSTTEST" && result.status === "SUBMITTED") {
          router.replace("/results");
          router.refresh();
          return;
        }

        setSubmitResult(result);
        router.refresh();
      } catch {
        submittingRef.current = false;
        setSubmitError("Terjadi gangguan jaringan saat mengirim jawaban.");
      } finally {
        setSubmitting(false);
      }
    },
    [drainPendingItems, router]
  );

  const handleTimerExpire = useCallback(() => {
    void executeSubmit(true);
  }, [executeSubmit]);

  // =========================================================================
  // RENDER STATES
  // =========================================================================
  if (submitResult) {
    return <PostSubmitSummary result={submitResult} />;
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center px-4">
        <Loader2 className="h-8 w-8 animate-spin text-[#3D5A80]" />
        <p className="mt-3 text-sm font-medium text-[#4B6B7C]">
          Menyiapkan sesi {title}...
        </p>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="w-full max-w-lg rounded-2xl border border-[#D8E6F2] bg-white p-8 text-center">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#FBEAE8] text-[#8E2E26]">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h1 className="mt-4 text-xl font-bold text-[#0D1B2A]">
            {title} Tidak Dapat Dibuka
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
            {loadError?.message ?? "Sesi tidak ditemukan."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
            >
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Dashboard
            </Link>
            {loadError?.code === "ALREADY_SUBMITTED" &&
              assessmentType === "POSTTEST" && (
                <Link
                  href="/results"
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
                >
                  Lihat Hasil Belajar
                </Link>
              )}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = session.questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const allAnswered = answeredCount === session.totalQuestions;
  const currentSelected = answers[currentQuestion.questionId] ?? null;

  const navItems = session.questions.map((q) => ({
    questionId: q.questionId,
    displayOrder: q.displayOrder,
    answered: Boolean(answers[q.questionId]),
  }));

  return (
    <div className="space-y-6 pb-20 text-[#1B263B] lg:pb-6">
      {/* Assessment Session Header */}
      <header className="sticky top-14 z-20 rounded-2xl border border-[#D8E6F2] bg-white px-5 py-4 lg:top-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-[#0D1B2A] px-2 py-0.5 font-mono text-[11px] font-bold text-white">
                {assessmentType}
              </span>
              {session.chapterCode && (
                <span className="rounded bg-[#EAF2F8] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3D5A80]">
                  {session.chapterCode}
                </span>
              )}
              {session.targetIndicatorCode && (
                <span className="rounded bg-[#F2EFE7] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0D1B2A]">
                  Sasaran: {session.targetIndicatorCode}
                </span>
              )}
              {session.formativeRound && (
                <span className="font-mono text-xs font-semibold text-[#4B6B7C]">
                  Putaran {session.formativeRound}/2
                </span>
              )}
            </div>
            <h1 className="mt-1 truncate text-base font-bold text-[#0D1B2A] sm:text-lg">
              {title}
              {session.chapterTitle ? ` — ${session.chapterTitle}` : ""}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {/* Auto-Save Status */}
            <div className="hidden items-center gap-1.5 text-xs text-[#4B6B7C] sm:flex">
              {saveState === "saving" ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#3D5A80]" />
                  <span>Menyimpan...</span>
                </>
              ) : saveState === "error" ? (
                <span className="text-[#8E2E26]">Gagal sinkron</span>
              ) : lastSavedLabel ? (
                <>
                  <CloudCheck className="h-4 w-4 text-[#1F5E46]" />
                  <span className="tabular-nums">Tersimpan {lastSavedLabel}</span>
                </>
              ) : (
                <span>Auto-save aktif</span>
              )}
            </div>

            <CountdownTimer
              expiresAt={session.expiresAt}
              serverTime={session.serverTime}
              onExpire={handleTimerExpire}
              paused={submitting}
            />
          </div>
        </div>
      </header>

      {/* Main 2-Column Focus Layout */}
      <div>
        {submitError && (
          <div
            role="alert"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-3 text-sm text-[#8E2E26]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Question Card (1 soal per layar) */}
          <section className="lg:col-span-8">
            <div className="rounded-2xl border border-[#D8E6F2] bg-white p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8E6F2] pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-[#0D1B2A] tabular-nums">
                    Soal {currentQuestion.displayOrder} / {session.totalQuestions}
                  </span>
                  <span className="rounded bg-[#EAF2F8] px-2 py-0.5 font-mono text-xs font-medium text-[#3D5A80]">
                    {currentQuestion.chapterCode} · {currentQuestion.indicatorCode}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#98B4C7]">
                  {currentQuestion.code}
                </span>
              </div>

              {/* Teks Soal */}
              <div className="mt-5">
                <MarkdownMath content={currentQuestion.questionText} />
              </div>

              {/* 4 Opsi A–D (Urutan Tetap, Tidak Diacak) */}
              <div className="mt-6 space-y-3" role="radiogroup" aria-label="Pilihan jawaban">
                {OPTION_KEYS.map((key) => {
                  const text = currentQuestion.options[key];
                  if (text === undefined) return null;
                  const isSelected = currentSelected === key;

                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() =>
                        handleSelectOption(currentQuestion.questionId, key)
                      }
                      className={`flex min-h-[52px] w-full items-start gap-3.5 rounded-xl border px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D5A80] ${
                        isSelected
                          ? "border-[#3D5A80] bg-[#EAF2F8] ring-1 ring-[#3D5A80]"
                          : "border-[#D8E6F2] bg-white hover:border-[#98B4C7] hover:bg-[#EAF2F8]/40"
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold transition-colors ${
                          isSelected
                            ? "bg-[#3D5A80] text-white"
                            : "border border-[#98B4C7] bg-white text-[#1B263B]"
                        }`}
                      >
                        {isSelected ? <Check className="h-3.5 w-3.5" /> : key}
                      </span>
                      <div className="min-w-0 flex-1">
                        <MarkdownMath content={text} className="text-[15px]" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Navigation Footer */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#D8E6F2] pt-5">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => handleNavigate(currentIndex - 1)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#EAF2F8] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Sebelumnya
                </button>

                <div className="flex items-center gap-2.5">
                  {currentIndex < session.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => handleNavigate(currentIndex + 1)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white hover:bg-[#0D1B2A]"
                    >
                      Selanjutnya
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmOpen(true)}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-[#0D1B2A] px-6 text-sm font-semibold text-white hover:bg-[#1B263B] disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      Kirim {title}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Right: Question Navigation Panel + Submit Shortcut */}
          <div className="space-y-4 lg:col-span-4">
            <QuestionNav
              items={navItems}
              currentIndex={currentIndex}
              onSelect={handleNavigate}
              answeredCount={answeredCount}
            />

            <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5">
              <div className="flex items-center justify-between text-xs text-[#4B6B7C]">
                <span>Kelengkapan Jawaban</span>
                <span className="font-mono font-semibold text-[#0D1B2A] tabular-nums">
                  {answeredCount} / {session.totalQuestions}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EAF2F8]">
                <div
                  className="h-full rounded-full bg-[#3D5A80] transition-all"
                  style={{
                    width: `${
                      session.totalQuestions > 0
                        ? (answeredCount / session.totalQuestions) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(true)}
                className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#3D5A80] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A] disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Mengirim..." : `Kirim ${title}`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1B2A]/50 px-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <h2 className="text-lg font-bold text-[#0D1B2A]">
              Konfirmasi Pengiriman {title}
            </h2>
            {allAnswered ? (
              <p className="mt-2 text-sm leading-relaxed text-[#4B6B7C]">
                Seluruh{" "}
                <strong className="font-mono text-[#0D1B2A] tabular-nums">
                  {session.totalQuestions}
                </strong>{" "}
                soal telah terjawab. Setelah dikirim, jawaban tidak dapat diubah
                lagi. Lanjutkan mengirim?
              </p>
            ) : (
              <div className="mt-3 rounded-xl border border-[#EBD2A3] bg-[#FBF3E4] p-4 text-sm text-[#8A5A14]">
                Masih terdapat{" "}
                <strong className="font-mono tabular-nums">
                  {session.totalQuestions - answeredCount}
                </strong>{" "}
                soal yang belum dijawab. Anda wajib melengkapi seluruh{" "}
                <span className="font-mono tabular-nums">
                  {session.totalQuestions}
                </span>{" "}
                soal sebelum mengirim secara manual.
              </div>
            )}

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmOpen(false)}
                className="inline-flex h-10 items-center rounded-full border border-[#98B4C7] bg-white px-5 text-sm font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
              >
                Periksa Kembali
              </button>
              {allAnswered && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void executeSubmit(false)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#3D5A80] px-5 text-sm font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                >
                  {submitting ? "Mengirim..." : "Ya, Kirim Sekarang"}
                  {!submitting && <ArrowRight className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
