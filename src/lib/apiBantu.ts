import { NextResponse } from "next/server";

// Pembantu kecil untuk route handler: membaca JSON dengan batas ukuran dan mengubah galat menjadi respons.

export class GalatPermintaan extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

export async function bacaJson(request: Request, batas = 4_000): Promise<Record<string, unknown>> {
  const teks = await request.text().catch(() => "");
  if (!teks || teks.length > batas) throw new GalatPermintaan("Permintaan tidak valid.");
  try {
    const nilai = JSON.parse(teks) as unknown;
    if (typeof nilai !== "object" || nilai === null || Array.isArray(nilai)) throw new Error();
    return nilai as Record<string, unknown>;
  } catch {
    throw new GalatPermintaan("Format data tidak valid.");
  }
}

// Galat yang punya `status` angka (AkunError, SiswaError, GalatPermintaan) diteruskan apa adanya; lainnya 500.
export function responsGalat(e: unknown, konteks: string): NextResponse {
  const status = (e as { status?: unknown })?.status;
  if (e instanceof Error && typeof status === "number" && status >= 400 && status < 500) {
    return NextResponse.json({ error: e.message }, { status });
  }
  console.error(`Gagal ${konteks}:`, e instanceof Error ? e.message : "galat tidak dikenal");
  return NextResponse.json({ error: "Terjadi kesalahan di server. Coba lagi." }, { status: 500 });
}

export const TANPA_CACHE = { "Cache-Control": "no-store" };

// ID dari URL/badan permintaan harus UUID; selain itu dianggap tidak ditemukan (mencegah galat 500 dari Postgres).
export function wajibUuid(id: unknown, pesan = "Data tidak ditemukan."): string {
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new GalatPermintaan(pesan, 404);
  }
  return id;
}

export function kirimPng(png: Buffer): NextResponse {
  return new NextResponse(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
