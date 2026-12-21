# Spesifikasi Teknis — Akun, Peran, dan Rapot Digital

> Dibuat 10 Desember 2026. Panduan eksekusi untuk Claude Code. Use case ada di `USE_CASES.md` (UC-xx).
> Ikuti pola kode yang sudah ada: driver `postgres` lewat `src/lib/db.ts`, store per domain di `src/lib/*Store.ts`,
> route handler di `src/app/api/**`, komponen admin di `src/components/*Editor.tsx`, hash scrypt di `adminAuth.ts`,
> PDF tanpa pustaka seperti `pdfA5()` di `src/lib/posterQr.ts`. **Tidak ada dependensi baru** kecuali disetujui user.
> Sebelum menulis kode Next.js, baca docs di `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

---

## 1. Keputusan teknis

| # | Keputusan | Alasan |
|---|---|---|
| T1 | Satu tabel akun untuk admin, guru, orang tua (`akun`) dengan kolom `peran` | Satu mekanisme sesi dan hash; menggantikan `admin_users` |
| T2 | **Semua peran login dengan username** (unik di seluruh tabel `akun`, huruf kecil). **Satu akun orang tua = satu siswa** (`akun.siswa_id`); username = nama depan anak + 2 angka tanggal lahir. Kakak-adik akun terpisah; nomor WA tetap di data siswa, hanya untuk pesan | Keputusan user 10 Des |
| T3 | Sesi = cookie HMAC seperti sekarang, payload `{akunId, peran, versiSandi, exp}`. `versiSandi` naik saat reset/ganti sandi → sesi lama gugur | Tidak perlu tabel sesi |
| T4 | Dua cookie terpisah: `lb_staf_session` (admin/guru, 12 jam) dan `lb_ortu_session` (orang tua, 30 hari) | Orang tua jarang login ulang; staf lebih ketat |
| T5 | Rapot terbit disimpan sebagai snapshot JSON | Perubahan indikator tidak mengubah rapot lama |
| T6 | PDF dan gambar kartu rapot dibuat di browser dengan `<canvas>` lalu dibungkus PDF tanpa pustaka (generalisasi `pdfA5` → `pdfDariJpeg(ukuran)`) | Pola sudah terbukti di poster QR |
| T7 | Grafik pakai SVG buatan sendiri | Tanpa pustaka chart |
| T8 | Batas akses alumni dicek saat login dan saat membaca data (lazy), tanpa cron | Sederhana, cocok Vercel |
| T9 | Notifikasi = tombol WA (Web Share API untuk gambar di HP, fallback unduh gambar + `wa.me`). **Tanpa email** | Tanpa biaya API WA; keputusan user 10 Des |
| T10 | Tanda tangan digital guru disimpan sebagai PNG (bytea) di akun, dibuat dengan kanvas gambar atau unggah | Sertifikat digital, keputusan user 10 Des |
| T11 | Angka **terisi** slot dihitung dari jumlah siswa `aktif` per sesi, bukan kolom manual. Sisa di website = kapasitas − aktif − daftar tunggu; 0 bila sesi `tutup`. Kapasitas dan "tutup pendaftaran" tetap diatur admin. Rumus di `hitungKursi` (`src/lib/slotHelper.ts`); kolom `terisi` lama di dokumen jadwal hanya cadangan bila hitungan gagal | UC-U04, keputusan user 20 Des. **Selesai 20 Des (tahap 3)** |
| T12 | Pengajar jadi data sendiri (bukan teks bebas di jadwal); akun guru menunjuk ke pengajar, bukan lewat kecocokan `nama_pengajar`. Pengajar boleh tanpa akun. Profil guru website tetap terpisah | UC-U02/U03, keputusan user 20 Des. **Selesai 20 Des (tahap 4)**: tabel `pengajar`, `akun.pengajar_id` (unik), `konsultasi.pengajar_id`, `pengajarId` di sesi dokumen jadwal; nama selalu dibaca dari tabel. Migrasi di akhir `supabase/schema.sql` |
| T13 | Admin memakai URL per menu (`/admin/<menu>`, `/admin/pengaturan/<bagian>`); hak akses tetap dicek di server per rute API | UC-U01 |

---

## 2. Skema database (tambahkan ke `supabase/schema.sql`, tetap idempoten)

```sql
create table if not exists akun (
  id uuid primary key default gen_random_uuid(),
  peran text not null check (peran in ('admin', 'guru', 'ortu')),
  nama text not null check (char_length(nama) between 2 and 100),
  username text not null unique,       -- semua peran login pakai ini, huruf kecil [a-z0-9._-], 4–30
  siswa_id uuid unique references siswa(id),  -- ortu: tepat satu siswa per akun
  password_hash text not null,         -- scrypt$salt$hash
  wajib_ganti_sandi boolean not null default true,
  versi_sandi int not null default 1,
  aktif boolean not null default true,
  nama_pengajar text,                  -- guru: tautan opsional ke nama pengajar di jadwal
  tanda_tangan bytea,                  -- guru/admin: PNG transparan maks. 300 KB
  tanda_tangan_tipe text,
  login_terakhir timestamptz,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz,
  check ((peran = 'ortu') = (siswa_id is not null))
);

