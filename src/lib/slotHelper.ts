import { hariBelajarTeks, type JadwalPengajar, type Sesi } from "@/content/lembaga";

export type SesiDenganPengajar = Sesi & { pengajar: string };

// Satu kelas sesi tetap (Senin–Jumat) pada pengajar tertentu.
// `terisi` tidak lagi diisi admin (UC-U04, T11): angka slot dihitung dari anak aktif di Data Siswa. Kolomnya tetap ada
// di dokumen lama dan hanya dipakai sebagai cadangan bila jumlah anak gagal dihitung. `tutup` = pendaftaran sesi ditutup manual.
export type SlotConfigShape = {
  id: string;
  pengajar: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisi: number;
  tutup?: boolean;
  // Id di tabel pengajar (T12). `pengajar` (nama) selalu diisi ulang dari tabel saat dibaca, jadi ganti nama cukup di satu tempat.
  pengajarId?: string;
};

export type JadwalConfig = {
  pengajar: string[];
  // Pengajar beserta id-nya, urut seperti `pengajar`. Diisi server saat dibaca, tidak disimpan di dokumen.
  pengajarData?: { id: string; nama: string }[];
  sesi: SlotConfigShape[];
  diperbarui: string; // ISO
  // Jumlah anak aktif dan pendaftar daftar tunggu per id sesi, dihitung server saat jadwal dibaca.
  anakPerSesi?: Record<string, number>;
  tungguPerSesi?: Record<string, number>;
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

// Hitung kursi satu sesi (UC-U04):
// - anak  = anak aktif di sesi itu (Data Siswa);
// - tunggu = pendaftar di daftar tunggu sesi itu;
// - kosong = kursi yang dibuka untuk pendaftar baru = kapasitas − anak − tunggu (kursi lepas disimpan dulu untuk daftar tunggu),
//   0 bila pendaftaran sesi ditutup. [KEPUTUSAN 20 Des]
export function hitungKursi(s: SlotConfigShape, config: Pick<JadwalConfig, "anakPerSesi" | "tungguPerSesi">) {
  const anak = config.anakPerSesi ? (config.anakPerSesi[s.id] ?? 0) : Math.max(0, s.terisi);
  const tunggu = config.tungguPerSesi?.[s.id] ?? 0;
  const longgar = Math.max(0, s.kapasitas - anak);
  const kosong = s.tutup ? 0 : Math.max(0, longgar - tunggu);
  return { anak, tunggu, longgar, kosong, tutup: Boolean(s.tutup) };
}

// Ubah konfigurasi admin menjadi bentuk yang dipakai website (tab pengajar + daftar 5 sesi tetap Senin–Jumat).
export function bangunJadwal(config: JadwalConfig): JadwalPublik {
  const pengajarUnik = [...new Set(config.pengajar)];

  const jadwal: JadwalPengajar[] = pengajarUnik.map((pengajar) => {
    const sesi: Sesi[] = config.sesi
      .filter((s) => s.pengajar === pengajar)
      .sort((a, b) => a.mulai.localeCompare(b.mulai))
      .map((s) => {
        // Di website, kursi yang tidak dibuka (dipakai anak, disimpan untuk daftar tunggu, atau sesi ditutup) tampil terisi.
        const { kosong } = hitungKursi(s, config);
        const terisi = s.kapasitas - kosong;
        return {
          id: s.id,
          mulai: s.mulai,
          selesai: s.selesai,
          kelasId: "pemula",
          kelas: s.kelas,
          usia: s.usia,
          kapasitas: s.kapasitas,
          terisi,
          kosong,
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
