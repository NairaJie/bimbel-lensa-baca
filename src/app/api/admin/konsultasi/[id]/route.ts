import { NextResponse } from "next/server";
import { bacaJson, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { dataKonsultasiStaf, ubahStaf } from "@/lib/konsultasiStore";

type Ctx = { params: Promise<{ id: string }> };

// { aksi: "setuju" | "tolak" | "usul" | "batal" | "selesai", versi, tanggal?, jam?, alasan?, catatan? }
export async function PATCH(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Konsultasi tidak ditemukan.");
    await ubahStaf(cek.sesi, id, await bacaJson(request));
    return NextResponse.json(await dataKonsultasiStaf(cek.sesi), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mengubah konsultasi");
  }
}
