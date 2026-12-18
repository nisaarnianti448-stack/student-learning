"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [nim, setNim] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (password.length < 8) {
      setErrorMessage("Kata sandi minimal terdiri dari 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (!consentAccepted) {
      setErrorMessage(
        "Anda wajib mencentang Persetujuan Partisipasi Penelitian (Informed Consent)."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          nim: nim.trim(),
          email: email.trim(),
          password,
          consentAccepted: true,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        const fieldErrors = json?.error?.details?.fieldErrors;
        if (fieldErrors && typeof fieldErrors === "object") {
          const firstKey = Object.keys(fieldErrors)[0];
          const firstMsg = fieldErrors[firstKey]?.[0];
          if (firstMsg) {
            setErrorMessage(firstMsg);
            return;
          }
        }
        setErrorMessage(
          json?.error?.message ?? "Registrasi gagal. Periksa kembali data Anda."
        );
        return;
      }

      router.push(json?.data?.redirectTo ?? "/dashboard");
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
          htmlFor="reg-name"
          className="block text-sm font-medium text-[#1B263B]"
        >
          Nama Lengkap
        </label>
        <input
          id="reg-name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Ahmad Fauzi"
          className="mt-1.5 h-11 w-full rounded-lg border border-[#98B4C7] bg-white px-3.5 text-sm text-[#0D1B2A] placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="reg-nim"
            className="block text-sm font-medium text-[#1B263B]"
          >
            NIM
          </label>
          <input
            id="reg-nim"
            type="text"
            required
            value={nim}
            onChange={(e) => setNim(e.target.value)}
            placeholder="Contoh: 230605110001"
            className="mt-1.5 h-11 w-full rounded-lg border border-[#98B4C7] bg-white px-3.5 font-mono text-sm text-[#0D1B2A] placeholder:font-sans placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="block text-sm font-medium text-[#1B263B]"
          >
            Alamat Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@student.uin-malang.ac.id"
            className="mt-1.5 h-11 w-full rounded-lg border border-[#98B4C7] bg-white px-3.5 text-sm text-[#0D1B2A] placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="reg-password"
            className="block text-sm font-medium text-[#1B263B]"
          >
            Kata Sandi
          </label>
          <div className="relative mt-1.5">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 8 karakter"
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

        <div>
          <label
            htmlFor="reg-confirm"
            className="block text-sm font-medium text-[#1B263B]"
          >
            Konfirmasi Kata Sandi
          </label>
          <input
            id="reg-confirm"
            type={showPassword ? "text" : "password"}
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Ulangi kata sandi"
            className="mt-1.5 h-11 w-full rounded-lg border border-[#98B4C7] bg-white px-3.5 text-sm text-[#0D1B2A] placeholder:text-[#98B4C7] focus:border-[#3D5A80] focus:outline-2 focus:outline-offset-0 focus:outline-[#3D5A80]"
          />
        </div>
      </div>

      {/* Informed Consent Box */}
      <div className="rounded-lg border border-[#D8E6F2] border-l-[3px] border-l-[#3D5A80] bg-[#EAF2F8] p-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0D1B2A]">
          <ShieldCheck className="h-4 w-4 text-[#3D5A80]" />
          Persetujuan Partisipasi Penelitian (Informed Consent)
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#4B6B7C]">
          Platform ini merupakan bagian dari penelitian pembelajaran Kompleksitas
          Algoritma berbasis <em>Personalized Learning Path</em> (Fuzzy Mamdani).
          Partisipasi bersifat sukarela. Sistem akan mencatat respons asesmen,
          durasi pengerjaan per butir, progres <em>mastery</em>, dan rekomendasi
          paket bantuan secara anonim untuk analisis ilmiah tanpa memengaruhi
          penilaian negatif mata kuliah.
        </p>

        <label className="mt-3 flex cursor-pointer items-start gap-2.5 text-xs font-medium text-[#0D1B2A]">
          <input
            type="checkbox"
            checked={consentAccepted}
            onChange={(e) => setConsentAccepted(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[#98B4C7] accent-[#3D5A80]"
          />
          <span>
            Saya telah membaca informasi di atas dan secara sukarela menyetujui
            partisipasi serta pencatatan aktivitas belajar untuk keperluan
            penelitian ini.
          </span>
        </label>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#3D5A80] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0D1B2A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3D5A80] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Mendaftarkan Akun..." : "Daftar & Mulai Belajar"}
        {!loading && <ArrowRight className="h-4 w-4" />}
      </button>

      <p className="pt-1 text-center text-sm text-[#4B6B7C]">
        Sudah punya akun?{" "}
        <Link
          href="/login"
          className="font-semibold text-[#3D5A80] hover:text-[#0D1B2A] hover:underline"
        >
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
