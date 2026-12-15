# Development Plan — Sistem Pendaftaran dan Rapot Digital Lensa Baca

> Ditulis ulang 10 Desember 2026 setelah revisi dosen (judul baru, sistem lebih kompleks). Versi lama (pre-test) ada di riwayat git.
> Tenggat revisi: ± 2 minggu (sekitar 24 Desember 2026). Fokus sistem dulu, laporan menyusul.
> Acuan: `USE_CASES.md` (UC-xx), `RAPOT_SPEC.md` (skema, API, aturan), `PRD.md` (FR-xx).

## 1. Prinsip

- Kerjakan per sprint berurutan; tiap sprint harus jalan end-to-end sebelum lanjut.
- Must dulu, Should bila Must selesai, Could hanya bila waktu sisa.
- Tidak ada dependensi baru tanpa persetujuan user. Perubahan skema: tambah ke `supabase/schema.sql` (idempoten), cadangkan database sebelum `npm run db:setup` ke produksi.
- Jangan mengarang data lembaga. Indikator awal sudah dari Miss Rina (RAPOT_SPEC bagian 4).
- Selesai satu sesi kerja → catat di `DEVELOPMENT_PROGRESS.md`.

## 2. Yang sudah ada (tidak dikerjakan ulang)

Company profile + konten editable, pendaftaran online tanpa akun + Turnstile + rate limit, cek status, dashboard admin
(pendaftaran, daftar tunggu, tawaran kursi, pindah sesi, input manual, CSV), Jadwal & Slot, Isi Kelas (impor/ekspor CSV dihapus 10 Des, diganti unduh jadwal PDF),
profil guru, berita, testimoni, galeri, QR poster PDF. Database Supabase, deploy manual ke Vercel.

## 3. Sprint

### Sprint R1 — Akun dan peran · 10–13 Des
- [x] Skema: `akun` (ortu punya `siswa_id`), `log_aktivitas`, perluasan `siswa` (status, tanggal, akses_sampai), migrasi `admin_users` → `akun`, ubah `admin:set`
- [x] `src/lib/auth.ts`: sesi staf dan ortu, `wajibStaf`, `wajibOrtu` (siswa diambil dari sesi, RAPOT_SPEC 3)
- [x] Pasang cek peran di **semua** `/api/admin/*` lama sesuai tabel hak akses; menu admin per peran (UC-A07)
- [x] Kelola akun guru (UC-A05), reset sandi ortu/guru (UC-A04), ubah nomor WA (UC-A06)
- [x] Aktivasi otomatis akun ortu per anak saat Mulai belajar, `buatUsername` (nama anak + tanggal lahir) + kotak sandi sementara + teks WA (UC-A01, UC-A02)
- [x] Profil Saya: ganti sandi + tanda tangan digital (gambar di kanvas atau unggah), karena dibutuhkan untuk terbit rapot di R2
- [x] Menu Akun (admin): atur tanda tangan guru mana pun (lihat, gambar/unggah, ganti, hapus) + log
- [x] `/masuk`, ganti sandi wajib, logout, rate limit login (UC-A03)
- [x] Perbaiki perilaku lama yang menghapus siswa (RAPOT_SPEC bagian 9, poin 1–6); Isi Kelas hanya siswa aktif
- [x] Data Siswa: daftar, profil, tandai keluar, aktifkan lagi (UC-S01, UC-S02, UC-S05)
- [x] Log aktivitas dasar (UC-A08)
**Selesai jika:** guru login dan tidak bisa membuka konten website; status Mulai belajar membuat akun ortu; ortu bisa login dan melihat daftar anaknya (masih kosong rapot).

### Sprint R2 — Indikator, periode, penilaian · 14–17 Des
- [x] Skema `indikator`, `periode`, `rapot`, `nilai` + seed 12 indikator dengan kelompok (`npm run db:seed-indikator`)
- [x] Indikator & Periode editor (UC-I01, UC-I02), buat periode berikutnya, tutup periode
- [x] Penilaian per siswa: draf otomatis, bawa Tercapai periode lalu, 3 status, catatan, simpan dengan versi (UC-R01, R03, R04, R05)
- [x] Terbitkan per siswa dan massal, snapshot, peringatan rapot kosong (UC-R06)
- [x] Ubah setelah terbit (label Diperbarui + log), tarik kembali, lewati (UC-R07, R08)
- [x] Progres penilaian per periode/pengajar (UC-R09)
- [x] Ortu: beranda, riwayat rapot, halaman rapot, tanda Baru + `dilihat_ortu_pada` (UC-M01, M02, N02)
- [ ] (Should) Grid penilaian satu sesi (UC-R02)
**Selesai jika:** guru mengisi dan menerbitkan rapot, ortu melihatnya; ortu lain tidak bisa membukanya.

