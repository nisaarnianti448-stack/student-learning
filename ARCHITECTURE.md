# System Architecture Document (ARCHITECTURE.md)

**Nama Proyek:** Website Pembelajaran Kompleksitas Algoritma Berbasis *Personalized Learning Path* Menggunakan Fuzzy Mamdani\
**Versi:** 1.0\
**Acuan Utama:** `PRD.md` v1.0 & Dokumen Proposal Bab I–III

---

## 1. Gambaran Umum & Prinsip Arsitektur

Sistem ini dirancang sebagai aplikasi web *full-stack* monolitik modern berbasis **Next.js 15 (App Router, TypeScript)** yang di-deploy pada **Vercel (`sin1` — Singapore)** dan terhubung ke **Supabase PostgreSQL (`ap-southeast-1` — Singapore)** melalui **Prisma ORM** dengan *connection pooling*.

### Prinsip Desain Utama

1. **Server-Authoritative Logic:** Seluruh perhitungan skor, *Exponential Moving Average* (EMA), *Time Burden* ($TB$), *Error-Attempt Burden* ($EAB$), inferensi Fuzzy Mamdani, ketuntasan bab, dan validasi batas waktu (`expiresAt`) dijalankan **eksklusif di sisi server**.
2. **Pure Functional Core Engine:** Seluruh rumus matematis diisolasi sebagai *pure TypeScript functions* di `src/lib/engine/` tanpa ketergantungan database/HTTP sehingga 100% deterministik dan mudah diverifikasi terhadap hitungan manual (toleransi $\le 0{,}01$).
3. **Immutable Research Auditability:** Setiap jawaban mahasiswa terikat pada snapshot versi butir soal (`QuestionVersion`), dan setiap rekomendasi paket bantuan terikat pada versi parameter & aturan Fuzzy (`FuzzyConfigVersion`) yang aktif saat keputusan dibuat.
4. **Concurrency-Safe for 40+ Simultaneous Students:** Menggunakan *Transaction Pooler* Supabase (port `6543`), *Prisma Client Singleton*, *smart auto-save* hemat beban *write*, serta *atomic conditional updates* di dalam transaksi database untuk mencegah *double submit*.

---

## 2. Diagram Arsitektur Sistem

```text
+-------------------------------------------------------------------+
|                   CLIENT (Browser Desktop / Mobile)               |
|  Next.js React UI (Tailwind + shadcn/ui + Markdown/KaTeX)         |
|  - Client Timer (sync server expiresAt)                           |
|  - Page Visibility API (pause per-item durationSec saat hidden)   |
|  - Smart Auto-Save (on answer/nav + 30s fallback + sendBeacon)    |
+-------------------------------+-----------------------------------+
                                | HTTPS (RSC + REST JSON /api/*)
                                v
+-------------------------------------------------------------------+
|               VERCEL SERVERLESS (Region: sin1 - Singapore)        |
|  +-----------------------------+  +----------------------------+  |
|  | Next.js Middleware          |  | Next.js Server Components  |  |
|  | - Verifikasi JWT (jose)     |  | - Initial Data Fetching    |  |
|  | - Role Guard (STUDENT/ADMIN)|  | - SEO / Layout Rendering   |  |
|  +-----------------------------+  +----------------------------+  |
|  +-------------------------------------------------------------+  |
|  | REST API Route Handlers (/api/*) + Zod Validation           |  |
|  | - Auth (/api/auth/*)          - Assessments (/api/assess/*) |  |
|  | - Learning (/api/chapters/*)  - Admin & Export (/api/admin) |  |
|  +------------------------------+------------------------------+  |
|                                 |                                 |
|  +------------------------------v------------------------------+  |
|  | Pure Core Engine (src/lib/engine/*)                         |  |
|  | - Scoring & EMA Mastery   - Ranking Mastery & Tie-Breaker   |  |
|  | - TB & EAB Calculator     - Fuzzy Mamdani (1.001 pts)       |  |
|  | - Mastery & Formative     - N-Gain & Descriptive Stats      |  |
|  +------------------------------+------------------------------+  |
|                                 | Prisma Client Singleton         |
+---------------------------------+---------------------------------+
                                  |
         +------------------------+------------------------+
         | Runtime Queries (Port 6543)                     | CLI Migrate (Port 5432)
         v                                                 v
+-------------------------------------------------------------------+
|          SUPABASE POSTGRESQL (Region: ap-southeast-1)             |
|  - Supavisor Transaction Pooler (?pgbouncer=true)                 |
|  - Direct Connection (khusus prisma migrate / db push / seed)     |
|  - Tabel: Users, Chapters, Indicators, SupportPackages,           |
|    Questions, QuestionVersions, AssessmentSessions, Responses,    |
|    LearnerModel, FuzzyConfigVersions, FuzzyLogs, SystemSettings   |
+-------------------------------------------------------------------+
```

