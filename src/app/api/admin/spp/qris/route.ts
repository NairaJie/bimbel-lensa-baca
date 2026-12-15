import { NextResponse } from "next/server";
import { bacaBiner, kirimGambar, responsGalat } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { MAKS_BYTE_BUKTI } from "@/lib/spp";
import { ambilQris, simpanQris } from "@/lib/sppStore";

// Gambar QRIS lembaga. PUT menerima isi file mentah.
export async function GET() {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    return kirimGambar(await ambilQris());
  } catch (e) {
    return responsGalat(e, "membaca QRIS");
  }
}

export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    await simpanQris(cek.sesi, await bacaBiner(request, MAKS_BYTE_BUKTI, "Ukuran gambar maksimal 2 MB."));
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "menyimpan QRIS");
  }
}

export async function DELETE() {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    await simpanQris(cek.sesi, null);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "menghapus QRIS");
  }
}
