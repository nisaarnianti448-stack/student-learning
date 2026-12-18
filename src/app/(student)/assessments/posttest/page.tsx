import type { Metadata } from "next";
import { AssessmentRunner } from "@/components/assessment/AssessmentRunner";

export const metadata: Metadata = {
  title: "Posttest — Kompleksitas Algoritma PLP",
};

export const dynamic = "force-dynamic";

export default function PosttestPage() {
  return <AssessmentRunner assessmentType="POSTTEST" title="Posttest" />;
}