---

## 3. Tech Stack & Keputusan Teknis

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router, TypeScript) | Stabil, mendukung RSC untuk baca data cepat dan Route Handlers untuk REST API. |
| **Package Manager** | `npm` | Standar universal, minim konfigurasi tambahan di lokal maupun Vercel CI/CD. |
| **Styling & UI** | Tailwind CSS + `shadcn/ui` + `lucide-react` | Cepat menyelaraskan gaya biru-putih akademik wireframe Bab III, responsif penuh, aksesibel. |
| **Rendering Materi** | `react-markdown`, `remark-math`, `rehype-katex`, `katex` | Merender rumus matematika ($\sum$, $\Theta(n \log n)$, pecahan), pseudocode, dan tabel Merge Sort dengan presisi. |
| **Database & ORM** | PostgreSQL (Supabase) + Prisma ORM | Relasional ketat untuk integritas data riset, *type-safe query*, migrasi terkelola. |
| **Autentikasi** | `jose` (JWT `HttpOnly` cookie) + `bcryptjs` | Ringan (\~100 baris), bebas *breaking change* library pihak ketiga, transparan untuk dokumentasi Bab IV, dan mendukung reset password manual oleh Admin tanpa SMTP. |
| **Validasi Input** | `zod` | Validasi skema *request body* & *query* secara ketat di seluruh endpoint `/api/*`. |
| **Export Laporan** | `exceljs` | Mendukung *multi-sheet* `.xlsx`, pemformatan desimal 2 angka, dan *styling* header siap olah Bab IV. |
| **Automated Testing** | `Vitest` | Cepat, *zero-config* untuk TypeScript murni; menguji seluruh rumus & 8 skenario verifikasi Fuzzy Mamdani. |

---

## 4. Struktur Direktori Proyek

