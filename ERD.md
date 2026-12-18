# Entity Relationship Diagram (ERD)

**Nama Proyek:** Website Pembelajaran Kompleksitas Algoritma Berbasis *Personalized Learning Path* Menggunakan Fuzzy Mamdani\
**Database Engine:** PostgreSQL (Supabase `ap-southeast-1`) via Prisma ORM\
**Versi:** 1.0\
**Acuan Utama:** `PRD.md` v1.0 & `ARCHITECTURE.md` v1.0

---

## 1. Diagram Relasi Entitas (Mermaid ERD)

```mermaid
erDiagram
    User ||--o{ AssessmentSession : "takes"
    User ||--o{ IndicatorMastery : "has"
    User ||--o{ ChapterProgress : "tracks"
    User ||--o{ MasteryHistory : "records"
    User ||--o{ FuzzyRecommendationLog : "receives"
    User ||--o{ SystemSetting : "updates"

    Chapter ||--|{ Indicator : "contains_3"
    Chapter ||--|{ SupportPackage : "has_3_packages"
    Chapter ||--o{ Question : "scoped_to"
    Chapter ||--o{ AssessmentSession : "optional_scope"
    Chapter ||--o{ ChapterProgress : "tracked_in"
    Chapter ||--o{ MasteryHistory : "logged_in"
    Chapter ||--o{ FuzzyRecommendationLog : "evaluated_for"

    Indicator ||--o{ PracticeExercise : "practiced_by"
    Indicator ||--o{ Question : "measured_by"
    Indicator ||--o{ AssessmentSession : "formative_target"
    Indicator ||--o{ IndicatorMastery : "mastered_in"
    Indicator ||--o{ MasteryHistory : "logged_in"

    SupportPackage ||--|{ PracticeExercise : "includes_3"

    Question ||--|{ QuestionVersion : "snapshots"
    Question ||--o{ AssessmentResponse : "answered_in"
    QuestionVersion ||--o{ AssessmentResponse : "frozen_version"

    AssessmentSession ||--o{ AssessmentResponse : "contains"
    AssessmentSession ||--o{ MasteryHistory : "triggers"
    AssessmentSession ||--o{ FuzzyRecommendationLog : "source_data"

    FuzzyConfigVersion ||--o{ FuzzyRecommendationLog : "used_by"

    User {
        string id PK "CUID/UUID"
        string name
        string nim UK
        string className "Kelas A / Kelas B"
        string email UK
        string passwordHash
        Role role "STUDENT | ADMIN"
        datetime consentAcceptedAt
        string fieldNotes "nullable"
        datetime createdAt
        datetime updatedAt
    }

    SystemSetting {
        int id PK "singleton id = 1"
        boolean learningPhaseClosed
        boolean posttestGlobalOpen
        int pretestTimerSec
        int quizTimerSec
        int formativeTimerSec
        int posttestTimerSec
        string updatedById FK "nullable"
        datetime updatedAt
    }

    Chapter {
        string id PK
        int number UK "1..6"
        string code UK "B1..B6"
        string title
        string conceptSummary
    }

    Indicator {
        string id PK
        string chapterId FK
        string code UK "B1-I1..B6-I3"
        int orderIndex "1..3"
        string subchapter
        string description
        string rpsMeeting
    }

    SupportPackage {
        string id PK
        string chapterId FK
        string code UK "B1-R, B1-N, B1-A"
        PackageType packageType "REMEDIAL | REINFORCEMENT | ADVANCE"
        json contentJson
        datetime updatedAt
    }

    PracticeExercise {
        string id PK
        string packageId FK
        string indicatorId FK
        string code UK "B1-R-L1..B6-A-L3"
        int orderIndex "1..3"
        string questionText
        json optionsJson "A, B, C, D"
        string correctOption
        string explanation
        string feedback "nullable"
    }

    Question {
        string id PK
        string code UK "P-B1-01, K-B1-01, dst"
        AssessmentType assessmentType
        string chapterId FK
        string indicatorId FK
        QuestionCategory category
        Difficulty difficulty
        int referenceTimeSec "35 | 50 | 70"
        int fixedPosition "1..6"
        int formativePacket "nullable: 1 | 2"
        ExpertStatus expertStatus "DRAF | LAYAK | REVISI"
        string currentVersion "1.0, 1.1, dst"
        datetime createdAt
        datetime updatedAt
    }

    QuestionVersion {
        string id PK
        string questionId FK
        string version
        string questionText
        json optionsJson "A, B, C, D"
        string correctOption
        string explanation
        string changeNote "nullable"
        datetime createdAt
    }

    AssessmentSession {
        string id PK
        string userId FK
        AssessmentType assessmentType
        string chapterId FK "nullable"
        string targetIndicatorId FK "nullable"
        int formativeRound "nullable: 1 | 2"
        int formativePacket "nullable: 1 | 2"
        SessionStatus status
        datetime startedAt
        datetime expiresAt
        datetime submittedAt "nullable"
        float score "nullable (0..100)"
        int correctCount "nullable"
        int totalQuestions
    }

    AssessmentResponse {
        string id PK
        string sessionId FK
        string questionId FK
        string questionVersionId FK
        string selectedOption "nullable: A|B|C|D"
        boolean isCorrect "nullable"
        int durationSec "akumulatif detik"
        datetime openedAt "nullable"
        datetime lastUpdatedAt
    }

    IndicatorMastery {
        string id PK
        string userId FK
        string indicatorId FK
        float masteryValue "0..100"
        datetime updatedAt
    }

    ChapterProgress {
        string id PK
        string userId FK
        string chapterId FK
        float masteryValue "0..100"
        boolean quizCompleted
        int formativeRoundsCompleted "0..2"
        ChapterStatus status
        datetime materialConfirmedAt "nullable"
        PackageType recommendedPackageType "nullable"
        datetime updatedAt
    }

    MasteryHistory {
        string id PK
        string userId FK
        string chapterId FK
        string indicatorId FK "nullable"
        string sourceSessionId FK
        MasteryStage stage
        float previousValue "nullable"
        float newValue
        datetime createdAt
    }

    FuzzyConfigVersion {
        string id PK
        string version UK "v1.0, v1.1, dst"
        boolean isActive
        json membershipParamsJson
        json rulesJson "27 rules R01-R27"
        json thresholdsJson "35, 65, T=70"
        json emaWeightsJson "0.4, 0.6"
        string description "nullable"
        datetime createdAt
    }

    FuzzyRecommendationLog {
        string id PK
        string userId FK
        string chapterId FK
        string sourceSessionId FK
        string configVersionId FK
        float masteryInput
        float tbActual
        float tbClamped
        float ceErrorPct "nullable"
        float peErrorPct "nullable"
        float atBurden
        float eabInput
        float centroidOutput "nullable"
        PackageType recommendedPackage "nullable"
        FuzzyLogStatus status
        json traceJson
        datetime createdAt
    }
```

