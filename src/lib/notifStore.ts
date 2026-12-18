import { sql } from "@/lib/db";

export type JenisNotifikasi =
  | "pendaftar_baru"
  | "daftar_tunggu"
  | "dikonfirmasi"
  | "status"
  | "dibatalkan"
  | "slot_penuh"
  | "dihapus"
  | "konsultasi_baru"
  | "spp_bukti";

export type NotifikasiAdmin = {
  id: string;
  jenis: JenisNotifikasi;
  judul: string;
  pesan: string;
  pendaftarId?: string;
  dibaca: boolean;
  dibuatPada: string;
};

const MAX_NOTIF = 60;

type Baris = {
  id: string;
  jenis: string;
  judul: string;
  pesan: string;
  pendaftar_id: string | null;
  dibaca: boolean;
  dibuat_pada: Date | string;
};

function dariBaris(r: Baris): NotifikasiAdmin {
  return {
    id: r.id,
    jenis: r.jenis as JenisNotifikasi,
    judul: r.judul,
    pesan: r.pesan,
    pendaftarId: r.pendaftar_id ?? undefined,
    dibaca: r.dibaca,
    dibuatPada: r.dibuat_pada instanceof Date ? r.dibuat_pada.toISOString() : new Date(r.dibuat_pada).toISOString(),
  };
}

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function listNotifikasi(): Promise<NotifikasiAdmin[]> {
  const rows = await sql().unsafe<Baris[]>(
    `select id, jenis, judul, pesan, pendaftar_id, dibaca, dibuat_pada from notifikasi order by dibuat_pada desc limit ${MAX_NOTIF}`,
  );
  return rows.map(dariBaris);
}

export async function addNotifikasi(input: {
  jenis: JenisNotifikasi;
  judul: string;
  pesan: string;
  pendaftarId?: string;
}): Promise<NotifikasiAdmin> {
  const pendaftarId = input.pendaftarId && POLA_UUID.test(input.pendaftarId) ? input.pendaftarId : null;
  const rows = await sql().unsafe<Baris[]>(
    `insert into notifikasi (jenis, judul, pesan, pendaftar_id) values ($1, $2, $3, $4)
     returning id, jenis, judul, pesan, pendaftar_id, dibaca, dibuat_pada`,
    [input.jenis, input.judul, input.pesan, pendaftarId],
  );
  // Simpan hanya notifikasi terbaru
  await sql().unsafe(
    `delete from notifikasi where id not in (select id from notifikasi order by dibuat_pada desc limit ${MAX_NOTIF})`,
  );
  return dariBaris(rows[0]);
}

export async function markAllNotifikasiRead(): Promise<NotifikasiAdmin[]> {
  await sql().unsafe(`update notifikasi set dibaca = true where not dibaca`);
  return listNotifikasi();
}

export async function markNotifikasiRead(id: string): Promise<NotifikasiAdmin[]> {
  if (POLA_UUID.test(id)) await sql().unsafe(`update notifikasi set dibaca = true where id = $1`, [id]);
  return listNotifikasi();
}
