// Peta menu dashboard staf (UC-U01): id menu, alamat URL-nya, dan menu yang boleh dibuka guru.
// Dipakai halaman server (cek alamat valid) dan dashboard (menu aktif dibaca dari URL).

export type MenuAdmin =
  | "ringkasan"
  | "pendaftaran"
  | "qr"
  | "siswa"
  | "kelas"
  | "absensi"
  | "kelulusan"
  | "penilaian"
  | "konsultasi"
  | "spp"
  | "konten"
  | "guru"
  | "berita"
  | "testimoni"
  | "profil"
  | "atur-lembaga"
  | "atur-jadwal"
  | "atur-spp"
  | "atur-rapot"
  | "atur-sertifikat"
  | "atur-akun"
  | "atur-log";

const PATH_MENU: Record<MenuAdmin, string> = {
  ringkasan: "",
  pendaftaran: "pendaftaran",
  qr: "pendaftaran/qr",
  siswa: "siswa",
  kelas: "siswa/kelas",
  absensi: "siswa/absensi",
  kelulusan: "siswa/kelulusan",
  penilaian: "rapot/penilaian",
  konsultasi: "rapot/konsultasi",
  spp: "spp",
  konten: "website/halaman",
  guru: "website/guru",
  berita: "website/berita",
  testimoni: "website/testimoni",
  profil: "profil",
  "atur-lembaga": "pengaturan/lembaga",
  "atur-jadwal": "pengaturan/jadwal",
  "atur-spp": "pengaturan/spp",
  "atur-rapot": "pengaturan/rapot",
  "atur-sertifikat": "pengaturan/sertifikat",
  "atur-akun": "pengaturan/akun",
  "atur-log": "pengaturan/log",
};

// Alamat pendek yang diarahkan ke bagian pertamanya.
const ALIAS: Record<string, MenuAdmin> = {
  rapot: "penilaian",
  website: "konten",
  pengaturan: "atur-lembaga",
};

const MENU_DARI_PATH: Record<string, MenuAdmin> = {
  ...ALIAS,
  ...Object.fromEntries(Object.entries(PATH_MENU).map(([m, p]) => [p, m as MenuAdmin])),
};

// Menu yang boleh dibuka guru (UC-A07, UC-U01). Menu lain disembunyikan dan juga ditolak di server (403).
export const MENU_GURU: readonly MenuAdmin[] = [
  "ringkasan",
  "pendaftaran",
  "kelas",
  "siswa",
  "absensi",
  "kelulusan",
  "penilaian",
  "konsultasi",
  "profil",
];

// Bagian di menu Pengaturan (Master saja), sesuai urutan tampil.
export const MENU_PENGATURAN = [
  { id: "atur-lembaga", label: "Lembaga & Biaya" },
  { id: "atur-jadwal", label: "Pengajar & Jadwal" },
  { id: "atur-spp", label: "Pembayaran SPP" },
  { id: "atur-rapot", label: "Rapot" },
  { id: "atur-sertifikat", label: "Sertifikat" },
  { id: "atur-akun", label: "Akun Staf" },
  { id: "atur-log", label: "Log Aktivitas" },
] as const satisfies readonly { id: MenuAdmin; label: string }[];

export function menuPengaturan(m: MenuAdmin): boolean {
  return m.startsWith("atur-");
}

export function urlMenu(m: MenuAdmin): string {
  const p = PATH_MENU[m];
  return p ? `/admin/${p}` : "/admin";
}

// "/admin/siswa/kelas" → "kelas". null bila alamat tidak dikenal.
export function menuDariPath(pathname: string): MenuAdmin | null {
  const sisa = pathname.replace(/^\/admin\/?/, "").replace(/\/+$/, "");
  return MENU_DARI_PATH[sisa] ?? null;
}
