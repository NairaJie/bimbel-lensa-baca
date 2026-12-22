// Hiasan sertifikat (UC-L02): latar berwarna, awan putih, judul huruf warna-warni, medali, balok ABC, pelangi.
// Semua digambar di <canvas> dengan warna logo Lensa Baca, tanpa gambar dari luar.
type Ctx = CanvasRenderingContext2D;

export const WARNA_LOGO = { ungu: "#9d91ff", kuning: "#ffe567", merahMuda: "#f590a9", mint: "#9eebd3", putih: "#ffffff" };
const L = WARNA_LOGO;
const LATAR = "#bdb4ff"; // ungu logo yang lebih muda, supaya telinga maskot tetap terlihat
// Versi lebih tua supaya huruf judul terbaca di atas putih.
const HURUF = ["#6a4be0", "#ee5f86", "#f2a71b", "#23b08c"];

function lingkaran(c: Ctx, x: number, y: number, r: number) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
}

function bintang(c: Ctx, x: number, y: number, r: number, warna: string, putar = 0) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = putar - Math.PI / 2 + (i * Math.PI) / 5;
    const j = i % 2 ? r * 0.5 : r;
    c.lineTo(x + Math.cos(a) * j, y + Math.sin(a) * j);
  }
  c.closePath();
  c.fillStyle = c.strokeStyle = warna;
  c.lineWidth = r * 0.28;
  c.lineJoin = "round";
  c.fill();
  c.stroke();
}

function cincin(c: Ctx, x: number, y: number, r: number, warna: string) {
  lingkaran(c, x, y, r);
  c.strokeStyle = warna;
  c.lineWidth = r * 0.55;
  c.stroke();
}

function tambah(c: Ctx, x: number, y: number, r: number, warna: string) {
  c.strokeStyle = warna;
  c.lineWidth = r * 0.55;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x - r, y);
  c.lineTo(x + r, y);
  c.moveTo(x, y - r);
  c.lineTo(x, y + r);
  c.stroke();
}

function ombak(c: Ctx, x: number, y: number, warna: string) {
  c.strokeStyle = warna;
  c.lineWidth = 8;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  for (let i = 0; i < 3; i++) c.quadraticCurveTo(x + 14 + i * 28, y + (i % 2 ? 24 : -24), x + 28 + i * 28, y);
  c.stroke();
}

function pelangi(c: Ctx, x: number, y: number, r: number) {
  c.lineCap = "butt";
  c.lineWidth = r * 0.17;
  [L.merahMuda, L.kuning, L.mint, "#6a4be0"].forEach((w, i) => {
    c.strokeStyle = w;
    c.beginPath();
    c.arc(x, y, r - i * r * 0.17, Math.PI, 0);
    c.stroke();
  });
}

