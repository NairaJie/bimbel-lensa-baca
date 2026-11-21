// Status pendaftar. File ini aman dipakai di server maupun klien.
export const STATUS_PENDAFTAR = ["menunggu", "daftar_tunggu", "diterima", "mulai_belajar", "ditolak", "dibatalkan"] as const;

export type StatusPendaftar = (typeof STATUS_PENDAFTAR)[number];

export const HUBUNGAN = ["ibu", "ayah", "saudara"] as const;
export type Hubungan = (typeof HUBUNGAN)[number];

export const labelHubungan: Record<Hubungan, string> = {
  ibu: "Ibu",
  ayah: "Ayah",
  saudara: "Saudara",
};

export function statusValid(nilai: unknown): nilai is StatusPendaftar {
  return typeof nilai === "string" && (STATUS_PENDAFTAR as readonly string[]).includes(nilai);
}

export function hubunganValid(nilai: unknown): nilai is Hubungan {
  return typeof nilai === "string" && (HUBUNGAN as readonly string[]).includes(nilai);
}

export const labelStatus: Record<StatusPendaftar, string> = {
  menunggu: "Menunggu konfirmasi",
  daftar_tunggu: "Daftar tunggu",
  diterima: "Diterima",
  mulai_belajar: "Mulai belajar",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

// Kelas warna lencana per status (palet situs).
export const warnaStatus: Record<StatusPendaftar, string> = {
  menunggu: "bg-lemon text-ink",
  daftar_tunggu: "bg-lilac text-violet",
  diterima: "bg-mint text-ok",
  mulai_belajar: "bg-violet text-white",
  ditolak: "bg-pink text-[#b4235a]",
  dibatalkan: "bg-paper text-muted",
};

// Status yang masih "hidup" (belum selesai atau gugur).
export const STATUS_AKTIF: readonly StatusPendaftar[] = ["menunggu", "daftar_tunggu", "diterima", "mulai_belajar"];

export function statusAktif(s: StatusPendaftar): boolean {
  return STATUS_AKTIF.includes(s);
}
