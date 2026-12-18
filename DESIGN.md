# Design System & UI/UX Specification (`DESIGN.md`)

**Nama Produk:** Website Pembelajaran Kompleksitas Algoritma Berbasis *Personalized Learning Path* Menggunakan Fuzzy Mamdani\
**Versi:** 1.0\
**Mode Tema:** *Light Mode Only* (Editorial Akademik Modern)\
**UI Stack:** Tailwind CSS + `shadcn/ui` + `lucide-react` + `react-markdown` / `KaTeX`\
**Acuan:** `PRD.md` v1.0, `ARCHITECTURE.md` v1.0, Wireframe Bab III, & Referensi Palet Visual Pengguna

---

## 1. Filosofi Visual & Arah Estetika

Antarmuka mengusung karakter **editorial akademik yang tenang, bersih, dan terstruktur**—mengadaptasi ritme visual referensi (perpaduan *top utility bar* gelap, permukaan *Ice Blue* yang lega, kartu *Navy* sebagai fokus utama, aksen *Beige* hangat untuk ruang belajar mandiri, dan tombol *pill* penuh).

### Prinsip Desain Utama

1. **Tenang & Fokus Belajar:** Kontras tinggi untuk teks utama, rumus matematika ($\sum$, $\Theta$, $\Omega$), dan pseudocode; bebas distraksi visual saat mahasiswa mengerjakan asesmen.
2. **Hierarki Permukaan Berlapis:** Menggunakan perbedaan warna permukaan (*White*, *Ice Blue*, *Beige*, *Pale Blue*, *Navy*) dan *hairline border* ketimbang bayangan (*drop shadow*) yang berat.
3. **Tanpa Stigma Negatif:** Paket bantuan *Remedial* tidak menggunakan warna merah/peringatan keras, melainkan *Beige* hangat berpadu *Teal* agar terasa suportif dan ramah.
4. **Konsisten dengan Wireframe Bab III:** Struktur halaman asesmen (1 soal per layar + panel navigasi di kanan), dashboard jalur belajar, dan rekap hasil belajar tetap setia pada alur Bab III agar tangkapan layar Bab IV selaras dengan dokumen proposal.

---

## 2. Sistem Warna (*Color Tokens*)

Seluruh warna utama diturunkan langsung dari palet referensi pengguna dan telah diverifikasi rasio kontrasnya (WCAG) untuk kenyamanan membaca durasi panjang.

### 2.1 Palet Utama (Brand & Surfaces)

| Token CSS | Nama | Hex | Peran Utama |
| :--- | :--- | :--- | :--- |
| `--color-navy` | **Navy** | `#0D1B2A` | Teks heading utama, *top utility bar*, kartu aksen gelap (*Bab Prioritas* / `Advance`), footer. |
| `--color-deep-navy` | **Deep Navy** | `#1B263B` | Teks body utama, sidebar Admin, header blok pseudocode, tombol sekunder gelap. |
| `--color-steel-blue` | **Steel Blue** | `#3D5A80` | **Primary CTA** (*Mulai Pretest*, *Kirim*), nomor soal aktif, tab aktif, fokus input. |
| `--color-teal` | **Teal** | `#4B6B7C` | Aksen sekunder, badge status netral/berjalan, aksen kartu `Remedial` bersama Beige. |
| `--color-airy-blue` | **Airy Blue** | `#98B4C7` | Garis *border* tipis, ikon inaktif, pembatas tabel, teks sekunder **khusus di atas Navy**. |
| `--color-sky-blue` | **Sky Blue** | `#C8D9E6` | Nomor soal **terjawab**, highlight lembut, teks sekunder terang di atas kartu gelap. |
| `--color-pale-blue` | **Pale Blue** | `#D8E6F2` | Permukaan panel navigasi soal, hover lembut, *border* kartu halus, aksen `Reinforcement`. |
| `--color-ice-blue` | **Ice Blue** | `#EAF2F8` | Latar *hero section*, kotak *callout*/tips, zebra-striping tabel, latar area baca materi. |
| `--color-beige` | **Beige** | `#F2EFE7` | Latar hangat untuk kartu **Remedial**, kotak *Contoh Bertahap*, dan *section* selingan. |
| `--color-white` | **White** | `#FFFFFF` | Latar utama halaman, kartu soal asesmen, navbar, input form. |

### 2.2 Warna Semantik Fungsional (Muted & Harmonis)

