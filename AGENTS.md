# AI Coding Agent Guidelines (`AGENTS.md`)

Panduan wajib bagi AI *coding assistant* (Cursor, Claude Code, Codex, Copilot, dll.) saat menulis, memodifikasi, atau menguji kode pada repositori ini. Baca `PRD.md`, `ARCHITECTURE.md`, `ERD.md`, dan `DESIGN.md` sebagai sumber kebenaran utama.

---

## 1. Perintah Penting Proyek

```bash
npm run dev          # Jalankan server lokal Next.js
npm run build        # Build produksi (wajib lolos tanpa error TS)
npm run test         # Jalankan unit test Vitest (core engine)
npx prisma generate  # Generate Prisma Client setelah ubah schema.prisma
npx prisma db push   # Sinkron skema ke PostgreSQL (pakai DIRECT_URL port 5432)
npx prisma db seed   # Seed data awal (idempoten)
```

---

## 2. Aturan Kritis yang Tidak Boleh Dilanggar (*Non-Negotiable*)

### A. Perhitungan & Logika Fuzzy Mamdani

1. **Pure Functions Only:** Seluruh rumus matematis (Skor, EMA, Ranking, TB, EAB, Fuzzy Mamdani, Ketuntasan, N-Gain) **wajib** berada di `src/lib/engine/` tanpa impor Prisma, `next/*`, atau `fetch`.
2. **Defuzzifikasi Centroid Diskret:** Wajib menggunakan **1.001 titik** merata dari `0.0` sampai `100.0` dengan langkah `0.1` (`z_k = k * 0.1` untuk `k = 0..1000`).
3. **Pemetaan Paket Sebelum Pembulatan:** Evaluasi `< 35` (`REMEDIAL`), `35 <= z < 65` (`REINFORCEMENT`), `>= 65` (`ADVANCE`) **wajib** menggunakan nilai centroid `z*` mentah *sebelum* dibulatkan 2 angka desimal untuk tampilan UI.
4. **Clamping Time Burden:** Jika `TB > 2`, gunakan `tbClamped = 2` saat fuzzifikasi, tetapi **tetap simpan** `tbActual` asli di database.
5. **Toleransi Numerik:** Perubahan apa pun di `src/lib/engine/` wajib lolos `npm run test` dengan toleransi selisih $\le 0{,}01$ terhadap perhitungan manual.
6. **Immutability Konfigurasi Fuzzy:** Jangan menimpa baris `FuzzyConfigVersion` yang sudah dipakai pada `FuzzyRecommendationLog`. Selalu buat versi baru (`isActive = true`).

### B. Integritas Asesmen & Data Riset

1. **Jangan Acak Soal maupun Opsi A–D:** Urutan soal wajib mengikuti `fixedPosition` (Pretest/Posttest urut Bab 1 $\rightarrow$ Bab 6) dan pilihan `A–D` tidak diacak.
2. **Anti-Kebocoran Kunci Jawaban:** API asesmen mahasiswa (`PRETEST`, `QUIZ`, `FORMATIVE`, `POSTTEST`) **dilarang** mengirimkan field `correctOption` atau `explanation` ke klien. Kunci & pembahasan hanya boleh dikirim untuk `PracticeExercise` (latihan mandiri di Materi Bantuan).
3. **Latihan Mandiri Terisolasi:** Jawaban `PracticeExercise` **tidak pernah** mengubah `IndicatorMastery`, `ChapterProgress`, `TB`, maupun `EAB`.
4. **Atomic Submit (Anti Double Submit):** Endpoint `POST /api/assessments/[sessionId]/submit` wajib memakai `prisma.$transaction` dengan *atomic conditional update* (`where: { id: sessionId, status: 'IN_PROGRESS' }`).
5. **Question Versioning:** Mengedit teks, opsi, atau kunci soal di Admin wajib membuat baris `QuestionVersion` baru agar `AssessmentResponse` lama tetap menunjuk ke snapshot versi yang benar.
6. **N-Gain:** Pada ekspor data, jika skor Pretest `X_j === 100`, kembalikan `null` / `UNDEFINED` (jangan dibagi nol). Pertahankan nilai N-Gain negatif apa adanya dalam rata-rata.

### C. Infrastruktur Supabase + Vercel & Performa

1. **Connection Pooling:** Gunakan `DATABASE_URL` (Supabase Transaction Pooler port `6543` + `?pgbouncer=true`) saat *runtime*, dan `DIRECT_URL` (port `5432`) khusus migrasi/CLI.
2. **Prisma Singleton:** Selalu impor `prisma` dari `src/lib/prisma.ts`, jangan membuat `new PrismaClient()` di file lain.
3. **Smart Auto-Save:** Jangan melakukan polling/interval *write* ke database setiap 1–2 detik. Kirim `PATCH .../save` hanya saat memilih jawaban, berpindah nomor soal, tab tersembunyi (`sendBeacon`), atau cadangan tiap 30 detik jika *dirty*.

### D. Autentikasi, Keamanan & UI/UX

1. **Auth:** Gunakan `jose` (JWT `HttpOnly` cookie) + `bcryptjs`. Jangan memasang Supabase Auth.
2. **Authorisasi:** Semua rute `/admin/*` dan `/api/admin/*` wajib memeriksa `role === 'ADMIN'`.
3. **Palet Warna & Gaya (`DESIGN.md`):** *Light Mode only*. Gunakan token warna proyek: Navy `#0D1B2A`, Deep Navy `#1B263B`, Steel Blue `#3D5A80` (CTA pill), Teal `#4B6B7C`, Airy Blue `#98B4C7`, Sky Blue `#C8D9E6`, Pale Blue `#D8E6F2`, Ice Blue `#EAF2F8`, Beige `#F2EFE7` (Remedial/Contoh), White `#FFFFFF`. Jangan memakai warna merah untuk paket `Remedial`.
4. **Tipografi Angka:** Selalu gunakan class `tabular-nums` pada timer, skor, nilai *mastery*, dan nomor soal. Gunakan `JetBrains Mono` untuk pseudocode dan kode (`B1-I1`, `P-B1-01`, `R01`).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
