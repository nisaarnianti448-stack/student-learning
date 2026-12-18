import type { Metadata } from "next";
import { getAdminDashboardOverview } from "@/lib/services/admin.service";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const metadata: Metadata = {
  title: "Panel Admin — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const overview = await getAdminDashboardOverview();

  return (
    <AdminDashboardClient
      initialData={{
        ...overview,
        activeFuzzyConfig: overview.activeFuzzyConfig
          ? {
              ...overview.activeFuzzyConfig,
              createdAt: overview.activeFuzzyConfig.createdAt.toISOString(),
            }
          : null,
      }}
    />
  );
}
