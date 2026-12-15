@AGENTS.md

# Bimbel Lensa Baca — Capstone Project

**Pengembangan Sistem Pendaftaran dan Rapot Digital** untuk Bimbingan Belajar Lensa Baca (bimbel calistung milik Miss Rina).
Proyek kelompok capstone (6 orang), dosen Ibu Fara. Judul dan scope direvisi dosen 10 Desember 2026.
Pengerjaan kode di folder ini; laporan dan keputusan ada di Project claude.ai "Capstone Project".

## Sumber kebenaran (baca dulu di awal sesi)
- `docs/USE_CASES.md`: semua use case (UC-xx), keputusan [KEPUTUSAN], default [DEFAULT], pertanyaan [TANYA].
- `docs/RAPOT_SPEC.md`: skema, hak akses, API, logika rapot, perilaku lama yang wajib diubah, skenario uji. **Panduan eksekusi utama.**
- `docs/DEVELOPMENT_PLAN.md`: sprint R1–R4 (tenggat sekitar 24 Des 2026). `docs/PRD.md`: kebutuhan (CP, PD, AK, DS, RP, MN, KL).
- `docs/DEVELOPMENT_PROGRESS.md`: status dan log, update setiap selesai sesi.
- Di Project claude.ai: `claude/requirement-rapot-digital-draf-v1.md` (draf awal; jawaban Q-R1..R7 dan detail terbaru ada di `docs/USE_CASES.md`) dan `claude/master-tracker.md`.
- Kalau ada konflik antara kode dan dokumen, tanyakan dulu ke user. Jangan putuskan sendiri.

## Ruang lingkup
- Company profile (konten diedit admin), pendaftaran online tanpa akun (jalur tambahan), slot sesi, daftar tunggu: **sudah ada**.
- Peran: pengunjung, **orang tua** (login username yang dibuat sistem, satu akun per anak, username = nama anak + 2 angka tanggal lahir), **guru** (pendaftaran,
  siswa, penilaian, rapot, kelulusan; tidak bisa konten/akun/indikator/periode), **admin** (Miss Rina, semua akses).
- Akun orang tua dibuat otomatis per anak saat status pendaftar Mulai belajar (kakak-adik akun terpisah). Notifikasi cukup WA (tanpa email).
- Rapot dan sertifikat wajib memakai tanda tangan digital guru penerbit.
- Rapot per periode 3 bulan (tanggal diatur admin), indikator bisa diedit admin, status Tercapai / Belum Tercapai / – (belum dinilai),
  catatan guru, terbit dulu baru terlihat orang tua, unduh PDF, kirim kartu rapot via WhatsApp, grafik perkembangan.
- Konsultasi (UC-K): orang tua mengajukan maks. 7 hari setelah tanggal pembagian rapot dengan persetujuan guru; guru boleh mengundang kapan saja.
  Pengajuan online, pertemuan di bimbel.
- Pembayaran SPP (UC-B): status saja, tanpa payment gateway. Cash, QRIS, atau transfer; satu tanggal jatuh tempo; orang tua mengirim bukti, hanya admin
  yang mengonfirmasi. Penagihan berjalan setelah admin menyimpan Pengaturan SPP.
- Kelulusan: sertifikat digital (tanda tangan digital guru) + ringkasan belajar; akses orang tua alumni 2 tahun.
- **Pre-test online sudah dihapus** (tidak dikerjakan lagi).
- Absensi (UC-H): guru mencatat hadir, tidak hadir, atau izin untuk kelasnya sendiri, Master untuk semua kelas; orang tua melihat milik anaknya.
- Data anak adalah data sensitif: cek hak akses dan kepemilikan data di server, uji IDOR.

## Teknis
- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4. Sumber kode di `src/app/`.
- Next.js versi ini punya perubahan besar dari yang umum dikenal. Ikuti `AGENTS.md`: baca docs di `node_modules/next/dist/docs/` sebelum menulis kode.
- Perintah: `npm run dev`, `npm run build`, `npm run lint`.
- Database: Supabase (PostgreSQL), diakses dari server lewat `DATABASE_URL` (driver `postgres`). Skema di `supabase/schema.sql`, panduan di `docs/SUPABASE_SETUP.md`. Hosting produksi dan layanan lain (Turnstile, Upstash) belum final; tanyakan sebelum memilih.
- Prototipe statis sudah live di Vercel: https://bimbel-lensa-baca.vercel.app (deploy manual `npx vercel deploy --prod`, akun nairajie, belum tersambung Git). Perubahan yang mau terlihat orang lain harus di-deploy ulang.
- Data lembaga ada di `src/content/lembaga.ts`. Penanda: `SPANDUK` = terkonfirmasi dari foto spanduk, `DUMMY` = contoh untuk prototipe (wajib diganti), `[ISI-Wn]` = menunggu wawancara.

## Aturan kerja
- Komunikasi dengan user pakai bahasa Indonesia santai. Teks di UI pakai bahasa Indonesia yang ramah untuk orang tua.
- Jangan mengarang data lembaga (jam, harga, program, soal pre-test). Pakai placeholder yang jelas dan catat sebagai pertanyaan terbuka. Pengecualian prototipe: data contoh boleh dipakai bila diberi tanda `DUMMY` di `lembaga.ts` dan footer website menyebut "Prototipe".
- Indikator rapot, teks sertifikat, dan kalender periode berasal dari lembaga. Jangan mengarang; pakai yang ada di RAPOT_SPEC bagian 4 atau tanya user.
- Perubahan besar (struktur, dependensi baru, skema data): jelaskan dulu, tunggu persetujuan.
