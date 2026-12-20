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

-- =====================================================================================================================
-- Sprint R1 (10 Des 2026): akun dan peran, log aktivitas, perluasan data siswa. Lihat docs/RAPOT_SPEC.md bagian 2.
-- =====================================================================================================================

-- Perluasan siswa: status (aktif/lulus/keluar), tanggal, dan batas akses orang tua alumni.
alter table siswa add column if not exists tanggal_lahir date;
alter table siswa add column if not exists tanggal_masuk date not null default current_date;
alter table siswa add column if not exists status text not null default 'aktif';
alter table siswa add column if not exists tanggal_selesai date;
alter table siswa add column if not exists alasan_keluar text;
alter table siswa add column if not exists akses_sampai date;
do $$
begin
  -- Status 'nonaktif' (11 Des): berhenti sementara/cuti, akun orang tua tetap aktif, kursi terbuka. Ganti constraint lama.
  if exists (select 1 from pg_constraint where conname = 'siswa_status_check'
             and pg_get_constraintdef(oid) not like '%nonaktif%') then
    alter table siswa drop constraint siswa_status_check;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'siswa_status_check') then
    alter table siswa add constraint siswa_status_check check (status in ('aktif', 'nonaktif', 'lulus', 'keluar'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'siswa_alasan_keluar_check') then
    alter table siswa add constraint siswa_alasan_keluar_check check (char_length(alasan_keluar) <= 200);
  end if;
end $$;
-- Isi data lama: tanggal lahir dari pendaftaran, tanggal masuk dari waktu baris dibuat (hanya baris yang belum diisi).
update siswa s set tanggal_lahir = p.tanggal_lahir
  from pendaftar p where s.pendaftar_id = p.id and s.tanggal_lahir is null;
update siswa set tanggal_masuk = (dibuat_pada at time zone 'Asia/Jakarta')::date
  where tanggal_masuk = current_date and dibuat_pada < current_date;
create index if not exists siswa_status_idx on siswa (status);
-- Anak yang pernah lulus/keluar boleh terdaftar lagi: unik hanya di antara siswa aktif.
drop index if exists siswa_unik_idx;
create unique index if not exists siswa_unik_aktif_idx on siswa (lower(nama_anak), no_hp_norm) where status = 'aktif';

-- Satu tabel akun untuk admin, guru, dan orang tua. Orang tua: satu akun per anak (siswa_id).
-- siswa_id tanpa cascade: siswa yang sudah punya akun tidak bisa terhapus tanpa sengaja.
create table if not exists akun (
  id uuid primary key default gen_random_uuid(),
  peran text not null check (peran in ('admin', 'guru', 'ortu')),
  nama text not null check (char_length(nama) between 2 and 100),
  username text not null unique check (username ~ '^[a-z0-9._-]{4,30}$'),
  siswa_id uuid unique references siswa(id),
  password_hash text not null,
  wajib_ganti_sandi boolean not null default true,
  versi_sandi int not null default 1,
  aktif boolean not null default true,
  nama_pengajar text check (char_length(nama_pengajar) <= 100),
  tanda_tangan bytea,
  tanda_tangan_tipe text,
  login_terakhir timestamptz,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz,
  check ((peran = 'ortu') = (siswa_id is not null))
);
create index if not exists akun_peran_idx on akun (peran);

-- Migrasi admin_users -> akun (sekali, aman diulang). admin_users dibiarkan, tidak dipakai kode lagi.
do $$
declare
  r record;
begin
  for r in select username, password_hash from admin_users loop
    if lower(r.username) !~ '^[a-z0-9._-]{4,30}$' then
      raise notice 'Admin "%" tidak dipindah: username harus 4-30 karakter a-z 0-9 . _ -. Buat ulang dengan npm run admin:set.', r.username;
    else
      insert into akun (peran, nama, username, password_hash, wajib_ganti_sandi)
      values ('admin', lower(r.username), lower(r.username), r.password_hash, false)
      on conflict (username) do nothing;
    end if;
  end loop;
end $$;

-- Log aktivitas staf (UC-A08).
create table if not exists log_aktivitas (
  id bigserial primary key,
  akun_id uuid references akun(id),
  aksi text not null,
  objek text,
  objek_id text,
  detail jsonb,
  dibuat_pada timestamptz not null default now()
);
create index if not exists log_aktivitas_dibuat_idx on log_aktivitas (dibuat_pada desc);

alter table akun enable row level security;
alter table log_aktivitas enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on akun, log_aktivitas from anon;
    revoke all on sequence log_aktivitas_id_seq from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on akun, log_aktivitas from authenticated;
    revoke all on sequence log_aktivitas_id_seq from authenticated;
  end if;
end $$;

-- ============================================================================================================
-- Sprint R2: indikator, periode, rapot, nilai (RAPOT_SPEC bagian 2 dan 5)
-- ============================================================================================================

create table if not exists indikator (
  id uuid primary key default gen_random_uuid(),
  urutan int not null,
  judul text not null check (char_length(judul) between 3 and 200),
  rincian text check (char_length(rincian) <= 500),
  kelompok text check (char_length(kelompok) <= 40),
  aktif boolean not null default true,
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz
);
create index if not exists indikator_urutan_idx on indikator (urutan);

-- Larangan tumpang tindih periode dicek aplikasi di dalam transaksi (advisory lock).
create table if not exists periode (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 3 and 60),
  mulai date not null,
  selesai date not null,
  ditutup boolean not null default false,
  dibuat_pada timestamptz not null default now(),
  check (selesai > mulai)
);
create index if not exists periode_mulai_idx on periode (mulai);