---

## 2. Daftar Enum Database

| Enum | Nilai | Penggunaan |
| :--- | :--- | :--- |
| `Role` | `STUDENT`, `ADMIN` | Hak akses pengguna pada `User`. |
| `PackageType` | `REMEDIAL`, `REINFORCEMENT`, `ADVANCE` | Jenis paket bantuan pada `SupportPackage`, `ChapterProgress`, dan `FuzzyRecommendationLog`. |
| `AssessmentType` | `PRETEST`, `QUIZ`, `FORMATIVE`, `POSTTEST` | Jenis asesmen pada `Question` dan `AssessmentSession`. |
| `QuestionCategory` | `KONSEP_INTERPRETASI`, `PROSEDUR_PERHITUNGAN` | Kategori soal dominan untuk perhitungan $CE_n$, $PE_n$, dan $EAB_c$. |
| `Difficulty` | `MUDAH`, `SEDANG`, `SULIT` | Tingkat kesulitan butir soal (waktu acuan $35$, $50$, $70$ detik). |
| `ExpertStatus` | `DRAF`, `LAYAK`, `REVISI` | Status penelaahan dosen ahli pada `Question`. |
| `SessionStatus` | `IN_PROGRESS`, `SUBMITTED`, `TIMEOUT_INCOMPLETE`, `AUTO_SUBMITTED_PHASE_CLOSED` | Siklus hidup pengerjaan pada `AssessmentSession`. |
| `ChapterStatus` | `MENUNGGU`, `PRIORITAS`, `SEDANG_DIPELAJARI`, `TUNTAS`, `SELESAI_PERLU_PENGUATAN`, `BELUM_SELESAI` | Status bab pada jalur belajar mahasiswa (`ChapterProgress`). |
| `MasteryStage` | `PRETEST`, `QUIZ`, `FORMATIVE_1`, `FORMATIVE_2` | Penanda tahap pembaruan pada `MasteryHistory`. |
| `FuzzyLogStatus` | `VALID`, `BELUM_TERSEDIA`, `NO_ACTIVE_RULE` | Status kelengkapan & validitas hasil inferensi pada `FuzzyRecommendationLog`. |

