import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type StatusPendaftar = "menunggu" | "dikonfirmasi";

export type Pendaftar = {
  id: string;
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
  status: StatusPendaftar;
  catatanKonfirmasi?: string;
  dibuatPada: string;
  dikonfirmasiPada?: string;
};

export type NewPendaftarInput = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "pendaftar.json");

const globalForStore = globalThis as typeof globalThis & {
  __lbPendaftarCache?: Pendaftar[];
  __lbPendaftarLock?: Promise<void>;
};

async function readStore(): Promise<Pendaftar[]> {
  if (globalForStore.__lbPendaftarCache) {
    return globalForStore.__lbPendaftarCache;
  }
  try {
    const raw = await readFile(DATA_FILE, "utf8");
    const parsed = JSON.parse(raw);
    const items = Array.isArray(parsed) ? (parsed as Pendaftar[]) : [];
    globalForStore.__lbPendaftarCache = items;
    return items;
  } catch {
    globalForStore.__lbPendaftarCache = [];
    return [];
  }
}

async function writeStore(items: Pendaftar[]): Promise<void> {
  globalForStore.__lbPendaftarCache = items;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
  } catch {
    // Jika filesystem read-only, cache memori tetap menyimpan selama instance aktif.
  }
}

function runSerialized<T>(task: () => Promise<T>): Promise<T> {
  const prev = globalForStore.__lbPendaftarLock ?? Promise.resolve();
  const next = prev.then(task, task);
  globalForStore.__lbPendaftarLock = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

function normalizePhone(nilai: string): string {
  const digit = nilai.replace(/\D/g, "");
  if (digit.startsWith("62")) return `0${digit.slice(2)}`;
  return digit;
}

export async function listPendaftar(): Promise<Pendaftar[]> {
  const items = await readStore();
  return [...items].sort((a, b) => b.dibuatPada.localeCompare(a.dibuatPada));
}

export async function getPendaftarById(id: string): Promise<Pendaftar | null> {
  const items = await readStore();
  return items.find((item) => item.id === id) ?? null;
}

export async function findDuplicatePendaftar(
  namaAnak: string,
  tanggalLahir: string,
  noHp: string,
): Promise<Pendaftar | null> {
  const items = await readStore();
  const targetNama = namaAnak.trim().toLowerCase();
  const targetHp = normalizePhone(noHp);
  const batas24Jam = Date.now() - 24 * 60 * 60 * 1000;

  return (
    items.find((item) => {
      const sameIdentity =
        item.namaAnak.trim().toLowerCase() === targetNama &&
        item.tanggalLahir === tanggalLahir &&
        normalizePhone(item.noHp) === targetHp;
      if (!sameIdentity) return false;
      if (item.status === "menunggu") return true;
      const waktu = new Date(item.dibuatPada).getTime();
      return Number.isFinite(waktu) && waktu > batas24Jam;
    }) ?? null
  );
}

export function addPendaftar(input: NewPendaftarInput): Promise<Pendaftar> {
  return runSerialized(async () => {
    const items = await readStore();
    const item: Pendaftar = {
      id: randomUUID(),
      ...input,
      status: "menunggu",
      dibuatPada: new Date().toISOString(),
    };
    await writeStore([item, ...items]);
    return item;
  });
}

export function updatePendaftar(
  id: string,
  patch: { status?: StatusPendaftar; sesiId?: string; sesiLabel?: string; catatanKonfirmasi?: string },
): Promise<Pendaftar | null> {
  return runSerialized(async () => {
    const items = await readStore();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = items[index];
    const nextStatus = patch.status ?? current.status;
    const updated: Pendaftar = {
      ...current,
      sesiId: patch.sesiId ?? current.sesiId,
      sesiLabel: patch.sesiLabel ?? current.sesiLabel,
      status: nextStatus,
      catatanKonfirmasi:
        patch.catatanKonfirmasi !== undefined
          ? patch.catatanKonfirmasi || undefined
          : nextStatus === "menunggu"
            ? undefined
            : current.catatanKonfirmasi,
      dikonfirmasiPada:
        patch.status !== undefined
          ? nextStatus === "dikonfirmasi"
            ? new Date().toISOString()
            : undefined
          : current.dikonfirmasiPada,
    };

    const nextItems = [...items];
    nextItems[index] = updated;
    await writeStore(nextItems);
    return updated;
  });
}

export function deletePendaftar(id: string): Promise<Pendaftar | null> {
  return runSerialized(async () => {
    const items = await readStore();
    const target = items.find((item) => item.id === id) ?? null;
    if (!target) return null;
    const nextItems = items.filter((item) => item.id !== id);
    await writeStore(nextItems);
    return target;
  });
}
