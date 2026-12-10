import { NextResponse } from "next/server";
import { kirimPng, responsGalat, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { ttdSertifikat } from "@/lib/sertifikatStore";

// Salinan tanda tangan penerbit sertifikat.
type Ctx = { params: Promise<{ siswaId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const png = await ttdSertifikat(wajibUuid((await ctx.params).siswaId));
    if (!png) return NextResponse.json({ error: "Tidak ada tanda tangan." }, { status: 404 });
    return kirimPng(png);
  } catch (e) {
    return responsGalat(e, "membaca tanda tangan sertifikat");
  }
}
