// Gaya kecil yang dipakai bersama oleh editor-editor di dashboard admin.
export const inputKecil =
  "mt-1 w-full rounded-panel bg-white px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet";
// Untuk isian di atas kartu putih (Data Siswa, Akun, modal).
export const inputIsi =
  "mt-1 w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 py-2 text-sm font-medium text-ink placeholder:text-muted/70 focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30";
export const inputLembut =
  "mt-1.5 w-full rounded-panel bg-lilac-soft/80 px-4 py-3 text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35";
export const tombolKecil =
  "cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-50";
export const tombolUtamaKecil =
  "chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60";
export const kartu = "lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5";
export const pesanGalat = "rounded-panel bg-pink px-3 py-2 text-xs font-bold text-[#b4235a]";
export const pesanOk = "rounded-panel bg-mint px-3 py-2 text-xs font-bold text-ok";

// Peran "admin" di database ditampilkan sebagai "Master" (pemilik lembaga, semua akses).
export function labelPeran(peran: string): string {
  return peran === "admin" ? "Master" : peran === "guru" ? "Guru" : "Orang tua";
}
