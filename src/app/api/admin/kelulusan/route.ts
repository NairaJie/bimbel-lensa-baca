import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_ADMIN, PERAN_STAF, wajibStaf } from "@/lib/auth";
import { daftarKelulusan, teksKelulusan, ubahTeksKelulusan } from "@/lib/sertifikatStore";

// Menu Kelulusan (UC-L01..L04). Daftar: staf. Ubah teks kelulusan: admin.
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json({ daftar: await daftarKelulusan(), teks: await teksKelulusan() }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "memuat kelulusan");
  }
}

export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    return NextResponse.json({ teks: await ubahTeksKelulusan(body.teks, cek.sesi) });
  } catch (e) {
    return responsGalat(e, "mengubah teks kelulusan");
  }
}
