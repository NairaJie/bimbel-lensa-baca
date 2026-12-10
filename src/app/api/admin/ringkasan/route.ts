import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { ringkasanRapot } from "@/lib/ringkasanStore";

// Angka ringkasan dasbor (siswa, rapot, kelulusan, akun orang tua). Guru dan Master.
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json({ ringkasan: await ringkasanRapot() }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "memuat ringkasan");
  }
}
