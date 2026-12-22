// Gambar dan PDF untuk rapot, kartu WhatsApp, dan sertifikat (hanya di browser, tanpa pustaka tambahan).
// Semua digambar di <canvas> lalu dibungkus PDF lewat pdfGambar.ts. Tanda tangan memakai salinan saat terbit.
import { kontak, lembaga } from "@/content/lembaga";
import { judulWarna, latarRingkasan, latarSertifikat, medali } from "@/lib/hiasSertifikat";
import { LOGO_TULISAN } from "@/lib/logo";
import { MASKOT, type NamaMaskot } from "@/lib/maskot";
import { KERTAS, pdfDariJpeg, type HalamanJpeg } from "@/lib/pdfGambar";
import type { ItemLinimasa } from "@/lib/perkembangan";
import { buatMatriksQr } from "@/lib/qr";

// Bahan gambar bersama: nama font, logo, dan maskot yang sudah dimuat.
export type Font = { judul: string; isi: string; logo: HTMLImageElement | null; maskot: Partial<Record<NamaMaskot, HTMLImageElement | null>> };
type Ctx = CanvasRenderingContext2D;
type StatusNilai = "tercapai" | "belum_tercapai" | "belum_dinilai";

// Bentuk snapshot rapot (sama dengan rapotStore.Snapshot, ditulis ulang supaya file ini tidak menarik kode server).
export type SnapshotRapot = {
  siswa: { nama: string; sesi: string };
  periode: { nama: string; mulai: string; selesai: string };
  indikator: { id: string; urutan: number; judul: string; rincian: string | null; kelompok: string | null; status: StatusNilai }[];
  ringkas: { tercapai: number; belum_tercapai: number; belum_dinilai: number; total: number };
  catatan_guru: string;
  guru: string;
  diterbitkan_pada: string;
  diperbarui_pada?: string | null;
};

const W = {
  violet: "#6a4be0",
  violetTua: "#3b2594",
  tinta: "#2b2350",
  redup: "#6f6890",
  kertas: "#ffffff",
  lilac: "#ece6fd",
  lilacMuda: "#f6f3ff",
  mint: "#cdf3e5",
  ok: "#1f7a4f",
  lemon: "#ffe66d",
  pink: "#ffd1e3",
  garis: "#d9d0f7",
};

const LABEL: Record<StatusNilai, string> = { tercapai: "Tercapai", belum_tercapai: "Belum Tercapai", belum_dinilai: "–" };
const LATAR: Record<StatusNilai, string> = { tercapai: W.mint, belum_tercapai: "#fff3b0", belum_dinilai: W.lilac };
const TEKS: Record<StatusNilai, string> = { tercapai: W.ok, belum_tercapai: W.tinta, belum_dinilai: W.redup };

// ------------------------------------------------------------------------------------------------------------------
// Bantuan umum
// ------------------------------------------------------------------------------------------------------------------

const MASKOT_DIPAKAI: NamaMaskot[] = ["wisuda", "rayakan", "sorak", "gemas", "catat"];

export async function siapkanFont(): Promise<Font> {
  const gaya = getComputedStyle(document.documentElement);
  const f = {
    judul: gaya.getPropertyValue("--font-heading").trim() || "sans-serif",
    isi: gaya.getPropertyValue("--font-body").trim() || "sans-serif",
  };
  const [gambarLogo, gambarMaskot] = await Promise.all([
    muatGambar(LOGO_TULISAN.src, "default"),
    Promise.all(MASKOT_DIPAKAI.map(async (n) => [n, await muatGambar(MASKOT[n].src, "default")] as const)),
    ...[`700 30px ${f.judul}`, `800 30px ${f.judul}`, `400 20px ${f.isi}`, `500 20px ${f.isi}`, `700 20px ${f.isi}`].map((x) =>
      document.fonts.load(x),
    ),
  ]);
  return { ...f, logo: gambarLogo, maskot: Object.fromEntries(gambarMaskot) };
}

// Memuat gambar (mis. tanda tangan dari endpoint yang dilindungi sesi). null bila tidak ada.
export async function muatGambar(url: string | null, cache: RequestCache = "no-store"): Promise<HTMLImageElement | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { cache });
    if (!res.ok) return null;
    const blobUrl = URL.createObjectURL(await res.blob());
    const img = new Image();
    await new Promise<void>((ok, gagal) => {
      img.onload = () => ok();
      img.onerror = () => gagal(new Error("gambar"));
      img.src = blobUrl;
    });
    return img;
  } catch {
    return null;
  }
}

