-- Skema database Bimbel Lensa Baca (PostgreSQL / Supabase).
-- Aman dijalankan berulang kali. Jalankan lewat `npm run db:setup` atau tempel di Supabase > SQL Editor.
--
-- Keamanan: semua tabel memakai Row Level Security TANPA kebijakan. Artinya kunci publik Supabase (anon) tidak bisa
-- membaca atau menulis apa pun. Data hanya diakses dari server lewat DATABASE_URL.

-- Pengaturan berbentuk dokumen: jadwal sesi, isi website (biaya, fasilitas, bonus, daftar foto), rahasia sesi admin.
create table if not exists app_settings (
  key text primary key,
  value jsonb not null,
  diubah_pada timestamptz not null default now()
);

create table if not exists admin_users (
  username text primary key,
  password_hash text not null,
  dibuat_pada timestamptz not null default now()
);

create table if not exists pendaftar (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique check (kode ~ '^[A-Z0-9]{8}$'),
  nama_anak text not null check (char_length(nama_anak) between 2 and 100),
  tempat_lahir text not null check (char_length(tempat_lahir) between 2 and 60),
  tanggal_lahir date not null,
  nama_ortu text not null check (char_length(nama_ortu) between 2 and 100),
  hubungan text check (hubungan in ('ibu', 'ayah', 'saudara')),
  alamat text not null check (char_length(alamat) between 5 and 300),
  no_hp text not null,
  no_hp_norm text not null, -- hanya digit, awalan 0, untuk deteksi duplikat
  sesi_id text not null,
  sesi_label text not null default '',
  status text not null default 'menunggu'
    check (status in ('menunggu', 'daftar_tunggu', 'diterima', 'mulai_belajar', 'ditolak', 'dibatalkan')),
  sumber text not null default 'form' check (sumber in ('form', 'manual')),
  catatan_admin text, -- internal, hanya untuk admin
  pesan_ortu text, -- terlihat orang tua di halaman cek status
  persetujuan_pada timestamptz not null default now(),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz
);
-- Untuk database yang tabelnya sudah ada sebelum kolom pesan_ortu ditambahkan.
alter table pendaftar add column if not exists pesan_ortu text;
create index if not exists pendaftar_dibuat_idx on pendaftar (dibuat_pada desc);
create index if not exists pendaftar_status_idx on pendaftar (status);
create index if not exists pendaftar_sesi_idx on pendaftar (sesi_id);
create index if not exists pendaftar_duplikat_idx on pendaftar (lower(nama_anak), tanggal_lahir, no_hp_norm);

create table if not exists notifikasi (
  id uuid primary key default gen_random_uuid(),
  jenis text not null,
  judul text not null,
  pesan text not null,
  pendaftar_id uuid,
  dibaca boolean not null default false,
  dibuat_pada timestamptz not null default now()
);
create index if not exists notifikasi_dibuat_idx on notifikasi (dibuat_pada desc);

-- Foto galeri unggahan admin (maks. 8 foto x 4 MB), disajikan lewat /api/galeri/<file>.
create table if not exists galeri_foto (
  file text primary key,
  tipe text not null,
  isi bytea not null,
  dibuat_pada timestamptz not null default now()
);

-- Daftar anak per kelas (pengajar + sesi) untuk membantu admin. Sengaja hanya data minimal: tanpa alamat dan tanggal lahir.
-- sesi_id merujuk ke id sesi di dokumen jadwal (app_settings, key 'jadwal'). Maksimal anak per sesi dijaga oleh aplikasi.
create table if not exists siswa (
  id uuid primary key default gen_random_uuid(),
  nama_anak text not null check (char_length(nama_anak) between 2 and 100),
  nama_ortu text check (char_length(nama_ortu) <= 100),
  no_hp text check (char_length(no_hp) <= 30),
  no_hp_norm text not null default '', -- hanya digit, awalan 0, untuk deteksi duplikat
  sesi_id text not null,
  catatan text check (char_length(catatan) <= 200),
  pendaftar_id uuid, -- terisi bila anak masuk otomatis dari pendaftaran yang berstatus Mulai belajar
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz
);
alter table siswa add column if not exists pendaftar_id uuid;
-- Kapan terakhir kursi ditawarkan ke pendaftar di daftar tunggu (agar admin tahu siapa yang sudah dihubungi).
alter table pendaftar add column if not exists ditawari_pada timestamptz;
create unique index if not exists siswa_pendaftar_idx on siswa (pendaftar_id) where pendaftar_id is not null;
create index if not exists siswa_sesi_idx on siswa (sesi_id);
create unique index if not exists siswa_unik_idx on siswa (lower(nama_anak), no_hp_norm);

alter table app_settings enable row level security;
alter table admin_users enable row level security;
alter table pendaftar enable row level security;
alter table notifikasi enable row level security;
alter table galeri_foto enable row level security;
alter table siswa enable row level security;

-- Di Supabase, cabut juga hak bawaan untuk peran publik (tidak ada di PostgreSQL biasa).
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on app_settings, admin_users, pendaftar, notifikasi, galeri_foto, siswa from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on app_settings, admin_users, pendaftar, notifikasi, galeri_foto, siswa from authenticated;
  end if;
end $$;
