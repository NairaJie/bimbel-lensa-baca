// Validasi file gambar unggahan admin berdasarkan magic bytes (bukan nama/MIME dari browser).

export const MAKS_BYTE_GAMBAR = 4 * 1024 * 1024; // 4 MB

export type EkstensiGambar = "jpg" | "png" | "webp";

export function jenisGambar(b: Buffer): EkstensiGambar | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

export type HasilBacaGambar =
  | { ok: true; isi: Buffer; jenis: EkstensiGambar }
  | { ok: false; error: string; status: 400 | 413 };

export function validasiBufferGambar(isi: Buffer): HasilBacaGambar {
  if (isi.length === 0) {
    return { ok: false, error: "Pilih file foto terlebih dahulu.", status: 400 };
  }
  if (isi.length > MAKS_BYTE_GAMBAR) {
    return { ok: false, error: "Ukuran foto maksimal 4 MB. Perkecil dulu fotonya.", status: 413 };
  }
  const jenis = jenisGambar(isi);
  if (!jenis) {
    return { ok: false, error: "Format foto harus JPG, PNG, atau WebP.", status: 400 };
  }
  return { ok: true, isi, jenis };
}
