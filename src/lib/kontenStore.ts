import { randomUUID } from "node:crypto";
import { bacaDokumen, sql, ubahDokumen } from "@/lib/db";
import {
  type Berita,
  type BiayaKonten,
  buatRingkasanBerita,
  buatSlugBeritaUnik,
  ekstrakHandleInstagram,
  type Foto,
  type Guru,
  KATEGORI_BERITA,
  type KategoriBerita,
  type Konten,
  kontenBawaan,
  MAKS_BARIS_DAFTAR,
  MAKS_BERITA,
  MAKS_FOTO,
  MAKS_FOTO_BERITA,
  MAKS_GURU,
  MAKS_TESTIMONI,
  type Testimoni,
} from "@/lib/konten";
import type { EkstensiGambar } from "@/lib/uploadGambar";

// Isi website (biaya, fasilitas, bonus, daftar foto) disimpan sebagai dokumen di app_settings,
// dan file foto unggahan di tabel galeri_foto.

const KUNCI = "konten";

export const POLA_NAMA_FOTO = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

function bersihBaris(daftar: unknown): string[] | null {
  if (!Array.isArray(daftar)) return null;
  return daftar
    .map((x) => (typeof x === "string" ? x.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : ""))
    .filter((x) => x.length > 0);
}

function normalisasiGuru(daftar: unknown, dasar: Guru[]): Guru[] {
  if (!Array.isArray(daftar)) return dasar;
  return daftar
    .filter((g): g is Partial<Guru> => Boolean(g && typeof g === "object" && typeof (g as Partial<Guru>).nama === "string"))
    .slice(0, MAKS_GURU)
    .map((g) => ({
      id: typeof g.id === "string" && g.id ? g.id : randomUUID(),
      nama: String(g.nama).trim(),
      peran: typeof g.peran === "string" ? g.peran : "",
      bio: typeof g.bio === "string" ? g.bio : "",
      instagram: typeof g.instagram === "string" ? ekstrakHandleInstagram(g.instagram) : "",
      email: typeof g.email === "string" ? g.email : "",
      fotoSrc: typeof g.fotoSrc === "string" && g.fotoSrc ? g.fotoSrc : null,
    }));
}

function normalisasiTestimoni(daftar: unknown): Testimoni[] {
  if (!Array.isArray(daftar)) return [];
  const hasil: Testimoni[] = [];
  for (const raw of daftar.slice(0, MAKS_TESTIMONI)) {
    if (!raw || typeof raw !== "object") continue;
    const t = raw as Partial<Testimoni>;
    const nama = typeof t.nama === "string" ? t.nama.trim() : "";
    const isi = typeof t.isi === "string" ? t.isi.trim() : "";
    if (!nama || !isi) continue;
    const izin = t.izin === true;
    hasil.push({
      id: typeof t.id === "string" && t.id ? t.id : randomUUID(),
      nama,
      keterangan: typeof t.keterangan === "string" ? t.keterangan : "",
      isi,
      izin,
      terbit: izin && t.terbit === true, // tanpa izin tidak boleh tayang
      tanggal: typeof t.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.tanggal) ? t.tanggal : new Date().toISOString().slice(0, 10),
    });
  }
  return hasil;
}

function normalisasiBerita(daftar: unknown, dasar: Berita[]): Berita[] {
  if (!Array.isArray(daftar)) return dasar;
  const kategoriSet = new Set<string>(KATEGORI_BERITA);
  const hasil: Berita[] = [];
  for (const raw of daftar.slice(0, MAKS_BERITA)) {
    if (!raw || typeof raw !== "object") continue;
    const b = raw as Partial<Berita>;
    const judul = typeof b.judul === "string" ? b.judul.trim() : "";
    const isi = typeof b.isi === "string" ? b.isi.trim() : "";
    if (!judul || !isi) continue;
    const id = typeof b.id === "string" && b.id ? b.id : randomUUID();
    const kategori: KategoriBerita =
      typeof b.kategori === "string" && kategoriSet.has(b.kategori) ? (b.kategori as KategoriBerita) : "Berita";
    const tanggal =
      typeof b.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.tanggal)
        ? b.tanggal
        : new Date().toISOString().slice(0, 10);
    const slug =
      typeof b.slug === "string" && /^[a-z0-9-]+$/.test(b.slug) && !hasil.some((x) => x.slug === b.slug)
        ? b.slug
        : buatSlugBeritaUnik(judul, hasil, id);
    const ringkasan =
      typeof b.ringkasan === "string" && b.ringkasan.trim() ? b.ringkasan.trim() : buatRingkasanBerita(isi);
    const galeriFoto = Array.isArray(b.galeriFoto)
      ? b.galeriFoto.filter((x): x is string => typeof x === "string" && x.length > 0).slice(0, MAKS_FOTO_BERITA)
      : [];
    hasil.push({
      id,
      slug,
      judul,
      kategori,
      ringkasan,
      isi,
      tanggal,
      fotoSrc: typeof b.fotoSrc === "string" && b.fotoSrc ? b.fotoSrc : null,
      galeriFoto,
      terbit: b.terbit !== false,
    });
  }
  return hasil;
}

