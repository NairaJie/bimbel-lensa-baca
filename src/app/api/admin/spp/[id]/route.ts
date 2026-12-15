import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { dataSppStaf, ubahTagihan } from "@/lib/sppStore";

type Ctx = { params: Promise<{ id: string }> };

// { aksi: "terima" | "tolak" | "lunas" | "batal" | "bebas" | "nominal" | "ingatkan" | "hapus", versi, ... }
export async function PATCH(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Tagihan tidak ditemukan.");
    const bulan = await ubahTagihan(cek.sesi, id, await bacaJson(request));
    return NextResponse.json(await dataSppStaf(bulan), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mengubah tagihan SPP");
  }
}
