import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { catatManual, dataSppStaf } from "@/lib/sppStore";

// Pembayaran SPP (UC-B), Master saja. ?bulan=YYYY-MM, kosong = bulan terbaru.
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json(await dataSppStaf(new URL(request.url).searchParams.get("bulan")), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca pembayaran SPP");
  }
}

// Catat pembayaran bulan mana saja, boleh beberapa bulan sekaligus: { bulan, jumlah, siswaIds, status: "lunas" | "belum", metode, tanggal, nominal }
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const bulan = await catatManual(cek.sesi, await bacaJson(request, 30_000));
    return NextResponse.json(await dataSppStaf(bulan), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mencatat SPP");
  }
}
