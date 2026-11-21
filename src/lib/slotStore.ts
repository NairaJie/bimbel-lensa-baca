import { randomBytes } from "node:crypto";
import { hariBelajar, jadwal as jadwalAwal } from "@/content/lembaga";
import { bacaDokumen, ubahDokumen } from "@/lib/db";
import { hariValid, urutHari } from "@/lib/hari";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";

export type SlotItemConfig = SlotConfigShape;

const KUNCI = "jadwal";

// Nilai awal sebelum admin mengubah jadwal (data contoh dari lembaga.ts).
function bawaan(): JadwalConfig {
  return rapikan({
    hari: [...hariBelajar],
    sesi: jadwalAwal.flatMap((d) =>
      d.sesi.map((s) => ({
        id: s.id,
        hari: d.hari,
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

function rapikan(config: JadwalConfig): JadwalConfig {
  const hari: string[] = [...new Set(config.hari.filter(hariValid))].sort((a, b) => urutHari(a) - urutHari(b));
  const sesi = config.sesi
    .filter((s) => hari.includes(s.hari))
    .sort((a, b) => urutHari(a.hari) - urutHari(b.hari) || a.mulai.localeCompare(b.mulai));
  return { hari, sesi, diperbarui: config.diperbarui };
}

function idBaru(config: JadwalConfig): string {
  for (let i = 0; i < 10; i++) {
    const id = `s${randomBytes(3).toString("hex")}`;
    if (!config.sesi.some((s) => s.id === id)) return id;
  }
  return `s${randomBytes(6).toString("hex")}`;
}

// Baca jadwal untuk halaman publik. Jika database belum siap, pakai data contoh supaya website tetap tampil.
export async function getJadwalConfig(): Promise<JadwalConfig> {
  try {
    const nilai = await bacaDokumen<JadwalConfig>(KUNCI);
    if (nilai && Array.isArray(nilai.hari) && Array.isArray(nilai.sesi)) return rapikan(nilai);
  } catch (e) {
    console.error("Gagal membaca jadwal dari database:", e instanceof Error ? e.message : e);
  }
  return bawaan();
}

// Satu pintu untuk semua perubahan: baca-ubah-tulis dalam transaksi, `diperbarui` otomatis diisi.
function ubah(fn: (config: JadwalConfig) => JadwalConfig): Promise<JadwalConfig> {
  return ubahDokumen<JadwalConfig>(KUNCI, bawaan, (nilai) => {
    const dasar = rapikan(nilai);
    return rapikan({ ...fn(dasar), diperbarui: new Date().toISOString() });
  });
}

export type InputSesi = Omit<SlotConfigShape, "id">;

export function tambahHari(hari: string, salinDari?: string): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!hariValid(hari)) throw new Error("Nama hari tidak valid.");
    if (config.hari.includes(hari)) throw new Error(`${hari} sudah ada di jadwal.`);

    const sesi = [...config.sesi];
    const sumber = salinDari && config.hari.includes(salinDari) ? salinDari : undefined;
    if (sumber) {
      // Salin jam sesi dari hari lain; murid terisi mulai dari 0.
      for (const s of config.sesi.filter((x) => x.hari === sumber)) {
        sesi.push({ ...s, id: idBaru({ ...config, sesi }), hari, terisi: 0 });
      }
    }
    return { ...config, hari: [...config.hari, hari], sesi };
  });
}

export function hapusHari(hari: string): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.hari.includes(hari)) throw new Error("Hari tidak ditemukan.");
    if (config.hari.length <= 1) throw new Error("Minimal harus ada satu hari belajar.");
    return { ...config, hari: config.hari.filter((h) => h !== hari), sesi: config.sesi.filter((s) => s.hari !== hari) };
  });
}

export function tambahSesi(input: InputSesi): Promise<JadwalConfig> {
  return ubah((config) => {
    if (!config.hari.includes(input.hari)) throw new Error("Hari belum ada di jadwal.");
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
