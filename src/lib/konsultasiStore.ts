import { listPeriode } from "@/lib/periodeStore";
import type { SesiStaf } from "@/lib/auth";
import { kodeGalatUnik, sql } from "@/lib/db";
import {
  daftarTanggal,
  HARI_PENGAJUAN,
  HARI_PILIHAN_GURU,
  HARI_PILIHAN_ORTU,
  hariKerja,
  jamPengajar,
  type JendelaPengajuan,
  type Konsultasi,
  type PihakKonsultasi,
  sekarangWib,
  type SlotTerisi,
  type StatusKonsultasi,
  sudahLewat,
  tambahHari,
} from "@/lib/konsultasi";
import { catatLog } from "@/lib/logStore";
import { addNotifikasi } from "@/lib/notifStore";
import type { JadwalConfig } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";

// Konsultasi orang tua dan guru (UC-K).
// - Orang tua mengajukan maks. 7 hari sejak tanggal pembagian rapot, bila rapot anaknya di periode itu sudah terbit.
// - Guru (pengajar sesi anak) atau Master boleh mengundang kapan saja; orang tua mengonfirmasi atau meminta jam lain.
// - siswaId orang tua selalu dari sesi. Guru hanya melihat konsultasi pengajar yang ditautkan ke akunnya (akun.pengajar_id).
// - Nama pengajar konsultasi dibaca lewat konsultasi.pengajar_id → nama terbaru di tabel pengajar (T12), jadi tetap cocok walau
//   pengajar ganti nama. Kolom konsultasi.pengajar hanya catatan nama saat dibuat (dipakai bila pengajarnya sudah dihapus).

export class KonsultasiError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

type Baris = {
  id: string;
  siswa_id: string;
  pengajar: string;
  pengaju: PihakKonsultasi;
  topik: string;
  tanggal: string;
  jam: string;
  status: StatusKonsultasi;
  alasan: string | null;
  dibatalkan_oleh: PihakKonsultasi | null;
  catatan_hasil: string | null;
  versi: number;
};

const NAMA_PENGAJAR = `coalesce((select p.nama from pengajar p where p.id = k.pengajar_id), k.pengajar)`;
const KOLOM = `k.id, k.siswa_id, ${NAMA_PENGAJAR} as pengajar, k.pengaju, k.topik, k.tanggal::text as tanggal, k.jam, k.status, k.alasan,
  k.dibatalkan_oleh, k.catatan_hasil, k.versi`;

