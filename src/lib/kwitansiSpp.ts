// Generator kwitansi pembayaran SPP berbentuk PDF (A5 mendatar, 300 DPI), digambar lewat kanvas di browser tanpa pustaka tambahan.

import { kontak, lembaga } from "@/content/lembaga";
import { formatRupiah } from "@/lib/konten";
import { pdfDariJpeg, unduhBlob } from "@/lib/pdfGambar";
import { muatGambar, siapkanFont } from "@/lib/rapotGambar";
import { LABEL_METODE, type MetodeBayar, namaBulan, rentangBulan, type StatusTagihan, tglSpp } from "@/lib/spp";

export type DataKwitansiSpp = {
  id: string;
  bulan: string;
  nominal: number;
  status: StatusTagihan;
  metode: MetodeBayar | null;
  dibayarPada: string | null;
  namaAnak: string;
  namaOrtu?: string | null;
  sesi?: string | null;
  sekaligus: { bulan: string; nominal: number }[];
};

// A5 mendatar pada 300 DPI agar tulisan sangat tajam di layar HP maupun hasil cetak.
const LEBAR_PX = 2480;
const TINGGI_PX = 1754;
const KERTAS_A5_MENDATAR = { lebar: 595.28, tinggi: 420.94 };

const SATUAN = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];

function keKata(n: number): string {
  const a = Math.floor(Math.abs(n));
  if (a < 12) return SATUAN[a];
  if (a < 20) return `${keKata(a - 10)} belas`;
  if (a < 100) return `${keKata(Math.floor(a / 10))} puluh ${keKata(a % 10)}`.trim();
  if (a < 200) return `seratus ${keKata(a - 100)}`.trim();
  if (a < 1000) return `${keKata(Math.floor(a / 100))} ratus ${keKata(a % 100)}`.trim();
  if (a < 2000) return `seribu ${keKata(a - 1000)}`.trim();
  if (a < 1_000_000) return `${keKata(Math.floor(a / 1000))} ribu ${keKata(a % 1000)}`.trim();
  if (a < 1_000_000_000) return `${keKata(Math.floor(a / 1_000_000))} juta ${keKata(a % 1_000_000)}`.trim();
  return `${keKata(Math.floor(a / 1_000_000_000))} miliar ${keKata(a % 1_000_000_000)}`.trim();
}

function terbilang(n: number): string {
  const kata = n === 0 ? "nol" : keKata(n).replace(/\s+/g, " ").trim();
  return `${kata.charAt(0).toUpperCase()}${kata.slice(1)} rupiah`;
}

