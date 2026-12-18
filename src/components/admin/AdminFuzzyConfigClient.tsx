"use client";

import { useState } from "react";
import { CheckCircle2, CopyPlus, Lock, Save, ShieldCheck } from "lucide-react";
import type {
  EmaWeights,
  FuzzyMembershipParams,
  FuzzyRule,
  FuzzyThresholds,
  MembershipCurve,
  PackageType,
} from "@/lib/engine";
import { PackageBadge } from "@/components/ui/StatusBadge";

export interface FuzzyConfigVersionDTO {
  id: string;
  version: string;
  isActive: boolean;
  membershipParamsJson: FuzzyMembershipParams;
  rulesJson: FuzzyRule[];
  thresholdsJson: FuzzyThresholds;
  emaWeightsJson: EmaWeights;
  description: string | null;
  createdAt: string;
  recommendationLogsCount: number;
}

function formatCurveParams(curve: MembershipCurve): string {
  return `(${curve.params.join(", ")})`;
}

export function AdminFuzzyConfigClient({
  initialVersions,
}: {
  initialVersions: FuzzyConfigVersionDTO[];
}) {
  const [versions, setVersions] = useState<FuzzyConfigVersionDTO[]>(initialVersions);
  const [selectedId, setSelectedId] = useState(
    initialVersions.find((v) => v.isActive)?.id ?? initialVersions[0]?.id ?? ""
  );

  const [creating, setCreating] = useState(false);
  const [draftVersionLabel, setDraftVersionLabel] = useState("");
  const [draftDesc, setDraftDesc] = useState("");
  const [draftMembership, setDraftMembership] = useState<FuzzyMembershipParams | null>(null);
  const [draftRules, setDraftRules] = useState<FuzzyRule[]>([]);
  const [draftThresholds, setDraftThresholds] = useState<FuzzyThresholds | null>(null);
  const [draftEma, setDraftEma] = useState<EmaWeights | null>(null);

  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const viewed = versions.find((v) => v.id === selectedId) ?? versions[0];

  async function refreshVersions(selectVersionId?: string) {
    const res = await fetch("/api/admin/fuzzy-config");
    if (!res.ok) return;
    const json = await res.json();
    const mapped: FuzzyConfigVersionDTO[] = json.data.versions.map(
      (v: {
        id: string;
        version: string;
        isActive: boolean;
        membershipParamsJson: FuzzyMembershipParams;
        rulesJson: FuzzyRule[];
        thresholdsJson: FuzzyThresholds;
        emaWeightsJson: EmaWeights;
        description: string | null;
        createdAt: string;
        _count?: { recommendationLogs: number };
      }) => ({
        id: v.id,
        version: v.version,
        isActive: v.isActive,
        membershipParamsJson: v.membershipParamsJson,
        rulesJson: v.rulesJson,
        thresholdsJson: v.thresholdsJson,
        emaWeightsJson: v.emaWeightsJson,
        description: v.description,
        createdAt: v.createdAt,
        recommendationLogsCount: v._count?.recommendationLogs ?? 0,
      })
    );
    setVersions(mapped);
    if (selectVersionId) setSelectedId(selectVersionId);
  }

  function startCloneNewVersion() {
    if (!viewed) return;
    setMsg(null);
    setErrMsg(null);
    setDraftVersionLabel(`v1.${versions.length}`);
    setDraftDesc(`Revisi parameter/aturan dari ${viewed.version}`);
    setDraftMembership(structuredClone(viewed.membershipParamsJson));
    setDraftRules(structuredClone(viewed.rulesJson));
    setDraftThresholds(structuredClone(viewed.thresholdsJson));
    setDraftEma(structuredClone(viewed.emaWeightsJson));
    setCreating(true);
  }

  async function handleActivate(versionId: string) {
    setSaving(true);
    setMsg(null);
    setErrMsg(null);
    try {
      const res = await fetch("/api/admin/fuzzy-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ACTIVATE_VERSION",
          configVersionId: versionId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrMsg(json?.error?.message ?? "Gagal mengaktifkan versi.");
        return;
      }
      setMsg(`Versi ${json.data.version} sekarang menjadi konfigurasi Fuzzy aktif.`);
      await refreshVersions(versionId);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNewVersion(e: React.FormEvent) {
    e.preventDefault();
    if (!draftMembership || !draftThresholds || !draftEma) return;
    setSaving(true);
    setMsg(null);
    setErrMsg(null);
    try {
      const res = await fetch("/api/admin/fuzzy-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_VERSION",
          version: draftVersionLabel.trim() || undefined,
          description: draftDesc.trim() || undefined,
          activateImmediately: true,
          membershipParamsJson: draftMembership,
          rulesJson: draftRules,
          thresholdsJson: {
            ...draftThresholds,
            defuzzificationPoints: 1001,
            defuzzificationStep: 0.1,
          },
          emaWeightsJson: draftEma,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrMsg(json?.error?.message ?? "Gagal membuat versi konfigurasi baru.");
        return;
      }
      setCreating(false);
      setMsg(
        `Versi baru ${json.data.version} berhasil dibuat secara immutable dan diaktifkan.`
      );
      await refreshVersions(json.data.id);
    } finally {
      setSaving(false);
    }
  }

  if (!viewed) {
    return (
      <div className="rounded-2xl border border-[#D8E6F2] bg-white p-8 text-center text-sm text-[#4B6B7C]">
        Belum ada versi konfigurasi Fuzzy di database.
      </div>
    );
  }

  const activeMem = creating && draftMembership ? draftMembership : viewed.membershipParamsJson;
  const activeRules = creating ? draftRules : viewed.rulesJson;
  const activeTh = creating && draftThresholds ? draftThresholds : viewed.thresholdsJson;
  const activeEma = creating && draftEma ? draftEma : viewed.emaWeightsJson;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold tracking-wider text-[#3D5A80] uppercase">
            Immutable Versioning · Audit Riset
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0D1B2A] sm:text-[28px]">
            Konfigurasi &amp; Versi Fuzzy Mamdani
          </h1>
          <p className="mt-1 text-sm text-[#4B6B7C]">
            Konfigurasi lama tidak pernah ditimpa agar seluruh{" "}
            <code>FuzzyRecommendationLog</code> tetap tertaut ke versi yang
            berlaku saat keputusan dibuat.
          </p>
        </div>

        {!creating && (
          <button
            type="button"
            onClick={startCloneNewVersion}
            className="inline-flex h-10 items-center gap-2 self-start rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A]"
          >
            <CopyPlus className="h-4 w-4" />
            Duplikasi &amp; Buat Versi Baru
          </button>
        )}
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#B8DACB] bg-[#E8F3EE] px-4 py-3 text-xs font-medium text-[#1F5E46]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {msg}
        </div>
      )}
      {errMsg && (
        <div className="rounded-xl border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-3 text-xs font-medium text-[#8E2E26]">
          {errMsg}
        </div>
      )}

      {/* Daftar Versi */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {versions.map((v) => (
          <div
            key={v.id}
            onClick={() => {
              if (!creating) setSelectedId(v.id);
            }}
            className={`cursor-pointer rounded-2xl border p-4 transition-colors ${
              v.id === viewed.id && !creating
                ? "border-[#3D5A80] bg-[#EAF2F8] ring-1 ring-[#3D5A80]"
                : "border-[#D8E6F2] bg-white hover:bg-[#EAF2F8]/40"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-bold text-[#0D1B2A]">
                {v.version}
              </span>
              {v.isActive ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#1F5E46] px-2.5 py-0.5 text-[10px] font-bold text-white">
                  <ShieldCheck className="h-3 w-3" /> AKTIF
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#D8E6F2] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#4B6B7C]">
                  <Lock className="h-2.5 w-2.5" /> Arsip
                </span>
              )}
            </div>
            <p className="mt-2 line-clamp-2 text-xs text-[#4B6B7C]">
              {v.description || "Tanpa catatan."}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-[#D8E6F2] pt-2.5 text-[11px] text-[#4B6B7C]">
              <span className="font-mono tabular-nums">
                {v.recommendationLogsCount} log tertaut
              </span>
              {!v.isActive && !creating && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleActivate(v.id);
                  }}
                  className="font-semibold text-[#3D5A80] hover:underline"
                >
                  Aktifkan
                </button>
              )}
            </div>
          </div>
        ))}
      </section>

      <form onSubmit={handleSaveNewVersion} className="space-y-6">
        {creating && (
          <section className="space-y-3 rounded-2xl border border-[#3D5A80] bg-[#EAF2F8] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#0D1B2A]">
                Mode Pembuatan Versi Baru (Immutable Clone dari {viewed.version})
              </h2>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="h-9 rounded-full border border-[#98B4C7] bg-white px-4 text-xs font-semibold text-[#1B263B]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#3D5A80] px-5 text-xs font-semibold text-white hover:bg-[#0D1B2A] disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Menyimpan..." : "Simpan & Aktifkan Versi Baru"}
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#0D1B2A]">
                  Nomor Versi Baru
                </label>
                <input
                  type="text"
                  required
                  value={draftVersionLabel}
                  onChange={(e) => setDraftVersionLabel(e.target.value)}
                  placeholder="v1.1"
                  className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-3 font-mono text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0D1B2A]">
                  Deskripsi Perubahan (Catatan Validasi Ahli)
                </label>
                <input
                  type="text"
                  value={draftDesc}
                  onChange={(e) => setDraftDesc(e.target.value)}
                  className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-3 text-xs"
                />
              </div>
            </div>
          </section>
        )}

        {/* Thresholds & EMA Weights */}
        <section className="rounded-2xl border border-[#D8E6F2] bg-white p-6">
          <h2 className="text-base font-bold text-[#0D1B2A]">
            Ambang Batas, Defuzzifikasi &amp; Bobot EMA
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl bg-[#EAF2F8]/60 p-4">
              <span className="block text-xs text-[#4B6B7C]">
                Batas Remedial (&lt;)
              </span>
              {creating && draftThresholds ? (
                <input
                  type="number"
                  step="0.5"
                  value={draftThresholds.remedialUpperBound}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      remedialUpperBound: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 font-mono text-sm font-bold"
                />
              ) : (
                <p className="mt-1 font-mono text-xl font-bold text-[#0D1B2A] tabular-nums">
                  {activeTh.remedialUpperBound}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#EAF2F8]/60 p-4">
              <span className="block text-xs text-[#4B6B7C]">
                Batas Reinforcement (&lt;)
              </span>
              {creating && draftThresholds ? (
                <input
                  type="number"
                  step="0.5"
                  value={draftThresholds.reinforcementUpperBound}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      reinforcementUpperBound: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 font-mono text-sm font-bold"
                />
              ) : (
                <p className="mt-1 font-mono text-xl font-bold text-[#0D1B2A] tabular-nums">
                  {activeTh.reinforcementUpperBound}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#EAF2F8]/60 p-4">
              <span className="block text-xs text-[#4B6B7C]">
                Ambang Ketuntasan (T)
              </span>
              {creating && draftThresholds ? (
                <input
                  type="number"
                  step="1"
                  value={draftThresholds.masteryThreshold}
                  onChange={(e) =>
                    setDraftThresholds({
                      ...draftThresholds,
                      masteryThreshold: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-[#98B4C7] bg-white px-2.5 font-mono text-sm font-bold"
                />
              ) : (
                <p className="mt-1 font-mono text-xl font-bold text-[#0D1B2A] tabular-nums">
                  {activeTh.masteryThreshold}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-[#F2EFE7] p-4">
              <span className="block text-xs text-[#4B6B7C]">
                Bobot EMA (Lama / Terbaru)
              </span>
              {creating && draftEma ? (
                <div className="mt-1 flex items-center gap-2">
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={draftEma.previousWeight}
                    onChange={(e) => {
                      const prevW = Number(e.target.value);
                      setDraftEma({
                        previousWeight: prevW,
                        latestWeight: Number((1 - prevW).toFixed(4)),
                      });
                    }}
                    className="h-9 w-20 rounded-lg border border-[#98B4C7] bg-white px-2 font-mono text-xs font-bold"
                  />
                  <span className="font-mono text-xs">/</span>
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    max={1}
                    value={draftEma.latestWeight}
                    onChange={(e) => {
                      const latW = Number(e.target.value);
                      setDraftEma({
                        previousWeight: Number((1 - latW).toFixed(4)),
                        latestWeight: latW,
                      });
                    }}
                    className="h-9 w-20 rounded-lg border border-[#98B4C7] bg-white px-2 font-mono text-xs font-bold"
                  />
                </div>
              ) : (
                <p className="mt-1 font-mono text-xl font-bold text-[#0D1B2A] tabular-nums">
                  {activeEma.previousWeight} / {activeEma.latestWeight}
                </p>
              )}
            </div>
          </div>
          <p className="mt-3 font-mono text-xs text-[#4B6B7C]">
            Defuzzifikasi Centroid Diskret: {activeTh.defuzzificationPoints}{" "}
            titik (Δz = {activeTh.defuzzificationStep}) · Clamping TB maks:{" "}
            {activeTh.timeBurdenClampMax} · Maks Putaran Formatif:{" "}
            {activeTh.maxFormativeRounds}
          </p>
        </section>

        {/* Parameter Fungsi Keanggotaan */}
        <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
          <div className="border-b border-[#D8E6F2] px-6 py-4">
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Parameter Fungsi Keanggotaan
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] font-semibold text-[#4B6B7C] uppercase">
                <tr>
                  <th className="px-5 py-3">Variabel</th>
                  <th className="px-5 py-3">Domain</th>
                  <th className="px-5 py-3">Bahu Kiri</th>
                  <th className="px-5 py-3">Segitiga</th>
                  <th className="px-5 py-3">Bahu Kanan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E6F2] font-mono tabular-nums">
                <tr>
                  <td className="px-5 py-3.5 font-sans font-semibold text-[#0D1B2A]">
                    Mastery
                  </td>
                  <td className="px-5 py-3.5">
                    [{activeMem.mastery.domain[0]}, {activeMem.mastery.domain[1]}]
                  </td>
                  <td className="px-5 py-3.5">
                    Rendah {formatCurveParams(activeMem.mastery.RENDAH)}
                  </td>
                  <td className="px-5 py-3.5">
                    Sedang {formatCurveParams(activeMem.mastery.SEDANG)}
                  </td>
                  <td className="px-5 py-3.5">
                    Tinggi {formatCurveParams(activeMem.mastery.TINGGI)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-sans font-semibold text-[#0D1B2A]">
                    Time Burden
                  </td>
                  <td className="px-5 py-3.5">
                    [{activeMem.timeBurden.domain[0]},{" "}
                    {activeMem.timeBurden.domain[1]}]
                  </td>
                  <td className="px-5 py-3.5">
                    Rendah {formatCurveParams(activeMem.timeBurden.RENDAH)}
                  </td>
                  <td className="px-5 py-3.5">
                    Sedang {formatCurveParams(activeMem.timeBurden.SEDANG)}
                  </td>
                  <td className="px-5 py-3.5">
                    Tinggi {formatCurveParams(activeMem.timeBurden.TINGGI)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-sans font-semibold text-[#0D1B2A]">
                    Error-Attempt Burden
                  </td>
                  <td className="px-5 py-3.5">
                    [{activeMem.errorAttemptBurden.domain[0]},{" "}
                    {activeMem.errorAttemptBurden.domain[1]}]
                  </td>
                  <td className="px-5 py-3.5">
                    Rendah {formatCurveParams(activeMem.errorAttemptBurden.RENDAH)}
                  </td>
                  <td className="px-5 py-3.5">
                    Sedang {formatCurveParams(activeMem.errorAttemptBurden.SEDANG)}
                  </td>
                  <td className="px-5 py-3.5">
                    Tinggi {formatCurveParams(activeMem.errorAttemptBurden.TINGGI)}
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-3.5 font-sans font-semibold text-[#0D1B2A]">
                    Keluaran Bantuan
                  </td>
                  <td className="px-5 py-3.5">
                    [{activeMem.output.domain[0]}, {activeMem.output.domain[1]}]
                  </td>
                  <td className="px-5 py-3.5">
                    Remedial {formatCurveParams(activeMem.output.REMEDIAL)}
                  </td>
                  <td className="px-5 py-3.5">
                    Reinforcement{" "}
                    {formatCurveParams(activeMem.output.REINFORCEMENT)}
                  </td>
                  <td className="px-5 py-3.5">
                    Advance {formatCurveParams(activeMem.output.ADVANCE)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Basis 27 Aturan R01–R27 */}
        <section className="overflow-hidden rounded-2xl border border-[#D8E6F2] bg-white">
          <div className="border-b border-[#D8E6F2] px-6 py-4">
            <h2 className="text-base font-bold text-[#0D1B2A]">
              Basis 27 Aturan JIKA–MAKA (R01–R27)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="border-b border-[#D8E6F2] bg-[#EAF2F8] font-semibold text-[#4B6B7C] uppercase">
                <tr>
                  <th className="px-4 py-3">Kode</th>
                  <th className="px-4 py-3">Mastery</th>
                  <th className="px-4 py-3">Time Burden</th>
                  <th className="px-4 py-3">Error-Attempt Burden</th>
                  <th className="px-4 py-3">Paket Keluaran</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8E6F2]">
                {activeRules.map((rule, idx) => (
                  <tr key={rule.code} className="hover:bg-[#EAF2F8]/35">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#0D1B2A]">
                      {rule.code}
                    </td>
                    <td className="px-4 py-2.5 font-mono">{rule.mastery}</td>
                    <td className="px-4 py-2.5 font-mono">{rule.timeBurden}</td>
                    <td className="px-4 py-2.5 font-mono">
                      {rule.errorAttemptBurden}
                    </td>
                    <td className="px-4 py-2.5">
                      {creating ? (
                        <select
                          value={rule.output}
                          onChange={(e) =>
                            setDraftRules((prev) =>
                              prev.map((r, i) =>
                                i === idx
                                  ? { ...r, output: e.target.value as PackageType }
                                  : r
                              )
                            )
                          }
                          className="h-8 rounded-lg border border-[#98B4C7] bg-white px-2 font-mono text-xs"
                        >
                          <option value="REMEDIAL">REMEDIAL</option>
                          <option value="REINFORCEMENT">REINFORCEMENT</option>
                          <option value="ADVANCE">ADVANCE</option>
                        </select>
                      ) : (
                        <PackageBadge packageType={rule.output} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </form>
    </div>
  );
}