function tglPanjang(isoAtauTgl: string): string {
  const tanggalSaja = /^\d{4}-\d{2}-\d{2}$/.test(isoAtauTgl);
  const d = tanggalSaja ? new Date(`${isoAtauTgl}T00:00:00Z`) : new Date(isoAtauTgl);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: tanggalSaja ? "UTC" : "Asia/Jakarta" }).format(d);
}

// Kota untuk baris "Batam, 10 Desember 2026", diambil dari alamat lembaga (bagian setelah koma terakhir kedua).
function kota(): string {
  const bagian = kontak.alamat.split(",").map((s) => s.trim());
  return bagian.length >= 2 ? bagian[bagian.length - 2] : "";
}

function bungkus(c: Ctx, teks: string, lebar: number): string[] {
  const hasil: string[] = [];
  for (const paragraf of teks.split(/\n/)) {
    const kata = paragraf.split(/\s+/).filter(Boolean);
    if (kata.length === 0) {
      hasil.push("");
      continue;
    }
    let baris = "";
    for (const k of kata) {
      const coba = baris ? `${baris} ${k}` : k;
      if (c.measureText(coba).width <= lebar || !baris) baris = coba;
      else {
        hasil.push(baris);
        baris = k;
      }
    }
    hasil.push(baris);
  }
  return hasil;
}