function bulat(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

function pecahBaris(c: CanvasRenderingContext2D, teks: string, maksLebar: number, maksBaris = 2): string[] {
  const kata = teks.split(/\s+/).filter(Boolean);
  const baris: string[] = [];
  let kini = "";
  for (const k of kata) {
    const calon = kini ? `${kini} ${k}` : k;
    if (c.measureText(calon).width <= maksLebar || !kini) kini = calon;
    else {
      baris.push(kini);
      kini = k;
      if (baris.length === maksBaris - 1) break;
    }
  }
  const sisaIdx = baris.reduce((n, b) => n + b.split(/\s+/).length, 0);
  const sisa = kata.slice(sisaIdx).join(" ");
  if (sisa) {
    let akhir = sisa;
    while (akhir.length > 3 && c.measureText(`${akhir}…`).width > maksLebar) akhir = akhir.slice(0, -1);
    baris.push(akhir === sisa ? akhir : `${akhir}…`);
  } else if (kini) {
    baris.push(kini);
  }
  return baris;
}

function nomorKwitansi(t: DataKwitansiSpp): string {
  const kode = t.id.replace(/-/g, "").slice(0, 8).toUpperCase();
  return `KWT/${t.bulan}/${kode}`;
}

export async function unduhKwitansiSpp(t: DataKwitansiSpp): Promise<void> {
  if (t.status !== "lunas") throw new Error("Kwitansi hanya tersedia untuk tagihan yang sudah lunas.");
  const [font] = await Promise.all([siapkanFont()]);
  const logoImg = font.logo ?? (await muatGambar("/logo/lensa-baca.png"));

  const canvas = document.createElement("canvas");
  canvas.width = LEBAR_PX;
  canvas.height = TINGGI_PX;
  const c = canvas.getContext("2d");
  if (!c) throw new Error("Browser tidak mendukung pembuatan kwitansi.");

  const semuaBulan =
    t.sekaligus.length > 1
      ? [...t.sekaligus].sort((a, b) => a.bulan.localeCompare(b.bulan))
      : [{ bulan: t.bulan, nominal: t.nominal }];
  const totalNominal = semuaBulan.reduce((n, x) => n + x.nominal, 0);
  const labelBulan = semuaBulan.length > 1 ? rentangBulan(semuaBulan.map((x) => x.bulan)) : namaBulan(t.bulan);
  const noKwt = nomorKwitansi(t);
  const tanggalCetak = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  // Warna kontras tinggi untuk hasil baca/cetak jernih
  const TINTA = "#1b1533";
  const TINTA_SEKUNDER = "#443b63";
  const UNGU = "#4c32bf";
  const GARIS = "#cfc6ee";
  const LATAR_BARIS = "#f6f4fd";
  const HIJAU = "#14532d";
  const HIJAU_BG = "#dcfce7";
  const HIJAU_GARIS = "#16a34a";

  // Latar kertas putih bersih + bingkai ganda tegas
  c.fillStyle = "#ffffff";
  c.fillRect(0, 0, LEBAR_PX, TINGGI_PX);

  const m = 64;
  const cw = LEBAR_PX - m * 2;
  const ch = TINGGI_PX - m * 2;
  c.strokeStyle = UNGU;
  c.lineWidth = 6;
  bulat(c, m, m, cw, ch, 28);
  c.stroke();

  c.strokeStyle = "#d9d1f2";
  c.lineWidth = 2.5;
  bulat(c, m + 16, m + 16, cw - 32, ch - 32, 20);
  c.stroke();

  // Pita header lembut di dalam bingkai
  const ix = m + 84;
  const rx = m + cw - 84;
  const lebarIsi = rx - ix;

  c.save();
  bulat(c, m + 16, m + 16, cw - 32, ch - 32, 20);
  c.clip();
  c.fillStyle = "#f4f1fd";
  c.fillRect(m + 16, m + 16, cw - 32, 276);
  c.fillStyle = UNGU;
  c.fillRect(m + 16, m + 16, cw - 32, 22);
  c.restore();

  // Header kiri: logo + identitas lembaga
  let hy = m + 76;
  if (logoImg) {
    const lw = 285;
    const lh = (lw * logoImg.naturalHeight) / logoImg.naturalWidth;
    c.drawImage(logoImg, ix, hy + 4, lw, lh);
    const tx = ix + lw + 36;
    c.textAlign = "left";
    c.fillStyle = TINTA;
    c.font = `700 32px ${font.judul}, sans-serif`;
    c.fillText(lembaga.namaLengkap, tx, hy + 38);
    c.fillStyle = TINTA_SEKUNDER;
    c.font = `500 24px ${font.isi}, sans-serif`;
    const barisAlamat = pecahBaris(c, kontak.alamat, 920, 2);
    barisAlamat.forEach((b, i) => c.fillText(b, tx, hy + 76 + i * 32));
    c.fillStyle = TINTA;
    c.font = `600 24px ${font.isi}, sans-serif`;
    c.fillText(`WhatsApp: ${kontak.telepon}`, tx, hy + 76 + barisAlamat.length * 32 + 4);
  } else {
    c.textAlign = "left";
    c.fillStyle = UNGU;
    c.font = `700 48px ${font.judul}, sans-serif`;
    c.fillText(lembaga.namaLengkap, ix, hy + 50);
    c.fillStyle = TINTA_SEKUNDER;
    c.font = `500 26px ${font.isi}, sans-serif`;
    c.fillText(`${kontak.alamat} · WA ${kontak.telepon}`, ix, hy + 94);
  }

  // Header kanan: judul KWITANSI + badge nomor kwitansi
  c.textAlign = "right";
  c.fillStyle = UNGU;
  c.font = `700 54px ${font.judul}, sans-serif`;
  c.fillText("KWITANSI SPP", rx, hy + 58);
  c.fillStyle = TINTA_SEKUNDER;
  c.font = `600 24px ${font.isi}, sans-serif`;
  c.fillText("BUKTI PEMBAYARAN RESMI", rx, hy + 96);

  c.font = `700 26px ${font.isi}, sans-serif`;
  const pilNoTeks = `No: ${noKwt}`;
  const pilNoW = c.measureText(pilNoTeks).width + 44;
  c.fillStyle = "#ffffff";
  bulat(c, rx - pilNoW, hy + 114, pilNoW, 48, 12);
  c.fill();
  c.strokeStyle = GARIS;
  c.lineWidth = 3;
  c.stroke();
  c.fillStyle = TINTA;
  c.textAlign = "center";
  c.fillText(pilNoTeks, rx - pilNoW / 2, hy + 147);

  // Garis pemisah header tegas
  hy = m + 292;
  c.strokeStyle = UNGU;
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(m + 16, hy);
  c.lineTo(m + cw - 16, hy);
  c.stroke();

  // Tabel informasi pembayaran (baris bergaris tegas & font besar)
  let y = hy + 44;
  const barisInfo: [string, string][] = [
    ["Telah diterima dari", t.namaOrtu?.trim() ? t.namaOrtu : `Orang tua / Wali ${t.namaAnak}`],
    ["Nama siswa", t.namaAnak],
    ...(t.sesi?.trim() ? ([["Guru / Sesi", t.sesi.trim()]] as [string, string][]) : []),
    [
      "Untuk pembayaran",
      semuaBulan.length > 1 ? `SPP ${semuaBulan.length} bulan (${labelBulan})` : `SPP Bulan ${labelBulan}`,
    ],
    ["Metode pembayaran", t.metode ? LABEL_METODE[t.metode] : "–"],
    ["Tanggal bayar", t.dibayarPada ? tglSpp(t.dibayarPada) : "–"],
  ];

  const tinggiBaris = 80;
  const lebarLabel = 450;
  c.strokeStyle = GARIS;
  c.lineWidth = 2.5;
  bulat(c, ix, y, lebarIsi, barisInfo.length * tinggiBaris, 18);
  c.stroke();

  barisInfo.forEach(([label, nilai], idx) => {
    const ry = y + idx * tinggiBaris;
    if (idx % 2 === 0) {
      c.save();
      bulat(c, ix, y, lebarIsi, barisInfo.length * tinggiBaris, 18);
      c.clip();
      c.fillStyle = LATAR_BARIS;
      c.fillRect(ix, ry, lebarIsi, tinggiBaris);
      c.restore();
    }
    if (idx > 0) {
      c.strokeStyle = GARIS;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(ix, ry);
      c.lineTo(rx, ry);
      c.stroke();
    }
    const midY = ry + tinggiBaris / 2 + 12;
    c.textAlign = "left";
    c.fillStyle = TINTA_SEKUNDER;
    c.font = `600 30px ${font.isi}, sans-serif`;
    c.fillText(label, ix + 34, midY);

    c.fillStyle = TINTA;
    c.font = `700 34px ${font.isi}, sans-serif`;
    c.fillText(":", ix + lebarLabel - 24, midY);
    const teksNilai = pecahBaris(c, nilai, lebarIsi - lebarLabel - 46, 1)[0] ?? nilai;
    c.fillText(teksNilai, ix + lebarLabel + 10, midY);
  });

  y += barisInfo.length * tinggiBaris + 24;

  // Rincian bulan jika pembayaran gabungan lebih dari 1 bulan
  if (semuaBulan.length > 1) {
    const rincian = semuaBulan.map((x) => `${namaBulan(x.bulan)} ${formatRupiah(x.nominal)}`).join("  •  ");
    c.font = `600 24px ${font.isi}, sans-serif`;
    const barisRincian = pecahBaris(c, `Rincian: ${rincian}`, lebarIsi - 64, 2);
    const boxH = barisRincian.length * 36 + 34;
    c.fillStyle = "#fff9e6";
    bulat(c, ix, y, lebarIsi, boxH, 16);
    c.fill();
    c.strokeStyle = "#e6ca5c";
    c.lineWidth = 2.5;
    c.stroke();
    c.textAlign = "left";
    c.fillStyle = TINTA;
    barisRincian.forEach((b, i) => c.fillText(b, ix + 32, y + 40 + i * 36));
    y += boxH + 24;
  } else {
    y += 18;
  }

  // Kotak Total Dibayar + Stempel LUNAS kontras tinggi
  const totalH = 224;
  c.fillStyle = "#efeafc";
  bulat(c, ix, y, lebarIsi, totalH, 24);
  c.fill();
  c.strokeStyle = UNGU;
  c.lineWidth = 4;
  c.stroke();

  c.textAlign = "left";
  c.fillStyle = UNGU;
  c.font = `700 26px ${font.isi}, sans-serif`;
  c.fillText("TOTAL YANG DIBAYAR", ix + 44, y + 54);

  c.fillStyle = TINTA;
  c.font = `700 84px ${font.judul}, sans-serif`;
  c.fillText(formatRupiah(totalNominal), ix + 44, y + 142);

  c.fillStyle = TINTA_SEKUNDER;
  c.font = `italic 600 28px ${font.isi}, sans-serif`;
  const barisTerbilang = pecahBaris(c, `Terbilang: ${terbilang(totalNominal)}`, lebarIsi - 470, 1)[0];
  c.fillText(barisTerbilang, ix + 44, y + 190);

  // Stempel LUNAS dengan bingkai ganda + ikon centang
  const sw = 330;
  const sh = 114;
  const sx = rx - sw - 46;
  const sy = y + (totalH - sh) / 2;
  c.fillStyle = HIJAU_BG;
  bulat(c, sx, sy, sw, sh, 20);
  c.fill();
  c.strokeStyle = HIJAU_GARIS;
  c.lineWidth = 6;
  c.stroke();
  c.strokeStyle = "#86efac";
  c.lineWidth = 3;
  bulat(c, sx + 10, sy + 10, sw - 20, sh - 20, 14);
  c.stroke();

  c.strokeStyle = HIJAU;
  c.lineWidth = 9;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(sx + 48, sy + 59);
  c.lineTo(sx + 68, sy + 79);
  c.lineTo(sx + 106, sy + 37);
  c.stroke();

  c.fillStyle = HIJAU;
  c.font = `700 50px ${font.judul}, sans-serif`;
  c.textAlign = "left";
  c.fillText("LUNAS", sx + 124, sy + 75);

  // Footer: keterangan elektronik & tanda tangan admin
  const fy = m + ch - 230;
  c.strokeStyle = GARIS;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(ix, fy);
  c.lineTo(rx, fy);
  c.stroke();

  c.textAlign = "left";
  c.fillStyle = TINTA_SEKUNDER;
  c.font = `500 24px ${font.isi}, sans-serif`;
  c.fillText("Kwitansi ini merupakan bukti pembayaran resmi elektronik", ix, fy + 66);
  c.fillText(`dari ${lembaga.namaLengkap}.`, ix, fy + 100);
  c.fillStyle = TINTA;
  c.font = `600 24px ${font.isi}, sans-serif`;
  c.fillText(`Dicetak pada: ${tanggalCetak}`, ix, fy + 146);

  const cx = rx - 230;
  c.textAlign = "center";
  c.fillStyle = TINTA_SEKUNDER;
  c.font = `600 26px ${font.isi}, sans-serif`;
  c.fillText(`Batam, ${t.dibayarPada ? tglSpp(t.dibayarPada) : tanggalCetak}`, cx, fy + 48);

  c.strokeStyle = "#8c82b0";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(cx - 210, fy + 126);
  c.lineTo(cx + 210, fy + 126);
  c.stroke();

  c.fillStyle = TINTA;
  c.font = `700 28px ${font.judul}, sans-serif`;
  c.fillText("Admin Bimbel Lensa Baca", cx, fy + 166);

  const jpeg = canvas.toDataURL("image/jpeg", 0.96);
  const blob = pdfDariJpeg([{ jpegDataUrl: jpeg, lebarPx: LEBAR_PX, tinggiPx: TINGGI_PX }], KERTAS_A5_MENDATAR);
  const namaBersih = t.namaAnak
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  unduhBlob(blob, `kwitansi-spp-${namaBersih}-${t.bulan}.pdf`);
}