-- Satu rapot per siswa per periode. Orang tua hanya membaca snapshot rapot berstatus terbit.
-- ttd_terbit: salinan tanda tangan guru penerbit saat terbit, supaya mengganti tanda tangan tidak mengubah rapot lama.
create table if not exists rapot (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null references siswa(id),
  periode_id uuid not null references periode(id),
  status text not null default 'draf' check (status in ('draf', 'terbit', 'dilewati')),
  catatan_guru text check (char_length(catatan_guru) <= 1000),
  versi int not null default 1,
  snapshot jsonb,
  ttd_terbit bytea,
  diterbitkan_pada timestamptz,
  diterbitkan_oleh uuid references akun(id),
  diperbarui_setelah_terbit timestamptz,
  wa_dikirim_pada timestamptz,
  dilihat_ortu_pada timestamptz,
  diubah_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz,
  unique (siswa_id, periode_id)
);
create index if not exists rapot_periode_status_idx on rapot (periode_id, status);

create table if not exists nilai (
  rapot_id uuid not null references rapot(id) on delete cascade,
  indikator_id uuid not null references indikator(id),
  status text not null default 'belum_dinilai' check (status in ('tercapai', 'belum_tercapai', 'belum_dinilai')),
  diubah_oleh uuid references akun(id),
  diubah_pada timestamptz not null default now(),
  primary key (rapot_id, indikator_id)
);
create index if not exists nilai_indikator_idx on nilai (indikator_id);

alter table indikator enable row level security;
alter table periode enable row level security;
alter table rapot enable row level security;
alter table nilai enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on indikator, periode, rapot, nilai from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on indikator, periode, rapot, nilai from authenticated;
  end if;
end $$;

-- =====================================================================================================================
-- Sprint R3: sertifikat kelulusan (UC-L02, L03). Satu sertifikat per siswa. Nomor LB/<tahun lulus>/<urut 3 digit>.
-- ringkasan: ringkasan belajar yang dihitung saat lulus (tidak berubah walau rapot dikoreksi kemudian).
-- ttd_terbit: salinan tanda tangan guru penerbit (sama seperti rapot.ttd_terbit).
-- Teks kelulusan disimpan di app_settings key 'sertifikat'.
-- =====================================================================================================================
create table if not exists sertifikat (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null unique references siswa(id),
  nomor text not null unique,
  tanggal_lulus date not null,
  ringkasan jsonb not null,
  teks_kelulusan text not null check (char_length(teks_kelulusan) between 10 and 300),
  catatan_penutup text check (char_length(catatan_penutup) <= 1000),
  kode_verifikasi text not null unique,
  ttd_terbit bytea not null,
  diterbitkan_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now()
);

alter table sertifikat enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on sertifikat from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on sertifikat from authenticated;
  end if;
end $$;

-- =====================================================================================================================
-- Konsultasi orang tua dan guru (UC-K, 15 Des 2026). Tindak lanjut rapot: orang tua mengajukan dalam 1 minggu setelah
-- tanggal pembagian rapot, guru boleh mengundang kapan saja.
-- =====================================================================================================================
alter table periode add column if not exists tanggal_pembagian date;

