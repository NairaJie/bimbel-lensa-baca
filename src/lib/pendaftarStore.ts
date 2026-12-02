import { randomInt } from "node:crypto";
import { kodeGalatUnik, sql } from "@/lib/db";
import { type Hubungan, hubunganValid, type StatusPendaftar, statusValid } from "@/lib/statusPendaftar";

export type { Hubungan, StatusPendaftar } from "@/lib/statusPendaftar";

export type Sumber = "form" | "manual";

export type Pendaftar = {
  id: string;
  kode: string; // kode pendaftaran acak untuk orang tua
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  namaOrtu: string;
  hubungan?: Hubungan;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
  status: StatusPendaftar;
  sumber: Sumber; // dari formulir online atau diinput manual oleh admin
  catatanAdmin?: string; // internal, jangan dikirim ke publik
  pesanOrtu?: string; // terlihat orang tua di halaman cek status
  persetujuanPada: string;
  dibuatPada: string;
  diubahPada?: string;
  ditawariPada?: string; // terakhir kali kursi ditawarkan dari daftar tunggu
};

export type NewPendaftarInput = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hubungan: Hubungan;
  alamat: string;
  noHp: string;
  sesiId: string;
  sesiLabel: string;
  status: StatusPendaftar;
  sumber: Sumber;
  catatanAdmin?: string;
};

// 8 karakter, tanpa huruf/angka yang mirip (0/O, 1/I/L).
const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function buatKode(): string {
  let kode = "";
  for (let i = 0; i < 8; i++) kode += ALFABET_KODE[randomInt(ALFABET_KODE.length)];
  return kode;
}

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POLA_KODE = /^[A-Z0-9]{8}$/;

type Baris = {
  id: string;
  kode: string;
  nama_anak: string;
  tempat_lahir: string;
  tanggal_lahir: string;
  nama_ortu: string;
  hubungan: string | null;
  alamat: string;
  no_hp: string;
  sesi_id: string;
  sesi_label: string;
  status: string;
  sumber: string;
  catatan_admin: string | null;
  pesan_ortu: string | null;
  persetujuan_pada: Date | string;
  dibuat_pada: Date | string;
  diubah_pada: Date | string | null;
  ditawari_pada: Date | string | null;
};

const iso = (d: Date | string) => (d instanceof Date ? d.toISOString() : new Date(d).toISOString());

// tanggal_lahir dibaca sebagai teks (YYYY-MM-DD) lewat tanggal_lahir::text agar tidak bergeser zona waktu.
const KOLOM = `id, kode, nama_anak, tempat_lahir, tanggal_lahir::text as tanggal_lahir, nama_ortu, hubungan, alamat, no_hp,
  sesi_id, sesi_label, status, sumber, catatan_admin, pesan_ortu, persetujuan_pada, dibuat_pada, diubah_pada, ditawari_pada`;

function dariBaris(r: Baris): Pendaftar {
  return {
    id: r.id,
    kode: r.kode,
    namaAnak: r.nama_anak,
    tempatLahir: r.tempat_lahir,
    tanggalLahir: r.tanggal_lahir,
    namaOrtu: r.nama_ortu,
    hubungan: hubunganValid(r.hubungan) ? r.hubungan : undefined,
    alamat: r.alamat,
    noHp: r.no_hp,
    sesiId: r.sesi_id,
    sesiLabel: r.sesi_label,
    status: r.status === "diterima" ? "mulai_belajar" : statusValid(r.status) ? r.status : "menunggu",
    sumber: r.sumber === "manual" ? "manual" : "form",
    catatanAdmin: r.catatan_admin ?? undefined,
    pesanOrtu: r.pesan_ortu ?? undefined,
    persetujuanPada: iso(r.persetujuan_pada),
    dibuatPada: iso(r.dibuat_pada),
    diubahPada: r.diubah_pada ? iso(r.diubah_pada) : undefined,
    ditawariPada: r.ditawari_pada ? iso(r.ditawari_pada) : undefined,
  };
}

export function normalisasiHp(nilai: string): string {
  const digit = nilai.replace(/\D/g, "");
  if (digit.startsWith("62")) return `0${digit.slice(2)}`;
  return digit;
}

export async function listPendaftar(): Promise<Pendaftar[]> {
  const rows = await sql().unsafe<Baris[]>(`select ${KOLOM} from pendaftar order by dibuat_pada desc`);
  return rows.map(dariBaris);
}

