import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { hitungMenungguGuru } from "@/lib/konsultasiStore";
import { ringkasanRapot } from "@/lib/ringkasanStore";
import { hitungSppMenunggu } from "@/lib/sppStore";

// Angka ringkasan dasbor (siswa, rapot, kelulusan, akun orang tua). Guru dan Master.
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const [ringkasan, konsultasiMenunggu, sppMenunggu] = await Promise.all([
      ringkasanRapot(),
      hitungMenungguGuru(cek.sesi),
      hitungSppMenunggu(cek.sesi),
    ]);
    return NextResponse.json({ ringkasan, konsultasiMenunggu, sppMenunggu }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "memuat ringkasan");
  }
}