-- Perluasan siswa (Isi Kelas)
alter table siswa add column if not exists tanggal_lahir date;
alter table siswa add column if not exists tanggal_masuk date not null default current_date;
alter table siswa add column if not exists status text not null default 'aktif';
alter table siswa add column if not exists tanggal_selesai date;   -- lulus/keluar
alter table siswa add column if not exists alasan_keluar text;
alter table siswa add column if not exists akses_sampai date;      -- batas akses ortu alumni (bagian 8)
-- check status in ('aktif','lulus','keluar') lewat constraint bernama (do-block bila belum ada)
-- sesi_id: boleh tetap terisi untuk riwayat; HITUNGAN KELAS hanya status = 'aktif'.
-- Ganti siswa_unik_idx menjadi parsial: unique (lower(nama_anak), no_hp_norm) where status = 'aktif'

create table if not exists indikator (
  id uuid primary key default gen_random_uuid(),
  urutan int not null,
  judul text not null check (char_length(judul) between 3 and 200),
  rincian text check (char_length(rincian) <= 500),
  kelompok text,                          -- opsional, menunggu konfirmasi (UC-I01)
  aktif boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz
);

create table if not exists periode (
  id uuid primary key default gen_random_uuid(),
  nama text not null,                     -- contoh: "Januari–Maret 2027"
  mulai date not null,
  selesai date not null check (selesai > mulai),
  ditutup boolean not null default false,
  dibuat_pada timestamptz not null default now()
);  -- larangan tumpang tindih dicek aplikasi dalam transaksi

create table if not exists rapot (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null references siswa(id),
  periode_id uuid not null references periode(id),
  status text not null default 'draf' check (status in ('draf', 'terbit', 'dilewati')),
  catatan_guru text check (char_length(catatan_guru) <= 1000),
  versi int not null default 1,           -- optimistic locking
  snapshot jsonb,                         -- terisi saat terbit (lihat bagian 5)
  diterbitkan_pada timestamptz,
  diterbitkan_oleh uuid references akun(id),
  diperbarui_setelah_terbit timestamptz,
  wa_dikirim_pada timestamptz,
  dilihat_ortu_pada timestamptz,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz,
  unique (siswa_id, periode_id)
);

create table if not exists nilai (
  rapot_id uuid not null references rapot(id) on delete cascade,
  indikator_id uuid not null references indikator(id),
  status text not null default 'belum_dinilai' check (status in ('tercapai', 'belum_tercapai', 'belum_dinilai')),
  diubah_oleh uuid references akun(id),
  diubah_pada timestamptz not null default now(),
  primary key (rapot_id, indikator_id)
);

create table if not exists sertifikat (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null unique references siswa(id),
  nomor text not null unique,             -- LB/<tahun>/<urut 3 digit>
  tanggal_lulus date not null,
  ringkasan jsonb not null,               -- lihat bagian 7
  catatan_penutup text check (char_length(catatan_penutup) <= 1000),
  kode_verifikasi text not null unique,   -- acak 10 karakter, untuk QR (Could)
  teks_kelulusan text not null,           -- salinan teks saat terbit
  ttd_terbit bytea not null,              -- salinan tanda tangan penerbit
  diterbitkan_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now()
);

