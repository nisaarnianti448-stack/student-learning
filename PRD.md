# Product Requirements Document (PRD)

**Nama Produk:** Website Pembelajaran Kompleksitas Algoritma Berbasis *Personalized Learning Path* Menggunakan Fuzzy Mamdani\
**Versi Dokumen:** 1.0 (Finalisasi Spesifikasi Implementasi)\
**Metodologi Penelitian:** *Design Science Research Methodology* (DSRM) — *One-Group Pretest-Posttest*\
**Tech Stack & Infrastruktur:** Next.js (App Router, TypeScript), Prisma ORM, PostgreSQL (Supabase `ap-southeast-1`), Hosting Vercel (`sin1`)\
**Target Pengguna:** Mahasiswa Semester 4 Prodi Teknik Informatika UIN Maulana Malik Ibrahim Malang ($\pm 50$ mahasiswa dari 2 kelas) & Admin/Peneliti (1 dosen pengampu sebagai validator ahli)

---

## 1. Latar Belakang & Tujuan Produk

Website ini dirancang untuk membantu mahasiswa mengatasi miskonsepsi dan kesulitan dalam memahami efisiensi serta analisis kompleksitas algoritma melalui jalur pembelajaran yang dipersonalisasi. Alih-alih hanya menampilkan nilai akhir, sistem memodelkan penguasaan pada tingkat **indikator** dan menghubungkan tiga keputusan adaptif secara terpadu:

1. **Prioritas Bab (*Ranking Mastery*):** Mengurutkan bab yang memenuhi syarat dari nilai *mastery* terendah tanpa *prerequisite graph*.
2. **Rekomendasi Paket Bantuan (Fuzzy Mamdani):** Memilih satu paket bantuan (*Remedial*, *Reinforcement*, atau *Advance*) sebelum mahasiswa mempelajari bab prioritas berdasarkan *Mastery*, *Time Burden*, dan *Error-Attempt Burden*.
3. **Asesmen Formatif Adaptif:** Menyajikan latihan evaluasi terarah pada indikator yang masih di bawah ambang ketuntasan pasca-kuis (maksimal 2 putaran per bab), sekaligus memperbarui *learner model* secara dinamis.
4. **Auditabilitas Riset:** Merekam seluruh aktivitas, versi butir soal, versi parameter/aturan fuzzy, dan durasi pengerjaan per butir untuk mendukung verifikasi perhitungan manual (toleransi $\le 0{,}01$), uji kesesuaian rekomendasi dengan dosen ahli, serta analisis perubahan hasil belajar (*N-Gain*).

---

## 2. Peran Pengguna & Hak Akses

| Peran | Kode Role | Akses & Tanggung Jawab Utama |
| :--- | :--- | :--- |
| **Mahasiswa** | `STUDENT` | Registrasi (memilih Kelas & menyetujui *informed consent*), masuk akun, mengerjakan Pretest (36 soal), mengikuti jalur belajar adaptif pada 6 bab (Materi Bantuan + latihan mandiri interaktif opsional, Kuis Bab 6 soal, Formatif Adaptif 5 soal bila perlu), mengerjakan Posttest (36 soal), dan melihat halaman Hasil Belajar. |
| **Admin / Peneliti** | `ADMIN` | CRUD materi & 18 paket bantuan, CRUD bank soal (288+ butir) dengan *auto-versioning* dan manajemen `Status ahli`, melihat/mengelola versi konfigurasi Fuzzy Mamdani, mengatur *hard timer* asesmen & sakelar fase pembelajaran (tutup tahap belajar / buka posttest), kontrol sesi mahasiswa (buka kembali Pretest, reset password, pantau progres), menjalankan Simulator/Verifikator Fuzzy Mamdani, serta mengekspor data penelitian (CSV/XLSX). |

---

## 3. Struktur Konten & Bank Soal

### 3.1 Cakupan Materi (6 Bab, 18 Indikator, 18 Paket Bantuan)

Seluruh konten mengacu pada RPS mata kuliah Kompleksitas Algoritma dan dokumen bahan ajar 40 halaman (`Materi Kompleksitas Algoritma_40 Halaman.pdf`).

| Bab | Nama Bab | Kode Indikator | Paket Bantuan | Latihan Mandiri |
| :--- | :--- | :--- | :--- | :--- |
| **1** | Dasar Analisis Kompleksitas Algoritma | `B1-I1`, `B1-I2`, `B1-I3` | `B1-R`, `B1-N`, `B1-A` | 9 soal (3/paket) |
| **2** | Pertumbuhan Fungsi dan Notasi Asimtotik | `B2-I1`, `B2-I2`, `B2-I3` | `B2-R`, `B2-N`, `B2-A` | 9 soal (3/paket) |
| **3** | Analisis Algoritma Iteratif | `B3-I1`, `B3-I2`, `B3-I3` | `B3-R`, `B3-N`, `B3-A` | 9 soal (3/paket) |
| **4** | Analisis Algoritma Rekursif | `B4-I1`, `B4-I2`, `B4-I3` | `B4-R`, `B4-N`, `B4-A` | 9 soal (3/paket) |
| **5** | Kompleksitas Pencarian Linear | `B5-I1`, `B5-I2`, `B5-I3` | `B5-R`, `B5-N`, `B5-A` | 9 soal (3/paket) |
| **6** | Kompleksitas Algoritma Pengurutan | `B6-I1`, `B6-I2`, `B6-I3` | `B6-R`, `B6-N`, `B6-A` | 9 soal (3/paket) |

