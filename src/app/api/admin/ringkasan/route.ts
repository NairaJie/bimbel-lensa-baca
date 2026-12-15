import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { hitungMenungguGuru } from "@/lib/konsultasiStore";
import { ringkasanRapot } from "@/lib/ringkasanStore";

// Angka ringkasan dasbor (siswa, rapot, kelulusan, akun orang tua). Guru dan Master.
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const [ringkasan, konsultasiMenunggu] = await Promise.all([ringkasanRapot(), hitungMenungguGuru(cek.sesi)]);
    return NextResponse.json({ ringkasan, konsultasiMenunggu }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "memuat ringkasan");
  }
}
