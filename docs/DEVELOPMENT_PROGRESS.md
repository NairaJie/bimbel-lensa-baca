# Development Progress — Website Bimbel Lensa Baca

> Log kemajuan pengerjaan kode. Isi setiap selesai sesi kerja (paling baru di atas).
> Status fitur: ⬜ belum · 🟨 dikerjakan · ✅ selesai · ⏸️ tertahan (menunggu data/keputusan)
> Terakhir diperbarui: 19 November 2026.

## Ringkasan status

| Sprint | Status | Catatan |
|---|---|---|
| Sprint 0 — Fondasi | 🟨 | Next.js sudah di-setup; database, auth, hosting belum diputuskan |
| Sprint 1 — Company profile + form | 🟨 | Landing page satu halaman jadi (konten masih placeholder); form belum |
| Sprint 2 — Admin | ⬜ | |
| Sprint 3 — Pre-test | ⏸️ | Menunggu soal & kunci dari lembaga (Q-G) |
| Sprint 4 — Uji & UAT | ⬜ | |

## Status per kebutuhan

| ID | Fitur | Status |
|---|---|---|
| FR-01 | Profil lembaga | 🟨 struktur jadi; sejarah & visi-misi menunggu W1, W2 |
| FR-02 | Program | 🟨 struktur jadi; isi menunggu W3, W4, W8 |
| FR-03 | Info pendaftaran | 🟨 alur 4 langkah (TO-BE); langkah 4 menunggu W27 |
| FR-04 | Kontak | 🟨 struktur jadi; alamat/jam/telepon menunggu W7 |
| FR-05 | Galeri | ⬜ |
| FR-06–10 | Formulir & konfirmasi | ⬜ |
| FR-11 | Cek status | ⬜ (keputusan tim) |
| FR-12–18 | Pre-test | ⏸️ |
| FR-19–22 | Admin inti | ⬜ |
| FR-23–25 | Admin tambahan | ⬜ |

## Hal yang perlu dibereskan

- [x] Program karangan ("Literasi SD", "Persiapan SMP") sudah diganti placeholder `[ISI-W3]`.
- [x] `lang="id"` di `layout.tsx`.
- [ ] Isi placeholder `[ISI-Wn]` di `src/content/lembaga.ts` dari hasil wawancara 10 Nov.
- [ ] Isi `kontak.whatsapp` (format 62xxx) dan `kontak.mapsUrl` supaya tombol WhatsApp & Maps muncul.
- [ ] Perubahan belum di-commit.
- [ ] Putuskan tech stack (lihat `SYSTEM_ARCHITECTURE.md` bagian 8).

## Keputusan baru: pendaftaran berbasis slot sesi (permintaan user, 20 November 2026)

- Tiap hari ada beberapa sesi (contoh: 5 sesi mulai pukul 10.00 sampai sore). Tiap sesi punya kapasitas tetap.
- Pendaftaran hanya dibuka untuk sesi yang masih punya slot kosong. Slot kosong baru muncul saat siswa lulus atau keluar.
- Landing page sekarang menampilkan papan slot per hari (`src/components/SlotBoard.tsx`). Datanya DUMMY di `src/content/lembaga.ts`.
- **Belum masuk PRD dan Bab II.** Perlu keputusan tim: tambah FR baru (ketersediaan slot, aturan pendaftaran per sesi),
  tabel database sesi/kapasitas/siswa-aktif, dan siapa yang menandai siswa lulus/keluar (admin).
- Perlu dikonfirmasi ke lembaga: jam sesi, kapasitas tiap sesi, kelas per sesi, apakah satu anak mengambil lebih dari satu sesi per minggu.

## Log sesi

### 20 November 2026 (data dari foto spanduk lembaga)
- Data asli dari spanduk masuk ke `src/content/lembaga.ts` (bertanda `SPANDUK`): alamat Ruko Tiban Global Blok E No. 5 (Sekupang, Batam),
  dua kontak WhatsApp (Rina, Nini), maks. 6 murid per sesi, 5 fasilitas, 4 bonus gratis (biaya pendaftaran, test class, buku belajar, perlengkapan tulis), kelas pra sekolah.