* **Isi Tiap Paket Bantuan:** Dasar konsep bab, penjelasan materi untuk 3 indikator, 3 contoh pengerjaan bertahap (`C1–C3`), pseudocode/tabel/rumus, kotak catatan penekanan, serta 3 soal latihan PG A–D (`L1–L3`) lengkap dengan kunci, pembahasan, dan umpan balik khusus paket Remedial.
* **Pemisahan Latihan Mandiri:** Jawaban latihan mandiri pada Materi Bantuan **tidak pernah** mengubah nilai *mastery*, *Time Burden*, *Error-Attempt Burden*, maupun status ketuntasan bab.

### 3.2 Struktur Bank Soal Asesmen (288 Butir)

Seluruh asesmen berbentuk pilihan ganda (A–D) yang bersumber dari workbook `Kisi-Kisi dan Bank Soal Kompleksitas Algoritma_Revisi.xlsx`:

| Jenis Asesmen | Total Soal | Komposisi & Aturan | Waktu Acuan | Default *Hard Timer* (Configurable Admin) |
| :--- | :--- | :--- | :--- | :--- |
| **Pretest** | 36 (6/bab) | 2/indikator; 2 Mudah ($35$ dtk), 2 Sedang ($50$ dtk), 2 Sulit ($70$ dtk) per bab | $310$ dtk/bab ($31$ menit total) | $60$ menit ($\approx 1{,}94\times$ acuan) |
| **Kuis Bab** | 36 (6/bab) | 2/indikator; komposisi kesulitan 2–2–2 per bab | $310$ dtk ($5$ mnt $10$ dtk) | $10$ menit ($\approx 1{,}94\times$ acuan) |
| **Formatif Adaptif** | 180 (10/indikator) | 2 paket (`Paket 1` & `Paket 2`) $\times$ 5 soal per indikator; setiap paket memuat minimal 1 soal `Konsep/Interpretasi` dan 1 soal `Prosedur/Perhitungan` | Jumlah waktu acuan 5 butir terpilih | $10$ menit (atau $2\times$ waktu acuan paket) |
| **Posttest** | 36 (6/bab) | Sebanding per posisi dengan Pretest; komposisi 2–2–2 per bab | $310$ dtk/bab ($31$ menit total) | $60$ menit ($\approx 1{,}94\times$ acuan) |

* **Urutan Soal & Opsi:** Urutan soal ditampilkan **tetap** sesuai `Posisi asesmen tetap` (dikelompokkan urut Bab 1 $\rightarrow$ Bab 6 pada Pretest/Posttest) dan pilihan jawaban A–D **tidak diacak** agar audit log respons terhadap kisi-kisi Excel tetap presisi.
* **Kategori Soal:** Setiap butir memiliki tepat satu kategori dominan (`Konsep/Interpretasi` atau `Prosedur/Perhitungan`) untuk perhitungan *Error-Attempt Burden*.
* **Metadata Audit Butir:** Setiap butir menyimpan `questionCode` (mis. `P-B1-01`), `version` (mis. `1.0`, `1.1`, `1.2`, `1.3`), dan `expertStatus` (`DRAF`, `LAYAK`, `REVISI`).

---

## 4. Aturan Bisnis & Spesifikasi Algoritma Inti

### 4.1 Perhitungan Skor & Pembaruan *Mastery* (EMA)

* **Skor Asesmen (skala $0$–$100$):**

  $$
  S = \frac{B}{N} \times 100, \quad N > 0
  $$

  dengan $B$ = jumlah jawaban benar dan $N$ = jumlah soal berbobot sama pada cakupan terkait.
* **Mastery Awal Indikator (Pasca-Pretest):**

  $$
  M_{i,0} = P_i \in \{0, 50, 100\}
  $$

  dengan $P_i$ = skor pretest pada indikator $i$.
* **Pembaruan Mastery Indikator (Pasca-Kuis & Pasca-Formatif):** Menggunakan *Exponential Moving Average* (EMA) dengan bobot $0{,}4$ untuk estimasi lama dan $0{,}6$ untuk skor terbaru (dapat dikonfigurasi melalui versi konfigurasi bila direvisi ahli):

  $$
  M_{i,\text{baru}} = 0{,}4 \, M_{i,\text{sebelumnya}} + 0{,}6 \, S_{i,\text{terbaru}}
  $$

  Setelah Kuis Bab, ketiga indikator pada bab diperbarui. Setelah Formatif Adaptif, **hanya indikator sasaran** yang diperbarui, sedangkan dua indikator lain mempertahankan nilai terakhirnya.
* **Mastery Bab:** Rata-rata berbobot sama ($1/3$) dari ketiga indikator terbaru:

  $$
  M_c = \frac{M_{c,1} + M_{c,2} + M_{c,3}}{3}
  $$

  Perhitungan internal mempertahankan presisi penuh (*floating-point* standar); tampilan UI dibulatkan hingga **2 angka di belakang koma**.

### 4.2 Penentuan Bab Prioritas (*Ranking Mastery*)

