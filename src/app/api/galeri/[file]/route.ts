import { NextResponse } from "next/server";
import { bacaFileFoto } from "@/lib/kontenStore";

// Menyajikan foto galeri unggahan admin dari database. Nama file acak (UUID) dan divalidasi ketat.
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  let foto: Awaited<ReturnType<typeof bacaFileFoto>> = null;
  try {
    foto = await bacaFileFoto(file);
  } catch {
    return new NextResponse("Layanan data belum siap", { status: 503 });
  }
  if (!foto) return new NextResponse("Tidak ditemukan", { status: 404 });
  return new NextResponse(new Uint8Array(foto.isi), {
    headers: {
      "Content-Type": foto.tipe,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
