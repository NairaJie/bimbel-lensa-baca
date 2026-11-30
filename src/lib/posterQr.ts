// Menggambar poster pendaftaran ukuran A5 di <canvas> (hanya di browser), lalu bisa diunduh sebagai PNG atau PDF.
// Satu gambar yang sama dipakai untuk pratinjau, cetak, dan unduhan.
import { biaya, kontak, lembaga, manfaat } from "@/content/lembaga";

// A5 (148 x 210 mm) pada 300 dpi
export const LEBAR_POSTER = 1748;
export const TINGGI_POSTER = 2480;

const WARNA = {
  violet: "#6a4be0",
  violetTua: "#3b2594",
  tinta: "#2b2350",
  kertas: "#fbf8ff",
  lilac: "#ece6fd",
  pink: "#ffd1e3",
  mint: "#cdf3e5",
  lemon: "#ffe66d",
  putih: "#ffffff",
};

export type IsiPoster = {
  mode: "poster" | "kartu";
  judul: string;
  keterangan: string;
  url: string;
  qr: boolean[][];
  teksPendaftaran: string;
  teksSpp: string;
  fasilitas: string[]; // dari menu Konten admin
  bonus: string[]; // dari menu Konten admin
  foto: HTMLImageElement[]; // kosong = tanpa foto; 3 foto = kolase
};

export type FontPoster = { judul: string; isi: string };

type Ctx = CanvasRenderingContext2D;