- Kapasitas semua sesi jadi 6 (sebelumnya Lanjutan 8, itu dummy). Bagian baru "Fasilitas dan bonus", dua tombol WhatsApp, tombol Google Maps dari alamat.
- Perlu dicek ke lembaga: apa itu "test class" dan apa bedanya dengan tes langsung; nama dan usia kelas selain pra sekolah; jam buka; foto spanduk dipakai untuk publik atau tidak.
- Landing page: ditambah bagian "Slot kosong per sesi" (tab hari, kotak kursi terisi/kosong, tombol daftar per sesi, sesi penuh ditutup).
- Hero diperkaya (ilustrasi balok huruf + kartu slot kosong terdekat), footer dibuat 4 kolom seimbang, bagian kontak diberi peta ilustrasi contoh.
- Gaya visual tetap ungu/pastel (Baloo 2 + DM Sans) sesuai pilihan user. Sempat dicoba gaya lain, dibatalkan.
- Data dummy kelas diubah: jadwal tidak lagi per hari, tapi per sesi (lihat `jadwal` di `lembaga.ts`).

### 20 November 2026 (hero dibersihkan, halaman dipanjangkan)
- Bubble dekoratif di hero dihapus (permintaan user).
- Tiga bagian baru di `page.tsx`: "Begini anak belajar di sini" (`alurBelajar`), "Pre-test singkat" (`preTest`, label "Segera hadir", sesuai D9: dua jalur, ringkasan per aspek, bukan penentu), "Suasana belajar" (`galeri`, tile placeholder `[ISI-FOTO]`), plus ajakan penutup sebelum Kontak. Data baru ada di `src/content/lembaga.ts`.
- `alurBelajar` masih DUMMY (cocokkan dengan cara mengajar Miss Rina); soal pre-test tetap menunggu lembaga (Q-G); foto galeri menunggu dokumentasi lembaga.

### 20 November 2026 (revisi palet dan font)
- **Palet dan font diganti ke arah "Permen"** (dipilih user): violet `#6a4be0`, pink `#ffd1e3`, mint `#cdf3e5`, lemon `#ffe66d`, latar `#fbf8ff`/`#ece6fd`, teks `#2b2350`; font Baloo 2 (judul) + DM Sans (isi). Menggantikan palet hijau/oranye dan Fraunces/Plus Jakarta Sans.
- **Semua border dan garis dihapus** (permintaan user): kartu, header, FAQ, tombol dipisahkan oleh warna isi dan bayangan lembut (`shadow-card`, `shadow-pop`). Garis buku di kartu kemampuan juga dihapus.
- File berubah: `globals.css`, `layout.tsx`, `page.tsx`. Isi dan data lembaga tidak diubah. Lint dan build lolos.
- Catatan kontras: teks di panel violet memakai putih penuh (bukan transparan); `violet` di atas `pink`/`lilac` hanya untuk teks besar atau tebal.

### 20 November 2026 (versi awal playful, sudah digantikan)
- **Gaya visual landing page dibuat lebih playful** (mengikuti design system "Design System Lensa Baca" di claude.ai): tombol, navigasi, stiker dan harga berbentuk pil; kartu bersudut besar dengan border 2px dan bayangan tebal; tint pastel baru `blush`, `mint`, `butter` (Membaca, Menulis, Berhitung); judul Fraunces dengan sumbu SOFT/WONK dan kata kunci bergaris gelombang; header pil melayang; gerak pegas pada tombol dan kartu (mati bila reduced-motion).
- File berubah: `globals.css`, `layout.tsx` (axes font), `page.tsx`. Isi dan data lembaga tidak diubah. Usia kelas dipindah dari daftar detail ke stiker di atas nama kelas.
- Lint dan `npm run build` lolos.

### 19 November 2026
- **Landing page satu halaman** (`src/app/page.tsx`): header + navigasi, hero, Tentang, Program, Cara Mendaftar, Kontak, footer. Responsif, warna amber.
- Semua data lembaga dipindah ke `src/content/lembaga.ts`. Data yang belum ada ditampilkan sebagai kotak merah `[ISI-Wn]`.
- Mode gelap otomatis dihapus supaya tampilan konsisten; font memakai Geist.
- Lint dan TypeScript lolos. `npm run build` belum dicek di Mac.
- Database & hosting ditunda (keputusan user).
- Proyek Next.js 16 + React 19 + TypeScript + Tailwind 4 sudah dibuat (`create-next-app`, 1 commit awal).
- Draf landing page awal di `page.tsx` (hero, 3 kartu program, bagian pendaftaran) dan judul/deskripsi di `layout.tsx`.
- Dibuat `CLAUDE.md` (konteks untuk Claude Code) dan dokumen di `docs/`: PRD, SYSTEM_ARCHITECTURE, DEVELOPMENT_PLAN, DEVELOPMENT_PROGRESS.
- **Berikutnya:** isi data lembaga dari wawancara, cek tampilan di HP, lalu formulir pendaftaran (UI dulu, simpan data setelah database dipilih).
