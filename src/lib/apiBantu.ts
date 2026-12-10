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