function kotak(c: Ctx, x: number, y: number, w: number, h: number, r: number, warna: string) {
  c.fillStyle = warna;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function pecahBaris(c: Ctx, teks: string, lebar: number): string[] {
  const baris: string[] = [];
  let kini = "";
  for (const kata of teks.split(/\s+/).filter(Boolean)) {
    const coba = kini ? `${kini} ${kata}` : kata;
    if (kini && c.measureText(coba).width > lebar) {
      baris.push(kini);
      kini = kata;
    } else kini = coba;
  }
  if (kini) baris.push(kini);
  return baris;
}

type GayaTeks = {
  ukuran: number;
  tebal?: number;
  keluarga: string;
  warna: string;
  rata?: CanvasTextAlign;
  lebar: number;
  maksBaris?: number;
};

// Menulis teks yang mengecil otomatis sampai muat. y = tepi atas. Mengembalikan tinggi yang terpakai.
function tulis(c: Ctx, teks: string, x: number, y: number, g: GayaTeks): number {
  let ukuran = g.ukuran;
  let baris: string[] = [];
  for (;;) {
    c.font = `${g.tebal ?? 400} ${ukuran}px ${g.keluarga}`;
    baris = pecahBaris(c, teks, g.lebar);
    const muat = baris.length <= (g.maksBaris ?? 1) && baris.every((b) => c.measureText(b).width <= g.lebar);
    if (muat || ukuran <= 18) break;
    ukuran -= 2;
  }
  c.fillStyle = g.warna;
  c.textAlign = g.rata ?? "center";
  c.textBaseline = "middle";
  const tinggiBaris = ukuran * 1.22;
  baris.forEach((b, i) => c.fillText(b, x, y + tinggiBaris * (i + 0.5), g.lebar));
  return tinggiBaris * baris.length;
}

// Sama dengan komponen <Logo> di BrandMark.tsx (kanvas 64 x 64)
function logo(c: Ctx, x: number, y: number, ukuran: number) {
  c.save();
  c.translate(x, y);
  c.scale(ukuran / 64, ukuran / 64);
  kotak(c, 0, 0, 64, 64, 16, WARNA.violet);
  c.strokeStyle = WARNA.lemon;
  c.lineWidth = 7.5;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(40, 40);
  c.lineTo(52, 52);
  c.stroke();
  c.fillStyle = WARNA.violetTua;
  c.strokeStyle = WARNA.putih;
  c.lineWidth = 5;
  c.beginPath();
  c.arc(28, 28, 16, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  c.fillStyle = WARNA.pink;
  c.fill(new Path2D("M17 23Q22.5 21 26.8 24V36.5Q22.5 33.8 17 35.6Z"));
  c.fill(new Path2D("M39 23Q33.5 21 29.2 24V36.5Q33.5 33.8 39 35.6Z"));
  c.restore();
}

function bintang(c: Ctx, x: number, y: number, r: number, warna: string, putar = 0) {
  c.fillStyle = warna;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const sudut = putar - Math.PI / 2 + (i * Math.PI) / 5;
    const jari = i % 2 === 0 ? r : r * 0.46;
    c.lineTo(x + Math.cos(sudut) * jari, y + Math.sin(sudut) * jari);
  }
  c.closePath();
  c.fill();
}

// Kode QR dengan ukuran modul bulat agar tetap tajam, termasuk tepi kosong 4 modul.
function qr(c: Ctx, matriks: boolean[][], x: number, y: number, sisi: number) {
  const total = matriks.length + 8;
  const modul = Math.floor(sisi / total);
  const awalX = x + Math.floor((sisi - modul * total) / 2);
  const awalY = y + Math.floor((sisi - modul * total) / 2);
  c.fillStyle = WARNA.putih;
  c.fillRect(x, y, sisi, sisi);
  c.fillStyle = "#000000";
  matriks.forEach((baris, r) =>
    baris.forEach((isi, k) => {
      if (isi) c.fillRect(awalX + (k + 4) * modul, awalY + (r + 4) * modul, modul, modul);
    }),
  );
}

// Area aman: teks dan QR tidak boleh lebih dekat dari ini ke tepi kertas (sekitar 8,5 mm).
const AMAN = 100;
const ISI_LEBAR = LEBAR_POSTER - AMAN * 2;
const TENGAH = LEBAR_POSTER / 2;
const ORANYE = "#ff8a3d";

// Teks tebal bergaris tepi dan berbayang, gaya judul poster.
function teksStiker(c: Ctx, teks: string, y: number, ukuran: number, warna: string, f: FontPoster, lebar: number) {
  let u = ukuran;
  c.font = `800 ${u}px ${f.judul}`;
  while (u > 50 && c.measureText(teks).width > lebar) {
    u -= 4;
    c.font = `800 ${u}px ${f.judul}`;
  }
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = u * 0.16;
  c.strokeStyle = WARNA.violetTua;
  c.strokeText(teks, TENGAH, y + 12);
  c.strokeText(teks, TENGAH, y);
  c.fillStyle = warna;
  c.fillText(teks, TENGAH, y);
}

function latarKepala(c: Ctx, tinggi: number) {
  c.fillStyle = WARNA.violet;
  c.fillRect(0, 0, LEBAR_POSTER, tinggi);
  c.fillStyle = "rgba(255,255,255,0.08)";
  for (let x = 0; x < LEBAR_POSTER; x += 92) c.fillRect(x, 0, 3, tinggi);
  for (let y = 46; y < tinggi; y += 92) c.fillRect(0, y, LEBAR_POSTER, 3);
  // Tepi bawah bergelombang
  c.fillStyle = WARNA.kertas;
  c.beginPath();
  c.moveTo(0, tinggi);
  c.lineTo(0, tinggi - 40);
  c.bezierCurveTo(450, tinggi - 120, 1150, tinggi + 40, LEBAR_POSTER, tinggi - 80);
  c.lineTo(LEBAR_POSTER, tinggi);
  c.fill();
}

// Nama lembaga ringkas di kiri, label kuota di kanan, judul besar, dan pita calistung.
function kepala(c: Ctx, f: FontPoster, d: IsiPoster, tinggiLatar: number) {
  latarKepala(c, tinggiLatar);
  kotak(c, AMAN - 7, AMAN - 7, 110, 110, 32, WARNA.putih);
  logo(c, AMAN, AMAN, 96);
  tulis(c, lembaga.namaLengkap, AMAN + 120, AMAN + 20, {
    ukuran: 50,
    tebal: 700,
    keluarga: f.judul,
    warna: WARNA.putih,
    rata: "left",
    lebar: 900,
  });
  kotak(c, LEBAR_POSTER - AMAN - 430, AMAN + 8, 430, 82, 41, ORANYE);
  tulis(c, biaya.kuota.toUpperCase(), LEBAR_POSTER - AMAN - 215, AMAN + 22, {
    ukuran: 44,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.putih,
    lebar: 390,
  });

  const kata = d.judul.toUpperCase().split(/\s+/).filter(Boolean);
  const atas = kata.length > 1 ? kata[0] : "";
  const bawah = kata.length > 1 ? kata.slice(1).join(" ") : (kata[0] ?? "");
  if (atas) teksStiker(c, atas, 285, 144, WARNA.putih, f, ISI_LEBAR - 60);
  teksStiker(c, bawah, 445, 205, WARNA.lemon, f, ISI_LEBAR - 60);

  kotak(c, 190, 562, 1190, 82, 41, WARNA.pink);
  tulis(c, "CALISTUNG: BACA • TULIS • HITUNG", 785, 573, {
    ukuran: 54,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.violetTua,
    lebar: 1120,
  });

  bintang(c, 130, 300, 40, WARNA.lemon, 0.25);
  bintang(c, 1620, 270, 48, WARNA.pink, -0.2);
  bintang(c, 150, 520, 26, WARNA.mint, -0.3);
}

// Cap bergerigi berisi usia peserta.
function capUsia(c: Ctx, f: FontPoster, x: number, y: number) {
  c.fillStyle = ORANYE;
  c.strokeStyle = WARNA.putih;
  c.lineWidth = 10;
  c.beginPath();
  for (let i = 0; i < 36; i++) {
    const sudut = (i * Math.PI) / 18;
    const jari = i % 2 === 0 ? 142 : 124;
    c.lineTo(x + Math.cos(sudut) * jari, y + Math.sin(sudut) * jari);
  }
  c.closePath();
  c.stroke();
  c.fill();
  const gaya = { tebal: 800, keluarga: f.judul, warna: WARNA.putih, lebar: 215 };
  tulis(c, "Mulai usia", x, y - 88, { ...gaya, ukuran: 40 });
  tulis(c, "4", x, y - 54, { ...gaya, ukuran: 100 });
  tulis(c, "tahun", x, y + 52, { ...gaya, ukuran: 40 });
}

// Satu foto berbingkai putih, boleh dimiringkan.
function bingkaiFoto(c: Ctx, img: HTMLImageElement, x: number, y: number, w: number, h: number, derajat: number) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.rotate((derajat * Math.PI) / 180);
  c.shadowColor = "rgba(43,35,80,0.3)";
  c.shadowBlur = 30;
  c.shadowOffsetY = 14;
  kotak(c, -w / 2, -h / 2, w, h, 36, WARNA.putih);
  c.shadowColor = "transparent";
  const iw = w - 28;
  const ih = h - 28;
  const skala = Math.max(iw / img.naturalWidth, ih / img.naturalHeight);
  const sw = iw / skala;
  const sh = ih / skala;
  c.beginPath();
  c.roundRect(-iw / 2, -ih / 2, iw, ih, 26);
  c.clip();
  c.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) * 0.15, sw, sh, -iw / 2, -ih / 2, iw, ih);
  c.restore();
}

