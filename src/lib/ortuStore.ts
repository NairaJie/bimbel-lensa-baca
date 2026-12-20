import { sql } from "@/lib/db";
import type { ItemLinimasa, RingkasTerbaru, TitikGrafik } from "@/lib/perkembangan";
import { listRapotOrtu, perkembanganSiswa, type RingkasRapotOrtu } from "@/lib/rapotStore";
import { sertifikatOrtu, type RingkasSertifikat } from "@/lib/sertifikatStore";
import { bangunJadwal, cariSesiDiJadwal } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";

// Data untuk orang tua. Selalu memakai siswaId dari SESI (bukan dari klien) dan hanya mengembalikan data minimal:
// tanpa nomor HP, alamat, catatan admin/izin internal, atau data anak lain (RAPOT_SPEC bagian 3 dan 10).

export type CatatanAbsensiOrtu = {
  tanggal: string;
  status: "hadir" | "tidak_hadir" | "izin";
  catatan: string | null;
};

export type RingkasAbsensiOrtu = {
  hadir: number;
  tidakHadir: number;
  izin: number;
  total: number;
  persenHadir: number | null;
  riwayat: CatatanAbsensiOrtu[];
};

export type BerandaOrtu = {
  namaAnak: string;
  namaPanggilan: string;
  status: "aktif" | "nonaktif" | "lulus" | "keluar";
  kelas: string | null;
  pengajar: string | null;
  jam: string | null;
  tanggalMasuk: string;
  aksesSampai: string | null;
  sisaHariAkses: number | null;
  rapot: RingkasRapotOrtu[]; // rapot terbit saja, terbaru dulu
  grafik: TitikGrafik[];
  linimasa: ItemLinimasa[];
  terbaru: RingkasTerbaru | null; // capaian per aspek dan status kemampuan di rapot terbit terakhir
  sertifikat: RingkasSertifikat | null;
  absensi: RingkasAbsensiOrtu;
};

async function bacaAbsensiOrtu(siswaId: string): Promise<RingkasAbsensiOrtu> {
  try {
    const rows = await sql()<CatatanAbsensiOrtu[]>`
      select tanggal::text as tanggal, status, case when status = 'izin' then catatan else null end as catatan
      from absensi
      where siswa_id = ${siswaId}
      order by tanggal desc
      limit 366`;
    let hadir = 0;
    let tidakHadir = 0;
    let izin = 0;
    for (const r of rows) {
      if (r.status === "hadir") hadir += 1;
      else if (r.status === "tidak_hadir") tidakHadir += 1;
      else if (r.status === "izin") izin += 1;
    }
    const total = rows.length;
    return {
      hadir,
      tidakHadir,
      izin,
      total,
      persenHadir: total > 0 ? Math.round((hadir / total) * 100) : null,
      riwayat: rows,
    };
  } catch {
    return { hadir: 0, tidakHadir: 0, izin: 0, total: 0, persenHadir: null, riwayat: [] };
  }
}

export async function ambilBerandaOrtu(siswaId: string): Promise<BerandaOrtu | null> {
  const [s] = await sql()<
    { nama_anak: string; status: BerandaOrtu["status"]; sesi_id: string; tanggal_masuk: string; akses_sampai: string | null; sisa: number | null }[]
  >`
    select nama_anak, status, sesi_id, tanggal_masuk::text as tanggal_masuk, akses_sampai::text as akses_sampai,
      case when akses_sampai is null then null else (akses_sampai - (now() at time zone 'Asia/Jakarta')::date) end as sisa
    from siswa where id = ${siswaId}`;
  if (!s) return null;
  let kelas: string | null = null;
  let pengajar: string | null = null;
  let jam: string | null = null;
  if (s.status === "aktif") {
    const sesi = cariSesiDiJadwal(bangunJadwal(await getJadwalConfig()).jadwal, s.sesi_id);
    if (sesi) {
      kelas = sesi.kelas;
      pengajar = sesi.pengajar;
      jam = `${sesi.mulai}–${sesi.selesai}`;
    }
  }
  return {
    namaAnak: s.nama_anak,
    namaPanggilan: s.nama_anak.trim().split(/\s+/)[0] ?? s.nama_anak,
    status: s.status,
    kelas,
    pengajar,
    jam,
    tanggalMasuk: s.tanggal_masuk,
    aksesSampai: s.akses_sampai,
    sisaHariAkses: s.sisa,
    rapot: await listRapotOrtu(siswaId),
    ...(await perkembanganSiswa(siswaId)),
    sertifikat: await sertifikatOrtu(siswaId),
    absensi: await bacaAbsensiOrtu(siswaId),
  };
}
