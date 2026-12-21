# Menyiapkan database Supabase

Data pendaftar, jadwal, isi website, foto galeri, notifikasi, dan akun admin disimpan di database PostgreSQL milik Supabase.
Aplikasi hanya mengakses database **dari server** lewat `DATABASE_URL`. Kunci publik Supabase tidak dipakai.

## 1. Buat proyek Supabase (sekali saja)

1. Daftar di https://supabase.com lalu klik **New project**.
2. Pilih region yang dekat dengan pengguna (misalnya **Southeast Asia, Singapore**).
3. Buat **Database password**. Pakai huruf dan angka saja (tanpa simbol) supaya tidak perlu di-encode di URL, dan simpan di password manager.

## 2. Ambil connection string

1. Di proyek, klik tombol **Connect** di bagian atas.
2. Pilih **Transaction pooler** (port 6543) dan salin URI-nya.
3. Ganti `[YOUR-PASSWORD]` dengan password database Anda.

Isi file `.env.local` (tidak ikut git):

```
DATABASE_URL=postgresql://postgres.xxxx:PASSWORD@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres
```

## 3. Buat tabel dan akun admin

```bash
npm run db:setup
npm run admin:set -- missrina "kata-sandi-karangan-anda" "Miss Rina"
```

- `db:setup` membuat semua tabel dari `supabase/schema.sql` (aman dijalankan berulang kali). Semua tabel memakai
  Row Level Security tanpa kebijakan, jadi tidak bisa dibaca lewat kunci publik Supabase.
- `admin:set` menyimpan akun admin di tabel `akun` (peran admin). Username 4–30 karakter huruf kecil, angka, `.`, `_`, `-`.
  Yang tersimpan hanya hash kata sandi. Jalankan lagi dengan kata sandi baru untuk menggantinya (sesi lama akun itu ikut gugur).
  Nama tampilan (argumen ketiga) opsional.
- Akun guru dibuat admin dari menu **Akun** di dashboard; akun orang tua dibuat otomatis saat status pendaftar menjadi
  **Mulai belajar** (lihat `docs/RAPOT_SPEC.md`).

### Memperbarui database yang sudah berjalan (Sprint R1, Desember 2026)

Sprint R1 menambah tabel `akun` dan `log_aktivitas` serta kolom status di `siswa`. **Cadangkan database dulu**
(Supabase > Database > Backups, atau `pg_dump`), lalu jalankan `npm run db:setup`. Skema otomatis:

- menyalin akun di `admin_users` ke `akun` (username dijadikan huruf kecil; login tetap tidak peka huruf besar/kecil).
  Username yang tidak memenuhi aturan dilewati dengan pesan; buat ulang dengan `npm run admin:set`. `admin_users` tidak dihapus.
- mengisi `siswa.tanggal_lahir` dari pendaftaran dan `tanggal_masuk` dari waktu data dibuat.
- mengganti indeks unik nama+HP siswa menjadi khusus siswa aktif.

Cookie sesi berganti nama, jadi admin perlu masuk ulang setelah deploy.

### Memperbarui database untuk Sprint R2 (rapot)

Sprint R2 menambah tabel `indikator`, `periode`, `rapot` (termasuk `snapshot` dan `ttd_terbit`, salinan tanda tangan saat terbit)
dan `nilai`. Cadangkan dulu, lalu:

```bash
npm run db:setup
npm run db:seed-indikator
```

`db:seed-indikator` mengisi 12 indikator dari lembaga (RAPOT_SPEC bagian 4) beserta kelompoknya, hanya bila tabel `indikator`
masih kosong. Setelah itu indikator diatur Master di menu **Indikator & Periode**, termasuk membuat periode pertama.

### Memperbarui database: pengajar sebagai data sendiri (20 Des 2026)

Menambah tabel `pengajar`, kolom `akun.pengajar_id`, dan `konsultasi.pengajar_id`, lalu mengisinya dari jadwal yang ada
(nama pengajar di jadwal, `akun.nama_pengajar`, `konsultasi.pengajar`). Sesi di dokumen jadwal mendapat `pengajarId`.
Kolom lama `akun.nama_pengajar` dibiarkan, tidak dipakai kode lagi. Cadangkan dulu, lalu:

```bash
npm run db:setup
```

Jalankan `npm run db:setup` sekali lagi setelah deploy versi baru, supaya konsultasi yang dibuat versi lama di masa peralihan
ikut mendapat `pengajar_id`. Sudah dijalankan di database produksi 20 Des 2026.

## 4. (Opsional) Pindahkan data lama dari file JSON

Jika sebelumnya Anda sudah memakai aplikasi ini dan ada folder `data/` berisi `pendaftar.json`, `jadwal.json`,
`konten.json`, `admin.json`, dan `galeri/`:

```bash
npm run db:import-json
```

Data yang sudah ada di database tidak ditimpa, jadi aman dijalankan lebih dari sekali. Setelah memeriksa hasilnya di
`/admin`, folder `data/` boleh dihapus.

## 5. Jalankan

```bash
npm run dev
```

## 6. Deploy (Vercel)

Tambahkan di Vercel > Project > Settings > Environment Variables:

| Variabel | Keterangan |
|---|---|
| `DATABASE_URL` | Connection string Transaction pooler |
| `DATABASE_POOL_MAX` | `1` (disarankan untuk serverless) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Kunci Cloudflare Turnstile asli |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Pembatas laju yang tahan di server (disarankan) |

Akun admin ada di database, jadi tidak perlu `ADMIN_*` di Vercel. (`ADMIN_SESSION_SECRET` hanya cadangan rahasia sesi bila
`session_secret` belum ada di database; login lewat `ADMIN_USERNAME`/`ADMIN_PASSWORD*` tidak dipakai lagi sejak Sprint R1.)

## Hal yang perlu diperhatikan

- **Proyek gratis Supabase otomatis dijeda setelah sekitar 7 hari tanpa aktivitas.** Saat dijeda, formulir pendaftaran
  gagal sampai proyek dihidupkan lagi dari dashboard. Landing page tetap tampil karena memakai data bawaan sebagai cadangan.
  Untuk lembaga yang aktif, pertimbangkan paket berbayar atau buka dashboard secara berkala.
- **Cadangan data:** pendaftar adalah data anak. Ekspor CSV dari menu Pendaftaran secara berkala. Paket gratis tidak
  punya pemulihan titik waktu.
- **Privasi:** jangan membagikan `DATABASE_URL`, dan jangan pernah menaruhnya di kode atau di variabel berawalan `NEXT_PUBLIC_`.
- **Pengaturan koneksi:** `src/lib/db.ts` memakai `max_pipeline: 1` dan `prepare: false` karena pooler Supabase (mode transaksi) tidak cocok dengan query yang dikirim berurutan tanpa menunggu. Jangan dihapus.
- **Keluar (logout)** menghapus cookie di browser. Token sesi berlaku maksimal 12 jam dan tidak bisa dicabut dari server.

## Jika ada masalah

- *"DATABASE_URL belum diisi"*: isi `.env.local`, lalu restart `npm run dev`.
- *Gagal terhubung / timeout*: pastikan memakai connection string **pooler** dan passwordnya benar. Pada jaringan yang hanya
  mendukung IPv4, connection string "Direct connection" tidak akan bisa tersambung.
- *Login admin 503*: database belum terhubung atau rahasia sesi belum ada. Jalankan `npm run admin:set`.
