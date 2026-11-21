import { NextResponse } from "next/server";
import { bacaFileFoto } from "@/lib/kontenStore";

const TIPE: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

// Menyajikan foto galeri unggahan admin. Nama file acak (UUID) dan divalidasi ketat, jadi tidak bisa membaca file lain.
export async function GET(_request: Request, context: { params: Promise<{ file: string }> }) {
  const { file } = await context.params;
  const isi = await bacaFileFoto(file);
  if (!isi) return new NextResponse("Tidak ditemukan", { status: 404 });
  const ext = file.split(".").pop() ?? "";
  return new NextResponse(new Uint8Array(isi), {
    headers: {
      "Content-Type": TIPE[ext] ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