* Himpunan bab memenuhi syarat $C$ mencakup seluruh bab yang **belum** berstatus `TUNTAS` atau `SELESAI_PERLU_PENGUATAN`.
* Bab prioritas dipilih berdasarkan nilai *mastery* bab terendah:

  $$
  c^* \in \arg\min_{c \in C} M_c
  $$
* **Pemecah Seri (*Tie-Breaker*):** Jika lebih dari satu bab memiliki nilai $M_c$ terendah yang sama, pilih bab dengan **nomor urut bab terkecil** (mis. Bab 1 mendahului Bab 2).

### 4.3 Variabel Masukan Fuzzy Mamdani

Inferensi dijalankan **tepat satu kali** sebelum mahasiswa mulai mempelajari setiap bab prioritas menggunakan data Pretest pada bab tersebut ($R_c = 0 \Rightarrow AT_n = 0$).

1. **Mastery ($M_c$):** Nilai *mastery* awal bab $c$ pada domain $[0, 100]$.
2. **Time Burden ($TB_c$):**

   $$
   t_{\text{referensi},c} = \sum_{j=1}^{N} t_{\text{acuan},j}, \qquad TB_c = \frac{t_{\text{aktual},c}}{t_{\text{referensi},c}}
   $$
   * Durasi dicatat secara **akumulatif per butir** (dalam detik) setiap kali butir dibuka.
   * Domain fuzzifikasi adalah $[0, 2]$. Jika nilai $TB_c > 2$, sistem melakukan ***clamping*** **ke nilai $2$** saat fuzzifikasi sambil tetap menyimpan nilai aktualnya di database.
   * *Validasi Kelengkapan:* $TB_c$ hanya valid jika seluruh butir pada cakupan bab memiliki catatan waktu aktual dan $t_{\text{referensi},c} > 0$. Jika ada butir yang belum pernah dibuka saat waktu habis, perhitungan ditunda dan status rekomendasi dicatat `BELUM_TERSEDIA`.
3. **Error-Attempt Burden ($EAB_c$):**

   $$
   AT_n = \frac{R_c}{R_{\max}} \times 100 \quad (R_{\max} = 2)
   $$

   $$
   CE_n = \frac{E_{KI}}{N_{KI}} \times 100, \qquad PE_n = \frac{E_{PP}}{N_{PP}} \times 100
   $$

   $$
   EAB_c = \frac{\sum_{v \in V_c} v}{|V_c|}
   $$
   * $V_c$ memuat komponen yang tersedia ($CE_n$ jika $N_{KI} > 0$, $PE_n$ jika $N_{PP} > 0$, dan $AT_n$).
   * Jika semua soal dalam satu kategori dijawab benar, persentase kesalahannya adalah $0\%$. Jika catatan jawaban kategori belum lengkap, status rekomendasi dicatat `BELUM_TERSEDIA`.

### 4.4 Spesifikasi Mesin Fuzzy Mamdani

#### A. Parameter Fungsi Keanggotaan (Default Versi `1.0`)

Fungsi bahu kiri $\mu_{\text{kiri}}(x; a, b)$, segitiga $\mu_{\triangle}(x; a, b, c)$, dan bahu kanan $\mu_{\text{kanan}}(x; a, b)$:

| Variabel | Domain | Bahu Kiri | Segitiga | Bahu Kanan |
| :--- | :--- | :--- | :--- | :--- |
| **Mastery** | $0 - 100$ | Rendah $(40,\ 60)$ | Sedang $(45,\ 65,\ 85)$ | Tinggi $(70,\ 90)$ |
| **Time Burden** | $0 - 2$ | Rendah $(0{,}75,\ 1{,}00)$ | Sedang $(0{,}80,\ 1{,}00,\ 1{,}35)$ | Tinggi $(1{,}10,\ 1{,}50)$ |
| **Error-Attempt Burden** | $0 - 100$ | Rendah $(20,\ 40)$ | Sedang $(30,\ 50,\ 70)$ | Tinggi $(45,\ 80)$ |
| **Keluaran Bantuan** | $0 - 100$ | Remedial $(15,\ 40)$ | Reinforcement $(25,\ 50,\ 75)$ | Advance $(60,\ 85)$ |

#### B. Basis 27 Aturan JIKA–MAKA (`R01–R27`)

| Mastery | TB | EAB Rendah | EAB Sedang | EAB Tinggi |
| :--- | :--- | :--- | :--- | :--- |
| **Rendah** | Rendah | `R01` Remedial | `R02` Remedial | `R03` Remedial |
| **Rendah** | Sedang | `R04` Remedial | `R05` Remedial | `R06` Remedial |
| **Rendah** | Tinggi | `R07` Remedial | `R08` Remedial | `R09` Remedial |
| **Sedang** | Rendah | `R10` Reinforcement | `R11` Reinforcement | `R12` Reinforcement |
| **Sedang** | Sedang | `R13` Reinforcement | `R14` Reinforcement | `R15` Remedial |
| **Sedang** | Tinggi | `R16` Reinforcement | `R17` Remedial | `R18` Remedial |
| **Tinggi** | Rendah | `R19` Advance | `R20` Advance | `R21` Reinforcement |
| **Tinggi** | Sedang | `R22` Advance | `R23` Reinforcement | `R24` Reinforcement |
| **Tinggi** | Tinggi | `R25` Reinforcement | `R26` Reinforcement | `R27` Reinforcement |

