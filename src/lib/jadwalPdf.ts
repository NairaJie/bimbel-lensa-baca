// Jadwal kelas siap cetak (A4 mendatar): kolom = pengajar, baris = jam sesi, tiap sel berisi kelas, jam, dan nama anak.
// Digambar di <canvas> lalu dibungkus PDF (hanya di browser). Nomor HP dan data pribadi lain sengaja tidak dicetak.
import { KERTAS, pdfDariJpeg, type HalamanJpeg } from "@/lib/pdfGambar";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";

const LEBAR = 1754; // A4 mendatar ±150 dpi
const TINGGI = 1240;
const TEPI = 60;
const MAKS_KOLOM = 4;
const MAKS_BARIS = 5;

const WARNA = {
  violet: "#6a4be0",
  tinta: "#2b2350",
  redup: "#6f6890",
  kertas: "#ffffff",
  lilac: "#ece6fd",
  lilacMuda: "#f6f3ff",
  mint: "#cdf3e5",
  garis: "#d9d0f7",
};

export type Font = { judul: string; isi: string };
export type AnakJadwal = { nama: string; sesiId: string };

type Ctx = CanvasRenderingContext2D;

function potong(c: Ctx, teks: string, lebar: number): string {
  if (c.measureText(teks).width <= lebar) return teks;
  let t = teks;
  while (t.length > 1 && c.measureText(`${t}…`).width > lebar) t = t.slice(0, -1);
  return `${t}…`;
}

function kotak(c: Ctx, x: number, y: number, w: number, h: number, r: number, warna: string) {
  c.fillStyle = warna;
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fill();
}

function potongan<T>(daftar: T[], n: number): T[][] {
  const hasil: T[][] = [];
  for (let i = 0; i < daftar.length; i += n) hasil.push(daftar.slice(i, i + n));
  return hasil.length ? hasil : [[]];
}

function gambarHalaman(
  kanvas: HTMLCanvasElement,
  f: Font,
  judul: string,
  catatan: string,
  pengajar: string[],
  jamBaris: string[],
  sel: (pengajar: string, jam: string) => SlotConfigShape | undefined,
  anakDi: (sesiId: string) => string[],
  halamanKe: string,
) {
  kanvas.width = LEBAR;
  kanvas.height = TINGGI;
  const c = kanvas.getContext("2d");
  if (!c) throw new Error("Browser tidak mendukung pembuatan PDF.");
  c.fillStyle = WARNA.kertas;
  c.fillRect(0, 0, LEBAR, TINGGI);
  c.textBaseline = "top";

  // Kepala
  c.fillStyle = WARNA.violet;
  c.font = `800 46px ${f.judul}`;
  c.fillText("Lensa Baca", TEPI, TEPI - 6);
  c.fillStyle = WARNA.tinta;
  c.font = `700 30px ${f.judul}`;
  c.fillText(judul, TEPI, TEPI + 50);
  c.fillStyle = WARNA.redup;
  c.font = `400 20px ${f.isi}`;
  c.textAlign = "right";
  c.fillText(catatan, LEBAR - TEPI, TEPI + 8);
  c.fillText(halamanKe, LEBAR - TEPI, TEPI + 38);
  c.textAlign = "left";

  const atas = TEPI + 110;
  const bawah = TINGGI - TEPI;
  const lebarJam = 150;
  const tinggiKepala = 56;
  const gap = 10;
  const kolom = Math.max(pengajar.length, 1);
  const lebarSel = (LEBAR - TEPI * 2 - lebarJam - gap * kolom) / kolom;
  const baris = Math.max(jamBaris.length, 1);
  const tinggiSel = (bawah - atas - tinggiKepala - gap * baris) / baris;

  // Kepala kolom: nama pengajar
  pengajar.forEach((p, i) => {
    const x = TEPI + lebarJam + gap + i * (lebarSel + gap);
    kotak(c, x, atas, lebarSel, tinggiKepala, 14, WARNA.violet);
    c.fillStyle = "#ffffff";
    c.font = `700 26px ${f.judul}`;
    c.textAlign = "center";
    c.fillText(potong(c, p, lebarSel - 20), x + lebarSel / 2, atas + 13);
    c.textAlign = "left";
  });

  jamBaris.forEach((jam, r) => {
    const y = atas + tinggiKepala + gap + r * (tinggiSel + gap);
    kotak(c, TEPI, y, lebarJam, tinggiSel, 14, WARNA.lilac);
    c.fillStyle = WARNA.tinta;
    c.font = `700 24px ${f.judul}`;
    c.fillText(jam, TEPI + 14, y + 14);

    pengajar.forEach((p, i) => {
      const x = TEPI + lebarJam + gap + i * (lebarSel + gap);
      const s = sel(p, jam);
      if (!s) {
        kotak(c, x, y, lebarSel, tinggiSel, 14, WARNA.lilacMuda);
        c.fillStyle = WARNA.redup;
        c.font = `400 20px ${f.isi}`;
        c.fillText("–", x + 16, y + 14);
        return;
      }
      const anak = anakDi(s.id);
      kotak(c, x, y, lebarSel, tinggiSel, 14, WARNA.lilacMuda);
      c.strokeStyle = WARNA.garis;
      c.lineWidth = 2;
      c.beginPath();
      c.roundRect(x + 1, y + 1, lebarSel - 2, tinggiSel - 2, 13);
      c.stroke();

      c.fillStyle = WARNA.tinta;
      c.font = `700 22px ${f.judul}`;
      c.fillText(potong(c, s.kelas, lebarSel - 110), x + 14, y + 10);
      c.fillStyle = WARNA.redup;
      c.font = `400 17px ${f.isi}`;
      c.textAlign = "right";
      c.fillText(`${anak.length}/${s.kapasitas} anak`, x + lebarSel - 14, y + 14);
      c.textAlign = "left";
      c.fillText(`${s.mulai}–${s.selesai}${s.usia ? ` · ${s.usia}` : ""}`, x + 14, y + 38);

      // Nama anak: satu atau dua kolom, ukuran huruf menyesuaikan ruang.
      const ruangAtas = y + 66;
      const ruang = y + tinggiSel - 10 - ruangAtas;
      if (anak.length === 0) {
        c.fillStyle = WARNA.redup;
        c.font = `italic 400 17px ${f.isi}`;
        c.fillText("Belum ada anak", x + 14, ruangAtas);
        return;
      }
      const duaKolom = anak.length * 24 > ruang;
      const perKolom = duaKolom ? Math.ceil(anak.length / 2) : anak.length;
      const tinggiBaris = Math.min(26, ruang / perKolom);
      const ukuran = Math.max(12, Math.min(19, tinggiBaris - 5));
      const lebarKol = duaKolom ? (lebarSel - 28) / 2 : lebarSel - 28;
      c.fillStyle = WARNA.tinta;
      c.font = `500 ${ukuran}px ${f.isi}`;
      anak.forEach((nama, k) => {
        const kol = duaKolom && k >= perKolom ? 1 : 0;
        const brs = kol ? k - perKolom : k;
        c.fillText(potong(c, `${k + 1}. ${nama}`, lebarKol - 6), x + 14 + kol * lebarKol, ruangAtas + brs * tinggiBaris);
      });
    });
  });
}

