import { bacaCsv } from "@/lib/csv";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";
import { type InputSiswa, normalisasiHp, periksaInput, SiswaError } from "@/lib/siswaStore";

// Membaca CSV daftar anak per kelas, mencocokkan pengajar dan sesi dengan jadwal, dan mengumpulkan semua kesalahan
// supaya admin bisa memperbaiki file sekaligus. Tidak menyentuh database.

export const MAKS_BARIS_IMPOR = 500;

const bersih = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "");

const ALIAS: Record<string, string[]> = {
  pengajar: ["pengajar", "guru", "namapengajar"],
  sesi: ["sesi", "kelas", "namasesi"],
  jam: ["jam", "waktu", "jamsesi"],
  namaAnak: ["namaanak", "anak", "nama", "namasiswa", "siswa", "namamurid", "murid"],
  namaOrtu: ["namaorangtuawali", "namaorangtua", "orangtua", "orangtuawali", "wali", "ortu", "namaortu", "namawali"],
  noHp: ["nohp", "nohpwhatsapp", "hp", "whatsapp", "wa", "telepon", "notelepon", "nomorhp", "nohpwa"],
  catatan: ["catatan", "keterangan"],
};

export const KOLOM_TEMPLAT = ["Pengajar", "Sesi", "Nama anak", "Nama orang tua/wali", "No HP", "Catatan"];

export type GalatBaris = { baris: number; pesan: string };

export type HasilPeriksa = {
  daftar: InputSiswa[];
  galat: GalatBaris[];
  perSesi: { sesiId: string; label: string; jumlah: number; kapasitas: number }[];
};

function cariSesi(config: JadwalConfig, pengajarTeks: string, sesiTeks: string, jamTeks: string): SlotConfigShape | string {
  const pengajar = config.pengajar.find((p) => bersih(p) === bersih(pengajarTeks));
  if (!pengajar) return `Pengajar "${pengajarTeks}" tidak ada di jadwal (${config.pengajar.join(", ")}).`;
  const milik = config.sesi.filter((s) => s.pengajar === pengajar);

  const kunci = `${sesiTeks} ${jamTeks}`.trim();
  const jam = kunci.match(/(\d{1,2})[.:](\d{2})/);
  if (jam) {
    const mulai = `${jam[1].padStart(2, "0")}.${jam[2]}`;
    const cocok = milik.find((s) => s.mulai === mulai);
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

export function periksaCsv(teks: string, config: JadwalConfig): HasilPeriksa {
  const tabel = bacaCsv(teks);
  if (tabel.length === 0) throw new SiswaError("File kosong.");
  const kepala = tabel[0].map(bersih);
  const kolom: Record<string, number> = {};
  for (const [nama, alias] of Object.entries(ALIAS)) {
    const i = kepala.findIndex((k) => alias.includes(k));
    if (i >= 0) kolom[nama] = i;
  }
  const wajib: [string, string][] = [
    ["pengajar", "Pengajar"],
    ["namaAnak", "Nama anak"],
  ];
  const hilang = wajib.filter(([k]) => kolom[k] === undefined).map(([, n]) => n);
  if (kolom.sesi === undefined && kolom.jam === undefined) hilang.push("Sesi");
  if (hilang.length > 0) {
    throw new SiswaError(`Kolom wajib tidak ditemukan: ${hilang.join(", ")}. Gunakan templat dari tombol "Unduh templat".`);
  }
  const isi = tabel.slice(1);
  if (isi.length === 0) throw new SiswaError("File hanya berisi judul kolom, belum ada data anak.");
  if (isi.length > MAKS_BARIS_IMPOR) throw new SiswaError(`Maksimal ${MAKS_BARIS_IMPOR} baris sekali impor.`);

  const ambil = (b: string[], k: string) => (kolom[k] === undefined ? "" : (b[kolom[k]] ?? "").trim());
  const galat: GalatBaris[] = [];
  const daftar: InputSiswa[] = [];
  const dilihat = new Map<string, number>();

  isi.forEach((b, idx) => {
    const nomorBaris = idx + 2;
    const sesi = cariSesi(config, ambil(b, "pengajar"), ambil(b, "sesi"), ambil(b, "jam"));
    if (typeof sesi === "string") {
      galat.push({ baris: nomorBaris, pesan: sesi });
      return;
    }
    try {
      const item = periksaInput({
        namaAnak: ambil(b, "namaAnak"),
        namaOrtu: ambil(b, "namaOrtu"),
        noHp: ambil(b, "noHp"),
        catatan: ambil(b, "catatan"),
        sesiId: sesi.id,
      });
      const kunci = `${item.namaAnak.toLowerCase()}|${normalisasiHp(item.noHp)}`;
      const sebelumnya = dilihat.get(kunci);
      if (sebelumnya !== undefined) {
        galat.push({ baris: nomorBaris, pesan: `${item.namaAnak} dengan nomor HP yang sama sudah ada di baris ${sebelumnya}.` });
        return;
      }
      dilihat.set(kunci, nomorBaris);
      daftar.push(item);
    } catch (e) {
      galat.push({ baris: nomorBaris, pesan: e instanceof Error ? e.message : "Baris tidak valid." });
    }
  });

  const hitung = new Map<string, number>();
  for (const d of daftar) hitung.set(d.sesiId, (hitung.get(d.sesiId) ?? 0) + 1);
  const perSesi = config.sesi
    .filter((s) => hitung.has(s.id))
    .map((s) => ({ sesiId: s.id, label: `${s.pengajar} · ${s.kelas}`, jumlah: hitung.get(s.id) ?? 0, kapasitas: s.kapasitas }));

  return { daftar, galat, perSesi };
}
