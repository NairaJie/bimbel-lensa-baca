export const RENTANG_REKAP = ["minggu", "bulan", "kustom"] as const;
export type RentangRekap = (typeof RENTANG_REKAP)[number];

export const PILIHAN_RENTANG_ABSENSI: { nilai: RentangRekap; label: string }[] = [
  { nilai: "minggu", label: "Mingguan" },
  { nilai: "bulan", label: "Bulanan" },
  { nilai: "kustom", label: "Kustom" },
];

export type InfoMinggu = {
  ke: number;
  label: string;
  mulai: string;
  selesai: string;
};

export function hariIniWib(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function mingguKeDariTanggal(iso: string): number {
  const tgl = Number(iso.slice(8, 10));
  if (!Number.isFinite(tgl) || tgl < 1) return 1;
  return Math.min(4, Math.ceil(tgl / 7));
}

export function daftarMingguBulan(ym: string): InfoMinggu[] {
  const m = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  const skrg = hariIniWib();
  const y = m ? Number(m[1]) : Number(skrg.slice(0, 4));
  const b = m ? Number(m[2]) : Number(skrg.slice(5, 7));
  const mm = String(b).padStart(2, "0");
  const akhirBulan = new Date(Date.UTC(y, b, 0)).getUTCDate();
  const namaBulan = new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, b - 1, 1)),
  );
  const batas: [number, number][] = [
    [1, 7],
    [8, 14],
    [15, 21],
    [22, akhirBulan],
  ];
  return batas.map(([awal, akhir], idx) => ({
    ke: idx + 1,
    label: `Minggu ${idx + 1} (${awal}–${akhir} ${namaBulan})`,
    mulai: `${y}-${mm}-${String(awal).padStart(2, "0")}`,
    selesai: `${y}-${mm}-${String(akhir).padStart(2, "0")}`,
  }));
}

export function rentangBawaan(rentang: RentangRekap, hariIni: string): { mulai: string; selesai: string } {
  const ym = hariIni.slice(0, 7);
  if (rentang === "minggu") {
    const minggu = daftarMingguBulan(ym)[mingguKeDariTanggal(hariIni) - 1];
    return { mulai: minggu.mulai, selesai: minggu.selesai };
  }
  const b = batasBulan(ym);
  if (b) return b;
  return { mulai: hariIni, selesai: hariIni };
}

export function batasBulan(ym: string): { mulai: string; selesai: string } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(ym.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const b = Number(m[2]);
  if (b < 1 || b > 12) return null;
  return {
    mulai: `${m[1]}-${m[2]}-01`,
    selesai: new Date(Date.UTC(y, b, 0)).toISOString().slice(0, 10),
  };
}

export function formatHariTanggal(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, d)));
}