Digunakan khusus untuk status sistem, validasi form, dan *countdown timer* agar tetap menyatu dengan palet kalem di atas:

| Status / Peran | Latar (*Soft Bg*) | Teks / Aksen | Border | Penggunaan |
| :--- | :--- | :--- | :--- | :--- |
| **Sukses / `Tuntas`** | `#E8F3EE` | `#1F5E46` | `#B8DACB` | Badge `Tuntas`, jawaban latihan benar, status tersimpan. |
| **Peringatan / Timer $\le 5$ mnt** | `#FBF3E4` | `#8A5A14` | `#EBD2A3` | Badge `Selesai perlu penguatan`, peringatan timer sedang, `Draf` / `Revisi`. |
| **Bahaya / Timer $\le 1$ mnt** | `#FBEAE8` | `#8E2E26` | `#E8BBB5` | Peringatan timer kritis, validasi error form, jawaban latihan salah, `TIMEOUT_INCOMPLETE`. |

---

## 3. Tipografi & Hierarki Teks

* **Font Utama (UI & Bacaan):** `Plus Jakarta Sans` (Google Fonts) — bersih, modern, sangat terbaca untuk teks Bahasa Indonesia dan label UI.
* **Font Angka:** Wajib menggunakan `font-variant-numeric: tabular-nums` pada *countdown timer*, nomor navigasi soal, skor, nilai *mastery*, dan tabel data agar lebar angka tidak bergeser saat berubah.
* **Font Kode & Teknis:** `JetBrains Mono` — digunakan pada blok pseudocode, kode indikator (`B1-I1`), ID soal (`P-B1-01`), kode aturan fuzzy (`R01–R27`), dan nilai centroid.
* **Notasi Matematika:** Dirender menggunakan **KaTeX** (`remark-math` + `rehype-katex`) pada halaman Materi Bantuan.

### Skala Tipografi

| Elemen | Ukuran / Line Height | Bobot | Warna |
| :--- | :--- | :--- | :--- |
| Display / Hero Title | `36px–44px` / `1.15` | `700` (Bold) | `#0D1B2A` |
| Page Title (`H1`) | `28px` / `1.25` | `700` (Bold) | `#0D1B2A` |
| Section Heading (`H2`) | `20px` / `1.35` | `600` (Semibold) | `#0D1B2A` |
| Card Title (`H3`) | `16px` / `1.4` | `600` (Semibold) | `#1B263B` |
| Body / Teks Soal | `15px–16px` / `1.65` | `400` (Regular) | `#1B263B` |
| Label / Meta / Tabel | `13px–14px` / `1.5` | `500` (Medium) | `#4B6B7C` |
| Pseudocode (`<pre><code>`) | `13.5px` / `1.6` | `400` (Regular) | `#EAF2F8` di atas `#1B263B` |

---

## 4. Sistem Komponen & Pembeda Visual

### 4.1 Tombol (*Buttons*) — Kontras *Pill*

* **Primary CTA:** `rounded-full`, latar `Steel Blue` (`#3D5A80`), teks putih, hover `Navy` (`#0D1B2A`), tinggi `44px`, padding horizontal `24px`.
* **Dark Accent CTA:** `rounded-full`, latar `Navy` (`#0D1B2A`), teks putih (digunakan di atas permukaan `Ice Blue` atau `Beige`).
* **Secondary / Outline:** `rounded-full`, latar transparan/putih, border `1px solid #98B4C7`, teks `#1B263B`, hover latar `#EAF2F8`.
* **Subtle / On-Dark CTA:** `rounded-full`, latar `#C8D9E6`, teks `#0D1B2A` (digunakan di dalam kartu *Bab Prioritas* gelap).

### 4.2 Kartu & Sudut (*Cards & Border Radius*)

* **Kartu Editorial Standar:** `rounded-xl` (`12px`), latar `#FFFFFF`, border `1px solid #D8E6F2`, tanpa shadow berat (`shadow-none` atau `shadow-sm` sangat tipis).
* **Kartu Fokus Gelap (*Bab Prioritas*):** `rounded-xl`, latar `#0D1B2A` dengan aksen gelombang geometris SVG halus di sudut kanan (`#1B263B` / `#3D5A80` opacity rendah), teks putih & `#C8D9E6`.
* **Kotak *Callout* / *Tips* / *Contoh Bertahap*:** `rounded-lg` (`8px`), aksen garis kiri `3px solid #3D5A80` (di atas `#EAF2F8`) atau `3px solid #4B6B7C` (di atas `#F2EFE7`).

