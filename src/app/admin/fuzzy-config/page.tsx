import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import type {
  EmaWeights,
  FuzzyMembershipParams,
  FuzzyRule,
  FuzzyThresholds,
} from "@/lib/engine";
import {
  AdminFuzzyConfigClient,
  type FuzzyConfigVersionDTO,
} from "@/components/admin/AdminFuzzyConfigClient";

export const metadata: Metadata = {
  title: "Konfigurasi Fuzzy Mamdani — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminFuzzyConfigPage() {
  const versions = await prisma.fuzzyConfigVersion.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: {
        select: { recommendationLogs: true },
      },
    },
  });

  const serialized: FuzzyConfigVersionDTO[] = versions.map((v) => ({
    id: v.id,
    version: v.version,
    isActive: v.isActive,
    membershipParamsJson:
      v.membershipParamsJson as unknown as FuzzyMembershipParams,
    rulesJson: v.rulesJson as unknown as FuzzyRule[],
    thresholdsJson: v.thresholdsJson as unknown as FuzzyThresholds,
    emaWeightsJson: v.emaWeightsJson as unknown as EmaWeights,
    description: v.description,
    createdAt: v.createdAt.toISOString(),
    recommendationLogsCount: v._count.recommendationLogs,
  }));

  return <AdminFuzzyConfigClient initialVersions={serialized} />;
}
