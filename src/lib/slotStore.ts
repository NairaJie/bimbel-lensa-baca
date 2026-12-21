import { randomBytes } from "node:crypto";
import { jadwal as jadwalAwal, pengajarBawaan } from "@/content/lembaga";
import { kodeGalatUnik, sql, ubahDokumen } from "@/lib/db";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";
import { hitungSiswaPerSesi } from "@/lib/siswaStore";

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

export type SlotItemConfig = SlotConfigShape;

const KUNCI = "jadwal";

// Nilai awal sebelum admin mengubah jadwal (3 pengajar x 5 sesi x 6 murid = 90 murid).
function bawaan(): JadwalConfig {
  return rapikan({
    pengajar: [...pengajarBawaan],
    sesi: jadwalAwal.flatMap((d) =>
      d.sesi.map((s) => ({
        id: s.id,
        pengajar: d.pengajar,
        mulai: s.mulai,
        selesai: s.selesai,
        kelas: s.kelas,
        usia: s.usia,
        kapasitas: s.kapasitas,
        terisi: s.terisi,
      })),
    ),
    diperbarui: "2026-11-21T00:00:00+07:00",
  });
}

function formatValid(nilai: unknown): nilai is JadwalConfig {
  return (
    Boolean(nilai) &&
    typeof nilai === "object" &&
    Array.isArray((nilai as JadwalConfig).pengajar) &&
    Array.isArray((nilai as JadwalConfig).sesi)
  );
}

function rapikan(config: JadwalConfig): JadwalConfig {
  const pengajar = [...new Set(config.pengajar.map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean))];
  const order = new Map(pengajar.map((p, i) => [p, i]));
  const sesi = config.sesi
    .filter((s) => order.has(s.pengajar))
    .sort((a, b) => (order.get(a.pengajar) ?? 99) - (order.get(b.pengajar) ?? 99) || a.mulai.localeCompare(b.mulai));
  return { pengajar, sesi, diperbarui: config.diperbarui };
}

function idBaru(config: JadwalConfig): string {
  for (let i = 0; i < 10; i++) {
    const id = `s${randomBytes(3).toString("hex")}`;
    if (!config.sesi.some((s) => s.id === id)) return id;
  }
  return `s${randomBytes(6).toString("hex")}`;
}

// Jumlah pendaftar di daftar tunggu per sesi.
async function hitungTungguPerSesi(): Promise<Record<string, number>> {
  const rows = await sql()<{ sesi_id: string; n: number }[]>`
    select sesi_id, count(*)::int as n from pendaftar where status = 'daftar_tunggu' group by sesi_id`;
  return Object.fromEntries(rows.map((r) => [r.sesi_id, r.n]));
}

// Slot terisi dihitung otomatis (UC-U04): anak aktif di Data Siswa + daftar tunggu (lihat hitungKursi di slotHelper).
// Bila penghitungan gagal, jadwal tetap dikembalikan dan angka `terisi` lama dipakai sebagai cadangan.
async function sertakanJumlahAnak(config: JadwalConfig): Promise<JadwalConfig> {
  try {
    const [anakPerSesi, tungguPerSesi] = await Promise.all([hitungSiswaPerSesi(), hitungTungguPerSesi()]);
    return { ...config, anakPerSesi, tungguPerSesi };
  } catch {
    return config;
  }
}

type BarisPengajar = { id: string; nama: string };

// Tabel pengajar dicek dulu dengan to_regclass (tanpa galat), supaya halaman publik tetap jalan sebelum migrasi dijalankan.
async function bacaPengajar(q: Tx | ReturnType<typeof sql>): Promise<BarisPengajar[]> {
  const [c] = await q<{ ada: boolean }[]>`select to_regclass('public.pengajar') is not null as ada`;
  if (!c?.ada) return [];
  return q<BarisPengajar[]>`select id, nama from pengajar order by urutan, dibuat_pada`;
}

