// Chiko, maskot gajah Lensa Baca (dari user, 22 Des 2026). Angka = nomor file asli "Maskot N.png". Dipakai di PDF, poster, dan halaman web.
export const MASKOT = {
  wisuda: { src: "/maskot/wisuda.webp", lebar: 614, tinggi: 720 }, // 18
  rayakan: { src: "/maskot/rayakan.webp", lebar: 572, tinggi: 720 }, // 4
  sorak: { src: "/maskot/sorak.webp", lebar: 531, tinggi: 720 }, // 6
  gemas: { src: "/maskot/gemas.webp", lebar: 590, tinggi: 720 }, // 2
  catat: { src: "/maskot/catat.webp", lebar: 560, tinggi: 720 }, // 15
  sapa: { src: "/maskot/sapa.webp", lebar: 568, tinggi: 720 }, // 23
  baca: { src: "/maskot/baca.webp", lebar: 580, tinggi: 720 }, // 14
  lompat: { src: "/maskot/lompat.webp", lebar: 531, tinggi: 720 }, // 10
  jalan: { src: "/maskot/jalan.webp", lebar: 533, tinggi: 720 }, // 20
  papan: { src: "/maskot/papan.webp", lebar: 768, tinggi: 720 }, // 13
  tulis: { src: "/maskot/tulis.webp", lebar: 667, tinggi: 720 }, // 16
  pamer: { src: "/maskot/pamer.webp", lebar: 531, tinggi: 720 }, // 5
  ajak: { src: "/maskot/ajak.webp", lebar: 531, tinggi: 720 }, // 7
  sambut: { src: "/maskot/sambut.webp", lebar: 579, tinggi: 720 }, // 19
  malu: { src: "/maskot/malu.webp", lebar: 585, tinggi: 720 }, // 24
} as const;

export type NamaMaskot = keyof typeof MASKOT;
