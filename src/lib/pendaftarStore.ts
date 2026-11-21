import { randomInt, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { type Hubungan, hubunganValid, type StatusPendaftar, statusValid } from "@/lib/statusPendaftar";

export type { Hubungan, StatusPendaftar } from "@/lib/statusPendaftar";

export type Sumber = "form" | "manual";

export type Pendaftar = {
  id: string;
  kode: string; // kode pendaftaran acak untuk orang tua
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hubungan?: Hubungan;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
  status: StatusPendaftar;
  sumber: Sumber; // dari formulir online atau diinput manual oleh admin
  catatanAdmin?: string;
  persetujuanPada: string;
  dibuatPada: string;
  diubahPada?: string;
};

export type NewPendaftarInput = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hubungan: Hubungan;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
  status: StatusPendaftar;
  sumber: Sumber;
  catatanAdmin?: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "pendaftar.json");

// 8 karakter, tanpa huruf/angka yang mirip (0/O, 1/I/L).
const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function buatKode(): string {
  let kode = "";
  for (let i = 0; i < 8; i++) kode += ALFABET_KODE[randomInt(ALFABET_KODE.length)];
  return kode;
}

function kodeUnik(items: { kode: string }[]): string {
  for (let i = 0; i < 50; i++) {
    const kode = buatKode();
    if (!items.some((it) => it.kode === kode)) return kode;
  }
  throw new Error("Gagal membuat kode pendaftaran unik.");
}

const globalForStore = globalThis as typeof globalThis & {
  __lbPendaftarCache?: Pendaftar[];
  __lbPendaftarLock?: Promise<void>;
};

type RekamanLama = Partial<Pendaftar> & { status?: string; catatanKonfirmasi?: string };

// Data dari versi lama (status "dikonfirmasi", tanpa kode) dirapikan saat dibaca.
function normalisasi(mentah: RekamanLama[]): Pendaftar[] {
  const hasil: Pendaftar[] = [];
  for (const r of mentah) {
    const status: StatusPendaftar = statusValid(r.status) ? r.status : r.status === "dikonfirmasi" ? "diterima" : "menunggu";
    hasil.push({
      id: r.id ?? randomUUID(),
      kode: r.kode && /^[A-Z0-9]{8}$/.test(r.kode) ? r.kode : kodeUnik([...hasil]),
      namaAnak: r.namaAnak ?? "",
      tempatLahir: r.tempatLahir ?? "",
      tanggalLahir: r.tanggalLahir ?? "",
      namaOrtu: r.namaOrtu ?? "",
      hubungan: hubunganValid(r.hubungan) ? r.hubungan : undefined,
      alamat: r.alamat ?? "",
      noHp: r.noHp ?? "",
      sesiId: r.sesiId ?? "",
      sesiLabel: r.sesiLabel ?? "",
      status,
      sumber: r.sumber === "manual" ? "manual" : "form",
      catatanAdmin: r.catatanAdmin ?? r.catatanKonfirmasi,
      persetujuanPada: r.persetujuanPada ?? r.dibuatPada ?? new Date().toISOString(),
      dibuatPada: r.dibuatPada ?? new Date().toISOString(),
      diubahPada: r.diubahPada,
    });
  }
  return hasil;
}

async function readStore(): Promise<Pendaftar[]> {
  const cache = globalForStore.__lbPendaftarCache;
  if (cache) {
    // Cache dari versi kode sebelumnya (mis. saat hot reload) mungkin belum punya kode/status baru.
    if (cache.some((it) => !it.kode || !it.sumber)) {
      globalForStore.__lbPendaftarCache = normalisasi(cache as RekamanLama[]);
      await writeStore(globalForStore.__lbPendaftarCache);
    }
    return globalForStore.__lbPendaftarCache!;
  }
  try {
    const parsed = JSON.parse(await readFile(DATA_FILE, "utf8"));
    const items = Array.isArray(parsed) ? normalisasi(parsed as RekamanLama[]) : [];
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

function serial<T>(task: () => Promise<T>): Promise<T> {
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

const JENDELA_DUPLIKAT_MS = 30 * 24 * 60 * 60 * 1000; // 30 hari

// Duplikat = nama anak + tanggal lahir + nomor HP yang sama dalam waktu dekat (selama belum ditolak/dibatalkan).
export async function findDuplicatePendaftar(
  namaAnak: string,
  tanggalLahir: string,
  noHp: string,
): Promise<Pendaftar | null> {
  const items = await readStore();
  const targetNama = namaAnak.trim().toLowerCase();
  const targetHp = normalizePhone(noHp);
  const batas = Date.now() - JENDELA_DUPLIKAT_MS;

  return (
    items.find((item) => {
      if (item.status === "ditolak" || item.status === "dibatalkan") return false;
      const sama =
        item.namaAnak.trim().toLowerCase() === targetNama &&
        item.tanggalLahir === tanggalLahir &&
        normalizePhone(item.noHp) === targetHp;
      if (!sama) return false;
      const waktu = new Date(item.dibuatPada).getTime();
      return Number.isFinite(waktu) && waktu > batas;
    }) ?? null
  );
}

export function addPendaftar(input: NewPendaftarInput): Promise<Pendaftar> {
  return serial(async () => {
    const items = await readStore();
    const sekarang = new Date().toISOString();
    const item: Pendaftar = {
      id: randomUUID(),
      kode: kodeUnik(items),
      ...input,
      persetujuanPada: sekarang,
      dibuatPada: sekarang,
    };
    await writeStore([item, ...items]);
    return item;
  });
}

export function updatePendaftar(
  id: string,
  patch: { status?: StatusPendaftar; sesiId?: string; sesiLabel?: string; catatanAdmin?: string },
): Promise<Pendaftar | null> {
  return serial(async () => {
    const items = await readStore();
    const index = items.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const current = items[index];
    const updated: Pendaftar = {
      ...current,
      sesiId: patch.sesiId ?? current.sesiId,
      sesiLabel: patch.sesiLabel ?? current.sesiLabel,
      status: patch.status ?? current.status,
      catatanAdmin: patch.catatanAdmin !== undefined ? patch.catatanAdmin || undefined : current.catatanAdmin,
      diubahPada: new Date().toISOString(),
    };

    const nextItems = [...items];
    nextItems[index] = updated;
    await writeStore(nextItems);
    return updated;
  });
}

export function deletePendaftar(id: string): Promise<Pendaftar | null> {
  return serial(async () => {
    const items = await readStore();
    const target = items.find((item) => item.id === id) ?? null;
    if (!target) return null;
    await writeStore(items.filter((item) => item.id !== id));
    return target;
  });
}
