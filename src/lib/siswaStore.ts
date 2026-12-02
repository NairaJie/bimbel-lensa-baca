import { kodeGalatUnik, sql } from "@/lib/db";

// Daftar anak per kelas (pengajar + sesi). Hanya data minimal, bukan data pendaftaran. Hanya diakses admin.

export class SiswaError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.name = "SiswaError";
    this.status = status;
  }
}

export type Siswa = {
  id: string;
  namaAnak: string;
  namaOrtu: string;
  noHp: string;
  sesiId: string;
  catatan: string;
  pendaftarId: string | null; // terisi bila masuk otomatis dari pendaftaran
  dibuatPada: string;
};

export type InputSiswa = {
  namaAnak: string;
  namaOrtu: string;
  noHp: string;
  sesiId: string;
  catatan: string;
};

// Kapasitas tiap sesi (id sesi -> jumlah maksimal anak), diambil dari jadwal oleh pemanggil.
export type KapasitasSesi = Map<string, number>;

type Baris = {
  id: string;
  nama_anak: string;
  nama_ortu: string | null;
  no_hp: string | null;
  sesi_id: string;
  catatan: string | null;
  pendaftar_id: string | null;
  dibuat_pada: Date | string;
};

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function dariBaris(r: Baris): Siswa {
  return {
    id: r.id,
    namaAnak: r.nama_anak,
    namaOrtu: r.nama_ortu ?? "",
    noHp: r.no_hp ?? "",
    sesiId: r.sesi_id,
    catatan: r.catatan ?? "",
    pendaftarId: r.pendaftar_id,
    dibuatPada: r.dibuat_pada instanceof Date ? r.dibuat_pada.toISOString() : new Date(r.dibuat_pada).toISOString(),
  };
}

export function normalisasiHp(nilai: string): string {
  const digit = nilai.replace(/\D/g, "");
  if (digit.startsWith("62")) return `0${digit.slice(2)}`;
  return digit;
}

const rapat = (t: unknown, maks: number) => (typeof t === "string" ? t.replace(/\s+/g, " ").trim().slice(0, maks + 1) : "");

// Membersihkan dan memeriksa satu isian. Melempar SiswaError dengan pesan yang bisa dibaca admin.
export function periksaInput(mentah: Record<string, unknown>): InputSiswa {
  const namaAnak = rapat(mentah.namaAnak, 100);
  const namaOrtu = rapat(mentah.namaOrtu, 100);
  const noHp = rapat(mentah.noHp, 30);
  const catatan = rapat(mentah.catatan, 200);
  const sesiId = typeof mentah.sesiId === "string" ? mentah.sesiId.trim() : "";
  if (namaAnak.length < 2 || namaAnak.length > 100) throw new SiswaError("Nama anak 2–100 karakter.");
  if (namaOrtu.length > 100) throw new SiswaError("Nama orang tua/wali maksimal 100 karakter.");
  if (noHp && (noHp.length > 30 || !/^[0-9+\-()\s]+$/.test(noHp))) {
    throw new SiswaError("Nomor HP hanya boleh berisi angka, spasi, +, - dan tanda kurung.");
  }
  if (catatan.length > 200) throw new SiswaError("Catatan maksimal 200 karakter.");
  if (!sesiId) throw new SiswaError("Sesi wajib dipilih.");
  return { namaAnak, namaOrtu, noHp, sesiId, catatan };
}

export async function listSiswa(): Promise<Siswa[]> {
  const rows = await sql()<Baris[]>`
    select id, nama_anak, nama_ortu, no_hp, sesi_id, catatan, pendaftar_id, dibuat_pada from siswa order by lower(nama_anak)`;
  return rows.map(dariBaris);
}

// Jumlah anak per sesi. Mengembalikan objek kosong bila tabel belum dibuat atau belum ada isinya.
export async function hitungSiswaPerSesi(): Promise<Record<string, number>> {
  const rows = await sql()<{ sesi_id: string; n: number }[]>`select sesi_id, count(*)::int as n from siswa group by sesi_id`;
  return Object.fromEntries(rows.map((r) => [r.sesi_id, r.n]));
}

// Kunci per sesi supaya dua permintaan bersamaan tidak sama-sama lolos batas kapasitas.
async function kunciSesi(tx: Tx, sesiIds: string[]) {
  for (const id of [...new Set(sesiIds)].sort()) {
    await tx`select pg_advisory_xact_lock(hashtext(${`siswa:${id}`}))`;
  }
}

