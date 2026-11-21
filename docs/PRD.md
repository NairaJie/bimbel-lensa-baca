# PRD — Website Bimbel Lensa Baca

> Product Requirements Document. Diturunkan dari Bab II (draf v1) di Project "Capstone Project".
> Kalau Bab II berubah, file ini ikut diperbarui. ID kebutuhan (K-xx, FR-xx, NFR-xx) sama dengan Bab II.
> Terakhir diperbarui: 20 November 2026.
> **Catatan:** FR-26 s.d. FR-29, NFR-11, KB-10 dan T4–T6 di bawah adalah USULAN dari keputusan user (20 November 2026) dan **belum ada di Bab II**. Setelah tim menyetujui, samakan dengan Bab II.

> **REVISI 21 November 2026 (keputusan user, berdasarkan wawancara lanjutan Miss Rina):** pre-test **dihapus total** dari website
> (semua FR/NFR/KB/sprint/tabel terkait pre-test di dokumen ini tidak berlaku lagi); tidak ada kelas privat; pendaftaran online
> menjadi jalur tambahan (konfirmasi admin lewat WhatsApp, tanpa akun orang tua); papan slot hanya info perkiraan yang diubah admin
> (menggantikan FR-26..29 yang otomatis). Isi dokumen ini belum ditulis ulang; rujuk `DEVELOPMENT_PROGRESS.md` dan spesifikasi revisi.

## 1. Ringkasan

Bimbingan Belajar Lensa Baca adalah bimbel calistung (membaca, menulis, berhitung) milik Miss Rina,
dengan sekitar 90 siswa dan 3 pengajar. Saat ini lembaga belum punya website, promosi masih lewat
brosur, dan pendaftaran dilakukan dengan datang langsung dan mengisi formulir kertas.

Produk ini adalah website yang berisi:
1. **Company profile**: informasi lembaga, program, alur pendaftaran, dan kontak.
2. **Pendaftaran online**: formulir untuk orang tua/wali tanpa harus datang ke lokasi.
3. **Pre-test**: gambaran awal kemampuan calistung anak, sebagai fitur pendukung.
4. **Dashboard admin**: mengelola data pendaftar, melihat ringkasan pre-test, mengubah status.
5. **Slot sesi** (usulan): belajar dibagi per sesi dengan kapasitas tetap; pendaftaran hanya dibuka untuk sesi yang masih punya slot kosong.

### Fakta terkonfirmasi dari spanduk lembaga (foto, 20 November 2026)

- Alamat: Ruko Tiban Global Blok E No. 5, Kelurahan Tiban Indah, Kecamatan Sekupang, Batam, Kepulauan Riau.
- Info lengkap: 0812-6142-3116 (Rina) dan 0815-3666-4907 (Nini).
- Satu sesi belajar maksimal 6 murid. Ada kelas khusus pra sekolah.
- Fasilitas: ruang belajar luas dan nyaman, ruang tunggu dengan area bermain anak, pengajar berpengalaman, CCTV.
- Gratis: biaya pendaftaran, test class, buku belajar (buku tulis kotak), perlengkapan tulis.
- Belum ada di spanduk (masih dummy di website): jam buka, jam sesi, nama kelas selain pra sekolah, rentang usia, biaya bulanan.

## 2. Masalah yang diselesaikan

| ID | Masalah | Rumusan Masalah |
|---|---|---|
| P1 | Informasi lembaga belum terpusat dan belum bisa diakses mandiri secara daring | RM1 |
| P2 | Pendaftaran hanya bisa dengan datang langsung | RM2 |
| P3 | Belum ada gambaran awal kemampuan anak sebelum tes langsung | RM2 |
| P4 | Pencatatan pendaftaran berbasis kertas, belum terstruktur digital | RM3 |
| P5 | Status pendaftaran belum terpantau sistematis (menunggu data W16) | RM3 |

## 3. Pengguna

| Pengguna | Kebutuhan utama | Akses |
|---|---|---|
| Orang tua/wali calon siswa | Cari info, daftar, kerjakan/dampingi pre-test, lihat ringkasan hasil | Publik, **tanpa akun** (usulan T2) |
| Anak (calon siswa) | Mengerjakan pre-test jalur pendampingan | Lewat perangkat wali |
| Admin lembaga | Kelola pendaftar, tinjau pre-test, ubah status | Login. Siapa admin: menunggu W24 |
| Pengajar | Tes langsung di lokasi (di luar sistem) | Tidak memakai sistem (asumsi, cek W40) |

