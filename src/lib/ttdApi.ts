import { NextResponse } from "next/server";
import type { SesiStaf } from "@/lib/auth";
import { AkunError, ambilTandaTangan, MAKS_TTD, simpanTandaTangan } from "@/lib/akunStore";
import { responsGalat } from "@/lib/apiBantu";

// GET/PUT/DELETE tanda tangan digital (PNG). PUT menerima isi file mentah (Content-Type image/png).

export async function kirimTtd(akunId: string): Promise<NextResponse> {
  const png = await ambilTandaTangan(akunId);
  if (!png) return NextResponse.json({ error: "Belum ada tanda tangan." }, { status: 404 });
  return new NextResponse(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

export async function terimaTtd(request: Request, akunId: string, oleh: SesiStaf): Promise<NextResponse> {
  try {
    const panjang = Number(request.headers.get("content-length") ?? 0);
    if (panjang > MAKS_TTD) throw new AkunError("Ukuran tanda tangan maksimal 300 KB.", 413);
    const buf = Buffer.from(await request.arrayBuffer());
    await simpanTandaTangan(akunId, buf, oleh);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "menyimpan tanda tangan");
  }
}

export async function hapusTtd(akunId: string, oleh: SesiStaf): Promise<NextResponse> {
  try {
    await simpanTandaTangan(akunId, null, oleh);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "menghapus tanda tangan");
  }
}
