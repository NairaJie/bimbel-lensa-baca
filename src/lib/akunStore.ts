import {
  buatHash,
  cekHash,
  buatSandiSementara,
  POLA_USERNAME,
  normalisasiUsername,
  periksaSandiBaru,
  type Peran,
  type SesiStaf,
} from "@/lib/auth";
import { kodeGalatUnik, sql } from "@/lib/db";
import { catatLog } from "@/lib/logStore";

// Akun admin, guru, dan orang tua (RAPOT_SPEC bagian 2–3, UC-A01..A06). Kata sandi sementara hanya dikembalikan
// sekali ke pemanggil dan tidak pernah disimpan dalam bentuk asli.

export class AkunError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.name = "AkunError";
    this.status = status;
  }
}

export type Akun = {
  id: string;
  peran: Peran;
  nama: string;
  username: string;
  siswaId: string | null;
  namaAnak: string | null;
  namaOrtu: string | null;
  noHp: string | null;
  statusSiswa: string | null;
  aktif: boolean;
  wajibGantiSandi: boolean;
  pengajarId: string | null;
  namaPengajar: string | null;
  punyaTandaTangan: boolean;
  loginTerakhir: string | null;
  dibuatPada: string;
};

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Baris = {
  id: string;
  peran: Peran;
  nama: string;
  username: string;
  siswa_id: string | null;
  nama_anak: string | null;
  nama_ortu: string | null;
  no_hp: string | null;
  status_siswa: string | null;
  aktif: boolean;
  wajib_ganti_sandi: boolean;
  pengajar_id: string | null;
  nama_pengajar: string | null;
  punya_ttd: boolean;
  login_terakhir: Date | null;
  dibuat_pada: Date;
};

const PILIH = `select a.id, a.peran, a.nama, a.username, a.siswa_id, s.nama_anak, s.nama_ortu, s.no_hp, s.status as status_siswa, a.aktif,
  a.wajib_ganti_sandi, a.pengajar_id, p.nama as nama_pengajar, a.tanda_tangan is not null as punya_ttd, a.login_terakhir,
  a.dibuat_pada
  from akun a left join siswa s on s.id = a.siswa_id left join pengajar p on p.id = a.pengajar_id`;

function dariBaris(r: Baris): Akun {
  return {
    id: r.id,
    peran: r.peran,
    nama: r.nama,
    username: r.username,
    siswaId: r.siswa_id,
    namaAnak: r.nama_anak,
    namaOrtu: r.nama_ortu,
    noHp: r.no_hp,
    statusSiswa: r.status_siswa,
    aktif: r.aktif,
    wajibGantiSandi: r.wajib_ganti_sandi,
    pengajarId: r.pengajar_id,
    namaPengajar: r.nama_pengajar,
    punyaTandaTangan: r.punya_ttd,
    loginTerakhir: r.login_terakhir ? new Date(r.login_terakhir).toISOString() : null,
    dibuatPada: new Date(r.dibuat_pada).toISOString(),
  };
}

export async function listAkun(peran?: Peran): Promise<Akun[]> {
  const rows = peran
    ? await sql().unsafe<Baris[]>(`${PILIH} where a.peran = $1 order by lower(a.nama)`, [peran])
    : await sql().unsafe<Baris[]>(
        `${PILIH} order by case a.peran when 'admin' then 0 when 'guru' then 1 else 2 end, lower(a.nama)`,
      );
  return rows.map(dariBaris);
}

export async function getAkun(id: string): Promise<Akun | null> {
  if (!POLA_UUID.test(id)) return null;
  const [r] = await sql().unsafe<Baris[]>(`${PILIH} where a.id = $1`, [id]);
  return r ? dariBaris(r) : null;
}

// ---------------------------------------------------------------------------------------------------------------
// Username orang tua: nama depan anak + 2 angka tanggal lahir (UC-A01)
// ---------------------------------------------------------------------------------------------------------------

export function dasarUsername(namaAnak: string): string {
  const kata = namaAnak.trim().split(/\s+/)[0] ?? "";
  const bersih = kata
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .slice(0, 20);
  return bersih.length >= 2 ? bersih : `anak${bersih}`;
}

async function usernameTerpakai(tx: Tx, u: string): Promise<boolean> {
  const [r] = await tx<{ n: number }[]>`select count(*)::int as n from akun where username = ${u}`;
  return r.n > 0;
}

