import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth";
import { getStudentNavState } from "@/lib/services/learning-path.service";
import { StudentShell } from "@/components/layout/StudentShell";

export default async function StudentGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  if (user.role === "ADMIN") {
    redirect("/admin");
  }

  const navState = await getStudentNavState(user.id);

  return (
    <StudentShell user={{ name: user.name, nim: user.nim }} navState={navState}>
      {children}
    </StudentShell>
  );
}