## 4. Ruang lingkup

### Termasuk
- Company profile, pendaftaran online, pre-test versi minimal, dashboard admin, ketersediaan slot per sesi.
- Tampilan responsif, utamakan HP.

### Tidak termasuk (masuk Saran Bab VI)
- Penetapan level atau pengelompokan kelas otomatis dari pre-test.
- Pre-test sebagai penentu penerimaan atau penempatan.
- Akun orang tua, pembayaran online, jadwal belajar, rapor/perkembangan siswa aktif.
- Aplikasi mobile native.

## 5. Kebutuhan fungsional

Prioritas MoSCoW: **Must** wajib untuk lulus uji, **Should** diharapkan, **Could** jika waktu cukup.

### 5.1 Company Profile
| ID | Kebutuhan | Prioritas | Catatan |
|---|---|---|---|
| FR-01 | Menampilkan profil lembaga (gambaran umum, sejarah, visi-misi bila ada) | Must | Isi: W1, W2 |
| FR-02 | Menampilkan program dan layanan | Must | Isi: W3, W4, W8 |
| FR-03 | Menampilkan info pendaftaran (alur, persyaratan, jadwal) | Must | Isi: W9, W13 |
| FR-04 | Menampilkan kontak, alamat, tautan menghubungi lembaga | Must | Isi: W7 |
| FR-05 | Galeri kegiatan | Could | Butuh izin foto (W30) |

### 5.2 Pendaftaran
| ID | Kebutuhan | Prioritas | Catatan |
|---|---|---|---|
| FR-06 | Formulir online data calon siswa dan orang tua/wali | Must | Kolom mengikuti formulir kertas (W11) |
| FR-07 | Validasi isian (wajib, format telepon, tanggal lahir) | Must | |
| FR-08 | Persetujuan penggunaan data anak sebelum kirim | Must | UU 27/2022 Pasal 25. Tidak bisa dilewati |
| FR-09 | Simpan data dan beri nomor/kode pendaftaran | Must | |
| FR-10 | Halaman konfirmasi + langkah selanjutnya | Must | Isi langkah: W27 |
| FR-11 | Cek status pendaftaran pakai kode | Could | Keputusan tim (W28) |

### 5.3 Pre-test (keputusan D9)
| ID | Kebutuhan | Prioritas | Catatan |
|---|---|---|---|
| FR-12 | Pilih jalur: anak didampingi wali, atau diisi wali berdasarkan pengamatan | Must | |
| FR-13 | Butir per aspek (huruf, suku kata, berhitung), tampilan ramah anak, berbasis gambar | Must | Isi butir dari lembaga (W34, Q-G) |
| FR-14 | Rekam jawaban | Must | |
| FR-15 | Hitung capaian per aspek otomatis berdasarkan kunci | Must | Fitur inti |
| FR-16 | Tampilkan ringkasan ke wali + keterangan "gambaran awal, bukan level, bukan penentu penerimaan" | Must | |
| FR-17 | Simpan hasil dan kaitkan ke data pendaftar | Must | |
| FR-18 | Pre-test bisa dilewati / dikerjakan nanti | Should | Usulan T1: opsional |

### 5.4 Admin
| ID | Kebutuhan | Prioritas | Catatan |
|---|---|---|---|
| FR-19 | Login dan logout admin | Must | |
| FR-20 | Daftar pendaftar + cari + saring | Must | |
| FR-21 | Detail pendaftar + ringkasan pre-test | Must | |
| FR-22 | Ubah status pendaftaran | Must | Daftar status: W16 |
| FR-23 | Kelola butir dan kunci pre-test | Should | W34 |
| FR-24 | Ekspor data pendaftar (CSV/Excel) | Could | W12 |
| FR-25 | Ubah konten company profile | Could | W26 |

### 5.5 Slot sesi (USULAN, belum di Bab II)
| ID | Kebutuhan | Prioritas | Catatan |
|---|---|---|---|
| FR-26 | Menampilkan ketersediaan slot per sesi per hari (kapasitas, terisi, kosong) di halaman publik | Must | Prototipe sudah ada (data dummy) |
| FR-27 | Pendaftaran hanya untuk sesi yang masih punya slot kosong; sesi penuh ditutup | Must | Dicek ulang di server saat kirim, bukan hanya di tampilan |
| FR-28 | Admin menandai siswa lulus atau keluar, dan slot sesi itu terbuka otomatis | Must | Tanpa ini slot tidak pernah bertambah |
| FR-29 | Admin mengelola jadwal sesi (hari, jam, kelas, kapasitas) | Should | Jam sesi menunggu data lembaga |

