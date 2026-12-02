import { hariBelajarTeks, type JadwalPengajar, type Sesi } from "@/content/lembaga";

export type SesiDenganPengajar = Sesi & { pengajar: string };

// Satu kelas sesi tetap (Senin–Jumat) pada pengajar tertentu. `terisi` diisi manual oleh admin.
export type SlotConfigShape = {
  id: string;
  pengajar: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisi: number;
};

export type JadwalConfig = {
  pengajar: string[];
  sesi: SlotConfigShape[];
  diperbarui: string; // ISO
  // Jumlah anak tercatat di menu Isi Kelas per id sesi. Hanya informasi untuk admin; TIDAK mengubah angka `terisi`
  // yang tampil di website (angka itu dibuka manual oleh admin, mis. setelah daftar tunggu ditawari lebih dulu).
  anakPerSesi?: Record<string, number>;
};

export type RingkasSlot = {
  kosong: number;
  kapasitas: number;
  sesiTerdekat: SesiDenganPengajar | null;
  pengajarAwal: number;
};

export type JadwalPublik = {
  jadwal: JadwalPengajar[];
  ringkasSlot: RingkasSlot;
  diperbarui: string;
};

// Ubah konfigurasi admin menjadi bentuk yang dipakai website (tab pengajar + daftar 5 sesi tetap Senin–Jumat).
export function bangunJadwal(config: JadwalConfig): JadwalPublik {
  const pengajarUnik = [...new Set(config.pengajar)];

  const jadwal: JadwalPengajar[] = pengajarUnik.map((pengajar) => {
    const sesi: Sesi[] = config.sesi
      .filter((s) => s.pengajar === pengajar)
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
    return {
      pengajar,
      sesi,
      kosong: sesi.reduce((n, s) => n + s.kosong, 0),
      kapasitas: sesi.reduce((n, s) => n + s.kapasitas, 0),
    };
  });

  return { jadwal, ringkasSlot: ringkasKan(jadwal), diperbarui: config.diperbarui };
}

export function ringkasKan(jadwal: JadwalPengajar[]): RingkasSlot {
  const semua: SesiDenganPengajar[] = jadwal.flatMap((d) => d.sesi.map((s) => ({ pengajar: d.pengajar, ...s })));
  const pengajarKosong = jadwal.findIndex((d) => d.kosong > 0);
  return {
    kosong: semua.reduce((n, s) => n + s.kosong, 0),
    kapasitas: semua.reduce((n, s) => n + s.kapasitas, 0),
    sesiTerdekat: semua.find((s) => s.kosong > 0) ?? null,
    pengajarAwal: pengajarKosong >= 0 ? pengajarKosong : 0,
  };
}

export function cariSesiDiJadwal(jadwal: JadwalPengajar[], sesiId: string): SesiDenganPengajar | null {
  for (const d of jadwal) {
    const found = d.sesi.find((s) => s.id === sesiId);
    if (found) return { pengajar: d.pengajar, ...found };
  }
  return null;
}

export function formatLabelSesi(sesi: SesiDenganPengajar): string {
  return `${sesi.pengajar} · ${sesi.kelas} (${sesi.mulai}–${sesi.selesai}, ${hariBelajarTeks})`;
}

// Jam mulai unik di seluruh jadwal, untuk ringkasan "Sesi dimulai".
export function jamMulaiUnik(jadwal: JadwalPengajar[]): string[] {
  return [...new Set(jadwal.flatMap((d) => d.sesi.map((s) => s.mulai)))].sort();
}
