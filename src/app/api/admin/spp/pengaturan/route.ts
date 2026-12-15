import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { dataSppStaf, simpanPengaturan } from "@/lib/sppStore";

// { tanggal, mulai, rekening: { bank, nomor, atasNama } }
export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    await simpanPengaturan(cek.sesi, await bacaJson(request));
    return NextResponse.json(await dataSppStaf(), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "menyimpan pengaturan SPP");
  }
}
