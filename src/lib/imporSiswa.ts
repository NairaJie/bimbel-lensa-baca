import { bacaCsv } from "@/lib/csv";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";
import { type InputSiswa, normalisasiHp, periksaInput, SiswaError } from "@/lib/siswaStore";

// Impor data siswa dari CSV (menu Data Siswa, Master). Membaca file, mencocokkan pengajar dan sesi dengan jadwal, dan
// mengumpulkan semua kesalahan supaya file bisa diperbaiki sekaligus. Tidak menyentuh database.

export const MAKS_BARIS_IMPOR = 500;

const bersih = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

const ALIAS: Record<string, string[]> = {
  namaAnak: ["namaanak", "anak", "nama", "namasiswa", "siswa", "namamurid", "murid"],
  tanggalLahir: ["tanggallahir", "tgllahir", "lahir"],
  namaOrtu: ["namaorangtuawali", "namaorangtua", "orangtua", "orangtuawali", "wali", "ortu", "namaortu", "namawali"],
  noHp: ["nohp", "nohpwhatsapp", "hp", "whatsapp", "wa", "telepon", "notelepon", "nomorhp", "nohpwa", "nomorwa"],
  pengajar: ["pengajar", "guru", "namapengajar"],
  sesi: ["sesi", "kelas", "namasesi"],
  jam: ["jam", "waktu", "jamsesi"],
  tanggalMasuk: ["tanggalmasuk", "tglmasuk", "masuk", "mulaibelajar"],
  catatan: ["catatan", "keterangan"],
};

// Urutan kolom templat; file ekspor memakai urutan yang sama ditambah kolom info (diabaikan saat impor).
export const KOLOM_TEMPLAT = ["Nama anak", "Tanggal lahir", "Nama orang tua/wali", "No HP", "Pengajar", "Sesi", "Tanggal masuk", "Catatan"];

export type BarisImpor = InputSiswa & { tanggalLahir: string | null; tanggalMasuk: string | null };
export type GalatBaris = { baris: number; pesan: string };

export type HasilPeriksa = {
  daftar: (BarisImpor & { baris: number })[];
  galat: GalatBaris[];
};

// Terima 21/08/2019, 21-8-2019, 2019-08-21. Kembalikan YYYY-MM-DD atau string galat.
export function bacaTanggal(t: string): string | null | Error {
  if (!t) return null;
  let y: number, m: number, d: number;
  const iso = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  const indo = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (iso) [y, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else if (indo) [d, m, y] = [Number(indo[1]), Number(indo[2]), Number(indo[3])];
  else return new Error(`Tanggal "${t}" tidak dikenali. Pakai format 21/08/2019.`);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d || y < 1990 || y > 2100) {
    return new Error(`Tanggal "${t}" tidak valid.`);
  }
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function cariSesi(config: JadwalConfig, pengajarTeks: string, sesiTeks: string, jamTeks: string): SlotConfigShape | string {
  const pengajar = config.pengajar.find((p) => bersih(p) === bersih(pengajarTeks));
  if (!pengajar) return `Pengajar "${pengajarTeks}" tidak ada di jadwal (${config.pengajar.join(", ")}).`;
  const milik = config.sesi.filter((s) => s.pengajar === pengajar);
  const jam = `${sesiTeks} ${jamTeks}`.match(/(\d{1,2})[.:](\d{2})/);
  if (jam) {
    const cocok = milik.find((s) => s.mulai === `${jam[1].padStart(2, "0")}.${jam[2]}`);
    if (cocok) return cocok;
  }
  const nama = milik.find((s) => bersih(s.kelas) === bersih(sesiTeks));
  if (nama) return nama;
  const nomor = sesiTeks.match(/(\d+)/);
  if (nomor) {
    const cocok = milik.find((s) => bersih(s.kelas) === `sesi${nomor[1]}`);
    if (cocok) return cocok;
  }
  return `Sesi "${sesiTeks || jamTeks}" tidak ada pada ${pengajar} (${milik.map((s) => s.kelas).join(", ")}).`;
}

export const kunciAnak = (nama: string, hp: string) => `${nama.toLowerCase()}|${normalisasiHp(hp)}`;

export function periksaCsv(teks: string, config: JadwalConfig): HasilPeriksa {
  const tabel = bacaCsv(teks);
  if (tabel.length === 0) throw new SiswaError("File kosong.");
  const kepala = tabel[0].map(bersih);
  const kolom: Record<string, number> = {};
  for (const [nama, alias] of Object.entries(ALIAS)) {
    const i = kepala.findIndex((k) => alias.includes(k));
    if (i >= 0) kolom[nama] = i;
  }
  const hilang: string[] = [];
  if (kolom.namaAnak === undefined) hilang.push("Nama anak");
  if (kolom.pengajar === undefined) hilang.push("Pengajar");
  if (kolom.sesi === undefined && kolom.jam === undefined) hilang.push("Sesi");
  if (hilang.length > 0) throw new SiswaError(`Kolom wajib tidak ditemukan: ${hilang.join(", ")}. Pakai templat dari tombol "Unduh templat".`);
  const isi = tabel.slice(1);
  if (isi.length === 0) throw new SiswaError("File hanya berisi judul kolom, belum ada data anak.");
  if (isi.length > MAKS_BARIS_IMPOR) throw new SiswaError(`Maksimal ${MAKS_BARIS_IMPOR} baris sekali impor.`);

  const ambil = (b: string[], k: string) => (kolom[k] === undefined ? "" : (b[kolom[k]] ?? "").trim());
  const galat: GalatBaris[] = [];
  const daftar: HasilPeriksa["daftar"] = [];
  const dilihat = new Map<string, number>();

  isi.forEach((b, idx) => {
    const baris = idx + 2;
    const sesi = cariSesi(config, ambil(b, "pengajar"), ambil(b, "sesi"), ambil(b, "jam"));
    if (typeof sesi === "string") return galat.push({ baris, pesan: sesi });
    const lahir = bacaTanggal(ambil(b, "tanggalLahir"));
    if (lahir instanceof Error) return galat.push({ baris, pesan: `Tanggal lahir: ${lahir.message}` });
    const masuk = bacaTanggal(ambil(b, "tanggalMasuk"));
    if (masuk instanceof Error) return galat.push({ baris, pesan: `Tanggal masuk: ${masuk.message}` });
    try {
      const item = periksaInput({
        namaAnak: ambil(b, "namaAnak"),
        namaOrtu: ambil(b, "namaOrtu"),
        noHp: ambil(b, "noHp"),
        catatan: ambil(b, "catatan"),
        sesiId: sesi.id,
      });
      const kunci = kunciAnak(item.namaAnak, item.noHp);
      const sebelumnya = dilihat.get(kunci);
      if (sebelumnya !== undefined) {
        return galat.push({ baris, pesan: `${item.namaAnak} dengan nomor HP yang sama sudah ada di baris ${sebelumnya}.` });
      }
      dilihat.set(kunci, baris);
      daftar.push({ ...item, tanggalLahir: lahir, tanggalMasuk: masuk, baris });
    } catch (e) {
      galat.push({ baris, pesan: e instanceof Error ? e.message : "Baris tidak valid." });
    }
  });
  return { daftar, galat };
}
