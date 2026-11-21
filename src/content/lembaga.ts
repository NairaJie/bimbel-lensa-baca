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
// Sistem pendaftaran berbasis slot: tiap hari ada beberapa sesi, tiap sesi punya kapasitas tetap.
// Pendaftaran hanya dibuka untuk sesi yang masih punya slot kosong. Slot kosong baru muncul
// saat ada siswa yang lulus atau keluar.
//
// DUMMY: jam sesi, kelas per sesi, dan jumlah terisi semuanya contoh.
// Papan slot hanya info perkiraan. Angka diubah admin (bukan otomatis dari pendaftar online).
// TODO(konfirmasi Miss Rina): jam sesi asli dan hari buka.
export const slotDiperbarui = "21 November 2026"; // DUMMY: nanti diambil dari data yang diubah admin

export const hariBelajar = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export const kelasSlot = {
  // Keputusan user (22 Nov 2026): tidak ada pembagian kelas lain, semua disamaratakan jadi Pra Sekolah, mulai usia 4 tahun.
  // Kapasitas 6 murid per sesi: SPANDUK.
  pemula: { nama: "Kelas Pra Sekolah", usia: "Mulai 4 tahun", kapasitas: 6 },
} as const;

export type KelasId = keyof typeof kelasSlot;

// DUMMY: lima sesi, tiap sesi 90 menit (BROSUR), mulai pukul 08.00. Jam asli menunggu Miss Rina.
const jamSesi: { mulai: string; selesai: string; kelas: KelasId }[] = [
  { mulai: "08.00", selesai: "09.30", kelas: "pemula" },
  { mulai: "09.30", selesai: "11.00", kelas: "pemula" },
  { mulai: "11.00", selesai: "12.30", kelas: "pemula" },
  { mulai: "12.30", selesai: "14.00", kelas: "pemula" },
  { mulai: "14.00", selesai: "15.30", kelas: "pemula" },
];

// Baris = sesi (urutan sama dengan jamSesi), kolom = hari (Senin sampai Sabtu).
// DUMMY: angka terisi awal. Pendaftar yang dikonfirmasi admin ditambahkan di atas angka ini.
const terisi = [
  [6, 6, 5, 6, 6, 4],
  [6, 5, 6, 6, 6, 6],
  [6, 6, 6, 6, 6, 5],
  [6, 6, 6, 5, 6, 6],
  [6, 6, 5, 6, 6, 6],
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

export type JadwalHari = { hari: string; sesi: Sesi[]; kosong: number };

export const jadwal: JadwalHari[] = hariBelajar.map((hari, h) => {
  const sesi = jamSesi.map((j, s): Sesi => {
    const k = kelasSlot[j.kelas];
    const isi = terisi[s][h];
    return {
      id: `${hari}-${j.mulai}`,
      mulai: j.mulai,
      selesai: j.selesai,
      kelasId: j.kelas,
      kelas: k.nama,
      usia: k.usia,
      kapasitas: k.kapasitas,
      terisi: isi,
      kosong: k.kapasitas - isi,
    };
  });
  return { hari, sesi, kosong: sesi.reduce((n, s) => n + s.kosong, 0) };
});

const semuaSesi = jadwal.flatMap((d) => d.sesi.map((s) => ({ hari: d.hari, ...s })));

export const ringkasSlot = {
  kosong: semuaSesi.reduce((n, s) => n + s.kosong, 0),
  kapasitas: semuaSesi.reduce((n, s) => n + s.kapasitas, 0),
  // Sesi pertama (urut hari lalu jam) yang masih punya slot
  sesiTerdekat: semuaSesi.find((s) => s.kosong > 0) ?? null,
  // Hari pertama yang punya slot kosong, dipakai sebagai tab awal
  hariAwal: Math.max(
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
  sppCatatan: "Naik Rp 50.000 setiap awal tahun.",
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
        q: "Sesi yang saya mau sudah penuh. Bagaimana?",
        a: "Anda bisa masuk daftar tunggu untuk sesi itu, atau memilih sesi lain. Ketersediaan kursi dikonfirmasi admin lewat WhatsApp.",
      },
      {
        q: "Apakah angka slot di papan pasti akurat?",
        a: "Angka slot adalah perkiraan dan diperbarui admin. Kursi dipastikan oleh admin saat menghubungi Anda.",
      },
      {
        q: "Berapa anak dalam satu sesi?",
        a: "Paling banyak 6 anak, supaya pengajar bisa mendampingi satu per satu.", // SPANDUK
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
  // TODO(konfirmasi Miss Rina): tautan peta resmi. Pencarian Google Maps dari alamat di spanduk. Ganti dengan tautan lokasi resmi dari lembaga kalau sudah ada.
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Ruko+Tiban+Global+Blok+E+No+5+Tiban+Indah+Sekupang+Batam",
  // Peta tersemat (tanpa API key). Ganti dengan embed dari "Bagikan > Sematkan peta" kalau lembaga sudah punya pin resmi.
  mapsEmbed:
    "https://www.google.com/maps?q=Ruko+Tiban+Global+Blok+E+No+5+Tiban+Indah+Sekupang+Batam&output=embed",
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