// Gabungkan dokumen tersimpan dengan nilai bawaan, supaya data yang kurang lengkap tetap aman.
function gabung(j: Partial<Konten> | null): Konten {
  const dasar = kontenBawaan();
  if (!j) return dasar;
  const fasilitas = bersihBaris(j.fasilitas);
  const bonus = bersihBaris(j.bonus);
  return {
    biaya: { ...dasar.biaya, ...(j.biaya ?? {}) },
    fasilitas: fasilitas && fasilitas.length > 0 ? fasilitas : dasar.fasilitas,
    bonus: bonus && bonus.length > 0 ? bonus : dasar.bonus,
    galeri: Array.isArray(j.galeri) ? j.galeri.filter((f) => f && typeof f.src === "string").slice(0, MAKS_FOTO) : dasar.galeri,
    guru: normalisasiGuru(j.guru, dasar.guru),
    berita: normalisasiBerita(j.berita, dasar.berita),
    testimoni: normalisasiTestimoni(j.testimoni),
    diperbarui: typeof j.diperbarui === "string" ? j.diperbarui : dasar.diperbarui,
  };
}

// Baca isi website. Jika database belum siap, pakai nilai bawaan supaya website tetap tampil.
export async function getKontenConfig(): Promise<Konten> {
  try {
    return gabung(await bacaDokumen<Partial<Konten>>(KUNCI));
  } catch (e) {
    console.error("Gagal membaca konten dari database:", e instanceof Error ? e.message : e);
    return kontenBawaan();
  }
}

function ubah(fn: (konten: Konten, tx: Parameters<Parameters<typeof ubahDokumen<Konten>>[2]>[1]) => Konten | Promise<Konten>): Promise<Konten> {
  return ubahDokumen<Konten>(KUNCI, kontenBawaan, async (nilai, tx) => {
    const baru = await fn(gabung(nilai), tx);
    return { ...baru, diperbarui: new Date().toISOString() };
  });
}

export function simpanBiaya(input: { sppRupiah: unknown; pendaftaranRupiah: unknown; sppCatatan: unknown }): Promise<Konten> {
  const sppRupiah = Number(input.sppRupiah);
  const pendaftaranRupiah = Number(input.pendaftaranRupiah);
  const sppCatatan = typeof input.sppCatatan === "string" ? input.sppCatatan.replace(/\s+/g, " ").trim() : "";
  if (!Number.isInteger(sppRupiah) || sppRupiah < 0 || sppRupiah > 10_000_000) {
    return Promise.reject(new Error("SPP harus angka 0 sampai 10.000.000."));
  }
  if (!Number.isInteger(pendaftaranRupiah) || pendaftaranRupiah < 0 || pendaftaranRupiah > 10_000_000) {
    return Promise.reject(new Error("Biaya pendaftaran harus angka 0 sampai 10.000.000."));
  }
  if (sppCatatan.length > 120) return Promise.reject(new Error("Catatan SPP maksimal 120 karakter."));
  const biaya: BiayaKonten = { sppRupiah, pendaftaranRupiah, sppCatatan };
  return ubah((konten) => ({ ...konten, biaya }));
}

