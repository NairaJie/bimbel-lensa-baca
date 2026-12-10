// Perhitungan perkembangan dari snapshot rapot terbit (tanpa akses database, dipakai server dan klien).
// - grafik: jumlah tercapai per periode (UC-M03)
// - linimasa: kapan tiap kemampuan pertama kali tercapai (UC-M03, UC-L03)

export type SnapshotRingkas = {
  periode: { nama: string; mulai: string; selesai: string };
  indikator: { id: string; judul: string; kelompok: string | null; status: "tercapai" | "belum_tercapai" | "belum_dinilai" }[];
  ringkas: { tercapai: number; total: number };
};

export type TitikGrafik = { periode: string; mulai: string; tercapai: number; total: number };
export type ItemLinimasa = { id: string; judul: string; kelompok: string | null; sejak: string | null };

// `daftar` diurutkan dari periode paling awal.
export function titikGrafik(daftar: SnapshotRingkas[]): TitikGrafik[] {
  return daftar.map((s) => ({ periode: s.periode.nama, mulai: s.periode.mulai, tercapai: s.ringkas.tercapai, total: s.ringkas.total }));
}

// Linimasa memakai daftar indikator dari rapot terbaru; `sejak` = periode pertama kemampuan itu tercapai (null = belum).
export function linimasa(daftar: SnapshotRingkas[]): ItemLinimasa[] {
  const terbaru = daftar[daftar.length - 1];
  if (!terbaru) return [];
  const sejak = new Map<string, string>();
  for (const s of daftar) {
    for (const n of s.indikator) {
      if (n.status === "tercapai" && !sejak.has(n.id)) sejak.set(n.id, s.periode.nama);
    }
  }
  return terbaru.indikator.map((n) => ({ id: n.id, judul: n.judul, kelompok: n.kelompok, sejak: sejak.get(n.id) ?? null }));
}