// Raka lahir 7 Maret: raka07 → bentrok: raka0703 → masih bentrok: raka0703-2, raka0703-3, ...
// Tanpa tanggal lahir: 2 angka acak dan ditandai supaya admin mengecek.
export async function buatUsername(
  tx: Tx,
  namaAnak: string,
  tanggalLahir: string | null,
): Promise<{ username: string; perluCekUsername: boolean }> {
  const dasar = dasarUsername(namaAnak);
  if (tanggalLahir && /^\d{4}-\d{2}-\d{2}$/.test(tanggalLahir)) {
    const [, bulan, hari] = tanggalLahir.split("-");
    const calon = [`${dasar}${hari}`, `${dasar}${hari}${bulan}`];
    for (const c of calon) if (!(await usernameTerpakai(tx, c))) return { username: c, perluCekUsername: false };
    for (let i = 2; i < 1000; i++) {
      const c = `${dasar}${hari}${bulan}-${i}`;
      if (!(await usernameTerpakai(tx, c))) return { username: c, perluCekUsername: false };
    }
  }
  for (let i = 0; i < 200; i++) {
    const angka = String(Math.floor(Math.random() * 100)).padStart(2, "0");
    const c = i < 100 ? `${dasar}${angka}` : `${dasar}${angka}${String(Math.floor(Math.random() * 100)).padStart(2, "0")}`;
    if (!(await usernameTerpakai(tx, c))) return { username: c, perluCekUsername: true };
  }
  throw new AkunError("Tidak bisa membuat username unik. Coba lagi.", 500);
}

// ---------------------------------------------------------------------------------------------------------------
// Akun orang tua per anak
// ---------------------------------------------------------------------------------------------------------------

export type HasilAkunOrtu =
  | { status: "dibuat"; akunId: string; username: string; sandiSementara: string; perluCekUsername: boolean }
  | { status: "diaktifkan" | "sudah_ada"; akunId: string; username: string };