export function simpanDaftar(bagian: "fasilitas" | "bonus", baris: unknown): Promise<Konten> {
  const daftar = bersihBaris(baris);
  if (!daftar || daftar.length === 0) return Promise.reject(new Error("Minimal harus ada satu baris."));
  if (daftar.length > MAKS_BARIS_DAFTAR) return Promise.reject(new Error(`Maksimal ${MAKS_BARIS_DAFTAR} baris.`));
  if (daftar.some((b) => b.length < 2 || b.length > 80)) return Promise.reject(new Error("Tiap baris 2 sampai 80 karakter."));
  return ubah((konten) => ({ ...konten, [bagian]: daftar }));
}

function bersihKet(teks: unknown, maks = 60): string {
  return typeof teks === "string" ? teks.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks) : "";
}

const MIME: Record<EkstensiGambar, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

type TxKonten = Parameters<Parameters<typeof ubahDokumen<Konten>>[2]>[1];

async function simpanFileGambar(tx: TxKonten, isi: Buffer, ekstensi: EkstensiGambar): Promise<string> {
  const nama = `${randomUUID()}.${ekstensi}`;
  await tx.unsafe(`insert into galeri_foto (file, tipe, isi) values ($1, $2, $3)`, [nama, MIME[ekstensi], isi]);
  return `/api/galeri/${nama}`;
}

async function hapusFileGambarDb(tx: TxKonten, src: string | null | undefined) {
  if (!src || !src.startsWith("/api/galeri/")) return;
  const nama = src.slice("/api/galeri/".length);
  if (POLA_NAMA_FOTO.test(nama)) await tx.unsafe(`delete from galeri_foto where file = $1`, [nama]);
}

export function tambahFoto(isi: Buffer, ekstensi: EkstensiGambar, keterangan: unknown): Promise<Konten> {
  return ubah(async (konten, tx) => {
    if (konten.galeri.length >= MAKS_FOTO) throw new Error(`Foto sudah ${MAKS_FOTO} (maksimal). Hapus salah satu dulu.`);
    const src = await simpanFileGambar(tx, isi, ekstensi);
    const foto: Foto = { id: randomUUID(), src, keterangan: bersihKet(keterangan) || "Suasana belajar" };
    return { ...konten, galeri: [...konten.galeri, foto] };
  });
}

export function ubahFoto(id: string, patch: { keterangan?: unknown; geser?: unknown }): Promise<Konten> {
  return ubah((konten) => {
    const i = konten.galeri.findIndex((f) => f.id === id);
    if (i === -1) throw new Error("Foto tidak ditemukan.");
    const galeri = [...konten.galeri];
    if (patch.keterangan !== undefined) {
      const ket = bersihKet(patch.keterangan);
      if (ket.length < 2) throw new Error("Keterangan foto 2 sampai 60 karakter.");
      galeri[i] = { ...galeri[i], keterangan: ket };
    }
    if (patch.geser === -1 || patch.geser === 1) {
      const j = i + patch.geser;
      if (j >= 0 && j < galeri.length) [galeri[i], galeri[j]] = [galeri[j], galeri[i]];
    }
    return { ...konten, galeri };
  });
}

export function hapusFoto(id: string): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const foto = konten.galeri.find((f) => f.id === id);
    if (!foto) throw new Error("Foto tidak ditemukan.");
    if (konten.galeri.length <= 1) throw new Error("Minimal harus ada satu foto di galeri.");
    await hapusFileGambarDb(tx, foto.src);
    return { ...konten, galeri: konten.galeri.filter((f) => f.id !== id) };
  });
}

function sisipUrutan<T>(daftar: T[], item: T, urutanMentah?: unknown): T[] {
  const baru = [...daftar];
  const n = Number(urutanMentah);
  if (Number.isInteger(n) && n >= 1) {
    const idx = Math.min(baru.length, n - 1);
    baru.splice(idx, 0, item);
  } else {
    baru.push(item);
  }
  return baru;
}

function bersihInstagram(nilai: unknown): string {
  const raw = typeof nilai === "string" ? nilai.trim() : "";
  if (!raw) return "";
  const handle = ekstrakHandleInstagram(raw);
  if (!/^[A-Za-z0-9._]{1,30}$/.test(handle)) {
    throw new Error("Nama Instagram hanya boleh huruf, angka, titik, atau garis bawah (maks. 30 karakter).");
  }
  return handle;
}

function bersihEmail(nilai: unknown): string {
  const raw = typeof nilai === "string" ? nilai.trim().toLowerCase() : "";
  if (!raw) return "";
  if (raw.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) {
    throw new Error("Format alamat email tidak valid.");
  }
  return raw;
}

