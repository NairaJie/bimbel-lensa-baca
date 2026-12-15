import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_ADMIN, PERAN_STAF, wajibStaf } from "@/lib/auth";
import { catatLog } from "@/lib/logStore";
import { buatPeriode, hapusPeriode, listPeriode, periodeBawaan, ubahPeriode, usulPeriode } from "@/lib/periodeStore";

// Periode rapot (UC-I02). Daftar: semua staf (dipakai menu Penilaian). Ubah: Master saja.

export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const items = await listPeriode();
    return NextResponse.json(
      { items, usulan: usulPeriode(items), bawaanId: periodeBawaan(items)?.id ?? null },
      { headers: TANPA_CACHE },
    );
  } catch (e) {
    return responsGalat(e, "membaca periode");
  }
}

// { nama, mulai, selesai, tanggalPembagian? }
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const item = await buatPeriode(body);
    await catatLog(cek.sesi.akunId, "periode.buat", { objek: "periode", objekId: item.id, detail: { nama: item.nama } });
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return responsGalat(e, "membuat periode");
  }
}

// { id, nama?, mulai?, selesai?, ditutup?, tanggalPembagian? }
export async function PATCH(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const id = wajibUuid(body.id, "Periode tidak ditemukan.");
    const { lama, baru } = await ubahPeriode(id, body);
    const aksi = lama.ditutup !== baru.ditutup ? (baru.ditutup ? "periode.tutup" : "periode.buka") : "periode.ubah";
    const detail: Record<string, unknown> = { nama: baru.nama };
    for (const k of ["mulai", "selesai", "tanggalPembagian"] as const) if (lama[k] !== baru[k]) detail[k] = [lama[k], baru[k]];
    await catatLog(cek.sesi.akunId, aksi, { objek: "periode", objekId: id, detail });
    return NextResponse.json({ item: baru });
  } catch (e) {
    return responsGalat(e, "mengubah periode");
  }
}

// { id } — hanya periode tanpa rapot
export async function DELETE(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    if (!body.id) throw new GalatPermintaan("Periode tidak ditemukan.", 404);
    const p = await hapusPeriode(wajibUuid(body.id, "Periode tidak ditemukan."));
    await catatLog(cek.sesi.akunId, "periode.hapus", { objek: "periode", objekId: p.id, detail: { nama: p.nama } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "menghapus periode");
  }
}