---

## 3. Kamus Data Ringkas & Aturan Integritas

### 3.1 Kelompok Pengguna & Pengaturan

* **`User`:** Menyimpan identitas mahasiswa & admin. `id` digunakan sebagai kunci utama untuk memasangkan skor Pretest dan Posttest pada analisis *N-Gain*. `consentAcceptedAt` wajib terisi untuk peran `STUDENT`.
* **`SystemSetting`:** Tabel *singleton* (`id = 1`) untuk menyimpan *hard timer* per jenis asesmen dan sakelar global `learningPhaseClosed` / `posttestGlobalOpen`.

### 3.2 Kelompok Kurikulum & Materi Bantuan

* **`Chapter` & `Indicator`:** Memetakan 6 bab (`B1`–`B6`) dan 18 indikator (`B1-I1`–`B6-I3`). Kolom `orderIndex` (`1..3`) pada `Indicator` menjadi acuan *tie-breaker* pemilihan indikator formatif.
* **`SupportPackage` & `PracticeExercise`:** Menyimpan 18 paket bantuan (`contentJson` berformat terstruktur dengan dukungan Markdown/KaTeX) dan 54 latihan mandiri (`B1-R-L1`–`B6-A-L3`). Tabel `PracticeExercise` terisolasi penuh dari tabel `AssessmentSession` agar tidak pernah memengaruhi *mastery*.

### 3.3 Kelompok Bank Soal & *Versioning*

* **`Question` & `QuestionVersion`:** Memisahkan metadata struktural butir (`Question`) dari isi teks/opsi/kunci (`QuestionVersion`). Saat Admin merevisi teks atau kunci soal, sistem membuat baris `QuestionVersion` baru dan memperbarui `Question.currentVersion`. Dengan demikian, `AssessmentResponse` mahasiswa lama tetap menunjuk ke `questionVersionId` yang benar-benar mereka kerjakan.

### 3.4 Kelompok Sesi Asesmen & Respons

* **`AssessmentSession`:** Mencatat sesi pengerjaan. Pada `PRETEST` dan `POSTTEST`, `chapterId` dan `targetIndicatorId` bernilai `NULL`. Pada `QUIZ`, `chapterId` terisi. Pada `FORMATIVE`, `chapterId`, `targetIndicatorId`, `formativeRound` (`1` atau `2`), dan `formativePacket` (`1` atau `2`) terisi.
* **`AssessmentResponse`:** Mencatat jawaban dan durasi akumulatif (`durationSec`) per butir. Kolom `openedAt` digunakan untuk memverifikasi kelengkapan data *Time Burden* ($TB_c$) — butir yang belum pernah dibuka saat waktu habis memiliki `openedAt = NULL`.

### 3.5 Kelompok *Learner Model* & Audit Fuzzy Mamdani

* **`IndicatorMastery` & `ChapterProgress`:** Menyimpan *state* terkini untuk performa *query* cepat pada Dashboard Jalur Belajar.
* **`MasteryHistory`:** Tabel *append-only* yang mencatat setiap perubahan nilai *mastery* (indikator maupun bab) dari tahap `PRETEST` $\rightarrow$ `QUIZ` $\rightarrow$ `FORMATIVE_1` $\rightarrow$ `FORMATIVE_2` untuk kebutuhan Sheet 2 Export Bab IV.
* **`FuzzyConfigVersion`:** Menyimpan konfigurasi parameter fungsi keanggotaan, 27 aturan `R01–R27`, ambang batas (`35`, `65`, `70`), dan bobot EMA (`0,4`, `0,6`) secara *immutable*. Hanya satu versi yang memiliki `isActive = true` pada satu waktu.
* **`FuzzyRecommendationLog`:** Mencatat seluruh masukan ($M_c$, $TB_{\text{aktual}}$, $TB_{\text{clamped}}$, $CE_n$, $PE_n$, $AT_n$, $EAB_c$), keluaran centroid presisi penuh ($z^*$), paket terpilih, serta `traceJson` (derajat keanggotaan & daftar aturan aktif) yang terikat pada `configVersionId`.

---

## 4. *Unique Constraints* & Indeks Kritis

Untuk mencegah duplikasi data saat 40+ mahasiswa mengakses bersamaan dan menjaga kecepatan *query* pada Supabase:

| Tabel | Constraint / Index | Tujuan |
| :--- | :--- | :--- |
| `User` | `UNIQUE(email)`, `UNIQUE(nim)` | Mencegah pendaftaran ganda. |
| `Chapter` | `UNIQUE(number)`, `UNIQUE(code)` | Identitas unik 6 bab (`1..6`, `B1..B6`). |
| `Indicator` | `UNIQUE(code)`, `UNIQUE(chapterId, orderIndex)` | Menjamin tepat 3 indikator terurut per bab. |
| `SupportPackage` | `UNIQUE(code)`, `UNIQUE(chapterId, packageType)` | Menjamin tepat 1 paket Remedial, Reinforcement, dan Advance per bab. |
| `QuestionVersion` | `UNIQUE(questionId, version)` | Mencegah nomor versi ganda pada satu butir soal. |
| `AssessmentResponse` | `UNIQUE(sessionId, questionId)` | Mencegah duplikasi baris jawaban per butir dalam satu sesi (mendukung `upsert` saat *auto-save*). |
| `IndicatorMastery` | `UNIQUE(userId, indicatorId)` | Tepat 1 baris *mastery* terkini per mahasiswa per indikator. |
| `ChapterProgress` | `UNIQUE(userId, chapterId)` | Tepat 1 baris status progres per mahasiswa per bab. |
| `FuzzyRecommendationLog` | `UNIQUE(userId, chapterId)` | Menjamin inferensi Fuzzy Mamdani dijalankan tepat **1 kali** sebelum mempelajari setiap bab prioritas. |
| `AssessmentSession` | `INDEX(userId, assessmentType, chapterId, status)` | Mempercepat pencarian sesi aktif & pengecekan riwayat putaran formatif. |
| `MasteryHistory` | `INDEX(userId, chapterId, createdAt)` | Mempercepat penarikan kronologi *mastery* saat export Excel Bab IV. |

---

## 5. Alur Relasi Data Antar-Tahap

1. **Pasca-Pretest (`AssessmentSession[PRETEST]` $\rightarrow$ `SUBMITTED`):**
   * Membaca 36 baris `AssessmentResponse` $\rightarrow$ mengelompokkan per `Indicator` dan `Chapter`.
   * Mengisi 18 baris `IndicatorMastery`, 6 baris `ChapterProgress`, dan mencatat log awal di `MasteryHistory` (`stage = PRETEST`).
   * Memilih 1 `ChapterProgress` dengan `masteryValue` terendah (*tie-breaker* `Chapter.number ASC`) $\rightarrow$ set `status = PRIORITAS`.
2. **Pembukaan Bab Prioritas (Inferensi Fuzzy Mamdani):**
   * Mengambil data `AssessmentResponse` dari sesi `PRETEST` khusus bab tersebut + `FuzzyConfigVersion` aktif.
   * Menyimpan 1 baris `FuzzyRecommendationLog` dan memperbarui `ChapterProgress.recommendedPackageType`.
3. **Pasca-Kuis Bab (`AssessmentSession[QUIZ]` $\rightarrow$ `SUBMITTED`):**
   * Memperbarui 3 baris `IndicatorMastery` (EMA $0{,}4 / 0{,}6$) & `ChapterProgress.masteryValue`, lalu mencatat di `MasteryHistory` (`stage = QUIZ`).
   * Jika tuntas ($\ge 70$ pada bab & seluruh indikator) $\rightarrow$ `ChapterProgress.status = TUNTAS`, lalu sistem memilih bab prioritas berikutnya.
   * Jika belum tuntas $\rightarrow$ memilih indikator terendah untuk membuka `AssessmentSession[FORMATIVE]` (`formativeRound = 1`, `formativePacket = 1`).
4. **Pasca-Formatif Adaptif (`AssessmentSession[FORMATIVE]` $\rightarrow$ `SUBMITTED`):**
   * Memperbarui **1 baris** `IndicatorMastery` (indikator sasaran), menghitung ulang `ChapterProgress.masteryValue`, menambah `formativeRoundsCompleted`, dan mencatat di `MasteryHistory` (`FORMATIVE_1` / `FORMATIVE_2`).
   * Jika belum tuntas setelah 2 putaran $\rightarrow$ `ChapterProgress.status = SELESAI_PERLU_PENGUATAN`.
5. **Pasca-Posttest (`AssessmentSession[POSTTEST]` $\rightarrow$ `SUBMITTED`):**
   * Hanya menyimpan `score`, `correctCount`, dan 36 `AssessmentResponse` tanpa mengubah `IndicatorMastery`, `ChapterProgress`, maupun `FuzzyRecommendationLog`.