-- pengajar: nama pengajar (sesuai jadwal) saat konsultasi dibuat; menentukan guru yang berwenang dan slot yang terkunci.
-- versi: naik tiap perubahan, supaya dua orang yang menjawab bersamaan tidak saling menimpa.
create table if not exists konsultasi (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null references siswa(id),
  pengajar text not null check (char_length(pengajar) between 1 and 100),
  periode_id uuid references periode(id) on delete set null,
  pengaju text not null check (pengaju in ('ortu', 'guru')),
  topik text not null check (char_length(topik) between 5 and 300),
  tanggal date not null,
  jam text not null check (jam ~ '^[0-2][0-9][.][0-5][0-9]$'),
  status text not null check (status in ('menunggu_guru', 'menunggu_ortu', 'disetujui', 'ditolak', 'dibatalkan', 'selesai')),
  alasan text check (char_length(alasan) <= 300),
  dibatalkan_oleh text check (dibatalkan_oleh in ('ortu', 'guru')),
  catatan_hasil text check (char_length(catatan_hasil) <= 1000),
  versi int not null default 1,
  dibuat_oleh uuid references akun(id),
  diubah_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now()
);
create index if not exists konsultasi_siswa_idx on konsultasi (siswa_id, dibuat_pada desc);
create index if not exists konsultasi_pengajar_idx on konsultasi (pengajar, tanggal);
-- Satu jam hanya untuk satu anak: terkunci sejak guru mengusulkan jam atau menyetujui pengajuan.
create unique index if not exists konsultasi_slot_idx on konsultasi (pengajar, tanggal, jam)
  where status in ('menunggu_ortu', 'disetujui');
-- Satu konsultasi yang masih berjalan per anak.
create unique index if not exists konsultasi_berjalan_idx on konsultasi (siswa_id)
  where status in ('menunggu_guru', 'menunggu_ortu', 'disetujui');

alter table konsultasi enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on konsultasi from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on konsultasi from authenticated;
  end if;
end $$;

-- =====================================================================================================================
-- Pembayaran SPP (UC-B, 15 Des 2026). Hanya pencatatan status, tanpa payment gateway. Pengaturan (tanggal jatuh tempo, bulan
-- mulai, rekening) ada di app_settings key 'spp', gambar QRIS di key 'spp_qris'.
-- =====================================================================================================================
-- SPP khusus per anak; null = ikut nominal di Konten Website, 0 = bebas SPP.
alter table siswa add column if not exists spp_khusus int check (spp_khusus between 0 and 10000000);

-- bulan: tanggal 1 bulan yang ditagih. nominal dan jatuh_tempo disalin saat tagihan dibuat, jadi tidak ikut berubah.
-- Status telat tidak disimpan: status 'belum' dan jatuh_tempo sudah lewat. versi: mencegah dua perubahan saling menimpa.
create table if not exists tagihan_spp (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null references siswa(id) on delete cascade, -- anak dengan riwayat pembayaran tidak bisa dihapus (siswaStore)
  bulan date not null check (extract(day from bulan) = 1),
  nominal int not null check (nominal between 0 and 10000000),
  jatuh_tempo date not null,
  status text not null default 'belum' check (status in ('belum', 'menunggu', 'lunas', 'bebas')),
  metode text check (metode in ('cash', 'qris', 'transfer')),
  dibayar_pada date,
  bukti bytea,
  bukti_tipe text check (bukti_tipe in ('jpg', 'png', 'webp')),
  alasan text check (char_length(alasan) <= 200), -- alasan ditolak, dibebaskan, atau pelunasan dibatalkan; terlihat orang tua
  diingatkan_pada timestamptz,
  versi int not null default 1,
  diubah_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz not null default now(),
  unique (siswa_id, bulan),
  check (status not in ('menunggu', 'lunas') or (metode is not null and dibayar_pada is not null))
);
-- kelompok: beberapa bulan yang dibayar sekaligus dengan satu pembayaran (UC-B08). null = dibayar sendiri.
alter table tagihan_spp add column if not exists kelompok uuid;
create index if not exists tagihan_spp_bulan_idx on tagihan_spp (bulan, status);

alter table tagihan_spp enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on tagihan_spp from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on tagihan_spp from authenticated;
  end if;
end $$;

