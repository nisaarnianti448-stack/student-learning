# Kompleksitas Algoritma

**Draf materi pembelajaran**

Materi untuk website pembelajaran berbasis *Personalized Learning Path* menggunakan Fuzzy Mamdani.

* **6** bab materi
* **18** indikator
* **18** paket bantuan

### Isi dokumen

Setiap bab menyediakan paket **Remedial**, **Reinforcement**, dan **Advance**. Ketiga paket mencakup indikator yang sama dengan tingkat bantuan dan kedalaman pembahasan yang berbeda.

Bagian utama memuat materi dan contoh pengerjaan. Lampiran A berisi latihan belajar, kunci jawaban, dan pembahasan. Rujukan konsep tersedia di bagian akhir.

*27 November 2026*

---

## Panduan membaca dan daftar isi

Mulai dari paket yang direkomendasikan untuk bab yang sedang dipelajari. Urutan paket pada setiap bab adalah Remedial, Reinforcement, lalu Advance.

### Peta materi dan latihan

| Bab | Materi (Hlm.) | Latihan (Hlm.) |
| :--- | :---: | :---: |
| 1\. Dasar Analisis Kompleksitas Algoritma | 4 | 22 |
| 2\. Pertumbuhan Fungsi dan Notasi Asimtotik | 7 | 25 |
| 3\. Analisis Algoritma Iteratif | 10 | 28 |
| 4\. Analisis Algoritma Rekursif | 13 | 31 |
| 5\. Kompleksitas Pencarian Linear | 16 | 34 |
| 6\. Kompleksitas Algoritma Pengurutan | 19 | 37 |
| *Ketentuan dan cara membaca kode* | 3 | — |
| *Rujukan konsep materi* | 40 | — |

### Bentuk bantuan belajar

| Paket | Deskripsi |
| :--- | :--- |
| **Remedial** | Dasar konsep, contoh langkah demi langkah, dan petunjuk. |
| **Reinforcement** | Penguatan penerapan dengan variasi contoh. |
| **Advance** | Pengayaan penalaran dan analisis lebih lanjut. |

### Kedudukan latihan

Latihan pada Lampiran A disertai pembahasan untuk membantu belajar. Jawaban latihan tidak digunakan untuk memperbarui *mastery*. Pretest, kuis bab, formatif adaptif, dan posttest menggunakan bank soal asesmen tersendiri.

---

## Ketentuan dan cara membaca kode

### Ketentuan analisis

* $n$ adalah ukuran masukan, berupa bilangan bulat positif kecuali dijelaskan lain.
* Array dan posisi pada pseudocode dimulai dari 1. Batas perulangan inklusif: `untuk i = 1 sampai n` menjalankan $n$ iterasi.
* Operasi yang dihitung dinyatakan pada setiap contoh. Perbandingan elemen, penulisan, pertukaran, pemanggilan fungsi, dan waktu eksekusi merupakan ukuran yang berbeda.
* Biaya kontrol perulangan, akses array, dan operasi lain tidak dimasukkan ke hitungan eksak jika contoh hanya meminta satu operasi tertentu. Kesimpulan kompleksitas mengasumsikan operasi dasar berbiaya konstan.
* Semua logaritma pada contoh numerik memakai basis 2. Untuk pembagian seimbang dan hitungan tingkat eksak Merge Sort, $n$ diasumsikan pangkat dua.
* $O$ menyatakan batas atas, $\Omega$ batas bawah, dan $\Theta$ batas ketat untuk fungsi biaya yang sedang dianalisis.
* Kelas kasus terbaik, rata-rata, atau terburuk selalu disebutkan bila diperlukan.
* Perhitungan menggunakan model operasi dasar. Biaya bilangan berukuran sangat besar dan optimasi khusus bahasa pemrograman tidak dimodelkan.

### Arti kode dalam dokumen

* **B1**: Bab 1; **B2** sampai **B6** menunjukkan nomor bab berikutnya.
* **B1-12**: Indikator kedua pada Bab 1.
* **B1-R**: Paket Remedial Bab 1. Huruf **N** menunjukkan Reinforcement dan **A** menunjukkan Advance.
* **B1-R-C2**: Contoh kedua pada paket Remedial Bab 1.
* **B1-R-L2**: Latihan kedua pada paket Remedial Bab 1. Kode latihan berbeda dari kode butir asesmen dalam bank soal.

### Cara membaca contoh

Baca penjelasan konsep terlebih dahulu, kemudian ikuti contoh beserta asumsi dan langkah hitungnya. Kode contoh hanya membantu menemukan bagian yang ingin dibahas atau diperbaiki.

---

## Bab 1: Dasar Analisis Kompleksitas Algoritma

### Indikator pembelajaran

* **B1-11**: Menentukan ukuran masukan dan menjelaskan dasar perbandingan efisiensi algoritma.
* **B1-12**: Menentukan operasi dasar dan menghitung frekuensinya pada model biaya yang diberikan.
* **B1-13**: Membedakan *best case*, *average case*, dan *worst case* berdasarkan biaya pada masukan berukuran sama.

**Dasar konsep:** analisis menghubungkan ukuran masukan dengan banyaknya pekerjaan algoritma. Pilihan operasi dan kasus masukan memengaruhi fungsi biaya. Pengukuran detik perlu memperhatikan perangkat dan kondisi eksekusi, sedangkan model operasi membantu membandingkan algoritma dengan ukuran yang sama.\
**Bacaan konsep:** R1 dan R6.

---

### Paket Remedial (B1-R)

#### B1-11 Ukuran masukan dan perbandingan yang setara

Ukuran masukan menjawab pertanyaan berapa banyak data yang diproses. Untuk daftar nilai, $n$ adalah jumlah nilai, bukan nilai tertinggi di dalam daftar. Saat membandingkan dua algoritma, gunakan tugas, ukuran masukan, dan operasi yang sama.

> **Contoh B1-R-C1.** Sebuah daftar memuat 13 nilai. Algoritma $P$ memakai $3n + 2$ penjumlahan dan $Q$ memakai $5n$ penjumlahan. Masukkan $n = 13$; $P$ memakai 41 dan $Q$ memakai 65 penjumlahan. $P$ menggunakan 24 penjumlahan lebih sedikit. Hasil ini membandingkan model operasi pada ukuran tersebut; belum menyatakan waktu dalam detik.

#### B1-12 Memilih operasi dasar

Jika tujuan pemeriksaan adalah menghitung nilai yang memenuhi syarat, satu perbandingan nilai dengan batas dapat dijadikan operasi dasar. Hitung berapa kali perbandingan itu dijalankan. Jangan mengubah operasi yang dihitung di tengah penyelesaian.

```text
untuk i = 1 sampai n:
    jika nilai[i] >= 60:
        jumlah = jumlah + 1
```

> **Contoh B1-R-C2.** Untuk $n = 7$, perbandingan `nilai[i] >= 60` terjadi 7 kali meskipun hanya 3 nilai memenuhi syarat. Penambahan `jumlah` terjadi 3 kali. Kedua hitungan berbeda karena mengukur operasi yang berbeda.

#### B1-13 Kasus terbaik, rata-rata, dan terburuk

Bandingkan beberapa masukan yang ukurannya sama. Kasus terbaik memiliki biaya paling kecil, kasus terburuk paling besar, dan rata-rata memerlukan informasi peluang setiap kejadian.

> **Contoh B1-R-C3.** Tiga kejadian berukuran sama memiliki biaya 2, 5, dan 8 perbandingan dengan peluang masing-masing $1/3$. Biaya terbaik 2, terburuk 8, dan rata-rata $(2 + 5 + 8)/3 = 5$. Nilai rata-rata bukan selalu titik tengah; hasil itu bergantung pada peluang yang diberikan.

> **Model operasi vs. detik:** Tentukan $n$ dan operasi yang diukur sebelum membandingkan. Uji waktu pada perangkat yang sama dapat melengkapi hitungan operasi.\
> *Sumber: Presentation 01 hlm. 5-8; Presentation 02 slide 2-6, 10*

---

### Paket Reinforcement (B1-N)

#### B1-11 Membandingkan fungsi biaya

Perbandingan pada satu nilai $n$ dapat berbeda dari perbandingan pada nilai lain. Tetapkan ukuran yang sedang dibahas, lalu substitusikan ke kedua fungsi. Kesimpulan tentang ukuran besar memerlukan pembahasan pertumbuhan pada Bab 2.

> **Contoh B1-N-C1.** Dua metode pada $n = 11$ memiliki biaya $P(n) = 2n + 15$ dan $Q(n) = 4n + 1$. $P(11) = 37$ dan $Q(11) = 45$, sehingga selisihnya 8 operasi. Ketika $n = 3$, $P(3) = 21$ dan $Q(3) = 13$, urutannya berubah. Konstanta dapat berpengaruh pada masukan kecil.

#### B1-12 Menggabungkan tahapan

Hitung biaya setiap tahap menurut operasi yang diminta, kemudian jumlahkan. Tahapan berurutan tidak dikalikan. Perhatikan apakah tahap lanjutan memproses seluruh data atau hanya data yang lolos.

> **Contoh B1-N-C2.** Sebanyak 15 berkas diperiksa sekali. Dari jumlah itu, 6 berkas lolos dan masing-masing mendapat 2 pemeriksaan tambahan. Total perbandingan adalah $15 + 2 \times 6 = 27$. Angka $15 \times 6$ tidak menggambarkan alur dua tahap tersebut.

#### B1-13 Rata-rata berbobot

Jika kejadian tidak sama mungkin, kalikan setiap biaya dengan peluangnya. Pastikan seluruh peluang berjumlah 1.

> **Contoh B1-N-C3.** Biaya 2, 6, dan 10 memiliki peluang 0,5; 0,3; dan 0,2. Rata-ratanya $2(0,5) + 6(0,3) + 10(0,2) = 4,8$. Biaya terbaik tetap 2 dan terburuk tetap 10 karena keduanya mungkin terjadi. Membagi 18 dengan 3 akan mengabaikan distribusi peluang.