create table if not exists log_aktivitas (
  id bigserial primary key,
  akun_id uuid references akun(id),
  aksi text not null,                     -- contoh: rapot.terbit, nilai.ubah, akun.reset
  objek text, objek_id text,
  detail jsonb,
  dibuat_pada timestamptz not null default now()
);
```

- Semua tabel baru: `enable row level security` + `revoke ... from anon, authenticated` seperti tabel lama.
- Indeks: `rapot (periode_id, status)`, `log_aktivitas (dibuat_pada desc)`, `siswa (status)`.
- **Migrasi `admin_users` → `akun`:** di `db-setup.mjs`, salin tiap baris `admin_users` ke `akun` (peran admin, `wajib_ganti_sandi=false`) bila belum ada. `admin_users` dibiarkan dulu, tidak dipakai kode. `npm run admin:set` diubah menulis ke `akun`.

---

## 3. Hak akses

| Kemampuan | ortu | guru | admin |
|---|---|---|---|
| Pendaftaran: lihat, ubah status, catatan, WA, input manual | – | ✓ | ✓ |
| Pendaftaran: hapus, ekspor CSV | – | – | ✓ |
| Isi Kelas, Data Siswa: lihat, ubah, pindah sesi, tandai keluar | – | ✓ | ✓ |
| Hapus siswa permanen (salah input) | – | – | ✓ |
| Nilai, catatan, terbit, tarik, kirim WA, unduh PDF | – | ✓ | ✓ |
| Luluskan, sertifikat | – | ✓ | ✓ |
| Konsultasi: jawab, undang, selesaikan | – | ✓ (anak di jadwalnya) | ✓ |
| Konsultasi anak sendiri: ajukan, jawab undangan, batalkan | ✓ | – | – |
| Pembayaran SPP: pengaturan, cek bukti, catat, ubah nominal | – | – | ✓ |
| SPP anak sendiri: lihat tagihan, kirim bukti | ✓ | – | – |
| Indikator, periode | – | – | ✓ |
| Tanda tangan digital milik sendiri | – | ✓ | ✓ |
| Tanda tangan digital guru lain | – | – | ✓ |
| Akun guru; buat/reset/nonaktif akun ortu | – | reset & kirim ulang sandi ortu | ✓ |
| Konten website, guru, berita, testimoni, galeri, QR, jadwal & slot | – | – | ✓ |
| Log aktivitas | – | – | ✓ |
| Data anak sendiri (rapot terbit, grafik, sertifikat) | ✓ | – | – |

Implementasi: helper di `src/lib/auth.ts` (pengganti `adminAuth.ts`, tetap ekspor nama lama sebagai alias selama transisi):
- `ambilSesiStaf()`, `wajibStaf(peran?: ('admin'|'guru')[])` → 401/403.
- `ambilSesiOrtu()`, `wajibOrtu()` → 401 dan mengembalikan `siswaId` milik akun. Endpoint orang tua **tidak menerima ID siswa dari klien**; selalu pakai `siswaId` dari sesi. Rapot diambil dengan `where id = $1 and siswa_id = $sesi.siswaId` (tidak cocok → 404).
- Semua route `/api/admin/*` yang ada sekarang harus diberi daftar peran eksplisit sesuai tabel di atas.

---

## 4. Data awal indikator (seed, dari Miss Rina 10 Des 2026; teks akan disempurnakan)

1. Memegang pensil (menulis garis tegak, datar, miring, lengkung, zigzag, dan gelombang)
2. Mengenal huruf besar, mulai dari yang paling mudah: I, L, T, F, E, H, N, A, V, W, M, Y, K, Z, X, D, P, B, R, U, O, Q, J, C, G
3. Mengenal angka 0–10
4. Mampu menghitung penjumlahan dan pengurangan
5. Mengenal huruf kecil a–z
6. Mengenal 2 suku kata (menulis dan membaca 2 suku kata)
7. Mengenal 3 suku kata (menulis dan membaca kalimat sederhana, misal "papa saya polisi")
8. Mengenal bunyi akhiran (S, H, R, K, L, M, N, NG, P, T, U, I) serta bunyi nga, ngi, ngu, nge, ngo dan nya, nyi, nyu, nye, nyo
9. Menulis nama bilangan
10. Menulis dan membaca cerita
11. Mengenal materi SD (Pancasila, rukun iman, rukun Islam, malaikat, nama nabi, mukjizat)
12. Latihan menjawab soal-soal yang berhubungan dengan materi SD

Catatan: naskah asli menulis huruf "C" dua kali di indikator 2; disimpan sekali.

**Kelompok awal** (disetujui user 10 Des, bisa diubah admin): Menulis = 1, 9 · Membaca = 2, 5, 6, 7, 8, 10 · Berhitung = 3, 4 · Persiapan SD = 11, 12.
Grafik per aspek menghitung persentase Tercapai per kelompok; indikator tanpa kelompok masuk "Lainnya".
Seed lewat skrip `npm run db:seed-indikator` (hanya mengisi bila tabel kosong).

---

## 5. Logika rapot

- **Buat draf:** saat guru membuka siswa X di periode P dan belum ada rapot → buat rapot draf + baris `nilai` untuk semua indikator aktif.
  Isi awal: indikator yang `tercapai` di rapot **terbit** terakhir siswa X → `tercapai`; lainnya `belum_dinilai` (UC-R03).
- **Draf vs indikator:** saat draf dibuka, tambahkan baris `nilai` untuk indikator aktif baru; baris untuk indikator nonaktif tidak ditampilkan.
- **Simpan:** `PUT` dengan `versi`; `update ... where id = $1 and versi = $2` lalu `versi + 1`. 0 baris → 409 dengan nama pengubah terakhir.
- **Terbit:** dalam transaksi, set `status='terbit'`, `diterbitkan_*`, dan `snapshot`:
  ```json
  { "siswa": {"nama": "...", "sesi": "..."}, "periode": {"nama": "...", "mulai": "...", "selesai": "..."},
    "indikator": [{"id": "...", "urutan": 1, "judul": "...", "status": "tercapai"}],
    "ringkas": {"tercapai": 3, "belum_tercapai": 1, "belum_dinilai": 8, "total": 12},
    "catatan_guru": "...", "guru": "Miss Rina", "diterbitkan_pada": "..." }
  ```
- **Ubah setelah terbit:** perbarui `nilai`, buat ulang `snapshot`, set `diperbarui_setelah_terbit=now()`, catat log dengan nilai lama/baru.
- **Tarik:** status → `draf`, `snapshot=null`, alasan wajib, log.
- **Lewati:** status `dilewati` untuk siswa yang baru masuk (UC-R04); tidak tampil ke orang tua.
- Orang tua **hanya** membaca `snapshot` dari rapot berstatus `terbit`. Saat dibuka pertama kali, isi `dilihat_ortu_pada`.
- Periode `ditutup`: guru tidak bisa membuat/mengubah draf; admin masih bisa koreksi rapot terbit.

---

## 6. Halaman dan API

### Halaman
| Rute | Untuk | Isi |
|---|---|---|
| `/masuk` | ortu | Login username + sandi, tautan "Lupa username atau kata sandi?" (WA admin) |
| `/masuk/ganti-sandi` | ortu | Wajib saat `wajib_ganti_sandi` |
| `/ortu` | ortu | Beranda anak (UC-M01): rapot terbaru, riwayat, grafik, linimasa, sertifikat, banner alumni |
| `/ortu/rapot/[rapotId]` | ortu | Rapot lengkap + unduh PDF |
| `/admin` | staf | Login staf, menu per peran. **Struktur menu mengikuti UC-U01 (20 Des)**: menu kerja (Beranda, Pendaftaran, Siswa, Rapot, Pembayaran SPP, Website) dan satu menu **Pengaturan** (admin) berisi Lembaga & Biaya, Pengajar & Jadwal, Pembayaran SPP, Rapot (indikator, periode, tanggal pembagian), Sertifikat, Akun Staf, Log. Profil Saya di menu avatar |
| `/sertifikat/cek/[kode]` | publik | Could: verifikasi sertifikat, nama disamarkan |

Komponen baru (pola `*Editor.tsx`): `SiswaEditor`, `PenilaianEditor` (per siswa), `PenilaianGrid` (per sesi), `IndikatorEditor`, `PeriodeEditor`, `AkunEditor`, `KelulusanEditor`, `RapotView` (dipakai staf dan ortu), `GrafikProgres` (SVG).
Library: `src/lib/akunStore.ts`, `rapotStore.ts`, `indikatorStore.ts`, `periodeStore.ts`, `sertifikatStore.ts`, `logStore.ts`, `rapotGambar.ts` (canvas kartu WA, PDF rapot A4, sertifikat A4 landscape).

### API (semua validasi di server)
| Metode & rute | Peran | Fungsi |
|---|---|---|
| `POST /api/masuk`, `POST /api/masuk/keluar`, `POST /api/masuk/ganti-sandi` | ortu | Login, logout, ganti sandi |
| `GET /api/ortu/beranda` | ortu | Data anak dari sesi: riwayat rapot terbit (snapshot ringkas), data grafik, sertifikat |
| `GET /api/ortu/rapot/[id]` | ortu | Snapshot rapot; set `dilihat_ortu_pada` |
| `GET/POST/PATCH /api/admin/akun` | admin (guru: reset ortu) | Daftar, buat guru, reset sandi, nonaktif, ubah username, buat akun ortu untuk siswa yang belum punya |
| `GET/PUT/DELETE /api/admin/profil/tanda-tangan` | staf (milik sendiri) | Simpan tanda tangan PNG (cek isi file, maks. 300 KB) |
| `GET/PUT/DELETE /api/admin/akun/[id]/tanda-tangan` | admin | Atur tanda tangan guru/admin mana pun; dicatat di log (`ttd.ubah`) |
| `GET/POST/PATCH /api/admin/indikator` | admin | CRUD + urutan + nonaktif |
| `GET/POST/PATCH /api/admin/periode` | admin | CRUD, buat periode berikutnya, tutup |
| `GET /api/admin/rapot?periode=&sesi=&status=` | staf | Daftar + progres (UC-R09) |
| `GET/PUT /api/admin/rapot/[id]` | staf | Buka/buat draf, simpan nilai + catatan (dengan versi) |
| `POST /api/admin/rapot/[id]/terbit`, `/tarik`, `/lewati`, `/wa` | staf | Aksi status; `/wa` mencatat `wa_dikirim_pada` |
| `POST /api/admin/rapot/terbit-massal` | staf | Terbitkan semua draf yang tidak kosong untuk periode + sesi |
| `PATCH /api/admin/siswa/[id]` | staf | Data siswa, tandai keluar, aktifkan lagi |
| `POST /api/admin/siswa/[id]/lulus` | staf | Luluskan + (opsional) terbitkan sertifikat |
| `GET /api/admin/log` | admin | Log aktivitas |
| `GET/POST /api/admin/konsultasi`, `PATCH /api/admin/konsultasi/[id]` | staf (guru: anak di jadwalnya) | Daftar, undang; aksi `setuju`, `tolak`, `usul`, `batal`, `selesai` (dengan versi) |
| `GET/POST /api/ortu/konsultasi`, `PATCH /api/ortu/konsultasi/[id]` | ortu | Data dan pengajuan; aksi `setuju`, `usul`, `batal`. Milik anak lain → 404 |
| `GET /api/admin/spp?bulan=`, `PATCH /api/admin/spp/[id]`, `GET /api/admin/spp/[id]/bukti` | admin | Tagihan per bulan; aksi `terima`, `tolak`, `lunas`, `batal`, `nominal`, `ingatkan` (`bebas` dihapus 21 Des) (dengan versi) |
| `GET, PUT /api/admin/absensi` | guru, admin | Baca, simpan, dan rekap (`mode=rekap`) absensi. Guru meminta kelas lain → 403; satu anak tidak sah membatalkan semua |
| `GET /api/admin/spp/rekap?dari=&sampai=` | admin | Rekap per anak per bulan, maks. 24 bulan. Anak nonaktif hanya muncul bila punya catatan di rentang itu |
| `POST /api/admin/spp` | admin | Catat pembayaran: `bulan`, `jumlah` (1–12 bulan berurutan), `siswaIds`, `status` lunas/belum, `metode`, `tanggal`, `nominal`. Salah satu sudah dicatat → 409, tidak ada yang tersimpan. Aksi PATCH `hapus` hanya di luar tagihan otomatis |
| `PUT /api/admin/spp/pengaturan`, `GET/PUT/DELETE /api/admin/spp/qris` | admin | Jatuh tempo, bulan mulai, rekening, gambar QRIS |
| `GET /api/ortu/spp`, `GET /api/ortu/spp/qris`, `GET/PUT /api/ortu/spp/[id]/bukti` | ortu | Tagihan anak sendiri, QRIS, kirim bukti (JPG/PNG/WebP maks. 2 MB) untuk satu atau beberapa bulan (`?bulan=`), id `baru` = bayar di muka. Milik anak lain → 404 |

### Perubahan pada alur pendaftaran yang sudah ada
- Di `updatePendaftar` saat status baru = `mulai_belajar`: setelah `masukkanDariPendaftar`, panggil `siapkanAkunOrtu(siswa)`:
  siswa sudah punya akun → aktifkan lagi bila nonaktif; belum → buat akun ortu dengan `siswa_id`, kembalikan `{status:'dibuat', username, sandiSementara}`.
  `buatUsername(namaAnak, tanggalLahir)`: kata pertama nama anak, huruf kecil, buang aksen dan non-huruf, potong 20 karakter, + `DD` tanggal lahir;
  bentrok → + `MM`; masih bentrok → + `-2`, `-3`, ... Tanpa tanggal lahir → 2 angka acak + tandai `perlu_cek_username` di respons.
  Respons API membawa info ini supaya UI menampilkan kotak akun + tombol WA (sandi sementara tidak pernah disimpan dalam bentuk asli dan tidak dikirim ulang).

---

## 7. PDF, gambar, grafik

- **Rapot PDF (A4 portrait):** kop (logo `public/logo`, nama lembaga, alamat dari konten), judul "Rapot Perkembangan Calistung", identitas (nama, sesi, pengajar, periode), tabel No | Kemampuan | Keterangan, legenda, catatan guru, tempat tanggal + nama guru, catatan "Diperbarui …" bila ada. Teks status: **Tercapai**, **Belum Tercapai**, **–**. Teks panjang dibungkus otomatis; lebih dari satu halaman bila perlu.
- **Kartu WA (PNG 1080×1350):** logo, "Rapot periode Jan–Mar 2027 untuk Ananda {nama panggilan} sudah terbit", lingkaran progres "5 dari 12 kemampuan tercapai", 3 kemampuan yang baru tercapai periode ini, tautan pendek. Hanya nama depan anak.
- **Teks WA** di `src/lib/pesanWa.ts`: sapaan sesuai hubungan (pola yang sudah ada), tautan `/ortu/rapot/<id>`.
- **Sertifikat digital (A4 landscape)**: teks kelulusan dari pengaturan (`app_settings` key `sertifikat`), nama dan **tanda tangan digital** guru penerbit (dari `akun.tanda_tangan`). **Rapot PDF wajib memuat tanda tangan digital guru penerbit**; endpoint terbit menolak (422) bila penerbit belum punya `tanda_tangan`. Saat terbit, PNG tanda tangan penerbit **disalin** ke kolom `ttd_terbit` di baris `rapot`/`sertifikat` [KEPUTUSAN 10 Des, menggantikan rencana tabel `tanda_tangan_arsip`], sehingga mengganti/menghapus tanda tangan (oleh guru atau admin) tidak mengubah rapot/sertifikat yang sudah terbit. PNG diambil lewat endpoint yang hanya bisa diakses staf atau ortu pemilik rapot.
  Halaman 2 ringkasan belajar: tanggal masuk–lulus, lama belajar (bulan), jumlah periode, linimasa indikator (periode pertama tercapai), catatan penutup.
  `ringkasan` dihitung saat lulus dan disimpan (tidak berubah walau rapot dikoreksi kemudian, kecuali sertifikat diterbitkan ulang oleh admin).
- **Grafik:** SVG garis "tercapai per periode" (sumbu y 0..total), titik bisa disentuh menampilkan angka; versi tabel untuk pembaca layar.
- OG image untuk tautan `/ortu/*`: gambar umum Lensa Baca (pakai `ImageResponse` seperti `icon.tsx`), **tanpa** data anak; halaman `/ortu/*` `noindex`.

---

## 8. Akses alumni

- Saat siswa lulus/keluar, isi `siswa.akses_sampai = tanggal_selesai + 2 tahun`. Admin bisa memperpanjang dengan mengubah `akses_sampai` tanpa mengubah tanggal lulus.
- Saat login dan setiap request ortu: siswa milik akun harus `status='aktif'` **atau** `akses_sampai >= current_date`.
- Bila tidak → login ditolak dengan pesan "Akses sudah berakhir, hubungi admin".
- Banner 30 hari sebelum `akses_sampai`.

---

## 9. Perilaku lama yang WAJIB diubah (konflik dengan rapot)

1. `keluarkanDariPendaftar` (`siswaStore.ts`) menghapus baris `siswa` saat status pendaftar keluar dari Mulai belajar → ganti: bila siswa sudah punya rapot/akun tertaut, set `status='keluar'` (dengan konfirmasi di UI); hapus hanya bila belum punya rapot.
2. `hapusSiswa` → tolak bila ada rapot; arahkan ke "Tandai keluar". Hapus permanen hanya admin, dengan konfirmasi ketik nama anak.
3. ~~`imporSiswa` mode `ganti`~~ (impor dihapus 10 Des).
4. `hitungSiswaPerSesi`, kapasitas per sesi, daftar Isi Kelas → hanya `status='aktif'`.
5. `siswa_unik_idx` → jadi indeks unik parsial `where status='aktif'` (anak yang pernah lulus bisa terdaftar lagi).
6. "Hapus & batalkan pendaftaran" di Isi Kelas → bila ada rapot, jadikan keluar, bukan hapus.
7. `scripts/dummy-kelas.mjs` → tidak membuat akun; `--hapus` juga menghapus rapot/nilai siswa dummy.
8. Semua `/api/admin/*` lama → cek peran sesuai tabel bagian 3 (sekarang semua hanya cek "admin login").

---

## 10. Skenario uji (bahan Bab V)

- Akun: aktivasi membuat akun dengan username nama anak + tanggal lahir; dua anak bernama sama dan tanggal sama → username berbeda; kakak-adik nomor WA sama → dua akun; username tidak peka huruf besar/kecil; wajib ganti sandi; reset menggugurkan sesi lama; 11× salah sandi diblokir; akun nonaktif ditolak.
- Akses: guru membuka API konten → 403; ortu tanpa login → 401; **ortu A membuka rapot/anak milik ortu B → 404** (IDOR); ortu tidak bisa melihat draf; endpoint ortu tidak mengembalikan catatan admin, alamat, atau data anak lain.
- Rapot: guru tanpa tanda tangan tidak bisa menerbitkan (422); PDF memuat tanda tangan; draf baru membawa Tercapai periode lalu; dua simpan bersamaan → satu 409; terbit membuat snapshot; ubah indikator tidak mengubah rapot terbit; ubah setelah terbit → label Diperbarui + log; tarik → hilang dari ortu; periode tumpang tindih ditolak; periode ditutup menolak guru.
- Siswa: status pendaftar keluar dari Mulai belajar tidak menghapus siswa yang punya rapot; Isi Kelas tidak menghitung lulus/keluar. (Impor dihapus 10 Des.)
- Kelulusan: sertifikat nomor unik dan berurutan; akses alumni berakhir setelah `akses_sampai`; ortu dengan anak aktif lain tetap bisa login.
- PDF/gambar: PDF terbuka di Chrome/Acrobat, teks panjang tidak terpotong; kartu WA tanpa data selain nama depan.
- Konsultasi: ajukan sebelum/di hari ke-8 setelah pembagian → 403, hari ke-7 masih bisa; rapot belum terbit → 403; jam bentrok sesi, akhir pekan, jam lewat → 400; slot terisi atau dua permintaan bersamaan → satu 409; ortu lain dan guru lain → 404; versi lama → 409; data ortu tidak memuat nama anak lain.
- SPP: guru → 403 di semua API SPP; bukti milik anak lain → 404; bukan gambar → 400, lebih dari 2 MB → 413; versi lama atau dua kali terima bersamaan → satu berhasil, satu 409; tagihan tidak dobel saat dibuka bersamaan; anak baru mulai bulan berikutnya; anak nonaktif tidak ditagih; SPP naik tidak mengubah tagihan lama.
- Lint dan build lolos.

---

## 11. Butuh persetujuan user sebelum dikerjakan

- Tidak ada lagi keputusan yang menahan. Email tidak dibuat (keputusan 10 Des).
- Perubahan skema di atas sudah disetujui sebagai rencana (10 Des 2026); tetap jelaskan ringkas sebelum menjalankan `npm run db:setup` ke database produksi dan buat cadangan (export) dulu.