### 4.3 Pembeda Visual 3 Paket Bantuan (Suportif & Tanpa Stigma)

| Paket Bantuan | Warna Latar Banner/Badge | Warna Teks & Ikon | Garis Aksen | Mikro-kopi Pendamping |
| :--- | :--- | :--- | :--- | :--- |
| **Remedial** | **Beige** (`#F2EFE7`) | **Teal / Navy** (`#0D1B2A`) | `#4B6B7C` | *"Penguatan Konsep Dasar & Contoh Bertahap"* |
| **Reinforcement** | **Pale/Ice Blue** (`#EAF2F8`) | **Steel Blue** (`#3D5A80`) | `#3D5A80` | *"Pemantapan Penerapan & Variasi Kasus"* |
| **Advance** | **Deep Navy** (`#1B263B`) | **Sky Blue / White** (`#FFFFFF`) | `#98B4C7` | *"Pengayaan Penalaran & Analisis Lanjut"* |

---

## 5. Pola Tata Letak (*Layout Patterns*) per Halaman

### 5.1 Landing Page (`/`)

Mengadaptasi langsung ritme komposisi gambar referensi:

* **Top Utility Bar:** Tipis (`36px`), latar `#0D1B2A`, teks kecil `#C8D9E6` (label akademik: *Teknik Informatika — UIN Maulana Malik Ibrahim Malang*).
* **Navbar:** Latar putih, logo monoline **`KA` Kompleksitas Algoritma**, tautan ringkas (*Tentang*, *Materi*, *Alur Belajar*), tombol pill *Masuk* (outline) dan *Daftar* (`Steel Blue`).
* **Hero Section:** Latar `#EAF2F8` dengan aksen geometris/gelombang biru abstrak (SVG murni ringan), judul tegas, ringkasan singkat, dan tombol pill *Mulai Belajar*.
* **Section Pilar Personalisasi (Editorial Bento Grid):** 3 blok utama (*Ranking Mastery*, *Fuzzy Mamdani*, *Formatif Adaptif*) memadukan kartu putih, *Beige*, dan kartu aksen *Navy* untuk memberi ritme visual editorial.

### 5.2 Autentikasi (`/login` & `/register`)

* *Split-screen* pada desktop (`max-w-5xl`): sisi kiri berupa panel branding `#0D1B2A` dengan ilustrasi SVG geometris & ringkasan 6 bab; sisi kanan berupa formulir putih bersih (termasuk dropdown **Kelas** dan checkbox **Informed Consent** pada halaman registrasi).
* Pada layar mobile, otomatis menyusun vertikal menjadi satu kartu formulir yang ringkas.

### 5.3 Dashboard Mahasiswa (`/dashboard`)

* **State 1 — Dashboard Awal (sebelum Pretest):** Banner utama `#EAF2F8` berisi status Pretest belum dikerjakan, keterangan 36 soal dari 6 bab, dan tombol pill *Mulai Pretest*, diikuti 3 kartu placeholder (*Mastery Awal*, *Bab Prioritas*, *Urutan Belajar*).
* **State 2 — Dashboard Jalur Belajar (pasca-Pretest):**
  * **Kartu Bento Atas (Asimetris 2:1):** Kiri kartu gelap `#0D1B2A` untuk **Bab Prioritas** aktif dengan tombol *Mulai Bab X*; kanan kartu `#EAF2F8` menampilkan ringkasan progres (jumlah bab tuntas & rata-rata mastery).
  * **Tabel 6 Bab:** Menampilkan Urutan, Nama Bab, Nilai Mastery (2 desimal, `tabular-nums`), dan Badge Status (`Prioritas`, `Menunggu` dengan ikon gembok, `Tuntas`, `Selesai dengan catatan perlu penguatan`, `Belum selesai`).
  * **Banner Posttest:** Muncul mencolok di atas tabel ketika seluruh 6 bab selesai atau Admin membuka Posttest global.

### 5.4 Halaman Materi Bantuan (`/chapters/[code]/material`)

