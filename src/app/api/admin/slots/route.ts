import { NextResponse } from "next/server";
import { hariBelajar } from "@/content/lembaga";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { addNotifikasi } from "@/lib/notifStore";
import { addSlotConfig, deleteSlotConfig, listSlotConfigs, updateSlotConfig } from "@/lib/slotStore";

const hariValid = new Set<string>(hariBelajar);

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }
  const slots = await listSlotConfigs();
  return NextResponse.json({ slots });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const r = (body ?? {}) as Record<string, unknown>;
  const hari = typeof r.hari === "string" ? r.hari.trim() : "";
  const mulai = typeof r.mulai === "string" ? r.mulai.trim() : "";
  const selesai = typeof r.selesai === "string" ? r.selesai.trim() : "";
  const kelas = typeof r.kelas === "string" ? r.kelas.trim() : "";
  const usia = typeof r.usia === "string" ? r.usia.trim() : "";
  const kapasitas = Number(r.kapasitas);
  const terisiDasar = Number(r.terisiDasar ?? 0);

  if (
    !hariValid.has(hari) ||
    !mulai ||
    !selesai ||
    kelas.length < 2 ||
    usia.length < 2 ||
    !Number.isInteger(kapasitas) ||
    kapasitas < 1 ||
    kapasitas > 30 ||
    !Number.isInteger(terisiDasar) ||
    terisiDasar < 0 ||
    terisiDasar > kapasitas
  ) {
    return NextResponse.json({ error: "Pastikan seluruh data sesi terisi dengan benar." }, { status: 400 });
  }

  const item = await addSlotConfig({
    hari,
    mulai,
    selesai,
    kelas,
    usia,
    kapasitas,
    terisiDasar,
  });

  await addNotifikasi({
    jenis: "dikonfirmasi",
    judul: `Sesi baru ditambahkan: ${item.hari} ${item.mulai}`,
    pesan: `${item.kelas} (${item.mulai}–${item.selesai}), kapasitas ${item.kapasitas} murid.`,
  });

  const slots = await listSlotConfigs();
  return NextResponse.json({ item, slots }, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const r = (body ?? {}) as Record<string, unknown>;
  const id = typeof r.id === "string" ? r.id.trim() : "";
  const hari = typeof r.hari === "string" ? r.hari.trim() : "";
  const mulai = typeof r.mulai === "string" ? r.mulai.trim() : "";
  const selesai = typeof r.selesai === "string" ? r.selesai.trim() : "";
  const kelas = typeof r.kelas === "string" ? r.kelas.trim() : "";
  const usia = typeof r.usia === "string" ? r.usia.trim() : "";
  const kapasitas = Number(r.kapasitas);
  const terisiDasar = Number(r.terisiDasar ?? 0);

  if (
    !id ||
    !hariValid.has(hari) ||
    !mulai ||
    !selesai ||
    kelas.length < 2 ||
    usia.length < 2 ||
    !Number.isInteger(kapasitas) ||
    kapasitas < 1 ||
    kapasitas > 30 ||
    !Number.isInteger(terisiDasar) ||
    terisiDasar < 0 ||
    terisiDasar > kapasitas
  ) {
    return NextResponse.json({ error: "Pastikan seluruh data sesi valid." }, { status: 400 });
  }

  const updated = await updateSlotConfig(id, {
    hari,
    mulai,
    selesai,
    kelas,
    usia,
    kapasitas,
    terisiDasar,
  });

  if (!updated) {
    return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 });
  }

  const slots = await listSlotConfigs();
  return NextResponse.json({ item: updated, slots });
}

export async function DELETE(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  const id =
    typeof body === "object" && body !== null && "id" in body && typeof body.id === "string" ? body.id.trim() : "";

  if (!id) {
    return NextResponse.json({ error: "ID sesi wajib diisi." }, { status: 400 });
  }

  const deleted = await deleteSlotConfig(id);
  if (!deleted) {
    return NextResponse.json({ error: "Sesi kelas tidak ditemukan." }, { status: 404 });
  }

  const slots = await listSlotConfigs();
  return NextResponse.json({ ok: true, slots });
}

