import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { hariBelajar, jadwal as baseJadwal } from "@/content/lembaga";

export type SlotItemConfig = {
  id: string;
  hari: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisiDasar: number;
};

const DATA_DIR = path.join(process.cwd(), "data");
const SLOTS_FILE = path.join(DATA_DIR, "slots.json");

const globalForSlots = globalThis as typeof globalThis & {
  __lbSlotsCache?: SlotItemConfig[];
  __lbSlotsLock?: Promise<void>;
};

function defaultSlotsFromLembaga(): SlotItemConfig[] {
  return baseJadwal.flatMap((d) =>
    d.sesi.map((s) => ({
      id: s.id,
      hari: d.hari,
      mulai: s.mulai,
      selesai: s.selesai,
      kelas: s.kelas,
      usia: s.usia,
      kapasitas: s.kapasitas,
      terisiDasar: s.terisi,
    })),
  );
}

async function readSlotsStore(): Promise<SlotItemConfig[]> {
  if (globalForSlots.__lbSlotsCache) {
    return globalForSlots.__lbSlotsCache;
  }
  try {
    const raw = await readFile(SLOTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      globalForSlots.__lbSlotsCache = parsed as SlotItemConfig[];
      return globalForSlots.__lbSlotsCache;
    }
  } catch {
    // Belum ada file -> pakai default dari lembaga.ts
  }
  const initial = defaultSlotsFromLembaga();
  globalForSlots.__lbSlotsCache = initial;
  return initial;
}

async function writeSlotsStore(items: SlotItemConfig[]): Promise<void> {
  globalForSlots.__lbSlotsCache = items;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(SLOTS_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Fallback memori jika filesystem read-only
  }
}

function runSerialized<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForSlots.__lbSlotsLock ?? Promise.resolve();
  const next = prev.then(task, task);
  globalForSlots.__lbSlotsLock = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function sortSlots(items: SlotItemConfig[]): SlotItemConfig[] {
  const urutanHari = new Map<string, number>(hariBelajar.map((h, idx) => [h, idx]));
  return [...items].sort((a, b) => {
    const ha = urutanHari.get(a.hari) ?? 99;
    const hb = urutanHari.get(b.hari) ?? 99;
    if (ha !== hb) return ha - hb;
    return a.mulai.localeCompare(b.mulai);
  });
}

export async function listSlotConfigs(): Promise<SlotItemConfig[]> {
  const items = await readSlotsStore();
  return sortSlots(items);
}

export function addSlotConfig(input: Omit<SlotItemConfig, "id">): Promise<SlotItemConfig> {
  return runSerialized(async () => {
    const items = await readSlotsStore();
    const cleanHari = input.hari.trim();
    const cleanMulai = input.mulai.trim();
    const baseId = `${cleanHari}-${cleanMulai}`;
    const idExists = items.some((s) => s.id === baseId);
    const item: SlotItemConfig = {
      ...input,
      hari: cleanHari,
      mulai: cleanMulai,
      selesai: input.selesai.trim(),
      kelas: input.kelas.trim(),
      usia: input.usia.trim(),
      id: idExists ? `${baseId}-${randomUUID().slice(0, 4)}` : baseId,
    };
    await writeSlotsStore(sortSlots([...items, item]));
    return item;
  });
}

export function updateSlotConfig(
  id: string,
  patch: Partial<Omit<SlotItemConfig, "id">>,
): Promise<SlotItemConfig | null> {
  return runSerialized(async () => {
    const items = await readSlotsStore();
    const index = items.findIndex((s) => s.id === id);
    if (index === -1) return null;

    const current = items[index];
    const updated: SlotItemConfig = {
      ...current,
      ...patch,
      id: current.id,
      hari: patch.hari !== undefined ? patch.hari.trim() : current.hari,
      mulai: patch.mulai !== undefined ? patch.mulai.trim() : current.mulai,
      selesai: patch.selesai !== undefined ? patch.selesai.trim() : current.selesai,
      kelas: patch.kelas !== undefined ? patch.kelas.trim() : current.kelas,
      usia: patch.usia !== undefined ? patch.usia.trim() : current.usia,
    };

    const nextItems = [...items];
    nextItems[index] = updated;
    await writeSlotsStore(sortSlots(nextItems));
    return updated;
  });
}

export function deleteSlotConfig(id: string): Promise<SlotItemConfig | null> {
  return runSerialized(async () => {
    const items = await readSlotsStore();
    const target = items.find((s) => s.id === id) ?? null;
    if (!target) return null;
    await writeSlotsStore(items.filter((s) => s.id !== id));
    return target;
  });
}

