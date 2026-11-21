// Nama hari yang boleh dipakai di jadwal. Urutan di sini menentukan urutan tab di website.
export const HARI_MINGGU = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;

export type NamaHari = (typeof HARI_MINGGU)[number];

export function hariValid(nilai: string): nilai is NamaHari {
  return (HARI_MINGGU as readonly string[]).includes(nilai);
}

export function urutHari(hari: string): number {
  const i = (HARI_MINGGU as readonly string[]).indexOf(hari);
  return i === -1 ? 99 : i;
}

// Kapasitas maksimal murid per sesi (spanduk lembaga: 6 anak).
export const KAPASITAS_MAKS = 6;
