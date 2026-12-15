import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { dataKonsultasiStaf, undangOrtu } from "@/lib/konsultasiStore";

// Konsultasi (UC-K). Guru hanya melihat anak di jadwalnya sendiri, Master melihat semua.

export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json(await dataKonsultasiStaf(cek.sesi), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca konsultasi");
  }
}

// { siswaId, tanggal, jam, topik } → undang orang tua
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    await undangOrtu(cek.sesi, wajibUuid(body.siswaId, "Siswa tidak ditemukan."), body);
    return NextResponse.json(await dataKonsultasiStaf(cek.sesi), { status: 201, headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membuat konsultasi");
  }
}