#### C. Inferensi, Defuzzifikasi Centroid Diskret & Pemetaan Paket

* **Aktivasi Aturan:** $\alpha_r = \min(\mu_{M,r}(M_c),\ \mu_{TB,r}(TB_c),\ \mu_{EAB,r}(EAB_c))$
* **Implikasi:** $\mu_r(z) = \min(\alpha_r,\ \mu_{B_r}(z))$
* **Agregasi:** $\mu_{\text{gab}}(z) = \max_{r=1,\dots,27} \mu_r(z)$
* **Defuzzifikasi Centroid Diskret:** Dievaluasi pada **1.001 titik** merata dari $z_1 = 0{,}0$ sampai $z_{1001} = 100{,}0$ dengan langkah $\Delta z = 0{,}1$:

  $$
  z^* = \frac{\sum_{k=1}^{1001} z_k \, \mu_{\text{gab}}(z_k)}{\sum_{k=1}^{1001} \mu_{\text{gab}}(z_k)}
  $$

  *(Jika penyebut $= 0$ / tidak ada aturan aktif, sistem mencatat status error audit `NO_ACTIVE_RULE` agar parameter & input diperiksa).*
* **Pemetaan Paket (menggunakan nilai $z^*$ sebelum pembulatan):**
  * $0 \le z^* < 35 \rightarrow$ **Remedial**
  * $35 \le z^* < 65 \rightarrow$ **Reinforcement**
  * $65 \le z^* \le 100 \rightarrow$ **Advance**

### 4.5 Ketuntasan Bab, Asesmen Formatif Adaptif & Transisi Posttest

* **Kriteria Tuntas ($T = 70$):**

  $$
  \text{Tuntas}_c \iff (\text{Kuis}_c \text{ selesai}) \land (M_c \ge 70) \land (\forall i \in \{1,2,3\},\ M_{c,i} \ge 70)
  $$
* **Pemilihan Indikator Formatif:** Jika bab belum tuntas pasca-kuis (atau pasca-formatif putaran 1) dan putaran selesai $R_c < 2$:
  * Pilih 1 indikator pada bab tersebut dengan nilai $M_{c,i}$ terendah (yang $< 70$).
  * **Pemecah Seri:** Pilih indikator yang tercantum lebih awal pada kisi-kisi (`I1` $\rightarrow$ `I2` $\rightarrow$ `I3`).
  * Sistem menyajikan 5 soal dari paket formatif yang belum pernah dikerjakan mahasiswa (`Paket 1` lalu `Paket 2` jika indikator sama kembali terpilih) dan memeriksa riwayat ID soal agar tidak terjadi pengulangan. Jika stok butir layak tidak mencukupi 5 soal, sistem menandai status `STOK_TIDAK_MEMADAI` untuk ditinjau Admin.
* **Status Akhir Bab:**
  * `MENUNGGU` / `PRIORITAS` / `SEDANG_DIPELAJARI` (selama berjalan).
  * `TUNTAS`: memenuhi kriteria ketuntasan.
  * `SELESAI_PERLU_PENGUATAN`: sudah menyelesaikan 2 putaran formatif namun masih belum memenuhi kriteria tuntas.
  * `BELUM_SELESAI`: tahap pembelajaran ditutup oleh Admin sebelum bab mencapai status akhir.
* **Akses Posttest:** Posttest terbuka apabila **salah satu** terpenuhi:
  1. Seluruh 6 bab milik mahasiswa telah berstatus akhir (`TUNTAS` atau `SELESAI_PERLU_PENGUATAN`), **atau**
  2. Admin mengaktifkan sakelar global *"Tutup Tahap Belajar & Buka Posttest"* (saat itu semua sesi Kuis/Formatif aktif otomatis tersubmit dengan jawaban tersimpan, bab yang belum berakhir dicatat `BELUM_SELESAI`, dan mahasiswa diarahkan ke Posttest).
* **Sifat Posttest:** Pengerjaan Posttest tidak memicu rekomendasi Fuzzy baru dan tidak mengubah urutan jalur belajar.

---

## 5. Kebutuhan Fungsional

### 5.1 Aplikasi Mahasiswa (10 Halaman Utama Sesuai Wireframe)

