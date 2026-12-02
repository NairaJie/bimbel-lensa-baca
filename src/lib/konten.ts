// Isi website yang bisa diedit admin (biaya, fasilitas, bonus, foto, profil guru, berita). File ini aman dipakai di server maupun klien.
import { bonusGratis, fasilitas } from "@/content/lembaga";

export const MAKS_FOTO = 8;
export const MAKS_GURU = 12;
export const MAKS_BERITA = 30;
export const MAKS_FOTO_BERITA = 6;
export const MAKS_BARIS_DAFTAR = 12;
export const MAKS_TESTIMONI = 12;

export const KATEGORI_BERITA = ["Berita", "Pengumuman", "Kegiatan"] as const;
export type KategoriBerita = (typeof KATEGORI_BERITA)[number];

export type Foto = {
  id: string;
  src: string; // "/galeri/xxx.webp" (bawaan, folder public) atau "/api/galeri/<uuid>.<ext>" (unggahan admin)
  keterangan: string;
};

export type Guru = {
  id: string;
  nama: string;
  peran: string;
  bio: string;
  instagram: string;
  email: string;
  fotoSrc: string | null; // "/api/galeri/<uuid>.<ext>" atau null jika belum ada foto
};

export type Berita = {
  id: string;
  slug: string;
  judul: string;
  kategori: KategoriBerita;
  ringkasan: string;
  isi: string;
  tanggal: string; // YYYY-MM-DD
  fotoSrc: string | null;
  galeriFoto: string[];
  terbit: boolean;
};

// Kesan orang tua murid. Hanya tampil bila admin menandai "sudah ada izin" dan "tayang". Tidak berisi nama lengkap anak.
export type Testimoni = {
  id: string;
  nama: string; // mis. "Bunda Maysille" (tanpa nama lengkap anak)
  keterangan: string; // mis. "Orang tua murid"
  isi: string;
  izin: boolean; // orang tua sudah mengizinkan kutipannya ditampilkan
  terbit: boolean;
  tanggal: string; // YYYY-MM-DD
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
  guru: Guru[];
  berita: Berita[];
  testimoni: Testimoni[];
  diperbarui: string; // ISO
};

export function formatRupiah(n: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(n)}`;
}

export function teksSpp(b: BiayaKonten): string {
  return `${formatRupiah(b.sppRupiah)} / bulan`;
}

// Mengambil nama akun (username) Instagram dari input polos, @username, atau URL penuh.
export function ekstrakHandleInstagram(nilai: string): string {
  const raw = nilai.trim();
  if (!raw) return "";
  if (/^https?:\/\//i.test(raw) || raw.includes("instagram.com/") || raw.includes("instagr.am/")) {
    try {
      const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      const host = url.hostname.toLowerCase();
      if (host.endsWith("instagram.com") || host.endsWith("instagr.am")) {
        return url.pathname.split("/").filter(Boolean)[0]?.replace(/^@+/, "") ?? "";
      }
    } catch {
      return "";
    }
  }
  return raw.replace(/^@+/, "");
}

export function urlInstagram(nilai: string): string {
  const handle = ekstrakHandleInstagram(nilai);
  return handle ? `https://www.instagram.com/${encodeURIComponent(handle)}` : "";
}

const BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function formatTanggalBerita(ymd: string): string {
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!cocok) return ymd;
  const tahun = Number(cocok[1]);
  const bulan = Number(cocok[2]);
  const hari = Number(cocok[3]);
  const namaBulan = BULAN_ID[bulan - 1];
  if (!namaBulan || hari < 1 || hari > 31) return ymd;
  return `${hari} ${namaBulan} ${tahun}`;
}

export function slugifyBerita(judul: string): string {
  const dasar = judul
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return dasar || "berita-lensa-baca";
}

export function buatSlugBeritaUnik(judul: string, daftar: Berita[], kecualikanId?: string): string {
  const dasar = slugifyBerita(judul);
  const dipakai = new Set(daftar.filter((b) => b.id !== kecualikanId).map((b) => b.slug));
  if (!dipakai.has(dasar)) return dasar;
  let nomor = 2;
  while (dipakai.has(`${dasar}-${nomor}`)) nomor++;
  return `${dasar}-${nomor}`;
}

export function buatRingkasanBerita(isi: string, maks = 155): string {
  const datar = isi.replace(/\s+/g, " ").trim();
  if (datar.length <= maks) return datar;
  return `${datar.slice(0, maks - 1).trimEnd()}…`;
}

export function urutBeritaTerbaru(daftar: Berita[]): Berita[] {
  return [...daftar].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
}

// Teks keterangan foto bawaan (foto kegiatan dari lembaga).
const galeriBawaan: Foto[] = [
  { id: "bawaan-1", src: "/galeri/foto-bersama.webp", keterangan: "Foto bersama pengajar" },
  { id: "bawaan-2", src: "/galeri/belajar-menulis.webp", keterangan: "Belajar menulis" },
  { id: "bawaan-3", src: "/galeri/mewarnai.webp", keterangan: "Mewarnai bersama" },
  { id: "bawaan-4", src: "/galeri/belajar-bersama.webp", keterangan: "Belajar dalam kelompok kecil" },
];

