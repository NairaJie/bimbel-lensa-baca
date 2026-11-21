import type { JadwalHari, Sesi } from "@/content/lembaga";
import { urutHari } from "@/lib/hari";

export type SesiDenganHari = Sesi & { hari: string };

// Satu sesi pada konfigurasi jadwal yang disimpan admin. `terisi` diisi manual oleh admin.
export type SlotConfigShape = {
  id: string;
  hari: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisi: number;
};

export type JadwalConfig = {
  hari: string[];
  sesi: SlotConfigShape[];
  diperbarui: string; // ISO
};

export type RingkasSlot = {
  kosong: number;
  kapasitas: number;
  sesiTerdekat: SesiDenganHari | null;
  hariAwal: number;
};

export type JadwalPublik = {
  jadwal: JadwalHari[];
  ringkasSlot: RingkasSlot;
  diperbarui: string;
};

// Ubah konfigurasi admin menjadi bentuk yang dipakai website (tab hari + daftar sesi).
export function bangunJadwal(config: JadwalConfig): JadwalPublik {
  const hariUrut = [...new Set(config.hari)].sort((a, b) => urutHari(a) - urutHari(b));

  const jadwal: JadwalHari[] = hariUrut.map((hari) => {
    const sesi: Sesi[] = config.sesi
      .filter((s) => s.hari === hari)
      .sort((a, b) => a.mulai.localeCompare(b.mulai))
      .map((s) => {
        const terisi = Math.min(s.kapasitas, Math.max(0, s.terisi));
        return {
          id: s.id,
          mulai: s.mulai,
          selesai: s.selesai,
          kelasId: "pemula",
          kelas: s.kelas,
          usia: s.usia,
          kapasitas: s.kapasitas,
          terisi,
          kosong: s.kapasitas - terisi,
        };
      });
    return { hari, sesi, kosong: sesi.reduce((n, s) => n + s.kosong, 0) };
  });

  return { jadwal, ringkasSlot: ringkasKan(jadwal), diperbarui: config.diperbarui };
}

export function ringkasKan(jadwal: JadwalHari[]): RingkasSlot {
  const semua: SesiDenganHari[] = jadwal.flatMap((d) => d.sesi.map((s) => ({ hari: d.hari, ...s })));
  const hariKosong = jadwal.findIndex((d) => d.kosong > 0);
  return {
    kosong: semua.reduce((n, s) => n + s.kosong, 0),
    kapasitas: semua.reduce((n, s) => n + s.kapasitas, 0),
    sesiTerdekat: semua.find((s) => s.kosong > 0) ?? null,
    hariAwal: hariKosong >= 0 ? hariKosong : 0,
  };
}

export function cariSesiDiJadwal(jadwal: JadwalHari[], sesiId: string): SesiDenganHari | null {
  for (const d of jadwal) {
    const found = d.sesi.find((s) => s.id === sesiId);
    if (found) return { hari: d.hari, ...found };
  }
  return null;
}

export function formatLabelSesi(sesi: SesiDenganHari): string {
  return `${sesi.hari}, ${sesi.mulai}–${sesi.selesai} (${sesi.kelas})`;
}

// Jam mulai unik di seluruh jadwal, untuk ringkasan "Sesi dimulai".
export function jamMulaiUnik(jadwal: JadwalHari[]): string[] {
  return [...new Set(jadwal.flatMap((d) => d.sesi.map((s) => s.mulai)))].sort();
}
