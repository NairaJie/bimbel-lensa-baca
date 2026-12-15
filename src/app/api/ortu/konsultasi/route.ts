import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { ajukanOrtu, dataKonsultasiOrtu } from "@/lib/konsultasiStore";
import { batasiLaju } from "@/lib/rateLimit";

// Konsultasi untuk orang tua (UC-K). Anak selalu diambil dari sesi, tidak dari klien.

export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json(await dataKonsultasiOrtu(cek.sesi.siswaId), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca konsultasi");
  }
}

// { tanggal, jam, topik }
export async function POST(request: Request) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const laju = await batasiLaju("konsultasi", cek.sesi.akunId, 20, 3600);
    if (!laju.ok) throw new GalatPermintaan("Terlalu banyak pengajuan. Coba lagi nanti ya.", 429);
    await ajukanOrtu(cek.sesi, await bacaJson(request));
    return NextResponse.json(await dataKonsultasiOrtu(cek.sesi.siswaId), { status: 201, headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mengajukan konsultasi");
  }
}