```text
kompleksitas-algoritma-plp/
├── prisma/
│   ├── schema.prisma              # Skema database PostgreSQL (Pooler + Direct URL)
│   ├── migrations/                # Riwayat migrasi Prisma
│   └── seed.ts                    # Entrypoint seeding (Admin, 6 Bab, 18 Paket, 288 Soal, Fuzzy v1.0)
├── scripts/
│   ├── extract-questions.ts       # Konversi Excel 288 soal -> data/questions.json
│   └── extract-materials.ts       # Konversi PDF 40 hal -> data/materials.json
├── data/
│   ├── chapters-indicators.json   # Data master 6 bab & 18 indikator
│   ├── materials.json             # 18 paket bantuan (Structured JSON) + 54 latihan mandiri
│   ├── questions.json             # 288 butir soal hasil ekstraksi Excel
│   └── fuzzy-default-v1.json      # Parameter fungsi keanggotaan & 27 aturan R01-R27
├── src/
│   ├── middleware.ts              # Guard autentikasi & otorisasi peran (STUDENT vs ADMIN)
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   └── register/page.tsx
│   │   ├── (student)/
│   │   │   ├── dashboard/page.tsx                 # Dashboard Awal & Jalur Belajar
│   │   │   ├── assessments/
│   │   │   │   ├── pretest/page.tsx               # Pretest 36 soal
│   │   │   │   └── posttest/page.tsx              # Posttest 36 soal
│   │   │   ├── chapters/[code]/
│   │   │   │   ├── material/page.tsx              # Materi Bantuan + Latihan Interaktif
│   │   │   │   ├── quiz/page.tsx                  # Kuis Bab 6 soal
│   │   │   │   └── formative/page.tsx             # Formatif Adaptif 5 soal
│   │   │   └── results/page.tsx                   # Hasil Belajar (Pre-Post & Rekap Bab)
│   │   ├── admin/
│   │   │   ├── page.tsx                           # Dashboard KPI, Timer & Sakelar Posttest
│   │   │   ├── materials/page.tsx                 # CRUD Materi & 18 Paket Bantuan
│   │   │   ├── questions/page.tsx                 # CRUD Bank Soal & Auto-Versioning
│   │   │   ├── fuzzy-config/page.tsx              # Viewer & Versioning Parameter/27 Aturan
│   │   │   ├── fuzzy-simulator/page.tsx           # Simulator + Preset 8 Skenario Verifikasi
│   │   │   ├── students/page.tsx                  # Monitoring, Buka Pretest, Reset Password
│   │   │   └── exports/page.tsx                   # Export XLSX/CSV 4 Sheet Bab IV
│   │   └── api/
│   │       ├── auth/                              # register, login, logout, me
│   │       ├── assessments/                       # start, [sessionId]/save, [sessionId]/submit
│   │       ├── chapters/[code]/                   # confirm-material, start-quiz, start-formative
│   │       └── admin/                             # settings, materials, questions, fuzzy, students, exports
│   ├── components/
│   │   ├── ui/                                    # Komponen shadcn/ui
│   │   ├── assessment/                            # AssessmentRunner, QuestionNav, CountdownTimer
│   │   ├── material/                              # MaterialRenderer (Markdown+KaTeX), InteractivePractice
│   │   └── admin/                                 # FuzzyTraceTable, ExportButtons, QuestionEditor
│   └── lib/
│       ├── prisma.ts                              # Prisma Client Singleton
│       ├── auth.ts                                # Helper JWT (jose), cookie, bcryptjs, getCurrentUser()
│       ├── engine/                                # PURE TYPESCRIPT FUNCTIONS (Zero DB dependency)
│       │   ├── scoring.ts                         # Skor 0-100, EMA Mastery, Mastery Bab
│       │   ├── ranking.ts                         # Ranking Mastery & Tie-Breaker nomor bab
│       │   ├── burden.ts                          # Time Burden (clamp 2) & Error-Attempt Burden
│       │   ├── fuzzy-mamdani.ts                   # Fuzzifikasi, 27 aturan, Centroid 1.001 titik
│       │   ├── mastery-flow.ts                    # Cek ketuntasan (>=70), pilih indikator formatif
│       │   └── analytics.ts                       # Selisih skor, N-Gain individual & rata-rata, SD
│       └── services/                              # Orkestrasi Engine + Prisma Transaction
│           ├── assessment.service.ts              # Start, Auto-Save, Atomic Submit, Auto-Close
│           ├── learning-path.service.ts           # Generate rekomendasi Fuzzy & update progress
│           └── export.service.ts                  # Generator Workbook ExcelJS 4 Sheet
└── tests/
    └── engine/
        ├── scoring.test.ts                        # Verifikasi contoh Bab 1 (Tabel 3.11 & 3.15)
        ├── fuzzy-mamdani.test.ts                  # Verifikasi 8 skenario Tabel 3.8 (toleransi <= 0.01)
        ├── mastery-flow.test.ts                   # Uji ketuntasan, tie-breaker, batas 2 putaran
        └── analytics.test.ts                      # Uji N-Gain normal, negatif, dan pretest = 100
```

