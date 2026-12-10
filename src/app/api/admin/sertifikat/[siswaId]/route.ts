import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { dataSertifikat, luluskan, terbitkanSertifikat } from "@/lib/sertifikatStore";

// Sertifikat per anak (UC-L01, L02). Staf.
type Ctx = { params: Promise<{ siswaId: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const data = await dataSertifikat(wajibUuid((await ctx.params).siswaId));
    if (!data) return NextResponse.json({ error: "Sertifikat belum terbit." }, { status: 404 });
    return NextResponse.json({ sertifikat: data }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca sertifikat");
  }
}

// { aksi: "luluskan", tanggalLulus, catatanPenutup, terbitkan } | { aksi: "terbitkan", catatanPenutup }
export async function POST(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const siswaId = wajibUuid((await ctx.params).siswaId);
    const body = await bacaJson(request, 6_000);
    if (body.aksi === "luluskan") {
      const hasil = await luluskan(
        siswaId,
        { tanggalLulus: body.tanggalLulus, catatanPenutup: body.catatanPenutup, terbitkan: body.terbitkan === true },
        cek.sesi,
      );
      return NextResponse.json(hasil);
    }
    if (body.aksi === "terbitkan") {
      return NextResponse.json({ nomor: await terbitkanSertifikat(siswaId, body.catatanPenutup, cek.sesi) });
    }
    return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
  } catch (e) {
    return responsGalat(e, "memproses kelulusan");
  }
}
