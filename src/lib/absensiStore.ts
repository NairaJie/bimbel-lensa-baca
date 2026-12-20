import { hariIniWib, RENTANG_REKAP, type RentangRekap } from "@/lib/absensiTanggal";
import { type SesiStaf } from "@/lib/auth";
import { sql } from "@/lib/db";
import { catatLog } from "@/lib/logStore";
import { hariKerja, sekarangWib } from "@/lib/konsultasi";
import { bacaJadwalConfig } from "@/lib/slotStore";

export const STATUS_ABSENSI = ["hadir", "tidak_hadir", "izin"] as const;
export type StatusAbsensi = (typeof STATUS_ABSENSI)[number];
export { RENTANG_REKAP, type RentangRekap };

export const LABEL_ABSENSI: Record<StatusAbsensi, string> = {
  hadir: "Hadir",
  tidak_hadir: "Tidak Hadir",
  izin: "Izin",
};

export class AbsensiError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.name = "AbsensiError";
    this.status = status;
  }
}

export type BarisAbsensi = {
  siswaId: string;
  namaAnak: string;
  sesiId: string;
  status: StatusAbsensi | "";
  catatan: string;
  diubahPada: string | null;
};

export type DataAbsensi = {
  tanggal: string;
  pengajar: string | null;
  daftarPengajar: string[];
  terkunciPengajar: boolean;
  items: BarisAbsensi[];
  tanggalTercatat: string[];
};

export type DetailIzin = {
  tanggal: string;
  catatan: string | null;
};

export type DetailAbsensiSiswa = {
  tanggal: string;
  status: StatusAbsensi;
  catatan: string | null;
};

export type BarisRekapAbsensi = {
  siswaId: string;
  namaAnak: string;
  sesiId: string;
  hadir: number;
  tidakHadir: number;
  izin: number;
  total: number;
  persenHadir: number | null;
  detailIzin: DetailIzin[];
  riwayat: DetailAbsensiSiswa[];
};

export type DataRekapAbsensi = {
  rentang: RentangRekap;
  acuan: string;
  mulai: string;
  selesai: string;
  labelPeriode: string;
  pengajar: string | null;
  daftarPengajar: string[];
  terkunciPengajar: boolean;
  items: BarisRekapAbsensi[];
};

const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const POLA_TGL = /^\d{4}-\d{2}-\d{2}$/;

export function tanggalWibHariIni(): string {
  return hariIniWib();
}

