import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { dataKonsultasiOrtu, ubahOrtu } from "@/lib/konsultasiStore";
import { batasiLaju } from "@/lib/rateLimit";

type Ctx = { params: Promise<{ id: string }> };

// { aksi: "setuju" | "usul" | "batal", versi, tanggal?, jam?, alasan? }. Milik anak lain → 404.
export async function PATCH(request: Request, ctx: Ctx) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Konsultasi tidak ditemukan.");
    const laju = await batasiLaju("konsultasi", cek.sesi.akunId, 20, 3600);
    if (!laju.ok) throw new GalatPermintaan("Terlalu banyak perubahan. Coba lagi nanti ya.", 429);
    await ubahOrtu(cek.sesi, id, await bacaJson(request));
    return NextResponse.json(await dataKonsultasiOrtu(cek.sesi.siswaId), { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mengubah konsultasi");
  }
}