// Gabungkan dokumen jadwal dengan tabel pengajar (T12): urutan dan nama pengajar dari tabel, sesi dicocokkan lewat pengajarId
// (atau lewat nama untuk sesi lama yang belum punya id). Nama di dokumen yang belum ada di tabel tetap ditampilkan tanpa id.
function gabungPengajar(config: JadwalConfig, daftar: BarisPengajar[]): JadwalConfig {
  const perId = new Map(daftar.map((p) => [p.id, p]));
  const perNama = new Map(daftar.map((p) => [p.nama.toLowerCase(), p]));
  const nama = daftar.map((p) => p.nama);
  for (const n of config.pengajar) if (!perNama.has(n.toLowerCase()) && !nama.includes(n)) nama.push(n);
  const sesi = config.sesi.map((s) => {
    const p = (s.pengajarId && perId.get(s.pengajarId)) || perNama.get(s.pengajar.toLowerCase());
    return p ? { ...s, pengajar: p.nama, pengajarId: p.id } : s;
  });
  return rapikan({
    ...config,
    pengajar: nama,
    sesi,
  });
}

function denganDataPengajar(config: JadwalConfig, daftar: BarisPengajar[]): JadwalConfig {
  const perNama = new Map(daftar.map((p) => [p.nama, p.id]));
  return {
    ...config,
    pengajarData: config.pengajar.flatMap((n) => (perNama.has(n) ? [{ id: perNama.get(n)!, nama: n }] : [])),
  };
}

// Baca jadwal tanpa menghitung jumlah anak (aman dipanggil di dalam transaksi dengan pool max 1).
export async function bacaJadwalConfig(tx?: Tx): Promise<JadwalConfig> {
  try {
    const q = tx ?? sql();
    const [row] = await q<{ value: unknown }[]>`select value from app_settings where key = ${KUNCI}`;
    const nilai = row?.value ?? null;
    const daftar = await bacaPengajar(q);
    return denganDataPengajar(gabungPengajar(formatValid(nilai) ? rapikan(nilai) : bawaan(), daftar), daftar);
  } catch (e) {
    console.error("Gagal membaca jadwal dari database:", e instanceof Error ? e.message : e);
  }
  return bawaan();
}

// Baca jadwal untuk halaman publik. Jika database masih menyimpan format lama (berbasis hari), pakai bawaan berbasis pengajar.
export async function getJadwalConfig(): Promise<JadwalConfig> {
  return sertakanJumlahAnak(await bacaJadwalConfig());
}

// Satu pintu untuk semua perubahan: baca-ubah-tulis dalam transaksi, `diperbarui` otomatis diisi.
// Dokumen tetap menyimpan nama pengajar (di daftar dan di tiap sesi) selama masa peralihan, supaya versi lama aplikasi tetap jalan.
function ubah(fn: (config: JadwalConfig, tx: Tx) => JadwalConfig | Promise<JadwalConfig>): Promise<JadwalConfig> {
  let daftarAkhir: BarisPengajar[] = [];
  return ubahDokumen<JadwalConfig>(KUNCI, bawaan, async (nilai, tx) => {
    const dasar = gabungPengajar(formatValid(nilai) ? rapikan(nilai) : bawaan(), await bacaPengajar(tx));
    const hasil = await fn(dasar, tx);
    daftarAkhir = await bacaPengajar(tx);
    const rapi = gabungPengajar(rapikan(hasil), daftarAkhir);
    return { pengajar: rapi.pengajar, sesi: rapi.sesi, diperbarui: new Date().toISOString() };
  })
    .then((c) => denganDataPengajar(c, daftarAkhir))
    .then(sertakanJumlahAnak);
}

function galatNamaPengajar(e: unknown, nama: string): never {
  if ((e as { code?: string }).code === kodeGalatUnik) throw new Error(`${nama} sudah ada di jadwal.`);
  throw e;
}

function periksaNamaPengajar(mentah: string): string {
  const nama = mentah.replace(/\s+/g, " ").trim();
  if (nama.length < 2 || nama.length > 50) throw new Error("Nama pengajar 2–50 karakter.");
  return nama;
}

export type InputSesi = Omit<SlotConfigShape, "id">;

