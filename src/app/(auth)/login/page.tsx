import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/AuthSplitShell";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Masuk — Kompleksitas Algoritma PLP",
};

export default function LoginPage() {
  return (
    <AuthSplitShell
      title="Masuk ke Akun"
      subtitle="Gunakan email dan kata sandi yang terdaftar untuk melanjutkan jalur pembelajaran Anda."
    >
      <LoginForm />
    </AuthSplitShell>
  );
}
