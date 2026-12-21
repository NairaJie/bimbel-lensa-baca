import { sekarangWib, tambahHari } from "@/lib/konsultasi";

// Aturan tagihan SPP yang dipakai server dan tampilan (UC-B). Bulan ditulis "YYYY-MM".

// "bebas" (Dibebaskan) dihapus 21 Des 2026; nilai itu masih diizinkan check constraint lama di database tapi tidak dipakai lagi.
export type StatusTagihan = "belum" | "menunggu" | "lunas";
export type MetodeBayar = "cash" | "qris" | "transfer";
export const METODE: MetodeBayar[] = ["cash", "qris", "transfer"];
export const LABEL_METODE: Record<MetodeBayar, string> = { cash: "Cash", qris: "QRIS", transfer: "Transfer" };

export const HARI_PENGINGAT = 7; // tagihan muncul dan orang tua diingatkan sekian hari sebelum jatuh tempo
export const MAKS_BYTE_BUKTI = 2 * 1024 * 1024;

export type Rekening = { bank: string; nomor: string; atasNama: string };
export type PengaturanSpp = {
  tanggal: number; // tanggal jatuh tempo tiap bulan, 1–28
  mulai: string | null; // bulan pertama yang ditagih; null = penagihan belum dijalankan
  terbitTerakhir: string | null; // bulan terakhir yang tagihannya sudah dibuat
  rekening: Rekening | null;
};
export const pengaturanBawaan = (): PengaturanSpp => ({ tanggal: 10, mulai: null, terbitTerakhir: null, rekening: null });

export type Tagihan = {
  id: string;
  bulan: string;
  nominal: number;
  jatuhTempo: string;
  status: StatusTagihan;
  telat: boolean;
  sisaHari: number; // sampai jatuh tempo; negatif bila sudah lewat
  metode: MetodeBayar | null;
  dibayarPada: string | null;
  adaBukti: boolean;
  alasan: string | null;
  kelompok: string | null; // sama = dibayar sekaligus
  versi: number;
};

export const POLA_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function geserBulan(bulan: string, n: number): string {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
}

export const jatuhTempoBulan = (bulan: string, tanggal: number) => `${bulan}-${String(tanggal).padStart(2, "0")}`;

// Bulan terbaru yang tagihannya sudah waktunya muncul (H-7). Bisa bulan depan bila jatuh temponya di awal bulan.
export function bulanBerjalan(tanggal: number, hari = sekarangWib().tanggal): string {
  for (let b = geserBulan(hari.slice(0, 7), 1); ; b = geserBulan(b, -1)) {
    if (tambahHari(jatuhTempoBulan(b, tanggal), -HARI_PENGINGAT) <= hari) return b;
  }
}

// Bulan pertama yang boleh dipilih: jatuh temponya belum lewat, supaya orang tua tidak langsung dianggap telat.
export function pilihanMulai(tanggal: number, hari = sekarangWib().tanggal): string[] {
  const ini = hari.slice(0, 7);
  const awal = jatuhTempoBulan(ini, tanggal) >= hari ? ini : geserBulan(ini, 1);
  return [0, 1, 2].map((n) => geserBulan(awal, n));
}

// Bulan yang tagihannya dibuat sistem. Di luar itu (bulan lama atau bayar di muka) dicatat manual.
export const bulanOtomatis = (p: PengaturanSpp, bulan: string) =>
  Boolean(p.mulai && p.terbitTerakhir && bulan >= p.mulai && bulan <= p.terbitTerakhir);

export const MAKS_BULAN_SEKALIGUS = 12; // dalam satu pembayaran
export const MAKS_BULAN_REKAP = 24;
// Batas kewajaran supaya tahun tidak salah ketik, bukan batas penagihan.
export const BULAN_PALING_AWAL = "2015-01";
export const bulanPalingAkhir = (hari = sekarangWib().tanggal) => `${Number(hari.slice(0, 4)) + 3}-12`;
export const bulanWajar = (b: unknown): b is string => typeof b === "string" && POLA_BULAN.test(b) && b >= BULAN_PALING_AWAL && b <= bulanPalingAkhir();

export const deretBulan = (awal: string, jumlah: number) => Array.from({ length: jumlah }, (_, i) => geserBulan(awal, i));

// "Januari–Maret 2027", "Desember 2026–Februari 2027", atau "Januari 2027, Maret 2027" bila tidak berurutan.
export function rentangBulan(daftar: string[]): string {
  const b = [...daftar].sort();
  if (b.length < 2) return b.map(namaBulan).join("");
  const [a, z] = [b[0], b[b.length - 1]];
  if (geserBulan(a, b.length - 1) !== z) return b.map(namaBulan).join(", ");
  return `${a.slice(0, 4) === z.slice(0, 4) ? namaBulan(a).split(" ")[0] : namaBulan(a)}–${namaBulan(z)}`;
}

export function selisihHari(dari: string, ke: string): number {
  return Math.round((Date.parse(ke) - Date.parse(dari)) / 864e5);
}

export function namaBulan(bulan: string): string {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${bulan}-01T00:00:00Z`));
}

export function tglSpp(tanggal: string): string {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${tanggal}T00:00:00Z`),
  );
}