| No | Halaman | Rute | Kebutuhan Fungsional & Perilaku |
| :--- | :--- | :--- | :--- |
| 1 | **Registrasi** | `/register` | Input: Nama Lengkap, NIM (unik), **Kelas** (dropdown mis. `Kelas A` / `Kelas B`), Alamat Email (unik), Kata Sandi, serta **checkbox wajib Persetujuan Partisipasi Penelitian (*Informed Consent*)** yang memuat ringkasan tujuan riset, sifat sukarela, dan pencatatan log aktivitas. Membuat ID pengguna unik. |
| 2 | **Masuk** | `/login` | Login dengan Email & Kata Sandi. *Redirect* otomatis sesuai peran (`ADMIN` $\rightarrow$ `/admin`, `STUDENT` belum selesai Pretest $\rightarrow$ Dashboard Awal, sudah selesai Pretest $\rightarrow$ Dashboard Jalur Belajar). |
| 3 | **Dashboard Awal** | `/dashboard` | Ditampilkan sebelum Pretest tuntas. Menampilkan status Pretest, informasi 36 soal dari 6 bab, tombol **Mulai Pretest** (atau *Lanjutkan Pretest* jika sesi sempat terbuka/dibuka ulang Admin), serta kartu placeholder *Mastery Awal*, *Bab Prioritas*, dan *Urutan Belajar*. |
| 4 | **Halaman Pretest** | `/assessments/pretest` | 1 soal per layar + panel navigasi nomor 1–36 (penanda aktif biru tua, terjawab biru muda) + countdown timer. *Auto-save* cerdas (kirim saat pilih jawaban/pindah nomor + cadangan 30 detik jika ada perubahan) untuk jawaban & durasi akumulatif per butir. Tombol **Kirim Pretest** memvalidasi seluruh 36 soal sudah terjawab (kecuali *auto-submit* saat timer habis). Jika waktu habis sebelum 36 soal terjawab, sesi dikunci dengan status `TIMEOUT_INCOMPLETE` sampai dibuka ulang Admin. |
| 5 | **Dashboard Jalur Belajar** | `/dashboard` | Menampilkan kartu **Bab Prioritas** aktif dengan tombol **Mulai Bab X**, tabel 6 bab berisi Urutan Prioritas, Nama Bab, Nilai Mastery (2 desimal), dan Badge Status (`Prioritas`, `Menunggu`, `Tuntas`, `Selesai dengan catatan perlu penguatan`, `Belum selesai`). Bab non-prioritas berstatus `Menunggu` **dikunci**. Bab yang sudah selesai dapat dibuka kembali dalam mode baca materi. Menampilkan banner & tombol **Mulai Posttest** ketika Posttest sudah terbuka. |
| 6 | **Halaman Materi Bantuan** | `/chapters/[code]/material` | Menampilkan nama bab, badge paket terpilih (`Remedial` / `Reinforcement` / `Advance`) hasil Fuzzy Mamdani, dasar konsep, materi 3 indikator, 3 contoh pengerjaan bertahap (rendering pseudocode, tabel, dan rumus rapi), serta **3 soal latihan mandiri interaktif** (pilih opsi $\rightarrow$ klik *Cek Jawaban* $\rightarrow$ tampil kunci, pembahasan, dan umpan balik). Latihan bersifat **opsional**; tombol **Mulai Kuis** aktif setelah mahasiswa mencentang konfirmasi *"Saya telah mempelajari materi ini"*, disertai tombol **Ke Dashboard**. |
| 7 | **Halaman Kuis Bab** | `/chapters/[code]/quiz` | 6 soal (1 per layar) + panel navigasi 1–6 + countdown timer + *auto-save* durasi akumulatif. Wajib jawab semua saat kirim manual. Pasca-submit menampilkan layar ringkasan hasil: **Skor Kuis, perubahan Mastery per indikator & bab, dan status ketuntasan** (**tanpa** kunci jawaban/pembahasan), dengan tombol CTA langsung ke **Asesmen Formatif Adaptif** (jika belum tuntas) atau **Ke Dashboard** (jika tuntas). |
| 8 | **Halaman Formatif Adaptif** | `/chapters/[code]/formative` | Menampilkan nama bab, kode indikator sasaran (`B#-I#`), nomor putaran (`Putaran 1/2` atau `Putaran 2/2`), 5 soal (1 per layar), panel navigasi 1–5, countdown timer, dan *auto-save*. Pasca-submit menampilkan ringkasan skor, pembaruan mastery indikator sasaran & bab, serta status lanjutan (putaran ke-2, tuntas, atau selesai perlu penguatan) tanpa kunci/pembahasan. |
| 9 | **Halaman Posttest** | `/assessments/posttest` | 36 soal (1 per layar) + panel navigasi 1–36 + countdown timer + *auto-save* durasi akumulatif. Wajib jawab semua saat kirim manual. Pasca-submit mengarahkan ke Halaman Hasil Belajar. |
| 10 | **Halaman Hasil Belajar** | `/results` | Menampilkan kartu Skor Pretest, Skor Posttest, dan Selisih Skor (dalam poin, 2 desimal), tabel rekap 6 bab (Mastery akhir, jumlah putaran formatif, status akhir bab), serta tombol **Ke Dashboard**. |

### 5.2 Panel Admin & Perangkat Riset (`/admin`)

1. **Dashboard Ringkasan & Kontrol Penelitian (`/admin`)**
   * KPI real-time: jumlah pendaftar per Kelas, jumlah selesai Pretest, progres bab mahasiswa, jumlah selesai Posttest.
   * **Kontrol Global Tahap Pembelajaran:** Pengaturan *hard timer* per jenis asesmen (Pretest, Kuis, Formatif, Posttest) dalam detik/menit, serta tombol sakelar **"Tutup Tahap Belajar & Buka Posttest"** (dengan dialog konfirmasi ganda yang otomatis menutup sesi Kuis/Formatif berjalan dan menandai bab belum tuntas menjadi `BELUM_SELESAI`).
2. **Manajemen Materi & Paket Bantuan (`/admin/materials`)**
   * CRUD 6 bab, 18 indikator, dan 18 paket bantuan (editor terstruktur/Markdown untuk materi, contoh, pseudocode, serta 3 latihan mandiri + pembahasan).
   * Preview tampilan persis seperti yang dilihat mahasiswa.
