import { NextResponse } from "next/server";
import { ambilAbsensi, ambilRekapAbsensi, simpanAbsensi } from "@/lib/absensiStore";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";

export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const sp = new URL(request.url).searchParams;
    if (sp.get("mode") === "rekap") {
      const data = await ambilRekapAbsensi(
        {
          rentang: sp.get("rentang"),
          acuan: sp.get("acuan"),
          mulai: sp.get("mulai"),
          selesai: sp.get("selesai"),
          pengajar: sp.get("pengajar"),
        },
        cek.sesi,
      );
      return NextResponse.json(data, { headers: TANPA_CACHE });
    }
    const data = await ambilAbsensi(sp.get("tanggal"), sp.get("pengajar"), cek.sesi);
    return NextResponse.json(data, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca absensi");
  }
}

export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request, 20_000);
    const data = await simpanAbsensi(
      { tanggal: body.tanggal, pengajar: body.pengajar, entri: body.entri },
      cek.sesi,
    );
    return NextResponse.json(data, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "menyimpan absensi");
  }
}
