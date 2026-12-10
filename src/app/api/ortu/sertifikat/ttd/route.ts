import { NextResponse } from "next/server";
import { kirimPng, responsGalat } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { ttdSertifikat } from "@/lib/sertifikatStore";

// Tanda tangan pada sertifikat anak milik akun.
export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const png = await ttdSertifikat(cek.sesi.siswaId);
    if (!png) return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    return kirimPng(png);
  } catch (e) {
    return responsGalat(e, "membaca tanda tangan");
  }
}