function kotak(c: Ctx, x: number, y: number, w: number, h: number, r: number, warna: string) {
  c.fillStyle = warna;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

// Logo resmi "lensa baca" selebar `w`. Mengembalikan tingginya. Tetap jalan tanpa logo bila gambarnya gagal dimuat.
function logo(c: Ctx, f: Font, x: number, y: number, w: number): number {
  const h = (w * LOGO_TULISAN.tinggi) / LOGO_TULISAN.lebar;
  if (f.logo) c.drawImage(f.logo, x, y, w, h);
  return h;
}

// Maskot setinggi `h`, tengahnya di xTengah, kakinya di yBawah. Dilewati bila gambarnya gagal dimuat.
function maskot(c: Ctx, f: Font, nama: NamaMaskot, xTengah: number, yBawah: number, h: number) {
  const img = f.maskot[nama];
  if (!img) return;
  const w = (h * img.width) / img.height;
  c.drawImage(img, xTengah - w / 2, yBawah - h, w, h);
}

function kanvasBaru(lebar: number, tinggi: number): [HTMLCanvasElement, Ctx] {
  const k = document.createElement("canvas");
  k.width = lebar;
  k.height = tinggi;
  const c = k.getContext("2d");
  if (!c) throw new Error("Browser tidak mendukung pembuatan PDF.");
  c.fillStyle = W.kertas;
  c.fillRect(0, 0, lebar, tinggi);
  c.textBaseline = "top";
  return [k, c];
}

function tandaTangan(c: Ctx, f: Font, ttd: HTMLImageElement | null, nama: string, xTengah: number, y: number, judul: string, tanggal: string) {
  c.textAlign = "center";
  c.fillStyle = W.tinta;
  c.font = `400 22px ${f.isi}`;
  c.fillText(tanggal, xTengah, y);
  c.fillText(judul, xTengah, y + 32);
  const tinggiTtd = 110;
  if (ttd) {
    const skala = Math.min(280 / ttd.width, tinggiTtd / ttd.height);
    const w = ttd.width * skala;
    const h = ttd.height * skala;
    c.drawImage(ttd, xTengah - w / 2, y + 66 + (tinggiTtd - h) / 2, w, h);
  }
  c.strokeStyle = W.tinta;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(xTengah - 150, y + 66 + tinggiTtd + 8);
  c.lineTo(xTengah + 150, y + 66 + tinggiTtd + 8);
  c.stroke();
  c.font = `700 22px ${f.isi}`;
  c.fillText(nama, xTengah, y + 66 + tinggiTtd + 16);
  c.textAlign = "left";
  return y + 66 + tinggiTtd + 50;
}

const keJpeg = (k: HTMLCanvasElement): HalamanJpeg => ({ jpegDataUrl: k.toDataURL("image/jpeg", 0.92), lebarPx: k.width, tinggiPx: k.height });

// ------------------------------------------------------------------------------------------------------------------
// Rapot PDF A4 portrait (UC-R10, UC-M04)
// ------------------------------------------------------------------------------------------------------------------

const A4P = { w: 1240, h: 1754 };

function halamanRapot(s: SnapshotRapot, ttd: HTMLImageElement | null, f: Font): HTMLCanvasElement[] {
  const tepi = 90;
  const lebarIsi = A4P.w - tepi * 2;
  const batasBawah = A4P.h - 110;
  const halaman: HTMLCanvasElement[] = [];
  let k!: HTMLCanvasElement;
  let c!: Ctx;
  let y = 0;

  const kolNo = 60;
  const kolKet = 220;
  const kolJudul = lebarIsi - kolNo - kolKet;

  const kepalaTabel = () => {
    kotak(c, tepi, y, lebarIsi, 46, 10, W.violet);
    c.fillStyle = "#ffffff";
    c.font = `700 20px ${f.isi}`;
    c.fillText("No", tepi + 16, y + 13);
    c.fillText("Kemampuan", tepi + kolNo + 10, y + 13);
    c.fillText("Keterangan", tepi + kolNo + kolJudul + 14, y + 13);
    y += 54;
  };

  const halamanBaru = (lanjutan: boolean) => {
    [k, c] = kanvasBaru(A4P.w, A4P.h);
    halaman.push(k);
    y = tepi - 20;
    if (lanjutan) {
      c.fillStyle = W.redup;
      c.font = `400 20px ${f.isi}`;
      c.fillText(`${s.siswa.nama} · ${s.periode.nama} (lanjutan)`, tepi, y);
      y += 44;
    }
  };

  // Halaman pertama: kop + identitas
  halamanBaru(false);
  const kiriKop = tepi + 190;
  logo(c!, f, tepi, y + 2, 166);
  c.fillStyle = W.violet;
  c.font = `800 38px ${f.judul}`;
  c.fillText(lembaga.namaLengkap, kiriKop, y + 6);
  c.fillStyle = W.redup;
  c.font = `400 19px ${f.isi}`;
  bungkus(c!, kontak.alamat, lebarIsi - 190).forEach((b, i) => c.fillText(b, kiriKop, y + 56 + i * 24));
  c.fillText(`WhatsApp ${kontak.telepon} · Instagram ${kontak.instagram.handle}`, kiriKop, y + 56 + bungkus(c!, kontak.alamat, lebarIsi - 190).length * 24);
  y += 118;
  c.fillStyle = W.violet;
  c.fillRect(tepi, y, lebarIsi, 4);
  y += 26;

  c.textAlign = "center";
  c.fillStyle = W.tinta;
  c.font = `800 40px ${f.judul}`;
  c.fillText("Rapot Perkembangan Calistung", A4P.w / 2, y);
  c.font = `500 22px ${f.isi}`;
  c.fillStyle = W.redup;
  c.fillText(`Periode ${s.periode.nama} (${tglPanjang(s.periode.mulai)} – ${tglPanjang(s.periode.selesai)})`, A4P.w / 2, y + 54);
  c.textAlign = "left";
  y += 96;

  maskot(c!, f, "gemas", tepi + lebarIsi - 135, y + 64, 158); // mengintip dari balik kotak identitas
  kotak(c!, tepi, y, lebarIsi, 118, 16, W.lilacMuda);
  c.fillStyle = W.redup;
  c.font = `500 19px ${f.isi}`;
  c.fillText("Nama anak", tepi + 24, y + 20);
  c.fillText("Kelas", tepi + 24, y + 66);
  c.fillStyle = W.tinta;
  c.font = `700 26px ${f.judul}`;
  c.fillText(s.siswa.nama, tepi + 170, y + 16);
  c.font = `500 21px ${f.isi}`;
  c.fillText(s.siswa.sesi, tepi + 170, y + 65);
  // Ringkas di kanan
  const persen = s.ringkas.total ? Math.round((s.ringkas.tercapai / s.ringkas.total) * 100) : 0;
  kotak(c!, tepi + lebarIsi - 250, y + 14, 230, 90, 14, W.mint);
  c.textAlign = "center";
  c.fillStyle = W.ok;
  c.font = `800 36px ${f.judul}`;
  c.fillText(`${s.ringkas.tercapai}/${s.ringkas.total}`, tepi + lebarIsi - 135, y + 22);
  c.font = `700 17px ${f.isi}`;
  c.fillText(`kemampuan tercapai (${persen}%)`, tepi + lebarIsi - 135, y + 72);
  c.textAlign = "left";
  y += 136;

  kepalaTabel();
  s.indikator.forEach((n, i) => {
    c.font = `700 21px ${f.isi}`;
    const barisJudul = bungkus(c, n.judul, kolJudul - 20);
    c.font = `400 18px ${f.isi}`;
    const barisRinci = n.rincian ? bungkus(c, n.rincian, kolJudul - 20) : [];
    const tinggi = Math.max(50, 14 + barisJudul.length * 28 + barisRinci.length * 24 + 6);
    if (y + tinggi > batasBawah) {
      halamanBaru(true);
      kepalaTabel();
    }
    if (i % 2 === 1) kotak(c, tepi, y - 2, lebarIsi, tinggi, 8, W.lilacMuda);
    c.fillStyle = W.redup;
    c.font = `700 20px ${f.isi}`;
    c.fillText(`${i + 1}.`, tepi + 16, y + 14);
    c.fillStyle = W.tinta;
    c.font = `700 21px ${f.isi}`;
    barisJudul.forEach((b, j) => c.fillText(b, tepi + kolNo + 10, y + 12 + j * 28));
    c.fillStyle = W.redup;
    c.font = `400 18px ${f.isi}`;
    barisRinci.forEach((b, j) => c.fillText(b, tepi + kolNo + 10, y + 12 + barisJudul.length * 28 + j * 24));
    const xKet = tepi + kolNo + kolJudul + 10;
    kotak(c, xKet, y + 8, kolKet - 20, 38, 19, LATAR[n.status]);
    c.fillStyle = TEKS[n.status];
    c.font = `700 19px ${f.isi}`;
    c.textAlign = "center";
    c.fillText(LABEL[n.status], xKet + (kolKet - 20) / 2, y + 17);
    c.textAlign = "left";
    y += tinggi + 4;
  });

  // Legenda
  y += 10;
  if (y + 40 > batasBawah) halamanBaru(true);
  c.fillStyle = W.redup;
  c.font = `400 18px ${f.isi}`;
  c.fillText("Keterangan: Tercapai = sudah dikuasai · Belum Tercapai = masih berlatih · – = belum diukur di periode ini.", tepi, y);
  y += 46;

  // Catatan guru (kiri) dan tanda tangan (kanan) berdampingan supaya tanda tangan tidak terpisah sendirian di halaman baru.
  const lebarTtd = 360;
  const lebarCatatan = lebarIsi - lebarTtd - 24;
  c.font = `400 21px ${f.isi}`;
  // Maskot berdiri di samping catatan hanya bila catatannya pendek, supaya tidak menambah halaman.
  const barisSempit = bungkus(c, s.catatan_guru || "–", lebarCatatan - 48 - 170);
  const adaMaskot = Boolean(f.maskot.catat) && barisSempit.length <= 6;
  const barisCatatan = adaMaskot ? barisSempit : bungkus(c, s.catatan_guru || "–", lebarCatatan - 48);
  const tinggiCatatan = adaMaskot ? 240 : 60 + barisCatatan.length * 30;
  const tinggiBlok = Math.max(tinggiCatatan, 240);
  if (y + tinggiBlok > batasBawah) halamanBaru(true);
  kotak(c, tepi, y, lebarCatatan, tinggiCatatan, 16, W.lilacMuda);
  c.fillStyle = W.redup;
  c.font = `700 19px ${f.isi}`;
  c.fillText("Catatan guru", tepi + 24, y + 18);
  c.fillStyle = W.tinta;
  c.font = `400 21px ${f.isi}`;
  barisCatatan.forEach((b, i) => c.fillText(b, tepi + 24, y + 50 + i * 30));
  if (adaMaskot) maskot(c, f, "catat", tepi + lebarCatatan - 100, y + 226, 206);
  const tempat = kota();
  tandaTangan(c, f, ttd, s.guru, tepi + lebarIsi - lebarTtd / 2, y, "Guru,", `${tempat ? `${tempat}, ` : ""}${tglPanjang(s.diterbitkan_pada)}`);

  // Kaki tiap halaman
  halaman.forEach((h, i) => {
    const cc = h.getContext("2d")!;
    cc.fillStyle = W.redup;
    cc.font = `400 17px ${f.isi}`;
    cc.textBaseline = "top";
    const kiri = `Diterbitkan ${tglPanjang(s.diterbitkan_pada)}${s.diperbarui_pada ? ` · Diperbarui ${tglPanjang(s.diperbarui_pada)}` : ""}`;
    cc.fillText(kiri, tepi, A4P.h - 70);
    cc.textAlign = "right";
    cc.fillText(`Halaman ${i + 1} dari ${halaman.length}`, A4P.w - tepi, A4P.h - 70);
    cc.textAlign = "left";
  });

  return halaman;
}

export function pdfRapot(s: SnapshotRapot, ttd: HTMLImageElement | null, f: Font): Blob {
  return pdfDariJpeg(halamanRapot(s, ttd, f).map(keJpeg), KERTAS.a4);
}

// Cetak massal (UC-R10, Could): banyak rapot dalam satu PDF, tiap rapot mulai di halaman baru.
// Halaman diubah ke JPEG satu per satu supaya memori kanvas tidak menumpuk.
export function pdfRapotMassal(daftar: { snapshot: SnapshotRapot; ttd: HTMLImageElement | null }[], f: Font): Blob {
  const jpeg: HalamanJpeg[] = [];
  for (const r of daftar) for (const h of halamanRapot(r.snapshot, r.ttd, f)) jpeg.push(keJpeg(h));
  return pdfDariJpeg(jpeg, KERTAS.a4);
}

// ------------------------------------------------------------------------------------------------------------------
// Kartu WhatsApp PNG 1080×1350 (UC-N01). Hanya nama depan anak.
// ------------------------------------------------------------------------------------------------------------------

export function kartuWa(
  d: { namaDepan: string; periode: string; tercapai: number; total: number; baruTercapai: string[]; situs: string },
  f: Font,
): Promise<Blob> {
  const [k, c] = kanvasBaru(1080, 1350);
  c.fillStyle = "#fbf8ff";
  c.fillRect(0, 0, 1080, 1350);
  kotak(c, 60, 60, 960, 1230, 48, "#ffffff");

  logo(c, f, 110, 104, 200);
  c.fillStyle = W.violet;
  c.font = `800 46px ${f.judul}`;
  c.fillText("Rapot Digital", 336, 136);

  c.fillStyle = W.tinta;
  c.font = `800 52px ${f.judul}`;
  const judul = bungkus(c, `Rapot ${d.namaDepan} sudah terbit!`, 860);
  judul.forEach((b, i) => c.fillText(b, 110, 260 + i * 62));
  let y = 260 + judul.length * 62 + 8;
  c.fillStyle = W.redup;
  c.font = `500 30px ${f.isi}`;
  c.fillText(`Periode ${d.periode}`, 110, y);
  y += 80;

  // Lingkaran progres
  const cx = 350;
  const cy = y + 170;
  const r = 150;
  c.lineWidth = 34;
  c.lineCap = "round";
  c.strokeStyle = W.lilac;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  const rasio = d.total ? d.tercapai / d.total : 0;
  if (rasio > 0) {
    c.strokeStyle = W.violet;
    c.beginPath();
    c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * rasio);
    c.stroke();
  }
  c.textAlign = "center";
  c.fillStyle = W.tinta;
  c.font = `800 92px ${f.judul}`;
  c.fillText(`${d.tercapai}`, cx, cy - 66);
  c.fillStyle = W.redup;
  c.font = `600 24px ${f.isi}`;
  c.fillText(`dari ${d.total} kemampuan`, cx, cy + 34);
  c.fillText("tercapai", cx, cy + 68);
  c.textAlign = "left";
  maskot(c, f, "sorak", 760, cy + r + 20, 370);
  y = cy + r + 70;

  if (d.baruTercapai.length > 0) {
    c.fillStyle = W.ok;
    c.font = `700 28px ${f.isi}`;
    c.fillText("Baru tercapai periode ini", 110, y);
    y += 48;
    c.font = `500 28px ${f.isi}`;
    for (const j of d.baruTercapai.slice(0, 3)) {
      kotak(c, 110, y - 6, 860, 54, 27, W.mint);
      c.fillStyle = W.tinta;
      const t = bungkus(c, `✓ ${j}`, 820)[0];
      c.fillText(t, 132, y + 6);
      y += 66;
    }
  }

  kotak(c, 110, 1150, 860, 90, 45, W.violet);
  c.fillStyle = "#ffffff";
  c.font = `700 28px ${f.isi}`;
  c.textAlign = "center";
  c.fillText("Lihat rapot lengkap di akun orang tua", 540, 1166);
  c.font = `500 22px ${f.isi}`;
  c.fillText(`${d.situs}/masuk`, 540, 1204);
  c.textAlign = "left";

  return new Promise((ok, gagal) => k.toBlob((b) => (b ? ok(b) : gagal(new Error("Gagal membuat gambar."))), "image/png"));
}

