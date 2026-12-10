import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { gridSesi, simpanGrid } from "@/lib/rapotStore";

// Grid penilaian satu sesi (UC-R02). Guru dan Master.
function sesiDari(v: unknown): string {
  if (typeof v !== "string" || !v || v.length > 80) throw new GalatPermintaan("Pilih sesi dulu.");
  return v;
}

// ?periode=<id>&sesi=<id>
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const q = new URL(request.url).searchParams;
    const data = await gridSesi(wajibUuid(q.get("periode"), "Periode tidak ditemukan."), sesiDari(q.get("sesi")), cek.sesi);
    return NextResponse.json(data, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca grid penilaian");
  }
}

// { periodeId, sesiId, perubahan: [{ siswaId, versi|null, nilai: { indikatorId: status } }] }
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request, 120_000);
    const hasil = await simpanGrid(wajibUuid(body.periodeId, "Periode tidak ditemukan."), sesiDari(body.sesiId), body.perubahan, cek.sesi);
    return NextResponse.json(hasil);
  } catch (e) {
    return responsGalat(e, "menyimpan grid penilaian");
  }
}
