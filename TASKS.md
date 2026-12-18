# Project Implementation Checklist (`TASKS.md`)

**Nama Proyek:** Website Pembelajaran Kompleksitas Algoritma Berbasis *Personalized Learning Path* Menggunakan Fuzzy Mamdani\
**Acuan:** `PRD.md`, `ARCHITECTURE.md`, `ERD.md`, `DESIGN.md`\
**Status Keseluruhan:** Fase 2 (*Core Engine* & *Unit Testing*) Selesai ✅ — Siap Lanjut Fase 3 (Fase 1 tinggal migrasi & seed ke Supabase)

---

## Fase 0 — Perencanaan & Spesifikasi (Selesai)

* [x] Audit dokumen proposal Bab I–III, materi PDF 40 halaman, dan bank soal Excel 288 butir.
* [x] Finalisasi `PRD.md` (10 keputusan produk & arsitektur Vercel–Supabase).
* [x] Finalisasi `ARCHITECTURE.md` (struktur folder, pure core engine, state machine, kontrak API).
* [x] Finalisasi `ERD.md` (diagram Mermaid, 10 enum, unique constraints, indeks).
* [x] Finalisasi `DESIGN.md` (palet warna referensi, tipografi, komponen, layout 10 halaman + Admin).
* [x] Buat `TASKS.md` dan `AGENTS.md`.

---

## Fase 1 — Fondasi Proyek, Skema Database & Seed Data

* [x] Inisialisasi proyek Next.js (App Router, TypeScript, Tailwind CSS v4, `npm` — `next@16.5.3` & `react@19.3.1` sesuai rujukan Context7).
* [x] Pasang dependensi inti: `prisma@7.10.1`, `@prisma/client@7.10.1`, `@prisma/adapter-pg`, `pg`, `zod`, `jose`, `bcryptjs`, `lucide-react`, `react-markdown`, `remark-math`, `rehype-katex`, `katex`, `exceljs`, `vitest`, `tsx`, `pdfjs-dist`.
* [x] Konfigurasi `src/lib/prisma.ts` (*global singleton* dengan `PrismaPg`), `prisma.config.ts`, dan `.env.example` (`DATABASE_URL` port `6543` + `?pgbouncer=true`, `DIRECT_URL` port `5432`, `AUTH_SECRET`).
* [x] Tulis `prisma/schema.prisma` lengkap sesuai `ERD.md` (15 model, 10 enum, seluruh *unique constraints*, dan indeks) + lolos `prisma validate` & `prisma generate`.
* [x] Buat skrip ekstraksi & data master:
  * [x] `scripts/extract-questions.ts` $\rightarrow$ konversi Excel 288 soal ke `data/questions.json`.
  * [x] `scripts/extract-materials.ts` $\rightarrow$ konversi PDF 40 hal (18 paket + 54 latihan mandiri) ke `data/materials.json` (format *Structured JSON*).
  * [x] Siapkan `data/chapters-indicators.json` (6 bab & 18 indikator) dan `data/fuzzy-default-v1.json` (parameter & 27 aturan `R01–R27`).
* [x] Buat `prisma/seed.ts` (idempoten): seed akun `ADMIN` awal, `SystemSetting` (`id = 1`), 6 bab, 18 indikator, 18 paket bantuan, 54 latihan mandiri, 288 soal (`Question` + `QuestionVersion`), dan `FuzzyConfigVersion` `v1.0`.
* [x] Jalankan ekstraksi data sumber (Excel & PDF), migrasi (`prisma db push`), & seed (`prisma db seed`) ke Supabase (`ap-southeast-1`) lalu verifikasi jumlah baris setiap tabel.

---

## Fase 2 — *Core Engine* Murni & *Unit Testing* (`Vitest`) (Selesai ✅)

* [x] `src/lib/engine/scoring.ts`: skor $0$–$100$, EMA ($0{,}4 / 0{,}6$), rata-rata *mastery* bab.
* [x] `src/lib/engine/ranking.ts`: pengurutan bab prioritas (*mastery* terendah + *tie-breaker* nomor bab terkecil).
* [x] `src/lib/engine/burden.ts`: *Time Burden* (*clamping* $TB > 2$ ke $2$) dan *Error-Attempt Burden* ($CE_n$, $PE_n$, $AT_n$, rata-rata komponen tersedia).
* [x] `src/lib/engine/fuzzy-mamdani.ts`: fuzzifikasi (bahu kiri, segitiga, bahu kanan), evaluasi 27 aturan `R01–R27` (MIN), agregasi (MAX), defuzzifikasi centroid diskret **1.001 titik** ($\Delta z = 0{,}1$), pemetaan paket **sebelum pembulatan** ($< 35$, $35\text{–}65$, $\ge 65$), beserta `trace` lengkap & preset 8 skenario.
* [x] `src/lib/engine/mastery-flow.ts`: cek ketuntasan bab ($T = 70$ pada bab & seluruh 3 indikator), pemilihan indikator formatif (*tie-breaker* `I1 -> I2 -> I3`), batas 2 putaran, seleksi soal tanpa duplikasi ID, dan aturan buka Posttest.
* [x] `src/lib/engine/analytics.ts`: selisih skor, *N-Gain* individual ($X_j < 100$, `null` bila $X_j = 100$, nilai negatif tetap dihitung), statistik deskriptif & ringkasan kohort Bab IV.
* [x] Tulis & jalankan *unit test* di `tests/engine/` (`21/21` tes lolos):
  * [x] `scoring.test.ts`: verifikasi contoh Bab 1 (Tabel 3.11 & 3.15).
  * [x] `fuzzy-mamdani.test.ts`: verifikasi **8 skenario Tabel 3.8** (toleransi $\le 0{,}01$).
  * [x] `mastery-flow.test.ts` & `analytics.test.ts`.