function cekTanggal(t: unknown): string {
  if (t === undefined || t === null || t === "") return tanggalWibHariIni();
  if (typeof t !== "string" || !POLA_TGL.test(t)) throw new AbsensiError("Format tanggal tidak valid.");
  const d = new Date(`${t}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== t) throw new AbsensiError("Tanggal tidak valid.");
  return t;
}

function cekPengajar(
  daftarPengajar: string[],
  pengajarDiminta: unknown,
  oleh: SesiStaf,
): { pengajar: string | null; terkunci: boolean } {
  if (oleh.peran === "guru") {
    const nama = oleh.namaPengajar?.trim() || null;
    if (!nama) return { pengajar: null, terkunci: true };
    if (typeof pengajarDiminta === "string" && pengajarDiminta.trim() && pengajarDiminta.trim() !== nama) {
      throw new AbsensiError("Guru hanya dapat mengakses absensi kelasnya sendiri.", 403);
    }
    return { pengajar: nama, terkunci: true };
  }
  const diminta = typeof pengajarDiminta === "string" ? pengajarDiminta.trim() : "";
  if (diminta) {
    if (!daftarPengajar.includes(diminta)) throw new AbsensiError("Pengajar tidak ditemukan di jadwal.", 404);
    return { pengajar: diminta, terkunci: false };
  }
  return { pengajar: daftarPengajar[0] ?? null, terkunci: false };
}

export async function ambilAbsensi(
  tanggalMentah: unknown,
  pengajarMentah: unknown,
  oleh: SesiStaf,
): Promise<DataAbsensi> {
  const tanggal = cekTanggal(tanggalMentah);
  const config = await bacaJadwalConfig();
  const { pengajar, terkunci } = cekPengajar(config.pengajar, pengajarMentah, oleh);
  const daftarPengajar = terkunci ? (pengajar ? [pengajar] : []) : config.pengajar;

  if (!pengajar) {
    return {
      tanggal,
      pengajar: null,
      daftarPengajar,
      terkunciPengajar: terkunci,
      items: [],
      tanggalTercatat: [],
    };
  }

  const sesiGuru = config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai));
  const sesiIds = sesiGuru.map((s) => s.id);
  if (sesiIds.length === 0) {
    return {
      tanggal,
      pengajar,
      daftarPengajar,
      terkunciPengajar: terkunci,
      items: [],
      tanggalTercatat: [],
    };
  }

  const urutanSesi = new Map(sesiIds.map((id, idx) => [id, idx]));
  const rows = await sql()<
    {
      siswa_id: string;
      nama_anak: string;
      sesi_id: string;
      status: StatusAbsensi | null;
      catatan: string | null;
      diubah_pada: Date | null;
      dibuat_pada: Date | null;
    }[]
  >`
    select s.id as siswa_id, s.nama_anak, s.sesi_id, a.status, a.catatan, a.diubah_pada, a.dibuat_pada
    from siswa s
    left join absensi a on a.siswa_id = s.id and a.tanggal = ${tanggal}::date
    where s.status = 'aktif' and s.sesi_id = any(${sesiIds})
    order by lower(s.nama_anak)`;

  const items: BarisAbsensi[] = rows
    .sort((a, b) => (urutanSesi.get(a.sesi_id) ?? 99) - (urutanSesi.get(b.sesi_id) ?? 99) || a.nama_anak.localeCompare(b.nama_anak, "id"))
    .map((r) => {
      const waktu = r.diubah_pada ?? r.dibuat_pada;
      return {
        siswaId: r.siswa_id,
        namaAnak: r.nama_anak,
        sesiId: r.sesi_id,
        status: r.status ?? "",
        catatan: r.catatan ?? "",
        diubahPada: waktu ? new Date(waktu).toISOString() : null,
      };
    });

  const tglRows = await sql()<{ tgl: string }[]>`
    select distinct tanggal::text as tgl
    from absensi
    where sesi_id = any(${sesiIds})
    order by tgl desc
    limit 15`;

  return {
    tanggal,
    pengajar,
    daftarPengajar,
    terkunciPengajar: terkunci,
    items,
    tanggalTercatat: tglRows.map((r) => r.tgl),
  };
}

export async function simpanAbsensi(
  input: { tanggal: unknown; pengajar?: unknown; entri: unknown },
  oleh: SesiStaf,
): Promise<DataAbsensi> {
  const tanggal = cekTanggal(input.tanggal);
  if (!Array.isArray(input.entri) || input.entri.length === 0 || input.entri.length > 100) {
    throw new AbsensiError("Data absensi tidak valid.");
  }

  const entriValid: { siswaId: string; status: StatusAbsensi | ""; catatan: string | null }[] = [];
  for (const item of input.entri as { siswaId?: unknown; status?: unknown; catatan?: unknown }[]) {
    const siswaId = typeof item?.siswaId === "string" && POLA_UUID.test(item.siswaId) ? item.siswaId : null;
    if (!siswaId) throw new AbsensiError("Data siswa tidak valid.");
    const status = item?.status === "" || item?.status === null || item?.status === undefined ? "" : item.status;
    if (status !== "" && !STATUS_ABSENSI.includes(status as StatusAbsensi)) {
      throw new AbsensiError("Status absensi harus Hadir, Tidak Hadir, atau Izin.");
    }
    const catatanMentah = typeof item?.catatan === "string" ? item.catatan.replace(/\s+/g, " ").trim() : "";
    if (catatanMentah.length > 200) throw new AbsensiError("Catatan absensi maksimal 200 karakter.");
    entriValid.push({ siswaId, status: status as StatusAbsensi | "", catatan: status === "izin" ? (catatanMentah || null) : null });
  }

  let pengajarAktif: string | null = null;
  await sql().begin(async (tx) => {
    const config = await bacaJadwalConfig(tx);
    const { pengajar } = cekPengajar(config.pengajar, input.pengajar, oleh);
    if (!pengajar) throw new AbsensiError("Akun guru belum ditautkan ke nama pengajar.", 403);
    pengajarAktif = pengajar;

    const sesiIds = config.sesi.filter((s) => s.pengajar === pengajar).map((s) => s.id);
    if (sesiIds.length === 0) throw new AbsensiError("Pengajar ini belum memiliki sesi aktif.", 404);

    const siswaIds = entriValid.map((e) => e.siswaId);
    const siswaDb = await tx<{ id: string; sesi_id: string }[]>`
      select id, sesi_id from siswa
      where id = any(${siswaIds}) and status = 'aktif' and sesi_id = any(${sesiIds})`;
    const sesiPerSiswa = new Map(siswaDb.map((s) => [s.id, s.sesi_id]));

    let tersimpan = 0;
    for (const e of entriValid) {
      const sesiId = sesiPerSiswa.get(e.siswaId);
      if (!sesiId) {
        throw new AbsensiError("Ada siswa yang bukan bagian dari kelas pengajar ini atau sudah tidak aktif.", 403);
      }
      if (e.status === "") {
        await tx`delete from absensi where siswa_id = ${e.siswaId} and tanggal = ${tanggal}::date`;
      } else {
        await tx`
          insert into absensi (siswa_id, sesi_id, tanggal, status, catatan, dicatat_oleh)
          values (${e.siswaId}, ${sesiId}, ${tanggal}::date, ${e.status}, ${e.catatan}, ${oleh.akunId})
          on conflict (siswa_id, tanggal) do update set
            sesi_id = excluded.sesi_id,
            status = excluded.status,
            catatan = excluded.catatan,
            dicatat_oleh = excluded.dicatat_oleh,
            diubah_pada = now()`;
        tersimpan += 1;
      }
    }

    await catatLog(
      oleh.akunId,
      "absensi.simpan",
      { detail: { tanggal, pengajar, jumlah: tersimpan } },
      tx,
    );
  });

  return ambilAbsensi(tanggal, pengajarAktif, oleh);
}

function formatTglSingkat(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

function hitungRentangRekap(
  rentang: RentangRekap,
  acuanMentah: unknown,
  mulaiMentah?: unknown,
  selesaiMentah?: unknown,
): { acuan: string; mulai: string; selesai: string; labelPeriode: string } {
  const hariIni = tanggalWibHariIni();

  if (rentang === "kustom") {
    const mulai = cekTanggal(mulaiMentah);
    const selesai = cekTanggal(selesaiMentah);
    if (mulai > selesai) {
      throw new AbsensiError("Tanggal mulai harus lebih awal atau sama dengan tanggal selesai.");
    }
    const labelPeriode =
      mulai === selesai ? formatTglSingkat(mulai) : `${formatTglSingkat(mulai)} – ${formatTglSingkat(selesai)}`;
    return { acuan: `${mulai}_${selesai}`, mulai, selesai, labelPeriode };
  }

  if (rentang === "minggu") {
    if (typeof mulaiMentah === "string" && mulaiMentah && typeof selesaiMentah === "string" && selesaiMentah) {
      const mulai = cekTanggal(mulaiMentah);
      const selesai = cekTanggal(selesaiMentah);
      if (mulai > selesai) {
        throw new AbsensiError("Tanggal mulai harus lebih awal atau sama dengan tanggal selesai.");
      }
      const [my, mm, md] = mulai.split("-").map(Number);
      const labelMulai = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(
        new Date(Date.UTC(my, mm - 1, md)),
      );
      return { acuan: `${mulai}_${selesai}`, mulai, selesai, labelPeriode: `${labelMulai} – ${formatTglSingkat(selesai)}` };
    }
    const tgl = cekTanggal(acuanMentah);
    const [y, m, d] = tgl.split("-").map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const hari = dt.getUTCDay(); // 0=Min .. 6=Sab
    const geserSenin = hari === 0 ? -6 : 1 - hari;
    const senin = new Date(Date.UTC(y, m - 1, d + geserSenin));
    const minggu = new Date(Date.UTC(senin.getUTCFullYear(), senin.getUTCMonth(), senin.getUTCDate() + 6));
    const mulai = senin.toISOString().slice(0, 10);
    const selesai = minggu.toISOString().slice(0, 10);
    const labelMulai = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(senin);
    return { acuan: tgl, mulai, selesai, labelPeriode: `${labelMulai} – ${formatTglSingkat(selesai)}` };
  }

  const mentah = typeof acuanMentah === "string" && acuanMentah.trim() ? acuanMentah.trim() : hariIni.slice(0, 7);
  const cocokan = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(mentah);
  if (!cocokan) throw new AbsensiError("Format bulan tidak valid (YYYY-MM).");
  const y = Number(cocokan[1]);
  const m = Number(cocokan[2]);
  if (y < 2000 || y > 2100 || m < 1 || m > 12) throw new AbsensiError("Bulan tidak valid.");
  const mm = String(m).padStart(2, "0");
  const mulai = `${y}-${mm}-01`;
  const selesai = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  const labelPeriode = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, 1)),
  );
  return { acuan: `${y}-${mm}`, mulai, selesai, labelPeriode };
}

export async function ambilRekapAbsensi(
  opsi: { rentang: unknown; acuan: unknown; mulai?: unknown; selesai?: unknown; pengajar: unknown },
  oleh: SesiStaf,
): Promise<DataRekapAbsensi> {
  const rentangMentah = typeof opsi.rentang === "string" ? opsi.rentang : "minggu";
  if (!RENTANG_REKAP.includes(rentangMentah as RentangRekap)) {
    throw new AbsensiError("Rentang rekap harus minggu, bulan, atau kustom.");
  }
  const rentang = rentangMentah as RentangRekap;
  const { acuan, mulai, selesai, labelPeriode } = hitungRentangRekap(rentang, opsi.acuan, opsi.mulai, opsi.selesai);

  const config = await bacaJadwalConfig();
  const { pengajar, terkunci } = cekPengajar(config.pengajar, opsi.pengajar, oleh);
  const daftarPengajar = terkunci ? (pengajar ? [pengajar] : []) : config.pengajar;

  if (!pengajar) {
    return {
      rentang,
      acuan,
      mulai,
      selesai,
      labelPeriode,
      pengajar: null,
      daftarPengajar,
      terkunciPengajar: terkunci,
      items: [],
    };
  }

  const sesiGuru = config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai));
  const sesiIds = sesiGuru.map((s) => s.id);
  if (sesiIds.length === 0) {
    return {
      rentang,
      acuan,
      mulai,
      selesai,
      labelPeriode,
      pengajar,
      daftarPengajar,
      terkunciPengajar: terkunci,
      items: [],
    };
  }

  const urutanSesi = new Map(sesiIds.map((id, idx) => [id, idx]));

  const siswaRows = await sql()<{ id: string; nama_anak: string; sesi_id: string }[]>`
    select s.id, s.nama_anak, s.sesi_id
    from siswa s
    where (s.status = 'aktif' and s.sesi_id = any(${sesiIds}))
       or exists (
         select 1 from absensi a
         where a.siswa_id = s.id and a.sesi_id = any(${sesiIds}) and a.tanggal between ${mulai}::date and ${selesai}::date
       )
    order by lower(s.nama_anak)`;

  const absRows = await sql()<
    { siswa_id: string; tanggal: string; status: StatusAbsensi; catatan: string | null }[]
  >`
    select siswa_id, tanggal::text as tanggal, status, catatan
    from absensi
    where sesi_id = any(${sesiIds}) and tanggal between ${mulai}::date and ${selesai}::date
    order by tanggal asc`;

  const rekapPerSiswa = new Map<
    string,
    { hadir: number; tidakHadir: number; izin: number; detailIzin: DetailIzin[]; riwayat: DetailAbsensiSiswa[] }
  >();
  for (const r of absRows) {
    let agg = rekapPerSiswa.get(r.siswa_id);
    if (!agg) {
      agg = { hadir: 0, tidakHadir: 0, izin: 0, detailIzin: [], riwayat: [] };
      rekapPerSiswa.set(r.siswa_id, agg);
    }
    agg.riwayat.push({ tanggal: r.tanggal, status: r.status, catatan: r.catatan });
    if (r.status === "hadir") agg.hadir += 1;
    else if (r.status === "tidak_hadir") agg.tidakHadir += 1;
    else if (r.status === "izin") {
      agg.izin += 1;
      agg.detailIzin.push({ tanggal: r.tanggal, catatan: r.catatan });
    }
  }

  const items: BarisRekapAbsensi[] = siswaRows
    .sort((a, b) => (urutanSesi.get(a.sesi_id) ?? 99) - (urutanSesi.get(b.sesi_id) ?? 99) || a.nama_anak.localeCompare(b.nama_anak, "id"))
    .map((s) => {
      const agg = rekapPerSiswa.get(s.id) ?? { hadir: 0, tidakHadir: 0, izin: 0, detailIzin: [], riwayat: [] };
      const total = agg.hadir + agg.tidakHadir + agg.izin;
      return {
        siswaId: s.id,
        namaAnak: s.nama_anak,
        sesiId: s.sesi_id,
        hadir: agg.hadir,
        tidakHadir: agg.tidakHadir,
        izin: agg.izin,
        total,
        persenHadir: total > 0 ? Math.round((agg.hadir / total) * 100) : null,
        detailIzin: agg.detailIzin,
        riwayat: agg.riwayat,
      };
    });

  return {
    rentang,
    acuan,
    mulai,
    selesai,
    labelPeriode,
    pengajar,
    daftarPengajar,
    terkunciPengajar: terkunci,
    items,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Beranda: absensi hari ini per sesi
// ---------------------------------------------------------------------------------------------------------------

export type SesiHariIni = {
  sesiId: string;
  pengajar: string;
  kelas: string;
  mulai: string;
  selesai: string;
  jumlahAnak: number;
  tercatat: number; // anak aktif yang sudah punya catatan hari ini
  hadir: number;
  tidakHadir: number;
  izin: number;
  sudahMulai: boolean; // jam mulai sudah lewat (WIB)
};
export type AbsensiHariIni = { tanggal: string; hariKerja: boolean; sesi: SesiHariIni[] };

// Guru hanya melihat sesi kelasnya sendiri; Master semua sesi. Sesi tanpa anak aktif tidak ditampilkan.
export async function absensiHariIni(oleh: SesiStaf): Promise<AbsensiHariIni> {
  const { tanggal, jam } = sekarangWib();
  const config = await bacaJadwalConfig();
  const pengajarGuru = oleh.peran === "guru" ? oleh.namaPengajar?.trim() || null : undefined;
  const sesiBoleh = config.sesi
    .filter((s) => pengajarGuru === undefined || s.pengajar === pengajarGuru)
    .sort((a, b) => a.mulai.localeCompare(b.mulai) || a.pengajar.localeCompare(b.pengajar, "id"));
  const ids = sesiBoleh.map((s) => s.id);
  if (ids.length === 0) return { tanggal, hariKerja: hariKerja(tanggal), sesi: [] };

  const rows = await sql()<{ sesi_id: string; anak: number; tercatat: number; hadir: number; tidak_hadir: number; izin: number }[]>`
    select s.sesi_id, count(*)::int as anak, count(a.status)::int as tercatat,
      count(*) filter (where a.status = 'hadir')::int as hadir,
      count(*) filter (where a.status = 'tidak_hadir')::int as tidak_hadir,
      count(*) filter (where a.status = 'izin')::int as izin
    from siswa s
    left join absensi a on a.siswa_id = s.id and a.tanggal = ${tanggal}::date
    where s.status = 'aktif' and s.sesi_id = any(${ids})
    group by s.sesi_id`;
  const per = new Map(rows.map((r) => [r.sesi_id, r]));

  const sesi: SesiHariIni[] = [];
  for (const s of sesiBoleh) {
    const r = per.get(s.id);
    if (!r) continue;
    sesi.push({
      sesiId: s.id,
      pengajar: s.pengajar,
      kelas: s.kelas,
      mulai: s.mulai,
      selesai: s.selesai,
      jumlahAnak: Number(r.anak),
      tercatat: Number(r.tercatat),
      hadir: Number(r.hadir),
      tidakHadir: Number(r.tidak_hadir),
      izin: Number(r.izin),
      sudahMulai: s.mulai <= jam,
    });
  }
  return { tanggal, hariKerja: hariKerja(tanggal), sesi };
}
