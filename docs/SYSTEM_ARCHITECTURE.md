# System Architecture — Website Bimbel Lensa Baca

> **Status: USULAN.** Yang sudah pasti hanya frontend (Next.js 16, React 19, TypeScript, Tailwind 4).
> Database, autentikasi, dan hosting masih menunggu keputusan tim di Bab III (tracker 3.3).
> Bagian bertanda **[USULAN]** boleh diganti. Setelah diputuskan, ubah tanda jadi **[FINAL]** dan catat di master-tracker.
> Terakhir diperbarui: 20 November 2026.

> **REVISI 21 November 2026 (keputusan user, berdasarkan wawancara lanjutan Miss Rina):** pre-test **dihapus total** dari website
> (semua FR/NFR/KB/sprint/tabel terkait pre-test di dokumen ini tidak berlaku lagi); tidak ada kelas privat; pendaftaran online
> menjadi jalur tambahan (konfirmasi admin lewat WhatsApp, tanpa akun orang tua); papan slot hanya info perkiraan yang diubah admin
> (menggantikan FR-26..29 yang otomatis). Isi dokumen ini belum ditulis ulang; rujuk `DEVELOPMENT_PROGRESS.md` dan spesifikasi revisi.

> **REVISI 10 Desember 2026 (revisi dosen):** judul jadi *Pengembangan Sistem Pendaftaran dan Rapot Digital*. Ada peran guru dan
> orang tua (login username), rapot digital, sertifikat. Stack final: Next.js 16 + PostgreSQL Supabase (driver `postgres`, tanpa ORM)
> + Vercel. Model data, autentikasi, hak akses, dan API terbaru ada di **`RAPOT_SPEC.md`** dan menggantikan bagian yang bertentangan di bawah.

## 1. Gambaran umum

Aplikasi web full-stack tunggal: Next.js menangani tampilan publik, halaman admin, dan logika server
(Server Actions / Route Handlers) sekaligus. Tidak ada backend terpisah supaya sederhana untuk tim 5 orang.

```mermaid
flowchart LR
  OT["Orang tua / wali<br/>(HP, browser)"] -->|HTTPS| APP
  AD["Admin lembaga<br/>(HP / laptop)"] -->|HTTPS + login| APP
  subgraph APP["Next.js App (hosting)"]
    PUB["Halaman publik<br/>company profile, form, pre-test"]
    ADM["Halaman admin<br/>(dilindungi login)"]
    SRV["Server Actions / Route Handlers<br/>validasi, simpan, hitung skor"]
    PUB --> SRV
    ADM --> SRV
  end
  SRV --> DB[("Database PostgreSQL")]
  SRV --> ST[("Penyimpanan file<br/>gambar soal & galeri")]
```

## 2. Tech stack

| Lapisan | Pilihan | Status | Alasan |
|---|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | **[FINAL]** | Sudah di-setup |
| Styling | Tailwind CSS 4 | **[FINAL]** | Sudah di-setup |
| Database | PostgreSQL (mis. Supabase atau Neon, tier gratis) | [USULAN] | Relasional cocok untuk pendaftar–pre-test; ada tier gratis |
| Akses data | ORM (Prisma atau Drizzle) | [USULAN] | Query aman dari SQL injection, skema terdokumentasi |
| Validasi | Zod (dipakai di form dan server) | [USULAN] | Satu skema untuk FR-07 di dua sisi |
| Auth admin | Auth.js, atau Supabase Auth kalau pakai Supabase | [USULAN] | Hash password + session aman (NFR-04) |
| File/gambar | Supabase Storage atau folder `public/` | [USULAN] | Gambar butir pre-test & galeri |
| Hosting | Vercel (tier gratis) | [USULAN] | Integrasi Next.js, HTTPS otomatis (NFR-09). Prototipe statis sudah live di https://bimbel-lensa-baca.vercel.app (deploy manual dengan `vercel deploy --prod`, belum tersambung ke Git) |
| Peta | iframe Google Maps embed (tanpa API key) | **[FINAL untuk prototipe]** | Cukup untuk menampilkan lokasi |
| Repositori | Git + GitHub | [USULAN] | NFR-10, kolaborasi 5 anggota |

> Catatan: Next.js 16 punya perubahan API dari versi lama. Sebelum menulis kode, cek docs di
> `node_modules/next/dist/docs/` (lihat `AGENTS.md`).

## 3. Struktur folder (usulan)

```
src/
  app/
    (publik)/
      page.tsx                  # beranda / company profile (FR-01..04)
      program/page.tsx          # FR-02
      pendaftaran/page.tsx      # info pendaftaran (FR-03)
      daftar/page.tsx           # formulir (FR-06..08)
      daftar/selesai/page.tsx   # konfirmasi + kode (FR-09, FR-10)
      pretest/[kode]/page.tsx   # pre-test (FR-12..16)
      cek-status/page.tsx       # FR-11 (Could)
    admin/
      login/page.tsx            # FR-19
      page.tsx                  # daftar pendaftar (FR-20)
      pendaftar/[id]/page.tsx   # detail + pre-test + ubah status (FR-21, FR-22)
      pretest/page.tsx          # kelola butir (FR-23, Should)
  components/                   # komponen UI bersama
  lib/
    db.ts                       # koneksi database
    validation.ts               # skema Zod
    slot.ts                     # hitung slot kosong, cek kapasitas (fungsi murni + uji)
    scoring.ts                  # logika skor pre-test (fitur inti, wajib ada unit test)
    auth.ts
docs/                           # PRD, arsitektur, rencana, progres
```

