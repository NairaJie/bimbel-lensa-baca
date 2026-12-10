import { NextResponse } from "next/server";
import { GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { snapshotSesi } from "@/lib/rapotStore";

// Data cetak massal rapot terbit satu sesi. ?periode=<id>&sesi=<id>. Guru dan Master.
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const q = new URL(request.url).searchParams;
    const sesi = q.get("sesi");
    if (!sesi || sesi.length > 80) throw new GalatPermintaan("Pilih sesi dulu.");
    const items = await snapshotSesi(wajibUuid(q.get("periode"), "Periode tidak ditemukan."), sesi);
    return NextResponse.json({ items }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "menyiapkan cetak rapot");
  }
}
