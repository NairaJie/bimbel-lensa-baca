import { randomBytes } from "node:crypto";
import { type SesiStaf } from "@/lib/auth";
import { bacaDokumen, sql, ubahDokumen } from "@/lib/db";
import { catatLog } from "@/lib/logStore";
import { linimasa, type ItemLinimasa } from "@/lib/perkembangan";
import type { Snapshot } from "@/lib/rapotStore";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { bacaJadwalConfig } from "@/lib/slotStore";

// Kelulusan dan sertifikat digital (UC-L01..L04).
// - Luluskan = keputusan manual guru/Master; anak keluar dari Isi Kelas, akses orang tua 2 tahun dari tanggal lulus.
// - Sertifikat: nomor LB/<tahun lulus>/<urut 3 digit>, salinan tanda tangan penerbit, ringkasan belajar dibekukan saat terbit.

export class KelulusanError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

type Sql = ReturnType<typeof sql>;
type Tx = Parameters<Parameters<Sql["begin"]>[1]>[0];

export const TEKS_KELULUSAN_BAWAAN = "telah menyelesaikan program Calistung di Bimbingan Belajar Lensa Baca";
type PengaturanSertifikat = { teks: string };

export async function teksKelulusan(): Promise<string> {
  const d = await bacaDokumen<PengaturanSertifikat>("sertifikat");
  return d?.teks?.trim() || TEKS_KELULUSAN_BAWAAN;
}

export async function ubahTeksKelulusan(teks: unknown, oleh: SesiStaf): Promise<string> {
  const bersih = typeof teks === "string" ? teks.replace(/\s+/g, " ").trim() : "";
  if (bersih.length < 10 || bersih.length > 300) throw new KelulusanError("Teks kelulusan 10–300 karakter.");
  await ubahDokumen<PengaturanSertifikat>("sertifikat", () => ({ teks: TEKS_KELULUSAN_BAWAAN }), () => ({ teks: bersih }));
  await catatLog(oleh.akunId, "pengaturan.sertifikat", { detail: { teks: bersih } });
  return bersih;
}

export type RingkasanBelajar = {
  sesi: string;
  tanggalMasuk: string;
  tanggalLulus: string;
  lamaBulan: number;
  jumlahPeriode: number;
  tercapai: number;
  total: number;
  linimasa: ItemLinimasa[];
};

export type RingkasSertifikat = { nomor: string; tanggalLulus: string };

export type DataSertifikat = {
  nama: string;
  nomor: string;
  tanggalLulus: string;
  teks: string;
  guru: string;
  catatanPenutup: string;
  ringkasan: RingkasanBelajar;
  kodeVerifikasi: string;
};

// Daftar untuk menu Kelulusan: anak aktif (calon lulus) dan alumni (lulus/keluar).
export type BarisKelulusan = {
  siswaId: string;
  namaAnak: string;
  namaOrtu: string;
  noHp: string;
  sesiId: string;
  status: "aktif" | "lulus" | "keluar";
  tanggalMasuk: string;
  tanggalSelesai: string | null;
  aksesSampai: string | null;
  sisaHariAkses: number | null;
  punyaAkun: boolean;
  rapotTerakhir: { periode: string; tercapai: number; belumTercapai: number; total: number } | null;
  sertifikat: { nomor: string; diterbitkanOleh: string | null } | null;
};

