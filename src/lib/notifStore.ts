import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type JenisNotifikasi =
  | "pendaftar_baru"
  | "daftar_tunggu"
  | "dikonfirmasi"
  | "status"
  | "dibatalkan"
  | "slot_penuh"
  | "dihapus";

export type NotifikasiAdmin = {
  id: string;
  jenis: JenisNotifikasi;
  judul: string;
  pesan: string;
  pendaftarId?: string;
  dibaca: boolean;
  dibuatPada: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const NOTIF_FILE = path.join(DATA_DIR, "notifikasi.json");
const MAX_NOTIF = 60;

const globalForNotif = globalThis as typeof globalThis & {
  __lbNotifCache?: NotifikasiAdmin[];
  __lbNotifLock?: Promise<void>;
};

async function readNotifs(): Promise<NotifikasiAdmin[]> {
  if (globalForNotif.__lbNotifCache) {
    return globalForNotif.__lbNotifCache;
  }
  try {
    const raw = await readFile(NOTIF_FILE, "utf8");
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? (parsed as NotifikasiAdmin[]) : [];
    globalForNotif.__lbNotifCache = items;
    return items;
  } catch {
    globalForNotif.__lbNotifCache = [];
    return [];
  }
}

async function writeNotifs(items: NotifikasiAdmin[]): Promise<void> {
  const trimmed = items.slice(0, MAX_NOTIF);
  globalForNotif.__lbNotifCache = trimmed;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(NOTIF_FILE, JSON.stringify(trimmed, null, 2), "utf8");
  } catch {
    // Fallback memori jika filesystem read-only
  }
}

function runSerialized<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForNotif.__lbNotifLock ?? Promise.resolve();
  const next = prev.then(task, task);
  globalForNotif.__lbNotifLock = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function listNotifikasi(): Promise<NotifikasiAdmin[]> {
  const items = await readNotifs();
  return [...items].sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
}

export function addNotifikasi(input: {
  jenis: JenisNotifikasi;
  judul: string;
  pesan: string;
  pendaftarId?: string;
}): Promise<NotifikasiAdmin> {
  return runSerialized(async () => {
    const items = await readNotifs();
    const item: NotifikasiAdmin = {
      id: randomUUID(),
      ...input,
      dibaca: false,
      dibuatPada: new Date().toISOString(),
    };
    await writeNotifs([item, ...items]);
    return item;
  });
}

export function markAllNotifikasiRead(): Promise<NotifikasiAdmin[]> {
  return runSerialized(async () => {
    const items = await readNotifs();
    const updated = items.map((n) => (n.dibaca ? n : { ...n, dibaca: true }));
    await writeNotifs(updated);
    return updated;
  });
}

export function markNotifikasiRead(id: string): Promise<NotifikasiAdmin[]> {
  return runSerialized(async () => {
    const items = await readNotifs();
    const updated = items.map((n) => (n.id === id ? { ...n, dibaca: true } : n));
    await writeNotifs(updated);
    return updated;
  });
}