// Profil guru awal sebelum admin menambahkan/mengubah melalui CMS.
const guruBawaan: Guru[] = [
  {
    id: "bawaan-guru-1",
    nama: "Miss Rina",
    peran: "",
    bio: "Pendiri Bimbel Lensa Baca. Mendampingi anak belajar membaca, menulis, dan berhitung dalam kelompok kecil.",
    instagram: "",
    email: "",
    fotoSrc: null,
  },
];

// Berita awal sebelum admin menambahkan/mengubah melalui CMS.
const beritaBawaan: Berita[] = [
  {
    id: "bawaan-berita-1",
    slug: "test-class-gratis-30-menit-sebelum-pilih-sesi",
    judul: "Tersedia Test Class Gratis 30 Menit Sebelum Menentukan Sesi Belajar",
    kategori: "Pengumuman",
    ringkasan:
      "Ayah & Bunda dapat mengajak si kecil mengenal suasana kelas dan pengajar lebih dulu melalui sesi coba gratis selama 30 menit.",
    isi: [
      "Bimbingan Belajar Lensa Baca menyediakan layanan test class gratis selama 30 menit bagi calon siswa baru sebelum menentukan jadwal belajar reguler.",
      "Melalui sesi singkat ini, anak-anak bisa berkenalan dengan Miss Rina dan para pengajar dalam suasana yang santai, ramah anak, serta tanpa tekanan. Pengajar juga akan melihat tahap kesiapan anak mulai dari pengenalan huruf, pegangan pensil, hingga kemampuan membilang dasar.",
      "Dengan jumlah peserta maksimal 6 anak per sesi, orang tua bisa berdiskusi langsung mengenai jadwal yang paling sesuai dengan kenyamanan belajar putra-putrinya.",
    ].join("\n\n"),
    tanggal: "2026-11-27",
    fotoSrc: "/galeri/foto-bersama.webp",
    galeriFoto: ["/galeri/belajar-bersama.webp"],
    terbit: true,
  },
  {
    id: "bawaan-berita-2",
    slug: "pembelajaran-kelompok-kecil-maksimal-6-anak-per-sesi",
    judul: "Pendampingan Kelompok Kecil Maksimal 6 Anak Agar Lebih Fokus",
    kategori: "Kegiatan",
    ringkasan:
      "Setiap sesi belajar dirancang untuk maksimal 6 anak agar setiap peserta mendapat perhatian langsung sesuai perkembangan masing-masing.",
    isi: [
      "Di Lensa Baca, setiap sesi pembelajaran calistung diikuti oleh maksimal 6 anak agar proses pendampingan tetap hangat dan personal.",
      "Pengajar mendampingi langkah demi langkah mulai dari pengenalan bunyi suku kata, latihan menulis rapi, hingga penjumlahan dan pengurangan sederhana sesuai kemampuan awal masing-masing anak.",
      "Selain belajar di kelas, tersedia pula ruang tunggu yang nyaman lengkap dengan area bermain anak dan pantauan CCTV untuk ketenangan Ayah & Bunda.",
    ].join("\n\n"),
    tanggal: "2026-11-25",
    fotoSrc: "/galeri/belajar-menulis.webp",
    galeriFoto: [],
    terbit: true,
  },
  {
    id: "bawaan-berita-3",
    slug: "persiapan-calistung-menuju-jenjang-sekolah-dasar",
    judul: "Persiapan Membaca, Menulis, dan Berhitung yang Seru Menuju SD",
    kategori: "Berita",
    ringkasan:
      "Materi persiapan masuk SD disusun bertahap bersama aktivitas kreatif seperti mewarnai agar anak belajar dengan gembira dan percaya diri.",
    isi: [
      "Mempersiapkan anak sejak usia 4 tahun menuju jenjang Sekolah Dasar akan terasa jauh lebih ringan ketika dilakukan melalui aktivitas yang menyenangkan.",
      "Para pengajar menggabungkan latihan membaca kalimat sederhana, menulis kata dengan rapi, berhitung dasar, serta selingan kegiatan mewarnai supaya anak tidak mudah jenuh.",
      "Di akhir masa bimbingan, siswa juga mendapatkan sertifikat kelulusan serta video kenangan perpisahan sebagai dokumentasi perjalanan belajarnya di Lensa Baca.",
    ].join("\n\n"),
    tanggal: "2026-11-22",
    fotoSrc: "/galeri/mewarnai.webp",
    galeriFoto: [],
    terbit: true,
  },
];

// Nilai awal sebelum admin mengubah apa pun.
export function kontenBawaan(): Konten {
  return {
    biaya: { sppRupiah: 250_000, pendaftaranRupiah: 50_000, sppCatatan: "" },
    fasilitas: [...fasilitas],
    bonus: [...bonusGratis],
    galeri: galeriBawaan.map((f) => ({ ...f })),
    guru: guruBawaan.map((g) => ({ ...g })),
    berita: beritaBawaan.map((b) => ({ ...b, galeriFoto: [...b.galeriFoto] })),
    testimoni: [], // sengaja kosong: isinya kutipan nyata dari orang tua, diisi admin
    diperbarui: "2026-11-21T00:00:00+07:00",
  };
}