> **Model operasi vs. detik:** Periksa apakah kedua metode memakai data, pekerjaan, dan satuan biaya yang sama. Pada fungsi pencari maksimum, pilih jumlah elemen dan jumlah perbandingan nilai.\
> *Sumber: Presentation 01 hlm. 5-8; Presentation 02 slide 2-6, 10*

---

### Paket Advance (B1-A)

#### B1-11 Menentukan batas perubahan pilihan

Perbandingan fungsi dapat ditulis sebagai pertidaksamaan untuk menentukan ukuran saat suatu metode lebih hemat. Ketentuan operasi dan pekerjaan yang diselesaikan tetap harus sama.

> **Contoh B1-A-C1.** $P(n) = 6n + 12$ dan $Q(n) = 9n$. Syarat $P$ lebih hemat adalah $6n + 12 < 9n$, sehingga $n > 4$. Keduanya sama pada $n = 4$. Untuk $n$ bulat positif, $P$ mulai lebih hemat pada $n = 5$. Pernyataan ini berasal dari model yang diberikan, bukan hasil pengukuran perangkat.

#### B1-12 Biaya yang bergantung pada hasil tahap awal

> **Contoh B1-A-C2.** Pemeriksaan awal selalu memerlukan $n$ perbandingan. Jika $r$ data lolos, setiap data itu menerima 4 perbandingan tambahan. Fungsi biayanya $C(n, r) = n + 4r$, dengan $0 \le r \le n$. Pada $n = 14$ dan $r = 5$, $C = 34$; untuk $n$ yang sama, biaya yang mungkin berkisar dari 14 sampai 70. Menyebut $n$ saja belum menentukan biaya eksaknya.

#### B1-13 Membandingkan metode melalui distribusi

> **Contoh B1-A-C3.** Dua kondisi berukuran sama memiliki peluang 0,8 dan 0,2. Metode $P$ berbiaya 2 dan 20, sedangkan $Q$ berbiaya 7 pada kedua kondisi. Rata-rata $P = 5,6$ dan $Q = 7$. $P$ lebih rendah pada ukuran rata-rata, tetapi biaya terburuk $P = 20$ melebihi $Q = 7$. Pilihan bergantung pada apakah sasaran analisis berupa rata-rata atau jaminan biaya terburuk.

> **Model operasi vs. detik:** Jika dua fungsi biaya berpotongan, jelaskan pilihan untuk ukuran kecil dan besar. Selisih operasi pada satu ukuran belum cukup untuk menyimpulkan laju pertumbuhan.\
> *Sumber: Presentation 01 hlm. 5-8; Presentation 02 slide 2-6, 10*

---

## Bab 2: Pertumbuhan Fungsi dan Notasi Asimtotik

### Indikator pembelajaran

* **B2-11**: Menafsirkan Big-$O$, Big-$\Omega$, dan Big-$\Theta$ sebagai batas pertumbuhan fungsi.
* **B2-12**: Membedakan dan membandingkan laju pertumbuhan konstan, logaritmik, linear, kuadratik, dan eksponensial.
* **B2-13**: Menentukan kelas pertumbuhan ketat suatu fungsi biaya dari komponen yang dominan.

**Dasar konsep:** notasi asimtotik membahas pertumbuhan ketika $n$ membesar. Untuk fungsi biaya tak negatif, $O$ memberi batas atas sampai faktor konstan; $\Omega$ memberi batas bawah; $\Theta$ memberi kedua batas dengan kelas fungsi yang sama. Analisis kasus dan jenis batas adalah dua hal berbeda.\
**Bacaan konsep:** R3, R4, dan R5.

---

### Paket Remedial (B2-R)

#### B2-11 Membaca tiga notasi

Untuk $n$ yang cukup besar, $T(n)$ berada dalam $O(g(n))$ bila $T(n) \le c \cdot g(n)$ untuk suatu konstanta positif $c$. Notasi $\Omega$ membalik arah pertidaksamaan, sedangkan $\Theta$ membutuhkan batas bawah dan atas. Nilai ambang $n_0$ menentukan mulai ukuran mana batas berlaku.

> **Contoh B2-R-C1.** $T(n) = 5n + 2$. Untuk $n \ge 1$, $5n \le T(n) \le 7n$ karena $2 \le 2n$. Jadi $T(n)$ berada dalam $\Omega(n)$, $O(n)$, dan $\Theta(n)$. Konstanta 5 dan 7 boleh berbeda. $O(n)$ di sini berbicara tentang batas fungsi $T$, bukan otomatis tentang kasus terburuk algoritma.

#### B2-12 Mengamati pola pertumbuhan

Urutan kelas dasar dari pertumbuhan lebih lambat ke lebih cepat adalah konstan, logaritmik, linear, kuadratik, lalu eksponensial. Urutan ini membandingkan perilaku ketika $n$ membesar; nilai pada satu ukuran kecil belum cukup.

> **Contoh B2-R-C2.** Untuk fungsi $1$, $\log_2 n$, $n$, $n^2$, dan $2^n$ pada $n = 8$, nilainya $1, 3, 8, 64$, dan $256$. Ketika $n = 16$, nilainya $1, 4, 16, 256$, dan $65.536$. Fungsi linear menjadi dua kali, kuadratik menjadi empat kali, dan logaritma bertambah satu.

#### B2-13 Memilih komponen dominan

Pada penjumlahan polinom dengan koefisien utama positif, suku berpangkat terbesar menentukan kelas ketat. Koefisien tetap masih digunakan ketika menghitung jumlah operasi eksak.

> **Contoh B2-R-C3.** $T(n) = 3n^2 + 7n + 4$ memiliki komponen dominan $n^2$ sehingga kelas ketatnya $\Theta(n^2)$. Pada $n = 6$, biaya eksaknya $108 + 42 + 4 = 154$, bukan 36. Kelas pertumbuhan dan nilai biaya merupakan jawaban untuk dua pertanyaan berbeda.

> **Pembuktian batas:** Untuk setiap $n \ge n_0$, tunjukkan $T(n) \le c \cdot g(n)$ untuk $O$, $T(n) \ge c \cdot g(n)$ untuk $\Omega$, atau keduanya untuk $\Theta$.\
> *Sumber: Presentation 03 slide 4-11; Presentation 04 slide 3-8*

---

### Paket Reinforcement (B2-N)

#### B2-11 Menentukan konstanta batas

> **Contoh B2-N-C1.** Untuk $T(n) = 4n^2 + 7n + 2$ dan $n \ge 1$, berlaku $7n \le 7n^2$ serta $2 \le 2n^2$. Dengan demikian $T(n) \le 13n^2$. Batas bawah $T(n) \ge 4n^2$ juga berlaku. Kita dapat memilih $c_1 = 4$, $c_2 = 13$, dan $n_0 = 1$ untuk menyatakan $\Theta(n^2)$. Satu pilihan konstanta yang sah sudah cukup; tidak harus nilai paling kecil.

#### B2-12 Menghubungkan perubahan ukuran dengan biaya

> **Contoh B2-N-C2.** Jika $n$ berubah dari 5 menjadi 10, fungsi $3n$ berubah dari 15 menjadi 30, sedangkan $2^n$ berubah dari 32 menjadi 1.024. Faktor pertumbuhannya masing-masing 2 dan 32. Menggandakan ukuran tidak berarti menggandakan semua jenis fungsi.

#### B2-13 Menyederhanakan sebelum menentukan dominasi

> **Contoh B2-N-C3.** Pada $T(n) = 2(n + 1)^2 + 3n$, uraikan kuadrat: $T(n) = 2n^2 + 7n + 2$. Kelas ketatnya $\Theta(n^2)$. Penulisan bentuk awal tidak mengubah hasil; yang diperlukan ialah mengenali pangkat terbesar setelah seluruh operasi aljabar dikerjakan.

> **Pembuktian batas:** Contoh penggandaan menurut hierarki slide: $\log_2(2n)$ naik satu, sedangkan $(2n)^2$ menjadi empat kali $n^2$.\
> *Sumber: Presentation 03 slide 4-11; Presentation 04 slide 3-8*

---

### Paket Advance (B2-A)

#### B2-11 Memeriksa batas yang benar tetapi kurang ketat

> **Contoh B2-A-C1.** Fungsi $T(n) = 7n + 9$ berada dalam $O(n^2)$ karena untuk $n \ge 1$ berlaku $7n + 9 \le 16n^2$. Namun fungsi itu juga memenuhi $7n \le T(n) \le 16n$, sehingga kelas ketatnya $\Theta(n)$. Pernyataan $O(n^2)$ sah, tetapi tidak memberikan batas atas paling informatif untuk fungsi tersebut. Kesalahan yang perlu dihindari ialah menganggap setiap pernyataan $O$ sudah menunjukkan kelas ketat.

#### B2-12 Membaca dominasi dan perpotongan

> **Contoh B2-A-C2.** Bandingkan $P(n) = 50n$ dan $Q(n) = n^2$. Pada $n = 10$, $P = 500$ dan $Q = 100$. Pada $n = 100$, $P = 5.000$ dan $Q = 10.000$. Keduanya sama pada $n = 50$. Contoh ini menunjukkan mengapa pertumbuhan lebih lambat belum menjamin biaya lebih kecil pada setiap ukuran.

#### B2-13 Memeriksa pembatalan suku

> **Contoh B2-A-C3.** $T(n) = (n + 2)^2 - n^2 = 4n + 4$. Walaupun bentuk awal menampilkan $n^2$, suku kuadrat saling menghilangkan sehingga kelas ketatnya $\Theta(n)$. Untuk $U(n) = 2^n + n^2$, komponen eksponensial mendominasi dan kelas ketatnya $\Theta(2^n)$. Lakukan penyederhanaan lengkap sebelum memilih komponen dominan.

> **Pembuktian batas:** Gunakan $g(n)$ yang sama ketika memasangkan batas atas dan bawah. Sederhanakan fungsi biaya sebelum memilih suku dominan, terutama jika suku utama dapat saling hapus.\
> *Sumber: Presentation 03 slide 4-11; Presentation 04 slide 3-8*

---

