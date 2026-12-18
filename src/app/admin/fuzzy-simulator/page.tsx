import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { FuzzySimulatorClient } from "@/components/admin/FuzzySimulatorClient";

export const metadata: Metadata = {
  title: "Simulator Fuzzy Mamdani — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminFuzzySimulatorPage() {
  const versions = await prisma.fuzzyConfigVersion.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, version: true, isActive: true },
  });

  return <FuzzySimulatorClient versions={versions} />;
}
