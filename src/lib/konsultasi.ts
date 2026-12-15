import type { JadwalConfig } from "@/lib/slotHelper";

// Aturan konsultasi (UC-K) yang dipakai bersama oleh server dan tampilan. Tidak mengakses database.

export type StatusKonsultasi = "menunggu_guru" | "menunggu_ortu" | "disetujui" | "ditolak" | "dibatalkan" | "selesai";
export type PihakKonsultasi = "ortu" | "guru";

export const LAMA_MENIT = 30;
// Di antara Sesi 2 dan Sesi 3, dan setelah sesi terakhir. Jam yang bentrok dengan sesi pengajar disaring oleh jamPengajar().
export const JAM_KONSULTASI = ["11.30", "12.00", "17.30", "18.00"];
// Pilihan "hal yang ingin dibahas" (guru dan orang tua). Di luar ini lewat "Lainnya".
export const TOPIK_KONSULTASI = [
  "Hasil rapot",
  "Perkembangan membaca",
  "Perkembangan menulis",
  "Perkembangan berhitung",
  "Semangat dan konsentrasi belajar",
  "Sikap anak di kelas",
  "Cara mendampingi belajar di rumah",
  "Jadwal atau sesi belajar",
];
export const HARI_PENGAJUAN = 7; // pengajuan orang tua dibuka sampai sekian hari setelah pembagian rapot
export const HARI_PILIHAN_ORTU = 14; // orang tua memilih tanggal paling jauh 14 hari ke depan
export const HARI_PILIHAN_GURU = 30;

export type Konsultasi = {
  id: string;
  pengajar: string;
  pengaju: PihakKonsultasi;
  topik: string;
  tanggal: string; // YYYY-MM-DD
  jam: string; // HH.MM (WIB)
  status: StatusKonsultasi;
  alasan: string | null;
  dibatalkanOleh: PihakKonsultasi | null;
  catatanHasil: string | null;
  versi: number;
  lewat: boolean; // jam mulainya sudah lewat
};

export type SlotTerisi = { pengajar: string; tanggal: string; jam: string; konsultasiId: string };
export type JendelaPengajuan = { periodeId: string; periode: string; mulai: string; selesai: string; terbuka: boolean };

export function tambahHari(tanggal: string, n: number): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function hariKerja(tanggal: string): boolean {
  const h = new Date(`${tanggal}T00:00:00Z`).getUTCDay();
  return h >= 1 && h <= 5;
}

// Daftar tanggal Senin–Jumat dari `mulai` sampai `selesai` (termasuk keduanya).
export function daftarTanggal(mulai: string, selesai: string): string[] {
  const hasil: string[] = [];
  for (let t = mulai; t <= selesai && hasil.length < 60; t = tambahHari(t, 1)) if (hariKerja(t)) hasil.push(t);
  return hasil;
}

export function sekarangWib(): { tanggal: string; jam: string } {
  const [tanggal, jam] = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date())
    .split(" ");
  return { tanggal, jam: jam.replace(":", ".") };
}

export function sudahLewat(tanggal: string, jam: string): boolean {
  const s = sekarangWib();
  return `${tanggal} ${jam}` <= `${s.tanggal} ${s.jam}`;
}

const keMenit = (jam: string) => {
  const [j, m] = jam.split(/[.:]/).map(Number);
  return j * 60 + m;
};

export function jamSelesai(jam: string): string {
  const t = keMenit(jam) + LAMA_MENIT;
  return `${String(Math.floor(t / 60)).padStart(2, "0")}.${String(t % 60).padStart(2, "0")}`;
}

// Jam konsultasi yang tidak bertabrakan dengan sesi belajar pengajar itu.
export function jamPengajar(config: JadwalConfig, pengajar: string): string[] {
  const sesi = config.sesi.filter((s) => s.pengajar === pengajar);
  return JAM_KONSULTASI.filter((jam) => {
    const a = keMenit(jam);
    return !sesi.some((s) => a < keMenit(s.selesai) && keMenit(s.mulai) < a + LAMA_MENIT);
  });
}

export function tglKonsultasi(tanggal: string, pendek = false): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: pendek ? "short" : "long",
    day: "numeric",
    month: pendek ? "short" : "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${tanggal}T00:00:00Z`));
}