export function tambahGuru(input: {
  nama: unknown;
  bio: unknown;
  peran?: unknown;
  instagram?: unknown;
  email?: unknown;
  urutan?: unknown;
  foto?: { isi: Buffer; ekstensi: EkstensiGambar };
}): Promise<Konten> {
  return ubah(async (konten, tx) => {
    if (konten.guru.length >= MAKS_GURU) {
      throw new Error(`Profil guru sudah ${MAKS_GURU} (maksimal). Hapus salah satu dulu.`);
    }
    const nama = bersihKet(input.nama, 60);
    if (nama.length < 2) throw new Error("Nama guru minimal 2 karakter.");
    const peran = bersihKet(input.peran, 60);
    const bio = bersihKet(input.bio, 240);
    const instagram = bersihInstagram(input.instagram);
    const email = bersihEmail(input.email);
    const fotoSrc = input.foto ? await simpanFileGambar(tx, input.foto.isi, input.foto.ekstensi) : null;
    const baru: Guru = { id: randomUUID(), nama, peran, bio, instagram, email, fotoSrc };
    return { ...konten, guru: sisipUrutan(konten.guru, baru, input.urutan) };
  });
}

export function ubahGuru(
  id: string,
  patch: {
    nama?: unknown;
    peran?: unknown;
    bio?: unknown;
    instagram?: unknown;
    email?: unknown;
    urutan?: unknown;
    geser?: unknown;
    hapusFoto?: unknown;
    foto?: { isi: Buffer; ekstensi: EkstensiGambar };
  },
): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const i = konten.guru.findIndex((g) => g.id === id);
    if (i === -1) throw new Error("Profil guru tidak ditemukan.");
    let item = { ...konten.guru[i] };

    if (patch.nama !== undefined) {
      const nama = bersihKet(patch.nama, 60);
      if (nama.length < 2) throw new Error("Nama guru minimal 2 karakter.");
      item = { ...item, nama };
    }
    if (patch.peran !== undefined) {
      item = { ...item, peran: bersihKet(patch.peran, 60) };
    }
    if (patch.bio !== undefined) {
      item = { ...item, bio: bersihKet(patch.bio, 240) };
    }
    if (patch.instagram !== undefined) {
      item = { ...item, instagram: bersihInstagram(patch.instagram) };
    }
    if (patch.email !== undefined) {
      item = { ...item, email: bersihEmail(patch.email) };
    }
    if (patch.foto) {
      const lama = item.fotoSrc;
      const baruSrc = await simpanFileGambar(tx, patch.foto.isi, patch.foto.ekstensi);
      await hapusFileGambarDb(tx, lama);
      item = { ...item, fotoSrc: baruSrc };
    } else if (patch.hapusFoto === true && item.fotoSrc) {
      await hapusFileGambarDb(tx, item.fotoSrc);
      item = { ...item, fotoSrc: null };
    }

    const tanpaItem = konten.guru.filter((_, idx) => idx !== i);
    const urutanAngka = Number(patch.urutan);
    let daftar: Guru[];
    if (Number.isInteger(urutanAngka) && urutanAngka >= 1) {
      daftar = sisipUrutan(tanpaItem, item, urutanAngka);
    } else if (patch.geser === -1 || patch.geser === 1) {
      const targetIdx = Math.max(0, Math.min(tanpaItem.length, i + patch.geser));
      daftar = [...tanpaItem];
      daftar.splice(targetIdx, 0, item);
    } else {
      daftar = [...konten.guru];
      daftar[i] = item;
    }

    return { ...konten, guru: daftar };
  });
}

export function hapusGuru(id: string): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const target = konten.guru.find((g) => g.id === id);
    if (!target) throw new Error("Profil guru tidak ditemukan.");
    await hapusFileGambarDb(tx, target.fotoSrc);
    return { ...konten, guru: konten.guru.filter((g) => g.id !== id) };
  });
}

function bersihParagrafBerita(teks: unknown, maks = 10000): string {
  if (typeof teks !== "string") return "";
  return teks
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .split("\n")
    .map((baris) => baris.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, maks);
}

function bersihKategoriBerita(nilai: unknown): KategoriBerita {
  const s = typeof nilai === "string" ? nilai.trim() : "";
  if ((KATEGORI_BERITA as readonly string[]).includes(s)) return s as KategoriBerita;
  return "Berita";
}