## Bab 3: Analisis Algoritma Iteratif

### Indikator pembelajaran

* **B3-11**: Menentukan jalur yang dieksekusi dan menghitung biaya operasi pada struktur percabangan.
* **B3-12**: Menghitung jumlah iterasi atau operasi serta menentukan kompleksitas perulangan tunggal.
* **B3-13**: Menghitung jumlah operasi serta menentukan kompleksitas perulangan bersarang dari batas iterasinya.

**Dasar konsep:** biaya percabangan mengikuti jalur yang dijalankan. Untuk perulangan, tulis banyak iterasi dan pekerjaan setiap iterasi. Batas yang bergantung pada indeks luar perlu dijumlahkan sesuai nilainya.\
**Bacaan konsep:** R1 dan R6; contoh dan penurunan berikut memakai model operasi yang dinyatakan.

---

### Paket Remedial (B3-R)

#### B3-11 Menelusuri jalur percabangan

```text
jika x > 10:
    lakukan 4 penjumlahan
selain itu:
    lakukan 7 penjumlahan
```

> **Contoh B3-R-C1.** Untuk $x = 13$, kondisi benar sehingga dijalankan 4 penjumlahan. Untuk $x = 8$, kondisi salah dan dijalankan 7 penjumlahan. Pada satu pemanggilan, kedua cabang tidak dijumlahkan menjadi 11. Bila ukuran yang diminta hanya penjumlahan, pemeriksaan $x > 10$ tidak ikut dihitung sebagai penjumlahan. Karena kedua cabang memiliki panjang tetap, biaya total struktur ini $\Theta(1)$.

#### B3-12 Menghitung perulangan tunggal

```text
untuk i = 1 sampai n:
    s = s + 2
```

> **Contoh B3-R-C2.** Jika $n = 6$, $i$ bernilai $1, 2, 3, 4, 5,$ dan $6$. Pernyataan penjumlahan dikerjakan 6 kali. Secara umum jumlahnya $n$ dan kelas ketatnya $\Theta(n)$. Cara aman ialah menuliskan nilai awal, nilai akhir yang masih diizinkan, dan perubahan indeks. Kesalahan satu iterasi sering muncul karena lupa bahwa batas akhir inklusif.

#### B3-13 Perulangan bersarang dengan batas mandiri

```text
untuk i = 1 sampai n:
    untuk j = 1 sampai 3:
        s = s + 1
```

> **Contoh B3-R-C3.** Saat $n = 4$, terdapat 4 putaran luar; setiap putaran menjalankan 3 penjumlahan. Total 12, dan secara umum $3n$. Kompleksitasnya $\Theta(n)$. Dua perulangan bersarang tidak otomatis berarti $\Theta(n^2)$; lihat apakah kedua batas bertambah bersama $n$.

> **Penelusuran kode:** Catat hasil kondisi, nilai indeks, dan satu operasi yang diukur. Untuk `IF-ELSE`, hanya badan cabang terpilih yang berjalan.\
> *Sumber: RPS pertemuan 4; Presentation 05 slide 4-9*

---

### Paket Reinforcement (B3-N)

#### B3-11 Percabangan yang memuat perulangan

```text
jika mode = 1:
    ulangi n kali: s = s + 1
selain itu:
    ulangi 2n kali: s = s + 1
```

> **Contoh B3-N-C1.** Jika $n = 7$ dan `mode = 1`, penjumlahan berlangsung 7 kali; bila `mode` selain 1, jumlahnya 14. Kedua cabang $\Theta(n)$, meskipun biaya eksaknya berbeda. Biaya satu eksekusi tetap diambil dari cabang terpilih.

#### B3-12 Langkah indeks yang lebih besar

> **Contoh B3-N-C2.** Perulangan $i = 3$ sampai $n$ dengan langkah 2 memiliki indeks $3, 5, 7,$ dan seterusnya. Untuk $n = 12$ indeks terakhir 11 dan terdapat 5 iterasi. Untuk $n \ge 3$ banyaknya iterasi adalah $\lfloor (n - 3)/2 \rfloor + 1$. Karena langkah 2 tetap, kompleksitasnya $\Theta(n)$ bila pekerjaan setiap iterasi konstan.

#### B3-13 Batas dalam yang bergantung pada indeks luar

```text
untuk i = 1 sampai n:
    untuk j = 1 sampai i:
        s = s + 1
```

> **Contoh B3-N-C3.** Pada $n = 5$, banyak penjumlahan setiap putaran luar adalah $1, 2, 3, 4,$ dan $5$. Total 15. Secara umum jumlahnya $n(n + 1)/2$, sehingga kelas ketatnya $\Theta(n^2)$. Mengalikan $n$ dengan $n$ memberi batas atas, tetapi tidak memberi hitungan eksak pola segitiga ini.

> **Penelusuran kode:** Terjemahkan `range(a, b)` ke nilai `a` sampai `b-1` jika langkahnya satu. Untuk loop dalam dengan batas bergantung pada $i$, buat satu baris hitungan per nilai $i$.\
> *Sumber: RPS pertemuan 4; Presentation 05 slide 4-9*

---

### Paket Advance (B3-A)

#### B3-11 Memisahkan biaya cabang dan kasus

> **Contoh B3-A-C1.** Suatu kondisi memilih antara $n$ operasi dan $n^2$ operasi. Untuk $n = 9$, biayanya 9 atau 81. Jika kedua kondisi mungkin pada setiap ukuran, kasus terbaik tumbuh $\Theta(n)$ dan terburuk $\Theta(n^2)$. Bila cabang linear berpeluang 0,9 dan cabang kuadratik 0,1, biaya rata-ratanya $0,9n + 0,1n^2$, yang masih $\Theta(n^2)$. Peluang ini merupakan asumsi contoh, bukan peluang bawaan struktur `IF`.

#### B3-12 Perulangan dengan perubahan indeks perkalian

```text
i = 1
selama i <= n:
    lakukan satu operasi inti
    i = 2 * i
```

> **Contoh B3-A-C2.** Untuk $n = 20$, $i$ bernilai $1, 2, 4, 8,$ dan $16$, lalu menjadi $32$ dan berhenti. Ada 5 operasi inti. Secara umum, untuk $n \ge 1$ jumlahnya $\lfloor \log_2 n \rfloor + 1$ sehingga kompleksitasnya $\Theta(\log n)$ ketika $n$ membesar. Satu perulangan dapat bersifat logaritmik jika indeksnya bertambah secara perkalian.

#### B3-13 Menggabungkan dua bagian bersarang

> **Contoh B3-A-C3.** Bagian pertama memiliki $i = 1$ sampai $n$ dan $j = 1$ sampai $i$, sehingga biayanya $n(n + 1)/2$. Setelah selesai, bagian kedua memiliki $n$ putaran luar dan 2 operasi per putaran, sehingga biayanya $2n$. Total $n(n + 1)/2 + 2n = (n^2 + 5n)/2$. Pada $n = 6$ totalnya $21 + 12 = 33$; kelas ketatnya $\Theta(n^2)$. Tahapan berurutan dijumlahkan setelah biaya masing-masing ditentukan.

> **Penelusuran kode:** Bandingkan batas independen dan dependen. Jika loop dalam berjalan $n - i$ kali untuk $i = 1$ sampai $n - 1$, jumlahkan $(n - 1) + \dots + 1$; uji dengan $n$ kecil sebelum menyimpulkan $\Theta(n^2)$.\
> *Sumber: RPS pertemuan 4; Presentation 05 slide 4-9*

---

## Bab 4: Analisis Algoritma Rekursif

### Indikator pembelajaran

* **B4-11**: Mengidentifikasi kasus dasar dan menelusuri alur pemanggilan pada rekursi sederhana.
* **B4-12**: Menyusun atau menafsirkan relasi rekurensi yang sesuai dengan satu langkah rekursi dan kasus dasarnya.
* **B4-13**: Menghitung jumlah pemanggilan atau biaya total dengan menelusuri pohon rekursi sederhana.

**Dasar konsep:** rekursi menyelesaikan masalah melalui pemanggilan dengan ukuran lebih kecil sampai mencapai kasus dasar. Relasi rekurensi menjumlahkan biaya pemanggilan rekursif dan pekerjaan lokal. Banyak hasil yang dikembalikan, banyak pemanggilan, dan banyak operasi aritmetika perlu dibedakan.\
**Bacaan konsep:** R7 dan R8.

---

### Paket Remedial (B4-R)

#### B4-11 Kasus dasar dan alur pemanggilan

```text
faktorial(n):
    jika n = 1:
        kembalikan 1       // n bilangan bulat positif
    kembalikan n * faktorial(n - 1)
```

> **Contoh B4-R-C1.** Untuk $n = 4$, urutan argumen turun adalah $4, 3, 2, 1$. Pemanggilan pada $n = 1$ berhenti tanpa memanggil fungsi lagi. Nilai kembali naik sebagai $1, 2, 6,$ dan $24$. Ada 4 pemanggilan termasuk pemanggilan awal dan dasar, serta 3 perkalian. Angka 24 adalah hasil faktorial, bukan banyak pemanggilan. Batas $n$ positif sesuai spesifikasi contoh.

#### B4-12 Menulis rekurensi dari operasi yang dipilih

> **Contoh B4-R-C2.** Untuk menghitung jumlah pemanggilan fungsi faktorial di atas, gunakan $C(1) = 1$. Pada $n > 1$ terdapat satu pemanggilan saat ini dan seluruh pemanggilan untuk $n - 1$, sehingga $C(n) = C(n - 1) + 1$. Uraikan: $C(4) = C(3) + 1 = C(2) + 2 = C(1) + 3 = 4$. Bila menghitung perkalian, basisnya berbeda: $M(1) = 0$ dan $M(n) = M(n - 1) + 1$.

#### B4-13 Menghitung simpul pohon

