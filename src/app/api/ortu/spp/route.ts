import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { dataSppOrtu } from "@/lib/sppStore";

// SPP anak sendiri (UC-B). Anak selalu diambil dari sesi, tidak dari klien.
export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json(await dataSppOrtu(cek.sesi.siswaId), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca SPP");
  }
}