function bersihTanggalBerita(nilai: unknown): string {
  const s = typeof nilai === "string" ? nilai.trim() : "";
  if (!s) return new Date().toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error("Format tanggal harus YYYY-MM-DD.");
  return s;
}

export function tambahBerita(input: {
  judul: unknown;
  kategori?: unknown;
  ringkasan?: unknown;
  isi: unknown;
  tanggal?: unknown;
  terbit?: unknown;
  foto?: { isi: Buffer; ekstensi: EkstensiGambar };
  galeriTambahan?: { isi: Buffer; ekstensi: EkstensiGambar }[];
}): Promise<Konten> {
  return ubah(async (konten, tx) => {
    if (konten.berita.length >= MAKS_BERITA) {
      throw new Error(`Jumlah berita sudah ${MAKS_BERITA} (maksimal). Hapus salah satu dulu.`);
    }
    const judul = bersihKet(input.judul, 140);
    if (judul.length < 3) throw new Error("Judul berita minimal 3 karakter.");
    const isi = bersihParagrafBerita(input.isi, 10000);
    if (isi.length < 10) throw new Error("Isi berita minimal 10 karakter.");

    const kategori = bersihKategoriBerita(input.kategori);
    const tanggal = bersihTanggalBerita(input.tanggal);
    const ringkasanInput = bersihKet(input.ringkasan, 260);
    const ringkasan = ringkasanInput || buatRingkasanBerita(isi);
    const terbit = input.terbit === false || input.terbit === "false" ? false : true;
    const id = randomUUID();
    const slug = buatSlugBeritaUnik(judul, konten.berita);

    const fotoSrc = input.foto ? await simpanFileGambar(tx, input.foto.isi, input.foto.ekstensi) : null;
    const tambahan = (input.galeriTambahan ?? []).slice(0, MAKS_FOTO_BERITA);
    const galeriFoto: string[] = [];
    for (const g of tambahan) {
      galeriFoto.push(await simpanFileGambar(tx, g.isi, g.ekstensi));
    }

    const baru: Berita = {
      id,
      slug,
      judul,
      kategori,
      ringkasan,
      isi,
      tanggal,
      fotoSrc,
      galeriFoto,
      terbit,
    };

    return { ...konten, berita: [baru, ...konten.berita] };
  });
}

export function ubahBerita(
  id: string,
  patch: {
    judul?: unknown;
    kategori?: unknown;
    ringkasan?: unknown;
    isi?: unknown;
    tanggal?: unknown;
    terbit?: unknown;
    hapusFoto?: unknown;
    foto?: { isi: Buffer; ekstensi: EkstensiGambar };
    galeriTambahan?: { isi: Buffer; ekstensi: EkstensiGambar }[];
    hapusGaleriSrcs?: string[];
  },
): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const idx = konten.berita.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error("Berita tidak ditemukan.");
    const item = { ...konten.berita[idx], galeriFoto: [...konten.berita[idx].galeriFoto] };

    if (patch.judul !== undefined) {
      const judul = bersihKet(patch.judul, 140);
      if (judul.length < 3) throw new Error("Judul berita minimal 3 karakter.");
      item.judul = judul;
      item.slug = buatSlugBeritaUnik(judul, konten.berita, item.id);
    }
    if (patch.kategori !== undefined) {
      item.kategori = bersihKategoriBerita(patch.kategori);
    }
    if (patch.tanggal !== undefined) {
      item.tanggal = bersihTanggalBerita(patch.tanggal);
    }
    if (patch.isi !== undefined) {
      const isi = bersihParagrafBerita(patch.isi, 10000);
      if (isi.length < 10) throw new Error("Isi berita minimal 10 karakter.");
      item.isi = isi;
    }
    if (patch.ringkasan !== undefined) {
      const ringkasan = bersihKet(patch.ringkasan, 260);
      item.ringkasan = ringkasan || buatRingkasanBerita(item.isi);
    }
    if (patch.terbit !== undefined) {
      item.terbit = patch.terbit === true || patch.terbit === "true";
    }

    if (patch.foto) {
      const lama = item.fotoSrc;
      const baruSrc = await simpanFileGambar(tx, patch.foto.isi, patch.foto.ekstensi);
      await hapusFileGambarDb(tx, lama);
      item.fotoSrc = baruSrc;
    } else if (patch.hapusFoto === true && item.fotoSrc) {
      await hapusFileGambarDb(tx, item.fotoSrc);
      item.fotoSrc = null;
    }

    if (Array.isArray(patch.hapusGaleriSrcs) && patch.hapusGaleriSrcs.length > 0) {
      const hapusSet = new Set(patch.hapusGaleriSrcs);
      for (const s of item.galeriFoto) {
        if (hapusSet.has(s)) await hapusFileGambarDb(tx, s);
      }
      item.galeriFoto = item.galeriFoto.filter((s) => !hapusSet.has(s));
    }

    if (Array.isArray(patch.galeriTambahan) && patch.galeriTambahan.length > 0) {
      const sisa = Math.max(0, MAKS_FOTO_BERITA - item.galeriFoto.length);
      for (const g of patch.galeriTambahan.slice(0, sisa)) {
        item.galeriFoto.push(await simpanFileGambar(tx, g.isi, g.ekstensi));
      }
    }

    const daftar = [...konten.berita];
    daftar[idx] = item;
    return { ...konten, berita: daftar };
  });
}

