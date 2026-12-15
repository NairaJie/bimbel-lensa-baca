import { sql } from "@/lib/db";
import { hariIniWib } from "@/lib/siswaStore";

// Periode rapot (UC-I02): per 3 bulan, tanggal diatur Master, tidak boleh tumpang tindih.
// Periode ditutup: guru tidak bisa membuat atau mengubah rapot; Master masih bisa mengoreksi.

export class PeriodeError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

export type Periode = {
  id: string;
  nama: string;
  mulai: string; // YYYY-MM-DD
  selesai: string;
  ditutup: boolean;
  tanggalPembagian: string | null; // rapot dibagikan; membuka pengajuan konsultasi orang tua selama 1 minggu
  jumlahRapot: number;
  jumlahTerbit: number;
};

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

export async function listPeriode(): Promise<Periode[]> {
  const rows = await sql()<
    { id: string; nama: string; mulai: string; selesai: string; ditutup: boolean; pembagian: string | null; jumlah_rapot: number; jumlah_terbit: number }[]
  >`
    select p.id, p.nama, p.mulai::text as mulai, p.selesai::text as selesai, p.ditutup,
      p.tanggal_pembagian::text as pembagian,
      (select count(*)::int from rapot r where r.periode_id = p.id) as jumlah_rapot,
      (select count(*)::int from rapot r where r.periode_id = p.id and r.status = 'terbit') as jumlah_terbit
    from periode p order by p.mulai desc`;
  return rows.map((r) => ({
    id: r.id,
    nama: r.nama,
    mulai: r.mulai,
    selesai: r.selesai,
    ditutup: r.ditutup,
    tanggalPembagian: r.pembagian,
    jumlahRapot: Number(r.jumlah_rapot),
    jumlahTerbit: Number(r.jumlah_terbit),
  }));
}

export async function getPeriode(id: string): Promise<Periode | null> {
  return (await listPeriode()).find((p) => p.id === id) ?? null;
}

// Periode yang mencakup hari ini; kalau tidak ada, periode terbaru.
export function periodeBawaan(daftar: Periode[]): Periode | null {
  const hari = hariIniWib();
  return daftar.find((p) => p.mulai <= hari && hari <= p.selesai) ?? daftar[0] ?? null;
}