// Dipanggil saat anak mulai belajar (UC-A01) atau dari tombol "Buat akun orang tua" (siswa lama).
// Siswa sudah punya akun → aktifkan lagi bila nonaktif; belum → buat akun baru dengan sandi sementara.
export async function siapkanAkunOrtu(siswaId: string, olehAkunId: string | null): Promise<HasilAkunOrtu> {
  if (!POLA_UUID.test(siswaId)) throw new AkunError("Data anak tidak ditemukan.", 404);
  return sql().begin(async (tx) => {
    // Satu antrean untuk pembuatan username supaya dua aktivasi bersamaan tidak memilih username yang sama.
    await tx`select pg_advisory_xact_lock(hashtext('akun:username'))`;
    const [s] = await tx<{ nama_anak: string; tanggal_lahir: string | null; status: string }[]>`
      select nama_anak, tanggal_lahir::text as tanggal_lahir, status from siswa where id = ${siswaId}`;
    if (!s) throw new AkunError("Data anak tidak ditemukan.", 404);
    const [ada] = await tx<{ id: string; username: string; aktif: boolean }[]>`
      select id, username, aktif from akun where siswa_id = ${siswaId}`;
    if (ada) {
      if (ada.aktif) return { status: "sudah_ada", akunId: ada.id, username: ada.username };
      await tx`update akun set aktif = true, diubah_pada = now() where id = ${ada.id}`;
      await catatLog(olehAkunId, "akun.aktifkan", { objek: "akun", objekId: ada.id, detail: { username: ada.username } }, tx);
      return { status: "diaktifkan", akunId: ada.id, username: ada.username };
    }
    const { username, perluCekUsername } = await buatUsername(tx, s.nama_anak, s.tanggal_lahir);
    const sandiSementara = buatSandiSementara();
    const nama = `Orang tua ${s.nama_anak}`.slice(0, 100);
    const [baru] = await tx<{ id: string }[]>`
      insert into akun (peran, nama, username, siswa_id, password_hash, wajib_ganti_sandi)
      values ('ortu', ${nama}, ${username}, ${siswaId}, ${buatHash(sandiSementara)}, true)
      returning id`;
    await catatLog(olehAkunId, "akun.buat", { objek: "akun", objekId: baru.id, detail: { peran: "ortu", username } }, tx);
    return { status: "dibuat", akunId: baru.id, username, sandiSementara, perluCekUsername };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Akun guru (admin saja, UC-A05)
// ---------------------------------------------------------------------------------------------------------------

function periksaUsername(mentah: unknown): string {
  const u = typeof mentah === "string" ? normalisasiUsername(mentah) : "";
  if (!POLA_USERNAME.test(u)) throw new AkunError("Username 4–30 karakter: huruf kecil, angka, titik, garis bawah, atau tanda minus.");
  return u;
}

function periksaNama(mentah: unknown): string {
  const n = typeof mentah === "string" ? mentah.replace(/\s+/g, " ").trim() : "";
  if (n.length < 2 || n.length > 100) throw new AkunError("Nama 2–100 karakter.");
  return n;
}

// API tetap menerima nama pengajar (dipilih dari daftar di jadwal); yang disimpan id-nya (akun.pengajar_id, T12).
async function cariPengajarId(mentah: unknown): Promise<string | null> {
  if (mentah === null || mentah === undefined || mentah === "") return null;
  if (typeof mentah !== "string" || mentah.trim().length > 100) throw new AkunError("Nama pengajar tidak valid.");
  const [r] = await sql()<{ id: string }[]>`select id from pengajar where lower(nama) = lower(${mentah.trim()})`;
  if (!r) throw new AkunError("Pengajar tidak ada di jadwal. Tambahkan dulu di Pengaturan › Pengajar & Jadwal.");
  return r.id;
}

function galatUnik(e: unknown): never {
  if ((e as { code?: string }).code === kodeGalatUnik) {
    if ((e as { constraint_name?: string }).constraint_name === "akun_pengajar_idx") {
      throw new AkunError("Pengajar ini sudah ditautkan ke akun lain.", 409);
    }
    throw new AkunError("Username sudah dipakai. Pilih yang lain.", 409);
  }
  throw e;
}

export async function buatAkunStaf(
  input: { nama: unknown; username: unknown; peran?: unknown; namaPengajar?: unknown },
  oleh: SesiStaf,
): Promise<{ akun: Akun; sandiSementara: string }> {
  const nama = periksaNama(input.nama);
  const username = periksaUsername(input.username);
  const peran = input.peran === "admin" ? "admin" : "guru";
  const pengajarId = await cariPengajarId(input.namaPengajar);
  const sandiSementara = buatSandiSementara();
  try {
    const [r] = await sql()<{ id: string }[]>`
      insert into akun (peran, nama, username, password_hash, wajib_ganti_sandi, pengajar_id)
      values (${peran}, ${nama}, ${username}, ${buatHash(sandiSementara)}, true, ${pengajarId})
      returning id`;
    await catatLog(oleh.akunId, "akun.buat", { objek: "akun", objekId: r.id, detail: { peran, username } });
    return { akun: (await getAkun(r.id))!, sandiSementara };
  } catch (e) {
    return galatUnik(e);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Reset sandi (UC-A04): admin untuk semua akun, guru hanya untuk akun orang tua.
// ---------------------------------------------------------------------------------------------------------------

export async function resetSandi(id: string, oleh: SesiStaf): Promise<{ akun: Akun; sandiSementara: string }> {
  const akun = await getAkun(id);
  if (!akun) throw new AkunError("Akun tidak ditemukan.", 404);
  if (oleh.peran === "guru" && akun.peran !== "ortu") throw new AkunError("Guru hanya bisa mereset akun orang tua.", 403);
  if (akun.id === oleh.akunId) throw new AkunError("Untuk akun sendiri, pakai Ganti kata sandi di Profil Saya.", 400);
  const sandiSementara = buatSandiSementara();
  await sql()`
    update akun set password_hash = ${buatHash(sandiSementara)}, wajib_ganti_sandi = true, versi_sandi = versi_sandi + 1,
      diubah_pada = now()
    where id = ${id}`;
  await catatLog(oleh.akunId, "akun.reset", { objek: "akun", objekId: id, detail: { username: akun.username } });
  return { akun: (await getAkun(id))!, sandiSementara };
}

// Atur sandi (Master/admin saja): admin menentukan sendiri kata sandi akun lain, misalnya saat menyerahkan akun guru
// langsung. Bisa dipaksa ganti saat masuk pertama. Sesi lama akun itu gugur (versi_sandi naik).
export async function aturSandi(
  id: string,
  input: { sandi?: unknown; wajibGanti?: unknown },
  oleh: SesiStaf,
): Promise<Akun> {
  if (oleh.peran !== "admin") throw new AkunError("Hanya Master yang bisa mengatur kata sandi akun lain.", 403);
  const akun = await getAkun(id);
  if (!akun) throw new AkunError("Akun tidak ditemukan.", 404);
  if (akun.id === oleh.akunId) throw new AkunError("Untuk akun sendiri, pakai Ganti kata sandi di Profil Saya.", 400);
  const sandi = typeof input.sandi === "string" ? input.sandi : "";
  const salah = periksaSandiBaru(sandi);
  if (salah) throw new AkunError(salah.replace("Kata sandi baru", "Kata sandi"));
  const wajibGanti = input.wajibGanti === true;
  await sql()`
    update akun set password_hash = ${buatHash(sandi)}, wajib_ganti_sandi = ${wajibGanti}, versi_sandi = versi_sandi + 1,
      diubah_pada = now()
    where id = ${id}`;
  await catatLog(oleh.akunId, "akun.atur_sandi", { objek: "akun", objekId: id, detail: { username: akun.username, wajibGanti } });
  return (await getAkun(id))!;
}

// ---------------------------------------------------------------------------------------------------------------
// Ubah akun (admin): nama, username, aktif, nama pengajar.
// Admin tidak bisa menonaktifkan diri sendiri dan harus selalu ada minimal 1 admin aktif.
// ---------------------------------------------------------------------------------------------------------------

export async function ubahAkun(
  id: string,
  input: { nama?: unknown; username?: unknown; aktif?: unknown; namaPengajar?: unknown },
  oleh: SesiStaf,
): Promise<Akun> {
  const akun = await getAkun(id);
  if (!akun) throw new AkunError("Akun tidak ditemukan.", 404);
  const nama = input.nama !== undefined ? periksaNama(input.nama) : akun.nama;
  const username = input.username !== undefined ? periksaUsername(input.username) : akun.username;
  const aktif = typeof input.aktif === "boolean" ? input.aktif : akun.aktif;
  const pengajarId =
    input.namaPengajar !== undefined && akun.peran !== "ortu" ? await cariPengajarId(input.namaPengajar) : akun.pengajarId;
  if (!aktif && akun.id === oleh.akunId) throw new AkunError("Tidak bisa menonaktifkan akun sendiri.");
  try {
    await sql().begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtext('akun:admin'))`;
      await tx`
        update akun set nama = ${nama}, username = ${username}, aktif = ${aktif}, pengajar_id = ${pengajarId},
          diubah_pada = now()
        where id = ${id}`;
      const [n] = await tx<{ n: number }[]>`select count(*)::int as n from akun where peran = 'admin' and aktif`;
      if (n.n < 1) throw new AkunError("Harus ada minimal satu admin aktif.");
      const detail: Record<string, unknown> = {};
      if (nama !== akun.nama) detail.nama = [akun.nama, nama];
      if (username !== akun.username) detail.username = [akun.username, username];
      if (aktif !== akun.aktif) detail.aktif = [akun.aktif, aktif];
      if (pengajarId !== akun.pengajarId) {
        const [p] = pengajarId ? await tx<{ nama: string }[]>`select nama from pengajar where id = ${pengajarId}` : [];
        detail.namaPengajar = [akun.namaPengajar, p?.nama ?? null];
      }
      if (Object.keys(detail).length > 0) await catatLog(oleh.akunId, "akun.ubah", { objek: "akun", objekId: id, detail }, tx);
    });
  } catch (e) {
    return galatUnik(e);
  }
  return (await getAkun(id))!;
}

// ---------------------------------------------------------------------------------------------------------------
// Tanda tangan digital (PNG, maks. 300 KB)
// ---------------------------------------------------------------------------------------------------------------

export const MAKS_TTD = 300 * 1024;
const SIG_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Memeriksa isi file benar-benar PNG (bukan hanya ekstensi) dan ukurannya masuk akal.
export function periksaPng(buf: Buffer): string | null {
  if (buf.length === 0) return "File tanda tangan kosong.";
  if (buf.length > MAKS_TTD) return "Ukuran tanda tangan maksimal 300 KB.";
  if (buf.length < 33 || !buf.subarray(0, 8).equals(SIG_PNG) || buf.subarray(12, 16).toString("ascii") !== "IHDR") {
    return "File tanda tangan harus berupa gambar PNG.";
  }
  const lebar = buf.readUInt32BE(16);
  const tinggi = buf.readUInt32BE(20);
  if (lebar < 50 || tinggi < 20 || lebar > 2000 || tinggi > 1000) return "Ukuran gambar tanda tangan tidak wajar.";
  return null;
}

export async function ambilTandaTangan(akunId: string): Promise<Buffer | null> {
  if (!POLA_UUID.test(akunId)) return null;
  const [r] = await sql()<{ tanda_tangan: Buffer | null }[]>`select tanda_tangan from akun where id = ${akunId} and peran <> 'ortu'`;
  return r?.tanda_tangan ?? null;
}

export async function simpanTandaTangan(akunId: string, png: Buffer | null, oleh: SesiStaf): Promise<void> {
  if (png) {
    const masalah = periksaPng(png);
    if (masalah) throw new AkunError(masalah);
  }
  const rows = await sql()`
    update akun set tanda_tangan = ${png}, tanda_tangan_tipe = ${png ? "image/png" : null}, diubah_pada = now()
    where id = ${akunId} and peran <> 'ortu' returning id`;
  if (rows.length === 0) throw new AkunError("Akun tidak ditemukan.", 404);
  await catatLog(oleh.akunId, png ? "ttd.ubah" : "ttd.hapus", {
    objek: "akun",
    objekId: akunId,
    detail: akunId === oleh.akunId ? { sendiri: true } : { olehAdmin: true },
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Profil Saya: ubah nama tampilan (tercetak di rapot/sertifikat yang diterbitkan setelahnya) dan username sendiri.
// Ganti username wajib memasukkan kata sandi saat ini.
// ---------------------------------------------------------------------------------------------------------------

export async function ubahProfilSendiri(
  akunId: string,
  input: { nama?: unknown; username?: unknown; sandi?: unknown },
): Promise<Akun> {
  const akun = await getAkun(akunId);
  if (!akun || akun.peran === "ortu") throw new AkunError("Akun tidak ditemukan.", 404);
  const nama = input.nama !== undefined ? periksaNama(input.nama) : akun.nama;
  const username = input.username !== undefined ? periksaUsername(input.username) : akun.username;
  if (username !== akun.username) {
    const sandi = typeof input.sandi === "string" ? input.sandi : "";
    const [r] = await sql()<{ password_hash: string }[]>`select password_hash from akun where id = ${akunId}`;
    if (!sandi || !r || !cekHash(sandi, r.password_hash)) throw new AkunError("Kata sandi saat ini salah.", 400);
  }
  if (nama === akun.nama && username === akun.username) return akun;
  try {
    await sql()`update akun set nama = ${nama}, username = ${username}, diubah_pada = now() where id = ${akunId}`;
  } catch (e) {
    return galatUnik(e);
  }
  const detail: Record<string, unknown> = {};
  if (nama !== akun.nama) detail.nama = [akun.nama, nama];
  if (username !== akun.username) detail.username = [akun.username, username];
  await catatLog(akunId, "akun.profil", { objek: "akun", objekId: akunId, detail });
  return (await getAkun(akunId))!;
}

// ---------------------------------------------------------------------------------------------------------------
// Buat akun orang tua sekaligus untuk anak aktif/nonaktif yang belum punya akun (data lama, hasil impor, tambah manual).
// Kata sandi sementara hanya dikembalikan sekali di sini.
// ---------------------------------------------------------------------------------------------------------------

export type HasilMassalOrtu = {
  siswaId: string;
  namaAnak: string;
  namaOrtu: string;
  noHp: string;
  username: string;
  sandiSementara: string;
  perluCekUsername: boolean;
};

export async function buatAkunOrtuMassal(oleh: SesiStaf, siswaIds?: string[]): Promise<HasilMassalOrtu[]> {
  const rows = await sql()<{ id: string; nama_anak: string; nama_ortu: string | null; no_hp: string | null }[]>`
    select s.id, s.nama_anak, s.nama_ortu, s.no_hp from siswa s
    where s.status in ('aktif', 'nonaktif') and not exists (select 1 from akun a where a.siswa_id = s.id)
    order by lower(s.nama_anak) limit 300`;
  const pilih = siswaIds ? rows.filter((r) => siswaIds.includes(r.id)) : rows;
  const hasil: HasilMassalOrtu[] = [];
  for (const r of pilih) {
    const h = await siapkanAkunOrtu(r.id, oleh.akunId);
    if (h.status !== "dibuat") continue;
    hasil.push({
      siswaId: r.id,
      namaAnak: r.nama_anak,
      namaOrtu: r.nama_ortu ?? "",
      noHp: r.no_hp ?? "",
      username: h.username,
      sandiSementara: h.sandiSementara,
      perluCekUsername: h.perluCekUsername,
    });
  }
  return hasil;
}
