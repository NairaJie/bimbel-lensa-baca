// Semua data lembaga untuk website ada di sini.
//
// PROTOTIPE: sebagian isi di bawah adalah DATA DUMMY untuk keperluan tampilan.
// Terkonfirmasi dari lembaga: nama, pendiri, fokus calistung, ±90 siswa, 3 pengajar,
// dan semua yang bertanda "SPANDUK" (diambil dari foto spanduk lembaga: alamat, kontak,
// maks. 6 murid per sesi, fasilitas, bonus gratis, kelas pra sekolah).
// Ganti sisanya dengan hasil wawancara 10 Nov (W1–W42) sebelum website dipublikasikan.
// Bagian bertanda "DUMMY" wajib diganti.

export const ISI = (kode: string, keterangan: string) => `[ISI-${kode}] ${keterangan}`;
export const isPlaceholder = (teks: string) => teks.startsWith("[ISI-");

export const lembaga = {
  nama: "Lensa Baca",
  namaLengkap: "Bimbingan Belajar Lensa Baca",
  pendiri: "Miss Rina",
  // Terkonfirmasi (kunjungan 28 Okt 2026)
  deskripsi:
    "Bimbel calistung untuk anak yang belum bisa, belum lancar, atau ingin makin mantap membaca, menulis, dan berhitung.",
  // DUMMY (W1)
  cerita: [
    "Lensa Baca bermula dari ruang tamu Miss Rina, yang mengajar anak-anak tetangga membaca setelah sekolah.",
    "Kelasnya sengaja dibuat kecil. Setiap anak dikenali kemampuannya satu per satu, jadi pengajar tahu kapan harus mengulang dan kapan boleh melangkah lebih jauh.",
  ],
  statistik: [
    { angka: "±90", label: "siswa" }, // terkonfirmasi, perlu dicek ulang (W6)
    { angka: "3", label: "pengajar" }, // terkonfirmasi
    { angka: "6", label: "anak per sesi, paling banyak" }, // SPANDUK
    { angka: "2019", label: "mulai mengajar" }, // DUMMY (W1)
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
// DUMMY: jam sesi, kapasitas, kelas per sesi, dan jumlah terisi semuanya contoh (W3, W4, W6).
// Nanti angka "terisi" dihitung dari database pendaftar yang berstatus aktif, bukan ditulis di sini.

export const hariBelajar = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export const kelasSlot = {
  // Kapasitas 6 murid per sesi: SPANDUK. Nama kelas dan rentang usia: DUMMY. Spanduk hanya menyebut "kelas pra sekolah".
  pemula: { nama: "Kelas Pra Sekolah", usia: "4–6 tahun", kapasitas: 6 },
  lancar: { nama: "Lancar Membaca", usia: "6–8 tahun", kapasitas: 6 },
  lanjutan: { nama: "Calistung Lanjutan", usia: "7–10 tahun", kapasitas: 6 },
} as const;

export type KelasId = keyof typeof kelasSlot;

const jamSesi: { mulai: string; selesai: string; kelas: KelasId }[] = [
  { mulai: "10.00", selesai: "11.00", kelas: "pemula" },
  { mulai: "11.30", selesai: "12.30", kelas: "pemula" },
  { mulai: "13.30", selesai: "14.30", kelas: "lancar" },
  { mulai: "15.00", selesai: "16.00", kelas: "lancar" },
  { mulai: "16.30", selesai: "17.30", kelas: "lanjutan" },
];

// Baris = sesi (urutan sama dengan jamSesi), kolom = hari (Senin sampai Sabtu).
// Seluruh slot dibuka tersedia (0 terisi awal); angka terisi bertambah dari pendaftar yang dikonfirmasi admin.
const terisi = [
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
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
    .join(" dan ");

/* -------------------------------------------------------------------------- */

// DUMMY (W3, W4, W8). Nama program, usia, dan biaya masih contoh.
export const program: {
  nama: string;
  ringkas: string;
  usia: string;
  format: string;
  biaya: string;
  kelasId: KelasId | null;
}[] = [
  {
    nama: kelasSlot.pemula.nama,
    ringkas: "Khusus kelas pra sekolah. Metode belajar baca, tulis, dan berhitung yang lebih efektif dan menyenangkan.", // SPANDUK
    usia: kelasSlot.pemula.usia,
    format: `Kelompok, maks. ${kelasSlot.pemula.kapasitas} anak`,
    biaya: "Rp 250.000 / bulan",
    kelasId: "pemula",
  },
  {
    nama: kelasSlot.lancar.nama,
    ringkas: "Untuk anak yang sudah kenal huruf tapi belum lancar merangkai kata.",
    usia: kelasSlot.lancar.usia,
    format: `Kelompok, maks. ${kelasSlot.lancar.kapasitas} anak`,
    biaya: "Rp 300.000 / bulan",
    kelasId: "lancar",
  },
  {
    nama: kelasSlot.lanjutan.nama,
    ringkas: "Memantapkan membaca, menulis, dan berhitung untuk anak yang sudah lancar.",
    usia: kelasSlot.lanjutan.usia,
    format: `Kelompok, maks. ${kelasSlot.lanjutan.kapasitas} anak`,
    biaya: "Rp 300.000 / bulan",
    kelasId: "lanjutan",
  },
  {
    nama: "Kelas Privat",
    ringkas: "Satu pengajar untuk satu anak, materi mengikuti kebutuhan anak.",
    usia: "Semua usia",
    format: "Privat, 1 anak",
    biaya: "Rp 100.000 / pertemuan",
    kelasId: null,
  },
];

// Alur pendaftaran online (rancangan TO-BE, Bab II 2.7). Langkah 4 menunggu W27 (dummy).
export const alurDaftar = [
  {
    judul: "Pilih sesi",
    teks: "Pilih sesi yang masih punya slot kosong. Sesi yang penuh tidak bisa dipilih.",
  },
  {
    judul: "Isi formulir",
    teks: "Data anak dan orang tua atau wali. Anda perlu menyetujui penggunaan data anak sebelum mengirim.",
  },
  {
    judul: "Pre-test, jika mau",
    teks: "Soal singkat berbentuk gambar, dikerjakan anak bersama Anda. Boleh dilewati.",
  },
  {
    judul: "Simpan kode",
    teks: "Kode pendaftaran jadi bukti Anda sudah mendaftar. Lembaga lalu menghubungi lewat WhatsApp untuk menjadwalkan test class.", // DUMMY (W27), perlu dicek: apa bedanya test class dengan tes langsung
  },
];

// Pertanyaan umum orang tua, dikelompokkan per topik. Jawaban DUMMY kecuali yang bertanda SPANDUK; perlu dicek ke lembaga.
export const tanyaKelompok = [
  {
    nama: "Slot",
    item: [
      {
        q: "Sesi yang saya mau sudah penuh. Bagaimana?",
        a: "Pendaftaran untuk sesi itu ditutup dulu. Pilih sesi lain yang masih punya slot kosong, atau tunggu sampai sesi itu dibuka lagi.",
      },
      {
        q: "Kapan sesi yang penuh dibuka lagi?",
        a: "Saat ada siswa yang lulus atau keluar dari sesi itu. Slot yang kosong langsung tampil di papan slot di atas.",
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
        q: "Apakah ada biaya pendaftaran?",
        a: "Tidak. Biaya pendaftaran, test class, buku belajar (buku tulis kotak), dan perlengkapan tulis semuanya gratis.", // SPANDUK
      },
      {
        q: "Bisa mencoba dulu sebelum daftar?",
        a: "Bisa, lewat test class yang gratis. Tanyakan jadwalnya lewat WhatsApp.", // SPANDUK (jadwal test class: tanya lembaga)
      },
      {
        q: "Apakah pre-test wajib?",
        a: "Tidak. Pre-test hanya memberi gambaran awal kemampuan anak. Hasilnya bukan penentu diterima atau tidak, dan bukan penentu kelas. Kemampuan anak tetap dinilai langsung oleh pengajar di lokasi.",
      },
      {
        q: "Data anak saya disimpan di mana dan siapa yang bisa melihat?",
        a: "Data hanya dipakai untuk pendaftaran dan hanya dapat dilihat admin lembaga. Anda diminta menyetujui penggunaan data sebelum formulir terkirim.",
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
        q: "Berapa lama sampai anak lancar membaca?",
        a: "Tiap anak berbeda. Pengajar menyampaikan perkembangan anak secara berkala, dan lamanya bergantung pada titik awal dan kebiasaan berlatih di rumah.",
      },
    ],
  },
];

// Alamat dan nomor kontak: SPANDUK. Jam buka: DUMMY (W7), spanduk tidak menyebutnya.
export const kontak = {
  alamat: "Ruko Tiban Global Blok E No. 5, Kelurahan Tiban Indah, Kecamatan Sekupang, Batam, Kepulauan Riau",
  jam: "Senin–Sabtu, 09.30–18.00",
  // Kontak utama untuk tombol WhatsApp (format 62xxxxxxxxxx)
  whatsapp: "6281261423116",
  // Nomor uji coba formulir pendaftaran (0822-6803-4187). Ganti ke `whatsapp` saat rilis resmi.
  whatsappPendaftaran: "6282268034187",
  telepon: "0812-6142-3116",
  hubungi: [
    { nama: "Rina", telepon: "0812-6142-3116", whatsapp: "6281261423116" },
    { nama: "Nini", telepon: "0815-3666-4907", whatsapp: "6281536664907" },
  ],
  // Pencarian Google Maps dari alamat di spanduk. Ganti dengan tautan lokasi resmi dari lembaga kalau sudah ada.
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Ruko+Tiban+Global+Blok+E+No+5+Tiban+Indah+Sekupang+Batam",
  // Peta tersemat (tanpa API key). Ganti dengan embed dari "Bagikan > Sematkan peta" kalau lembaga sudah punya pin resmi.
  mapsEmbed:
    "https://www.google.com/maps?q=Ruko+Tiban+Global+Blok+E+No+5+Tiban+Indah+Sekupang+Batam&output=embed",
};

// SPANDUK: fasilitas lembaga
export const fasilitas = [
  "Ruang belajar luas dan nyaman",
  "Ruang tunggu dengan area bermain anak",
  "Satu sesi belajar maksimal 6 murid",
  "Pengajar berpengalaman",
  "Dilengkapi CCTV",
];

// SPANDUK: yang gratis untuk pendaftar
export const bonusGratis = [
  "Biaya pendaftaran",
  "Test class",
  "Buku belajar (buku tulis kotak)",
  "Perlengkapan tulis",
];

// DUMMY (W3, W5): alur belajar di kelas. Cocokkan dengan cara mengajar Miss Rina.
export const alurBelajar = [
  {
    judul: "Dikenali dulu",
    teks: "Pengajar melihat langsung kemampuan anak, supaya tahu mulai dari mana.",
  },
  {
    judul: "Berlatih bertahap",
    teks: "Belajar dalam kelompok kecil, selangkah demi selangkah, dari huruf sampai kalimat.",
  },
  {
    judul: "Diulang sampai mantap",
    teks: "Materi diulang bila perlu dan baru lanjut saat anak siap.",
  },
  {
    judul: "Orang tua dikabari",
    teks: "Perkembangan anak disampaikan secara berkala kepada Anda.",
  },
];

// Pre-test versi minimal (keputusan D9): dua jalur, ringkasan per aspek, tanpa level, bukan penentu penerimaan.
// Soal dan kunci berasal dari lembaga (Q-G); fitur belum dibuat (sprint 3).
export const preTest = {
  judul: "Pre-test singkat, hasilnya untuk Anda",
  teks: "Saat mendaftar, Anda bisa mencoba pre-test untuk melihat gambaran awal kemampuan anak. Hasilnya berupa ringkasan per kemampuan, bukan nilai lulus atau tidak.",
  aspek: ["Mengenal huruf", "Merangkai suku kata", "Berhitung"],
  jalur: [
    {
      judul: "Dikerjakan anak, didampingi Anda",
      teks: "Anak menjawab soal bergambar sementara Anda menemani di sampingnya.",
    },
    {
      judul: "Diisi Anda dari pengamatan",
      teks: "Cocok kalau anak belum mau duduk lama. Anda mengisi berdasarkan yang Anda lihat sehari-hari.",
    },
  ],
  catatan: "Pre-test bukan penentu diterima atau kelas. Kemampuan anak tetap dinilai langsung oleh pengajar di lokasi.",
};

// Galeri menunggu foto dari lembaga. Jangan pakai foto anak tanpa izin orang tua.
export const galeri = ["Suasana kelas", "Anak berlatih menulis", "Permainan huruf", "Ruang belajar"];