Aturan slot: `slot kosong = kapasitas sesi − siswa aktif di sesi itu`. Siswa aktif = pendaftar yang statusnya diterima dan belum lulus/keluar.

## 6. Kebutuhan nonfungsional

| ID | Kategori | Target |
|---|---|---|
| NFR-01 | Usability | Orang tua bisa daftar + pre-test tanpa bantuan |
| NFR-02 | Usability | Bahasa sederhana; UI pre-test ramah anak (tombol besar, gambar) |
| NFR-03 | Kompatibilitas | Responsif HP dan laptop; Chrome, Firefox, Edge, Safari terbaru |
| NFR-04 | Keamanan | Admin wajib login; password di-hash; HTTPS; aman dari injeksi, XSS, CSRF |
| NFR-05 | Privasi | Data minimal; persetujuan wali; data hanya dilihat admin |
| NFR-06 | Integritas | Data konsisten; pendaftaran ganda bisa dikenali (aturan: keputusan tim) |
| NFR-07 | Kinerja | Halaman utama ≤ 3 detik di 4G (usulan) |
| NFR-08 | Keandalan | Skor pre-test selalu sesuai kunci |
| NFR-09 | Ketersediaan | Bisa diakses lewat URL publik (hosting: Bab III) |
| NFR-10 | Keterpeliharaan | Kode terdokumentasi dan ada di repositori |
| NFR-11 | Integritas slot (usulan) | Jumlah siswa di sebuah sesi tidak pernah melebihi kapasitas, termasuk bila dua orang mendaftar slot terakhir bersamaan |

## 7. Alur utama

1. Orang tua buka website → baca info → klik **Daftar**.
2. Isi formulir → centang persetujuan data → kirim → dapat kode pendaftaran.
3. Pilih kerjakan pre-test atau lewati.
4. Jika dikerjakan: pilih jalur → jawab butir per aspek → lihat ringkasan capaian.
5. Admin login → lihat daftar → buka detail + ringkasan pre-test → hubungi orang tua → ubah status.
6. Pengajar tetap menilai kemampuan anak langsung di lokasi (di luar sistem).

## 8. Kriteria keberhasilan

| ID | Kriteria | Target |
|---|---|---|
| KB-01 | Kelengkapan fitur | Semua FR Must terimplementasi |
| KB-02 | Kebenaran fungsi | 100% skenario black box FR Must valid |
| KB-03 | Ketepatan pre-test | Skor benar di semua kasus uji (benar, salah, kosong) |
| KB-04/05 | Penerimaan admin & orang tua | UAT ≥ 70% (usulan, perlu disepakati) |
| KB-06 | SUS (opsional) | ≥ 68 |
| KB-07/08 | Penyelesaian tugas | Orang tua dan admin bisa menyelesaikan tugas utama tanpa bantuan |
| KB-09 | Harapan lembaga | Menunggu W37 |
| KB-10 | Ketepatan slot (usulan) | Skenario uji: sesi penuh tidak bisa didaftar, slot terbuka setelah siswa lulus/keluar, dua pendaftaran serentak untuk slot terakhir hanya satu yang berhasil |

## 9. Keputusan terbuka

| # | Pertanyaan | Usulan |
|---|---|---|
| T1 | Pre-test wajib atau opsional? | Opsional |
| T2 | Orang tua perlu akun? | Tidak, cukup kode pendaftaran |
| T3 | Tindak lanjut setelah daftar | Menunggu W27 |
| Q-G | Soal dan kunci pre-test dari lembaga | Wajib sebelum sprint pre-test |
| — | FR-11, FR-25 dipakai atau tidak | Keputusan tim |
| — | Aturan deteksi pendaftaran ganda (NFR-06) | Usulan: nama anak + tanggal lahir + no. telepon |
| — | Tech stack dan hosting | Lihat SYSTEM_ARCHITECTURE.md. Prototipe statis sudah live di Vercel (20 Nov 2026) |
| T4 | Boleh satu anak mengambil lebih dari satu sesi per minggu? | Menunggu lembaga (memengaruhi hitungan slot) |
| T5 | Sesi penuh: hanya ditutup, atau ada daftar tunggu? | Usulan: ditutup dulu, daftar tunggu masuk Saran Bab VI |
| T6 | Apa itu "test class" (spanduk) dan apa bedanya dengan tes langsung di lokasi? | Menunggu lembaga; memengaruhi langkah 4 alur pendaftaran (W27) |
