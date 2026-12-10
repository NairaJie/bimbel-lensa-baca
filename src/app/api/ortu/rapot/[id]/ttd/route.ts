import { NextResponse } from "next/server";
import { kirimPng, responsGalat } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { ttdRapotOrtu } from "@/lib/rapotStore";

// Tanda tangan guru pada rapot milik anak di sesi (UC-M05).
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const png = await ttdRapotOrtu((await ctx.params).id, cek.sesi.siswaId);
    if (!png) return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
    return kirimPng(png);
  } catch (e) {
    return responsGalat(e, "membaca tanda tangan");
  }
}
