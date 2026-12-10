import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { hapusTtd, kirimTtd, terimaTtd } from "@/lib/ttdApi";

// Admin mengatur tanda tangan guru/admin mana pun (dicatat di log sebagai ttd.ubah / ttd.hapus).
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  return kirimTtd((await ctx.params).id);
}

export async function PUT(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  return terimaTtd(request, (await ctx.params).id, cek.sesi);
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  return hapusTtd((await ctx.params).id, cek.sesi);
}