// ------------------------------------------------------------------------------------------------------------------
// Sertifikat A4 landscape + halaman ringkasan belajar (UC-L02, UC-L03)
// ------------------------------------------------------------------------------------------------------------------

export type RingkasanBelajar = {
  sesi: string;
  tanggalMasuk: string;
  tanggalLulus: string;
  lamaBulan: number;
  jumlahPeriode: number;
  tercapai: number;
  total: number;
  linimasa: ItemLinimasa[];
};

export type DataSertifikat = {
  nama: string;
  nomor: string;
  tanggalLulus: string;
  teks: string;
  guru: string;
  catatanPenutup: string;
  ringkasan: RingkasanBelajar;
  kodeVerifikasi: string;
};

const A4L = { w: 1754, h: 1240 };

// Dua halaman: sertifikat dan ringkasan belajar. `contoh` memberi cap "CONTOH" supaya pratinjau tidak dikira sertifikat sah.
function halamanSertifikat(
  d: Omit<DataSertifikat, "ringkasan"> & { ringkasan: RingkasanBelajar | null },
  ttd: HTMLImageElement | null,
  f: Font,
  urlVerifikasi: string,
  contoh = false,
): HTMLCanvasElement[] {
  const halaman: HTMLCanvasElement[] = [];

  // Halaman 1: sertifikat
  {
    const [k, c] = kanvasBaru(A4L.w, A4L.h);
    halaman.push(k);
    latarSertifikat(c, A4L.w, A4L.h, f.judul);
    maskot(c, f, "wisuda", 212, 1200, 470);

    // Semua isi berpusat di tengah kertas; QR dan tanda tangan berjarak sama dari medali.
    const tengah = A4L.w / 2;
    logo(c, f, tengah - 100, 84, 200);
    judulWarna(c, "SERTIFIKAT", tengah, 282, 146, f.judul);
    kotak(c, tengah - 190, 362, 380, 62, 31, W.violet);
    c.textAlign = "center";
    c.fillStyle = "#ffffff";
    c.font = `800 38px ${f.judul}`;
    c.fillText("KELULUSAN", tengah, 376);
    c.fillStyle = W.redup;
    c.font = `500 22px ${f.isi}`;
    c.fillText(`Nomor: ${d.nomor}`, tengah, 442);
    c.font = `400 27px ${f.isi}`;
    c.fillText("Diberikan kepada", tengah, 492);

    // Nama mengecil sampai muat satu baris.
    let ukuranNama = 80;
    do c.font = `800 ${ukuranNama}px ${f.judul}`;
    while (c.measureText(d.nama).width > 960 && (ukuranNama -= 2) > 30);
    c.fillStyle = W.violet;
    c.textBaseline = "middle";
    c.fillText(d.nama, tengah, 582, 980);
    c.textBaseline = "top";
    c.fillStyle = "#ffd84d";
    c.beginPath();
    c.roundRect(tengah - 330, 632, 660, 7, 4);
    c.fill();

    // Kalimat kelulusan (sampai 300 huruf) mengecil sampai paling banyak 4 baris.
    let ukuranTeks = 28;
    let barisTeks: string[];
    do {
      c.font = `400 ${ukuranTeks}px ${f.isi}`;
      barisTeks = bungkus(c, d.teks, 900);
    } while (barisTeks.length * ukuranTeks * 1.35 > 118 && (ukuranTeks -= 1) > 16);
    // Ratakan panjang baris supaya tidak ada satu kata sendirian di baris terakhir.
    for (let lebar = 880; lebar > 400; lebar -= 20) {
      const coba = bungkus(c, d.teks, lebar);
      if (coba.length > barisTeks.length) break;
      barisTeks = coba;
    }
    c.fillStyle = W.tinta;
    barisTeks.forEach((b, i) => c.fillText(b, tengah, 658 + i * ukuranTeks * 1.35));
    c.fillStyle = W.redup;
    c.font = `700 23px ${f.isi}`;
    c.fillText(`Lulus pada ${tglPanjang(d.tanggalLulus)}`, tengah, 790);
    c.textAlign = "left";

    medali(c, tengah, 912, 64);
    const tempat = kota();
    tandaTangan(c, f, ttd, d.guru, tengah + 290, 842, "Guru,", `${tempat ? `${tempat}, ` : ""}${tglPanjang(d.tanggalLulus)}`);

    // Kode QR verifikasi (kiri bawah awan): membuka halaman publik "Sertifikat sah" dengan nama disamarkan.
    const m = buatMatriksQr(urlVerifikasi);
    const sisi = 164;
    const modul = sisi / m.length;
    const qx = tengah - 290 - sisi / 2;
    const qy = 846;
    c.fillStyle = "#ffffff";
    c.fillRect(qx - 20, qy - 20, sisi + 40, sisi + 40); // tepi kosong (quiet zone) supaya mudah dipindai
    c.fillStyle = W.tinta;
    m.forEach((baris, r) => baris.forEach((isi, k) => isi && c.fillRect(qx + k * modul, qy + r * modul, Math.ceil(modul), Math.ceil(modul))));
    c.textAlign = "center";
    c.fillStyle = W.redup;
    c.font = `700 17px ${f.isi}`;
    c.fillText("Pindai untuk cek keaslian", qx + sisi / 2, qy + sisi + 24);
    c.font = `400 14px ${f.isi}`;
    c.fillText(urlVerifikasi.replace(/^https?:\/\//, ""), qx + sisi / 2, qy + sisi + 48, 310);
    c.textAlign = "left";

    if (contoh) {
      c.save();
      c.translate(A4L.w / 2, A4L.h / 2);
      c.rotate(-Math.PI / 8);
      c.globalAlpha = 0.09;
      c.fillStyle = W.violet;
      c.font = `800 330px ${f.judul}`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText("CONTOH", 0, 0);
      c.restore();
    }
  }

  // Halaman 2: ringkasan belajar (pratinjau sebelum terbit belum punya ringkasan)
  if (d.ringkasan) {
    const [k, c] = kanvasBaru(A4L.w, A4L.h);
    halaman.push(k);
    latarRingkasan(c, A4L.w, A4L.h);
    const r = d.ringkasan;
    const tepi = 90;
    logo(c, f, tepi, 64, 154);
    c.fillStyle = W.violet;
    c.font = `800 40px ${f.judul}`;
    c.fillText("Ringkasan Belajar", tepi + 178, 74);
    c.fillStyle = W.redup;
    c.font = `500 22px ${f.isi}`;
    c.fillText(`${d.nama} · Sertifikat ${d.nomor}`, tepi + 178, 124);

    const kotakInfo: [string, string][] = [
      ["Masuk", tglPanjang(r.tanggalMasuk)],
      ["Lulus", tglPanjang(r.tanggalLulus)],
      ["Lama belajar", r.lamaBulan < 1 ? "kurang dari 1 bulan" : `${r.lamaBulan} bulan`],
      ["Periode rapot", `${r.jumlahPeriode}`],
      ["Kemampuan tercapai", `${r.tercapai} dari ${r.total}`],
    ];
    const lebarKotak = (A4L.w - tepi * 2 - 4 * 16) / 5;
    maskot(c, f, "rayakan", A4L.w - tepi - lebarKotak / 2, 268, 232); // mengintip dari balik kotak terakhir
    kotakInfo.forEach(([lbl, isi], i) => {
      const x = tepi + i * (lebarKotak + 16);
      kotak(c, x, 180, lebarKotak, 96, 16, i === 4 ? W.mint : W.lilacMuda);
      c.fillStyle = W.redup;
      c.font = `500 18px ${f.isi}`;
      c.fillText(lbl, x + 18, 196);
      c.fillStyle = W.tinta;
      c.font = `700 24px ${f.judul}`;
      c.fillText(isi, x + 18, 228);
    });

    c.fillStyle = W.tinta;
    c.font = `700 26px ${f.judul}`;
    c.fillText("Linimasa kemampuan", tepi, 310);
    // Dua kolom
    const kolW = (A4L.w - tepi * 2 - 30) / 2;
    const perKol = Math.ceil(r.linimasa.length / 2);
    const ruang = 820 - 356;
    const tinggiBaris = Math.min(40, ruang / Math.max(perKol, 1));
    const ukuran = Math.max(15, Math.min(21, tinggiBaris - 14));
    r.linimasa.forEach((n, i) => {
      const kol = i < perKol ? 0 : 1;
      const brs = kol ? i - perKol : i;
      const x = tepi + kol * (kolW + 30);
      const y = 356 + brs * tinggiBaris;
      c.fillStyle = n.sejak ? W.ok : W.redup;
      c.font = `700 ${ukuran}px ${f.isi}`;
      c.fillText(n.sejak ? "✓" : "•", x, y);
      c.fillStyle = W.tinta;
      c.font = `500 ${ukuran}px ${f.isi}`;
      const kanan = n.sejak ? `sejak ${n.sejak}` : "belum tercapai";
      c.font = `400 ${ukuran - 2}px ${f.isi}`;
      const lebarKanan = c.measureText(kanan).width;
      c.fillStyle = W.redup;
      c.textAlign = "right";
      c.fillText(kanan, x + kolW, y + 1);
      c.textAlign = "left";
      c.fillStyle = W.tinta;
      c.font = `500 ${ukuran}px ${f.isi}`;
      let judul = n.judul;
      while (judul.length > 1 && c.measureText(judul).width > kolW - 40 - lebarKanan) judul = judul.slice(0, -2);
      c.fillText(judul === n.judul ? judul : `${judul}…`, x + 28, y);
    });

    c.font = `400 21px ${f.isi}`;
    const lebarCatatan = A4L.w - tepi * 2;
    const barisCatatan = bungkus(c, d.catatanPenutup || "–", lebarCatatan - 48).slice(0, 7);
    const yCat = 840;
    kotak(c, tepi, yCat, lebarCatatan, 60 + barisCatatan.length * 30, 16, W.lilacMuda);
    c.fillStyle = W.redup;
    c.font = `700 19px ${f.isi}`;
    c.fillText("Catatan penutup guru", tepi + 24, yCat + 18);
    c.fillStyle = W.tinta;
    c.font = `400 21px ${f.isi}`;
    barisCatatan.forEach((b, i) => c.fillText(b, tepi + 24, yCat + 50 + i * 30));
    c.fillStyle = W.redup;
    c.font = `400 18px ${f.isi}`;
    c.fillText(`${r.sesi}`, tepi, 1140);
    if (barisCatatan.length <= 3) maskot(c, f, "sorak", A4L.w - tepi - 90, 1190, 186);
  }

  return halaman;
}

export function pdfSertifikat(d: DataSertifikat, ttd: HTMLImageElement | null, f: Font, urlVerifikasi: string): Blob {
  return pdfDariJpeg(halamanSertifikat(d, ttd, f, urlVerifikasi).map(keJpeg), KERTAS.a4Mendatar);
}

// Pratinjau di layar: gambar yang sama persis dengan isi PDF-nya.
export function gambarSertifikat(d: DataSertifikat, ttd: HTMLImageElement | null, f: Font, urlVerifikasi: string): string[] {
  return halamanSertifikat(d, ttd, f, urlVerifikasi).map((k) => k.toDataURL("image/jpeg", 0.9));
}

// Pratinjau sebelum terbit: halaman sertifikat saja, bercap CONTOH.
export function gambarContohSertifikat(
  d: Pick<DataSertifikat, "nama" | "nomor" | "tanggalLulus" | "teks" | "guru">,
  ttd: HTMLImageElement | null,
  f: Font,
  asal: string,
): string {
  const isi = { ...d, catatanPenutup: "", kodeVerifikasi: "", ringkasan: null };
  return halamanSertifikat(isi, ttd, f, `${asal}/sertifikat/cek/contoh`, true)[0].toDataURL("image/jpeg", 0.9);
}