async function jumlahDiSesi(tx: Tx, sesiId: string, kecualiId?: string): Promise<number> {
  const [r] = kecualiId
    ? await tx<{ n: number }[]>`select count(*)::int as n from siswa where sesi_id = ${sesiId} and id <> ${kecualiId}`
    : await tx<{ n: number }[]>`select count(*)::int as n from siswa where sesi_id = ${sesiId}`;
  return r.n;
}

function pastikanSesi(kapasitas: KapasitasSesi, sesiId: string): number {
  const k = kapasitas.get(sesiId);
  if (k === undefined) throw new SiswaError("Sesi tidak ditemukan di jadwal.");
  return k;
}

function galatDuplikat(e: unknown): never {
  if ((e as { code?: string }).code === kodeGalatUnik) {
    throw new SiswaError("Sudah ada anak dengan nama dan nomor HP yang sama.", 409);
  }
  throw e;
}

export async function tambahSiswa(input: InputSiswa, kapasitas: KapasitasSesi): Promise<Siswa> {
  const maks = pastikanSesi(kapasitas, input.sesiId);
  try {
    return await sql().begin(async (tx) => {
      await kunciSesi(tx, [input.sesiId]);
      if ((await jumlahDiSesi(tx, input.sesiId)) >= maks) throw new SiswaError(`Sesi ini sudah penuh (${maks} anak).`, 409);
      const [r] = await tx<Baris[]>`
        insert into siswa (nama_anak, nama_ortu, no_hp, no_hp_norm, sesi_id, catatan)
        values (${input.namaAnak}, ${input.namaOrtu || null}, ${input.noHp || null}, ${normalisasiHp(input.noHp)}, ${input.sesiId}, ${input.catatan || null})
        returning id, nama_anak, nama_ortu, no_hp, sesi_id, catatan, pendaftar_id, dibuat_pada`;
      return dariBaris(r);
    });
  } catch (e) {
    return galatDuplikat(e);
  }
}

export async function ubahSiswa(id: string, input: InputSiswa, kapasitas: KapasitasSesi): Promise<Siswa> {
  if (!POLA_UUID.test(id)) throw new SiswaError("Data anak tidak ditemukan.", 404);
  const maks = pastikanSesi(kapasitas, input.sesiId);
  try {
    return await sql().begin(async (tx) => {
      await kunciSesi(tx, [input.sesiId]);
      if ((await jumlahDiSesi(tx, input.sesiId, id)) >= maks) throw new SiswaError(`Sesi tujuan sudah penuh (${maks} anak).`, 409);
      const [r] = await tx<Baris[]>`
        update siswa set nama_anak = ${input.namaAnak}, nama_ortu = ${input.namaOrtu || null}, no_hp = ${input.noHp || null},
          no_hp_norm = ${normalisasiHp(input.noHp)}, sesi_id = ${input.sesiId}, catatan = ${input.catatan || null}, diubah_pada = now()
        where id = ${id}
        returning id, nama_anak, nama_ortu, no_hp, sesi_id, catatan, pendaftar_id, dibuat_pada`;
      if (!r) throw new SiswaError("Data anak tidak ditemukan.", 404);
      return dariBaris(r);
    });
  } catch (e) {
    return galatDuplikat(e);
  }
}

export async function hapusSiswa(id: string): Promise<void> {
  if (!POLA_UUID.test(id)) throw new SiswaError("Data anak tidak ditemukan.", 404);
  const rows = await sql()`delete from siswa where id = ${id} returning id`;
  if (rows.length === 0) throw new SiswaError("Data anak tidak ditemukan.", 404);
}

