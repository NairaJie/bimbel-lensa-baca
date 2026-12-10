import { sql } from "@/lib/db";
import type { ItemLinimasa, TitikGrafik } from "@/lib/perkembangan";
import { listRapotOrtu, perkembanganSiswa, type RingkasRapotOrtu } from "@/lib/rapotStore";
import { sertifikatOrtu, type RingkasSertifikat } from "@/lib/sertifikatStore";
import { bangunJadwal, cariSesiDiJadwal } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";

// Data untuk orang tua. Selalu memakai siswaId dari SESI (bukan dari klien) dan hanya mengembalikan data minimal:
// tanpa nomor HP, alamat, catatan admin, atau data anak lain (RAPOT_SPEC bagian 3 dan 10).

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
  sertifikat: RingkasSertifikat | null;
};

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
  };
}