### Sprint R3 — Dokumen, notifikasi, kelulusan · 18–21 Des (kode selesai 10 Des)
- [x] `rapotGambar.ts`: rapot PDF A4 untuk guru dan ortu (UC-R10, UC-M04), memakai `pdfGambar.ts`
- [x] Kartu WA (PNG) + Web Share / fallback unduh + `wa.me`, catat `wa_dikirim_pada` (UC-N01)
- [x] Grafik progres SVG + linimasa kemampuan (UC-M03)
- [x] Luluskan siswa + peringatan, ringkasan belajar, sertifikat digital PDF + nomor + tanda tangan guru, teks kelulusan diatur Master (UC-L01, L02, L03)
- [x] Akses alumni 2 tahun + banner 30 hari + pengingat WA dari daftar alumni (UC-L04, N04)
- [x] Tombol "Masuk orang tua" di header/footer, bagian "Rapot digital" di beranda, cek status menyebut akun ortu, gambar pratinjau tautan umum
- [x] Could: verifikasi sertifikat lewat QR, cetak massal rapot satu sesi (selesai 10 Des)
**Selesai jika:** rapot dan sertifikat bisa diunduh PDF, pemberitahuan WA terkirim dengan gambar, alumni dibatasi.

### Tambahan — Konsultasi orang tua dan guru · 15 Des (disetujui user)
- [x] Tanggal pembagian rapot per periode, tabel `konsultasi`, API staf dan ortu, menu Konsultasi, bagian Konsultasi di beranda ortu (UC-K01..K05)
- [x] Skema konsultasi sudah dijalankan di Supabase (15 Des, data dicadangkan dulu ke `data/cadangan/`)

### Tambahan — Pembayaran SPP (status saja) · 15 Des (disetujui user)
- [x] Tabel `tagihan_spp`, kolom `siswa.spp_khusus`, API admin dan ortu, menu Pembayaran SPP, bagian SPP dan pengingat di beranda ortu (UC-B01..B09)
- [x] Skema SPP sudah dijalankan di Supabase (15 Des, data dicadangkan dulu)
- [ ] Miss Rina mengisi jatuh tempo, rekening, dan QRIS di menu Pembayaran SPP (penagihan baru berjalan setelah itu)

### Sprint R4 — Impor, uji, rilis · 22–24 Des
- [x] Grid penilaian satu sesi (UC-R02, Should; sisa dari R2), selesai 10 Des
- [x] ~~Impor Excel (UC-S03)~~ dihapus 10 Des: Data Siswa jadi data master, Isi Kelas tampilan + pindah sesi + jadwal PDF
- [ ] Uji semua skenario RAPOT_SPEC bagian 10, terutama IDOR dan hak akses guru
- [ ] Bersihkan data dummy; cadangkan database; `npm run db:setup` di produksi; deploy Vercel; uji di live (login ortu, guru, admin)
- [ ] Siapkan skenario UAT: admin (Miss Rina), guru, ± 10 orang tua; kuesioner SUS
- [ ] Tangkapan layar tiap halaman untuk laporan (versi desktop)
- [x] (Could) Verifikasi QR sertifikat, cetak rapot massal (10 Des)
**Selesai jika:** semua Must lolos uji, sudah live, siap UAT.

## 4. Definition of Done (per fitur)

1. Sesuai UC/FR dan aturan di RAPOT_SPEC.
2. Cek peran dan kepemilikan data di server.
3. `npm run lint` dan `npm run build` lolos.
4. Skenario uji black box ditulis (bahan Bab V).
5. Dicek di browser desktop (laporan pakai versi desktop) dan sekilas di HP.
6. `DEVELOPMENT_PROGRESS.md` diperbarui.

## 5. Risiko

| Risiko | Mitigasi |
|---|---|
| Fitur terlalu banyak untuk 2 minggu | Pegang urutan sprint; Should/Could boleh digeser ke Saran Bab VI |
| Migrasi akun merusak login admin produksi | Cadangkan DB; migrasi menyalin, tidak menghapus `admin_users`; uji di lokal dulu |
| Kebocoran data anak antar orang tua | Endpoint ortu hanya memakai `siswaId` dari sesi + uji IDOR wajib |
| Perilaku lama menghapus siswa berapot | Kerjakan RAPOT_SPEC bagian 9 di Sprint R1, sebelum ada rapot sungguhan |
| Indikator dan teks sertifikat belum final | Semua bisa diedit admin; sertifikat dikerjakan paling akhir di R3 |