> **Contoh B4-R-C3.** Bayangkan fungsi $G(n)$ yang untuk $n > 1$ memanggil $G(n/2)$ dua kali; $G(1)$ berhenti. Ambil $n = 4$. Tingkat pertama memuat satu $G(4)$, tingkat berikutnya dua $G(2)$, dan tingkat terakhir empat $G(1)$. Total $1 + 2 + 4 = 7$ pemanggilan. Pemanggilan dasar tetap dihitung meskipun tidak menghasilkan anak. Pada model satu unit biaya setiap pemanggilan, biaya total juga 7.

> **Jejak faktorial:** Tuliskan argumen saat turun dan hasil saat kembali. Dengan basis 1, `faktorial(4)` mempunyai 4 pemanggilan, 3 perkalian, dan hasil 24.\
> *Sumber: Presentation 06 slide 3-4; RPS pertemuan 6*

---

### Paket Reinforcement (B4-N)

#### B4-11 Menelusuri saat turun dan saat kembali

> **Contoh B4-N-C1.** Pada `faktorial(6)`, urutan turun $6, 5, 4, 3, 2, 1$ dan nilai kembali $1, 2, 6, 24, 120, 720$. Terdapat 6 pemanggilan dan 5 perkalian. Saat fungsi menunggu hasil anak, pemanggilan itu belum selesai; perkalian dilakukan setelah hasil anak tersedia. Penelusuran perlu membedakan fase turun dan kembali.

#### B4-12 Mengubah besar pengurangan dan biaya lokal

> **Contoh B4-N-C2.** Sebuah fungsi untuk $n$ ganjil positif berhenti pada $n = 1$ dengan biaya 1. Untuk $n > 1$, fungsi memanggil ukuran $n - 2$ dan melakukan 3 unit pekerjaan lokal. Rekurensinya $T(1) = 1$ dan $T(n) = T(n - 2) + 3$. Pada $n = 9$, urutan argumennya $9, 7, 5, 3, 1$. Ada empat simpul non-dasar, sehingga $T(9) = 4 \times 3 + 1 = 13$. Jumlah simpul 5 tidak sama dengan biaya total 13.

#### B4-13 Biaya daun dan simpul internal

> **Contoh B4-N-C3.** Pada pohon $G(8)$ yang membelah dua sampai ukuran 1, jumlah simpul per tingkat adalah $1, 2, 4,$ dan $8$. Total pemanggilan 15, dengan 7 simpul internal dan 8 daun. Jika biaya lokal setiap simpul internal 2 dan setiap daun 1, biaya total $= 7 \times 2 + 8 \times 1 = 22$. Biaya ini tidak memasukkan biaya anak lagi ke biaya lokal orang tua.

> **Jejak faktorial:** Mulai dari operasi yang ditanya. Untuk basis 1, kasus dasar menyumbang satu pemanggilan dan nol perkalian. Pakai satuan yang sama pada seluruh relasi rekurensi.\
> *Sumber: Presentation 06 slide 3-4; RPS pertemuan 6*

---

### Paket Advance (B4-A)

#### B4-11 Menilai apakah kasus dasar dapat dicapai

> **Contoh B4-A-C1.** Fungsi menerima $n$ ganjil positif dan menurunkan argumen dua setiap langkah. Kasus dasar $n = 1$ dapat dicapai: untuk $n = 11$ urutannya $11, 9, 7, 5, 3, 1$. Jika fungsi yang sama diizinkan menerima $n$ genap tetapi hanya berhenti saat $n = 1$, urutan $10, 8, 6, 4, 2, 0, \dots$ tidak mencapai dasar. Spesifikasi masukan atau kondisi dasar harus diperbaiki. Dalam contoh biaya berikut, domain selalu dinyatakan terlebih dahulu.

#### B4-12 Biaya lokal yang berubah

> **Contoh B4-A-C2.** Untuk $n$ bulat positif, $T(1) = 1$ dan $T(n) = T(n - 1) + n$. Setiap pengurangan ukuran tidak menambah biaya konstan; biaya lokalnya mengikuti $n$. Untuk $n = 5$, $T(5) = 5 + 4 + 3 + 2 + 1 = 15$. Secara umum $T(n) = n(n + 1)/2$ dan kelas ketatnya $\Theta(n^2)$. Satu panggilan anak per simpul belum menjamin biaya linear.

#### B4-13 Menjumlahkan biaya per tingkat

> **Contoh B4-A-C3.** Pada $n$ pangkat dua, sebuah pohon membelah ukuran menjadi dua sampai 1. Setiap simpul non-dasar berukuran $m$ memakai biaya lokal $m$; setiap daun memakai 1. Untuk $n = 8$, biaya tingkat non-dasar adalah $8$, $2 \times 4 = 8$, dan $4 \times 2 = 8$. Delapan daun menambah 8, sehingga total 32. Ada $\log_2 n$ tingkat non-dasar dengan biaya $n$ tiap tingkat dan $n$ biaya daun:
>
> $$
> T(n) = n \log_2 n + n \quad \text{untuk model biaya tersebut dan } n = 2^k.
> $$
>
> Kelas ketatnya $\Theta(n \log n)$. Jumlah pemanggilan pada pohon yang sama tetap $2n - 1$; hitungan simpul dan jumlah biaya lokal menjawab pertanyaan berbeda.

> **Jejak faktorial:** Uji apakah setiap cabang benar-benar mencapai basis. Jika argumen berkurang dua dan basisnya 1, hanya masukan ganjil positif yang dijamin mencapai 1.\
> *Sumber: Presentation 06 slide 3-4; RPS pertemuan 6*

---

## Bab 5: Kompleksitas Pencarian Linear

### Indikator pembelajaran

* **B5-11**: Menelusuri pencarian linear dan menghitung jumlah perbandingan pada masukan tertentu.
* **B5-12**: Menentukan kondisi, jumlah perbandingan, atau kompleksitas kasus terbaik dan terburuk pencarian linear.
* **B5-13**: Menghitung atau menafsirkan rata-rata jumlah perbandingan pencarian linear dengan asumsi peluang yang dinyatakan.

**Dasar konsep:** pencarian linear memeriksa elemen satu per satu sampai menemukan kecocokan pertama atau sampai daftar habis. Biaya utama yang dihitung pada bab ini adalah perbandingan kunci pencarian dengan elemen. Rata-rata bergantung pada peluang posisi dan peluang target tidak ada.\
**Bacaan konsep:** R9; kaitan kasus dan pertumbuhan dibahas pada R1.

---

### Paket Remedial (B5-R)

#### B5-11 Mengikuti urutan pemeriksaan

```text
cari_linear(A, n, kunci):
    untuk i = 1 sampai n:
        jika A[i] = kunci:
            kembalikan i
    kembalikan -1
```

> **Contoh B5-R-C1.** $A = [14, 5, 19, 8, 11, 3]$ dan $\text{kunci} = 8$. Perbandingan berturut-turut adalah 14 dengan 8, 5 dengan 8, 19 dengan 8, lalu 8 dengan 8. Pencarian berhenti pada posisi 4 sehingga ada 4 perbandingan. Nilai setelah posisi itu tidak diperiksa. Bila kunci muncul berulang, algoritma mengembalikan kecocokan pertama.

#### B5-12 Menghubungkan posisi dan kasus

> **Contoh B5-R-C2.** Untuk daftar 6 elemen, kunci pada posisi pertama membutuhkan 1 perbandingan. Jika kunci pada posisi keenam, ada 6 perbandingan; jika tidak ada, jumlahnya juga 6. Untuk $n$ elemen, biaya terbaik 1 atau $\Theta(1)$, sedangkan biaya terburuk $n$ atau $\Theta(n)$. Semua kasus itu membandingkan masukan dengan ukuran $n$ yang sama.

#### B5-13 Rata-rata pencarian berhasil

> **Contoh B5-R-C3.** Misalkan kunci pasti ada tepat sekali dalam daftar 7 elemen dan setiap posisi memiliki peluang $1/7$. Biaya pada ketujuh posisi adalah $1, 2, 3, 4, 5, 6,$ dan $7$. Rata-ratanya $28/7 = 4$. Secara umum pada asumsi ini, rata-rata adalah $(n + 1)/2$ dan tumbuh $\Theta(n)$.

> **Matriks kasus pencarian:** Indeks $A[0]$ di slide adalah elemen pertama. Dalam pseudocode dokumen, posisinya 1. Keduanya memerlukan satu perbandingan bila langsung cocok.\
> *Sumber: Presentation 02 slide 10-12; RPS pertemuan 2*

---

### Paket Reinforcement (B5-N)

#### B5-11 Menelusuri kunci berulang

> **Contoh B5-N-C1.** Pada $A = [6, 18, 4, 18, 9, 2]$, pencarian kunci 18 berhenti pada posisi 2 dengan 2 perbandingan. Kemunculan pada posisi 4 tidak diperiksa. Untuk kunci 7, seluruh 6 elemen diperiksa dan fungsi mengembalikan $-1$. Nilai yang dikembalikan bukan jumlah perbandingan; $-1$ hanya penanda tidak ditemukan.

#### B5-12 Menjelaskan biaya pada daftar yang sudah terurut

> **Contoh B5-N-C2.** Daftar $[2, 5, 8, 12, 17, 21]$ sudah terurut, tetapi pseudocode B5-R tetap memeriksa elemen satu per satu dan hanya berhenti ketika sama atau daftar habis. Untuk kunci 1 yang tidak ada, tetap dilakukan 6 perbandingan. Sifat terurut saja tidak mengubah algoritma. Dengan pseudocode tersebut, kasus terburuk tetap $\Theta(n)$.

#### B5-13 Memasukkan kemungkinan target tidak ada

> **Contoh B5-N-C3.** Daftar berisi 9 elemen unik. Peluang kunci tidak ada 0,25; jika ada, masing-masing posisi sama mungkin. Rata-rata ketika berhasil adalah 5 dan ketika gagal adalah 9. Gabungan rata-rata $= 0,75 \times 5 + 0,25 \times 9 = 6$. Probabilitas keberhasilan dan kegagalan sudah mencakup seluruh kejadian.
>
> $$
> E[C] = (1 - q)\frac{n + 1}{2} + qn
> $$
>
> Pada rumus ini $q$ adalah peluang target tidak ada; peluang posisi yang sama diberlakukan dengan syarat target ada. Jika $q = 0$, model kembali ke pencarian yang selalu berhasil.