function tanggal(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

function akhirBulan(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function namaPeriode(mulai: string, selesai: string): string {
  const [y1, m1] = mulai.split("-").map(Number);
  const [y2, m2] = selesai.split("-").map(Number);
  return y1 === y2 ? `${BULAN[m1 - 1]}–${BULAN[m2 - 1]} ${y2}` : `${BULAN[m1 - 1]} ${y1}–${BULAN[m2 - 1]} ${y2}`;
}

// Usulan periode berikutnya: 3 bulan setelah periode terakhir. Periode pertama: kuartal kalender saat ini.
export function usulPeriode(daftar: Periode[]): { nama: string; mulai: string; selesai: string } {
  let y: number;
  let m: number;
  const terakhir = [...daftar].sort((a, b) => b.selesai.localeCompare(a.selesai))[0];
  if (terakhir) {
    const [ys, ms, ds] = terakhir.selesai.split("-").map(Number);
    const besok = new Date(Date.UTC(ys, ms - 1, ds + 1));
    y = besok.getUTCFullYear();
    m = besok.getUTCMonth() + 1;
    const d = besok.getUTCDate();
    if (d !== 1) {
      // Mulai di tengah bulan: tetap 3 bulan penuh dari tanggal itu.
      const mulai = tanggal(y, m, d);
      const akhir = new Date(Date.UTC(y, m - 1 + 3, d - 1));
      const selesai = tanggal(akhir.getUTCFullYear(), akhir.getUTCMonth() + 1, akhir.getUTCDate());
      return { nama: namaPeriode(mulai, selesai), mulai, selesai };
    }
  } else {
    const [yh, mh] = hariIniWib().split("-").map(Number);
    y = yh;
    m = Math.floor((mh - 1) / 3) * 3 + 1;
  }
  const mAkhir = ((m - 1 + 2) % 12) + 1;
  const yAkhir = m + 2 > 12 ? y + 1 : y;
  const mulai = tanggal(y, m, 1);
  const selesai = tanggal(yAkhir, mAkhir, akhirBulan(yAkhir, mAkhir));
  return { nama: namaPeriode(mulai, selesai), mulai, selesai };
}

const POLA_TGL = /^\d{4}-\d{2}-\d{2}$/;

function periksa(input: { nama?: unknown; mulai?: unknown; selesai?: unknown }) {
  const nama = typeof input.nama === "string" ? input.nama.replace(/\s+/g, " ").trim() : "";
  const mulai = typeof input.mulai === "string" ? input.mulai : "";
  const selesai = typeof input.selesai === "string" ? input.selesai : "";
  if (nama.length < 3 || nama.length > 60) throw new PeriodeError("Nama periode 3–60 karakter.");
  if (!POLA_TGL.test(mulai) || !POLA_TGL.test(selesai) || Number.isNaN(Date.parse(mulai)) || Number.isNaN(Date.parse(selesai))) {
    throw new PeriodeError("Tanggal mulai dan selesai wajib diisi.");
  }
  if (selesai <= mulai) throw new PeriodeError("Tanggal selesai harus setelah tanggal mulai.");
  return { nama, mulai, selesai };
}

// Tanggal pembagian boleh kosong (belum ditentukan). Batas 60 hari mencegah salah ketik tahun.
function periksaPembagian(nilai: unknown, mulai: string, selesai: string): string | null {
  if (nilai === undefined || nilai === null || nilai === "") return null;
  if (typeof nilai !== "string" || !POLA_TGL.test(nilai) || Number.isNaN(Date.parse(nilai))) {
    throw new PeriodeError("Tanggal pembagian rapot tidak valid.");
  }
  if (nilai < mulai) throw new PeriodeError("Tanggal pembagian rapot tidak boleh sebelum periode dimulai.");
  if (Date.parse(nilai) - Date.parse(selesai) > 60 * 86_400_000) {
    throw new PeriodeError("Tanggal pembagian rapot paling lambat 60 hari setelah periode selesai.");
  }
  return nilai;
}

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

async function cekTumpang(tx: Tx, mulai: string, selesai: string, kecuali: string | null) {
  const [t] = await tx<{ nama: string }[]>`
    select nama from periode
    where mulai <= ${selesai}::date and selesai >= ${mulai}::date and (${kecuali}::uuid is null or id <> ${kecuali}::uuid)
    limit 1`;
  if (t) throw new PeriodeError(`Tanggalnya bertabrakan dengan periode "${t.nama}".`, 409);
}

export async function buatPeriode(input: {
  nama?: unknown;
  mulai?: unknown;
  selesai?: unknown;
  tanggalPembagian?: unknown;
}): Promise<Periode> {
  const p = periksa(input);
  const pembagian = periksaPembagian(input.tanggalPembagian, p.mulai, p.selesai);
  const id = await sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('periode'))`;
    await cekTumpang(tx, p.mulai, p.selesai, null);
    const [r] = await tx<{ id: string }[]>`
      insert into periode (nama, mulai, selesai, tanggal_pembagian)
      values (${p.nama}, ${p.mulai}, ${p.selesai}, ${pembagian}) returning id`;
    return r.id;
  });
  return (await getPeriode(id))!;
}

export async function ubahPeriode(
  id: string,
  input: { nama?: unknown; mulai?: unknown; selesai?: unknown; ditutup?: unknown; tanggalPembagian?: unknown },
): Promise<{ lama: Periode; baru: Periode }> {
  const lama = await getPeriode(id);
  if (!lama) throw new PeriodeError("Periode tidak ditemukan.", 404);
  const p = periksa({
    nama: input.nama ?? lama.nama,
    mulai: input.mulai ?? lama.mulai,
    selesai: input.selesai ?? lama.selesai,
  });
  const pembagian = periksaPembagian(
    input.tanggalPembagian === undefined ? lama.tanggalPembagian : input.tanggalPembagian,
    p.mulai,
    p.selesai,
  );
  const ditutup = typeof input.ditutup === "boolean" ? input.ditutup : lama.ditutup;
  await sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtext('periode'))`;
    await cekTumpang(tx, p.mulai, p.selesai, id);
    await tx`update periode set nama = ${p.nama}, mulai = ${p.mulai}, selesai = ${p.selesai}, ditutup = ${ditutup},
      tanggal_pembagian = ${pembagian} where id = ${id}`;
  });
  return { lama, baru: (await getPeriode(id))! };
}

export async function hapusPeriode(id: string): Promise<Periode> {
  const p = await getPeriode(id);
  if (!p) throw new PeriodeError("Periode tidak ditemukan.", 404);
  if (p.jumlahRapot > 0) throw new PeriodeError("Periode ini sudah berisi rapot, jadi tidak bisa dihapus. Tutup saja.", 409);
  await sql()`delete from periode where id = ${id}`;
  return p;
}