export async function daftarKelulusan(): Promise<BarisKelulusan[]> {
  const rows = await sql()<
    {
      id: string;
      nama_anak: string;
      nama_ortu: string | null;
      no_hp: string | null;
      sesi_id: string;
      status: BarisKelulusan["status"];
      tanggal_masuk: string;
      tanggal_selesai: string | null;
      akses_sampai: string | null;
      sisa: number | null;
      punya_akun: boolean;
      snap: Snapshot | null;
      nomor: string | null;
      penerbit: string | null;
    }[]
  >`
    select s.id, s.nama_anak, s.nama_ortu, s.no_hp, s.sesi_id, s.status, s.tanggal_masuk::text as tanggal_masuk,
      s.tanggal_selesai::text as tanggal_selesai, s.akses_sampai::text as akses_sampai,
      case when s.akses_sampai is null then null else (s.akses_sampai - (now() at time zone 'Asia/Jakarta')::date) end as sisa,
      exists (select 1 from akun a where a.siswa_id = s.id) as punya_akun,
      (select r.snapshot from rapot r join periode p on p.id = r.periode_id
        where r.siswa_id = s.id and r.status = 'terbit' and r.snapshot is not null order by p.mulai desc limit 1) as snap,
      c.nomor, au.nama as penerbit
    from siswa s
    left join sertifikat c on c.siswa_id = s.id
    left join akun au on au.id = c.diterbitkan_oleh
    where s.status <> 'nonaktif'
    order by s.status = 'aktif' desc, s.tanggal_selesai desc nulls last, lower(s.nama_anak)`;
  return rows.map((r) => ({
    siswaId: r.id,
    namaAnak: r.nama_anak,
    namaOrtu: r.nama_ortu ?? "",
    noHp: r.no_hp ?? "",
    sesiId: r.sesi_id,
    status: r.status,
    tanggalMasuk: r.tanggal_masuk,
    tanggalSelesai: r.tanggal_selesai,
    aksesSampai: r.akses_sampai,
    sisaHariAkses: r.sisa,
    punyaAkun: r.punya_akun,
    rapotTerakhir: r.snap
      ? {
          periode: r.snap.periode.nama,
          tercapai: r.snap.ringkas.tercapai,
          belumTercapai: r.snap.ringkas.belum_tercapai,
          total: r.snap.ringkas.total,
        }
      : null,
    sertifikat: r.nomor ? { nomor: r.nomor, diterbitkanOleh: r.penerbit } : null,
  }));
}

function cekTanggal(t: unknown): string {
  if (typeof t !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(t) || Number.isNaN(Date.parse(`${t}T00:00:00Z`))) {
    throw new KelulusanError("Tanggal lulus tidak valid.");
  }
  return t;
}

function cekCatatan(c: unknown): string {
  const bersih = typeof c === "string" ? c.trim() : "";
  if (bersih.length > 1000) throw new KelulusanError("Catatan penutup paling banyak 1000 karakter.");
  return bersih;
}

async function ttdPenerbit(tx: Tx, akunId: string): Promise<Buffer> {
  const [a] = await tx<{ tanda_tangan: Buffer | null }[]>`select tanda_tangan from akun where id = ${akunId}`;
  if (!a?.tanda_tangan) {
    throw new KelulusanError("Anda belum punya tanda tangan digital. Simpan dulu di menu Profil Saya, lalu terbitkan sertifikat.", 422);
  }
  return a.tanda_tangan;
}

function selisihBulan(dari: string, sampai: string): number {
  const a = new Date(`${dari}T00:00:00Z`);
  const b = new Date(`${sampai}T00:00:00Z`);
  let bulan = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) bulan -= 1;
  return Math.max(0, bulan);
}

