"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff } from "lucide-react";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const json = await res.json();
      if (!res.ok) {
        setErrorMessage(
          json?.error?.message ?? "Gagal masuk. Periksa kembali email dan kata sandi."
        );
        return;
      }

      const redirectTo = json?.data?.redirectTo ?? "/dashboard";
      router.push(redirectTo);
      router.refresh();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server. Coba beberapa saat lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-[#E8BBB5] bg-[#FBEAE8] px-4 py-3 text-sm text-[#8E2E26]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-[#1B263B]"
        >
          Alamat Email
        </label>
        <input
          id="login-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nama@student.uin-malang.ac.id"
          className="mt-1.5 h-11 w-full rounded-lg border border-[#98B4C7] bg-white px-3.5 text-sm text-[#0D1B2A] placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
        />
      </div>

      <div>
        <label
          htmlFor="login-password"
          className="block text-sm font-medium text-[#1B263B]"
        >
          Kata Sandi
        </label>
        <div className="relative mt-1.5">
          <input
            id="login-password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Masukkan kata sandi"
            className="h-11 w-full rounded-lg border border-[#98B4C7] bg-white pr-11 pl-3.5 text-sm text-[#0D1B2A] placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-[#4B6B7C] hover:bg-[#EAF2F8]"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D5A80] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Memproses..." : "Masuk ke Akun"}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>

      <p className="pt-2 text-center text-sm text-[#4B6B7C]">
        Belum memiliki akun mahasiswa?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#3D5A80] hover:text-[#0D1B2A] hover:underline"
        >
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}
