import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { catatWaRapot, getRapot, lewatiRapot, simpanRapot, snapshotRapotStaf, tarikRapot, terbitkanRapot } from "@/lib/rapotStore";

// Satu rapot (UC-R01, R05..R08). Guru dan Master.
type Ctx = { params: Promise<{ id: string }> };

export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Rapot tidak ditemukan.");
    const rapot = await getRapot(id, cek.sesi);
    const snapshot = rapot.status === "terbit" ? await snapshotRapotStaf(id) : null;
    return NextResponse.json({ rapot, snapshot }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca rapot");
  }
}

// { versi, catatanGuru?, nilai?: { [indikatorId]: status } }
export async function PUT(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Rapot tidak ditemukan.");
    const body = await bacaJson(request, 20_000);
    return NextResponse.json({ rapot: await simpanRapot(id, body, cek.sesi) });
  } catch (e) {
    return responsGalat(e, "menyimpan rapot");
  }
}

// { aksi: "terbit", versi } | { aksi: "tarik", alasan } | { aksi: "lewati" } | { aksi: "batal_lewati" } | { aksi: "wa" }
export async function POST(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const id = wajibUuid((await ctx.params).id, "Rapot tidak ditemukan.");
    const body = await bacaJson(request);
    let rapot;
    if (body.aksi === "terbit") rapot = await terbitkanRapot(id, body.versi, cek.sesi);
    else if (body.aksi === "tarik") rapot = await tarikRapot(id, body.alasan, cek.sesi);
    else if (body.aksi === "lewati") rapot = await lewatiRapot(id, true, cek.sesi);
    else if (body.aksi === "batal_lewati") rapot = await lewatiRapot(id, false, cek.sesi);
    else if (body.aksi === "wa") rapot = await catatWaRapot(id, cek.sesi);
    else throw new GalatPermintaan("Aksi tidak dikenal.");
    const snapshot = rapot.status === "terbit" ? await snapshotRapotStaf(id) : null;
    return NextResponse.json({ rapot, snapshot });
  } catch (e) {
    return responsGalat(e, "memproses rapot");
  }
}
