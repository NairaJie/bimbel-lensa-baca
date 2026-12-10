import { NextResponse } from "next/server";
import { responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { ambilBerandaOrtu } from "@/lib/ortuStore";

// Beranda orang tua (UC-M01). Tidak menerima ID dari klien: anak diambil dari sesi.
export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const data = await ambilBerandaOrtu(cek.sesi.siswaId);
    if (!data) return NextResponse.json({ error: "Data tidak ditemukan." }, { status: 404 });
    return NextResponse.json(data, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca beranda orang tua");
  }
}
