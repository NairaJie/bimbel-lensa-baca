import { type SesiStaf } from "@/lib/auth";
import { linimasa, ringkasTerbaru, titikGrafik, type ItemLinimasa, type RingkasTerbaru, type TitikGrafik } from "@/lib/perkembangan";
import { sql } from "@/lib/db";
import { catatLog } from "@/lib/logStore";
import { bangunJadwal, cariSesiDiJadwal } from "@/lib/slotHelper";
import { bacaJadwalConfig } from "@/lib/slotStore";

// Rapot per siswa per periode (RAPOT_SPEC bagian 5, UC-R01..R09, UC-M02, UC-N02).
// - Draf dibuat saat guru membuka siswa di periode itu; Tercapai dari rapot terbit terakhir ikut terbawa.
// - Simpan memakai nomor versi (optimistic locking) supaya dua guru tidak saling menimpa diam-diam.
// - Terbit membuat snapshot JSON + salinan tanda tangan penerbit; orang tua hanya membaca snapshot itu.

export class RapotError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

export type StatusNilai = "tercapai" | "belum_tercapai" | "belum_dinilai";
export type StatusRapot = "draf" | "terbit" | "dilewati";
export const STATUS_NILAI: StatusNilai[] = ["tercapai", "belum_tercapai", "belum_dinilai"];

const LABEL_SINGKAT: Record<StatusNilai, string> = { tercapai: "Tercapai", belum_tercapai: "Belum Tercapai", belum_dinilai: "–" };

export type Ringkas = { tercapai: number; belum_tercapai: number; belum_dinilai: number; total: number };

export type Snapshot = {
  siswa: { nama: string; sesi: string };
  periode: { nama: string; mulai: string; selesai: string };
  indikator: { id: string; urutan: number; judul: string; rincian: string | null; kelompok: string | null; status: StatusNilai }[];
  ringkas: Ringkas;
  catatan_guru: string;
  guru: string;
  diterbitkan_pada: string;
  diperbarui_pada?: string | null;
};

export type BarisPenilaian = {
  siswaId: string;
  namaAnak: string;
  namaOrtu: string;
  sesiId: string;
  statusSiswa: "aktif" | "nonaktif" | "lulus" | "keluar";
  rapotId: string | null;
  status: StatusRapot | null; // null = belum dimulai
  ringkas: Ringkas | null;
  catatanTerisi: boolean;
  diterbitkanPada: string | null;
  diperbaruiSetelahTerbit: string | null;
  dilihatOrtuPada: string | null;
  waDikirimPada: string | null;
};

export type NilaiRapot = {
  indikatorId: string;
  urutan: number;
  judul: string;
  rincian: string | null;
  kelompok: string | null;
  status: StatusNilai;
  statusLalu: StatusNilai | null; // status di rapot terbit sebelumnya (untuk konfirmasi penurunan)
};

export type DetailRapot = {
  id: string;
  siswa: { id: string; nama: string; sesiId: string; status: "aktif" | "nonaktif" | "lulus" | "keluar"; namaOrtu: string; noHp: string };
  periode: { id: string; nama: string; mulai: string; selesai: string; ditutup: boolean };
  status: StatusRapot;
  catatanGuru: string;
  versi: number;
  nilai: NilaiRapot[];
  diterbitkanPada: string | null;
  diterbitkanOleh: string | null;
  diperbaruiSetelahTerbit: string | null;
  dilihatOrtuPada: string | null;
  waDikirimPada: string | null;
  diubahOleh: string | null;
  diubahPada: string | null;
  bolehUbah: boolean;
  alasanTerkunci: string | null;
};

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];

const iso = (d: Date | null) => (d ? new Date(d).toISOString() : null);

async function labelSesi(sesiId: string, tx?: Tx): Promise<string> {
  const s = cariSesiDiJadwal(bangunJadwal(await bacaJadwalConfig(tx)).jadwal, sesiId);
  return s ? `${s.pengajar} · ${s.kelas} (${s.mulai}–${s.selesai})` : "-";
}

// ---------------------------------------------------------------------------------------------------------------
// Daftar penilaian satu periode + progres (UC-R09)
// ---------------------------------------------------------------------------------------------------------------