3. **Manajemen Bank Soal (`/admin/questions`)**
   * Filter berdasarkan Asesmen, Bab, Indikator, Kategori, Kesulitan, `Status ahli` (`DRAF` / `LAYAK` / `REVISI`), dan `Paket formatif`.
   * CRUD butir soal: setiap perubahan substansial otomatis membuat/menaikkan nomor `Versi` (mis. `1.0` $\rightarrow$ `1.1`) dengan menyimpan snapshot versi sebelumnya agar riwayat jawaban mahasiswa tetap dapat ditelusuri.
   * Fitur ubah `Status ahli` massal maupun satuan.
4. **Konfigurasi & Versi Fuzzy Mamdani (`/admin/fuzzy-config`)**
   * Tampilan visual/tabel bersih untuk parameter fungsi keanggotaan (Mastery, TB, EAB, Output), batas interval (`35` dan `65`), ambang ketuntasan (`70`), bobot EMA (`0,4` / `0,6`), batas putaran (`2`), dan tabel 27 aturan `R01–R27`.
   * **Immutable Versioning:** Perubahan parameter/aturan selalu membuat **versi konfigurasi baru** (mis. `v1.1`) tanpa menimpa versi lama (`v1.0`), sehingga setiap log rekomendasi tetap tertaut pada versi saat keputusan dibuat.
5. **Monitoring & Kontrol Sesi Mahasiswa (`/admin/students`)**
   * Daftar mahasiswa (filter per Kelas & status), detail perjalanan belajar per mahasiswa (skor Pretest/Posttest, pergeseran mastery per tahap, log rekomendasi Fuzzy lengkap dengan input/output/versi aturan, putaran formatif, status 6 bab).
   * **Aksi Kontrol Sesi:**
     * **Buka Kembali Pretest** bagi mahasiswa yang kehabisan waktu sebelum 36 soal lengkap.
     * **Reset Password** mahasiswa secara manual oleh Admin (menghasilkan password baru tanpa SMTP).
     * Catatan lapangan/kendala teknis per peserta.
6. **Simulator & Verifikator Fuzzy Mamdani (`/admin/fuzzy-simulator`)**
   * Form uji cepat: masukkan nilai `Mastery` ($0$–$100$), `Time Burden` (aktual & *clamped*), dan `Error-Attempt Burden` ($0$–$100$), pilih versi konfigurasi Fuzzy.
   * Menampilkan **jejak audit lengkap**: derajat keanggotaan ($\mu$) ketiga masukan, daftar seluruh aturan `R01–R27` yang aktif beserta nilai $\alpha_r$, ringkasan agregasi, nilai centroid 1.001 titik ($z^*$ presisi tinggi & 2 desimal), serta paket rekomendasi final.
   * Menyediakan **preset 8 skenario verifikasi** (Tabel 3.8: 3 paket utama, 4 titik batas sekitar $35$ & $65$, dan 1 titik tumpang tindih multi-aturan) serta fitur uji batch CSV untuk perbandingan rekomendasi ahli vs sistem.
7. **Export Data Penelitian (`/admin/exports`)**
   * Unduh dalam format **CSV** dan **XLSX** (multi-sheet siap olah untuk Bab IV):
     * **Sheet 1 — Ringkasan Pre-Post & N-Gain:** ID pengguna, NIM, Kelas, Skor Pretest ($X_j$), Skor Posttest ($Y_j$), Selisih Skor, N-Gain individual ($g_j = \frac{Y_j - X_j}{100 - X_j}$ untuk $X_j < 100$; ditandai `UNDEFINED` jika $X_j = 100$; nilai negatif dipertahankan apa adanya), status kelengkapan pasangan, plus statistik deskriptif (n target, n aktif, n pasangan lengkap, n eligible N-Gain, min, max, mean, SD, rata-rata N-Gain individual).
     * **Sheet 2 — Perjalanan Mastery & Status Bab:** Mastery awal, pasca-kuis, pasca-formatif 1 & 2, jumlah putaran formatif, dan status akhir untuk seluruh 6 bab $\times$ 18 indikator per mahasiswa.
     * **Sheet 3 — Riwayat Rekomendasi Fuzzy:** ID pengguna, bab, timestamp, Mastery, TB aktual, TB *clamped*, CE, PE, AT, EAB, centroid $z^*$, paket rekomendasi, versi konfigurasi fuzzy.
     * **Sheet 4 — Log Respons Per Butir:** ID sesi, ID pengguna, jenis asesmen, ID & versi soal, jawaban, benar/salah, kategori soal, durasi aktual (detik), waktu acuan (detik).

---

## 6. Rancangan Model Data (PostgreSQL + Prisma)

