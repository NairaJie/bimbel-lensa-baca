import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { buatIndikator, geserIndikator, hapusIndikator, listIndikator, ubahIndikator } from "@/lib/indikatorStore";
import { catatLog } from "@/lib/logStore";

// Indikator rapot (UC-I01), Master saja.

export async function GET() {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json({ items: await listIndikator() }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca indikator");
  }
}

// { judul, rincian?, kelompok? }
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const item = await buatIndikator(body);
    await catatLog(cek.sesi.akunId, "indikator.buat", { objek: "indikator", objekId: item.id, detail: { judul: item.judul } });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return responsGalat(e, "membuat indikator");
  }
}

// { id, aksi: "ubah", judul?, rincian?, kelompok?, aktif? } | { id, aksi: "naik" | "turun" }
export async function PATCH(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const id = wajibUuid(body.id, "Indikator tidak ditemukan.");
    if (body.aksi === "naik" || body.aksi === "turun") {
      await geserIndikator(id, body.aksi === "naik" ? -1 : 1);
      return NextResponse.json({ items: await listIndikator() });
    }
    if (body.aksi !== "ubah") throw new GalatPermintaan("Aksi tidak dikenal.");
    const { lama, baru } = await ubahIndikator(id, body);
    const detail: Record<string, unknown> = {};
    for (const k of ["judul", "rincian", "kelompok", "aktif"] as const) if (lama[k] !== baru[k]) detail[k] = [lama[k], baru[k]];
    if (Object.keys(detail).length) await catatLog(cek.sesi.akunId, "indikator.ubah", { objek: "indikator", objekId: id, detail });
    return NextResponse.json({ items: await listIndikator() });
  } catch (e) {
    return responsGalat(e, "mengubah indikator");
  }
}

// { id } — hanya indikator yang belum pernah dinilai
export async function DELETE(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const item = await hapusIndikator(wajibUuid(body.id, "Indikator tidak ditemukan."));
    await catatLog(cek.sesi.akunId, "indikator.hapus", { objek: "indikator", objekId: item.id, detail: { judul: item.judul } });
    return NextResponse.json({ items: await listIndikator() });
  } catch (e) {
    return responsGalat(e, "menghapus indikator");
  }
}