> **Matriks kasus pencarian:** Target di tengah pada slide membantu membayangkan biaya tipikal. Jika target pasti ada dan posisi 1 sampai $n$ sama mungkin, nilai eksaknya $(n + 1)/2$.\
> *Sumber: Presentation 02 slide 10-12; RPS pertemuan 2*

---

### Paket Advance (B5-A)

#### B5-11 Memisahkan nilai elemen dan posisi

> **Contoh B5-A-C1.** $A = [25, 7, 42, 13, 31, 7, 18]$ dan $\text{kunci} = 7$. Nilai kunci 7, posisi hasil 2, dan jumlah perbandingan 2 merupakan tiga informasi berbeda. Jika $\text{kunci} = 18$, hasil posisinya 7 dan jumlah perbandingan 7. Jika $\text{kunci} = 99$, hasil $-1$ dan jumlah perbandingan tetap 7. Penelusuran mengikuti urutan data, bukan besar nilai kunci.

#### B5-12 Kasus pada kumpulan masukan yang dibatasi

> **Contoh B5-A-C2.** Daftar berisi 10 elemen dan kunci dijamin ada hanya pada posisi 3 sampai 7. Algoritma tetap memulai pemeriksaan dari posisi 1. Dalam kumpulan masukan terbatas ini, biaya terbaik 3 dan terburuk 7. Jika jaminan keberadaan dihapus sehingga kunci mungkin tidak ada, biaya terburuk kembali 10. Nyatakan kumpulan masukan yang diizinkan sebelum menentukan ekstremnya.

#### B5-13 Distribusi posisi yang tidak seragam

> **Contoh B5-A-C3.** Pada daftar 4 elemen unik, peluang target berada pada posisi 1, 2, 3, dan 4 berturut-turut 0,4; 0,1; 0,1; 0,1. Peluang tidak ada 0,3. Seluruh peluang berjumlah 1. Biaya rata-ratanya $= 1(0,4) + 2(0,1) + 3(0,1) + 4(0,1) + 4(0,3) = 2,5$. Peluang posisi di sini adalah peluang langsung, bukan peluang bersyarat setelah keberhasilan.
>
> $$
> E[C] = \sum_{i=1}^{n} i \, p_i + n \, q, \qquad \sum_{i=1}^{n} p_i + q = 1
> $$
>
> Rumus $(n + 1)/2$ tidak langsung berlaku pada distribusi ini karena posisi tidak sama mungkin dan target dapat tidak ada.

> **Matriks kasus pencarian:** Jika $p$ adalah peluang target ditemukan dan posisi bersyaratnya seragam, $E[C] = p(n + 1)/2 + (1 - p)n$. Jelaskan perubahan bila peluang lebih berat di awal daftar.\
> *Sumber: Presentation 02 slide 10-12; RPS pertemuan 2*

---

## Bab 6: Kompleksitas Algoritma Pengurutan

### Indikator pembelajaran

* **B6-11**: Menghitung jumlah perbandingan dan menafsirkan kompleksitas Bubble Sort berdasarkan batas perulangannya.
* **B6-12**: Menentukan jumlah tingkat pembagian dan biaya penggabungan per tingkat pada Merge Sort.
* **B6-13**: Membandingkan pertumbuhan biaya Bubble Sort dan Merge Sort berdasarkan model analisis yang diberikan.

**Dasar konsep:** Bubble Sort membandingkan elemen bersebelahan; setelah satu lintasan penuh, satu elemen terbesar pada bagian aktif mencapai ujungnya. Merge Sort membagi daftar, mengurutkan bagian, lalu menggabungkannya.\
**Bacaan konsep:** R10, R11, dan R12. Pada bab ini Bubble Sort memakai batas yang menyusut tanpa penghentian dini. Hitungan tingkat Merge Sort memakai $n$ pangkat dua.

---

### Paket Remedial (B6-R)

#### B6-11 Menghitung lintasan Bubble Sort

```text
untuk p = 1 sampai n - 1:
    untuk j = 1 sampai n - p:
        jika A[j] > A[j + 1]:
            tukar A[j] dan A[j + 1]
```

> **Contoh B6-R-C1.** Untuk $n = 5$, jumlah perbandingan per lintasan adalah $4, 3, 2,$ dan $1$. Total 10. Secara umum jumlahnya $n(n - 1)/2$ dan tumbuh $\Theta(n^2)$. Pada kode ini, daftar yang sudah terurut tetap menjalani seluruh perbandingan; banyak pertukaran dapat nol. Jadi perbandingan dan pertukaran tidak boleh disamakan.

#### B6-12 Tingkat pembagian Merge Sort

> **Contoh B6-R-C2.** Daftar berukuran 8 dibagi menjadi dua bagian berukuran 4, lalu empat bagian berukuran 2, lalu delapan bagian berukuran 1. Ada 3 langkah pembagian dari akar sampai daun, yaitu $\log_2 8$. Jika suatu model menghitung satu penulisan keluaran bagi setiap elemen pada setiap tingkat penggabungan, biaya penulisannya 8 per tingkat dan totalnya 24. Model ini tidak memasukkan penyalinan tambahan di luar keluaran penggabungan.

#### B6-13 Membandingkan dengan operasi yang sama

> **Contoh B6-R-C3.** Untuk $n = 8$, Bubble Sort di atas melakukan $7 + 6 + \dots + 1 = 28$ perbandingan elemen. Model batas terburuk Merge Sort memberi paling banyak 17 perbandingan elemen untuk ukuran yang sama. Kedua angka dapat dibandingkan karena sama-sama menghitung perbandingan. Angka 24 pada contoh sebelumnya menghitung penulisan, sehingga tidak dipakai sebagai pembanding jumlah perbandingan Bubble Sort.

> **Pohon biaya pengurutan:** Pada Bubble Sort, batas loop dalam menyusut setiap lintasan. Pada Merge Sort, gambarkan pembagian ukuran $n, n/2, \dots, 1$ sebelum menghitung biaya gabung.\
> *Sumber: RPS pertemuan 5; Presentation 05 slide 7; Pertemuan 10 slide 2-5*

---

### Paket Reinforcement (B6-N)

#### B6-11 Menghitung sebagian lintasan

> **Contoh B6-N-C1.** Pada $n = 9$, dua lintasan pertama Bubble Sort melakukan $8 + 7 = 15$ perbandingan. Seluruh lintasan melakukan $9 \times 8/2 = 36$. Batas bagian aktif berkurang satu setiap lintasan karena posisi ujung yang sudah benar tidak perlu dibandingkan kembali. Hitungan ini bergantung pada pseudocode yang diberikan, bukan pada semua kemungkinan varian Bubble Sort.

#### B6-12 Biaya perbandingan per tingkat penggabungan

Untuk dua bagian terurut yang masing-masing tidak kosong, dengan jumlah elemen $m$, penggabungan standar memerlukan paling banyak $m - 1$ perbandingan elemen. Setelah salah satu bagian habis, sisanya disalin tanpa perbandingan antar-elemen dari kedua bagian.

> **Contoh B6-N-C2.** Untuk $n = 16$, hitung penggabungan dari bagian kecil menuju besar:

| Ukuran hasil setiap penggabungan | Banyak penggabungan | Batas perbandingan per penggabungan | Batas total per tingkat |
| :---: | :---: | :---: | :---: |
| 2 | 8 | 1 | 8 |
| 4 | 4 | 3 | 12 |
| 8 | 2 | 7 | 14 |
| 16 | 1 | 15 | 15 |

> Jumlah batasnya $8 + 12 + 14 + 15 = 49$. Biaya perbandingan setiap tingkat tidak selalu tepat $n$; pernyataan biaya $\Theta(n)$ per tingkat merupakan gambaran pertumbuhan, bukan persamaan hitungan eksak untuk semua tingkat.

#### B6-13 Membandingkan model pada ukuran tertentu

> **Contoh B6-N-C3.** Pada $n = 16$, Bubble Sort memakai 120 perbandingan. Batas terburuk Merge Sort adalah 49, sehingga selisihnya 71. Pertumbuhan kedua model adalah $\Theta(n^2)$ dan $\Theta(n \log n)$. Membandingkan model operasi tidak secara otomatis memberikan perbandingan waktu dalam detik karena konstanta implementasi dan operasi lain belum dihitung.

> **Pohon biaya pengurutan:** Dengan $n$ pangkat dua, ada $\log_2 n$ tingkat penggabungan. Satu penulisan per elemen memberi $n$ penulisan per tingkat. Untuk perbandingan elemen, setiap gabungan $m$ elemen memakai paling banyak $m - 1$.\
> *Sumber: RPS pertemuan 5; Presentation 05 slide 7; Pertemuan 10 slide 2-5*

---

### Paket Advance (B6-A)

#### B6-11 Menguji perubahan varian Bubble Sort

> **Contoh B6-A-C1.** Pada daftar terurut berisi 12 elemen, kode tanpa penghentian dini tetap melakukan 66 perbandingan. Jika ditambahkan penanda pertukaran dan algoritma berhenti setelah satu lintasan tanpa pertukaran, daftar terurut itu hanya memerlukan 11 perbandingan. Varian pertama tetap $\Theta(n^2)$ untuk kasus terbaik; varian kedua memiliki kasus terbaik $\Theta(n)$. Kasus terburuk kedua varian masih $\Theta(n^2)$. Nyatakan variannya sebelum memberi kelas kompleksitas.

#### B6-12 Menurunkan batas terburuk Merge Sort

Pada $n = 2^k$, tingkat penggabungan dengan ukuran hasil $2^j$ memiliki $n/2^j$ penggabungan, masing-masing paling banyak $2^j - 1$ perbandingan. Batas total tingkat itu adalah $n - n/2^j$. Jumlahkan dari $j = 1$ sampai $k$:

$$
W(n) = \sum_{j=1}^{\log_2 n} \left(n - \frac{n}{2^j}\right) = n \log_2 n - n + 1.
$$