export function hapusBerita(id: string): Promise<Konten> {
  return ubah(async (konten, tx) => {
    const target = konten.berita.find((b) => b.id === id);
    if (!target) throw new Error("Berita tidak ditemukan.");
    await hapusFileGambarDb(tx, target.fotoSrc);
    for (const src of target.galeriFoto) {
      await hapusFileGambarDb(tx, src);
    }
    return { ...konten, berita: konten.berita.filter((b) => b.id !== id) };
  });
}

export async function bacaFileFoto(nama: string): Promise<{ isi: Buffer; tipe: string } | null> {
  if (!POLA_NAMA_FOTO.test(nama)) return null;
  const rows = await sql().unsafe<{ isi: Buffer; tipe: string }[]>(`select isi, tipe from galeri_foto where file = $1`, [nama]);
  return rows[0] ? { isi: Buffer.from(rows[0].isi), tipe: rows[0].tipe } : null;
}

// --- Testimoni orang tua ---

function periksaTestimoni(input: Record<string, unknown>): Omit<Testimoni, "id" | "tanggal"> {
  const nama = bersihKet(input.nama, 60);
  const keterangan = bersihKet(input.keterangan, 60);
  const isi = typeof input.isi === "string" ? input.isi.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").trim() : "";
  const izin = input.izin === true;
  const terbit = input.terbit === true;
  if (nama.length < 2) throw new Error("Nama pengirim 2 sampai 60 karakter, mis. Bunda Maysille.");
  if (isi.length < 10 || isi.length > 400) throw new Error("Isi testimoni 10 sampai 400 karakter.");
  if (terbit && !izin) throw new Error("Testimoni hanya boleh tayang jika orang tua sudah memberi izin. Centang kotak izinnya dulu.");
  return { nama, keterangan, isi, izin, terbit };
}

export function tambahTestimoni(input: Record<string, unknown>): Promise<Konten> {
  const data = periksaTestimoni(input);
  return ubah((konten) => {
    if (konten.testimoni.length >= MAKS_TESTIMONI) throw new Error(`Testimoni sudah ${MAKS_TESTIMONI} (maksimal). Hapus salah satu dulu.`);
    const baru: Testimoni = { ...data, id: randomUUID(), tanggal: new Date().toISOString().slice(0, 10) };
    return { ...konten, testimoni: [baru, ...konten.testimoni] };
  });
}

export function ubahTestimoni(id: string, input: Record<string, unknown>): Promise<Konten> {
  const data = periksaTestimoni(input);
  return ubah((konten) => {
    const i = konten.testimoni.findIndex((t) => t.id === id);
    if (i === -1) throw new Error("Testimoni tidak ditemukan.");
    const testimoni = [...konten.testimoni];
    testimoni[i] = { ...testimoni[i], ...data };
    return { ...konten, testimoni };
  });
}

export function hapusTestimoni(id: string): Promise<Konten> {
  return ubah((konten) => {
    if (!konten.testimoni.some((t) => t.id === id)) throw new Error("Testimoni tidak ditemukan.");
    return { ...konten, testimoni: konten.testimoni.filter((t) => t.id !== id) };
  });
}
