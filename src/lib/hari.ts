// Pengaturan umum jadwal belajar tetap Senin – Jumat dan kapasitas maksimal per sesi.
export const HARI_BELAJAR_TEKS = "Senin – Jumat";

export const PENGAJAR_BAWAAN = ["Miss Rina", "Miss Julia", "Miss Niki"] as const;

export function urutPengajar(nama: string, daftar: readonly string[] = PENGAJAR_BAWAAN): number {
  const i = daftar.indexOf(nama);
  return i === -1 ? 99 : i;
}

// Kapasitas maksimal murid per sesi (spanduk lembaga: 6 anak).
export const KAPASITAS_MAKS = 6;
