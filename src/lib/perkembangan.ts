// Perhitungan perkembangan dari snapshot rapot terbit (tanpa akses database, dipakai server dan klien).
// - grafik: jumlah tercapai per periode (UC-M03)
// - linimasa: kapan tiap kemampuan pertama kali tercapai (UC-M03, UC-L03)
// - ringkasTerbaru: capaian per aspek (kelompok indikator) dan status semua kemampuan di rapot terbaru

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

export type AspekCapaian = { nama: string; tercapai: number; total: number };
export type RingkasTerbaru = {
  periode: string;
  total: number;
  tercapai: number;
  belum: number;
  belumDinilai: number;
  aspek: AspekCapaian[];
};

// Kelompok mengikuti urutan indikator; indikator tanpa kelompok masuk "Lainnya" (paling akhir). RAPOT_SPEC bagian 4.
export function ringkasTerbaru(daftar: SnapshotRingkas[]): RingkasTerbaru | null {
  const s = daftar[daftar.length - 1];
  if (!s) return null;
  const per = new Map<string, AspekCapaian>();
  let tercapai = 0;
  let belum = 0;
  let belumDinilai = 0;
  for (const n of s.indikator) {
    const nama = n.kelompok?.trim() || "Lainnya";
    const a = per.get(nama) ?? { nama, tercapai: 0, total: 0 };
    a.total++;
    if (n.status === "tercapai") {
      a.tercapai++;
      tercapai++;
    } else if (n.status === "belum_tercapai") belum++;
    else belumDinilai++;
    per.set(nama, a);
  }
  const aspek = [...per.values()].sort((x, y) => Number(x.nama === "Lainnya") - Number(y.nama === "Lainnya"));
  return { periode: s.periode.nama, total: s.indikator.length, tercapai, belum, belumDinilai, aspek };
}