| Kelompok Tabel | Entitas Prisma | Atribut & Relasi Kunci |
| :--- | :--- | :--- |
| **Pengguna & Kelas** | `User` | `id` (UUID/CUID unik), `name`, `nim` (unique), `className`, `email` (unique), `passwordHash`, `role` (`STUDENT`/`ADMIN`), `consentAcceptedAt`, `createdAt`. |
| **Kurikulum** | `Chapter`, `Indicator` | `Chapter` (`number` 1–6, `code` `B1–B6`, `title`, `conceptSummary`), `Indicator` (`code` `B1-I1..B6-I3`, `chapterId`, `orderIndex` 1–3, `subchapter`, `description`, `rpsMeeting`). |
| **Materi & Latihan** | `SupportPackage`, `PracticeExercise` | `SupportPackage` (`code` `B1-R/N/A`, `chapterId`, `packageType`, `contentJson`/`contentMarkdown`), `PracticeExercise` (`code` `B1-R-L1`, `packageId`, `indicatorId`, `questionText`, `optionsJson`, `correctOption`, `explanation`, `feedback`). |
| **Bank Soal & Versi** | `Question`, `QuestionVersion` | `Question` (`code` `P-B1-01`, `assessmentType`, `chapterId`, `indicatorId`, `category`, `difficulty`, `referenceTimeSec`, `fixedPosition`, `formativePacket`, `expertStatus`, `currentVersion`); `QuestionVersion` menyimpan snapshot teks, opsi A–D, kunci, pembahasan per `version`. |
| **Sesi Asesmen & Respons** | `AssessmentSession`, `AssessmentResponse` | `AssessmentSession` (`userId`, `assessmentType`, `chapterId?`, `targetIndicatorId?`, `formativeRound?`, `formativePacket?`, `status` \[`IN_PROGRESS`, `SUBMITTED`, `TIMEOUT_INCOMPLETE`, `AUTO_SUBMITTED_PHASE_CLOSED`\], `startedAt`, `expiresAt`, `submittedAt`, `score`); `AssessmentResponse` (`sessionId`, `questionId`, `questionVersionId`, `selectedOption?`, `isCorrect?`, `durationSec` akumulatif, `openedAt`, `lastUpdatedAt`). |
| **Learner Model** | `IndicatorMastery`, `ChapterProgress`, `MasteryHistory` | `IndicatorMastery` (`userId`, `indicatorId`, `masteryValue`); `ChapterProgress` (`userId`, `chapterId`, `masteryValue`, `quizCompleted`, `formativeRoundsCompleted`, `status`, `materialConfirmedAt`, `recommendedPackageType`); `MasteryHistory` (log kronologis setiap perubahan mastery beserta sumber sesi). |
| **Konfigurasi & Log Fuzzy** | `FuzzyConfigVersion`, `FuzzyRecommendationLog` | `FuzzyConfigVersion` (`version`, `isActive`, `membershipParamsJson`, `rulesJson`, `thresholdsJson`, `emaWeightsJson`); `FuzzyRecommendationLog` (`userId`, `chapterId`, `sourceSessionId`, `configVersionId`, `masteryInput`, `tbActual`, `tbClamped`, `ceErrorPct`, `peErrorPct`, `atBurden`, `eabInput`, `centroidOutput`, `recommendedPackage`, `status` \[`VALID`, `INCOMPLETE_DATA`, `NO_ACTIVE_RULE`\], `traceJson`). |
| **Pengaturan Sistem** | `SystemSetting` | `learningPhaseClosed` (boolean), `posttestGlobalOpen` (boolean), `pretestTimerSec`, `quizTimerSec`, `formativeTimerSec`, `posttestTimerSec`, `updatedBy`, `updatedAt`. |

---

## 7. Arsitektur Infrastruktur, Keamanan & Kebutuhan Non-Fungsional

### 7.1 Arsitektur *Deployment* (Tahan 40+ Pengguna Konkuren)

* **Frontend & Backend API:** Next.js App Router di **Vercel** dengan Serverless Function Region ditetapkan ke **`sin1` (Singapore)**.
* **Database:** PostgreSQL di **Supabase** pada region **`ap-southeast-1` (Singapore)** agar latensi antar-server minimal ($< 10\text{ ms}$).
* **Connection Pooling (Wajib):**
  * `DATABASE_URL` menggunakan **Supabase Transaction Pooler** (port `6543` dengan parameter `?pgbouncer=true`) agar koneksi *serverless* Vercel tidak terkena batas *too many connections*.
  * `DIRECT_URL` menggunakan **Direct Connection** (port `5432`) khusus untuk `prisma migrate` dan `prisma db push`.
  * Menggunakan pola **Prisma Client Singleton** (`lib/prisma.ts`) agar tidak membuka koneksi duplikat.
* **Strategi *Auto-Save* Hemat Beban Database:**
  * Timer dan durasi pengerjaan per butir dihitung di memori browser (`client state`).
  * Sinkronisasi ke server (`PATCH /api/assessments/[sessionId]/save`) hanya dipicu **saat mahasiswa memilih jawaban atau berpindah nomor soal**, ditambah cadangan setiap **30 detik** bila ada perubahan yang belum tersimpan.
  * Batas waktu (`expiresAt`) selalu divalidasi di sisi server saat pengiriman jawaban.
* **Prosedur Operasional Uji Coba:** Membuka/menguji aplikasi H-1 sebelum pertemuan kelas (mengantisipasi *auto-pause* Free Tier Supabase 7 hari) dan mengunduh backup Export XLSX/CSV segera setelah setiap pertemuan selesai.

### 7.2 Desain Antarmuka, Keamanan & Akurasi

