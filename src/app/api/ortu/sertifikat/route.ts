import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { dataSertifikat } from "@/lib/sertifikatStore";

// Sertifikat anak milik akun (UC-M04, M05). siswaId selalu dari sesi, tidak dari URL.
export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const data = await dataSertifikat(cek.sesi.siswaId);
    if (!data) return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ sertifikat: data }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca sertifikat");
  }
}