function balok(c: Ctx, x: number, y: number, s: number, putar: number, warna: string, huruf: string, font: string) {
  c.save();
  c.translate(x, y);
  c.rotate(putar);
  c.fillStyle = warna;
  c.beginPath();
  c.roundRect(-s / 2, -s / 2, s, s, s * 0.16);
  c.fill();
  c.strokeStyle = "rgba(255,255,255,0.9)";
  c.lineWidth = s * 0.06;
  c.beginPath();
  c.roundRect(-s * 0.37, -s * 0.37, s * 0.74, s * 0.74, s * 0.1);
  c.stroke();
  c.fillStyle = "#ffffff";
  c.font = `800 ${s * 0.6}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(huruf, 0, s * 0.05);
  c.restore();
}

export function medali(c: Ctx, x: number, y: number, r: number) {
  c.fillStyle = "#ee5f86";
  for (const arah of [-1, 1]) {
    c.save();
    c.translate(x, y);
    c.rotate(arah * 0.32);
    c.beginPath();
    c.moveTo(-r * 0.34, r * 0.4);
    c.lineTo(r * 0.34, r * 0.4);
    c.lineTo(r * 0.34, r * 1.95);
    c.lineTo(0, r * 1.65);
    c.lineTo(-r * 0.34, r * 1.95);
    c.fill();
    c.restore();
  }
  c.fillStyle = "#f2a71b";
  c.beginPath();
  for (let i = 0; i < 48; i++) {
    const a = (i * Math.PI) / 24;
    const j = i % 4 < 2 ? r : r * 0.88;
    c.lineTo(x + Math.cos(a) * j, y + Math.sin(a) * j);
  }
  c.fill();
  c.fillStyle = L.kuning;
  lingkaran(c, x, y, r * 0.7);
  c.fill();
  bintang(c, x, y + r * 0.03, r * 0.36, "#f2a71b");
}

// Lengkungan awan: [x, y, jari-jari] di sekeliling kotak inti.
const AWAN: [number, number, number][] = [
  [440, 180, 122], [655, 165, 112], [880, 170, 128], [1105, 162, 116], [1320, 172, 120], [1500, 215, 116],
  [1545, 400, 118], [1550, 610, 122], [1545, 825, 118], [1500, 1020, 118],
  [1300, 1062, 112], [1085, 1060, 120], [860, 1064, 112], [640, 1060, 118], [440, 1030, 116],
  [385, 360, 120], [375, 580, 116], [385, 810, 122],
];

function awan(c: Ctx, tambahan: number, warna: string) {
  c.fillStyle = warna;
  c.fillRect(385, 180, 1160, 880);
  for (const [x, y, r] of AWAN) {
    lingkaran(c, x, y, r + tambahan);
    c.fill();
  }
}

// Latar halaman 1 (kanvas 1754 × 1240). Isi aman di x 400–1370, y 90–1110.
export function latarSertifikat(c: Ctx, w: number, h: number, font: string) {
  c.fillStyle = LATAR;
  c.fillRect(0, 0, w, h);

  // Gumpalan warna di sudut dan bukit di bawah
  c.fillStyle = L.merahMuda;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(420, 0);
  c.bezierCurveTo(400, 130, 250, 90, 210, 200);
  c.bezierCurveTo(175, 300, 60, 250, 0, 330);
  c.fill();
  c.fillStyle = L.mint;
  c.beginPath();
  c.moveTo(w, 0);
  c.lineTo(1310, 0);
  c.bezierCurveTo(1370, 130, 1520, 60, 1590, 190);
  c.bezierCurveTo(1640, 290, 1700, 270, w, 400);
  c.fill();
  c.fillStyle = L.mint;
  c.beginPath();
  c.moveTo(0, 1010);
  c.bezierCurveTo(240, 930, 420, 1090, 760, 1090);
  c.bezierCurveTo(960, 1090, 1040, 1160, 1100, h);
  c.lineTo(0, h);
  c.fill();
  c.fillStyle = L.kuning;
  c.beginPath();
  c.moveTo(w, 900);
  c.bezierCurveTo(1560, 930, 1500, 1090, 1240, 1100);
  c.bezierCurveTo(1060, 1110, 940, 1160, 860, h);
  c.lineTo(w, h);
  c.fill();

  // Coretan kecil
  bintang(c, 120, 110, 34, L.kuning, 0.2);
  tambah(c, 206, 48, 15, L.putih);
  cincin(c, 60, 232, 19, L.putih);
  bintang(c, 104, 500, 22, L.kuning, -0.3);
  ombak(c, 70, 420, L.putih);
  tambah(c, 60, 590, 18, L.mint);
  bintang(c, 1650, 105, 36, L.kuning, -0.2);
  cincin(c, 1545, 52, 17, L.putih);
  tambah(c, 1708, 230, 17, L.putih);
  bintang(c, 1712, 500, 24, L.kuning, 0.3);
  ombak(c, 1664, 720, L.putih);
  cincin(c, 1704, 835, 17, L.merahMuda);
  c.fillStyle = "rgba(255,255,255,0.75)";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    lingkaran(c, 36 + i * 26 + (j % 2) * 13, 690 + j * 26, 4.5);
    c.fill();
  }

  // Digeser supaya awannya tepat di tengah kertas.
  c.save();
  c.translate(-88, 0);
  awan(c, 20, L.kuning);
  awan(c, 0, "#ffffff");
  c.restore();

  pelangi(c, 1560, h, 150);
  balok(c, 1668, 1090, 104, 0.16, "#ee5f86", "B", font);
  balok(c, 1662, 985, 96, -0.14, "#6a4be0", "A", font);
  balok(c, 1690, 1190, 104, -0.1, "#23b08c", "C", font);
}

// Bingkai halaman 2: warna yang sama, panel putih penuh supaya datanya tetap mudah dibaca.
export function latarRingkasan(c: Ctx, w: number, h: number) {
  c.fillStyle = LATAR;
  c.fillRect(0, 0, w, h);
  for (const [x, y, warna] of [[0, 0, L.merahMuda], [w, 0, L.mint], [0, h, L.mint], [w, h, L.kuning]] as const) {
    c.fillStyle = warna;
    lingkaran(c, x, y, 330);
    c.fill();
  }
  c.fillStyle = "#ffffff";
  c.beginPath();
  c.roundRect(36, 36, w - 72, h - 72, 44);
  c.fill();
  c.strokeStyle = L.kuning;
  c.lineWidth = 10;
  c.stroke();
}

// Judul huruf warna-warni, tiap huruf sedikit miring.
export function judulWarna(c: Ctx, teks: string, xTengah: number, yTengah: number, ukuran: number, font: string) {
  c.save();
  c.font = `800 ${ukuran}px ${font}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const huruf = [...teks];
  const lebar = huruf.map((h) => c.measureText(h).width + ukuran * 0.03);
  let x = xTengah - lebar.reduce((a, b) => a + b, 0) / 2;
  huruf.forEach((h, i) => {
    c.save();
    c.translate(x + lebar[i] / 2, yTengah + (i % 2 ? 5 : -5));
    c.rotate(i % 2 ? 0.05 : -0.05);
    c.fillStyle = HURUF[i % HURUF.length];
    c.fillText(h, 0, 0);
    c.restore();
    x += lebar[i];
  });
  c.restore();
}