// Membuat PDF jadwal. Pengajar dibagi per 4 kolom dan jam per 5 baris per halaman.
export function buatPdfJadwal(config: JadwalConfig, anak: AnakJadwal[], f: Font, dicetak: Date): Blob {
  const perSesi = new Map<string, string[]>();
  for (const a of [...anak].sort((x, y) => x.nama.localeCompare(y.nama, "id"))) {
    perSesi.set(a.sesiId, [...(perSesi.get(a.sesiId) ?? []), a.nama]);
  }
  const jamUrut = (s: SlotConfigShape) => `${s.mulai}–${s.selesai}`;
  const semuaJam = [...new Set(config.sesi.map(jamUrut))].sort();
  const pengajar = config.pengajar.filter((p) => config.sesi.some((s) => s.pengajar === p));
  const tanggal = new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(dicetak);

  const grupKolom = potongan(pengajar, MAKS_KOLOM);
  const grupBaris = potongan(semuaJam, MAKS_BARIS);
  const total = grupKolom.length * grupBaris.length;
  const halaman: HalamanJpeg[] = [];
  const kanvas = document.createElement("canvas");
  let ke = 0;
  for (const kol of grupKolom) {
    for (const brs of grupBaris) {
      ke += 1;
      gambarHalaman(
        kanvas,
        f,
        "Jadwal Kelas",
        `Dicetak ${tanggal}`,
        kol,
        brs,
        (p, jam) => config.sesi.find((s) => s.pengajar === p && jamUrut(s) === jam),
        (id) => perSesi.get(id) ?? [],
        total > 1 ? `Halaman ${ke} dari ${total}` : "",
      );
      halaman.push({ jpegDataUrl: kanvas.toDataURL("image/jpeg", 0.92), lebarPx: LEBAR, tinggiPx: TINGGI });
    }
  }
  return pdfDariJpeg(halaman, KERTAS.a4Mendatar);
}