> **Contoh B6-A-C2.** Untuk $n = 32$, tingkat-tingkat penggabungan memberi batas $16, 24, 28, 30,$ dan $31$. Totalnya 129, sama dengan $32 \times 5 - 32 + 1$. $W(n)$ adalah model jumlah perbandingan pada kasus terburuk untuk penggabungan standar, bukan jumlah perbandingan semua masukan. Kompleksitasnya $\Theta(n \log n)$.

#### B6-13 Mengukur perubahan ketika ukuran digandakan

> **Contoh B6-A-C3.** Pada Bubble Sort tanpa penghentian dini, $C(16) = 120$ dan $C(32) = 496$, sehingga faktor kenaikannya sekitar 4,13. Pada model terburuk Merge Sort, $W(16) = 49$ dan $W(32) = 129$, dengan faktor sekitar 2,63. Untuk ukuran yang semakin besar, faktor Bubble Sort mendekati 4 dan faktor Merge Sort mendekati 2. Hasil ukuran terbatas tidak harus tepat sama dengan faktor pendekatan asimtotik.

> **Pohon biaya pengurutan:** Pisahkan dua model: jumlah penulisan hasil merge $n \log_2 n$, sedangkan batas perbandingan terburuk $n \log_2 n - n + 1$. Bandingkan kedua algoritma dengan satuan dan kasus yang sepadan.\
> *Sumber: RPS pertemuan 5; Presentation 05 slide 7; Pertemuan 10 slide 2-5*

---

## Lampiran A: Latihan belajar dan pembahasan

Latihan ini merupakan bagian dari kegiatan belajar. Kerjakan sebelum membaca kunci dan pembahasan. Hasilnya tidak digunakan untuk memperbarui *mastery*.

### Bab 1 — Paket Remedial (`B1-R`)

*Materi terdapat pada halaman 4.*

**B1-R-L1** (indikator B1-11). Sebuah program mencari maksimum dari 17 nilai. Nilai terbesarnya 94. Berapakah ukuran masukan $n$?

* A. 17
* B. 94
* C. 111
* D. 77

**B1-R-L2** (indikator B1-12). Sebanyak 9 elemen diperiksa satu kali dengan operasi $A[i] > 0$. Jika 4 elemen positif, berapa kali perbandingan itu dilakukan?

* A. 4
* B. 5
* C. 9
* D. 13

**B1-R-L3** (indikator B1-13). Biaya 3, 6, dan 12 memiliki peluang sama. Biaya rata-ratanya adalah ...

* A. 6
* B. 7
* C. 9
* D. 12

**Kunci dan pembahasan latihan:**

1. **A.** Ukuran daftar adalah banyak elemennya, yaitu 17; besar nilai elemen tidak menentukan $n$.
2. **C.** Setiap elemen dibandingkan satu kali, sehingga ada 9 perbandingan. Angka 4 hanya menunjukkan banyak hasil perbandingan yang benar.
3. **B.** Jumlah biaya 21 dibagi tiga kejadian menghasilkan 7. Petunjuk: tulis terlebih dahulu biaya dan peluang sebelum menghitung.

> **Umpan balik B1-R-L2:** Buat dua pencacah: sembilan pengujian $A[i] > 0$ dan empat hasil benar. Pada model operasi yang menilai perbandingan, setiap pengujian dihitung satu kali.

---

### Bab 1 — Paket Reinforcement (`B1-N`)

*Materi terdapat pada halaman 5.*

**B1-N-L1** (indikator B1-11). Pada $n = 9$, $P(n) = 5n + 3$ dan $Q(n) = 7n - 1$. Selisih biaya $Q$ dikurangi $P$ adalah ...

* A. 10
* B. 12
* C. 18
* D. 14

**B1-N-L2** (indikator B1-12). Sebanyak 16 data diperiksa sekali; 5 yang lolos masing-masing diperiksa 3 kali lagi. Total perbandingan adalah ...

* A. 31
* B. 21
* C. 48
* D. 80

**B1-N-L3** (indikator B1-13). Biaya 4 dan 9 memiliki peluang 0,6 dan 0,4. Rata-ratanya adalah ...

* A. 5
* B. 6,5
* C. 6
* D. 9

**Kunci dan pembahasan latihan:**

1. **D.** $P(9) = 48$, $Q(9) = 62$, sehingga selisihnya 14.
2. **A.** Tahap awal 16 perbandingan ditambah 15 perbandingan lanjutan menghasilkan 31.
3. **C.** Rata-rata $4(0,6) + 9(0,4) = 2,4 + 3,6 = 6$. Hasilnya dipengaruhi peluang, bukan sekadar banyaknya jenis kejadian.

---

### Bab 1 — Paket Advance (`B1-A`)

*Materi terdapat pada halaman 6.*

**B1-A-L1** (indikator B1-11). $P(n) = 4n + 18$ dan $Q(n) = 7n$. Nilai bulat positif terkecil agar $P$ lebih hemat adalah ...

* A. 5
* B. 6
* C. 7
* D. 8

**B1-A-L2** (indikator B1-12). Model $C(n, r) = 2n + 3r$, dengan $n = 13$ dan $r = 4$. Biayanya ...

* A. 30
* B. 38
* C. 39
* D. 51

**B1-A-L3** (indikator B1-13). Dua kondisi berpeluang 0,75 dan 0,25. $P$ berbiaya 4 dan 16; $Q$ selalu berbiaya 8. Pernyataan yang tepat adalah ...

* A. Rata-rata $P = 7$ dan biaya terburuk $Q$ lebih rendah.
* B. Rata-rata $P = 10$ dan biaya terburuk $P$ lebih rendah.
* C. $P$ dan $Q$ memiliki biaya terburuk sama.
* D. $Q$ memiliki rata-rata 7.

**Kunci dan pembahasan latihan:**

1. **C.** $4n + 18 < 7n$ memberikan $n > 6$. Bilangan bulat pertama yang memenuhi ialah 7.
2. **B.** $C = 26 + 12 = 38$. Pisahkan pengaruh ukuran masukan dan jumlah data yang lolos.
3. **A.** Rata-rata $P = 4(0,75) + 16(0,25) = 7$; $Q = 8$. Biaya terburuk $Q$ adalah 8, lebih rendah daripada $P$ yang mencapai 16.

---

### Bab 2 — Paket Remedial (`B2-R`)

*Materi terdapat pada halaman 7.*

**B2-R-L1** (indikator B2-11). Jika $2n \le T(n) \le 9n$ untuk semua $n \ge 1$, apa kelas pertumbuhan ketat $T(n)$?

* A. $T(n) \in \Theta(n^2)$
* B. $T(n) \in \Theta(n)$
* C. $T(n) \in \Theta(1)$
* D. $T(n) \in \Theta(2^n)$

**B2-R-L2** (indikator B2-12). Ketika $n$ berubah dari 10 menjadi 20, fungsi $n^2$ berubah dengan faktor ...

* A. 1
* B. 2
* C. 4
* D. 10

**B2-R-L3** (indikator B2-13). Kelas ketat $6n^2 + 11n + 5$ adalah ...

* A. $\Theta(n^2)$
* B. $\Theta(n)$
* C. $\Theta(\log_2 n)$
* D. $\Theta(1)$

**Kunci dan pembahasan latihan:**

1. **B.** $T$ memiliki batas bawah dan atas yang sama-sama linear.
2. **C.** Perbandingannya $20^2 / 10^2 = 400 / 100 = 4$.
3. **A.** Suku $n^2$ mendominasi ketika $n$ membesar. Jangan mengubah fungsi lengkap menjadi $n^2$ saat diminta biaya eksak pada suatu $n$.

> **Umpan balik B2-R-L1 dan L2:** Pada L1, $2n$ dan $9n$ mengapit $T(n)$ dengan kelas $n$ yang sama. Pada L2, gunakan $(2n)^2 = 4n^2$; penggandaan ukuran masukan tidak selalu menggandakan biaya.

---

### Bab 2 — Paket Reinforcement (`B2-N`)

*Materi terdapat pada halaman 8.*

**B2-N-L1** (indikator B2-11). Untuk $T(n) = 8n + 6$ dan $n \ge 1$, konstanta $c$ yang sah agar $T(n) \le cn$ adalah ...

* A. 6
* B. 8
* C. 10
* D. 14

**B2-N-L2** (indikator B2-12). Nilai $2^n$ ketika $n$ berubah dari 6 menjadi 12 meningkat dengan faktor ...

* A. 2
* B. 6
* C. 64
* D. 128

**B2-N-L3** (indikator B2-13). Kelas ketat $(n + 3)^2 + 2n$ adalah ...

* A. $\Theta(n)$
* B. $\Theta(n^2)$
* C. $\Theta(n^3)$
* D. $\Theta(2^n)$

**Kunci dan pembahasan latihan:**

1. **D.** $8n + 6 \le 8n + 6n = 14n$ untuk $n \ge 1$. Pilihan 10 gagal pada $n = 1$ sehingga tidak memenuhi ambang yang ditetapkan.
2. **C.** $2^{12} / 2^6 = 2^6 = 64$.
3. **B.** Uraiannya $n^2 + 8n + 9$ sehingga komponen dominannya $n^2$.

---

### Bab 2 — Paket Advance (`B2-A`)

*Materi terdapat pada halaman 9.*

**B2-A-L1** (indikator B2-11). Jika $T(n) = 9n + 3$, pernyataan yang benar adalah ...

* A. $T(n) \in O(n^2)$ dan $\Theta(n)$
* B. $T(n) \in \Theta(n^2)$ karena juga $O(n^2)$.
* C. $T(n) \in \Theta(1)$.
* D. $T(n)$ tidak memiliki batas atas.

**B2-A-L2** (indikator B2-12). $P(n) = 30n$ dan $Q(n) = n^2$. Untuk $n$ bulat positif, $P$ lebih kecil daripada $Q$ ketika ...

* A. $n < 30$
* B. $n = 30$ saja
* C. semua $n \ge 1$
* D. $n > 30$

**B2-A-L3** (indikator B2-13). Kelas ketat $(n + 4)^2 - n^2 + 3$ adalah ...

