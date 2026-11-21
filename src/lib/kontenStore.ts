import { randomUUID } from "node:crypto";
import { bacaDokumen, sql, ubahDokumen } from "@/lib/db";
import { type BiayaKonten, type Foto, type Konten, kontenBawaan, MAKS_BARIS_DAFTAR, MAKS_FOTO } from "@/lib/konten";

// Isi website (biaya, fasilitas, bonus, daftar foto) disimpan sebagai dokumen di app_settings,
// dan file foto unggahan di tabel galeri_foto.

const KUNCI = "konten";

export const POLA_NAMA_FOTO = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

function bersihBaris(daftar: unknown): string[] | null {
  if (!Array.isArray(daftar)) return null;
  return daftar
    .map((x) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : ""))
    .filter((x) => x.length > 0);
}

// Gabungkan dokumen tersimpan dengan nilai bawaan, supaya data yang kurang lengkap tetap aman.
function gabung(j: Partial<Konten> | null): Konten {
  const dasar = kontenBawaan();
  if (!j) return dasar;
  const fasilitas = bersihBaris(j.fasilitas);
  const bonus = bersihBaris(j.bonus);
  return {
    biaya: { ...dasar.biaya, ...(j.biaya ?? {}) },
    fasilitas: fasilitas && fasilitas.length > 0 ? fasilitas : dasar.fasilitas,
    bonus: bonus && bonus.length > 0 ? bonus : dasar.bonus,
    galeri: Array.isArray(j.galeri) ? j.galeri.filter((f) => f && typeof f.src === "string").slice(0, MAKS_FOTO) : dasar.galeri,
    diperbarui: typeof j.diperbarui === "string" ? j.diperbarui : dasar.diperbarui,
  };
}

// Baca isi website. Jika database belum siap, pakai nilai bawaan supaya website tetap tampil.
export async function getKontenConfig(): Promise<Konten> {
  try {
    return gabung(await bacaDokumen<Partial<Konten>>(KUNCI));
  } catch (e) {
    console.error("Gagal membaca konten dari database:", e instanceof Error ? e.message : e);
    return kontenBawaan();
  }
}

function ubah(fn: (konten: Konten, tx: Parameters<Parameters<typeof ubahDokumen<Konten>>[2]>[1]) => Konten | Promise<Konten>): Promise<Konten> {
  return ubahDokumen<Konten>(KUNCI, kontenBawaan, async (nilai, tx) => {
    const baru = await fn(gabung(nilai), tx);
    return { ...baru, diperbarui: new Date().toISOString() };
  });
}

export function simpanBiaya(input: { sppRupiah: unknown; pendaftaranRupiah: unknown; sppCatatan: unknown }): Promise<Konten> {
  const sppRupiah = Number(input.sppRupiah);
  const pendaftaranRupiah = Number(input.pendaftaranRupiah);
  const sppCatatan = typeof input.sppCatatan === "string" ? input.sppCatatan.replace(/\s+/g, " ").trim() : "";
  if (!Number.isInteger(sppRupiah) || sppRupiah < 0 || sppRupiah > 10_000_000) {
    return Promise.reject(new Error("SPP harus angka 0 sampai 10.000.000."));
  }
  if (!Number.isInteger(pendaftaranRupiah) || pendaftaranRupiah < 0 || pendaftaranRupiah > 10_000_000) {
    return Promise.reject(new Error("Biaya pendaftaran harus angka 0 sampai 10.000.000."));
  }
  if (sppCatatan.length > 120) return Promise.reject(new Error("Catatan SPP maksimal 120 karakter."));
  const biaya: BiayaKonten = { sppRupiah, pendaftaranRupiah, sppCatatan };
  return ubah((konten) => ({ ...konten, biaya }));
}

export function simpanDaftar(bagian: "fasilitas" | "bonus", baris: unknown): Promise<Konten> {
  const daftar = bersihBaris(baris);
  if (!daftar || daftar.length === 0) return Promise.reject(new Error("Minimal harus ada satu baris."));
  if (daftar.length > MAKS_BARIS_DAFTAR) return Promise.reject(new Error(`Maksimal ${MAKS_BARIS_DAFTAR} baris.`));
  if (daftar.some((b) => b.length < 2 || b.length > 80)) return Promise.reject(new Error("Tiap baris 2 sampai 80 karakter."));
  return ubah((konten) => ({ ...konten, [bagian]: daftar }));
}

function bersihKet(teks: unknown): string {
  return typeof teks === "string" ? teks.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) : "";
}

const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export function tambahFoto(isi: Buffer, ekstensi: "jpg" | "png" | "webp", keterangan: unknown): Promise<Konten> {
  return ubah(async (konten, tx) => {
    if (konten.galeri.length >= MAKS_FOTO) throw new Error(`Foto sudah ${MAKS_FOTO} (maksimal). Hapus salah satu dulu.`);
    const nama = `${randomUUID()}.${ekstensi}`;
    await tx.unsafe(`insert into galeri_foto (file, tipe, isi) values ($1, $2, $3)`, [nama, MIME[ekstensi], isi]);
    const foto: Foto = { id: randomUUID(), src: `/api/galeri/${nama}`, keterangan: bersihKet(keterangan) || "Suasana belajar" };
    return { ...konten, galeri: [...konten.galeri, foto] };
  });
}

export function ubahFoto(id: string, patch: { keterangan?: unknown; geser?: unknown }): Promise<Konten> {
  return ubah((konten) => {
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
    return { ...konten, galeri };
  });
}

export function hapusFoto(id: string): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const foto = konten.galeri.find((f) => f.id === id);
    if (!foto) throw new Error("Foto tidak ditemukan.");
    if (konten.galeri.length <= 1) throw new Error("Minimal harus ada satu foto di galeri.");
    // Hanya unggahan admin yang dihapus dari database; foto bawaan di folder public dibiarkan.
    const nama = foto.src.startsWith("/api/galeri/") ? foto.src.slice("/api/galeri/".length) : "";
    if (POLA_NAMA_FOTO.test(nama)) await tx.unsafe(`delete from galeri_foto where file = $1`, [nama]);
    return { ...konten, galeri: konten.galeri.filter((f) => f.id !== id) };
  });
}

export async function bacaFileFoto(nama: string): Promise<{ isi: Buffer; tipe: string } | null> {
  if (!POLA_NAMA_FOTO.test(nama)) return null;
  const rows = await sql().unsafe<{ isi: Buffer; tipe: string }[]>(`select isi, tipe from galeri_foto where file = $1`, [nama]);
  return rows[0] ? { isi: Buffer.from(rows[0].isi), tipe: rows[0].tipe } : null;
}