export async function daftarPenilaian(periodeId: string): Promise<BarisPenilaian[]> {
  // Siswa aktif, ditambah siswa lulus/keluar yang sudah punya rapot di periode ini.
  const rows = await sql()<
    {
      siswa_id: string;
      nama_anak: string;
      nama_ortu: string;
      sesi_id: string;
      status_siswa: BarisPenilaian["statusSiswa"];
      rapot_id: string | null;
      status: StatusRapot | null;
      catatan_guru: string | null;
      tercapai: number | null;
      belum_tercapai: number | null;
      belum_dinilai: number | null;
      diterbitkan_pada: Date | null;
      diperbarui_setelah_terbit: Date | null;
      dilihat_ortu_pada: Date | null;
      wa_dikirim_pada: Date | null;
    }[]
  >`
    select s.id as siswa_id, s.nama_anak, s.nama_ortu, s.sesi_id, s.status as status_siswa,
      r.id as rapot_id, r.status, r.catatan_guru,
      n.tercapai, n.belum_tercapai, n.belum_dinilai,
      r.diterbitkan_pada, r.diperbarui_setelah_terbit, r.dilihat_ortu_pada, r.wa_dikirim_pada
    from siswa s
      left join rapot r on r.siswa_id = s.id and r.periode_id = ${periodeId}
      left join lateral (
        select count(*) filter (where nl.status = 'tercapai')::int as tercapai,
          count(*) filter (where nl.status = 'belum_tercapai')::int as belum_tercapai,
          count(*) filter (where nl.status = 'belum_dinilai')::int as belum_dinilai
        from nilai nl join indikator i on i.id = nl.indikator_id
        where nl.rapot_id = r.id and (i.aktif or r.status = 'terbit')
      ) n on r.id is not null
    where s.status = 'aktif' or r.id is not null
    order by s.nama_anak`;
  return rows.map((r) => {
    const ringkas =
      r.rapot_id && r.tercapai !== null
        ? {
            tercapai: Number(r.tercapai),
            belum_tercapai: Number(r.belum_tercapai),
            belum_dinilai: Number(r.belum_dinilai),
            total: Number(r.tercapai) + Number(r.belum_tercapai) + Number(r.belum_dinilai),
          }
        : null;
    return {
      siswaId: r.siswa_id,
      namaAnak: r.nama_anak,
      namaOrtu: r.nama_ortu,
      sesiId: r.sesi_id,
      statusSiswa: r.status_siswa,
      rapotId: r.rapot_id,
      status: r.status,
      ringkas,
      catatanTerisi: Boolean(r.catatan_guru?.trim()),
      diterbitkanPada: iso(r.diterbitkan_pada),
      diperbaruiSetelahTerbit: iso(r.diperbarui_setelah_terbit),
      dilihatOrtuPada: iso(r.dilihat_ortu_pada),
      waDikirimPada: iso(r.wa_dikirim_pada),
    };
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Buka / buat draf
// ---------------------------------------------------------------------------------------------------------------

type BarisPeriode = { id: string; nama: string; mulai: string; selesai: string; ditutup: boolean };

async function ambilPeriode(tx: Tx, periodeId: string): Promise<BarisPeriode> {
  const [p] = await tx<BarisPeriode[]>`
    select id, nama, mulai::text as mulai, selesai::text as selesai, ditutup from periode where id = ${periodeId}`;
  if (!p) throw new RapotError("Periode tidak ditemukan.", 404);
  return p;
}

// Status tiap indikator di rapot TERBIT terakhir siswa ini sebelum periode tertentu.
async function nilaiTerbitLalu(tx: Tx, siswaId: string, mulaiPeriode: string): Promise<Map<string, StatusNilai>> {
  const rows = await tx<{ indikator_id: string; status: StatusNilai }[]>`
    select n.indikator_id, n.status
    from nilai n
    where n.rapot_id = (
      select r.id from rapot r join periode p on p.id = r.periode_id
      where r.siswa_id = ${siswaId} and r.status = 'terbit' and p.mulai < ${mulaiPeriode}::date
      order by p.mulai desc limit 1
    )`;
  return new Map(rows.map((r) => [r.indikator_id, r.status]));
}

// Pastikan draf punya baris nilai untuk semua indikator aktif (indikator baru ditambah Master setelah draf dibuat).
async function lengkapiNilaiDraf(tx: Tx, rapotId: string, siswaId: string, mulaiPeriode: string, olehId: string) {
  const kurang = await tx<{ id: string }[]>`
    select i.id from indikator i
    where i.aktif and not exists (select 1 from nilai n where n.rapot_id = ${rapotId} and n.indikator_id = i.id)`;
  if (kurang.length === 0) return;
  const lalu = await nilaiTerbitLalu(tx, siswaId, mulaiPeriode);
  for (const k of kurang) {
    const status: StatusNilai = lalu.get(k.id) === "tercapai" ? "tercapai" : "belum_dinilai";
    await tx`
      insert into nilai (rapot_id, indikator_id, status, diubah_oleh) values (${rapotId}, ${k.id}, ${status}, ${olehId})
      on conflict do nothing`;
  }
}

function kunci(status: StatusRapot, periode: BarisPeriode, oleh: SesiStaf): string | null {
  if (periode.ditutup && oleh.peran !== "admin") return "Periode ini sudah ditutup. Hanya Master yang bisa mengoreksi.";
  if (status === "dilewati") return "Rapot periode ini dilewati. Batalkan Lewati untuk mengisi.";
  return null;
}

async function bacaDetail(tx: Tx, rapotId: string, oleh: SesiStaf): Promise<DetailRapot> {
  const [r] = await tx<
    {
      id: string;
      siswa_id: string;
      periode_id: string;
      status: StatusRapot;
      catatan_guru: string | null;
      versi: number;
      diterbitkan_pada: Date | null;
      penerbit: string | null;
      diperbarui_setelah_terbit: Date | null;
      dilihat_ortu_pada: Date | null;
      wa_dikirim_pada: Date | null;
      pengubah: string | null;
      diubah_pada: Date | null;
      nama_anak: string;
      sesi_id: string;
      status_siswa: DetailRapot["siswa"]["status"];
      nama_ortu: string | null;
      no_hp: string | null;
    }[]
  >`
    select r.id, r.siswa_id, r.periode_id, r.status, r.catatan_guru, r.versi, r.diterbitkan_pada,
      ap.nama as penerbit, r.diperbarui_setelah_terbit, r.dilihat_ortu_pada, r.wa_dikirim_pada,
      au.nama as pengubah, r.diubah_pada, s.nama_anak, s.sesi_id, s.status as status_siswa, s.nama_ortu, s.no_hp
    from rapot r
      join siswa s on s.id = r.siswa_id
      left join akun ap on ap.id = r.diterbitkan_oleh
      left join akun au on au.id = r.diubah_oleh
    where r.id = ${rapotId}`;
  if (!r) throw new RapotError("Rapot tidak ditemukan.", 404);
  const periode = await ambilPeriode(tx, r.periode_id);
  const lalu = await nilaiTerbitLalu(tx, r.siswa_id, periode.mulai);
  const nilai = await tx<
    { indikator_id: string; urutan: number; judul: string; rincian: string | null; kelompok: string | null; status: StatusNilai }[]
  >`
    select n.indikator_id, i.urutan, i.judul, i.rincian, i.kelompok, n.status
    from nilai n join indikator i on i.id = n.indikator_id
    where n.rapot_id = ${rapotId} and (i.aktif or ${r.status} = 'terbit')
    order by i.urutan, i.dibuat_pada`;
  const alasan = kunci(r.status, periode, oleh);
  return {
    id: r.id,
    siswa: { id: r.siswa_id, nama: r.nama_anak, sesiId: r.sesi_id, status: r.status_siswa, namaOrtu: r.nama_ortu ?? "", noHp: r.no_hp ?? "" },
    periode,
    status: r.status,
    catatanGuru: r.catatan_guru ?? "",
    versi: r.versi,
    nilai: nilai.map((n) => ({
      indikatorId: n.indikator_id,
      urutan: n.urutan,
      judul: n.judul,
      rincian: n.rincian,
      kelompok: n.kelompok,
      status: n.status,
      statusLalu: lalu.get(n.indikator_id) ?? null,
    })),
    diterbitkanPada: iso(r.diterbitkan_pada),
    diterbitkanOleh: r.penerbit,
    diperbaruiSetelahTerbit: iso(r.diperbarui_setelah_terbit),
    dilihatOrtuPada: iso(r.dilihat_ortu_pada),
    waDikirimPada: iso(r.wa_dikirim_pada),
    diubahOleh: r.pengubah,
    diubahPada: iso(r.diubah_pada),
    bolehUbah: alasan === null,
    alasanTerkunci: alasan,
  };
}

export async function bukaRapot(siswaId: string, periodeId: string, oleh: SesiStaf): Promise<DetailRapot> {
  return sql().begin(async (tx) => {
    const periode = await ambilPeriode(tx, periodeId);
    const [s] = await tx<{ id: string; status: string }[]>`select id, status from siswa where id = ${siswaId}`;
    if (!s) throw new RapotError("Siswa tidak ditemukan.", 404);
    await tx`select pg_advisory_xact_lock(hashtext(${`rapot:${siswaId}:${periodeId}`}))`;
    let [r] = await tx<{ id: string; status: StatusRapot }[]>`
      select id, status from rapot where siswa_id = ${siswaId} and periode_id = ${periodeId}`;
    if (!r) {
      if (s.status !== "aktif") throw new RapotError("Siswa ini tidak aktif, jadi tidak bisa dibuatkan rapot baru.", 409);
      if (periode.ditutup && oleh.peran !== "admin") throw new RapotError("Periode ini sudah ditutup.", 403);
      [r] = await tx<{ id: string; status: StatusRapot }[]>`
        insert into rapot (siswa_id, periode_id, diubah_oleh) values (${siswaId}, ${periodeId}, ${oleh.akunId})
        returning id, status`;
    }
    if (r.status === "draf" && !(periode.ditutup && oleh.peran !== "admin")) {
      await lengkapiNilaiDraf(tx, r.id, siswaId, periode.mulai, oleh.akunId);
    }
    return bacaDetail(tx, r.id, oleh);
  });
}

export async function getRapot(rapotId: string, oleh: SesiStaf): Promise<DetailRapot> {
  return sql().begin((tx) => bacaDetail(tx, rapotId, oleh));
}

// ---------------------------------------------------------------------------------------------------------------
// Simpan (draf atau ubah setelah terbit)
// ---------------------------------------------------------------------------------------------------------------

function hitungRingkas(daftar: { status: StatusNilai }[]): Ringkas {
  const r: Ringkas = { tercapai: 0, belum_tercapai: 0, belum_dinilai: 0, total: daftar.length };
  for (const n of daftar) r[n.status] += 1;
  return r;
}

async function kunciBaris(tx: Tx, rapotId: string) {
  const [r] = await tx<
    { id: string; siswa_id: string; periode_id: string; status: StatusRapot; versi: number; catatan_guru: string | null; pengubah: string | null }[]
  >`
    select r.id, r.siswa_id, r.periode_id, r.status, r.versi, r.catatan_guru, a.nama as pengubah
    from rapot r left join akun a on a.id = r.diubah_oleh
    where r.id = ${rapotId} for update of r`;
  if (!r) throw new RapotError("Rapot tidak ditemukan.", 404);
  return r;
}

function cekVersi(versiKlien: unknown, versiDb: number, pengubah: string | null) {
  if (typeof versiKlien !== "number" || versiKlien !== versiDb) {
    throw new RapotError(
      `Rapot ini baru diubah oleh ${pengubah ?? "pengguna lain"}. Muat ulang untuk melihat perubahan terbaru.`,
      409,
    );
  }
}

async function buatSnapshot(tx: Tx, rapotId: string, guru: string, diterbitkanPada: string, diperbarui: string | null): Promise<Snapshot> {
  const [r] = await tx<{ siswa_id: string; periode_id: string; catatan_guru: string | null; nama_anak: string; sesi_id: string }[]>`
    select r.siswa_id, r.periode_id, r.catatan_guru, s.nama_anak, s.sesi_id
    from rapot r join siswa s on s.id = r.siswa_id where r.id = ${rapotId}`;
  const periode = await ambilPeriode(tx, r.periode_id);
  const nilai = await tx<
    { id: string; urutan: number; judul: string; rincian: string | null; kelompok: string | null; status: StatusNilai }[]
  >`
    select i.id, i.urutan, i.judul, i.rincian, i.kelompok, n.status
    from nilai n join indikator i on i.id = n.indikator_id
    where n.rapot_id = ${rapotId}
    order by i.urutan, i.dibuat_pada`;
  return {
    siswa: { nama: r.nama_anak, sesi: await labelSesi(r.sesi_id, tx) },
    periode: { nama: periode.nama, mulai: periode.mulai, selesai: periode.selesai },
    indikator: nilai,
    ringkas: hitungRingkas(nilai),
    catatan_guru: r.catatan_guru ?? "",
    guru,
    diterbitkan_pada: diterbitkanPada,
    diperbarui_pada: diperbarui,
  };
}

export async function simpanRapot(
  rapotId: string,
  input: { versi?: unknown; catatanGuru?: unknown; nilai?: unknown },
  oleh: SesiStaf,
): Promise<DetailRapot> {
  const catatan = typeof input.catatanGuru === "string" ? input.catatanGuru.trim() : undefined;
  if (catatan !== undefined && catatan.length > 1000) throw new RapotError("Catatan guru maksimal 1000 karakter.");
  const masukan = new Map<string, StatusNilai>();
  if (input.nilai !== undefined) {
    if (typeof input.nilai !== "object" || input.nilai === null || Array.isArray(input.nilai)) throw new RapotError("Format nilai tidak valid.");
    for (const [k, v] of Object.entries(input.nilai)) {
      if (!STATUS_NILAI.includes(v as StatusNilai)) throw new RapotError("Status nilai tidak valid.");
      masukan.set(k, v as StatusNilai);
    }
  }

  return sql().begin(async (tx) => {
    const r = await kunciBaris(tx, rapotId);
    cekVersi(input.versi, r.versi, r.pengubah);
    const periode = await ambilPeriode(tx, r.periode_id);
    const alasan = kunci(r.status, periode, oleh);
    if (alasan) throw new RapotError(alasan, 403);

    const lama = await tx<{ indikator_id: string; status: StatusNilai; judul: string }[]>`
      select n.indikator_id, n.status, i.judul from nilai n join indikator i on i.id = n.indikator_id where n.rapot_id = ${rapotId}`;
    const lamaPer = new Map(lama.map((n) => [n.indikator_id, n]));
    const berubah: { judul: string; dari: StatusNilai; ke: StatusNilai }[] = [];
    for (const [indikatorId, status] of masukan) {
      const n = lamaPer.get(indikatorId);
      if (!n) continue; // indikator yang bukan bagian rapot ini diabaikan
      if (n.status === status) continue;
      await tx`
        update nilai set status = ${status}, diubah_oleh = ${oleh.akunId}, diubah_pada = now()
        where rapot_id = ${rapotId} and indikator_id = ${indikatorId}`;
      berubah.push({ judul: n.judul, dari: n.status, ke: status });
    }
    const catatanBaru = catatan ?? r.catatan_guru ?? "";
    const catatanBerubah = catatanBaru !== (r.catatan_guru ?? "");
    await tx`
      update rapot set catatan_guru = ${catatanBaru || null}, versi = versi + 1, diubah_oleh = ${oleh.akunId}, diubah_pada = now()
      where id = ${rapotId}`;

    if (r.status === "terbit" && (berubah.length > 0 || catatanBerubah)) {
      const [t] = await tx<{ diterbitkan_pada: Date; penerbit: string | null }[]>`
        select r.diterbitkan_pada, a.nama as penerbit from rapot r left join akun a on a.id = r.diterbitkan_oleh where r.id = ${rapotId}`;
      const sekarang = new Date().toISOString();
      const snap = await buatSnapshot(tx, rapotId, t.penerbit ?? "-", new Date(t.diterbitkan_pada).toISOString(), sekarang);
      await tx`update rapot set snapshot = ${tx.json(snap as never)}, diperbarui_setelah_terbit = now() where id = ${rapotId}`;
      await catatLog(
        oleh.akunId,
        "rapot.ubah_terbit",
        {
          objek: "siswa",
          objekId: r.siswa_id,
          detail: {
            periode: periode.nama,
            nilai: berubah.map((b) => `${b.judul} (${LABEL_SINGKAT[b.dari]} → ${LABEL_SINGKAT[b.ke]})`).join("; ") || "-",
            ...(catatanBerubah ? { catatan: "diubah" } : {}),
          },
        },
        tx,
      );
    }
    return bacaDetail(tx, rapotId, oleh);
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Terbit, tarik, lewati
// ---------------------------------------------------------------------------------------------------------------

async function ttdPenerbit(tx: Tx, akunId: string): Promise<Buffer> {
  const [a] = await tx<{ tanda_tangan: Buffer | null }[]>`select tanda_tangan from akun where id = ${akunId}`;
  if (!a?.tanda_tangan) {
    throw new RapotError("Anda belum punya tanda tangan digital. Simpan dulu di menu Profil Saya, lalu terbitkan lagi.", 422);
  }
  return a.tanda_tangan;
}

async function terbitkanDalam(tx: Tx, rapotId: string, oleh: SesiStaf, versi: unknown | undefined, ttd: Buffer) {
  const r = await kunciBaris(tx, rapotId);
  if (versi !== undefined) cekVersi(versi, r.versi, r.pengubah);
  if (r.status !== "draf") throw new RapotError(r.status === "terbit" ? "Rapot ini sudah terbit." : "Rapot ini dilewati.", 409);
  const periode = await ambilPeriode(tx, r.periode_id);
  if (periode.ditutup && oleh.peran !== "admin") throw new RapotError("Periode ini sudah ditutup.", 403);
  // Indikator nonaktif tidak ikut ke rapot terbit.
  await tx`
    delete from nilai n using indikator i
    where n.rapot_id = ${rapotId} and i.id = n.indikator_id and not i.aktif`;
  const waktu = new Date().toISOString();
  const snap = await buatSnapshot(tx, rapotId, oleh.nama, waktu, null);
  if (snap.indikator.length === 0) throw new RapotError("Belum ada indikator aktif. Atur dulu di Pengaturan › Rapot.", 422);
  await tx`
    update rapot set status = 'terbit', snapshot = ${tx.json(snap as never)}, ttd_terbit = ${ttd},
      diterbitkan_pada = ${waktu}, diterbitkan_oleh = ${oleh.akunId}, diperbarui_setelah_terbit = null,
      dilihat_ortu_pada = null, versi = versi + 1, diubah_oleh = ${oleh.akunId}, diubah_pada = now()
    where id = ${rapotId}`;
  await catatLog(oleh.akunId, "rapot.terbit", { objek: "siswa", objekId: r.siswa_id, detail: { periode: periode.nama } }, tx);
  return snap;
}

export async function terbitkanRapot(rapotId: string, versi: unknown, oleh: SesiStaf): Promise<DetailRapot> {
  return sql().begin(async (tx) => {
    const ttd = await ttdPenerbit(tx, oleh.akunId);
    await terbitkanDalam(tx, rapotId, oleh, versi, ttd);
    return bacaDetail(tx, rapotId, oleh);
  });
}

// Terbitkan semua draf yang tidak kosong di satu periode (opsional satu sesi). Draf kosong dilewati dan dilaporkan.
export async function terbitMassal(
  periodeId: string,
  sesiId: string | null,
  oleh: SesiStaf,
): Promise<{ terbit: number; kosong: number }> {
  return sql().begin(async (tx) => {
    const ttd = await ttdPenerbit(tx, oleh.akunId);
    const periode = await ambilPeriode(tx, periodeId);
    if (periode.ditutup && oleh.peran !== "admin") throw new RapotError("Periode ini sudah ditutup.", 403);
    const daftar = await tx<{ id: string; terisi: boolean }[]>`
      select r.id,
        exists (select 1 from nilai n join indikator i on i.id = n.indikator_id
                where n.rapot_id = r.id and i.aktif and n.status <> 'belum_dinilai') as terisi
      from rapot r join siswa s on s.id = r.siswa_id
      where r.periode_id = ${periodeId} and r.status = 'draf' and (${sesiId}::text is null or s.sesi_id = ${sesiId})`;
    let terbit = 0;
    let kosong = 0;
    for (const d of daftar) {
      if (!d.terisi) {
        kosong += 1;
        continue;
      }
      await terbitkanDalam(tx, d.id, oleh, undefined, ttd);
      terbit += 1;
    }
    return { terbit, kosong };
  });
}

export async function tarikRapot(rapotId: string, alasan: unknown, oleh: SesiStaf): Promise<DetailRapot> {
  const a = typeof alasan === "string" ? alasan.replace(/\s+/g, " ").trim() : "";
  if (a.length < 3 || a.length > 200) throw new RapotError("Tulis alasan singkat (3–200 karakter).");
  return sql().begin(async (tx) => {
    const r = await kunciBaris(tx, rapotId);
    if (r.status !== "terbit") throw new RapotError("Hanya rapot yang sudah terbit yang bisa ditarik.", 409);
    const periode = await ambilPeriode(tx, r.periode_id);
    if (periode.ditutup && oleh.peran !== "admin") throw new RapotError("Periode ini sudah ditutup. Hanya Master yang bisa menarik.", 403);
    await tx`
      update rapot set status = 'draf', snapshot = null, ttd_terbit = null, diterbitkan_pada = null, diterbitkan_oleh = null,
        diperbarui_setelah_terbit = null, dilihat_ortu_pada = null, wa_dikirim_pada = null,
        versi = versi + 1, diubah_oleh = ${oleh.akunId}, diubah_pada = now()
      where id = ${rapotId}`;
    await catatLog(oleh.akunId, "rapot.tarik", { objek: "siswa", objekId: r.siswa_id, detail: { periode: periode.nama, alasan: a } }, tx);
    return bacaDetail(tx, rapotId, oleh);
  });
}

export async function lewatiRapot(rapotId: string, lewati: boolean, oleh: SesiStaf): Promise<DetailRapot> {
  return sql().begin(async (tx) => {
    const r = await kunciBaris(tx, rapotId);
    const periode = await ambilPeriode(tx, r.periode_id);
    if (periode.ditutup && oleh.peran !== "admin") throw new RapotError("Periode ini sudah ditutup.", 403);
    if (lewati && r.status !== "draf") throw new RapotError("Hanya draf yang bisa dilewati.", 409);
    if (!lewati && r.status !== "dilewati") throw new RapotError("Rapot ini tidak sedang dilewati.", 409);
    await tx`
      update rapot set status = ${lewati ? "dilewati" : "draf"}, versi = versi + 1, diubah_oleh = ${oleh.akunId}, diubah_pada = now()
      where id = ${rapotId}`;
    await catatLog(oleh.akunId, lewati ? "rapot.lewati" : "rapot.batal_lewati", {
      objek: "siswa",
      objekId: r.siswa_id,
      detail: { periode: periode.nama },
    }, tx);
    if (!lewati) await lengkapiNilaiDraf(tx, rapotId, r.siswa_id, periode.mulai, oleh.akunId);
    return bacaDetail(tx, rapotId, oleh);
  });
}

// Catat bahwa pemberitahuan WA sudah dikirim (UC-N01). Hanya untuk rapot terbit.
export async function catatWaRapot(rapotId: string, oleh: SesiStaf): Promise<DetailRapot> {
  return sql().begin(async (tx) => {
    const [r] = await tx<{ siswa_id: string; periode: string }[]>`
      update rapot r set wa_dikirim_pada = now() from periode p
      where r.id = ${rapotId} and r.status = 'terbit' and p.id = r.periode_id
      returning r.siswa_id, p.nama as periode`;
    if (!r) throw new RapotError("Rapot belum terbit.", 409);
    await catatLog(oleh.akunId, "rapot.wa", { objek: "siswa", objekId: r.siswa_id, detail: { periode: r.periode } }, tx);
    return bacaDetail(tx, rapotId, oleh);
  });
}

// Tanda tangan yang tersimpan saat rapot terbit (untuk tampilan staf). Null bila belum terbit.
export async function ttdRapot(rapotId: string): Promise<Buffer | null> {
  const [r] = await sql()<{ ttd_terbit: Buffer | null }[]>`select ttd_terbit from rapot where id = ${rapotId} and status = 'terbit'`;
  return r?.ttd_terbit ?? null;
}

export async function snapshotRapotStaf(rapotId: string): Promise<Snapshot | null> {
  const [r] = await sql()<{ snapshot: Snapshot | null }[]>`select snapshot from rapot where id = ${rapotId} and status = 'terbit'`;
  return r?.snapshot ?? null;
}

// ---------------------------------------------------------------------------------------------------------------
// Orang tua: hanya rapot terbit milik siswa di sesi (IDOR: id rapot lain → null → 404)
// ---------------------------------------------------------------------------------------------------------------

export type RingkasRapotOrtu = {
  id: string;
  periode: string;
  mulai: string;
  ringkas: Ringkas;
  catatanGuru: string;
  guru: string;
  diterbitkanPada: string;
  diperbaruiPada: string | null;
  baru: boolean;
};

export async function listRapotOrtu(siswaId: string): Promise<RingkasRapotOrtu[]> {
  const rows = await sql()<{ id: string; snapshot: Snapshot; mulai: string; dilihat_ortu_pada: Date | null }[]>`
    select r.id, r.snapshot, p.mulai::text as mulai, r.dilihat_ortu_pada
    from rapot r join periode p on p.id = r.periode_id
    where r.siswa_id = ${siswaId} and r.status = 'terbit' and r.snapshot is not null
    order by p.mulai desc`;
  return rows.map((r) => ({
    id: r.id,
    periode: r.snapshot.periode.nama,
    mulai: r.mulai,
    ringkas: r.snapshot.ringkas,
    catatanGuru: r.snapshot.catatan_guru,
    guru: r.snapshot.guru,
    diterbitkanPada: r.snapshot.diterbitkan_pada,
    diperbaruiPada: r.snapshot.diperbarui_pada ?? null,
    baru: r.dilihat_ortu_pada === null,
  }));
}

// Grafik dan linimasa (UC-M03) dari snapshot rapot terbit, urut dari periode paling awal.
export async function perkembanganSiswa(
  siswaId: string,
): Promise<{ grafik: TitikGrafik[]; linimasa: ItemLinimasa[]; terbaru: RingkasTerbaru | null }> {
  const rows = await sql()<{ snapshot: Snapshot }[]>`
    select r.snapshot from rapot r join periode p on p.id = r.periode_id
    where r.siswa_id = ${siswaId} and r.status = 'terbit' and r.snapshot is not null
    order by p.mulai`;
  const daftar = rows.map((r) => r.snapshot);
  return { grafik: titikGrafik(daftar), linimasa: linimasa(daftar), terbaru: ringkasTerbaru(daftar) };
}

export async function bacaRapotOrtu(rapotId: string, siswaId: string): Promise<Snapshot | null> {
  if (!/^[0-9a-f-]{36}$/i.test(rapotId)) return null;
  const [r] = await sql()<{ snapshot: Snapshot }[]>`
    update rapot set dilihat_ortu_pada = coalesce(dilihat_ortu_pada, now())
    where id = ${rapotId} and siswa_id = ${siswaId} and status = 'terbit' and snapshot is not null
    returning snapshot`;
  return r?.snapshot ?? null;
}

export async function ttdRapotOrtu(rapotId: string, siswaId: string): Promise<Buffer | null> {
  if (!/^[0-9a-f-]{36}$/i.test(rapotId)) return null;
  const [r] = await sql()<{ ttd_terbit: Buffer | null }[]>`
    select ttd_terbit from rapot where id = ${rapotId} and siswa_id = ${siswaId} and status = 'terbit'`;
  return r?.ttd_terbit ?? null;
}

// ---------------------------------------------------------------------------------------------------------------
// Grid satu sesi (UC-R02): baris anak aktif di sesi, kolom indikator aktif. Hanya draf (atau belum dimulai) yang
// bisa diisi dari grid; rapot terbit/dilewati tampil terkunci dan diubah lewat panel per anak.
// ---------------------------------------------------------------------------------------------------------------

export type KolomGrid = { id: string; judul: string; kelompok: string | null };
export type BarisGrid = {
  siswaId: string;
  namaAnak: string;
  rapotId: string | null;
  status: StatusRapot | null;
  versi: number | null;
  nilai: Record<string, StatusNilai>; // belum dimulai: berisi bawaan (Tercapai dari rapot terbit lalu)
  tercapaiLalu: string[]; // indikator yang Tercapai di rapot terbit lalu (untuk konfirmasi menurunkan)
  bolehUbah: boolean;
  alasanTerkunci: string | null;
};
export type DataGrid = { periode: { id: string; nama: string; ditutup: boolean }; kolom: KolomGrid[]; baris: BarisGrid[] };

export async function gridSesi(periodeId: string, sesiId: string, oleh: SesiStaf): Promise<DataGrid> {
  return sql().begin(async (tx) => {
    const periode = await ambilPeriode(tx, periodeId);
    const kolom = await tx<KolomGrid[]>`
      select id, judul, kelompok from indikator where aktif order by urutan, dibuat_pada`;
    const siswa = await tx<{ id: string; nama_anak: string; rapot_id: string | null; status: StatusRapot | null; versi: number | null }[]>`
      select s.id, s.nama_anak, r.id as rapot_id, r.status, r.versi
      from siswa s left join rapot r on r.siswa_id = s.id and r.periode_id = ${periodeId}
      where s.sesi_id = ${sesiId} and s.status = 'aktif'
      order by lower(s.nama_anak)`;
    const baris: BarisGrid[] = [];
    for (const s of siswa) {
      const lalu = await nilaiTerbitLalu(tx, s.id, periode.mulai);
      const tercapaiLalu = [...lalu].filter(([, v]) => v === "tercapai").map(([k]) => k);
      const nilai: Record<string, StatusNilai> = {};
      if (s.rapot_id) {
        const rows = await tx<{ indikator_id: string; status: StatusNilai }[]>`
          select indikator_id, status from nilai where rapot_id = ${s.rapot_id}`;
        for (const r of rows) nilai[r.indikator_id] = r.status;
      }
      for (const k of kolom) {
        if (!nilai[k.id]) nilai[k.id] = lalu.get(k.id) === "tercapai" ? "tercapai" : "belum_dinilai";
      }
      const status = s.status ?? "draf";
      let alasan = kunci(status, periode, oleh);
      if (!alasan && s.status === "terbit") alasan = "Sudah terbit. Ubah lewat panel per anak.";
      baris.push({
        siswaId: s.id,
        namaAnak: s.nama_anak,
        rapotId: s.rapot_id,
        status: s.status,
        versi: s.versi,
        nilai,
        tercapaiLalu,
        bolehUbah: alasan === null,
        alasanTerkunci: alasan,
      });
    }
    return { periode: { id: periode.id, nama: periode.nama, ditutup: periode.ditutup }, kolom, baris };
  });
}

export type HasilSimpanGrid = { tersimpan: number; gagal: { siswaId: string; namaAnak: string; pesan: string }[] };

// Simpan perubahan grid. Tiap anak disimpan sendiri-sendiri (draf dibuat bila belum ada); bila satu anak gagal
// (mis. diubah guru lain → versi bentrok), anak lain tetap tersimpan dan yang gagal dilaporkan.
export async function simpanGrid(periodeId: string, sesiId: string, perubahan: unknown, oleh: SesiStaf): Promise<HasilSimpanGrid> {
  if (!Array.isArray(perubahan) || perubahan.length === 0 || perubahan.length > 60) throw new RapotError("Data grid tidak valid.");
  const hasil: HasilSimpanGrid = { tersimpan: 0, gagal: [] };
  for (const p of perubahan as { siswaId?: unknown; versi?: unknown; nilai?: unknown }[]) {
    const siswaId = typeof p?.siswaId === "string" && /^[0-9a-f-]{36}$/i.test(p.siswaId) ? p.siswaId : null;
    if (!siswaId) throw new RapotError("Data grid tidak valid.");
    const n = p.nilai;
    if (typeof n !== "object" || n === null || Array.isArray(n) || !Object.values(n).every((v) => STATUS_NILAI.includes(v as StatusNilai))) {
      throw new RapotError("Status nilai tidak valid.");
    }
    const [s] = await sql()<{ nama_anak: string; sesi_id: string; status: string }[]>`
      select nama_anak, sesi_id, status from siswa where id = ${siswaId}`;
    if (!s || s.sesi_id !== sesiId || s.status !== "aktif") {
      hasil.gagal.push({ siswaId, namaAnak: s?.nama_anak ?? "-", pesan: "Anak ini tidak lagi aktif di sesi ini." });
      continue;
    }
    try {
      let versi = p.versi;
      if (versi === null || versi === undefined) {
        // Belum dimulai di layar guru. Bila ternyata guru lain sudah membuat draf, anggap bentrok supaya tidak menimpa.
        const [ada] = await sql()`select 1 from rapot where siswa_id = ${siswaId} and periode_id = ${periodeId}`;
        if (ada) throw new RapotError("Rapot anak ini baru dibuat pengguna lain. Muat ulang grid.", 409);
        versi = (await bukaRapot(siswaId, periodeId, oleh)).versi;
      }
      const [r] = await sql()<{ id: string; status: StatusRapot }[]>`
        select id, status from rapot where siswa_id = ${siswaId} and periode_id = ${periodeId}`;
      if (!r) throw new RapotError("Rapot tidak ditemukan.", 404);
      if (r.status !== "draf") throw new RapotError("Rapot sudah terbit atau dilewati. Ubah lewat panel per anak.", 409);
      await simpanRapot(r.id, { versi, nilai: p.nilai }, oleh);
      hasil.tersimpan += 1;
    } catch (e) {
      if (e instanceof RapotError && e.status < 500) hasil.gagal.push({ siswaId, namaAnak: s.nama_anak, pesan: e.message });
      else throw e;
    }
  }
  return hasil;
}

// Snapshot semua rapot terbit satu sesi di satu periode, urut nama (cetak massal, UC-R10 Could).
export async function snapshotSesi(periodeId: string, sesiId: string): Promise<{ id: string; snapshot: Snapshot }[]> {
  return sql()<{ id: string; snapshot: Snapshot }[]>`
    select r.id, r.snapshot from rapot r join siswa s on s.id = r.siswa_id
    where r.periode_id = ${periodeId} and s.sesi_id = ${sesiId} and r.status = 'terbit' and r.snapshot is not null
    order by lower(s.nama_anak)`;
}
