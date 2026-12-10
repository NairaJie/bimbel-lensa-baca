import { NextResponse } from "next/server";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { listLog } from "@/lib/logStore";

// Log aktivitas (UC-A08), admin saja. ?sebelum=<id>&aksi=<awalan>
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const url = new URL(request.url);
    const sebelum = Number(url.searchParams.get("sebelum"));
    const items = await listLog({
      sebelumId: Number.isInteger(sebelum) && sebelum > 0 ? sebelum : undefined,
      aksi: url.searchParams.get("aksi") ?? undefined,
    });
    return NextResponse.json({ items }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca log");
  }
}
