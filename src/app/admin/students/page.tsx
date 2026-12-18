import type { Metadata } from "next";
import { getAdminStudentsList } from "@/lib/services/admin.service";
import { AdminStudentsClient } from "@/components/admin/AdminStudentsClient";

export const metadata: Metadata = {
  title: "Monitoring Mahasiswa — Panel Admin PLP",
};

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage() {
  const students = await getAdminStudentsList();

  const serialized = students.map((s) => ({
    ...s,
    consentAcceptedAt: s.consentAcceptedAt
      ? s.consentAcceptedAt.toISOString()
      : null,
    createdAt: s.createdAt.toISOString(),
    pretest: s.pretest
      ? {
          ...s.pretest,
          submittedAt: s.pretest.submittedAt
            ? s.pretest.submittedAt.toISOString()
            : null,
        }
      : null,
    posttest: s.posttest
      ? {
          ...s.posttest,
          submittedAt: s.posttest.submittedAt
            ? s.posttest.submittedAt.toISOString()
            : null,
        }
      : null,
  }));

  return <AdminStudentsClient initialStudents={serialized} />;
}