* **Single-page scrollable** terstruktur dengan 2 kolom pada desktop (`max-w-6xl`):
  * **Kolom Kiri (Utama):** Header bab + banner paket bantuan (sesuai warna Tabel 4.3), kotak *Dasar Konsep*, 3 bagian materi indikator beserta blok pseudocode (`#1B263B`), 3 kotak *Contoh Bertahap* (`#F2EFE7`), tabel perbandingan (bila ada), kotak *Catatan Penekanan*, **3 Soal Latihan Mandiri Interaktif** (pilih A–D $\rightarrow$ klik *Cek Jawaban* $\rightarrow$ tampil kunci, pembahasan & umpan balik), checkbox konfirmasi *"Saya telah mempelajari materi ini"*, serta tombol pill *Mulai Kuis*.
  * **Kolom Kanan (Sticky Anchor):** Daftar isi mini untuk melompat cepat antar indikator, contoh, dan latihan.

### 5.5 Focus Mode Asesmen (Pretest, Kuis, Formatif, Posttest)

* **Header Minimalis:** Tanpa menu navigasi utama; hanya menampilkan judul asesmen (+ kode indikator & putaran pada Formatif), status *auto-save* (`"Tersimpan 14:22"`), dan **Countdown Timer** (`tabular-nums`) dengan perubahan warna adaptif (Normal `#1B263B` $\rightarrow$ Sisa $\le 5$ mnt Amber $\rightarrow$ Sisa $\le 1$ mnt Terracotta).
* **Desktop Layout (2 Kolom):** Kiri kartu soal putih (`rounded-xl`, border `#D8E6F2`) dengan 1 soal per layar dan 4 kartu opsi A–D lebar penuh yang mudah diklik; kanan panel **Navigasi Soal** berlatar `#EAF2F8` dengan grid nomor soal (`Aktif` = `#3D5A80` teks putih, `Terjawab` = `#C8D9E6` teks `#0D1B2A`, `Belum` = putih border `#98B4C7`).
* **Mobile Layout:** Panel navigasi soal berubah menjadi **bar ringkas di atas/bawah** (`"Soal 12/36 · 12 terjawab"`) yang dapat diketuk untuk membuka *bottom sheet/drawer* berisi seluruh nomor soal.

### 5.6 Layar Ringkasan Pasca-Kuis & Pasca-Formatif

* Kartu terpusat (`max-w-2xl`) menampilkan:
  * Skor asesmen (besar, `tabular-nums`) & badge status ketuntasan bab.
  * **3 *Progress Bar* Indikator (`I1`, `I2`, `I3`)** dilengkapi garis vertikal penanda ambang ketuntasan **`70`** dan label perubahan delta (contoh: `0 → 30`).
  * **Tanpa** menampilkan kunci jawaban maupun pembahasan soal asesmen.
  * 1 tombol pill aksi utama (*"Lanjut Formatif Adaptif: B1-I1"* atau *"Kembali ke Dashboard"*).

### 5.7 Panel Admin & Simulator Fuzzy (`/admin/*`)

* **Layout:** Sidebar kiri tetap (`240px`, latar `#1B263B`, teks `#C8D9E6`, item aktif berlatar `#3D5A80` teks putih) + area kerja lebar (`max-w-7xl`, latar `#EAF2F8`/`#FFFFFF`). Responsif menjadi *drawer* menu pada tablet/mobile.
* **Halaman Simulator & Verifikator Fuzzy (`/admin/fuzzy-simulator`):**
  * Input `Mastery`, `Time Burden`, `Error-Attempt Burden`, dan dropdown **Preset 8 Skenario Verifikasi** (Tabel 3.8).
  * **Grafik SVG Kurva Fungsi Keanggotaan & Centroid:** Menampilkan kurva input/output, area agregasi hasil `MAX`, dan garis vertikal tegas pada nilai centroid $z^*$.
  * Tabel derajat keanggotaan ($\mu$) dan daftar aturan aktif `R01–R27` lengkap dengan nilai $\alpha_r$.

---

## 6. Aturan Aksesibilitas & Responsivitas

* **Target Sentuh Minimum:** Seluruh tombol *pill*, pilihan jawaban A–D, dan kotak nomor navigasi soal memiliki tinggi/area klik minimal **`40px–44px`**.
* **Focus Ring Jelas:** Semua elemen interaktif menggunakan outline fokus `2px solid #3D5A80` dengan offset `2px` untuk navigasi keyboard.
* **Breakpoint Utama:** Mobile (`< 640px`), Tablet (`640px–1024px`), Desktop (`> 1024px`). Tabel lebar pada Panel Admin dibungkus kontainer `overflow-x-auto` agar tidak mematahkan layout.