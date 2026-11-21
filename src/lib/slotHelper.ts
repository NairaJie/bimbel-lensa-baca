import { hariBelajar, jadwal as baseJadwal, type JadwalHari, type Sesi } from "@/content/lembaga";

export type SesiDenganHari = Sesi & { hari: string; terisiDasar?: number };

export type SlotConfigShape = {
  id: string;
  hari: string;
  mulai: string;
  selesai: string;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisiDasar: number;
};

export function jadwalToConfigs(jadwal: JadwalHari[]): SlotConfigShape[] {
  return jadwal.flatMap((d) =>
    d.sesi.map((s) => ({
      id: s.id,
      hari: d.hari,
      mulai: s.mulai,
      selesai: s.selesai,
      kelas: s.kelas,
      usia: s.usia,
      kapasitas: s.kapasitas,
      terisiDasar: s.terisi,
    })),
  );
}

export function hitungJadwalDenganTerisi(
  confirmedRecords: { sesiId?: string; status: string }[],
  slotConfigs?: SlotConfigShape[],
): {
  jadwal: JadwalHari[];
  ringkasSlot: {
    kosong: number;
    kapasitas: number;
    sesiTerdekat: SesiDenganHari | null;
    hariAwal: number;
  };
} {
  const tambahanPerSesi = new Map<string, number>();
  for (const r of confirmedRecords) {
    if (r.status === "dikonfirmasi" && r.sesiId) {
      tambahanPerSesi.set(r.sesiId, (tambahanPerSesi.get(r.sesiId) ?? 0) + 1);
    }
  }

  const sumber = slotConfigs && slotConfigs.length > 0 ? slotConfigs : jadwalToConfigs(baseJadwal);

  const perHari = new Map<string, Sesi[]>();
  for (const h of hariBelajar) {
    perHari.set(h, []);
  }

  for (const cfg of sumber) {
    const tambahan = tambahanPerSesi.get(cfg.id) ?? 0;
    const terisi = Math.min(cfg.kapasitas, cfg.terisiDasar + tambahan);
    const kosong = Math.max(0, cfg.kapasitas - terisi);
    const sesiObj: Sesi = {
      id: cfg.id,
      mulai: cfg.mulai,
      selesai: cfg.selesai,
      kelasId: "pemula",
      kelas: cfg.kelas,
      usia: cfg.usia,
      kapasitas: cfg.kapasitas,
      terisi,
      kosong,
    };
    const arr = perHari.get(cfg.hari) ?? [];
    arr.push(sesiObj);
    perHari.set(cfg.hari, arr);
  }

  const jadwal: JadwalHari[] = Array.from(perHari.entries()).map(([hari, sesiList]) => {
    const urut = [...sesiList].sort((a, b) => a.mulai.localeCompare(b.mulai));
    return {
      hari,
      sesi: urut,
      kosong: urut.reduce((n, item) => n + item.kosong, 0),
    };
  });

  const semuaSesi: SesiDenganHari[] = jadwal.flatMap((d) => d.sesi.map((s) => ({ hari: d.hari, ...s })));
  const hariKosongPertama = jadwal.findIndex((d) => d.kosong > 0);

  return {
    jadwal,
    ringkasSlot: {
      kosong: semuaSesi.reduce((n, s) => n + s.kosong, 0),
      kapasitas: semuaSesi.reduce((n, s) => n + s.kapasitas, 0),
      sesiTerdekat: semuaSesi.find((s) => s.kosong > 0) ?? null,
      hariAwal: hariKosongPertama >= 0 ? hariKosongPertama : 0,
    },
  };
}

export function cariSesiDiJadwal(jadwal: JadwalHari[], sesiId: string): SesiDenganHari | null {
  for (const d of jadwal) {
    const found = d.sesi.find((s) => s.id === sesiId);
    if (found) {
      return { hari: d.hari, ...found };
    }
  }
  return null;
}

export function formatLabelSesi(sesi: SesiDenganHari): string {
  return `${sesi.hari}, ${sesi.mulai}–${sesi.selesai} (${sesi.kelas})`;
}
