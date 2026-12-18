import { Lock, CheckCircle2, Sparkles, AlertCircle, Clock, BookOpen } from "lucide-react";

export type ChapterStatusBadgeValue =
  | "MENUNGGU"
  | "PRIORITAS"
  | "SEDANG_DIPELAJARI"
  | "TUNTAS"
  | "SELESAI_PERLU_PENGUATAN"
  | "BELUM_SELESAI";

export type PackageTypeBadgeValue = "REMEDIAL" | "REINFORCEMENT" | "ADVANCE";

export function ChapterStatusBadge({
  status,
}: {
  status: ChapterStatusBadgeValue;
}) {
  switch (status) {
    case "PRIORITAS":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3D5A80] px-3 py-1 text-xs font-medium text-white">
          <Sparkles className="h-3.5 w-3.5" />
          Prioritas
        </span>
      );
    case "SEDANG_DIPELAJARI":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4B6B7C]/30 bg-[#EAF2F8] px-3 py-1 text-xs font-medium text-[#3D5A80]">
          <BookOpen className="h-3.5 w-3.5" />
          Sedang Dipelajari
        </span>
      );
    case "TUNTAS":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8DACB] bg-[#E8F3EE] px-3 py-1 text-xs font-medium text-[#1F5E46]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Tuntas
        </span>
      );
    case "SELESAI_PERLU_PENGUATAN":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EBD2A3] bg-[#FBF3E4] px-3 py-1 text-xs font-medium text-[#8A5A14]">
          <AlertCircle className="h-3.5 w-3.5" />
          Selesai perlu penguatan
        </span>
      );
    case "BELUM_SELESAI":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#98B4C7] bg-[#F2EFE7] px-3 py-1 text-xs font-medium text-[#4B6B7C]">
          <Clock className="h-3.5 w-3.5" />
          Belum selesai
        </span>
      );
    case "MENUNGGU":
    default:
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8E6F2] bg-white px-3 py-1 text-xs font-medium text-[#4B6B7C]">
          <Lock className="h-3.5 w-3.5 text-[#98B4C7]" />
          Menunggu
        </span>
      );
  }
}

/**
 * Badge 3 paket bantuan tanpa stigma negatif (DESIGN.md 4.3):
 * - Remedial: Beige hangat (#F2EFE7) + Navy/Teal (DILARANG merah)
 * - Reinforcement: Ice Blue (#EAF2F8) + Steel Blue (#3D5A80)
 * - Advance: Deep Navy (#1B263B) + White/Sky Blue
 */
export function PackageBadge({
  packageType,
  showSubtitle = false,
}: {
  packageType: PackageTypeBadgeValue;
  showSubtitle?: boolean;
}) {
  if (packageType === "REMEDIAL") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4B6B7C]/30 bg-[#F2EFE7] px-3 py-1 text-xs font-semibold text-[#0D1B2A]">
        <span className="h-2 w-2 rounded-full bg-[#4B6B7C]" />
        Remedial
        {showSubtitle && (
          <span className="font-normal text-[#4B6B7C]">
            · Penguatan Konsep Dasar
          </span>
        )}
      </span>
    );
  }

  if (packageType === "REINFORCEMENT") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#3D5A80]/30 bg-[#EAF2F8] px-3 py-1 text-xs font-semibold text-[#3D5A80]">
        <span className="h-2 w-2 rounded-full bg-[#3D5A80]" />
        Reinforcement
        {showSubtitle && (
          <span className="font-normal text-[#4B6B7C]">
            · Pemantapan Penerapan
          </span>
        )}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#98B4C7]/40 bg-[#1B263B] px-3 py-1 text-xs font-semibold text-white">
      <span className="h-2 w-2 rounded-full bg-[#C8D9E6]" />
      Advance
      {showSubtitle && (
        <span className="font-normal text-[#C8D9E6]">
          · Pengayaan Analisis Lanjut
        </span>
      )}
    </span>
  );
}
