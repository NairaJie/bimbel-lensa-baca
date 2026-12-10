import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { bacaRapotOrtu } from "@/lib/rapotStore";

// Rapot untuk orang tua (UC-M02). Hanya rapot terbit milik anak di sesi; selain itu 404 (UC-M05, uji IDOR).
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const snapshot = await bacaRapotOrtu((await ctx.params).id, cek.sesi.siswaId);
    if (!snapshot) return NextResponse.json({ error: "Rapot tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ snapshot }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca rapot");
  }
}