* **UI/UX & Responsivitas:** Mengikuti wireframe Bab III (palet biru navy `#1E3A5F`, biru lembut `#EBF2FA`, latar putih, tipografi akademik bersih, blok monospaced untuk pseudocode, dukungan rendering notasi matematika). Tata letak *desktop-first* dan responsif penuh pada layar ponsel (panel navigasi soal beradaptasi menjadi *drawer*/bar ringkas).
* **Keamanan & Integritas Asesmen:** Password di-hash menggunakan `bcrypt`/`argon2`; autentikasi memakai *HttpOnly Secure Cookie*; *middleware* melindungi seluruh rute `/admin/*` khusus peran `ADMIN`; seluruh perhitungan skor, EMA, TB, EAB, dan Fuzzy Mamdani dijalankan **eksklusif di sisi server**; API soal asesmen mahasiswa tidak pernah mengirimkan kunci jawaban maupun pembahasan.
* **Akurasi Numerik:** Seluruh mesin perhitungan (Mastery, TB, EAB, Fuzzy Mamdani 1.001 titik, N-Gain) diisolasi dalam modul TypeScript murni (*pure functions*) dilengkapi *automated unit test* (Vitest) untuk memastikan selisih terhadap hitungan manual $\le 0{,}01$.

---

## 8. Kriteria Penerimaan (*Acceptance Criteria*)

1. **Integritas Seed Data:** Seluruh 6 bab, 18 indikator, 18 paket bantuan, 54 latihan mandiri (dari PDF 40 halaman), dan 288 butir soal (dari Excel revisi) masuk ke PostgreSQL tanpa error dan tampil rapi di antarmuka.
2. **Alur End-to-End Mahasiswa:** Registrasi (Kelas + *consent*) $\rightarrow$ Pretest 36 soal $\rightarrow$ Ranking Mastery (termasuk *tie-breaker* nomor bab terkecil) $\rightarrow$ Rekomendasi 1 paket Fuzzy $\rightarrow$ Materi Bantuan & latihan interaktif (tidak mengubah mastery) $\rightarrow$ Kuis 6 soal $\rightarrow$ Formatif Adaptif (maks. 2 putaran dengan paket berbeda & tanpa pengulangan ID soal) $\rightarrow$ Perpindahan bab $\rightarrow$ Posttest 36 soal $\rightarrow$ Hasil Belajar.
3. **Verifikasi Perhitungan Manual (Toleransi $\le 0{,}01$):**
   * Contoh Bab 1 di Subbab 3.2.2 & Tabel 3.15 ($M = 50$, $TB = 1{,}50$, $EAB = 33{,}33$; pasca-kuis $M_{I1}=30,\ M_{I2}=80,\ M_{I3}=100,\ M_{\text{bab}}=70$; pasca-formatif putaran 1 & 2) menghasilkan angka identik dengan dokumen Bab III.
   * Seluruh **8 skenario verifikasi Fuzzy Mamdani** (Tabel 3.8) lolos *unit test* dan sesuai perhitungan manual.
4. **Penanganan Kasus Batas (*Edge Cases*):**
   * Pretest habis waktu sebelum 36 soal $\rightarrow$ terkunci `TIMEOUT_INCOMPLETE` $\rightarrow$ Admin membuka kembali $\rightarrow$ mahasiswa melengkapi sisa soal $\rightarrow$ jalur belajar terbentuk.
   * $TB > 2$ $\rightarrow$ *clamped* ke $2$ saat fuzzifikasi, nilai aktual tetap tersimpan di log.
   * Penutupan tahap belajar global oleh Admin $\rightarrow$ sesi aktif *auto-submit*, bab belum tuntas menjadi `BELUM_SELESAI`, Posttest langsung terbuka.
   * Pretest skor $100$ pada export N-Gain $\rightarrow$ tercatat `UNDEFINED` dan tidak merusak rata-rata N-Gain individual; nilai N-Gain negatif tetap dihitung dalam rata-rata.

---

## 9. Roadmap Implementasi Bertahap

1. **Fase 1 — Fondasi, Skema Database & Seed Data:** Inisialisasi proyek Next.js + TypeScript + Prisma + Supabase Pooler, definisi `schema.prisma`, serta skrip konversi & *seeding* otomatis dari Excel (288 soal) dan PDF (18 paket materi + 54 latihan).
2. **Fase 2 — *Core Engine* & *Unit Testing*:** Implementasi modul murni TypeScript untuk Scoring, EMA Mastery, Ranking Bab, TB, EAB, Fuzzy Mamdani (27 aturan + centroid 1.001 titik), Ketuntasan & Pemilihan Formatif, serta N-Gain — dilengkapi *unit test* otomatis termasuk 8 skenario verifikasi.
3. **Fase 3 — Autentikasi & Alur Mahasiswa (10 Halaman):** Implementasi autentikasi, registrasi (Kelas + *consent*), Dashboard Awal & Jalur Belajar, mesin asesmen (*auto-save* hemat beban, durasi akumulatif, *timer*), Halaman Materi Bantuan interaktif, serta Halaman Hasil Belajar.
4. **Fase 4 — Panel Admin & Perangkat Riset:** Implementasi CRUD Materi & Bank Soal (*auto-versioning*), Konfigurasi Fuzzy berversi, Kontrol Sesi Mahasiswa (buka kembali Pretest, reset password, tutup tahap belajar global), Simulator Fuzzy Mamdani, dan Export XLSX/CSV Bab IV.
5. **Fase 5 — Pengujian Fungsi, Verifikasi & Deployment:** Pengujian *end-to-end*, verifikasi 8 skenario Fuzzy terhadap hitungan manual, pengecekan responsivitas mobile, serta *deployment* ke Vercel (`sin1`) + Supabase (`ap-southeast-1`).