import { kirimGambar, responsGalat, wajibUuid } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { buktiStaf } from "@/lib/sppStore";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    return kirimGambar(await buktiStaf(wajibUuid((await ctx.params).id)));
  } catch (e) {
    return responsGalat(e, "membaca bukti pembayaran");
  }
}
