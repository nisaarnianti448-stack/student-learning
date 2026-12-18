import type { Metadata } from "next";
import { AssessmentRunner } from "@/components/assessment/AssessmentRunner";

export const metadata: Metadata = {
  title: "Pretest Diagnostik — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default function PretestPage() {
  return <AssessmentRunner assessmentType="PRETEST" title="Pretest" />;
}
