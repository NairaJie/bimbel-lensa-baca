// Semua data lembaga untuk website ada di sini.
//
// PROTOTIPE: sebagian isi di bawah masih DATA DUMMY untuk keperluan tampilan.
// Terkonfirmasi (spanduk + wawancara lanjutan Miss Rina, 21 Nov 2026): tanggal berdiri, alamat, jam,
// kontak, SPP, biaya pendaftaran, ±90 siswa, 3 pengajar, maks. 6 anak per kelas, usia mulai 4 tahun,
// test class gratis 30 menit, sertifikat dan video perpisahan, materi persiapan SD.
// Yang masih menunggu konfirmasi ditandai TODO(konfirmasi Miss Rina). Bagian "DUMMY" wajib diganti.

export const ISI = (kode: string, keterangan: string) => `[ISI-${kode}] ${keterangan}`;
export const isPlaceholder = (teks: string) => teks.startsWith("[ISI-");

export const lembaga = {
  nama: "Lensa Baca",
  namaLengkap: "Bimbingan Belajar Lensa Baca",
  pendiri: "Miss Rina",
  // Terkonfirmasi (kunjungan 28 Okt 2026)
  deskripsi:
    "Bimbel calistung untuk anak yang belum bisa, belum lancar, atau ingin makin mantap membaca, menulis, dan berhitung.",
  statistik: [
    { angka: "±90", label: "siswa" }, // terkonfirmasi
    { angka: "3", label: "pengajar" }, // terkonfirmasi
    { angka: "6", label: "anak per sesi, paling banyak" }, // SPANDUK
    { angka: "2023", label: "berdiri sejak 1 Agustus" }, // terkonfirmasi (wawancara lanjutan)
  ],
};

// Terkonfirmasi: fokus layanan calistung. Contoh tampilan di sini juga dummy.
export const aspek = [
  {
    judul: "Membaca",
    contoh: "ba bi bu",
    teks: "Dari mengenal huruf dan suku kata sampai membaca kalimat sendiri.",
  },
  {
    judul: "Menulis",
    contoh: "Aa",
    teks: "Melatih pegangan pensil, bentuk huruf, lalu menulis kata dengan rapi.",
  },
  {
    judul: "Berhitung",
    contoh: "2 + 3",
    teks: "Mengenal angka, membilang, lalu penjumlahan dan pengurangan dasar.",
  },
];

/* -------------------------------------------------------------------------- */
/* Slot sesi                                                                  */
/* -------------------------------------------------------------------------- */
// Sistem pendaftaran berbasis kelas pengajar tetap (Senin – Jumat):
// tiap pengajar membuka 5 sesi per hari, tiap sesi maksimal 6 anak (= 30 murid/pengajar, total ±90 murid).
// Anak yang masuk di 1 sesi (mis. Sesi 2, 10.00–11.30 dengan Miss Rina) selalu belajar Senin–Jumat di jam & pengajar yang sama.
// Pendaftaran baru atau daftar tunggu dibuka ketika ada kursi kosong pada sesi tersebut.
export const slotDiperbarui = "21 November 2026";

export const hariBelajarTeks = "Senin – Jumat";

export const pengajarBawaan = ["Miss Rina", "Miss Julia", "Miss Niki"] as const;

export const kelasSlot = {
  // Keputusan user (22 Nov 2026): tidak ada pembagian kelas lain, semua disamaratakan jadi Pra Sekolah, mulai usia 4 tahun.
  // Kapasitas 6 murid per sesi: SPANDUK.
  pemula: { nama: "Kelas Pra Sekolah", usia: "Mulai 4 tahun", kapasitas: 6 },
} as const;

export type KelasId = keyof typeof kelasSlot;

// Lima sesi tetap setiap hari Senin – Jumat (masing-masing 90 menit).
const jamSesi: { namaSesi: string; mulai: string; selesai: string; kelas: KelasId }[] = [
  { namaSesi: "Sesi 1", mulai: "08.00", selesai: "09.30", kelas: "pemula" },
  { namaSesi: "Sesi 2", mulai: "10.00", selesai: "11.30", kelas: "pemula" },
  { namaSesi: "Sesi 3", mulai: "12.30", selesai: "14.00", kelas: "pemula" },
  { namaSesi: "Sesi 4", mulai: "14.00", selesai: "15.30", kelas: "pemula" },
  { namaSesi: "Sesi 5", mulai: "16.00", selesai: "17.30", kelas: "pemula" },
];

