import { sql } from "@/lib/db";

// Log aktivitas staf (UC-A08). Contoh aksi: akun.login, akun.buat, akun.reset, akun.ubah, ttd.ubah, siswa.keluar.
// Gagal mencatat log tidak boleh menggagalkan aksi utamanya, jadi galat hanya ditulis ke konsol.

export type EntriLog = {
  id: number;
  akunId: string | null;
  namaAkun: string | null;
  username: string | null;
  aksi: string;
  objek: string | null;
  objekId: string | null;
  namaObjek: string | null; // nama anak / akun yang dikenai aksi, bila datanya masih ada
  detail: Record<string, unknown> | null;
  dibuatPada: string;
};

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

export async function catatLog(
  akunId: string | null,
  aksi: string,
  objek?: { objek?: string; objekId?: string; detail?: Record<string, unknown> },
  tx?: Tx,
): Promise<void> {
  const q = tx ?? sql();
  try {
    await q`
      insert into log_aktivitas (akun_id, aksi, objek, objek_id, detail)
      values (${akunId}, ${aksi}, ${objek?.objek ?? null}, ${objek?.objekId ?? null}, ${objek?.detail ? q.json(objek.detail as never) : null})`;
  } catch (e) {
    if (tx) throw e; // di dalam transaksi galat harus diteruskan
    console.error("Gagal mencatat log:", e instanceof Error ? e.message : e);
  }
}

export async function listLog(opsi: { batas?: number; sebelumId?: number; aksi?: string } = {}): Promise<EntriLog[]> {
  const batas = Math.min(Math.max(opsi.batas ?? 100, 1), 200);
  const aksi = opsi.aksi && /^[a-z_.]{2,40}$/.test(opsi.aksi) ? `${opsi.aksi}%` : null;
  const rows = await sql()<
    {
      id: string;
      akun_id: string | null;
      nama: string | null;
      username: string | null;
      aksi: string;
      objek: string | null;
      objek_id: string | null;
      nama_objek: string | null;
      detail: Record<string, unknown> | null;
      dibuat_pada: Date;
    }[]
  >`
    select l.id, l.akun_id, a.nama, a.username, l.aksi, l.objek, l.objek_id, l.detail, l.dibuat_pada,
      coalesce(
        s.nama_anak,
        p.nama_anak,
        case when o.peran = 'ortu' then os.nama_anak else o.nama end
      ) as nama_objek
    from log_aktivitas l
      left join akun a on a.id = l.akun_id
      left join siswa s on l.objek = 'siswa' and s.id::text = l.objek_id
      left join pendaftar p on l.objek = 'pendaftar' and p.id::text = l.objek_id
      left join akun o on l.objek = 'akun' and o.id::text = l.objek_id
      left join siswa os on os.id = o.siswa_id
    where (${opsi.sebelumId ?? null}::bigint is null or l.id < ${opsi.sebelumId ?? null})
      and (${aksi}::text is null or l.aksi like ${aksi})
    order by l.id desc
    limit ${batas}`;
  return rows.map((r) => ({
    id: Number(r.id),
    akunId: r.akun_id,
    namaAkun: r.nama,
    username: r.username,
    aksi: r.aksi,
    objek: r.objek,
    objekId: r.objek_id,
    namaObjek: r.nama_objek,
    detail: r.detail,
    dibuatPada: new Date(r.dibuat_pada).toISOString(),
  }));
}