// Kartu berjudul dengan daftar bercentang. Huruf semua baris seragam agar rapi.
function kartuDaftar(
  c: Ctx,
  f: FontPoster,
  judul: string,
  item: string[],
  x: number,
  y: number,
  w: number,
  h: number,
  warnaJudul: string,
) {
  c.strokeStyle = warnaJudul;
  c.lineWidth = 5;
  kotak(c, x, y + 32, w, h - 32, 36, WARNA.putih);
  c.beginPath();
  c.roundRect(x, y + 32, w, h - 32, 36);
  c.stroke();
  kotak(c, x + 36, y, w - 72, 70, 35, warnaJudul);
  tulis(c, judul, x + w / 2, y + 9, { ukuran: 44, tebal: 800, keluarga: f.judul, warna: WARNA.putih, lebar: w - 110 });

  const lebarTeks = w - 106;
  let ukuran = 38;
  c.font = `500 ${ukuran}px ${f.isi}`;
  while (ukuran > 30 && item.some((t) => c.measureText(t).width > lebarTeks)) {
    ukuran -= 1;
    c.font = `500 ${ukuran}px ${f.isi}`;
  }
  const jarak = Math.min(62, (h - 100) / item.length);
  const awal = y + 84 + (h - 100 - jarak * item.length) / 2;
  item.forEach((teks, i) => {
    const tengah = awal + jarak * (i + 0.5);
    c.fillStyle = warnaJudul;
    c.beginPath();
    c.arc(x + 46, tengah, 16, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = WARNA.putih;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(x + 38, tengah);
    c.lineTo(x + 44, tengah + 7);
    c.lineTo(x + 55, tengah - 7);
    c.stroke();
    c.font = `500 ${ukuran}px ${f.isi}`;
    c.fillStyle = WARNA.tinta;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(teks, x + 76, tengah, lebarTeks);
  });
}

function posterLengkap(c: Ctx, f: FontPoster, d: IsiPoster) {
  kepala(c, f, d, 850);

  // Foto kegiatan; kalau dimatikan, diganti slogan besar.
  if (d.foto.length >= 3) {
    bingkaiFoto(c, d.foto[1], AMAN, 695, 480, 300, -4);
    bingkaiFoto(c, d.foto[2], LEBAR_POSTER - AMAN - 480, 695, 480, 300, 4);
    bingkaiFoto(c, d.foto[0], TENGAH - 420, 666, 840, 356, 0);
  } else {
    kotak(c, AMAN, 690, ISI_LEBAR, 320, 48, WARNA.lemon);
    tulis(c, manfaat.tagline, TENGAH, 745, {
      ukuran: 86,
      tebal: 800,
      keluarga: f.judul,
      warna: WARNA.violetTua,
      lebar: 1200,
      maksBaris: 2,
    });
  }
  capUsia(c, f, LEBAR_POSTER - AMAN - 142, 612);

  // Isi di bawah foto diturunkan bertahap agar jaraknya merata sampai ke panel kontak.
  c.save();
  c.translate(0, 24);
  const lebarKartu = (ISI_LEBAR - 28) / 2;
  const kanan = AMAN + lebarKartu + 28;
  kartuDaftar(
    c,
    f,
    "KEUNGGULAN",
    ["Metode seru dan interaktif", ...d.fasilitas].slice(0, 6),
    AMAN,
    1046,
    lebarKartu,
    400,
    WARNA.violet,
  );
  kartuDaftar(
    c,
    f,
    "SYARAT PENDAFTARAN",
    ["Anak usia mulai 4 tahun", "Isi formulir (online / di tempat)", "Data anak dan orang tua/wali", "Bayar biaya pendaftaran"],
    kanan,
    1046,
    lebarKartu,
    400,
    "#d6437a",
  );
  kartuDaftar(c, f, "GRATIS UNTUK MURID", d.bonus.slice(0, 5), AMAN, 1464, lebarKartu, 336, "#1f9d73");
  kartuDaftar(
    c,
    f,
    "MANFAAT UNTUK ANAK",
    [
      "Dasar calistung yang kuat",
      "Lebih percaya diri",
      "Melatih konsentrasi",
      "Mandiri dan disiplin",
      "Siap masuk SD",
    ],
    kanan,
    1464,
    lebarKartu,
    336,
    "#e8701f",
  );

  // Biaya dan waktu belajar
  c.translate(0, 18);
  kotak(c, AMAN, 1816, ISI_LEBAR, 142, 40, WARNA.lemon);
  [
    { judul: "Pendaftaran", isi: d.teksPendaftaran },
    { judul: "SPP per bulan", isi: d.teksSpp.replace(/\s*\/\s*bulan$/, "") },
    { judul: "Lama per sesi", isi: biaya.menit },
    { judul: "Jam belajar", isi: kontak.jam },
  ].forEach((k, i) => {
    const x = AMAN + (ISI_LEBAR / 4) * (i + 0.5);
    tulis(c, k.judul, x, 1832, { ukuran: 34, tebal: 700, keluarga: f.isi, warna: WARNA.tinta, lebar: 350 });
    tulis(c, k.isi, x, 1874, { ukuran: 56, tebal: 800, keluarga: f.judul, warna: WARNA.violetTua, lebar: 350 });
    if (i > 0) {
      c.fillStyle = WARNA.violetTua;
      c.fillRect(AMAN + (ISI_LEBAR / 4) * i - 2, 1842, 4, 90);
    }
  });

  // Alur pendaftaran dalam satu baris
  tulis(c, "ALUR DAFTAR", AMAN, 1980, {
    ukuran: 38,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.violet,
    rata: "left",
    lebar: 270,
  });
  const alur = ["Scan QR", "Isi formulir", "Simpan kode", "Dikabari"];
  const lebarLangkah = (ISI_LEBAR - 280) / 4;
  alur.forEach((teks, i) => {
    const x = AMAN + 280 + lebarLangkah * i;
    kotak(c, x, 1970, lebarLangkah - 14, 68, 34, WARNA.lilac);
    c.fillStyle = WARNA.violet;
    c.beginPath();
    c.arc(x + 36, 2004, 27, 0, Math.PI * 2);
    c.fill();
    tulis(c, String(i + 1), x + 36, 1986, { ukuran: 30, tebal: 800, keluarga: f.judul, warna: WARNA.putih, lebar: 40 });
    tulis(c, teks, x + 74, 1984, {
      ukuran: 34,
      tebal: 700,
      keluarga: f.isi,
      warna: WARNA.tinta,
      rata: "left",
      lebar: lebarLangkah - 100,
    });
  });

  c.restore();
  // Tepi bawah QR sekitar 6 mm dari ujung kertas.
  panelKontak(c, f, d, 2118);
}

// QR di kiri; ajakan, kontak, dan alamat di kanan.
function panelKontak(c: Ctx, f: FontPoster, d: IsiPoster, y: number) {
  c.fillStyle = WARNA.tinta;
  c.fillRect(0, y, LEBAR_POSTER, TINGGI_POSTER - y);
  const sisi = 266;
  kotak(c, AMAN - 6, y + 20, sisi + 12, sisi + 12, 20, WARNA.putih);
  qr(c, d.qr, AMAN, y + 26, sisi);

  const x = AMAN + sisi + 44;
  const rata = { rata: "left" as const, lebar: LEBAR_POSTER - AMAN - x };
  tulis(c, "SCAN UNTUK DAFTAR ONLINE", x, y + 26, {
    ukuran: 50,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.lemon,
    ...rata,
  });
  tulis(c, `WhatsApp ${kontak.telepon} (${lembaga.pendiri})`, x, y + 90, {
    ukuran: 50,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.putih,
    ...rata,
  });
  const gaya = { ukuran: 34, keluarga: f.isi, warna: WARNA.lilac, ...rata };
  tulis(c, `${d.url}  •  Instagram ${kontak.instagram.handle}`, x, y + 158, gaya);
  const [jalan, ...wilayah] = kontak.alamat.split(", Kelurahan ");
  tulis(c, jalan, x, y + 204, gaya);
  tulis(c, wilayah.join(", ").replace(", Kepulauan Riau", ""), x, y + 248, gaya);
}

function kartuRingkas(c: Ctx, f: FontPoster, d: IsiPoster) {
  kepala(c, f, d, 760);
  if (d.keterangan) {
    tulis(c, d.keterangan, TENGAH, 800, {
      ukuran: 54,
      keluarga: f.isi,
      warna: WARNA.tinta,
      lebar: 1400,
      maksBaris: 3,
    });
  }
  kotak(c, 374, 1020, 1000, 1000, 64, WARNA.violet);
  kotak(c, 402, 1048, 944, 944, 44, WARNA.putih);
  qr(c, d.qr, 424, 1070, 900);
  tulis(c, "Scan untuk daftar", TENGAH, 2060, {
    ukuran: 70,
    tebal: 800,
    keluarga: f.judul,
    warna: WARNA.violet,
    lebar: ISI_LEBAR,
  });
  tulis(c, d.url, TENGAH, 2160, { ukuran: 38, keluarga: f.isi, warna: WARNA.tinta, lebar: ISI_LEBAR });
  kotak(c, AMAN, 2250, ISI_LEBAR, 120, 60, WARNA.tinta);
  tulis(c, `WhatsApp ${kontak.telepon}  •  Instagram ${kontak.instagram.handle}`, TENGAH, 2278, {
    ukuran: 46,
    tebal: 700,
    keluarga: f.judul,
    warna: WARNA.putih,
    lebar: ISI_LEBAR - 80,
  });
}

export function gambarPoster(kanvas: HTMLCanvasElement, f: FontPoster, d: IsiPoster) {
  kanvas.width = LEBAR_POSTER;
  kanvas.height = TINGGI_POSTER;
  const c = kanvas.getContext("2d");
  if (!c) throw new Error("Browser tidak mendukung pembuatan poster.");
  c.fillStyle = WARNA.kertas;
  c.fillRect(0, 0, LEBAR_POSTER, TINGGI_POSTER);
  if (d.mode === "kartu") kartuRingkas(c, f, d);
  else posterLengkap(c, f, d);
}

// PDF satu halaman berukuran A5 berisi gambar JPEG, tanpa pustaka tambahan.
export function pdfA5(jpegDataUrl: string): Blob {
  const jpeg = Uint8Array.from(atob(jpegDataUrl.split(",")[1]), (h) => h.charCodeAt(0));
  const lebar = 419.53; // 148 mm dalam point
  const tinggi = 595.28; // 210 mm
  const isiHalaman = `q ${lebar} 0 0 ${tinggi} 0 0 cm /G Do Q`;
  const enc = new TextEncoder();
  const bagian: Uint8Array[] = [];
  const posisi: number[] = [];
  let panjang = 0;
  const tambah = (x: string | Uint8Array) => {
    const b = typeof x === "string" ? enc.encode(x) : x;
    bagian.push(b);
    panjang += b.length;
  };
  const objek = (...isi: (string | Uint8Array)[]) => {
    posisi.push(panjang);
    tambah(`${posisi.length} 0 obj\n`);
    isi.forEach(tambah);
    tambah("\nendobj\n");
  };

  tambah("%PDF-1.4\n");
  objek("<< /Type /Catalog /Pages 2 0 R >>");
  objek("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  objek(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${lebar} ${tinggi}] /Resources << /XObject << /G 4 0 R >> >> /Contents 5 0 R >>`);
  objek(
    `<< /Type /XObject /Subtype /Image /Width ${LEBAR_POSTER} /Height ${TINGGI_POSTER} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
    jpeg,
    "\nendstream",
  );
  objek(`<< /Length ${isiHalaman.length} >>\nstream\n${isiHalaman}\nendstream`);

  const awalXref = panjang;
  tambah(`xref\n0 ${posisi.length + 1}\n0000000000 65535 f \n`);
  posisi.forEach((p) => tambah(`${String(p).padStart(10, "0")} 00000 n \n`));
  tambah(`trailer\n<< /Size ${posisi.length + 1} /Root 1 0 R >>\nstartxref\n${awalXref}\n%%EOF`);
  return new Blob(bagian as BlobPart[], { type: "application/pdf" });
}