function dariBaris(r: Baris): Konsultasi {
  return {
    id: r.id,
    pengajar: r.pengajar,
    pengaju: r.pengaju,
    topik: r.topik,
    tanggal: r.tanggal,
    jam: r.jam,
    status: r.status,
    alasan: r.alasan,
    dibatalkanOleh: r.dibatalkan_oleh,
    catatanHasil: r.catatan_hasil,
    versi: r.versi,
    lewat: sudahLewat(r.tanggal, r.jam),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Pemeriksaan isian
// ---------------------------------------------------------------------------------------------------------------

function teks(nilai: unknown, maks: number, nama: string, min = 0): string {
  const t = typeof nilai === "string" ? nilai.trim() : "";
  if (t.length < min) throw new KonsultasiError(`${nama} minimal ${min} karakter.`);
  if (t.length > maks) throw new KonsultasiError(`${nama} maksimal ${maks} karakter.`);
  return t;
}

function periksaWaktu(
  tanggal: unknown,
  jam: unknown,
  pengajar: string,
  config: JadwalConfig,
  batas: { mulai: string; selesai: string },
): { tanggal: string; jam: string } {
  if (
    typeof tanggal !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) ||
    Number.isNaN(Date.parse(tanggal)) ||
    new Date(tanggal).toISOString().slice(0, 10) !== tanggal
  ) {
    throw new KonsultasiError("Pilih tanggal konsultasi.");
  }
  if (!hariKerja(tanggal)) throw new KonsultasiError("Konsultasi hanya di hari Senin sampai Jumat.");
  if (tanggal < batas.mulai || tanggal > batas.selesai) throw new KonsultasiError("Tanggal itu di luar pilihan yang tersedia.");
  if (typeof jam !== "string" || !jamPengajar(config, pengajar).includes(jam)) {
    throw new KonsultasiError("Pilih jam konsultasi yang tersedia.");
  }
  if (sudahLewat(tanggal, jam)) throw new KonsultasiError("Jam itu sudah lewat. Pilih waktu lain.");
  return { tanggal, jam };
}

function batasGuru() {
  const hari = sekarangWib().tanggal;
  return { mulai: hari, selesai: tambahHari(hari, HARI_PILIHAN_GURU) };
}

// Orang tua memilih mulai besok, supaya guru sempat menjawab.
function batasOrtu() {
  const hari = sekarangWib().tanggal;
  return { mulai: tambahHari(hari, 1), selesai: tambahHari(hari, HARI_PILIHAN_ORTU) };
}

// Dua indeks unik di database menjaga slot dan konsultasi berjalan walaupun dua permintaan datang bersamaan.
function terjemahkanUnik(e: unknown): never {
  const g = e as { code?: string; constraint_name?: string };
  if (g?.code === kodeGalatUnik) {
    if (g.constraint_name === "konsultasi_berjalan_idx") {
      throw new KonsultasiError("Masih ada konsultasi yang berjalan untuk anak ini. Selesaikan atau batalkan dulu.", 409);
    }
    throw new KonsultasiError("Jam itu baru saja terisi. Pilih jam lain.", 409);
  }
  throw e;
}

// ---------------------------------------------------------------------------------------------------------------
// Jendela pengajuan orang tua
// ---------------------------------------------------------------------------------------------------------------

// Jendela yang sedang terbuka, atau yang berikutnya bila tanggalnya sudah diatur.
export async function jendelaPengajuan(): Promise<JendelaPengajuan | null> {
  const hari = sekarangWib().tanggal;
  const daftar = (await listPeriode())
    .filter((p) => p.tanggalPembagian && tambahHari(p.tanggalPembagian, HARI_PENGAJUAN) >= hari)
    .sort((a, b) => a.tanggalPembagian!.localeCompare(b.tanggalPembagian!));
  const p = daftar[0];
  if (!p) return null;
  return {
    periodeId: p.id,
    periode: p.nama,
    mulai: p.tanggalPembagian!,
    selesai: tambahHari(p.tanggalPembagian!, HARI_PENGAJUAN),
    terbuka: p.tanggalPembagian! <= hari,
  };
}

async function slotTerisi(pengajar: string[] | null): Promise<SlotTerisi[]> {
  const rows = await sql()<{ id: string; pengajar: string; tanggal: string; jam: string }[]>`
    select id, pengajar, tanggal, jam from (
      select k.id, coalesce((select p.nama from pengajar p where p.id = k.pengajar_id), k.pengajar) as pengajar, k.tanggal::text as tanggal, k.jam from konsultasi k
      where k.status in ('menunggu_ortu', 'disetujui') and k.tanggal >= ${sekarangWib().tanggal}::date) x
    where ${pengajar === null} or pengajar = any(${pengajar ?? []}::text[])`;
  return rows.map((r) => ({ konsultasiId: r.id, pengajar: r.pengajar, tanggal: r.tanggal, jam: r.jam }));
}

// ---------------------------------------------------------------------------------------------------------------
// Orang tua
// ---------------------------------------------------------------------------------------------------------------

export type DataKonsultasiOrtu = {
  items: Konsultasi[];
  jendela: JendelaPengajuan | null;
  bolehMengajukan: boolean;
  rapotTerbit: boolean; // rapot di periode jendela sudah terbit
  pengajar: string | null;
  tanggal: string[];
  jam: string[];
  terisi: { tanggal: string; jam: string }[]; // tanpa keterangan siapa yang mengisi
};

async function pengajarSiswa(siswaId: string, config: JadwalConfig): Promise<{ status: string; namaAnak: string; pengajar: string | null } | null> {
  const [s] = await sql()<{ status: string; nama_anak: string; sesi_id: string }[]>`select status, nama_anak, sesi_id from siswa where id = ${siswaId}`;
  if (!s) return null;
  return { status: s.status, namaAnak: s.nama_anak, pengajar: config.sesi.find((x) => x.id === s.sesi_id)?.pengajar ?? null };
}

export async function dataKonsultasiOrtu(siswaId: string): Promise<DataKonsultasiOrtu> {
  const config = await getJadwalConfig();
  const s = await pengajarSiswa(siswaId, config);
  const aktif = s?.status === "aktif";
  const rows = await sql().unsafe<Baris[]>(
    `select ${KOLOM} from konsultasi k where k.siswa_id = $1 order by k.dibuat_pada desc limit 20`,
    [siswaId],
  );
  const items = rows.map(dariBaris);
  const berjalan = items.find((k) => k.status === "menunggu_guru" || k.status === "menunggu_ortu" || k.status === "disetujui");
  // Konsultasi yang berjalan tetap dengan pengajar semula walaupun anaknya pindah sesi.
  const pengajar = berjalan?.pengajar ?? s?.pengajar ?? null;
  const jendela = aktif ? await jendelaPengajuan() : null;
  let rapotTerbit = false;
  if (jendela?.terbuka) {
    const [r] = await sql()`select 1 from rapot where siswa_id = ${siswaId} and periode_id = ${jendela.periodeId} and status = 'terbit'`;
    rapotTerbit = Boolean(r);
  }
  const b = batasOrtu();
  return {
    items,
    jendela,
    bolehMengajukan: Boolean(aktif && jendela?.terbuka && rapotTerbit && pengajar && !berjalan),
    rapotTerbit,
    pengajar,
    tanggal: daftarTanggal(b.mulai, b.selesai),
    jam: pengajar ? jamPengajar(config, pengajar) : [],
    terisi: pengajar
      ? (await slotTerisi([pengajar])).filter((t) => t.konsultasiId !== berjalan?.id).map(({ tanggal, jam }) => ({ tanggal, jam }))
      : [],
  };
}

async function pastikanSlotKosong(pengajar: string, tanggal: string, jam: string, kecuali: string | null) {
  const [t] = await sql()`
    select 1 from konsultasi k where coalesce((select p.nama from pengajar p where p.id = k.pengajar_id), k.pengajar) = ${pengajar} and k.tanggal = ${tanggal}::date and k.jam = ${jam}
      and k.status in ('menunggu_ortu', 'disetujui') and (${kecuali}::uuid is null or k.id <> ${kecuali}::uuid)`;
  if (t) throw new KonsultasiError("Jam itu sudah terisi. Pilih jam lain.", 409);
}

export async function ajukanOrtu(sesi: { akunId: string; siswaId: string }, input: Record<string, unknown>): Promise<void> {
  const config = await getJadwalConfig();
  const s = await pengajarSiswa(sesi.siswaId, config);
  if (!s || s.status !== "aktif") throw new KonsultasiError("Pengajuan konsultasi hanya untuk anak yang sedang belajar.", 403);
  if (!s.pengajar) throw new KonsultasiError("Pengajar anak belum diatur. Hubungi admin ya.", 409);
  const jendela = await jendelaPengajuan();
  if (!jendela?.terbuka) throw new KonsultasiError("Pengajuan konsultasi hanya dibuka 1 minggu setelah pembagian rapot.", 403);
  const [rapot] = await sql()`
    select 1 from rapot where siswa_id = ${sesi.siswaId} and periode_id = ${jendela.periodeId} and status = 'terbit'`;
  if (!rapot) throw new KonsultasiError("Rapot periode ini belum terbit, jadi konsultasi belum bisa diajukan.", 403);
  const topik = teks(input.topik, 300, "Hal yang ingin dibahas", 5);
  const w = periksaWaktu(input.tanggal, input.jam, s.pengajar, config, batasOrtu());
  await pastikanSlotKosong(s.pengajar, w.tanggal, w.jam, null);
  try {
    await sql()`
      insert into konsultasi (siswa_id, pengajar, pengajar_id, periode_id, pengaju, topik, tanggal, jam, status, dibuat_oleh, diubah_oleh)
      values (${sesi.siswaId}, ${s.pengajar}, (select id from pengajar where lower(nama) = lower(${s.pengajar})), ${jendela.periodeId}, 'ortu', ${topik}, ${w.tanggal}, ${w.jam}, 'menunggu_guru',
        ${sesi.akunId}, ${sesi.akunId})`;
  } catch (e) {
    terjemahkanUnik(e);
  }
  await addNotifikasi({
    jenis: "konsultasi_baru",
    judul: `Konsultasi baru: ${s.namaAnak}`,
    pesan: `Pengajuan jadwal ${w.tanggal} pukul ${w.jam} bersama ${s.pengajar}. Topik: ${topik}`,
  }).catch(() => undefined);
}

// ---------------------------------------------------------------------------------------------------------------
// Perubahan status
// ---------------------------------------------------------------------------------------------------------------

type Perubahan = {
  status: StatusKonsultasi;
  tanggal?: string;
  jam?: string;
  alasan?: string | null;
  dibatalkanOleh?: PihakKonsultasi | null;
  catatanHasil?: string | null;
};

// Hanya berhasil bila status dan versi masih sama dengan yang dilihat pengguna.
async function terapkan(lama: Baris, versi: unknown, akunId: string, p: Perubahan): Promise<void> {
  if (typeof versi !== "number" || versi !== lama.versi) {
    throw new KonsultasiError("Konsultasi ini baru saja berubah. Cek lagi datanya.", 409);
  }
  let n = 0;
  try {
    const r = await sql()`
      update konsultasi set status = ${p.status}, tanggal = ${p.tanggal ?? lama.tanggal}, jam = ${p.jam ?? lama.jam},
        alasan = ${p.alasan ?? null}, dibatalkan_oleh = ${p.dibatalkanOleh ?? null},
        catatan_hasil = ${p.catatanHasil ?? null}, versi = versi + 1, diubah_oleh = ${akunId}, diubah_pada = now()
      where id = ${lama.id} and versi = ${lama.versi}`;
    n = r.count;
  } catch (e) {
    terjemahkanUnik(e);
  }
  if (n === 0) throw new KonsultasiError("Konsultasi ini baru saja berubah. Cek lagi datanya.", 409);
}

function wajibStatus(k: Baris, boleh: StatusKonsultasi[]) {
  if (!boleh.includes(k.status)) throw new KonsultasiError("Aksi ini tidak bisa dilakukan untuk status konsultasi sekarang.", 409);
}

// aksi: setuju | usul (tanggal, jam) | batal (alasan opsional)
export async function ubahOrtu(
  sesi: { akunId: string; siswaId: string },
  id: string,
  input: Record<string, unknown>,
): Promise<void> {
  const [k] = await sql().unsafe<Baris[]>(`select ${KOLOM} from konsultasi k where k.id = $1 and k.siswa_id = $2`, [id, sesi.siswaId]);
  if (!k) throw new KonsultasiError("Konsultasi tidak ditemukan.", 404);
  if (input.aksi === "setuju") {
    wajibStatus(k, ["menunggu_ortu"]);
    if (sudahLewat(k.tanggal, k.jam)) throw new KonsultasiError("Jam itu sudah lewat. Minta jam lain ya.", 409);
    await terapkan(k, input.versi, sesi.akunId, { status: "disetujui" });
    const [sn] = await sql()<{ nama_anak: string }[]>`select nama_anak from siswa where id = ${sesi.siswaId}`;
    await addNotifikasi({
      jenis: "konsultasi_baru",
      judul: `Konsultasi disetujui: ${sn?.nama_anak ?? "Siswa"}`,
      pesan: `Orang tua menyetujui jadwal ${k.tanggal} pukul ${k.jam} bersama ${k.pengajar}.`,
    }).catch(() => undefined);
    return;
  }
  if (input.aksi === "usul") {
    wajibStatus(k, ["menunggu_guru", "menunggu_ortu", "disetujui"]);
    const w = periksaWaktu(input.tanggal, input.jam, k.pengajar, await getJadwalConfig(), batasOrtu());
    await pastikanSlotKosong(k.pengajar, w.tanggal, w.jam, k.id);
    await terapkan(k, input.versi, sesi.akunId, { status: "menunggu_guru", ...w });
    const [sn] = await sql()<{ nama_anak: string }[]>`select nama_anak from siswa where id = ${sesi.siswaId}`;
    await addNotifikasi({
      jenis: "konsultasi_baru",
      judul: `Usul jadwal ulang: ${sn?.nama_anak ?? "Siswa"}`,
      pesan: `Orang tua mengusulkan jadwal ${w.tanggal} pukul ${w.jam} bersama ${k.pengajar}.`,
    }).catch(() => undefined);
    return;
  }
  if (input.aksi === "batal") {
    wajibStatus(k, ["menunggu_guru", "menunggu_ortu", "disetujui"]);
    const alasan = teks(input.alasan, 300, "Alasan") || null;
    await terapkan(k, input.versi, sesi.akunId, { status: "dibatalkan", alasan, dibatalkanOleh: "ortu" });
    const [sn] = await sql()<{ nama_anak: string }[]>`select nama_anak from siswa where id = ${sesi.siswaId}`;
    await addNotifikasi({
      jenis: "konsultasi_baru",
      judul: `Konsultasi dibatalkan: ${sn?.nama_anak ?? "Siswa"}`,
      pesan: alasan ? `Dibatalkan orang tua: ${alasan}` : `Jadwal ${k.tanggal} pukul ${k.jam} dibatalkan orang tua.`,
    }).catch(() => undefined);
    return;
  }
  throw new KonsultasiError("Aksi tidak dikenal.");
}

// ---------------------------------------------------------------------------------------------------------------
// Guru dan Master
// ---------------------------------------------------------------------------------------------------------------

export type KonsultasiStaf = Konsultasi & { namaAnak: string; namaOrtu: string | null; noHp: string | null; bentrok: boolean };
export type AnakKonsultasi = { id: string; nama: string; sesi: string; pengajar: string; punyaAkun: boolean; berjalan: boolean };
export type DataKonsultasiStaf = {
  items: KonsultasiStaf[];
  anak: AnakKonsultasi[];
  jendela: JendelaPengajuan | null;
  tanggal: string[];
  jam: Record<string, string[]>;
  terisi: SlotTerisi[];
  belumTerhubung: boolean; // akun guru belum dihubungkan ke nama pengajar di jadwal
};

// null = semua pengajar (Master).
function cakupan(sesi: SesiStaf): string[] | null {
  if (sesi.peran === "admin") return null;
  return sesi.namaPengajar ? [sesi.namaPengajar] : [];
}

export async function dataKonsultasiStaf(sesi: SesiStaf): Promise<DataKonsultasiStaf> {
  const boleh = cakupan(sesi);
  const config = await getJadwalConfig();
  const rows = await sql().unsafe<(Baris & { nama_anak: string; nama_ortu: string | null; no_hp: string | null })[]>(
    `select ${KOLOM}, s.nama_anak, s.nama_ortu, s.no_hp
     from konsultasi k join siswa s on s.id = k.siswa_id
     where $1::boolean or ${NAMA_PENGAJAR} = any($2::text[])
     order by (k.status in ('menunggu_guru', 'menunggu_ortu', 'disetujui')) desc, k.tanggal desc, k.jam desc limit 300`,
    [boleh === null, boleh ?? []],
  );
  const terisi = await slotTerisi(boleh);
  const siswa = await sql()<{ id: string; nama_anak: string; sesi_id: string; punya_akun: boolean; berjalan: boolean }[]>`
    select s.id, s.nama_anak, s.sesi_id,
      exists (select 1 from akun a where a.siswa_id = s.id and a.aktif) as punya_akun,
      exists (select 1 from konsultasi k where k.siswa_id = s.id and k.status in ('menunggu_guru', 'menunggu_ortu', 'disetujui')) as berjalan
    from siswa s where s.status = 'aktif' order by lower(s.nama_anak)`;
  const anak: AnakKonsultasi[] = [];
  for (const s of siswa) {
    const x = config.sesi.find((c) => c.id === s.sesi_id);
    if (!x || (boleh !== null && !boleh.includes(x.pengajar))) continue;
    anak.push({
      id: s.id,
      nama: s.nama_anak,
      sesi: `${x.kelas} (${x.mulai}–${x.selesai})`,
      pengajar: x.pengajar,
      punyaAkun: s.punya_akun,
      berjalan: s.berjalan,
    });
  }
  const b = batasGuru();
  const pengajar = new Set([...(boleh ?? config.pengajar), ...rows.map((r) => r.pengajar)]);
  return {
    items: rows.map((r) => ({
      ...dariBaris(r),
      namaAnak: r.nama_anak,
      namaOrtu: r.nama_ortu,
      noHp: r.no_hp,
      bentrok:
        r.status === "menunggu_guru" && terisi.some((t) => t.pengajar === r.pengajar && t.tanggal === r.tanggal && t.jam === r.jam),
    })),
    anak,
    jendela: await jendelaPengajuan(),
    tanggal: daftarTanggal(b.mulai, b.selesai),
    jam: Object.fromEntries([...pengajar].map((p) => [p, jamPengajar(config, p)])),
    terisi,
    belumTerhubung: boleh !== null && boleh.length === 0,
  };
}

// Beranda: konsultasi yang sudah disetujui, hari ini sampai 6 hari ke depan. Guru hanya kelasnya sendiri.
export type KonsultasiTerjadwal = { id: string; namaAnak: string; pengajar: string; tanggal: string; jam: string; topik: string };
export async function konsultasiTerjadwal(sesi: SesiStaf): Promise<KonsultasiTerjadwal[]> {
  const boleh = cakupan(sesi);
  const { tanggal, jam } = sekarangWib();
  const rows = await sql().unsafe<{ id: string; nama_anak: string; pengajar: string; tanggal: string; jam: string; topik: string }[]>(
    `select k.id, s.nama_anak, ${NAMA_PENGAJAR} as pengajar, k.tanggal::text as tanggal, k.jam, k.topik
     from konsultasi k join siswa s on s.id = k.siswa_id
     where k.status = 'disetujui' and k.tanggal between $3::date and $3::date + 6
       and ($1::boolean or ${NAMA_PENGAJAR} = any($2::text[]))
     order by k.tanggal, k.jam limit 8`,
    [boleh === null, boleh ?? [], tanggal],
  );
  return rows
    .filter((r) => !(r.tanggal === tanggal && r.jam < jam))
    .map((r) => ({ id: r.id, namaAnak: r.nama_anak, pengajar: r.pengajar, tanggal: r.tanggal, jam: r.jam, topik: r.topik }));
}

export async function hitungMenungguGuru(sesi: SesiStaf): Promise<number> {
  const boleh = cakupan(sesi);
  const [r] = await sql()<{ n: number }[]>`
    select count(*)::int as n from konsultasi k
    where k.status = 'menunggu_guru' and (${boleh === null} or coalesce((select p.nama from pengajar p where p.id = k.pengajar_id), k.pengajar) = any(${boleh ?? []}::text[]))`;
  return Number(r.n);
}

// { siswaId, tanggal, jam, topik } → menunggu konfirmasi orang tua
export async function undangOrtu(sesi: SesiStaf, siswaId: string, input: Record<string, unknown>): Promise<void> {
  const boleh = cakupan(sesi);
  const config = await getJadwalConfig();
  const s = await pengajarSiswa(siswaId, config);
  if (!s || (boleh !== null && (!s.pengajar || !boleh.includes(s.pengajar)))) throw new KonsultasiError("Siswa tidak ditemukan.", 404);
  if (s.status !== "aktif") throw new KonsultasiError("Konsultasi hanya untuk anak yang sedang belajar.", 409);
  if (!s.pengajar) throw new KonsultasiError("Sesi anak ini tidak ada di jadwal. Atur dulu sesinya.", 409);
  const [akun] = await sql()`select 1 from akun where siswa_id = ${siswaId} and aktif`;
  if (!akun) throw new KonsultasiError("Orang tua anak ini belum punya akun aktif, jadi belum bisa mengonfirmasi. Buatkan akunnya di Data Siswa.", 409);
  const topik = teks(input.topik, 300, "Hal yang ingin dibahas", 5);
  const w = periksaWaktu(input.tanggal, input.jam, s.pengajar, config, batasGuru());
  try {
    await sql()`
      insert into konsultasi (siswa_id, pengajar, pengajar_id, pengaju, topik, tanggal, jam, status, dibuat_oleh, diubah_oleh)
      values (${siswaId}, ${s.pengajar}, (select id from pengajar where lower(nama) = lower(${s.pengajar})), 'guru', ${topik}, ${w.tanggal}, ${w.jam}, 'menunggu_ortu', ${sesi.akunId}, ${sesi.akunId})`;
  } catch (e) {
    terjemahkanUnik(e);
  }
  await catatLog(sesi.akunId, "konsultasi.undang", { objek: "siswa", objekId: siswaId, detail: { tanggal: w.tanggal, jam: w.jam } });
}

// aksi: setuju | tolak (alasan) | usul (tanggal, jam) | batal (alasan) | selesai (catatan opsional, boleh diperbarui)
export async function ubahStaf(sesi: SesiStaf, id: string, input: Record<string, unknown>): Promise<void> {
  const boleh = cakupan(sesi);
  const [k] = await sql().unsafe<Baris[]>(`select ${KOLOM} from konsultasi k where k.id = $1`, [id]);
  if (!k || (boleh !== null && !boleh.includes(k.pengajar))) throw new KonsultasiError("Konsultasi tidak ditemukan.", 404);
  let w = { tanggal: k.tanggal, jam: k.jam };
  switch (input.aksi) {
    case "setuju":
      wajibStatus(k, ["menunggu_guru"]);
      if (sudahLewat(k.tanggal, k.jam)) throw new KonsultasiError("Jam itu sudah lewat. Usulkan jam lain.", 409);
      await terapkan(k, input.versi, sesi.akunId, { status: "disetujui" });
      break;
    case "tolak":
      wajibStatus(k, ["menunggu_guru"]);
      await terapkan(k, input.versi, sesi.akunId, { status: "ditolak", alasan: teks(input.alasan, 300, "Alasan", 5) });
      break;
    case "usul":
      wajibStatus(k, ["menunggu_guru", "menunggu_ortu", "disetujui"]);
      w = periksaWaktu(input.tanggal, input.jam, k.pengajar, await getJadwalConfig(), batasGuru());
      await terapkan(k, input.versi, sesi.akunId, { status: "menunggu_ortu", ...w });
      break;
    case "batal":
      wajibStatus(k, ["menunggu_ortu", "disetujui"]);
      await terapkan(k, input.versi, sesi.akunId, {
        status: "dibatalkan",
        alasan: teks(input.alasan, 300, "Alasan", 5),
        dibatalkanOleh: "guru",
      });
      break;
    case "selesai":
      wajibStatus(k, ["disetujui", "selesai"]);
      if (!sudahLewat(k.tanggal, k.jam)) throw new KonsultasiError("Konsultasi belum dimulai, jadi belum bisa ditandai selesai.", 409);
      await terapkan(k, input.versi, sesi.akunId, { status: "selesai", catatanHasil: teks(input.catatan, 1000, "Catatan hasil") || null });
      break;
    default:
      throw new KonsultasiError("Aksi tidak dikenal.");
  }
  await catatLog(sesi.akunId, `konsultasi.${input.aksi as string}`, { objek: "siswa", objekId: k.siswa_id, detail: w });
}