---

## Fase 3 — Autentikasi, Layanan Backend & 10 Halaman Mahasiswa

* \[ \] `src/lib/auth.ts` (`jose` JWT `HttpOnly` cookie + `bcryptjs`) dan `src/middleware.ts` (*role guard* `STUDENT` vs `ADMIN`).
* \[ \] API Autentikasi: `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`.
* \[ \] Setup token warna, tipografi (`Plus Jakarta Sans` + `JetBrains Mono`), dan komponen dasar sesuai `DESIGN.md`.
* \[ \] Landing Page (`/`) & halaman `/login`, `/register` (dengan dropdown **Kelas** & checkbox wajib **Informed Consent**).
* \[ \] Layanan transaksi database:
  * \[ \] `src/lib/services/assessment.service.ts` (*start*, *smart auto-save*, *atomic submit* anti *double submit*, *timeout*).
  * \[ \] `src/lib/services/learning-path.service.ts` (*ranking*, rekomendasi Fuzzy 1× per bab, penentuan formatif).
* \[ \] API Mahasiswa: `/api/assessments/start`, `/api/assessments/[sessionId]/save`, `/api/assessments/[sessionId]/submit`, `/api/chapters/[code]/confirm-material`.
* \[ \] Komponen Asesmen (*Focus Mode*): `AssessmentRunner` (1 soal/layar, urutan soal & opsi A–D tetap), `CountdownTimer` adaptif, `QuestionNav` (sidebar desktop / *bottom drawer* mobile), Page Visibility API + `sendBeacon`.
* \[ \] Halaman Mahasiswa:
  * \[ \] Dashboard Awal & Dashboard Jalur Belajar (`/dashboard`).
  * \[ \] Pretest (`/assessments/pretest`) & Posttest (`/assessments/posttest`).
  * \[ \] Materi Bantuan (`/chapters/[code]/material`) dengan renderer Markdown+KaTeX, *sticky anchor*, 3 latihan mandiri interaktif, checkbox konfirmasi.
  * \[ \] Kuis Bab (`/chapters/[code]/quiz`) & Formatif Adaptif (`/chapters/[code]/formative`) + layar ringkasan hasil **tanpa** kunci/pembahasan.
  * \[ \] Hasil Belajar (`/results`).

---

## Fase 4 — Panel Admin & Perangkat Riset (`/admin`)

* \[ \] Layout Panel Admin (sidebar `Deep Navy` *collapsible*) + halaman Dashboard KPI, pengaturan *hard timer*, dan sakelar **"Tutup Tahap Belajar & Buka Posttest"**.
* \[ \] CRUD Materi & 18 Paket Bantuan (`/admin/materials`) + preview tampilan mahasiswa.
* \[ \] CRUD Bank Soal (`/admin/questions`) dengan *auto-versioning* (`QuestionVersion`), filter lengkap, dan ubah `Status ahli` (`DRAF` / `LAYAK` / `REVISI`).
* \[ \] Konfigurasi & Versi Fuzzy Mamdani (`/admin/fuzzy-config`) — *immutable versioning*.
* \[ \] Monitoring & Kontrol Sesi Mahasiswa (`/admin/students`): buka kembali Pretest (`TIMEOUT_INCOMPLETE`), reset password manual, catatan lapangan.
* \[ \] Simulator & Verifikator Fuzzy Mamdani (`/admin/fuzzy-simulator`): form input, preset **8 skenario verifikasi**, grafik SVG kurva keanggotaan & centroid $z^*$, tabel $\mu$ & aturan aktif.
* \[ \] Export Data Penelitian (`/admin/exports`) via `exceljs`: XLSX 4 sheet (Pre-Post & N-Gain, Perjalanan Mastery, Log Fuzzy, Log Respons Per Butir) + CSV.

---

## Fase 5 — Verifikasi, QA & *Deployment*

* \[ \] Uji *end-to-end* alur mahasiswa dari registrasi hingga Hasil Belajar.
* \[ \] Uji *edge cases*: Pretest habis waktu $\rightarrow$ dibuka ulang Admin, $TB > 2$ (*clamp*), *double submit* serentak, penutupan tahap belajar global, skor Pretest $= 100$.
* \[ \] Uji responsivitas mobile (`< 640px`), tablet, dan desktop.
* \[ \] *Deployment* ke Vercel (`sin1`) + koneksi Supabase (`ap-southeast-1` pooler port `6543`).
* \[ \] Uji coba H-1 sebelum pertemuan kelas (cek database aktif & lakukan *smoke test* login + export).