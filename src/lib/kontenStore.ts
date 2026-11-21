import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { type BiayaKonten, type Foto, type Konten, kontenBawaan, MAKS_BARIS_DAFTAR, MAKS_FOTO } from "@/lib/konten";

// Penyimpanan isi website di file JSON (data/konten.json) dan foto unggahan di data/galeri/.
// Seperti penyimpanan lain, ini bersifat sementara sampai database/storage dipilih.

const DATA_DIR = path.join(process.cwd(), "data");
const FILE_KONTEN = path.join(DATA_DIR, "konten.json");
const DIR_FOTO = path.join(DATA_DIR, "galeri");

const g = globalThis as typeof globalThis & { __lbKonten?: Konten; __lbKontenLock?: Promise<void> };

export const POLA_NAMA_FOTO = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

function serial<T>(tugas: () => Promise<T>): Promise<T> {
  const sebelum = g.__lbKontenLock ?? Promise.resolve();
  const berikut = sebelum.then(tugas, tugas);
  g.__lbKontenLock = berikut.then(
    () => undefined,
    () => undefined,
  );
  return berikut;
}

function bersihBaris(daftar: unknown): string[] | null {
  if (!Array.isArray(daftar)) return null;
  const hasil = daftar
    .map((x) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : ""))
    .filter((x) => x.length > 0);
  return hasil;
}

export async function getKontenConfig(): Promise<Konten> {
  if (g.__lbKonten) return g.__lbKonten;
  const dasar = kontenBawaan();
  try {
    const j = JSON.parse(await readFile(FILE_KONTEN, "utf8")) as Partial<Konten>;
    const fasilitas = bersihBaris(j.fasilitas);
    const bonus = bersihBaris(j.bonus);
    const konten: Konten = {
      biaya: { ...dasar.biaya, ...(j.biaya ?? {}) },
      fasilitas: fasilitas && fasilitas.length > 0 ? fasilitas : dasar.fasilitas,
      bonus: bonus && bonus.length > 0 ? bonus : dasar.bonus,
      galeri: Array.isArray(j.galeri) ? j.galeri.filter((f) => f && typeof f.src === "string").slice(0, MAKS_FOTO) : dasar.galeri,
      diperbarui: typeof j.diperbarui === "string" ? j.diperbarui : dasar.diperbarui,
    };
    g.__lbKonten = konten;
    return konten;
  } catch {
    g.__lbKonten = dasar;
    return dasar;
  }
}

async function tulis(konten: Konten): Promise<Konten> {
  const baru = { ...konten, diperbarui: new Date().toISOString() };
  g.__lbKonten = baru;
  try {
    await mkdir(DATA_DIR, { recursive: true });
    await writeFile(FILE_KONTEN, JSON.stringify(baru, null, 2), "utf8");
  } catch {
    // Jika filesystem read-only, cache memori tetap dipakai selama instance aktif.
  }
  return baru;
}

export function simpanBiaya(input: { sppRupiah: unknown; pendaftaranRupiah: unknown; sppCatatan: unknown }): Promise<Konten> {
  return serial(async () => {
    const sppRupiah = Number(input.sppRupiah);
    const pendaftaranRupiah = Number(input.pendaftaranRupiah);
    const sppCatatan = typeof input.sppCatatan === "string" ? input.sppCatatan.replace(/\s+/g, " ").trim() : "";
    if (!Number.isInteger(sppRupiah) || sppRupiah < 0 || sppRupiah > 10_000_000) throw new Error("SPP harus angka 0 sampai 10.000.000.");
    if (!Number.isInteger(pendaftaranRupiah) || pendaftaranRupiah < 0 || pendaftaranRupiah > 10_000_000) {
      throw new Error("Biaya pendaftaran harus angka 0 sampai 10.000.000.");
    }
    if (sppCatatan.length > 120) throw new Error("Catatan SPP maksimal 120 karakter.");
    const konten = await getKontenConfig();
    const biaya: BiayaKonten = { sppRupiah, pendaftaranRupiah, sppCatatan };
    return tulis({ ...konten, biaya });
  });
}

export function simpanDaftar(bagian: "fasilitas" | "bonus", baris: unknown): Promise<Konten> {
  return serial(async () => {
    const daftar = bersihBaris(baris);
    if (!daftar || daftar.length === 0) throw new Error("Minimal harus ada satu baris.");
    if (daftar.length > MAKS_BARIS_DAFTAR) throw new Error(`Maksimal ${MAKS_BARIS_DAFTAR} baris.`);
    if (daftar.some((b) => b.length < 2 || b.length > 80)) throw new Error("Tiap baris 2 sampai 80 karakter.");
    const konten = await getKontenConfig();
    return tulis({ ...konten, [bagian]: daftar });
  });
}

function bersihKet(teks: unknown): string {
  return typeof teks === "string" ? teks.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "";
}

export function tambahFoto(isi: Buffer, ekstensi: "jpg" | "png" | "webp", keterangan: unknown): Promise<Konten> {
  return serial(async () => {
    const konten = await getKontenConfig();
    if (konten.galeri.length >= MAKS_FOTO) throw new Error(`Foto sudah ${MAKS_FOTO} (maksimal). Hapus salah satu dulu.`);
    const nama = `${randomUUID()}.${ekstensi}`;
    await mkdir(DIR_FOTO, { recursive: true });
    await writeFile(path.join(DIR_FOTO, nama), isi);
    const foto: Foto = { id: randomUUID(), src: `/api/galeri/${nama}`, keterangan: bersihKet(keterangan) || "Suasana belajar" };
    return tulis({ ...konten, galeri: [...konten.galeri, foto] });
  });
}

export function ubahFoto(id: string, patch: { keterangan?: unknown; geser?: unknown }): Promise<Konten> {
  return serial(async () => {
    const konten = await getKontenConfig();
    const i = konten.galeri.findIndex((f) => f.id === id);
    if (i === -1) throw new Error("Foto tidak ditemukan.");
    const galeri = [...konten.galeri];
    if (patch.keterangan !== undefined) {
      const ket = bersihKet(patch.keterangan);
      if (ket.length < 2) throw new Error("Keterangan foto 2 sampai 60 karakter.");
      galeri[i] = { ...galeri[i], keterangan: ket };
    }
    if (patch.geser === -1 || patch.geser === 1) {
      const j = i + patch.geser;
      if (j >= 0 && j < galeri.length) [galeri[i], galeri[j]] = [galeri[j], galeri[i]];
    }
    return tulis({ ...konten, galeri });
  });
}

export function hapusFoto(id: string): Promise<Konten> {
  return serial(async () => {
    const konten = await getKontenConfig();
    const foto = konten.galeri.find((f) => f.id === id);
    if (!foto) throw new Error("Foto tidak ditemukan.");
    if (konten.galeri.length <= 1) throw new Error("Minimal harus ada satu foto di galeri.");
    // Hanya unggahan admin yang dihapus dari disk; foto bawaan di folder public dibiarkan.
    const nama = foto.src.startsWith("/api/galeri/") ? foto.src.slice("/api/galeri/".length) : "";
    if (POLA_NAMA_FOTO.test(nama)) {
      await unlink(path.join(DIR_FOTO, nama)).catch(() => undefined);
    }
    return tulis({ ...konten, galeri: konten.galeri.filter((f) => f.id !== id) });
  });
}

export async function bacaFileFoto(nama: string): Promise<Buffer | null> {
  if (!POLA_NAMA_FOTO.test(nama)) return null;
  try {
    return await readFile(path.join(DIR_FOTO, nama));
  } catch {
    return null;
  }
}