## 4. Model data (usulan, final di Bab IV)

```mermaid
erDiagram
  PENDAFTARAN ||--|| ANAK : mendaftarkan
  PENDAFTARAN ||--|| WALI : diisi_oleh
  PENDAFTARAN ||--o{ RIWAYAT_STATUS : punya
  PENDAFTARAN ||--o| PRETEST_SESI : punya
  PENDAFTARAN }o--|| SESI_BELAJAR : memilih
  PRETEST_SESI ||--o{ PRETEST_JAWABAN : berisi
  PRETEST_BUTIR ||--o{ PRETEST_JAWABAN : dijawab
  ADMIN ||--o{ RIWAYAT_STATUS : mengubah

  PENDAFTARAN {
    uuid id
    string kode_pendaftaran
    string status
    boolean persetujuan_data
    datetime dibuat_pada
  }
  ANAK {
    uuid id
    string nama
    date tanggal_lahir
  }
  WALI {
    uuid id
    string nama
    string no_telepon
    string hubungan
  }
  PRETEST_SESI {
    uuid id
    string jalur "didampingi | pengamatan_wali"
    json ringkasan "skor per aspek"
    datetime selesai_pada
  }
  PRETEST_BUTIR {
    uuid id
    string aspek "huruf | suku_kata | berhitung"
    string jalur
    string pertanyaan
    string gambar_url
    json opsi
    string kunci
    boolean aktif
  }
  PRETEST_JAWABAN {
    uuid id
    string jawaban
    boolean benar
  }
  SESI_BELAJAR {
    uuid id
    string hari "senin..sabtu"
    time jam_mulai
    time jam_selesai
    string kelas
    int kapasitas "maks. 6 murid per sesi (spanduk)"
    boolean aktif
  }
  ADMIN {
    uuid id
    string email
    string password_hash
  }
  RIWAYAT_STATUS {
    uuid id
    string status_lama
    string status_baru
    datetime diubah_pada
  }
```

- Kolom ANAK dan WALI menyesuaikan formulir kertas lembaga (W11). Jangan tambah kolom yang tidak dibutuhkan (NFR-05).
- Daftar nilai `status` menunggu W16.

## 5. Logika skor pre-test (FR-15)

- Untuk tiap aspek: `capaian = jumlah benar / jumlah butir aspek itu` (tampil sebagai "x dari y").
- Jawaban kosong dihitung tidak benar, tapi tetap dicatat sebagai kosong.
- **Tidak ada** konversi ke level, label lulus/gagal, atau rekomendasi kelas (D9).
- Jalur "diisi wali berdasarkan pengamatan" memakai butir pernyataan (mis. "Anak sudah mengenal huruf A–Z?"), skornya mengikuti kunci yang disusun bersama lembaga.
- Logika ditaruh di `lib/scoring.ts` sebagai fungsi murni supaya mudah diuji (KB-03, NFR-08).

## 5a. Logika slot sesi (usulan, FR-26 s.d. FR-28)

- `terisi` = jumlah pendaftaran pada sesi itu yang statusnya aktif (diterima, belum lulus/keluar). `kosong = kapasitas − terisi`.
- Status `lulus` dan `keluar` melepas slot. Admin yang mengubah status (FR-28), jadi slot terbuka lewat satu aksi.
- Pendaftaran ke sesi penuh **ditolak di server**. Cek kapasitas dan simpan pendaftaran dalam satu transaksi (kunci baris sesi, mis. `SELECT ... FOR UPDATE`) supaya dua pendaftar serentak tidak sama-sama mengambil slot terakhir (NFR-11).
- Tampilan publik hanya menampilkan angka kapasitas, terisi, kosong. Tidak ada data anak.
- Prototipe: data slot masih dummy di `src/content/lembaga.ts` (`jadwal`, `ringkasSlot`), tampilan di `src/components/SlotBoard.tsx`. Saat database ada, ganti sumber data itu tanpa mengubah tampilan.

## 6. Keamanan & privasi

| Aspek | Penerapan |
|---|---|
| Akses admin | Semua route `/admin/*` dicek session di server, bukan hanya di tampilan |
| Password | Hash (bcrypt/argon2), tidak pernah disimpan polos |
| Transport | HTTPS (otomatis dari hosting) |
| Input | Validasi Zod di server; ORM untuk query; output React ter-escape (XSS) |
| CSRF | Server Actions Next.js + cookie session `SameSite` |
| Persetujuan | FR-08 dicek di server: data tidak disimpan tanpa persetujuan |
| Kode pendaftaran | Acak dan tidak berurutan supaya tidak bisa ditebak (penting kalau FR-11 dipakai) |
| Data publik | Halaman pre-test dan cek status hanya menampilkan data minimal, tanpa data pribadi lengkap |
| Rahasia | Kredensial di environment variable, `.env*` tidak di-commit |

## 7. Lingkungan

| Lingkungan | Fungsi |
|---|---|
| Lokal | `npm run dev`, database dev |
| Preview | Deploy otomatis per branch/PR (kalau pakai Vercel) |
| Produksi | URL publik untuk UAT dan demo |

## 8. Keputusan yang dibutuhkan

1. Database + penyedia (Supabase / Neon / lainnya).
2. ORM (Prisma / Drizzle).
3. Metode auth admin.
4. Hosting produksi (prototipe sudah di Vercel, lihat tabel tech stack).
5. Aturan slot: satu anak boleh di lebih dari satu sesi? ada daftar tunggu? (lihat PRD T4, T5).
6. Siapa admin dan perangkat yang dipakai (W24), memengaruhi desain dashboard.
