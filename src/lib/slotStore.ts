import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hariBelajar, jadwal as jadwalAwal } from "@/content/lembaga";
import { hariValid, urutHari } from "@/lib/hari";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";

export type SlotItemConfig = SlotConfigShape;

const DATA_DIR = path.join(process.cwd(), "data");
const JADWAL_FILE = path.join(DATA_DIR, "jadwal.json");
const SLOTS_LAMA = path.join(DATA_DIR, "slots.json");

const globalForJadwal = globalThis as typeof globalThis & {
  __lbJadwalCache?: JadwalConfig;
  __lbJadwalLock?: Promise<void>;
};

function bawaan(): JadwalConfig {
  return {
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
    diperbarui: new Date().toISOString(),
  };
}

function rapikan(config: JadwalConfig): JadwalConfig {
  const hari: string[] = [...new Set(config.hari.filter(hariValid))].sort((a, b) => urutHari(a) - urutHari(b));
  const sesi = config.sesi
    .filter((s) => hari.includes(s.hari))
    .sort((a, b) => urutHari(a.hari) - urutHari(b.hari) || a.mulai.localeCompare(b.mulai));
  return { hari, sesi, diperbarui: config.diperbarui };
}

async function baca(): Promise<JadwalConfig> {
  if (globalForJadwal.__lbJadwalCache) return globalForJadwal.__lbJadwalCache;

  try {
    const parsed = JSON.parse(await readFile(JADWAL_FILE, "utf8")) as Partial<JadwalConfig>;
    if (Array.isArray(parsed.hari) && Array.isArray(parsed.sesi)) {
      const config = rapikan({
        hari: parsed.hari,
        sesi: parsed.sesi,
        diperbarui: typeof parsed.diperbarui === "string" ? parsed.diperbarui : new Date().toISOString(),
      });
      globalForJadwal.__lbJadwalCache = config;
      return config;
    }
  } catch {
    // belum ada file baru
  }

  // Format lama (slots.json: daftar sesi dengan `terisiDasar`) dipindahkan ke format baru.
  try {
    const lama = JSON.parse(await readFile(SLOTS_LAMA, "utf8")) as (SlotConfigShape & { terisiDasar?: number })[];
    if (Array.isArray(lama) && lama.length > 0) {
      const sesi = lama.map((s) => ({
        id: s.id,
        hari: s.hari,
        mulai: s.mulai,
        selesai: s.selesai,
        kelas: s.kelas,
        usia: s.usia,
        kapasitas: s.kapasitas,
        terisi: typeof s.terisi === "number" ? s.terisi : (s.terisiDasar ?? 0),
      }));
      const config = rapikan({
        hari: [...new Set([...hariBelajar, ...sesi.map((s) => s.hari)])],
        sesi,
        diperbarui: new Date().toISOString(),
      });
      globalForJadwal.__lbJadwalCache = config;
      return config;
    }
  } catch {
    // tidak ada format lama
  }

  const awal = rapikan(bawaan());
  globalForJadwal.__lbJadwalCache = awal;
  return awal;
}

async function tulis(config: JadwalConfig): Promise<JadwalConfig> {
  const baru = rapikan({ ...config, diperbarui: new Date().toISOString() });
  globalForJadwal.__lbJadwalCache = baru;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(JADWAL_FILE, JSON.stringify(baru, null, 2), "utf8");
  } catch {
    // Jika filesystem read-only, cache memori tetap dipakai selama instance aktif.
  }
  return baru;
}

function serial<T>(tugas: () => Promise<T>): Promise<T> {
  const sebelum = globalForJadwal.__lbJadwalLock ?? Promise.resolve();
  const berikut = sebelum.then(tugas, tugas);
  globalForJadwal.__lbJadwalLock = berikut.then(
    () => undefined,
    () => undefined,
  );
  return berikut;
}

function idBaru(config: JadwalConfig): string {
  for (let i = 0; i < 10; i++) {
    const id = `s${randomBytes(3).toString("hex")}`;
    if (!config.sesi.some((s) => s.id === id)) return id;
  }
  return `s${randomBytes(6).toString("hex")}`;
}

export async function getJadwalConfig(): Promise<JadwalConfig> {
  return baca();
}

export type InputSesi = Omit<SlotConfigShape, "id">;

export function tambahHari(hari: string, salinDari?: string): Promise<JadwalConfig> {
  return serial(async () => {
    const config = await baca();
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
    return tulis({ ...config, hari: [...config.hari, hari], sesi });
  });
}

export function hapusHari(hari: string): Promise<JadwalConfig> {
  return serial(async () => {
    const config = await baca();
    if (!config.hari.includes(hari)) throw new Error("Hari tidak ditemukan.");
    if (config.hari.length <= 1) throw new Error("Minimal harus ada satu hari belajar.");
    return tulis({ ...config, hari: config.hari.filter((h) => h !== hari), sesi: config.sesi.filter((s) => s.hari !== hari) });
  });
}

export function tambahSesi(input: InputSesi): Promise<JadwalConfig> {
  return serial(async () => {
    const config = await baca();
    if (!config.hari.includes(input.hari)) throw new Error("Hari belum ada di jadwal.");
    return tulis({ ...config, sesi: [...config.sesi, { ...input, id: idBaru(config) }] });
  });
}

export function ubahSesi(id: string, patch: Partial<InputSesi>): Promise<JadwalConfig> {
  return serial(async () => {
    const config = await baca();
    const i = config.sesi.findIndex((s) => s.id === id);
    if (i === -1) throw new Error("Sesi tidak ditemukan.");
    const sesi = [...config.sesi];
    sesi[i] = { ...sesi[i], ...patch, id };
    return tulis({ ...config, sesi });
  });
}

export function hapusSesi(id: string): Promise<JadwalConfig> {
  return serial(async () => {
    const config = await baca();
    if (!config.sesi.some((s) => s.id === id)) throw new Error("Sesi tidak ditemukan.");
    return tulis({ ...config, sesi: config.sesi.filter((s) => s.id !== id) });
  });
}
