# Development Plan — Website Bimbel Lensa Baca

> Metode: Agile (Scrum sederhana), sprint ± 1–2 minggu. Urutan sprint mengikuti master-tracker 5.1.
> Tanggal sprint masih [isi] karena tenggat baru belum ditetapkan (Q-K).
> Terakhir diperbarui: 20 November 2026.

> **REVISI 21 November 2026 (keputusan user, berdasarkan wawancara lanjutan Miss Rina):** pre-test **dihapus total** dari website
> (semua FR/NFR/KB/sprint/tabel terkait pre-test di dokumen ini tidak berlaku lagi); tidak ada kelas privat; pendaftaran online
> menjadi jalur tambahan (konfirmasi admin lewat WhatsApp, tanpa akun orang tua); papan slot hanya info perkiraan yang diubah admin
> (menggantikan FR-26..29 yang otomatis). Isi dokumen ini belum ditulis ulang; rujuk `DEVELOPMENT_PROGRESS.md` dan spesifikasi revisi.

## 1. Prinsip

- Kerjakan **Must** dulu sampai jalan end-to-end, baru Should dan Could.
- Data lembaga yang belum ada (program, jam, harga, soal) pakai **placeholder bertanda `[ISI-Wn]`**, jangan dikarang.
- Setiap fitur selesai = jalan di HP, lolos lint/build, dan punya skenario uji black box.
- Selesai satu sesi kerja → update `DEVELOPMENT_PROGRESS.md`.

## 2. Ketergantungan dari luar kode

| Kebutuhan | Dibutuhkan untuk | Status |
|---|---|---|
| Catatan wawancara 10 Nov (W1–W42) | Konten company profile, kolom formulir, status | Belum di Project (Q-I) |
| Keputusan tech stack (Bab III) | Sprint 0 | Belum |
| Soal & kunci pre-test dari lembaga (Q-G) | Sprint 3 | Belum |
| Foto + izin (W30) | Galeri (FR-05) | Belum |
| Jam sesi, kapasitas, kelas per sesi (W3, W4, W6) | Slot sesi (FR-26..29) | Belum, sekarang dummy. Kapasitas 6 murid per sesi sudah terkonfirmasi (spanduk) |
| Arti "test class" dan alurnya (W27, PRD T6) | Langkah 4 pendaftaran | Belum |
| Aturan slot: satu anak lebih dari satu sesi? daftar tunggu? (PRD T4, T5) | Sprint 1–2 | Belum |
| Keputusan T1, T2, FR-11, FR-25 | Sprint 1–3 | Belum |

## 3. Sprint

### Sprint 0 — Fondasi  · [isi tanggal]
- [ ] Putuskan database, ORM, auth, hosting (SYSTEM_ARCHITECTURE.md bagian 8)
- [ ] Repositori GitHub + aturan branch (`main` stabil, branch per fitur)
- [ ] Setup database, ORM, environment variable, skema awal
- [ ] Layout dasar: header, footer, warna/brand, font, `lang="id"`
- [x] Deploy pertama ke hosting: prototipe statis live di https://bimbel-lensa-baca.vercel.app (20 Nov 2026, deploy manual). Tersambung ke database dan ke Git: belum
**Selesai jika:** URL publik bisa dibuka dan terhubung ke database.

### Sprint 1 — Company profile + formulir pendaftaran  · [isi tanggal]
- [ ] Beranda & profil lembaga (FR-01)
- [x] (Prototipe, data dummy) Papan slot per hari dan sesi (FR-26)
- [ ] Papan slot membaca data dari database (FR-26)
- [ ] Halaman program (FR-02)
- [ ] Info pendaftaran (FR-03)
- [ ] Kontak + tombol WhatsApp/peta (FR-04)
- [ ] Formulir pendaftaran (FR-06) + validasi (FR-07)
- [ ] Persetujuan data, dicek di server (FR-08)
- [ ] Simpan + kode pendaftaran (FR-09)
- [ ] Halaman konfirmasi (FR-10)
**Selesai jika:** orang tua bisa daftar dari HP dan data masuk database.

