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

## Log sesi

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
