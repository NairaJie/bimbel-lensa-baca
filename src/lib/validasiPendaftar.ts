import { validasiNomorHp } from "@/lib/formatPendaftar";
import { type Hubungan, hubunganValid } from "@/lib/statusPendaftar";

// Validasi data pendaftar. Dipakai bersama oleh formulir publik dan input manual admin,
// supaya aturan di kedua jalur selalu sama.

export type DataPendaftarValid = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hubungan: Hubungan;
  alamat: string;
  noHp: string;
  sesiId: string;
};

export type HasilValidasi = { ok: true; data: DataPendaftarValid } | { ok: false; error: string };

// Bersihkan spasi berlebih dan karakter kontrol; potong sesuai batas panjang.
export function bersihkan(nilai: unknown, maks: number): string {
  if (typeof nilai !== "string") return "";
  return nilai.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);
}

// Usia dalam tahun penuh pada hari ini, atau null jika tanggal tidak valid / di masa depan.
export function usiaTahun(tanggal: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return null;
  const lahir = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(lahir.getTime())) return null;
  const sekarang = new Date();
  if (lahir > sekarang) return null;
  let usia = sekarang.getFullYear() - lahir.getFullYear();
  const belumUlangTahun =
    sekarang.getMonth() < lahir.getMonth() ||
    (sekarang.getMonth() === lahir.getMonth() && sekarang.getDate() < lahir.getDate());
  if (belumUlangTahun) usia -= 1;
  return usia;
}

export function validasiPendaftar(r: Record<string, unknown>): HasilValidasi {
  const namaAnak = bersihkan(r.namaAnak, 100);
  const tempatLahir = bersihkan(r.tempatLahir, 60);
  const tanggalLahir = bersihkan(r.tanggalLahir, 10);
  const namaOrtu = bersihkan(r.namaOrtu, 100);
  const alamat = bersihkan(r.alamat, 300);
  const noHp = bersihkan(r.noHp, 20);
  const sesiId = bersihkan(r.sesiId, 40);
  const hubungan = r.hubungan;

  if (namaAnak.length < 2 || tempatLahir.length < 2 || namaOrtu.length < 2 || alamat.length < 5) {
    return { ok: false, error: "Pastikan nama, tempat lahir, dan alamat terisi dengan benar." };
  }
  if (!hubunganValid(hubungan)) {
    return { ok: false, error: "Pilih hubungan dengan anak (ibu, ayah, atau saudara)." };
  }
  if (!validasiNomorHp(noHp)) {
    return { ok: false, error: "Nomor HP / WhatsApp tidak valid." };
  }
  const usia = usiaTahun(tanggalLahir);
  if (usia === null || usia < 3 || usia > 12) {
    return { ok: false, error: "Tanggal lahir tidak sesuai. Lensa Baca menerima anak usia sekitar 3 sampai 12 tahun." };
  }
  if (!sesiId) {
    return { ok: false, error: "Pilih salah satu sesi kelas." };
  }
  if (r.setuju !== true) {
    return { ok: false, error: "Persetujuan penggunaan data anak wajib dicentang." };
  }

  return { ok: true, data: { namaAnak, tempatLahir, tanggalLahir, namaOrtu, hubungan, alamat, noHp, sesiId } };
}