### Sprint 2 — Dashboard admin  · [isi tanggal]
- [ ] Login/logout admin (FR-19), proteksi `/admin/*`
- [ ] Daftar pendaftar + cari + saring (FR-20)
- [ ] Detail pendaftar (FR-21)
- [ ] Ubah status + riwayat (FR-22)
- [ ] Tandai lulus/keluar yang melepas slot sesi (FR-28)
- [ ] (Should) Kelola jadwal dan kapasitas sesi (FR-29)
- [ ] (Could) Ekspor CSV (FR-24)
**Selesai jika:** admin bisa menemukan pendaftar dan mengubah statusnya.

### Sprint 3 — Pre-test  · [isi tanggal]
- [ ] Data butir & kunci dari lembaga dimasukkan (seed)
- [ ] Pilih jalur (FR-12)
- [ ] Tampilan butir ramah anak per aspek (FR-13), rekam jawaban (FR-14)
- [ ] `lib/scoring.ts` + unit test (FR-15, KB-03)
- [ ] Ringkasan hasil + keterangan D9 (FR-16)
- [ ] Kaitkan ke pendaftar, tampil di detail admin (FR-17, FR-21)
- [ ] Opsi lewati / kerjakan nanti (FR-18, kalau T1 = opsional)
- [ ] (Should) Kelola butir oleh admin (FR-23)
**Selesai jika:** pre-test kedua jalur jalan dan skornya benar di semua kasus uji.

### Sprint 4 — Pengujian, perbaikan, UAT  · [isi tanggal]
- [ ] Black box testing semua FR Must (KB-02)
- [ ] Uji slot: sesi penuh ditolak di server, slot terbuka setelah lulus/keluar, dua pendaftaran serentak untuk slot terakhir (KB-10, NFR-11)
- [ ] Uji keamanan dasar: akses admin tanpa login, input berbahaya (NFR-04)
- [ ] Uji responsif & browser (NFR-03), kecepatan (NFR-07)
- [ ] UAT dengan admin (Miss Rina) dan orang tua (KB-04, KB-05, KB-07, KB-08)
- [ ] Perbaikan hasil uji
- [ ] (Could) FR-05, FR-11, FR-25 jika waktu cukup
**Selesai jika:** kriteria KB-01 s.d. KB-08 tercapai dan hasil uji terdokumentasi untuk Bab V.

## 4. Definition of Done (per fitur)

1. Sesuai FR di PRD dan dicek di layar HP.
2. `npm run lint` dan `npm run build` lolos.
3. Validasi dan aturan akses dicek di server.
4. Skenario black box ditulis (untuk Bab V).
5. Sudah di-merge ke `main` dan ter-deploy.
6. `DEVELOPMENT_PROGRESS.md` diperbarui.

## 5. Pembagian peran (isi bersama tim, untuk Bab III 3.2)

| Anggota | Peran | Fokus |
|---|---|---|
| [isi] | Product owner / penghubung lembaga | Data lembaga, UAT |
| [isi] | Frontend | Company profile, UI pre-test |
| [isi] | Backend / database | Skema, form, admin |
| [isi] | QA / dokumentasi | Skenario uji, laporan Bab V |
| [isi] | UI/UX | Wireframe, mockup |

## 6. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Data wawancara terlambat | Konten & kolom form belum pasti | Bangun dengan placeholder, kolom mudah diubah |
| Soal pre-test belum ada | Sprint 3 tertahan | Bangun mesin pre-test dengan butir contoh bertanda "contoh", ganti saat data datang |
| Tech stack lambat diputuskan | Sprint 0 tertunda | Putuskan paling lambat sebelum Sprint 0 dimulai |
| Fitur melebar | Tidak selesai | Pegang MoSCoW, Could hanya kalau Must sudah selesai |