export function tambahPengajar(pengajarMentah: string, salinDari?: string): Promise<JadwalConfig> {
  return ubah(async (config, tx) => {
    const pengajar = periksaNamaPengajar(pengajarMentah);
    if (config.pengajar.some((p) => p.toLowerCase() === pengajar.toLowerCase())) {
      throw new Error(`${pengajar} sudah ada di jadwal.`);
    }
    await tx`
      insert into pengajar (nama, urutan)
      values (${pengajar}, (select coalesce(max(urutan), 0) + 1 from pengajar))`.catch((e) => galatNamaPengajar(e, pengajar));

    const sesi = [...config.sesi];
    const sumber = salinDari && config.pengajar.includes(salinDari) ? salinDari : config.pengajar[0];
    if (sumber && salinDari) {
      for (const s of config.sesi.filter((x) => x.pengajar === sumber)) {
        sesi.push({ ...s, id: idBaru({ ...config, sesi }), pengajar, pengajarId: undefined, terisi: 0 });
      }
    }
    return { ...config, pengajar: [...config.pengajar, pengajar], sesi };
  });
}

export function hapusPengajar(pengajar: string): Promise<JadwalConfig> {
  return ubah(async (config, tx) => {
    if (!config.pengajar.includes(pengajar)) throw new Error("Pengajar tidak ditemukan.");
    if (config.pengajar.length <= 1) throw new Error("Minimal harus ada satu pengajar.");
    // Akun guru yang tertaut dan riwayat konsultasi ikut terlepas (on delete set null); nama di konsultasi tetap tercatat.
    await tx`delete from pengajar where lower(nama) = lower(${pengajar})`;
    return {
      ...config,
      pengajar: config.pengajar.filter((p) => p !== pengajar),
      sesi: config.sesi.filter((s) => s.pengajar !== pengajar),
    };
  });
}

// Ganti nama pengajar (T12): cukup di tabel pengajar; sesi, akun guru, dan konsultasi menunjuk lewat id.
export function gantiNamaPengajar(lama: string, baruMentah: string): Promise<JadwalConfig> {
  return ubah(async (config, tx) => {
    if (!config.pengajar.includes(lama)) throw new Error("Pengajar tidak ditemukan.");
    const baru = periksaNamaPengajar(baruMentah);
    if (baru === lama) return config;
    if (config.pengajar.some((p) => p !== lama && p.toLowerCase() === baru.toLowerCase())) {
      throw new Error(`${baru} sudah ada di jadwal.`);
    }
    const hasil = await tx`update pengajar set nama = ${baru} where lower(nama) = lower(${lama})`.catch((e) =>
      galatNamaPengajar(e, baru),
    );
    if (hasil.count === 0) throw new Error("Pengajar belum tersimpan di tabel pengajar. Jalankan migrasi database dulu.");
    return {
      ...config,
      pengajar: config.pengajar.map((p) => (p === lama ? baru : p)),
      sesi: config.sesi.map((s) => (s.pengajar === lama ? { ...s, pengajar: baru } : s)),
    };
  });
}

export function tambahSesi(input: InputSesi): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.pengajar.includes(input.pengajar)) throw new Error("Pengajar belum ada di jadwal.");
    return { ...config, sesi: [...config.sesi, { ...input, id: idBaru(config) }] };
  });
}

export function ubahSesi(id: string, patch: Partial<InputSesi>): Promise<JadwalConfig> {
  return ubah((config) => {
    const i = config.sesi.findIndex((s) => s.id === id);
    if (i === -1) throw new Error("Sesi tidak ditemukan.");
    const sesi = [...config.sesi];
    // Bila pengajar sesi diganti, id lama dilepas; id baru dicocokkan lagi lewat nama saat disimpan.
    const pengajarId = patch.pengajar && patch.pengajar !== sesi[i].pengajar ? undefined : sesi[i].pengajarId;
    sesi[i] = { ...sesi[i], ...patch, id, pengajarId };
    return { ...config, sesi };
  });
}

export function hapusSesi(id: string): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.sesi.some((s) => s.id === id)) throw new Error("Sesi tidak ditemukan.");
    return { ...config, sesi: config.sesi.filter((s) => s.id !== id) };
  });
}