export async function getPendaftarById(id: string): Promise<Pendaftar | null> {
  if (!POLA_UUID.test(id)) return null;
  const rows = await sql().unsafe<Baris[]>(`select ${KOLOM} from pendaftar where id = $1`, [id]);
  return rows[0] ? dariBaris(rows[0]) : null;
}

export async function getPendaftarByKode(kode: string): Promise<Pendaftar | null> {
  const bersih = kode.trim().toUpperCase();
  if (!POLA_KODE.test(bersih)) return null;
  const rows = await sql().unsafe<Baris[]>(`select ${KOLOM} from pendaftar where kode = $1 limit 1`, [bersih]);
  return rows[0] ? dariBaris(rows[0]) : null;
}

// Duplikat = nama anak + tanggal lahir + nomor HP yang sama dalam 30 hari terakhir (selama belum ditolak/dibatalkan).
export async function findDuplicatePendaftar(namaAnak: string, tanggalLahir: string, noHp: string): Promise<Pendaftar | null> {
  const rows = await sql().unsafe<Baris[]>(
    `select ${KOLOM} from pendaftar
     where lower(nama_anak) = lower($1) and tanggal_lahir = $2::date and no_hp_norm = $3
       and status not in ('ditolak', 'dibatalkan') and dibuat_pada > now() - interval '30 days'
     limit 1`,
    [namaAnak.trim(), tanggalLahir, normalisasiHp(noHp)],
  );
  return rows[0] ? dariBaris(rows[0]) : null;
}

export async function addPendaftar(input: NewPendaftarInput): Promise<Pendaftar> {
  // Kode acak dijamin unik oleh batasan UNIQUE di database; jika bentrok (sangat jarang), coba kode lain.
  for (let percobaan = 0; percobaan < 8; percobaan++) {
    try {
      const rows = await sql().unsafe<Baris[]>(
        `insert into pendaftar (kode, nama_anak, tempat_lahir, tanggal_lahir, nama_ortu, hubungan, alamat, no_hp, no_hp_norm,
                                sesi_id, sesi_label, status, sumber, catatan_admin)
         values ($1, $2, $3, $4::date, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
         returning ${KOLOM}`,
        [
          buatKode(),
          input.namaAnak,
          input.tempatLahir,
          input.tanggalLahir,
          input.namaOrtu,
          input.hubungan,
          input.alamat,
          input.noHp,
          normalisasiHp(input.noHp),
          input.sesiId,
          input.sesiLabel,
          input.status,
          input.sumber,
          input.catatanAdmin ?? null,
        ],
      );
      return dariBaris(rows[0]);
    } catch (e) {
      const kode = (e as { code?: string }).code;
      const batasan = (e as { constraint_name?: string }).constraint_name ?? "";
      if (kode === kodeGalatUnik && batasan.includes("kode")) continue;
      throw e;
    }
  }
  throw new Error("Gagal membuat kode pendaftaran unik.");
}

export async function updatePendaftar(
  id: string,
  patch: { status?: StatusPendaftar; sesiId?: string; sesiLabel?: string; catatanAdmin?: string; pesanOrtu?: string; tawarkan?: boolean },
): Promise<Pendaftar | null> {
  if (!POLA_UUID.test(id)) return null;
  const rows = await sql().unsafe<Baris[]>(
    `update pendaftar set
       status = coalesce($2, status),
       sesi_id = coalesce($3, sesi_id),
       sesi_label = coalesce($4, sesi_label),
       catatan_admin = case when $5::boolean then $6 else catatan_admin end,
       pesan_ortu = case when $7::boolean then $8 else pesan_ortu end,
       ditawari_pada = case when $9::boolean then now() else ditawari_pada end,
       diubah_pada = now()
     where id = $1
     returning ${KOLOM}`,
    [
      id,
      patch.status ?? null,
      patch.sesiId ?? null,
      patch.sesiLabel ?? null,
      patch.catatanAdmin !== undefined,
      patch.catatanAdmin ? patch.catatanAdmin : null,
      patch.pesanOrtu !== undefined,
      patch.pesanOrtu ? patch.pesanOrtu : null,
      patch.tawarkan === true,
    ],
  );
  return rows[0] ? dariBaris(rows[0]) : null;
}

export async function deletePendaftar(id: string): Promise<Pendaftar | null> {
  if (!POLA_UUID.test(id)) return null;
  const rows = await sql().unsafe<Baris[]>(`delete from pendaftar where id = $1 returning ${KOLOM}`, [id]);
  return rows[0] ? dariBaris(rows[0]) : null;
}
