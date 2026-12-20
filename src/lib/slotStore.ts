import { randomBytes } from "node:crypto";
import { jadwal as jadwalAwal, pengajarBawaan } from "@/content/lembaga";
import { sql, ubahDokumen } from "@/lib/db";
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

// Baca jadwal tanpa menghitung jumlah anak (aman dipanggil di dalam transaksi dengan pool max 1).
export async function bacaJadwalConfig(tx?: Tx): Promise<JadwalConfig> {
  try {
    const q = tx ?? sql();
    const [row] = await q<{ value: unknown }[]>`select value from app_settings where key = ${KUNCI}`;
    const nilai = row?.value ?? null;
    if (formatValid(nilai)) return rapikan(nilai);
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
function ubah(fn: (config: JadwalConfig) => JadwalConfig): Promise<JadwalConfig> {
  return ubahDokumen<JadwalConfig>(KUNCI, bawaan, (nilai) => {
    const dasar = formatValid(nilai) ? rapikan(nilai) : bawaan();
    return rapikan({ ...fn(dasar), diperbarui: new Date().toISOString() });
  }).then(sertakanJumlahAnak);
}

export type InputSesi = Omit<SlotConfigShape, "id">;

export function tambahPengajar(pengajarMentah: string, salinDari?: string): Promise<JadwalConfig> {
  return ubah((config) => {
    const pengajar = pengajarMentah.replace(/\s+/g, " ").trim();
    if (pengajar.length < 2 || pengajar.length > 50) throw new Error("Nama pengajar 2–50 karakter.");
    if (config.pengajar.some((p) => p.toLowerCase() === pengajar.toLowerCase())) {
      throw new Error(`${pengajar} sudah ada di jadwal.`);
    }

    const sesi = [...config.sesi];
    const sumber = salinDari && config.pengajar.includes(salinDari) ? salinDari : config.pengajar[0];
    if (sumber && salinDari) {
      for (const s of config.sesi.filter((x) => x.pengajar === sumber)) {
        sesi.push({ ...s, id: idBaru({ ...config, sesi }), pengajar, terisi: 0 });
      }
    }
    return { ...config, pengajar: [...config.pengajar, pengajar], sesi };
  });
}

export function hapusPengajar(pengajar: string): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.pengajar.includes(pengajar)) throw new Error("Pengajar tidak ditemukan.");
    if (config.pengajar.length <= 1) throw new Error("Minimal harus ada satu pengajar.");
    return {
      ...config,
      pengajar: config.pengajar.filter((p) => p !== pengajar),
      sesi: config.sesi.filter((s) => s.pengajar !== pengajar),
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
    sesi[i] = { ...sesi[i], ...patch, id };
    return { ...config, sesi };
  });
}

export function hapusSesi(id: string): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.sesi.some((s) => s.id === id)) throw new Error("Sesi tidak ditemukan.");
    return { ...config, sesi: config.sesi.filter((s) => s.id !== id) };
  });
}