* A. $\Theta(n^2)$
* B. $\Theta(n)$
* C. $\Theta(n^3)$
* D. $\Theta(1)$

**Kunci dan pembahasan latihan:**

1. **A.** Batas atas kuadratik dapat sah untuk fungsi linear; $\Theta(n)$ menyatakan kelas ketatnya.
2. **D.** $30n < n^2$ dengan $n > 0$, setara dengan $30 < n$.
3. **B.** Uraikan menjadi $8n + 19$. Suku kuadrat hilang, sehingga pertumbuhannya linear.

---

### Bab 3 — Paket Remedial (`B3-R`)

*Materi terdapat pada halaman 10.*

**B3-R-L1** (indikator B3-11). Cabang benar menjalankan 3 perkalian dan cabang salah menjalankan 8 perkalian. Jika kondisi salah, banyak perkalian adalah ...

* A. 3
* B. 5
* C. 8
* D. 11

**B3-R-L2** (indikator B3-12). Perulangan $i = 2$ sampai $n$ dengan langkah 1 menjalankan satu penjumlahan per iterasi. Untuk $n = 9$, jumlahnya dan kelas ketatnya adalah ...

* A. 9 dan $\Theta(1)$
* B. 8 dan $\Theta(n)$
* C. 7 dan $\Theta(n^2)$
* D. 10 dan $\Theta(n)$

**B3-R-L3** (indikator B3-13). Perulangan luar berjalan $n$ kali dan dalam selalu 5 kali. Total operasi inti dan kompleksitasnya adalah ...

* A. $n + 5$ dan $\Theta(n)$
* B. $5n$ dan $\Theta(n^2)$
* C. $n^2$ dan $\Theta(n^2)$
* D. $5n$ dan $\Theta(n)$

**Kunci dan pembahasan latihan:**

1. **C.** Hanya cabang salah yang dijalankan sehingga ada 8 perkalian.
2. **B.** Nilai indeks 2 sampai 9 berjumlah 8. Secara umum $n - 1$ memiliki pertumbuhan linear.
3. **D.** Kalikan $n$ dengan 5. Faktor 5 tetap sehingga pertumbuhannya linear.

> **Umpan balik B3-R-L2 dan L3:** L2 memakai batas akhir inklusif, sehingga $n$ juga diproses. Pada L3, angka 5 tetap pada setiap putaran luar. Jika batas dalam bergantung pada $i$, susun penjumlahan terlebih dahulu.

---

### Bab 3 — Paket Reinforcement (`B3-N`)

*Materi terdapat pada halaman 11.*

**B3-N-L1** (indikator B3-11). Cabang benar memakai $n$ operasi, cabang salah $3n$ operasi. Untuk $n = 8$ dan kondisi salah, jumlahnya ...

* A. 24
* B. 8
* C. 16
* D. 32

**B3-N-L2** (indikator B3-12). Perulangan $i = 2$ sampai 14 dengan langkah 3 memiliki berapa iterasi?

* A. 4
* B. 6
* C. 7
* D. 5

**B3-N-L3** (indikator B3-13). Perulangan dalam $j = 1$ sampai $i$ untuk setiap $i = 1$ sampai 7 menjalankan operasi inti sebanyak ...

* A. 21
* B. 49
* C. 28
* D. 14

**Kunci dan pembahasan latihan:**

1. **A.** Cabang salah memakai $3 \times 8 = 24$ operasi.
2. **D.** Indeks yang dijalankan adalah $2, 5, 8, 11,$ dan $14$. Langkah indeks harus diperhitungkan.
3. **C.** Jumlahnya $7 \times 8/2 = 28$, sesuai deret $1 + 2 + \dots + 7$.

---

### Bab 3 — Paket Advance (`B3-A`)

*Materi terdapat pada halaman 12.*

**B3-A-L1** (indikator B3-11). Cabang $P$ memakai $2n$ operasi dan cabang $Q$ memakai $n^2$. Jika $n = 11$ dan $Q$ dipilih, biayanya adalah ...

* A. 22
* B. 121
* C. 143
* D. 242

**B3-A-L2** (indikator B3-12). Pada pseudocode penggandaan $i$ dari 1 selama $i \le n$, banyak operasi inti untuk $n = 50$ adalah ...

* A. 5
* B. 7
* C. 25
* D. 6

**B3-A-L3** (indikator B3-13). Untuk $i = 1$ sampai $n$, perulangan dalam menjalankan $j = i$ sampai $n$. Pada $n = 8$, total operasi inti adalah ...

* A. 36
* B. 64
* C. 28
* D. 16

**Kunci dan pembahasan latihan:**

1. **B.** Biaya berasal dari $Q$, yaitu $11^2 = 121$. Jangan menambahkan biaya $P$ yang tidak dijalankan.
2. **D.** Indeksnya $1, 2, 4, 8, 16,$ dan $32$, lalu $64$ menghentikan proses. Ada 6 operasi inti.
3. **A.** Banyak iterasi dalam berturut-turut $8, 7, \dots, 1$. Jumlahnya $8 \times 9/2 = 36$, dengan pertumbuhan $\Theta(n^2)$.

---

### Bab 4 — Paket Remedial (`B4-R`)

*Materi terdapat pada halaman 13.*

**B4-R-L1** (indikator B4-11). Faktorial berhenti pada $n = 1$ dan mengurangi $n$ satu per panggilan. Setelah `faktorial(5)`, apa argumen berikutnya?

* A. 5
* B. 4
* C. 1
* D. 0

**B4-R-L2** (indikator B4-12). Jika $C(1) = 1$ dan $C(n) = C(n - 1) + 1$, maka $C(6) = \dots$

* A. 5
* B. 7
* C. 6
* D. 720

**B4-R-L3** (indikator B4-13). Pohon $G(2)$ memiliki satu akar dan dua pemanggilan dasar. Jumlah seluruh pemanggilan adalah ...

* A. 3
* B. 2
* C. 1
* D. 4

**Kunci dan pembahasan latihan:**

1. **B.** Argumen berkurang satu, sehingga 5 memanggil 4.
2. **C.** Terdapat satu pemanggilan untuk setiap argumen $6, 5, 4, 3, 2, 1$. Nilai 720 adalah hasil $6!$, bukan $C(6)$.
3. **A.** Hitung akar dan kedua daun: $1 + 2 = 3$.

> **Umpan balik B4-R-L2 dan L3:** Satu pemanggilan adalah satu simpul. Untuk L2, rantai berakhir pada $C(1)$, yang tetap dihitung. Untuk L3, hitung mulai dari akar lalu tambahkan dua daun.

---

### Bab 4 — Paket Reinforcement (`B4-N`)

*Materi terdapat pada halaman 14.*

**B4-N-L1** (indikator B4-11). Pada `faktorial(7)` dengan kasus dasar 1, banyak pemanggilan dan perkalian adalah ...

* A. 7 dan 7
* B. 6 dan 7
* C. 6 dan 6
* D. 7 dan 6

**B4-N-L2** (indikator B4-12). $T(1) = 1$ dan $T(n) = T(n - 2) + 4$ untuk $n$ ganjil positif. $T(7)$ adalah ...

* A. 13
* B. 12
* C. 16
* D. 7

**B4-N-L3** (indikator B4-13). Pohon $G(4)$ memiliki 3 simpul internal dan 4 daun. Jika biaya lokal internal 3 dan daun 2, biaya totalnya ...

* A. 7
* B. 17
* C. 21
* D. 24

**Kunci dan pembahasan latihan:**

1. **D.** Argumen 7 sampai 1 menghasilkan 7 pemanggilan; hanya enam yang melakukan perkalian.
2. **A.** Ada tiga langkah non-dasar: $7 \to 5 \to 3 \to 1$. Biaya $= 3 \times 4 + 1 = 13$.
3. **B.** Jumlahkan biaya lokal: $3 \times 3 + 4 \times 2 = 17$.

---

### Bab 4 — Paket Advance (`B4-A`)

*Materi terdapat pada halaman 15.*

**B4-A-L1** (indikator B4-11). Fungsi berhenti hanya pada $n = 1$ dan memanggil $n - 2$. Masukan yang sesuai agar pasti mencapai dasar adalah ...

* A. semua bilangan bulat
* B. semua bilangan genap positif
* C. bilangan ganjil positif
* D. semua bilangan negatif

**B4-A-L2** (indikator B4-12). $T(1) = 1$ dan $T(n) = T(n - 1) + n$. Nilai $T(6)$ adalah ...

* A. 21
* B. 15
* C. 6
* D. 36

**B4-A-L3** (indikator B4-13). Pada model biaya per tingkat dalam contoh B4-A-C3, biaya total untuk $n = 16$ adalah ...

* A. 31
* B. 64
* C. 256
* D. 80

**Kunci dan pembahasan latihan:**

1. **C.** Pengurangan dua mempertahankan paritas; bilangan ganjil positif akhirnya mencapai 1.
2. **A.** $T(6) = 1 + 2 + 3 + 4 + 5 + 6 = 21$.
3. **D.** Ada empat tingkat non-dasar masing-masing berbiaya 16, ditambah 16 daun: $4 \times 16 + 16 = 80$.

---

### Bab 5 — Paket Remedial (`B5-R`)

*Materi terdapat pada halaman 16.*

**B5-R-L1** (indikator B5-11). Telusuri $A = [12, 4, 9, 7]$ dari kiri. Berapa perbandingan kunci-elemen sampai 9 ditemukan?

* A. 2
* B. 3
* C. 4
* D. 9

**B5-R-L2** (indikator B5-12). Kunci tidak ditemukan dalam daftar 11 elemen. Jumlah perbandingan kunci-elemen adalah ...

* A. 1
* B. 10
* C. 12
* D. 11

**B5-R-L3** (indikator B5-13). Kunci pasti ada tepat sekali dalam daftar 9 elemen dengan peluang posisi sama. Rata-rata jumlah perbandingan adalah ...

* A. 5
* B. 4
* C. 9
* D. 4,5

**Kunci dan pembahasan latihan:**