async function terbitkanDalam(tx: Tx, siswaId: string, catatanPenutup: string, oleh: SesiStaf, teks: string): Promise<string> {
  const [s] = await tx<{ nama_anak: string; sesi_id: string; status: string; tanggal_masuk: string; tanggal_selesai: string | null }[]>`
    select nama_anak, sesi_id, status, tanggal_masuk::text as tanggal_masuk, tanggal_selesai::text as tanggal_selesai
    from siswa where id = ${siswaId} for update`;
  if (!s) throw new KelulusanError("Data anak tidak ditemukan.", 404);
  if (s.status !== "lulus" || !s.tanggal_selesai) throw new KelulusanError("Sertifikat hanya untuk anak yang sudah lulus.", 409);
  const [ada] = await tx`select 1 from sertifikat where siswa_id = ${siswaId}`;
  if (ada) throw new KelulusanError("Sertifikat anak ini sudah terbit.", 409);
  const ttd = await ttdPenerbit(tx, oleh.akunId);

  const snaps = (
    await tx<{ snapshot: Snapshot }[]>`
      select r.snapshot from rapot r join periode p on p.id = r.periode_id
      where r.siswa_id = ${siswaId} and r.status = 'terbit' and r.snapshot is not null order by p.mulai`
  ).map((r) => r.snapshot);
  const terakhir = snaps[snaps.length - 1];
  const sesi = cariSesiDiJadwal(bangunJadwal(await bacaJadwalConfig(tx)).jadwal, s.sesi_id);
  const ringkasan: RingkasanBelajar = {
    sesi: sesi ? formatLabelSesi(sesi) : "",
    tanggalMasuk: s.tanggal_masuk,
    tanggalLulus: s.tanggal_selesai,
    lamaBulan: selisihBulan(s.tanggal_masuk, s.tanggal_selesai),
    jumlahPeriode: snaps.length,
    tercapai: terakhir?.ringkas.tercapai ?? 0,
    total: terakhir?.ringkas.total ?? 0,
    linimasa: linimasa(snaps),
  };

  // Nomor urut per tahun lulus, dijaga kunci supaya dua penerbitan bersamaan tidak mendapat nomor sama.
  const tahun = s.tanggal_selesai.slice(0, 4);
  await tx`select pg_advisory_xact_lock(hashtext(${`sertifikat:${tahun}`}))`;
  const [u] = await tx<{ urut: number }[]>`
    select coalesce(max(split_part(nomor, '/', 3)::int), 0) + 1 as urut from sertifikat where nomor like ${`LB/${tahun}/%`}`;
  const nomor = `LB/${tahun}/${String(u.urut).padStart(3, "0")}`;
  await tx`
    insert into sertifikat (siswa_id, nomor, tanggal_lulus, ringkasan, teks_kelulusan, catatan_penutup, kode_verifikasi, ttd_terbit, diterbitkan_oleh)
    values (${siswaId}, ${nomor}, ${s.tanggal_selesai}, ${tx.json(ringkasan as never)}, ${teks}, ${catatanPenutup || null},
      ${randomBytes(8).toString("base64url").slice(0, 10)}, ${ttd}, ${oleh.akunId})`;
  await catatLog(oleh.akunId, "sertifikat.terbit", { objek: "siswa", objekId: siswaId, detail: { nomor } }, tx);
  return nomor;
}

// Luluskan (UC-L01) dan, bila diminta, langsung terbitkan sertifikat (UC-L02). Satu transaksi: bila sertifikat gagal
// (mis. belum punya tanda tangan), status lulus juga dibatalkan supaya guru bisa mengulang dengan rapi.
export async function luluskan(
  siswaId: string,
  input: { tanggalLulus: unknown; catatanPenutup: unknown; terbitkan: boolean },
  oleh: SesiStaf,
): Promise<{ nomor: string | null }> {
  const tanggal = cekTanggal(input.tanggalLulus);
  const catatan = cekCatatan(input.catatanPenutup);
  const teks = input.terbitkan ? await teksKelulusan() : "";
  return sql().begin(async (tx) => {
    const [s] = await tx<{ status: string; tanggal_masuk: string }[]>`
      select status, tanggal_masuk::text as tanggal_masuk from siswa where id = ${siswaId} for update`;
    if (!s) throw new KelulusanError("Data anak tidak ditemukan.", 404);
    if (s.status !== "aktif") throw new KelulusanError("Anak ini tidak sedang aktif.", 409);
    if (tanggal < s.tanggal_masuk) throw new KelulusanError("Tanggal lulus tidak boleh sebelum tanggal masuk.");
    await tx`
      update siswa set status = 'lulus', tanggal_selesai = ${tanggal},
        akses_sampai = (${tanggal}::date + interval '2 years')::date, alasan_keluar = null, diubah_pada = now()
      where id = ${siswaId}`;
    await catatLog(oleh.akunId, "siswa.lulus", { objek: "siswa", objekId: siswaId, detail: { tanggal } }, tx);
    const nomor = input.terbitkan ? await terbitkanDalam(tx, siswaId, catatan, oleh, teks) : null;
    return { nomor };
  });
}