---

## 5. Desain Database, Integritas & *Constraints* (Prisma)

### 5.1 Konfigurasi Koneksi Supabase (`schema.prisma`)

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL") // Transaction Pooler port 6543 + ?pgbouncer=true
  directUrl = env("DIRECT_URL")   // Direct Connection port 5432 (khusus migrasi)
}
```

### 5.2 Format Penyimpanan Konten Materi (*Structured JSON*)

Kolom `contentJson` pada `SupportPackage` menyimpan struktur terstandar agar komponen `MaterialRenderer` dapat menampilkan kotak konsep, pseudocode, dan contoh bertahap secara konsisten:

```ts
type SupportPackageContent = {
  conceptSummary: string;           // Markdown + KaTeX
  sections: Array<{
    indicatorCode: string;          // e.g. "B1-I1"
    title: string;
    explanationMarkdown: string;    // Markdown + KaTeX
    pseudocode?: string;            // Ditampilkan di blok monospaced
    exampleCode: string;            // e.g. "B1-R-C1"
    exampleMarkdown: string;        // Contoh bertahap (termasuk tabel Markdown bila ada)
  }>;
  keyTakeawayTitle: string;         // Kotak penekanan di akhir paket
  keyTakeawayMarkdown: string;
  referenceNote: string;            // Rujukan RPS/slide
};
```

### 5.3 *Unique Constraints* & Indeks Kritis (Anti-Duplikasi & Performa)

Untuk menjamin integritas data saat 40+ mahasiswa mengakses bersamaan:

* `User`: `@unique` pada `email` dan `nim`.
* `IndicatorMastery`: `@@unique([userId, indicatorId])` — 1 baris status *mastery* terkini per mahasiswa per indikator.
* `ChapterProgress`: `@@unique([userId, chapterId])` — 1 baris status progres per mahasiswa per bab.
* `FuzzyRecommendationLog`: `@@unique([userId, chapterId])` — menjamin inferensi Fuzzy Mamdani dijalankan tepat **1 kali** sebelum mempelajari setiap bab prioritas.
* `AssessmentResponse`: `@@unique([sessionId, questionId])` — menjamin tidak ada duplikasi baris jawaban untuk butir yang sama dalam satu sesi.
* `AssessmentSession`: Indeks komposit `@@index([userId, assessmentType, chapterId, status])` untuk percepatan *query* status sesi aktif.

---

## 6. Arsitektur *Core Engine* (`src/lib/engine/`)

Seluruh modul di bawah ini berupa fungsi murni (*pure functions*) yang menerima objek data dan mengembalikan hasil perhitungan lengkap beserta jejak audit:

1. **`scoring.ts`**
   * `calculateScore(correctCount, totalCount)` $\rightarrow \frac{B}{N} \times 100$.
   * `updateIndicatorMasteryEMA(previousMastery, latestScore, prevWeight = 0.4, latestWeight = 0.6)`.
   * `calculateChapterMastery([m1, m2, m3])` $\rightarrow \frac{m_1 + m_2 + m_3}{3}$.
2. **`burden.ts`**
   * `calculateTimeBurden(actualSec, referenceSec)`: mengembalikan `{ tbActual, tbClamped: Math.min(tbActual, 2), isValid }`.
   * `calculateErrorAttemptBurden({ kiErrors, kiTotal, ppErrors, ppTotal, completedRounds, maxRounds = 2 })`: menghitung $CE_n$, $PE_n$, $AT_n$, dan rata-rata komponen tersedia $EAB_c$.
3. **`fuzzy-mamdani.ts`**
   * `evaluateMembership(x, shape, params)`: mendukung `left_shoulder`, `triangle`, dan `right_shoulder`.
   * `runFuzzyMamdani(inputs, configVersion)`:
     * Melakukan fuzzifikasi $M_c$, $TB_{\text{clamped}}$, $EAB_c$.
     * Mengevaluasi seluruh 27 aturan (`R01–R27`) dengan operator `MIN` ($\alpha_r$).
     * Melakukan agregasi `MAX` pada **1.001 titik diskret** ($z_k = 0{,}0,\ 0{,}1,\ \dots,\ 100{,}0$).
     * Menghitung centroid $z^* = \frac{\sum z_k \mu_{\text{gab}}(z_k)}{\sum \mu_{\text{gab}}(z_k)}$.
     * Memetakan paket berdasarkan $z^*$ **sebelum pembulatan** ($< 35$ `REMEDIAL`, $35 \le z^* < 65$ `REINFORCEMENT`, $\ge 65$ `ADVANCE`).
     * Mengembalikan objek `trace` lengkap (derajat keanggotaan, aturan aktif, nilai centroid presisi penuh, dan status `VALID` / `NO_ACTIVE_RULE`) yang langsung dipakai baik oleh layanan pembelajaran maupun halaman **Simulator Fuzzy Admin**.
4. **`ranking.ts` & `mastery-flow.ts`**
   * `selectPriorityChapter(chaptersProgress)`: memfilter bab belum berakhir, mengurutkan berdasarkan `masteryValue ASC`, lalu `chapterNumber ASC`.
   * `evaluateChapterCompletion(quizCompleted, chapterMastery, indicatorMasteries, threshold = 70)`.
   * `selectFormativeTarget(indicators, threshold = 70)`: memilih indikator $< 70$ dengan `masteryValue ASC`, lalu `orderIndex ASC`.
5. **`analytics.ts`**
   * `calculateNGain(pretest, posttest)`: mengembalikan `null` (`UNDEFINED`) jika $X_j = 100$, selain itu $\frac{Y_j - X_j}{100 - X_j}$ (mempertahankan nilai negatif).
   * `calculateDescriptiveStats(values)`: menghitung `n`, `min`, `max`, `mean`, dan `sampleSD`.

---

## 7. *State Machine* Asesmen, Timer & Proteksi Konkurensi

### 7.1 Siklus Hidup Sesi Asesmen (`AssessmentSession.status`)

```text
[START] ---> IN_PROGRESS
                 |
                 +---> (Submit manual, semua soal terjawab) ----------> SUBMITTED
                 |
                 +---> (Timer habis pada Pretest, soal belum lengkap) -> TIMEOUT_INCOMPLETE
                 |        |
                 |        +--> (Admin klik "Buka Kembali Pretest") ----> IN_PROGRESS (expiresAt baru)
                 |
                 +---> (Timer habis pada Kuis/Formatif/Posttest) ------> SUBMITTED (auto-submit)
                 |
                 +---> (Admin klik "Tutup Tahap Belajar") -------------> AUTO_SUBMITTED_PHASE_CLOSED
