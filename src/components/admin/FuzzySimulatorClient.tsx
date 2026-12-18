"use client";

import { useState } from "react";
import { Activity, CheckCircle2, FileSpreadsheet, Play, XCircle } from "lucide-react";
import {
  DEFAULT_FUZZY_CONFIG_V1,
  FUZZY_VERIFICATION_PRESETS,
  formatForDisplay,
  runFuzzyMamdani,
  type FuzzyMamdaniResult,
  type MembershipCurve,
} from "@/lib/engine";
import { FuzzyCurveSvg } from "@/components/admin/FuzzyCurveSvg";
import {
  PackageBadge,
  type PackageTypeBadgeValue,
} from "@/components/ui/StatusBadge";

interface ConfigOption {
  id: string;
  version: string;
  isActive: boolean;
}

interface BatchResultPayload {
  configVersion: string;
  totalRows: number;
  comparedCount: number;
  matchCount: number;
  agreementPct: number | null;
  results: Array<{
    index: number;
    label: string;
    inputs: {
      mastery: number;
      timeBurdenActual: number;
      timeBurdenClamped: number;
      errorAttemptBurden: number;
    };
    status: string;
    centroidRaw: number | null;
    centroidDisplay: number | null;
    recommendedPackage: PackageTypeBadgeValue | null;
    expertPackage: PackageTypeBadgeValue | null;
    isMatch: boolean | null;
    activeRuleCodes: string[];
  }>;
}

const DEFAULT_BATCH_CSV = FUZZY_VERIFICATION_PRESETS.map(
  (p) =>
    `${p.id},${p.inputs.mastery},${p.inputs.timeBurdenActual},${Number(p.inputs.errorAttemptBurden.toFixed(4))},${p.expectedPackage}`
).join("\n");

