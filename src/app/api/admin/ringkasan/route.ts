import { NextResponse } from "next/server";
import { absensiHariIni } from "@/lib/absensiStore";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { hitungMenungguGuru, konsultasiTerjadwal } from "@/lib/konsultasiStore";
import { ringkasanRapot } from "@/lib/ringkasanStore";
import { hitungSppMenunggu, ringkasSppBulanIni } from "@/lib/sppStore";

// Angka Beranda dasbor: siswa, rapot, kelulusan, akun orang tua, absensi hari ini, konsultasi minggu ini, SPP bulan ini.
// Guru dan Master. Absensi dan konsultasi guru hanya kelasnya sendiri; SPP hanya Master (guru mendapat null / 0).
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const [ringkasan, konsultasiMenunggu, sppMenunggu, absensi, konsultasi, spp] = await Promise.all([
      ringkasanRapot(),
      hitungMenungguGuru(cek.sesi),
      hitungSppMenunggu(cek.sesi),
      absensiHariIni(cek.sesi),
      konsultasiTerjadwal(cek.sesi),
      ringkasSppBulanIni(cek.sesi),
    ]);
    return NextResponse.json({ ringkasan, konsultasiMenunggu, sppMenunggu, absensi, konsultasi, spp }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "memuat ringkasan");
  }
}
