import { kontak } from "@/content/lembaga";
import type { StatusKonsultasi } from "@/lib/konsultasi";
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

// Akun orang tua (UC-A01, UC-A04). Kata sandi sementara wajib diganti saat masuk pertama kali.
// `baru` = akun baru dibuat; false = kata sandi direset.
export function pesanAkunOrtu(d: {
  namaOrtu: string;
  hubungan?: Hubungan;
  namaAnak: string;
  username: string;
  sandiSementara: string;
  urlMasuk: string;
  baru: boolean;
}): string {
  const depan = namaDepan(d.namaOrtu);
  const panggil = panggilan(d.hubungan);
  const sapa = depan ? `${panggil} ${depan}` : panggil;
  return [
    `Halo ${sapa}! 👋`,
    d.baru
      ? `Sekarang perkembangan belajar *${d.namaAnak}* di Lensa Baca bisa dipantau lewat rapot digital. Ini akun untuk masuk:`
      : `Kata sandi akun rapot digital *${d.namaAnak}* sudah kami atur ulang. Ini data masuknya:`,
    `🔗 ${d.urlMasuk}
👤 Username: *${d.username}*
🔑 Kata sandi sementara: *${d.sandiSementara}*`,
    `Saat pertama masuk, ${panggil} akan diminta membuat kata sandi baru. Mohon akun ini tidak dibagikan ke orang lain ya 🙏`,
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
  lupaSandi:
    "Halo Admin Lensa Baca 👋 Saya lupa username atau kata sandi akun rapot digital anak saya. Nama anak saya: ",
  aksesBerakhir: "Halo Admin Lensa Baca 👋 Akses akun rapot digital anak saya sudah berakhir. Boleh dibantu ya? Nama anak saya: ",
  cekStatus: (kode: string) =>
    `Halo Admin Lensa Baca 👋 Saya mau menanyakan kabar pendaftaran dengan kode ${kode}. Terima kasih ya!`,
};

export const linkWaLembaga = (teks: string = pesanKeAdmin.tanya) => linkWa(kontak.whatsapp, teks);

// Rapot terbit (UC-N01). Hanya nama depan anak dan jumlah tercapai; detail dibaca di akun orang tua (harus masuk).
export function pesanRapotTerbit(d: { namaOrtu: string; namaAnak: string; periode: string; tercapai: number; total: number; url: string }): string {
  const depan = namaDepan(d.namaOrtu);
  const sapa = depan ? `Bapak/Ibu ${depan}` : "Bapak/Ibu";
  const anak = d.namaAnak.trim().split(/\s+/)[0] ?? d.namaAnak;
  return [
    `Halo ${sapa}! 👋`,
    `Rapot *${anak}* untuk periode *${d.periode}* sudah terbit 🎉 ${anak} sudah menguasai *${d.tercapai} dari ${d.total}* kemampuan yang dinilai.`,
    `Rapot lengkap dan catatan guru bisa dilihat di akun rapot digital:\n🔗 ${d.url}`,
    `Terima kasih sudah mendampingi ${anak} belajar 🙏`,
  ].join("\n\n");
}

// Pengingat akses alumni hampir habis (UC-N04).
export function pesanPengingatAlumni(d: { namaOrtu: string; namaAnak: string; aksesSampai: string; url: string }): string {
  const depan = namaDepan(d.namaOrtu);
  const sapa = depan ? `Bapak/Ibu ${depan}` : "Bapak/Ibu";
  return [
    `Halo ${sapa}! 👋`,
    `Akses akun rapot digital *${d.namaAnak}* di Lensa Baca berakhir pada *${d.aksesSampai}*. Bila perlu, silakan unduh rapot dan sertifikat sebelum tanggal itu:\n🔗 ${d.url}`,
    `Terima kasih sudah belajar bersama Lensa Baca 🙏`,
  ].join("\n\n");
}

// Orang tua memberi tahu Miss Rina setelah mengajukan konsultasi atau meminta jam lain (UC-K05). Topik tidak ikut ditulis.
export function pesanKabariKonsultasi(d: { namaAnak: string; pengajar: string; waktu: string; mintaJamLain: boolean }): string {
  return [
    `Halo Miss Rina 👋`,
    d.mintaJamLain
      ? `Saya orang tua *${d.namaAnak}*. Untuk konsultasi bersama ${d.pengajar}, saya meminta jam lain:\n🗓️ *${d.waktu}*`
      : `Saya orang tua *${d.namaAnak}*. Saya baru mengajukan konsultasi bersama ${d.pengajar} lewat akun rapot digital:\n🗓️ *${d.waktu}*`,
    `Mohon dicek ya, terima kasih 🙏`,
  ].join("\n\n");
}

// Konsultasi (UC-K). Topik tidak ditulis di WhatsApp karena bisa berisi hal pribadi tentang anak; dibaca di akun.
export function pesanKonsultasi(d: {
  namaOrtu: string;
  namaAnak: string;
  pengajar: string;
  status: StatusKonsultasi;
  waktu: string;
  url: string;
}): string {
  const depan = namaDepan(d.namaOrtu);
  const sapa = depan ? `Bapak/Ibu ${depan}` : "Bapak/Ibu";
  const anak = d.namaAnak.trim().split(/\s+/)[0] ?? d.namaAnak;
  const isi: Record<StatusKonsultasi, string> = {
    menunggu_guru: `Pengajuan konsultasi tentang *${anak}* sudah kami terima. ${d.pengajar} akan segera menjawabnya ya.`,
    menunggu_ortu: `${d.pengajar} ingin mengajak berkonsultasi tentang perkembangan *${anak}* di Lensa Baca pada:\n🗓️ *${d.waktu}*\n\nMohon dikonfirmasi lewat akun rapot digital ya. Kalau belum bisa, silakan pilih jam lain di sana.`,
    disetujui: `Konsultasi tentang *${anak}* bersama ${d.pengajar} sudah terjadwal:\n🗓️ *${d.waktu}*\n📍 ${kontak.alamat}`,
    ditolak: `Mohon maaf, pengajuan konsultasi tentang *${anak}* belum bisa kami penuhi. Keterangannya bisa dilihat di akun rapot digital.`,
    dibatalkan: `Mohon maaf, konsultasi tentang *${anak}* pada ${d.waktu} dibatalkan. Keterangannya bisa dilihat di akun rapot digital.`,
    selesai: `Terima kasih sudah berkonsultasi dengan ${d.pengajar} tentang *${anak}*. Catatan hasilnya bisa dilihat di akun rapot digital.`,
  };
  return [`Halo ${sapa}! 👋`, isi[d.status], `🔗 ${d.url}`, `Terima kasih 🙏`].join("\n\n");
}

// Pengingat SPP dari Master (UC-B05). `bulan` = semua bulan yang belum dibayar.
export function pesanPengingatSpp(d: {
  namaOrtu: string;
  namaAnak: string;
  bulan: string[];
  total: string;
  jatuhTempo: string;
  telat: boolean;
  url: string;
}): string {
  const depan = namaDepan(d.namaOrtu);
  const sapa = depan ? `Bapak/Ibu ${depan}` : "Bapak/Ibu";
  const anak = d.namaAnak.trim().split(/\s+/)[0] ?? d.namaAnak;
  return [
    `Halo ${sapa}! 👋`,
    d.telat
      ? `Kami ingin mengingatkan SPP *${anak}* bulan *${d.bulan.join(", ")}* sebesar *${d.total}* yang sudah melewati jatuh tempo (${d.jatuhTempo}).`
      : `Kami ingin mengingatkan SPP *${anak}* bulan *${d.bulan.join(", ")}* sebesar *${d.total}*, jatuh tempo *${d.jatuhTempo}*.${d.bulan.length > 1 ? " Bulan sebelumnya sudah melewati jatuh tempo." : ""}`,
    `Cara bayar dan status SPP bisa dilihat di akun orang tua:\n🔗 ${d.url}`,
    `Kalau sudah membayar, mohon abaikan pesan ini. Terima kasih 🙏`,
  ].join("\n\n");
}

// Orang tua memberi tahu Miss Rina setelah mengirim bukti pembayaran SPP (UC-B04).
export function pesanKabariSpp(d: { namaAnak: string; bulan: string; metode: string }): string {
  return [
    `Halo Miss Rina 👋`,
    `Saya orang tua *${d.namaAnak}*. SPP bulan *${d.bulan}* sudah saya bayar lewat ${d.metode}, buktinya sudah saya kirim di akun orang tua.`,
    `Mohon dicek ya, terima kasih 🙏`,
  ].join("\n\n");
}
