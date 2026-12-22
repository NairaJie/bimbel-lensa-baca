// Generator kwitansi pembayaran SPP berbentuk PDF (A5 mendatar), digambar lewat kanvas di browser tanpa pustaka tambahan.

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

const LEBAR_PX = 1754;
const TINGGI_PX = 1240;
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

function potongTeks(c: CanvasRenderingContext2D, teks: string, maksLebar: number): string {
  if (c.measureText(teks).width <= maksLebar) return teks;
  let t = teks;
  while (t.length > 3 && c.measureText(`${t}…`).width > maksLebar) t = t.slice(0, -1);
  return `${t}…`;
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

  // Latar lembut
  c.fillStyle = "#f4f1fd";
  c.fillRect(0, 0, LEBAR_PX, TINGGI_PX);

  // Kartu utama
  const padX = 72;
  const padY = 64;
  const cw = LEBAR_PX - padX * 2;
  const ch = TINGGI_PX - padY * 2;
  c.fillStyle = "#ffffff";
  bulat(c, padX, padY, cw, ch, 36);
  c.fill();
  c.strokeStyle = "#dfd7f8";
  c.lineWidth = 4;
  c.stroke();

  // Pita atas ungu
  c.save();
  bulat(c, padX, padY, cw, ch, 36);
  c.clip();
  c.fillStyle = "#5b3fd6";
  c.fillRect(padX, padY, cw, 22);
  c.restore();

  // Logo & alamat lembaga
  const ix = padX + 72;
  const rx = padX + cw - 72;
  let y = padY + 68;
  if (logoImg) {
    const lw = 210;
    const lh = (lw * logoImg.naturalHeight) / logoImg.naturalWidth;
    c.drawImage(logoImg, ix, y, lw, lh);
    c.fillStyle = "#2b2350";
    c.font = `600 22px "${font.isi}", sans-serif`;
    c.textAlign = "left";
    c.fillText(lembaga.namaLengkap, ix + lw + 32, y + 28);
    c.fillStyle = "#625a82";
    c.font = `400 18px "${font.isi}", sans-serif`;
    c.fillText(potongTeks(c, kontak.alamat, 760), ix + lw + 32, y + 58);
    c.fillText(`WhatsApp: ${kontak.telepon}`, ix + lw + 32, y + 86);
  } else {
    c.fillStyle = "#5b3fd6";
    c.font = `700 42px "${font.judul}", sans-serif`;
    c.textAlign = "left";
    c.fillText(lembaga.namaLengkap, ix, y + 42);
    c.fillStyle = "#625a82";
    c.font = `400 19px "${font.isi}", sans-serif`;
    c.fillText(potongTeks(c, kontak.alamat, 920), ix, y + 76);
  }

  // Judul kanan: KWITANSI
  c.textAlign = "right";
  c.fillStyle = "#2b2350";
  c.font = `700 40px "${font.judul}", sans-serif`;
  c.fillText("KWITANSI SPP", rx, y + 40);
  c.fillStyle = "#625a82";
  c.font = `600 20px "${font.isi}", sans-serif`;
  c.fillText(`No. ${noKwt}`, rx, y + 74);

  // Garis pemisah header
  y += 136;
  c.strokeStyle = "#e6e0f7";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(ix, y);
  c.lineTo(rx, y);
  c.stroke();

  // Tabel informasi pembayaran
  y += 58;
  const barisInfo: [string, string][] = [
    ["Telah diterima dari", t.namaOrtu?.trim() ? t.namaOrtu : `Orang tua ${t.namaAnak}`],
    ["Nama siswa", t.sesi ? `${t.namaAnak}  (${t.sesi})` : t.namaAnak],
    [
      "Untuk pembayaran",
      semuaBulan.length > 1 ? `SPP ${semuaBulan.length} bulan (${labelBulan})` : `SPP ${labelBulan}`,
    ],
    ["Cara bayar", t.metode ? LABEL_METODE[t.metode] : "–"],
    ["Tanggal bayar", t.dibayarPada ? tglSpp(t.dibayarPada) : "–"],
  ];

  const kolNilaiX = ix + 340;
  for (const [label, nilai] of barisInfo) {
    c.textAlign = "left";
    c.fillStyle = "#625a82";
    c.font = `500 24px "${font.isi}", sans-serif`;
    c.fillText(label, ix, y);
    c.fillStyle = "#2b2350";
    c.font = `600 26px "${font.isi}", sans-serif`;
    c.fillText(`:  ${potongTeks(c, nilai, rx - kolNilaiX - 30)}`, kolNilaiX, y);
    y += 58;
  }

  // Rincian bulan bila lebih dari 1 bulan sekaligus
  if (semuaBulan.length > 1) {
    y += 6;
    const rincian = semuaBulan.map((x) => `${namaBulan(x.bulan)} (${formatRupiah(x.nominal)})`).join(" · ");
    c.fillStyle = "#f4f1fd";
    bulat(c, ix, y - 28, rx - ix, 52, 14);
    c.fill();
    c.fillStyle = "#4b4172";
    c.font = `500 18px "${font.isi}", sans-serif`;
    c.fillText(potongTeks(c, `Rincian: ${rincian}`, rx - ix - 36), ix + 18, y + 4);
    y += 58;
  } else {
    y += 28;
  }

  // Kotak total nominal & stamp LUNAS
  const kotakH = 148;
  c.fillStyle = "#f4f1fd";
  bulat(c, ix, y, rx - ix, kotakH, 24);
  c.fill();
  c.strokeStyle = "#d5cbf4";
  c.lineWidth = 3;
  c.stroke();

  c.textAlign = "left";
  c.fillStyle = "#625a82";
  c.font = `600 20px "${font.isi}", sans-serif`;
  c.fillText("JUMLAH DIBAYAR", ix + 36, y + 42);
  c.fillStyle = "#5b3fd6";
  c.font = `700 50px "${font.judul}", sans-serif`;
  c.fillText(formatRupiah(totalNominal), ix + 36, y + 98);
  c.fillStyle = "#4b4172";
  c.font = `italic 20px "${font.isi}", sans-serif`;
  c.fillText(potongTeks(c, `Terbilang: ${terbilang(totalNominal)}`, rx - ix - 360), ix + 36, y + 130);

  // Stempel LUNAS
  const sw = 230;
  const sh = 74;
  const sx = rx - sw - 36;
  const sy = y + (kotakH - sh) / 2;
  c.fillStyle = "#dcfce7";
  bulat(c, sx, sy, sw, sh, 999);
  c.fill();
  c.strokeStyle = "#16a34a";
  c.lineWidth = 4;
  c.stroke();
  c.fillStyle = "#15803d";
  c.font = `700 32px "${font.judul}", sans-serif`;
  c.textAlign = "center";
  c.fillText("LUNAS", sx + sw / 2, sy + 48);

  // Footer
  const fy = padY + ch - 110;
  c.textAlign = "left";
  c.fillStyle = "#625a82";
  c.font = `400 18px "${font.isi}", sans-serif`;
  c.fillText("Kwitansi ini merupakan bukti pembayaran resmi yang diterbitkan secara elektronik.", ix, fy + 46);
  c.fillText(`Dicetak pada: ${tanggalCetak}`, ix, fy + 74);

  c.textAlign = "center";
  c.fillStyle = "#625a82";
  c.font = `500 20px "${font.isi}", sans-serif`;
  c.fillText(`Batam, ${t.dibayarPada ? tglSpp(t.dibayarPada) : tanggalCetak}`, rx - 150, fy - 12);
  c.fillStyle = "#2b2350";
  c.font = `700 22px "${font.isi}", sans-serif`;
  c.fillText("Admin Bimbel Lensa Baca", rx - 150, fy + 66);
  c.strokeStyle = "#b8aee0";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(rx - 280, fy + 38);
  c.lineTo(rx - 20, fy + 38);
  c.stroke();

  const jpeg = canvas.toDataURL("image/jpeg", 0.92);
  const blob = pdfDariJpeg([{ jpegDataUrl: jpeg, lebarPx: LEBAR_PX, tinggiPx: TINGGI_PX }], KERTAS_A5_MENDATAR);
  const namaBersih = t.namaAnak
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  unduhBlob(blob, `kwitansi-spp-${namaBersih}-${t.bulan}.pdf`);
}
