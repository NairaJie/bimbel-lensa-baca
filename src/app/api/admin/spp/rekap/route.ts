import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { rekapSpp } from "@/lib/sppStore";

// Rekap SPP per anak per bulan (UC-B09), Master saja. ?dari=YYYY-MM&sampai=YYYY-MM
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const p = new URL(request.url).searchParams;
    return NextResponse.json(await rekapSpp(p.get("dari"), p.get("sampai")), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca rekap SPP");
  }
}
