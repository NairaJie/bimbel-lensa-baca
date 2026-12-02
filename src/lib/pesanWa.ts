import { kontak } from "@/content/lembaga";
import type { Hubungan, StatusPendaftar } from "@/lib/statusPendaftar";

// Semua teks WhatsApp ke orang tua dikumpulkan di sini supaya nadanya seragam: ramah, hangat, dan tidak kaku.
// Tiap status punya pesan sendiri. Hanya kode pendaftaran yang disebut; data pribadi anak tidak dikirim.

export type DataPesan = {
  namaAnak: string;
  namaOrtu: string;
  hubungan?: Hubungan;
  kode: string;
  sesiLabel: string;
  status: StatusPendaftar;
  pesanOrtu?: string; // pesan admin yang memang untuk orang tua
};

// "Bunda Siti", "Ayah Budi", "Kak Rina", atau "Bapak/Ibu Joko" bila hubungannya belum diketahui.
function namaDepan(nama: string): string {
  const bersih = nama.trim().replace(/^(bapak|bpk|ibu|bu|ayah|bunda|hj|h)\.?\s+/i, "");
  return bersih.split(/\s+/)[0] ?? "";
}

export function panggilan(hubungan?: Hubungan): string {
  if (hubungan === "ibu") return "Bunda";
  if (hubungan === "ayah") return "Ayah";
  if (hubungan === "saudara") return "Kak";
  return "Bapak/Ibu";
}

function sapaan(p: DataPesan): string {
  const depan = namaDepan(p.namaOrtu);
  return depan ? `${panggilan(p.hubungan)} ${depan}` : panggilan(p.hubungan);
}

// Panggilan untuk dipakai di tengah kalimat ("kami kabari Bunda lebih dulu").
function sebutan(p: DataPesan): string {
  return panggilan(p.hubungan);
}

function sesiTeks(p: DataPesan): string {
  return p.sesiLabel ? `sesi *${p.sesiLabel}*` : "sesi yang dipilih";
}

// Pesan sesuai status. `antrean` = nomor urut di daftar tunggu sesi yang sama (bila ada).
export function pesanPendaftar(p: DataPesan, antrean?: { nomor: number; total: number }): string {
  const sapa = sapaan(p);
  const anak = `*${p.namaAnak}*`;
  const panggil = sebutan(p);
  const pesan = p.pesanOrtu?.trim();

  switch (p.status) {
    case "menunggu":
      return [
        `Halo ${sapa}! 👋`,
        `Terima kasih sudah mendaftarkan ${anak} di Bimbel Lensa Baca. Pengajuannya sudah kami terima (kode ${p.kode}) untuk ${sesiTeks(p)}.`,
        `Supaya ${p.namaAnak} dan ${panggil} bisa kenalan dulu dengan kelasnya, ada *test class gratis 30 menit*. Kira-kira kapan ${panggil} ada waktu untuk datang? Kami sesuaikan dengan jadwal ${panggil} ya 😊`,
        ...(pesan ? [pesan] : []),
      ].join("\n\n");

    case "daftar_tunggu":
      return [
        `Halo ${sapa}! 🙏`,
        `Terima kasih sudah menunggu ya. Saat ini ${sesiTeks(p)} masih penuh, jadi ${anak} kami catat di daftar tunggu${
          antrean ? ` (urutan ${antrean.nomor} dari ${antrean.total})` : ""
        }.`,
        `Begitu ada kursi kosong, ${panggil} kami kabari lebih dulu. Kalau berkenan, ${p.namaAnak} juga bisa mulai di sesi lain yang masih ada kursinya. Tinggal kabari kami saja ya.`,
        ...(pesan ? [pesan] : []),
      ].join("\n\n");

    case "mulai_belajar":
      return [
        `Halo ${sapa}! 🎉`,
        `Selamat bergabung di Lensa Baca! ${anak} sudah resmi mulai belajar di ${sesiTeks(p)}.`,
        `Kami tunggu kehadirannya di:\n${kontak.alamat}`,
        ...(pesan ? [pesan] : []),
        `Sampai ketemu di kelas ya, ${panggil}!`,
      ].join("\n\n");

    case "ditolak":
      return [
        `Halo ${sapa},`,
        `Terima kasih sudah mempercayakan ${anak} kepada Lensa Baca. Mohon maaf, untuk saat ini kami belum bisa menerima pendaftarannya (kode ${p.kode}).`,
        ...(pesan ? [pesan] : []),
        `Kalau ada yang ingin ditanyakan, atau ${panggil} ingin mencoba lagi di lain waktu, jangan sungkan hubungi kami ya.`,
      ].join("\n\n");

    case "dibatalkan":
      return [
        `Halo ${sapa},`,
        `Pendaftaran ${anak} (kode ${p.kode}) sudah kami batalkan. Terima kasih sudah mampir ke Lensa Baca 🙏`,
        `Kalau suatu hari ${panggil} ingin mendaftar lagi, cukup isi formulir di website atau hubungi kami. Kami senang membantu.`,
        ...(pesan ? [pesan] : []),
      ].join("\n\n");
  }
}

// Penawaran kursi kosong kepada orang tua yang ada di daftar tunggu.
export function pesanTawaranKursi(p: DataPesan): string {
  const sapa = sapaan(p);
  const panggil = sebutan(p);
  return [
    `Halo ${sapa}! 🎉`,
    `Ada kabar baik: kursi di ${sesiTeks(p)} sekarang kosong dan kami ingin menawarkannya lebih dulu untuk *${p.namaAnak}*, karena ${panggil} sudah menunggu di daftar tunggu (kode ${p.kode}).`,
    `Kalau ${panggil} berkenan, mohon kabari kami secepatnya ya supaya kursinya bisa kami amankan. Kalau jadwalnya sudah kurang cocok, tidak apa-apa. Kabari saja, nanti kursinya kami tawarkan ke urutan berikutnya.`,
    `Terima kasih sudah sabar menunggu 🙏`,
  ].join("\n\n");
}

export function linkWa(nomor: string, teks: string): string {
  return `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`;
}

// Pesan dari orang tua ke admin (tombol di website).
export const pesanKeAdmin = {
  tanya: "Halo Lensa Baca 👋 Saya ingin bertanya tentang bimbel calistung untuk anak saya. Boleh dibantu ya?",
  kodeBaru: (kode: string) =>
    `Halo Admin Lensa Baca 👋 Saya baru mengisi pendaftaran online untuk anak saya. Kode pendaftarannya: ${kode}. Mohon dicek ya, terima kasih!`,
  cekStatus: (kode: string) =>
    `Halo Admin Lensa Baca 👋 Saya mau menanyakan kabar pendaftaran dengan kode ${kode}. Terima kasih ya!`,
};

export const linkWaLembaga = (teks: string = pesanKeAdmin.tanya) => linkWa(kontak.whatsapp, teks);