// Baris = sesi (Sesi 1..5), kolom = pengajar (Miss Rina, Miss Julia, Miss Niki).
// Total 6 murid x 5 sesi = 30 murid/pengajar, 30 x 3 pengajar = 90 murid.
const terisi = [
  [6, 6, 6],
  [6, 5, 6],
  [5, 6, 6],
  [6, 6, 5],
  [6, 5, 6],
];

export type Sesi = {
  id: string;
  mulai: string;
  selesai: string;
  kelasId: KelasId;
  kelas: string;
  usia: string;
  kapasitas: number;
  terisi: number;
  kosong: number;
};

export type JadwalPengajar = { pengajar: string; sesi: Sesi[]; kosong: number; kapasitas: number };

function buatSlugIdPengajar(nama: string): string {
  return nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

export const jadwal: JadwalPengajar[] = pengajarBawaan.map((pengajar, p) => {
  const sesi = jamSesi.map((j, s): Sesi => {
    const k = kelasSlot[j.kelas];
    const isi = terisi[s][p];
    return {
      id: `${buatSlugIdPengajar(pengajar)}-${j.mulai}`,
      mulai: j.mulai,
      selesai: j.selesai,
      kelasId: j.kelas,
      kelas: j.namaSesi,
      usia: k.usia,
      kapasitas: k.kapasitas,
      terisi: isi,
      kosong: k.kapasitas - isi,
    };
  });
  return {
    pengajar,
    sesi,
    kosong: sesi.reduce((n, s) => n + s.kosong, 0),
    kapasitas: sesi.reduce((n, s) => n + s.kapasitas, 0),
  };
});

const semuaSesi = jadwal.flatMap((d) => d.sesi.map((s) => ({ pengajar: d.pengajar, ...s })));

export const ringkasSlot = {
  kosong: semuaSesi.reduce((n, s) => n + s.kosong, 0),
  kapasitas: semuaSesi.reduce((n, s) => n + s.kapasitas, 0),
  sesiTerdekat: semuaSesi.find((s) => s.kosong > 0) ?? null,
  pengajarAwal: Math.max(
    0,
    jadwal.findIndex((d) => d.kosong > 0),
  ),
};

export const kosongPerKelas = (id: KelasId) =>
  semuaSesi.filter((s) => s.kelasId === id).reduce((n, s) => n + s.kosong, 0);

export const jamKelas = (id: KelasId) =>
  jamSesi
    .filter((j) => j.kelas === id)
    .map((j) => j.mulai)
    .join(", ");

/* -------------------------------------------------------------------------- */

// Terkonfirmasi (wawancara lanjutan Miss Rina, 21 Nov 2026)
export const biaya = {
  spp: "Rp 250.000 / bulan",
  sppCatatan: "", // keputusan user (30 Nov 2026): kenaikan tahunan tidak ditampilkan
  pendaftaran: "Rp 50.000",
  usia: "Mulai usia 4 tahun.",
  durasi: "90 menit per sesi", // BROSUR
  menit: "90 menit",
  kuota: "Kuota terbatas", // BROSUR
};

// BROSUR: manfaat belajar di Lensa Baca
export const manfaat = {
  tagline: "Mengajarkan dasar yang kuat, untuk prestasi yang hebat.",
  item: [
    "Membangun kemampuan dasar calistung yang kuat",
    "Meningkatkan kepercayaan diri",
    "Melatih konsentrasi dan kemandirian",
    "Membiasakan anak belajar dengan disiplin",
    "Persiapan terbaik sebelum masuk SD",
  ],
};

// Hanya satu kelas (Pra Sekolah, mulai 4 tahun). Harga per kelas tidak ditampilkan; tampil SPP di bawah.
export const program: {
  nama: string;
  ringkas: string;
  usia: string;
  format: string;
  kelasId: KelasId;
}[] = [
  {
    nama: kelasSlot.pemula.nama,
    ringkas: "Khusus kelas pra sekolah. Metode belajar baca, tulis, dan berhitung yang lebih efektif dan menyenangkan.", // SPANDUK
    usia: kelasSlot.pemula.usia,
    format: `Kelompok, maks. ${kelasSlot.pemula.kapasitas} anak, ${biaya.durasi}`,
    kelasId: "pemula",
  },
];

// Alur pendaftaran online (jalur tambahan; pendaftaran langsung di lokasi tetap ada). Formulir belum dibuat.
export const alurDaftar = [
  {
    judul: "Pilih sesi",
    teks: "Pilih sesi yang Anda mau. Sesi yang penuh tetap bisa dipilih dan masuk daftar tunggu.",
  },
  {
    judul: "Isi formulir",
    teks: "Data anak dan orang tua atau wali. Anda perlu menyetujui penggunaan data anak sebelum mengirim.",
  },
  {
    judul: "Simpan kode pendaftaran",
    teks: "Kode ini jadi bukti Anda sudah mengajukan pendaftaran.",
  },
  {
    judul: "Admin menghubungi Anda",
    teks: "Admin menghubungi lewat WhatsApp untuk konfirmasi dan jadwal test class. Ketersediaan kursi dikonfirmasi admin.",
  },
];

// Pertanyaan umum orang tua, dikelompokkan per topik.
export function tanyaKelompokDengan(b: { spp: string; sppCatatan: string; pendaftaran: string }) {
  return [
  {
    nama: "Slot",
    item: [
      {
        q: "Bagaimana pembagian jadwal belajarnya?",
        a: "Anak belajar setiap Senin – Jumat pada jam sesi dan bersama pengajar yang sama (mis. Sesi 2 pukul 10.00–11.30 dengan Miss Rina), bukan berpindah-pindah jam atau hari.",
      },
      {
        q: "Sesi yang saya mau sudah penuh. Bagaimana?",
        a: "Anda bisa masuk daftar tunggu untuk sesi pengajar tersebut, atau memilih sesi lain yang masih kosong. Bila ada kursi yang kosong (mis. murid lulus), admin menawarkan ke daftar tunggu lewat WhatsApp.",
      },
      {
        q: "Apakah angka slot di papan pasti akurat?",
        a: "Angka slot diperbarui oleh admin. Kursi dipastikan oleh admin saat menghubungi Anda.",
      },
      {
        q: "Berapa anak dalam satu sesi?",
        a: "Paling banyak 6 anak per sesi (5 sesi per pengajar = maksimal 30 murid per pengajar).", // SPANDUK
      },
    ],
  },
  {
    nama: "Pendaftaran",
    item: [
      {
        q: "Berapa biaya pendaftaran dan SPP?",
        a: `Biaya pendaftaran ${b.pendaftaran}. SPP ${b.spp}.${b.sppCatatan ? ` ${b.sppCatatan}` : ""}`,
      },
      {
        q: "Berapa lama satu kali belajar?",
        a: "90 menit (1,5 jam) per sesi, tidak terlalu lama dan tidak terlalu singkat.", // BROSUR
      },
      {
        q: "Anak usia berapa yang bisa daftar?",
        a: biaya.usia,
      },
      {
        q: "Bisa mencoba dulu sebelum daftar?",
        a: "Bisa, lewat test class yang gratis selama 30 menit. Tanyakan jadwalnya lewat WhatsApp.",
      },
      {
        q: "Apakah harus daftar online?",
        a: "Tidak. Anda tetap bisa mendaftar langsung di lokasi. Pendaftaran online adalah jalur tambahan, dan konfirmasi akhirnya dilakukan admin lewat WhatsApp.",
      },
      {
        q: "Data anak saya disimpan di mana dan siapa yang bisa melihat?",
        a: "Data hanya dipakai untuk pendaftaran dan hanya dapat dilihat admin lembaga.",
      },
    ],
  },
  {
    nama: "Belajar",
    item: [
      {
        q: "Anak saya belum kenal huruf sama sekali. Boleh ikut?",
        a: "Boleh. Kelas Pra Sekolah dirancang untuk anak yang baru mulai, dari mengenal bentuk huruf dan angka.",
      },
      {
        q: "Apa yang didapat anak setelah lulus?",
        a: "Sertifikat dan video perpisahan, keduanya gratis. Setelah materi calistung, anak diperkenalkan materi persiapan SD.",
      },
    ],
  },
  ];
}

// Nilai bawaan (sebelum admin mengubah biaya)
export const tanyaKelompok = tanyaKelompokDengan(biaya);


const titikPeta = encodeURIComponent("4XCJ+JQ Tiban Indah, Batam City, Riau Islands, Indonesia");

// Alamat: terkonfirmasi. Jam operasional 08.00–17.30 terkonfirmasi.
// TODO(konfirmasi Miss Rina): hari buka belum dikonfirmasi, jadi tidak ditampilkan.
export const kontak = {
  alamat: "Ruko Tiban Global Blok E No. 5, Kelurahan Tiban Indah, Kecamatan Sekupang, Batam, Kepulauan Riau",
  jam: "08.00–17.30",
  // Kontak utama untuk tombol WhatsApp (format 62xxxxxxxxxx)
  whatsapp: "6281261423116",
  telepon: "0812-6142-3116",
  hubungi: [{ nama: "Miss Rina", telepon: "0812-6142-3116", whatsapp: "6281261423116" }],
  instagram: { handle: "@bimbelensabaca", url: "https://www.instagram.com/bimbelensabaca" },
  mapsUrl: `https://www.google.com/maps/search/?api=1&query=${titikPeta}`,
  mapsEmbed: `https://www.google.com/maps?q=${titikPeta}&z=17&output=embed`,
};

// SPANDUK: fasilitas lembaga
// TODO(konfirmasi Miss Rina): CCTV serta ruang tunggu dan area bermain belum dikonfirmasi ulang.
export const fasilitas = [
  "Ruang belajar luas dan nyaman",
  "Ruang tunggu dengan area bermain anak",
  "Satu sesi belajar maksimal 6 murid",
  "Pengajar berpengalaman",
  "Dilengkapi CCTV",
];

// Test class, sertifikat, dan video perpisahan terkonfirmasi.
// TODO(konfirmasi Miss Rina): buku belajar dan perlengkapan tulis gratis (dari spanduk) belum dikonfirmasi.
export const bonusGratis = [
  "Test class (30 menit)",
  "Buku belajar (buku tulis kotak)",
  "Perlengkapan tulis",
  "Sertifikat kelulusan",
  "Video perpisahan",
];

// DUMMY (W3, W5): alur belajar di kelas. Cocokkan dengan cara mengajar Miss Rina.
export const alurBelajar = [
  {
    judul: "Dikenali dulu",
    teks: "Pengajar melihat langsung kemampuan anak, supaya tahu mulai dari mana.",
  },
  {
    judul: "Berlatih bertahap",
    teks: "Belajar dalam kelompok kecil dengan metode menyenangkan, media menarik, dan aktivitas interaktif yang disukai anak.", // BROSUR
  },
  {
    judul: "Diulang sampai mantap",
    teks: "Materi diulang bila perlu dan baru lanjut saat anak siap.",
  },
  {
    judul: "Lanjut ke persiapan SD",
    teks: "Setelah materi calistung, anak diperkenalkan materi persiapan SD: Pancasila, rukun iman, dan rukun Islam.",
  },
];

// Foto kegiatan dari lembaga (public/galeri). TODO(konfirmasi Miss Rina): izin penggunaan foto anak dan pengajar belum dikonfirmasi.
export const galeri = [
  { src: "/galeri/foto-bersama.webp", judul: "Foto bersama pengajar", alt: "Tiga pengajar Lensa Baca berfoto bersama murid di depan balon huruf Lensa Baca" },
  { src: "/galeri/belajar-menulis.webp", judul: "Belajar menulis", alt: "Pengajar mendampingi murid menulis di meja hijau" },
  { src: "/galeri/mewarnai.webp", judul: "Mewarnai bersama", alt: "Murid mewarnai gambar di meja hijau" },
  { src: "/galeri/belajar-bersama.webp", judul: "Belajar dalam kelompok kecil", alt: "Pengajar mendampingi murid menulis di meja biru" },
];
