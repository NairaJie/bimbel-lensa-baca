import { NextResponse } from "next/server";
import { kirimPng, responsGalat, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { ttdRapot } from "@/lib/rapotStore";

// Tanda tangan yang tersimpan saat rapot terbit (salinan, bukan tanda tangan guru saat ini).
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const png = await ttdRapot(wajibUuid((await ctx.params).id));
    if (!png) return NextResponse.json({ error: "Tidak ada tanda tangan." }, { status: 404 });
    return kirimPng(png);
  } catch (e) {
    return responsGalat(e, "membaca tanda tangan rapot");
  }
}
