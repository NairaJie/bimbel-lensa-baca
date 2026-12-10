import { sql } from "@/lib/db";

// Indikator rapot (UC-I01). Dikelola Master. Rapot terbit menyimpan salinan (snapshot), jadi perubahan di sini
// hanya memengaruhi draf. Indikator yang sudah pernah dinilai tidak bisa dihapus, hanya dinonaktifkan.

export class IndikatorError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

export const KELOMPOK_SARAN = ["Membaca", "Menulis", "Berhitung", "Persiapan SD"] as const;

export type Indikator = {
  id: string;
  urutan: number;
  judul: string;
  rincian: string | null;
  kelompok: string | null;
  aktif: boolean;
  dipakai: number; // jumlah rapot yang punya nilai untuk indikator ini
};

type Baris = {
  id: string;
  urutan: number;
  judul: string;
  rincian: string | null;
  kelompok: string | null;
  aktif: boolean;
  dipakai: number;
};

const ke = (r: Baris): Indikator => ({ ...r, dipakai: Number(r.dipakai) });

export async function listIndikator(hanyaAktif = false): Promise<Indikator[]> {
  const rows = await sql()<Baris[]>`
    select i.id, i.urutan, i.judul, i.rincian, i.kelompok, i.aktif,
      (select count(*)::int from nilai n where n.indikator_id = i.id) as dipakai
    from indikator i
    where (${!hanyaAktif} or i.aktif)
    order by i.urutan, i.dibuat_pada`;
  return rows.map(ke);
}

function teks(mentah: unknown, nama: string, min: number, maks: number, wajib: boolean): string | null {
  const t = typeof mentah === "string" ? mentah.replace(/\s+/g, " ").trim() : "";
  if (!t) {
    if (wajib) throw new IndikatorError(`${nama} wajib diisi.`);
    return null;
  }
  if (t.length < min || t.length > maks) throw new IndikatorError(`${nama} ${min}–${maks} karakter.`);
  return t;
}

export async function buatIndikator(input: { judul?: unknown; rincian?: unknown; kelompok?: unknown }): Promise<Indikator> {
  const judul = teks(input.judul, "Judul indikator", 3, 200, true)!;
  const rincian = teks(input.rincian, "Rincian", 1, 500, false);
  const kelompok = teks(input.kelompok, "Kelompok", 1, 40, false);
  const [r] = await sql()<{ id: string }[]>`
    insert into indikator (urutan, judul, rincian, kelompok)
    values ((select coalesce(max(urutan), 0) + 1 from indikator), ${judul}, ${rincian}, ${kelompok})
    returning id`;
  return (await listIndikator()).find((i) => i.id === r.id)!;
}

export async function ubahIndikator(
  id: string,
  input: { judul?: unknown; rincian?: unknown; kelompok?: unknown; aktif?: unknown },
): Promise<{ lama: Indikator; baru: Indikator }> {
  const lama = (await listIndikator()).find((i) => i.id === id);
  if (!lama) throw new IndikatorError("Indikator tidak ditemukan.", 404);
  const judul = input.judul !== undefined ? teks(input.judul, "Judul indikator", 3, 200, true)! : lama.judul;
  const rincian = input.rincian !== undefined ? teks(input.rincian, "Rincian", 1, 500, false) : lama.rincian;
  const kelompok = input.kelompok !== undefined ? teks(input.kelompok, "Kelompok", 1, 40, false) : lama.kelompok;
  const aktif = typeof input.aktif === "boolean" ? input.aktif : lama.aktif;
  await sql()`
    update indikator set judul = ${judul}, rincian = ${rincian}, kelompok = ${kelompok}, aktif = ${aktif}, diubah_pada = now()
    where id = ${id}`;
  return { lama, baru: { ...lama, judul, rincian, kelompok, aktif } };
}

// Tukar urutan dengan tetangga (arah -1 naik, +1 turun).
export async function geserIndikator(id: string, arah: -1 | 1): Promise<void> {
  await sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('indikator:urutan'))`;
    const semua = await tx<{ id: string }[]>`select id from indikator order by urutan, dibuat_pada`;
    const i = semua.findIndex((x) => x.id === id);
    if (i < 0) throw new IndikatorError("Indikator tidak ditemukan.", 404);
    const j = i + arah;
    if (j < 0 || j >= semua.length) return;
    [semua[i], semua[j]] = [semua[j], semua[i]];
    for (const [n, x] of semua.entries()) await tx`update indikator set urutan = ${n + 1} where id = ${x.id}`;
  });
}

export async function hapusIndikator(id: string): Promise<Indikator> {
  const ada = (await listIndikator()).find((i) => i.id === id);
  if (!ada) throw new IndikatorError("Indikator tidak ditemukan.", 404);
  if (ada.dipakai > 0) throw new IndikatorError("Indikator ini sudah pernah dinilai, jadi tidak bisa dihapus. Nonaktifkan saja.", 409);
  await sql()`delete from indikator where id = ${id}`;
  return ada;
}