// Impor banyak anak sekaligus, semuanya atau tidak sama sekali. mode "ganti" menghapus semua daftar lama lebih dulu.
export async function imporSiswa(
  daftar: InputSiswa[],
  mode: "tambah" | "ganti",
  kapasitas: KapasitasSesi,
): Promise<{ jumlah: number }> {
  for (const d of daftar) pastikanSesi(kapasitas, d.sesiId);
  try {
    return await sql().begin(async (tx) => {
      await kunciSesi(tx, [...kapasitas.keys()]);
      // Anak yang masuk otomatis dari pendaftaran tetap dipertahankan; hanya daftar hasil impor/ketikan yang diganti.
      if (mode === "ganti") await tx`delete from siswa where pendaftar_id is null`;
      const perSesi = new Map<string, number>();
      for (const d of daftar) perSesi.set(d.sesiId, (perSesi.get(d.sesiId) ?? 0) + 1);
      for (const [sesiId, tambahan] of perSesi) {
        const maks = pastikanSesi(kapasitas, sesiId);
        const ada = await jumlahDiSesi(tx, sesiId);
        if (ada + tambahan > maks) throw new SiswaError(`Sesi melebihi kapasitas (${ada + tambahan} dari ${maks} anak).`, 409);
      }
      for (const d of daftar) {
        await tx`
          insert into siswa (nama_anak, nama_ortu, no_hp, no_hp_norm, sesi_id, catatan)
          values (${d.namaAnak}, ${d.namaOrtu || null}, ${d.noHp || null}, ${normalisasiHp(d.noHp)}, ${d.sesiId}, ${d.catatan || null})`;
      }
      return { jumlah: daftar.length };
    });
  } catch (e) {
    return galatDuplikat(e);
  }
}

// --- Sambungan dengan pendaftaran: status "Mulai belajar" memasukkan anak ke kelas, status lain mengeluarkannya. ---

export type DataPendaftar = { id: string; kode: string; namaAnak: string; namaOrtu: string; noHp: string; sesiId: string };

// Memasukkan anak dari pendaftaran ke sesinya. Aman dipanggil berulang: bila sudah ada, hanya sesinya yang disesuaikan.
// Melempar SiswaError bila sesi tidak ada atau sudah penuh, sehingga pemanggil bisa membatalkan perubahan statusnya.
export async function masukkanDariPendaftar(p: DataPendaftar, kapasitas: KapasitasSesi): Promise<Siswa> {
  const maks = kapasitas.get(p.sesiId);
  if (maks === undefined) {
    throw new SiswaError("Sesi pendaftar ini tidak ada lagi di jadwal. Pilih sesi yang valid dulu sebelum mengubah status.", 409);
  }
  const catatan = `Dari pendaftaran ${p.kode}`;
  return sql().begin(async (tx) => {
    await kunciSesi(tx, [p.sesiId]);
    const [ada] = await tx<Baris[]>`select id, sesi_id from siswa where pendaftar_id = ${p.id}`;
    if ((await jumlahDiSesi(tx, p.sesiId, ada?.id)) >= maks) {
      throw new SiswaError(`Sesi ini sudah penuh (${maks} anak). Pindahkan pendaftar ke sesi lain yang masih kosong.`, 409);
    }
    if (ada) {
      const [r] = await tx<Baris[]>`
        update siswa set sesi_id = ${p.sesiId}, diubah_pada = now() where id = ${ada.id}
        returning id, nama_anak, nama_ortu, no_hp, sesi_id, catatan, pendaftar_id, dibuat_pada`;
      return dariBaris(r);
    }
    try {
      const [r] = await tx<Baris[]>`
        insert into siswa (nama_anak, nama_ortu, no_hp, no_hp_norm, sesi_id, catatan, pendaftar_id)
        values (${p.namaAnak}, ${p.namaOrtu || null}, ${p.noHp || null}, ${normalisasiHp(p.noHp)}, ${p.sesiId}, ${catatan}, ${p.id})
        returning id, nama_anak, nama_ortu, no_hp, sesi_id, catatan, pendaftar_id, dibuat_pada`;
      return dariBaris(r);
    } catch (e) {
      if ((e as { code?: string }).code === kodeGalatUnik) {
        throw new SiswaError("Anak dengan nama dan nomor HP ini sudah tercatat di Isi Kelas (mungkin dari impor). Hapus yang lama dulu.", 409);
      }
      throw e;
    }
  });
}

// Mengeluarkan anak dari kelas saat pendaftarannya tidak lagi berstatus Mulai belajar (atau pendaftarnya dihapus).
export async function keluarkanDariPendaftar(pendaftarId: string): Promise<void> {
  if (!POLA_UUID.test(pendaftarId)) return;
  await sql()`delete from siswa where pendaftar_id = ${pendaftarId}`;
}

// Menyalin perubahan sesi dari menu Isi Kelas ke pendaftarnya agar keduanya tetap sama. Mengembalikan id pendaftar bila ada.
export async function pendaftarDariSiswa(id: string): Promise<string | null> {
  if (!POLA_UUID.test(id)) return null;
  const [r] = await sql()<{ pendaftar_id: string | null }[]>`select pendaftar_id from siswa where id = ${id}`;
  return r?.pendaftar_id ?? null;
}
