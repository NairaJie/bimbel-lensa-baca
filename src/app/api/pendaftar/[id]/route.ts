import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { addNotifikasi } from "@/lib/notifStore";
import {
  deletePendaftar,
  getPendaftarById,
  listPendaftar,
  type StatusPendaftar,
  updatePendaftar,
} from "@/lib/pendaftarStore";
import { cariSesiDiJadwal, formatLabelSesi, hitungJadwalDenganTerisi } from "@/lib/slotHelper";
import { listSlotConfigs } from "@/lib/slotStore";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const current = await getPendaftarById(id);
  if (!current) {
    return NextResponse.json({ error: "Data pendaftar tidak ditemukan." }, { status: 404 });
  }

  const rec = body as Record<string, unknown>;
  const nextStatus =
    rec.status === "menunggu" || rec.status === "dikonfirmasi"
      ? (rec.status as StatusPendaftar)
      : current.status;
  const nextSesiId = typeof rec.sesiId === "string" && rec.sesiId.trim() ? rec.sesiId.trim() : current.sesiId;
  const catatanKonfirmasi =
    typeof rec.catatanKonfirmasi === "string" ? rec.catatanKonfirmasi.trim() : undefined;

  const [semuaPendaftar, slotConfigs] = await Promise.all([listPendaftar(), listSlotConfigs()]);
  // Hitung terisi saat ini tanpa menghitung record yang sedang diedit jika dia pindah sesi
  const pendaftarLain = semuaPendaftar.filter((p) => p.id !== id);
  const { jadwal } = hitungJadwalDenganTerisi(pendaftarLain, slotConfigs);
  const targetSesi = cariSesiDiJadwal(jadwal, nextSesiId);

  if (!targetSesi) {
    return NextResponse.json({ error: "Slot sesi kelas tidak valid." }, { status: 400 });
  }

  if (nextStatus === "dikonfirmasi" && targetSesi.kosong <= 0) {
    return NextResponse.json(
      {
        error: `Slot ${formatLabelSesi(targetSesi)} sudah penuh (6/6). Pindahkan ke sesi lain yang masih kosong sebelum konfirmasi.`,
      },
      { status: 409 },
    );
  }

  const nextSesiLabel = formatLabelSesi(targetSesi);
  const updated = await updatePendaftar(id, {
    status: nextStatus,
    sesiId: targetSesi.id,
    sesiLabel: nextSesiLabel,
    catatanKonfirmasi,
  });

  if (!updated) {
    return NextResponse.json({ error: "Data pendaftar tidak ditemukan." }, { status: 404 });
  }

  if (current.status !== updated.status) {
    if (updated.status === "dikonfirmasi") {
      await addNotifikasi({
        jenis: "dikonfirmasi",
        judul: `Dikonfirmasi: ${updated.namaAnak}`,
        pesan: `Masuk ke sesi ${updated.sesiLabel}. Sisa slot sekarang ${Math.max(0, targetSesi.kosong - 1)}.`,
        pendaftarId: updated.id,
      });

      if (targetSesi.kosong - 1 === 0) {
        await addNotifikasi({
          jenis: "slot_penuh",
          judul: `Slot penuh: ${targetSesi.hari} ${targetSesi.mulai}`,
          pesan: `Sesi ${updated.sesiLabel} kini terisi penuh (${targetSesi.kapasitas}/${targetSesi.kapasitas}).`,
          pendaftarId: updated.id,
        });
      }
    } else {
      await addNotifikasi({
        jenis: "dibatalkan",
        judul: `Konfirmasi dibatalkan: ${updated.namaAnak}`,
        pesan: `Status dikembalikan ke menunggu untuk sesi ${updated.sesiLabel}.`,
        pendaftarId: updated.id,
      });
    }
  } else if (current.sesiId !== updated.sesiId) {
    await addNotifikasi({
      jenis: "dikonfirmasi",
      judul: `Sesi diubah: ${updated.namaAnak}`,
      pesan: `Dipindahkan ke sesi ${updated.sesiLabel}.`,
      pendaftarId: updated.id,
    });
  }

  return NextResponse.json({ item: updated });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deletePendaftar(id);
  if (!deleted) {
    return NextResponse.json({ error: "Data pendaftar tidak ditemukan." }, { status: 404 });
  }

  await addNotifikasi({
    jenis: "dihapus",
    judul: `Data dihapus: ${deleted.namaAnak}`,
    pesan: `Pendaftaran untuk sesi ${deleted.sesiLabel} dihapus dari daftar.`,
  });

  return NextResponse.json({ ok: true });
}
