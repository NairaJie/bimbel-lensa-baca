// Isi website yang bisa diedit admin (biaya, fasilitas, bonus, foto). File ini aman dipakai di server maupun klien.
import { bonusGratis, fasilitas } from "@/content/lembaga";

export const MAKS_FOTO = 8;
export const MAKS_BARIS_DAFTAR = 12;

export type Foto = {
  id: string;
  src: string; // "/galeri/xxx.webp" (bawaan, folder public) atau "/api/galeri/<uuid>.<ext>" (unggahan admin)
  keterangan: string;
};

export type BiayaKonten = {
  sppRupiah: number;
  pendaftaranRupiah: number;
  sppCatatan: string;
};

export type Konten = {
  biaya: BiayaKonten;
  fasilitas: string[];
  bonus: string[];
  galeri: Foto[];
  diperbarui: string; // ISO
};

export function formatRupiah(n: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(n)}`;
}

export function teksSpp(b: BiayaKonten): string {
  return `${formatRupiah(b.sppRupiah)} / bulan`;
}

// Teks keterangan foto bawaan (foto kegiatan dari lembaga).
const galeriBawaan: Foto[] = [
  { id: "bawaan-1", src: "/galeri/foto-bersama.webp", keterangan: "Foto bersama pengajar" },
  { id: "bawaan-2", src: "/galeri/belajar-menulis.webp", keterangan: "Belajar menulis" },
  { id: "bawaan-3", src: "/galeri/mewarnai.webp", keterangan: "Mewarnai bersama" },
  { id: "bawaan-4", src: "/galeri/belajar-bersama.webp", keterangan: "Belajar dalam kelompok kecil" },
];

// Nilai awal sebelum admin mengubah apa pun.
export function kontenBawaan(): Konten {
  return {
    biaya: { sppRupiah: 250_000, pendaftaranRupiah: 50_000, sppCatatan: "Naik Rp 50.000 setiap awal tahun." },
    fasilitas: [...fasilitas],
    bonus: [...bonusGratis],
    galeri: galeriBawaan.map((f) => ({ ...f })),
    diperbarui: "2026-11-21T00:00:00+07:00",
  };
}