export async function terbitkanSertifikat(siswaId: string, catatanPenutup: unknown, oleh: SesiStaf): Promise<string> {
  const catatan = cekCatatan(catatanPenutup);
  const teks = await teksKelulusan();
  return sql().begin((tx) => terbitkanDalam(tx, siswaId, catatan, oleh, teks));
}

type BarisSertifikat = {
  nama_anak: string;
  nomor: string;
  tanggal_lulus: string;
  teks_kelulusan: string;
  catatan_penutup: string | null;
  ringkasan: RingkasanBelajar;
  guru: string | null;
  kode_verifikasi: string;
};

function keData(r: BarisSertifikat): DataSertifikat {
  return {
    nama: r.nama_anak,
    nomor: r.nomor,
    tanggalLulus: r.tanggal_lulus,
    teks: r.teks_kelulusan,
    guru: r.guru ?? "",
    catatanPenutup: r.catatan_penutup ?? "",
    ringkasan: r.ringkasan,
    kodeVerifikasi: r.kode_verifikasi,
  };
}

// Staf dan orang tua memanggil dengan siswaId; orang tua selalu dari sesi (bukan dari URL), jadi tidak bisa membuka anak lain.
export async function dataSertifikat(siswaId: string): Promise<DataSertifikat | null> {
  const [r] = await sql()<BarisSertifikat[]>`
    select s.nama_anak, c.nomor, c.tanggal_lulus::text as tanggal_lulus, c.teks_kelulusan, c.catatan_penutup, c.ringkasan, a.nama as guru, c.kode_verifikasi
    from sertifikat c join siswa s on s.id = c.siswa_id left join akun a on a.id = c.diterbitkan_oleh
    where c.siswa_id = ${siswaId}`;
  return r ? keData(r) : null;
}

export async function ttdSertifikat(siswaId: string): Promise<Buffer | null> {
  const [r] = await sql()<{ ttd_terbit: Buffer }[]>`select ttd_terbit from sertifikat where siswa_id = ${siswaId}`;
  return r?.ttd_terbit ?? null;
}

export async function sertifikatOrtu(siswaId: string): Promise<RingkasSertifikat | null> {
  const [r] = await sql()<{ nomor: string; tanggal_lulus: string }[]>`
    select nomor, tanggal_lulus::text as tanggal_lulus from sertifikat where siswa_id = ${siswaId}`;
  return r ? { nomor: r.nomor, tanggalLulus: r.tanggal_lulus } : null;
}

// Verifikasi publik lewat kode QR (UC-L02, Could). Hanya data minimal; nama disamarkan ("Raka Adi" → "R*** A***").
export type HasilVerifikasi = { nomor: string; namaSamar: string; tanggalLulus: string };

export function samarkanNama(nama: string): string {
  return nama
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((k) => `${k[0].toUpperCase()}***`)
    .join(" ");
}

export async function verifikasiSertifikat(kode: string): Promise<HasilVerifikasi | null> {
  if (!/^[A-Za-z0-9_-]{10}$/.test(kode)) return null;
  const [r] = await sql()<{ nomor: string; nama_anak: string; tanggal_lulus: string }[]>`
    select c.nomor, s.nama_anak, c.tanggal_lulus::text as tanggal_lulus
    from sertifikat c join siswa s on s.id = c.siswa_id where c.kode_verifikasi = ${kode}`;
  return r ? { nomor: r.nomor, namaSamar: samarkanNama(r.nama_anak), tanggalLulus: r.tanggal_lulus } : null;
}