```

### 7.2 Mekanisme Pencatatan Durasi & *Smart Auto-Save*

1. **Hard Timer Sesi:** Saat sesi dimulai, server menetapkan `expiresAt = now + configuredTimerSec`. Klien menampilkan *countdown* berdasarkan selisih `expiresAt - serverTime`.
2. **Durasi Per Butir (`durationSec`):**
   * Di browser, *stopwatch* lokal mencatat detik aktif pada nomor soal yang sedang dibuka.
   * Memanfaatkan **Page Visibility API** (`visibilitychange`): saat `document.hidden === true` (tab berpindah/minimize), *stopwatch* butir berhenti sementara dan langsung mengirim delta durasi terakhir via `navigator.sendBeacon('/api/assessments/[sessionId]/save', payload)`.
3. **Pengiriman *Auto-Save* Hemat Database:**
   * `PATCH /api/assessments/[sessionId]/save` hanya dipanggil saat mahasiswa **memilih opsi A–D**, **berpindah nomor soal**, atau **cadangan tiap 30 detik** jika terdapat perubahan belum tersimpan (*dirty state*).
   * Di server, `durationSec` diakumulasikan secara aman dan `openedAt` dicatat untuk validasi kelengkapan $TB$.

### 7.3 Proteksi *Race Condition* & *Double Submit*

Saat `POST /api/assessments/[sessionId]/submit` dipanggil (baik manual maupun *auto-submit* di detik `00:00`):

1. Seluruh proses dibungkus dalam `prisma.$transaction(async (tx) => { ... })`.
2. Langkah pertama adalah ***atomic conditional update***:

   ```ts
   const updated = await tx.assessmentSession.updateMany({
     where: { id: sessionId, userId, status: 'IN_PROGRESS' },
     data: { status: targetStatus, submittedAt: now },
   });
   if (updated.count === 0) {
     // Sesi sudah pernah disubmit oleh request paralel sebelumnya -> kembalikan hasil tersimpan secara idempoten
     return getExistingSessionResult(tx, sessionId);
   }
   ```
3. Hanya *request* yang berhasil mengubah status dari `IN_PROGRESS` yang boleh menjalankan pembaruan `IndicatorMastery`, `ChapterProgress`, `MasteryHistory`, dan `FuzzyRecommendationLog`.

---

## 8. Kontrak API Utama (REST `/api/*` + Zod)

Seluruh endpoint memvalidasi *session cookie* JWT dan mengembalikan respons JSON standar `{ data, error? }`.

### 8.1 Autentikasi (`/api/auth/*`)

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registrasi mahasiswa (Nama, NIM, Kelas, Email, Password, wajib `consentAccepted: true`). |
| `POST` | `/api/auth/login` | Verifikasi `bcryptjs`, terbitkan JWT (`jose`) ke `HttpOnly` cookie. |
| `POST` | `/api/auth/logout` | Hapus *session cookie*. |
| `GET` | `/api/auth/me` | Ambil profil user aktif & peran. |

### 8.2 Mahasiswa — Pembelajaran & Asesmen

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `POST` | `/api/assessments/start` | Mulai/lanjutkan sesi (`PRETEST`, `QUIZ`, `FORMATIVE`, `POSTTEST`). Mengembalikan daftar soal (tanpa kunci/pembahasan), jawaban tersimpan, dan `expiresAt`. |
| `PATCH` | `/api/assessments/[sessionId]/save` | *Smart auto-save* jawaban dan akumulasi `durationSec` per butir. |
| `POST` | `/api/assessments/[sessionId]/submit` | *Atomic submit* sesi: hitung skor, update EMA mastery, cek ketuntasan / siapkan formatif / jalankan Fuzzy Mamdani untuk bab prioritas. |
| `POST` | `/api/chapters/[code]/confirm-material` | Mencatat `materialConfirmedAt` pada `ChapterProgress` agar tombol Mulai Kuis aktif. |

### 8.3 Admin & Perangkat Riset (`/api/admin/*`, khusus `role === 'ADMIN'`)

| Method | Endpoint | Fungsi |
| :--- | :--- | :--- |
| `GET/PATCH` | `/api/admin/settings` | Baca/ubah *hard timer* per asesmen. |
| `POST` | `/api/admin/phase/close-learning` | Tutup tahap belajar global: *auto-submit* sesi Kuis/Formatif aktif, tandai bab belum berakhir menjadi `BELUM_SELESAI`, buka akses Posttest global. |
| `GET/POST/PATCH` | `/api/admin/materials` | CRUD bab, indikator, 18 paket bantuan (`contentJson`), dan 54 latihan mandiri. |
| `GET/POST/PATCH` | `/api/admin/questions` | CRUD bank soal (edit substansial otomatis membuat `QuestionVersion` baru & menaikkan nomor versi) + update `expertStatus` massal/satuan. |
| `GET/POST` | `/api/admin/fuzzy-config` | Lihat versi konfigurasi Fuzzy & buat versi baru (*immutable*) lalu aktifkan. |
| `POST` | `/api/admin/fuzzy-simulator` | Jalankan `runFuzzyMamdani()` pada input tunggal atau batch CSV untuk verifikasi ahli. |
| `POST` | `/api/admin/students/[id]/reopen-pretest` | Membuka kembali sesi Pretest berstatus `TIMEOUT_INCOMPLETE` dengan `expiresAt` baru. |
| `POST` | `/api/admin/students/[id]/reset-password` | Reset password mahasiswa secara manual oleh Admin. |
| `GET` | `/api/admin/exports/research` | Unduh file `.xlsx` (4 sheet via `exceljs`) atau `.csv` untuk analisis Bab IV. |

---

## 9. Keamanan & Perlindungan Integritas Riset

1. **Middleware Route Protection (`src/middleware.ts`):**
   * Rute `/admin/*` dan `/api/admin/*` memblokir semua *request* tanpa JWT valid ber-`role: 'ADMIN'`.
   * Rute `/dashboard`, `/assessments/*`, `/chapters/*`, `/results` mewajibkan JWT valid.
2. **Anti-Kebocoran Kunci Asesmen:** DTO respons API untuk soal `PRETEST`, `QUIZ`, `FORMATIVE`, dan `POSTTEST` secara eksplisit membuang field `correctOption` dan `explanation` sebelum dikirim ke klien. Kunci & pembahasan hanya dikirim untuk tabel `PracticeExercise` (latihan mandiri di Materi Bantuan).
3. **Password & Cookie:** Hash memakai `bcryptjs` (cost factor `10`); cookie diset `HttpOnly`, `SameSite=Lax`, `Secure` (di produksi), dan masa berlaku 7 hari.

---

## 10. Strategi Pengujian (*Testing*) & Verifikasi

Pengujian dilakukan menggunakan **Vitest** (`npm run test`) pada modul `src/lib/engine/`:

1. **Verifikasi Contoh Bab III (`scoring.test.ts`):** Memastikan contoh Bab 1 pada Tabel 3.11 & Tabel 3.15 ($M=50,\ TB=1{,}50,\ EAB=33{,}33$; update EMA pasca-kuis & pasca-formatif putaran 1–2) menghasilkan angka tepat sama.
2. **Verifikasi 8 Skenario Fuzzy Mamdani (`fuzzy-mamdani.test.ts`):** Menguji 3 skenario representatif (*Remedial*, *Reinforcement*, *Advance*), 4 skenario di kedua sisi batas $35$ dan $65$, serta 1 skenario tumpang tindih multi-aturan (Tabel 3.8) dengan batas toleransi $\le 0{,}01$ terhadap perhitungan manual.
3. **Uji Kasus Batas (`mastery-flow.test.ts` & `analytics.test.ts`):** *Tie-breaker* nomor bab & urutan indikator, *clamping* $TB > 2$, batas maksimal 2 putaran formatif, `N-Gain` bernilai negatif, dan `N-Gain` tidak terdefinisi pada skor Pretest $100$.

---

## 11. Strategi *Deployment* & Operasional Uji Coba

### Variabel Lingkungan (`.env`)

```env
DATABASE_URL="postgresql://postgres.[ref]:[pass]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[ref]:[pass]@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres"
AUTH_SECRET="<random-32-byte-hex>"
NODE_ENV="production"
```

### Checklist Operasional Sebelum & Sesudah Pertemuan Kelas (40+ Mahasiswa)

1. **Konfigurasi Region:** Pastikan Vercel Serverless Region = `sin1` (Singapore) dan Supabase Project Region = `ap-southeast-1` (Singapore).
2. **H-1 Pertemuan:** Akses aplikasi dan lakukan 1 kali login uji coba untuk memastikan database Supabase Free Tier dalam kondisi aktif (mencegah *auto-pause* 7 hari).
3. **Pasca-Pertemuan:** Segera unduh *backup* lengkap melalui `/admin/exports` (XLSX 4 Sheet) sebagai arsip data penelitian lokal.