1. **B.** Nilai 12, 4, dan 9 diperiksa; posisi pertama bernomor 1.
2. **D.** Seluruh 11 elemen dibandingkan sebelum menyatakan kunci tidak ada.
3. **A.** $(9 + 1)/2 = 5$. Rumus ini memakai asumsi pencarian berhasil dengan peluang posisi seragam.

> **Umpan balik B5-R-L3:** Peluang setiap posisi adalah $1/9$ karena target pasti ada tepat sekali dan posisinya seragam. Maka $E[C] = (1 + 2 + \dots + 9)/9 = 5$. Jika target absen, biayanya 9 untuk kejadian tersebut.

---

### Bab 5 — Paket Reinforcement (`B5-N`)

*Materi terdapat pada halaman 17.*

**B5-N-L1** (indikator B5-11). $A = [3, 16, 8, 16, 5]$. Untuk kunci 16, fungsi B5-R mengembalikan posisi dan memakai perbandingan sebanyak ...

* A. 4 dan 4
* B. 2 dan 5
* C. 2 dan 2
* D. 4 dan 2

**B5-N-L2** (indikator B5-12). Pada daftar terurut berisi 13 elemen, kunci tidak ada. Pseudocode B5-R tanpa penghentian berdasar urutan memakai ... perbandingan.

* A. 13
* B. 1
* C. 6
* D. 12

**B5-N-L3** (indikator B5-13). $n = 7$, peluang gagal 0,5, dan posisi target seragam jika berhasil. Rata-rata biaya adalah ...

* A. 4
* B. 5
* C. 7
* D. 5,5

**Kunci dan pembahasan latihan:**

1. **C.** Algoritma berhenti pada kecocokan pertama di posisi 2 dan telah membuat 2 perbandingan.
2. **A.** Kode tidak memanfaatkan urutan untuk berhenti lebih cepat, sehingga seluruh elemen diperiksa.
3. **D.** Rata-rata saat berhasil $(7 + 1)/2 = 4$. Gabungkan $0,5 \times 4 + 0,5 \times 7 = 5,5$.

---

### Bab 5 — Paket Advance (`B5-A`)

*Materi terdapat pada halaman 18.*

**B5-A-L1** (indikator B5-11). $A = [10, 21, 6, 14, 6, 9]$. Untuk kunci 6, kecocokan pertama berada pada posisi ... dan memakai ... perbandingan.

* A. 3 dan 3
* B. 5 dan 5
* C. 6 dan 6
* D. 3 dan 6

**B5-A-L2** (indikator B5-12). Pada daftar 12 elemen, kecocokan pertama dijamin di posisi 4 sampai 8. Mulai dari posisi 1. Berapa jumlah perbandingan pada kasus terbaik dan terburuk?

* A. 1 dan 12
* B. 1 dan 8
* C. 4 dan 8
* D. 4 dan 12

**B5-A-L3** (indikator B5-13). $n = 3$. Peluang target pada posisi 1, 2, 3 adalah 0,5; 0,2; 0,1 dan peluang tidak ada 0,2. Rata-rata biaya adalah ...

* A. 1,5
* B. 1,8
* C. 2
* D. 2,5

**Kunci dan pembahasan latihan:**

1. **A.** Posisi 3 adalah kecocokan pertama; kemunculan kedua tidak memengaruhi biaya pemanggilan ini.
2. **C.** Posisi paling awal yang diizinkan 4 dan paling akhir 8. Pemeriksaan posisi 1 sampai 3 tetap dilakukan.
3. **B.** $\text{Biaya} = 1(0,5) + 2(0,2) + 3(0,1) + 3(0,2) = 1,8$. Kejadian tidak ditemukan tetap membutuhkan 3 perbandingan.

---

### Bab 6 — Paket Remedial (`B6-R`)

*Materi terdapat pada halaman 19.*

**B6-R-L1** (indikator B6-11). Bubble Sort pada 6 elemen menjalankan semua lintasan. Batas loop dalam mulai dari 5 dan berkurang satu tiap lintasan. Berapa total perbandingan?

* A. 12
* B. 15
* C. 18
* D. 36

**B6-R-L2** (indikator B6-12). Merge Sort membagi 16 elemen secara seimbang sampai satu elemen. Banyak langkah pembagian dari akar sampai daun adalah ...

* A. 2
* B. 3
* C. 4
* D. 8

**B6-R-L3** (indikator B6-13). Untuk $n = 8$, Bubble Sort memakai 28 perbandingan dan batas terburuk Merge Sort 17. Selisih kedua jumlah tersebut adalah ...

* A. 11
* B. 17
* C. 28
* D. 45

**Kunci dan pembahasan latihan:**

1. **B.** Jumlah $5 + 4 + 3 + 2 + 1 = 15$ atau $6 \times 5/2 = 15$.
2. **C.** Urutan ukuran $16 \to 8 \to 4 \to 2 \to 1$ memiliki empat langkah pembagian. Jika simpul akar ikut dihitung sebagai satu tingkat simpul, ada lima tingkat simpul; pertanyaan ini meminta langkah pembagian.
3. **A.** Selisih $28 - 17 = 11$ perbandingan. Perhatikan bahwa kedua angka memakai operasi yang sama.

> **Umpan balik B6-R-L1 sampai L3:** L1 menghitung perbandingan per lintasan. L2 menghitung langkah pembagian, tanpa menghitung akar sebagai langkah. L3 membandingkan jumlah perbandingan elemen. Jangan gunakan model penulisan per tingkat untuk L3.

---

### Bab 6 — Paket Reinforcement (`B6-N`)

*Materi terdapat pada halaman 20.*

**B6-N-L1** (indikator B6-11). Pada $n = 10$, tiga lintasan pertama Bubble Sort melakukan ... perbandingan.

* A. 27
* B. 30
* C. 45
* D. 24

**B6-N-L2** (indikator B6-12). Pada $n = 16$, tingkat penggabungan yang menghasilkan bagian berukuran 4 terdiri atas empat penggabungan. Batas total perbandingannya adalah ...

* A. 4
* B. 12
* C. 16
* D. 15

**B6-N-L3** (indikator B6-13). Bubble Sort pada $n = 16$ memakai 120 perbandingan dan model batas Merge Sort memberi 49. Selisihnya adalah ...

* A. 49
* B. 60
* C. 71
* D. 169

**Kunci dan pembahasan latihan:**

1. **D.** Tiga lintasan pertama berbiaya 9, 8, dan 7; jumlahnya 24.
2. **B.** Setiap penggabungan empat elemen memakai paling banyak 3 perbandingan. Empat penggabungan menghasilkan batas 12.
3. **C.** $120 - 49 = 71$. Semua biaya dihitung pada $n$ yang sama dan operasi perbandingan yang sama.

---

### Bab 6 — Paket Advance (`B6-A`)

*Materi terdapat pada halaman 21.*

**B6-A-L1** (indikator B6-11). Daftar terurut berisi 15 elemen diproses Bubble Sort dengan penghentian setelah satu lintasan tanpa pertukaran. Perbandingan yang dilakukan adalah ...

* A. 14
* B. 15
* C. 105
* D. 225

**B6-A-L2** (indikator B6-12). Model $W(n) = n \log_2 n - n + 1$ untuk $n = 8$ menghasilkan ... perbandingan kasus terburuk.

* A. 24
* B. 28
* C. 17
* D. 15

**B6-A-L3** (indikator B6-13). Model $W$ memberi $W(16) = 49$ dan $W(32) = 129$. Faktor kenaikan eksaknya adalah ...

* A. 2
* B. 4
* C. 49/129
* D. 129/49

**Kunci dan pembahasan latihan:**

1. **A.** Satu lintasan pertama melakukan $n - 1 = 14$ perbandingan, tidak menemukan pertukaran, lalu berhenti.
2. **C.** $8 \times 3 - 8 + 1 = 17$. Ini berbeda dari model penulisan $n \log_2 n$ yang menghasilkan 24.
3. **D.** Faktor kenaikan adalah biaya baru dibagi biaya lama, yaitu $129/49 \approx 2,63$.

---

## Rujukan konsep materi

Rujukan berikut dapat digunakan dosen untuk memeriksa konsep. Contoh numerik, pseudocode pembelajaran, latihan, dan pembahasan disusun untuk paket ini. Istilah *n.d.* digunakan ketika tahun terbit halaman tidak ditetapkan pada daftar ini. *Tanggal akses: 27 November 2026.*

* **R1.** OpenDSA Project Contributors. (n.d.). *Algorithm Analysis*.
* **R2.** OpenDSA Project Contributors. (n.d.). *Comparing Algorithms*.
* **R3.** OpenDSA Project Contributors. (n.d.). *Asymptotic Analysis and Upper Bounds*.
* **R4.** OpenDSA Project Contributors. (n.d.). *Common Misunderstandings*.
* **R5.** OpenDSA Project Contributors. (n.d.). *Growth Rates Review*.
* **R6.** University of Washington. (n.d.). *Algorithm Analysis*.
* **R7.** Kansas State University. (n.d.). *Recursion*.
* **R8.** Cornell University. (n.d.). *Recursion*.
* **R9.** OpenDSA Project Contributors. (n.d.). *Analyzing Search in Unsorted Lists*.
* **R10.** OpenDSA Project Contributors. (n.d.). *Bubble Sort*.
* **R11.** OpenDSA Project Contributors. (n.d.). *Mergesort Concepts*.
* **R12.** OpenDSA Project Contributors. (n.d.). *Implementing Mergesort*.

### Hubungan dengan proposal

Subbab 3.1.5 memuat pemetaan dan ringkasan rancangan paket bantuan. Materi ini dapat digunakan sebagai draf lampiran bahan ajar dan acuan pengisian konten website.

### Acuan pengajaran yang digunakan

RPS *Algoritma Complexity*, pertemuan 1-6 dan 10; Presentation 01-06 serta Pertemuan 10 dari dosen ahli. Rujukan slide dicantumkan pada paket yang bersangkutan. Teorema Master, Brute Force, Greedy, dan Quick Sort tidak menjadi target asesmen pada kisi-kisi ini.