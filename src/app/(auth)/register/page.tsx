import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Daftar Akun Mahasiswa — Kompleksitas Algoritma PLP",
};

export default function RegisterPage() {
  return (
    <AuthSplitShell
      title="Daftar Akun Mahasiswa"
      subtitle="Lengkapi identitas akademik dan setujui informed consent untuk memulai Pretest."
    >
      <RegisterForm />
    </AuthSplitShell>
  );
}