-- =====================================================================================================================
-- Absensi harian siswa per sesi (oleh guru pengajar / admin).
-- Status: 'hadir', 'tidak_hadir', 'izin'. Satu catatan absensi per siswa per tanggal.
-- =====================================================================================================================
create table if not exists absensi (
  id uuid primary key default gen_random_uuid(),
  siswa_id uuid not null references siswa(id) on delete cascade,
  sesi_id text not null,
  tanggal date not null,
  status text not null check (status in ('hadir', 'tidak_hadir', 'izin')),
  catatan text check (char_length(catatan) <= 200),
  dicatat_oleh uuid references akun(id),
  dibuat_pada timestamptz not null default now(),
  diubah_pada timestamptz,
  unique (siswa_id, tanggal)
);
create index if not exists absensi_tanggal_idx on absensi (tanggal, sesi_id);

alter table absensi enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on absensi from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on absensi from authenticated;
  end if;
end $$;

-- =====================================================================================================================
-- Pengajar sebagai data sendiri (UC-U03, RAPOT_SPEC T12, 20 Des 2026).
-- Dulu pengajar hanya teks nama di dokumen jadwal, dan akun guru/konsultasi dicocokkan lewat nama. Sekarang:
-- - tabel pengajar (nama unik tanpa membedakan huruf besar-kecil, urutan tampil);
-- - sesi di dokumen jadwal menyimpan pengajarId (nama di sesi tetap ditulis selama masa peralihan);
-- - akun.pengajar_id menggantikan akun.nama_pengajar (kolom lama dibiarkan, tidak dipakai kode lagi);
-- - konsultasi.pengajar_id menentukan guru yang berwenang dan jam yang terkunci; konsultasi.pengajar tetap sebagai catatan nama.
-- Pengajar boleh tanpa akun. Profil guru di website tetap terpisah.
-- =====================================================================================================================
create table if not exists pengajar (
  id uuid primary key default gen_random_uuid(),
  nama text not null check (char_length(nama) between 2 and 50),
  urutan int not null default 0,
  dibuat_pada timestamptz not null default now()
);
create unique index if not exists pengajar_nama_idx on pengajar (lower(nama));

alter table pengajar enable row level security;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on pengajar from anon;
  end if;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    revoke all on pengajar from authenticated;
  end if;
end $$;

alter table akun add column if not exists pengajar_id uuid references pengajar(id) on delete set null;
create unique index if not exists akun_pengajar_idx on akun (pengajar_id) where pengajar_id is not null;

alter table konsultasi add column if not exists pengajar_id uuid references pengajar(id) on delete set null;
create index if not exists konsultasi_pengajar_id_idx on konsultasi (pengajar_id, tanggal);
create unique index if not exists konsultasi_slot_pengajar_idx on konsultasi (pengajar_id, tanggal, jam)
  where status in ('menunggu_ortu', 'disetujui') and pengajar_id is not null;

-- Isi data dari jadwal lama (aman diulang: hanya mengisi yang masih kosong).
do $$
declare
  doc jsonb;
begin
  select value into doc from app_settings where key = 'jadwal';
  if doc is not null and jsonb_typeof(doc->'pengajar') = 'array' then
    insert into pengajar (nama, urutan)
    select trim(e.nama), e.ord::int
    from jsonb_array_elements_text(doc->'pengajar') with ordinality as e(nama, ord)
    where char_length(trim(e.nama)) between 2 and 50
    on conflict ((lower(nama))) do nothing;
  end if;

  if doc is not null and jsonb_typeof(doc->'sesi') = 'array' then
    update app_settings set value = jsonb_set(
      value, '{sesi}',
      (select coalesce(jsonb_agg(
          case when p.id is null or e.s ? 'pengajarId' then e.s else e.s || jsonb_build_object('pengajarId', p.id::text) end
          order by e.ord), '[]'::jsonb)
       from jsonb_array_elements(value->'sesi') with ordinality as e(s, ord)
       left join pengajar p on lower(p.nama) = lower(trim(e.s->>'pengajar'))))
    where key = 'jadwal';
  end if;

  update akun a set pengajar_id = p.id
  from pengajar p
  where a.pengajar_id is null and a.nama_pengajar is not null and lower(trim(a.nama_pengajar)) = lower(p.nama)
    and not exists (select 1 from akun b where b.pengajar_id = p.id);

  update konsultasi k set pengajar_id = p.id
  from pengajar p
  where k.pengajar_id is null and lower(trim(k.pengajar)) = lower(p.nama);
end $$;
