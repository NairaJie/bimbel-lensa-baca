// Semua data lembaga untuk website ada di sini.
// Teks yang diawali "[ISI-Wn]" BELUM ADA datanya: ganti dengan jawaban wawancara nomor n
// (lihat pedoman-wawancara-10nov di Project). Jangan isi dengan data karangan.

export const ISI = (kode: string, keterangan: string) => `[ISI-${kode}] ${keterangan}`;
export const isPlaceholder = (teks: string) => teks.startsWith("[ISI-");

export const lembaga = {
  nama: "Lensa Baca",
  namaLengkap: "Bimbingan Belajar Lensa Baca",
  tagline: "Bimbingan calistung untuk anak",
  // Terkonfirmasi (kunjungan 28 Okt 2026)
  deskripsi:
    "Kami mendampingi anak belajar membaca, menulis, dan berhitung. Mulai dari anak yang belum bisa calistung sama sekali sampai yang belum lancar, hingga anak lancar calistung.",
  pendiri: "Miss Rina",
  sejarah: ISI("W1", "Sejarah singkat dan tahun berdiri"),
  visiMisi: ISI("W2", "Visi dan misi (hapus bagian ini jika lembaga belum punya)"),
  // Terkonfirmasi; angka siswa perlu dicek ulang (W6)
  statistik: [
    { angka: "±90", label: "Siswa" },
    { angka: "3", label: "Pengajar" },
  ],
};

// Terkonfirmasi: fokus layanan calistung
export const aspek = [
  { judul: "Membaca", ikon: "📖", teks: "Mengenal huruf, suku kata, sampai membaca kata dan kalimat." },
  { judul: "Menulis", ikon: "✏️", teks: "Melatih menulis huruf dan kata dengan benar." },
  { judul: "Berhitung", ikon: "🔢", teks: "Mengenal angka dan berhitung dasar." },
];

// Program: menunggu W3 (nama, format, jadwal), W4 (usia), W8 (biaya boleh tampil atau tidak)
export const program = [
  {
    nama: ISI("W3", "Nama program 1"),
    sasaran: ISI("W4", "Sasaran / usia"),
    format: ISI("W3", "Privat / kelompok"),
    jadwal: ISI("W3", "Jadwal dan durasi"),
  },
  {
    nama: ISI("W3", "Nama program 2"),
    sasaran: ISI("W4", "Sasaran / usia"),
    format: ISI("W3", "Privat / kelompok"),
    jadwal: ISI("W3", "Jadwal dan durasi"),
  },
];

// Alur pendaftaran online (rancangan TO-BE, Bab II 2.7). Langkah 4 menunggu W27.
export const alurDaftar = [
  { judul: "Isi formulir", teks: "Isi data anak dan orang tua/wali secara online, lalu setujui penggunaan data." },
  { judul: "Pre-test (opsional)", teks: "Kerjakan pre-test singkat untuk gambaran awal kemampuan calistung anak." },
  { judul: "Dapat kode pendaftaran", teks: "Simpan kode pendaftaran Anda sebagai bukti telah mendaftar." },
  { judul: "Dihubungi lembaga", teks: ISI("W27", "Tindak lanjut setelah mendaftar") },
];

export const kontak = {
  alamat: ISI("W7", "Alamat lengkap"),
  jam: ISI("W7", "Jam operasional"),
  telepon: ISI("W7", "Nomor telepon / WhatsApp"),
  // Isi nomor dalam format 62xxxxxxxxxx agar tombol WhatsApp aktif
  whatsapp: "",
  mapsUrl: "",
};
