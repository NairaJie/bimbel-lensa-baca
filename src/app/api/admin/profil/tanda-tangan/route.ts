import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { hapusTtd, kirimTtd, terimaTtd } from "@/lib/ttdApi";

// Tanda tangan digital milik sendiri (guru dan admin).
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  return kirimTtd(cek.sesi.akunId);
}

export async function PUT(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  return terimaTtd(request, cek.sesi.akunId, cek.sesi);
}

export async function DELETE() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  return hapusTtd(cek.sesi.akunId, cek.sesi);
}
