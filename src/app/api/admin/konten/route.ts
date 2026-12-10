import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { getKontenConfig, simpanBiaya, simpanDaftar } from "@/lib/kontenStore";

export async function GET() {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  return NextResponse.json({ konten: await getKontenConfig() });
}

// Simpan satu bagian isi website: { bagian: "biaya" | "fasilitas" | "bonus", ... }
export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  const r = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

  try {
    let konten;
    if (r.bagian === "biaya") {
      konten = await simpanBiaya({ sppRupiah: r.sppRupiah, pendaftaranRupiah: r.pendaftaranRupiah, sppCatatan: r.sppCatatan });
    } else if (r.bagian === "fasilitas" || r.bagian === "bonus") {
      konten = await simpanDaftar(r.bagian, r.baris);
    } else {
      return NextResponse.json({ error: "Bagian tidak dikenal." }, { status: 400 });
    }
    // Buang cache halaman publik supaya perubahan langsung tampil
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan." }, { status: 400 });
  }
}