export function FuzzySimulatorClient({
  versions,
}: {
  versions: ConfigOption[];
}) {
  const defaultVersionId =
    versions.find((v) => v.isActive)?.id ?? versions[0]?.id ?? "";

  const [tab, setTab] = useState<"SINGLE" | "BATCH">("SINGLE");
  const [configVersionId, setConfigVersionId] = useState(defaultVersionId);

  // Single simulation state (default: S8 Contoh Bab 1)
  const [presetId, setPresetId] = useState("S8");
  const [mastery, setMastery] = useState(50);
  const [tbActual, setTbActual] = useState(1.5);
  const [eab, setEab] = useState(33.3333);
  const [runningSingle, setRunningSingle] = useState(false);

  const [singleResult, setSingleResult] = useState<FuzzyMamdaniResult>(() =>
    runFuzzyMamdani(
      { mastery: 50, timeBurdenActual: 1.5, errorAttemptBurden: 100 / 3 },
      DEFAULT_FUZZY_CONFIG_V1,
      { includeAggregatedCurve: true }
    )
  );
  const [outputParams, setOutputParams] = useState<{
    REMEDIAL: MembershipCurve;
    REINFORCEMENT: MembershipCurve;
    ADVANCE: MembershipCurve;
  }>(DEFAULT_FUZZY_CONFIG_V1.membershipParams.output);
  const [thresholds, setThresholds] = useState({
    remedialUpperBound: 35,
    reinforcementUpperBound: 65,
  });

  // Batch CSV state
  const [csvText, setCsvText] = useState(DEFAULT_BATCH_CSV);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchResult, setBatchResult] = useState<BatchResultPayload | null>(null);

  async function runSingleSimulation(
    mVal = mastery,
    tbVal = tbActual,
    eabVal = eab,
    cfgId = configVersionId
  ) {
    setRunningSingle(true);
    try {
      const res = await fetch("/api/admin/fuzzy-simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "SINGLE",
          ...(cfgId ? { configVersionId: cfgId } : {}),
          mastery: mVal,
          timeBurdenActual: tbVal,
          errorAttemptBurden: eabVal,
          includeAggregatedCurve: true,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        setSingleResult(json.data.result);
        if (json.data.outputMembershipParams) {
          setOutputParams(json.data.outputMembershipParams);
        }
        if (json.data.configThresholds) {
          setThresholds({
            remedialUpperBound: json.data.configThresholds.remedialUpperBound,
            reinforcementUpperBound:
              json.data.configThresholds.reinforcementUpperBound,
          });
        }
      }
    } finally {
      setRunningSingle(false);
    }
  }

  function applyPreset(id: string) {
    setPresetId(id);
    const preset = FUZZY_VERIFICATION_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setMastery(preset.inputs.mastery);
    setTbActual(preset.inputs.timeBurdenActual);
    setEab(Number(preset.inputs.errorAttemptBurden.toFixed(4)));
    void runSingleSimulation(
      preset.inputs.mastery,
      preset.inputs.timeBurdenActual,
      preset.inputs.errorAttemptBurden,
      configVersionId
    );
  }

  async function handleRunBatch() {
    setBatchError(null);
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.toLowerCase().startsWith("label,"));

    const rows: Array<{
      label: string;
      mastery: number;
      timeBurdenActual: number;
      errorAttemptBurden: number;
      expertPackage?: "REMEDIAL" | "REINFORCEMENT" | "ADVANCE";
    }> = [];

    for (let i = 0; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 4) {
        setBatchError(
          `Baris ${i + 1} tidak valid. Format wajib: label,mastery,timeBurden,eab[,expertPackage]`
        );
        return;
      }
      const m = Number(cols[1]);
      const tb = Number(cols[2]);
      const e = Number(cols[3]);
      if (!Number.isFinite(m) || !Number.isFinite(tb) || !Number.isFinite(e)) {
        setBatchError(`Baris ${i + 1} memuat nilai angka tidak valid.`);
        return;
      }
      const expRaw = cols[4]?.toUpperCase();
      const expertPackage =
        expRaw === "REMEDIAL" ||
        expRaw === "REINFORCEMENT" ||
        expRaw === "ADVANCE"
          ? expRaw
          : undefined;

      rows.push({
        label: cols[0] || `Row ${i + 1}`,
        mastery: m,
        timeBurdenActual: tb,
        errorAttemptBurden: e,
        ...(expertPackage ? { expertPackage } : {}),
      });
    }

    if (rows.length === 0) {
      setBatchError("Masukkan minimal 1 baris data CSV.");
      return;
    }

    setBatchLoading(true);
    try {
      const res = await fetch("/api/admin/fuzzy-simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "BATCH",
          ...(configVersionId ? { configVersionId } : {}),
          rows,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBatchError(json?.error?.message ?? "Gagal menjalankan uji batch.");
        return;
      }
      setBatchResult(json.data);
    } finally {
      setBatchLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Verifikasi Numerik &amp; Uji Ahli (Tabel 3.8)
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Simulator &amp; Verifikator Fuzzy Mamdani
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTab("SINGLE")}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
              tab === "SINGLE"
                ? "bg-[#3D5A80] text-white"
                : "border border-[#98B4C7] bg-white text-[#1B263B]"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Simulasi Tunggal &amp; 8 Preset
          </button>
          <button
            type="button"
            onClick={() => setTab("BATCH")}
            className={`inline-flex h-10 items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
              tab === "BATCH"
                ? "bg-[#3D5A80] text-white"
                : "border border-[#98B4C7] bg-white text-[#1B263B]"
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Uji Batch CSV vs Ahli
          </button>
        </div>
      </div>

      {tab === "SINGLE" ? (
        <div className="space-y-6">
          {/* Control Form */}
          <section className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Preset 8 Skenario Verifikasi (Tabel 3.8)
                </label>
                <select
                  value={presetId}
                  onChange={(e) => applyPreset(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] bg-white px-3 text-xs font-medium text-[#0D1B2A]"
                >
                  {FUZZY_VERIFICATION_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Versi Konfigurasi
                </label>
                <select
                  value={configVersionId}
                  onChange={(e) => setConfigVersionId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] bg-white px-3 font-mono text-xs text-[#0D1B2A]"
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.version} {v.isActive ? "(Aktif)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2 flex items-end">
                <button
                  type="button"
                  disabled={runningSingle}
                  onClick={() => void runSingleSimulation()}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                >
                  <Play className="h-3.5 w-3.5" />
                  {runningSingle ? "Menghitung..." : "Jalankan Inferensi Fuzzy"}
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Mastery (0 – 100)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={mastery}
                  onChange={(e) => setMastery(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#1B263B]">
                    Time Burden Aktual
                  </label>
                  {tbActual > 2 && (
                    <span className="rounded bg-[#FBF3E4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8A5A14]">
                      Clamp → 2.00
                    </span>
                  )}
                </div>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={10}
                  value={tbActual}
                  onChange={(e) => setTbActual(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1B263B]">
                  Error-Attempt Burden (0 – 100)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={100}
                  value={eab}
                  onChange={(e) => setEab(Number(e.target.value))}
                  className="mt-1.5 h-10 w-full rounded-lg border border-[#98B4C7] px-3 font-mono text-sm tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* Output Summary + SVG Curve */}
          <section className="grid gap-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between rounded-2xl bg-[#0D1B2A] p-6 text-white lg:col-span-4">
              <div>
                <span className="font-mono text-xs text-[#98B4C7]">
                  Versi {singleResult.trace.configVersion} ·{" "}
                  {singleResult.trace.defuzzification.pointsCount} titik (Δz=
                  {singleResult.trace.defuzzification.step})
                </span>
                <p className="mt-4 text-xs text-[#C8D9E6] uppercase">
                  Centroid Diskret z*
                </p>
                <p className="mt-1 font-mono text-4xl font-bold text-white tabular-nums">
                  {singleResult.centroidRaw !== null
                    ? formatForDisplay(singleResult.centroidRaw)
                    : "—"}
                </p>
                {singleResult.centroidRaw !== null && (
                  <p className="mt-1 font-mono text-xs text-[#98B4C7] tabular-nums">
                    Presisi penuh: {singleResult.centroidRaw.toFixed(6)}
                  </p>
                )}
              </div>

              <div className="mt-6 border-t border-[#1B263B] pt-4">
                <span className="mb-2 block text-xs text-[#98B4C7]">
                  Paket Rekomendasi (Dipetakan Sebelum Pembulatan)
                </span>
                {singleResult.recommendedPackage ? (
                  <PackageBadge
                    packageType={singleResult.recommendedPackage}
                    showSubtitle
                  />
                ) : (
                  <span className="font-mono text-xs text-[#E8BBB5]">
                    {singleResult.status}
                  </span>
                )}
              </div>
            </div>

            <div className="lg:col-span-8">
              <FuzzyCurveSvg
                outputParams={outputParams}
                aggregatedCurve={singleResult.trace.aggregatedCurve}
                centroidRaw={singleResult.centroidRaw}
                remedialUpperBound={thresholds.remedialUpperBound}
                reinforcementUpperBound={thresholds.reinforcementUpperBound}
              />
            </div>
          </section>

          {/* Audit Tables: Fuzzification + Active Rules */}
          <section className="grid gap-6 lg:grid-cols-12">
            {/* Fuzzifikasi */}
            <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5 lg:col-span-5">
              <h2 className="text-sm font-bold text-[#0D1B2A]">
                1. Derajat Keanggotaan (μ) Masukan
              </h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-[#4B6B7C]">
                    <tr>
                      <th className="px-3 py-2">Variabel</th>
                      <th className="px-3 py-2 text-right">Rendah</th>
                      <th className="px-3 py-2 text-right">Sedang</th>
                      <th className="px-3 py-2 text-right">Tinggi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8E6F2] font-mono tabular-nums">
                    <tr>
                      <td className="px-3 py-2.5 font-sans font-semibold text-[#0D1B2A]">
                        Mastery ({formatForDisplay(singleResult.trace.inputs.mastery)})
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.mastery.RENDAH.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.mastery.SEDANG.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.mastery.TINGGI.toFixed(4)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-sans font-semibold text-[#0D1B2A]">
                        TB ({formatForDisplay(singleResult.trace.inputs.timeBurdenClamped)}
                        {singleResult.trace.inputs.timeBurdenWasClamped
                          ? ` ← ${formatForDisplay(singleResult.trace.inputs.timeBurdenActual)}`
                          : ""}
                        )
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.timeBurden.RENDAH.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.timeBurden.SEDANG.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.timeBurden.TINGGI.toFixed(4)}
                      </td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-sans font-semibold text-[#0D1B2A]">
                        EAB ({formatForDisplay(singleResult.trace.inputs.errorAttemptBurden)})
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.errorAttemptBurden.RENDAH.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.errorAttemptBurden.SEDANG.toFixed(4)}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {singleResult.trace.fuzzification.errorAttemptBurden.TINGGI.toFixed(4)}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-xl bg-[#EAF2F8] p-3.5 text-xs">
                <p className="font-semibold text-[#0D1B2A]">
                  Ringkasan Agregasi MAX per Paket:
                </p>
                <div className="mt-2 grid grid-cols-3 gap-2 font-mono tabular-nums">
                  <div>
                    <span className="block text-[11px] text-[#4B6B7C]">Remedial</span>
                    <strong>
                      {singleResult.trace.outputMaxAlpha.REMEDIAL.toFixed(4)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#4B6B7C]">Reinforce</span>
                    <strong>
                      {singleResult.trace.outputMaxAlpha.REINFORCEMENT.toFixed(4)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[#4B6B7C]">Advance</span>
                    <strong>
                      {singleResult.trace.outputMaxAlpha.ADVANCE.toFixed(4)}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Aturan Aktif */}
            <div className="rounded-2xl border border-[#D8E6F2] bg-white p-5 lg:col-span-7">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#0D1B2A]">
                  2. Aturan Aktif (α &gt; 0) dari 27 Aturan R01–R27
                </h2>
                <span className="rounded-full bg-[#EAF2F8] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#3D5A80] tabular-nums">
                  {singleResult.trace.activeRules.length} aturan aktif
                </span>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] text-[#4B6B7C]">
                    <tr>
                      <th className="px-3 py-2">Kode</th>
                      <th className="px-3 py-2">Kondisi (M · TB · EAB)</th>
                      <th className="px-3 py-2 text-right">α = min(μ)</th>
                      <th className="px-3 py-2">Keluaran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8E6F2]">
                    {singleResult.trace.activeRules.map((r) => (
                      <tr key={r.code}>
                        <td className="px-3 py-2.5 font-mono font-bold text-[#0D1B2A]">
                          {r.code}
                        </td>
                        <td className="px-3 py-2.5 text-[#1B263B]">
                          {r.mastery} ({r.muMastery.toFixed(3)}) · {r.timeBurden}{" "}
                          ({r.muTimeBurden.toFixed(3)}) · {r.errorAttemptBurden}{" "}
                          ({r.muErrorAttemptBurden.toFixed(3)})
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[#3D5A80] tabular-nums">
                          {r.alpha.toFixed(4)}
                        </td>
                        <td className="px-3 py-2.5">
                          <PackageBadge packageType={r.output} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      ) : (
        /* TAB 2: UJI BATCH CSV */
        <div className="space-y-6">
          <section className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-[#0D1B2A]">
                  Uji Batch CSV — Kesesuaian Rekomendasi Sistem vs Dosen Ahli
                </h2>
                <p className="mt-1 text-xs text-[#4B6B7C]">
                  Format per baris:{" "}
                  <code className="rounded bg-[#EAF2F8] px-1.5 py-0.5 font-mono text-[#0D1B2A]">
                    label,mastery,timeBurden,eab,expertPackage
                  </code>{" "}
                  (kolom <code>expertPackage</code> opsional: REMEDIAL /
                  REINFORCEMENT / ADVANCE).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCsvText(DEFAULT_BATCH_CSV)}
                className="inline-flex h-9 items-center rounded-full border border-[#98B4C7] bg-white px-4 text-xs font-semibold text-[#1B263B] hover:bg-[#EAF2F8]"
              >
                Muat 8 Preset Skenario
              </button>
            </div>

            <textarea
              rows={8}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="mt-4 w-full rounded-xl border border-[#98B4C7] p-3.5 font-mono text-xs leading-relaxed text-[#0D1B2A] focus:border-[#3D5A80] focus:outline-none"
            />

            {batchError && (
              <p className="mt-2 text-xs font-medium text-[#8E2E26]">
                {batchError}
              </p>
            )}

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={batchLoading}
                onClick={() => void handleRunBatch()}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#3D5A80] px-6 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" />
                {batchLoading ? "Memproses Batch..." : "Jalankan Uji Batch"}
              </button>
            </div>
          </section>

          {batchResult && (
            <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D8E6F2] bg-[#EAF2F8] px-6 py-4">
                <div className="text-sm font-bold text-[#0D1B2A]">
                  Hasil Uji Batch ({batchResult.totalRows} skenario · Config{" "}
                  <span className="font-mono">{batchResult.configVersion}</span>)
                </div>
                {batchResult.agreementPct !== null && (
                  <span className="rounded-full bg-[#0D1B2A] px-3.5 py-1 font-mono text-xs font-bold text-white tabular-nums">
                    Kesesuaian Ahli: {batchResult.matchCount}/
                    {batchResult.comparedCount} (
                    {formatForDisplay(batchResult.agreementPct)}%)
                  </span>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-[#D8E6F2] bg-white font-semibold text-[#4B6B7C] uppercase">
                    <tr>
                      <th className="px-4 py-3">Label</th>
                      <th className="px-4 py-3 text-right">M</th>
                      <th className="px-4 py-3 text-right">TB (Clamp)</th>
                      <th className="px-4 py-3 text-right">EAB</th>
                      <th className="px-4 py-3 text-right">z*</th>
                      <th className="px-4 py-3">Sistem</th>
                      <th className="px-4 py-3">Ahli</th>
                      <th className="px-4 py-3 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8E6F2]">
                    {batchResult.results.map((r) => (
                      <tr key={r.index} className="hover:bg-[#EAF2F8]/35">
                        <td className="px-4 py-3 font-mono font-semibold text-[#0D1B2A]">
                          {r.label}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {formatForDisplay(r.inputs.mastery)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {formatForDisplay(r.inputs.timeBurdenActual)} (
                          {formatForDisplay(r.inputs.timeBurdenClamped)})
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums">
                          {formatForDisplay(r.inputs.errorAttemptBurden)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                          {r.centroidRaw !== null
                            ? formatForDisplay(r.centroidRaw)
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {r.recommendedPackage ? (
                            <PackageBadge packageType={r.recommendedPackage} />
                          ) : (
                            r.status
                          )}
                        </td>
                        <td className="px-4 py-3">
                          {r.expertPackage ? (
                            <PackageBadge packageType={r.expertPackage} />
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {r.isMatch === null ? (
                            "—"
                          ) : r.isMatch ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#1F5E46]">
                              <CheckCircle2 className="h-4 w-4" /> Cocok
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-semibold text-[#8E2E26]">
                              <XCircle className="h-4 w-4" /> Beda
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
