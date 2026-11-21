@AGENTS.md

# Bimbel Lensa Baca — Capstone Project

Website company profile + pendaftaran online (dengan pre-test) untuk Bimbingan Belajar Lensa Baca
(bimbel calistung milik Miss Rina). Proyek kelompok capstone, dosen Ibu Fara. Pengerjaan kode di folder ini;
laporan dan keputusan ada di Project claude.ai "Capstone Project".

## Sumber kebenaran (baca dulu di awal sesi)
- Keputusan, status, dan pertanyaan terbuka: dokumen `claude/master-tracker.md` di Project "Capstone Project".
- Kebutuhan sistem (FR-xx, NFR-xx): `claude/bab2-analisis-masalah-kebutuhan-draf.md` di Project yang sama.
- Dokumen teknis di folder `docs/`: `PRD.md` (kebutuhan), `SYSTEM_ARCHITECTURE.md` (arsitektur, banyak masih usulan),
  `DEVELOPMENT_PLAN.md` (sprint), `DEVELOPMENT_PROGRESS.md` (status & log, update setiap selesai sesi).
- Kalau ada konflik antara kode dan dokumen, tanyakan dulu ke user. Jangan putuskan sendiri.
- Setelah selesai mengerjakan sesuatu yang penting, catat di `docs/DEVELOPMENT_PROGRESS.md`.

## Ruang lingkup (dari keputusan tim)
- Company profile lembaga (belum punya website; promosi masih lewat brosur).
- Pendaftaran online (saat ini datang langsung + isi formulir). Skala: sekitar 90 siswa, 3 guru.
- Pre-test = fitur pendukung versi minimal (keputusan D9):
  - dua jalur: anak didampingi wali, atau diisi wali berdasarkan pengamatan;
  - output ringkasan capaian per aspek (huruf, suku kata, berhitung), dihitung otomatis, tampil ke wali dan admin;
  - TANPA penetapan level, bukan penentu penerimaan/penempatan.
- Pendaftaran berbasis slot sesi (usulan user, 20 Nov 2026, belum di Bab II): tiap hari ada beberapa sesi, tiap sesi maks. 6 murid (spanduk). Pendaftaran hanya dibuka untuk sesi dengan slot kosong; slot terbuka saat siswa lulus/keluar. Lihat PRD FR-26..29.
- Rencana sprint: (1) company profile + form pendaftaran, (2) dashboard admin, (3) pre-test.
- Data anak adalah data sensitif: perhatikan privasi dan hak akses.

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
- Soal dan kunci pre-test berasal dari lembaga (Q-G). Jangan buat sendiri sebagai data final.
- Perubahan besar (struktur, dependensi baru, skema data): jelaskan dulu, tunggu persetujuan.
