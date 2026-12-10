import { NextResponse } from "next/server";
import { PERAN_ADMIN, PERAN_STAF, wajibStaf } from "@/lib/auth";
import { type HasilAkunOrtu, siapkanAkunOrtu } from "@/lib/akunStore";
import { catatLog } from "@/lib/logStore";
import { addNotifikasi } from "@/lib/notifStore";
import { keluarkanDariPendaftar, masukkanDariPendaftar, SiswaError } from "@/lib/siswaStore";
import { deletePendaftar, getPendaftarById, updatePendaftar } from "@/lib/pendaftarStore";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";
import { labelStatus, statusValid } from "@/lib/statusPendaftar";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;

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
  if (rec.status !== undefined && !statusValid(rec.status)) {
    return NextResponse.json({ error: "Status tidak dikenal." }, { status: 400 });
  }
  const status = statusValid(rec.status) ? rec.status : current.status;

  const config = await getJadwalConfig();
  let sesiId = current.sesiId;
  let sesiLabel = current.sesiLabel;
  if (typeof rec.sesiId === "string" && rec.sesiId.trim() && rec.sesiId !== current.sesiId) {
    const { jadwal } = bangunJadwal(config);
    const target = cariSesiDiJadwal(jadwal, rec.sesiId.trim());
    if (!target) {
      return NextResponse.json({ error: "Sesi kelas tidak valid." }, { status: 400 });
    }
    sesiId = target.id;
    sesiLabel = formatLabelSesi(target);
  }

  let catatanAdmin: string | undefined;
  if (typeof rec.catatanAdmin === "string") {
    catatanAdmin = rec.catatanAdmin.trim().slice(0, 500);
  }

  let pesanOrtu: string | undefined;
  if (typeof rec.pesanOrtu === "string") {
    pesanOrtu = rec.pesanOrtu.trim().slice(0, 500);
  }

  const tawarkan = rec.tawarkan === true && current.status === "daftar_tunggu";
  let siswaId: string | null = null;

  // Status "Mulai belajar" memasukkan anak ke daftar kelas (menu Isi Kelas) pada sesinya; status lain mengeluarkannya.
  // Dilakukan sebelum status disimpan: bila sesi penuh, perubahan status dibatalkan dan admin diberi tahu.
  try {
    // Hanya saat baru menjadi Mulai belajar atau saat sesinya berubah. Menyimpan catatan saja tidak boleh memasukkan ulang
    // anak yang sengaja sudah dikeluarkan dari kelas.
    if (status === "mulai_belajar" && (current.status !== "mulai_belajar" || sesiId !== current.sesiId)) {
      const siswa = await masukkanDariPendaftar(
        {
          id: current.id,
          kode: current.kode,
          namaAnak: current.namaAnak,
          namaOrtu: current.namaOrtu,
          noHp: current.noHp,
          sesiId,
          tanggalLahir: current.tanggalLahir,
        },
        new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const)),
      );
      siswaId = siswa.id;
    } else if (current.status === "mulai_belajar") {
      await keluarkanDariPendaftar(current.id);
    }
  } catch (e) {
    if (e instanceof SiswaError) return NextResponse.json({ error: e.message }, { status: e.status });
    throw e;
  }

  const updated = await updatePendaftar(id, { status, sesiId, sesiLabel, catatanAdmin, pesanOrtu, tawarkan });
  if (!updated) {
    await keluarkanDariPendaftar(current.id);
    return NextResponse.json({ error: "Data pendaftar tidak ditemukan." }, { status: 404 });
  }

  // Akun orang tua dibuat (atau diaktifkan lagi) setelah status tersimpan (UC-A01). Kata sandi sementara hanya dikirim
  // sekali di respons ini supaya staf bisa mengirimkannya lewat WhatsApp.
  let akunOrtu: HasilAkunOrtu | null = null;
  if (siswaId && updated.status === "mulai_belajar") {
    try {
      akunOrtu = await siapkanAkunOrtu(siswaId, cek.sesi.akunId);
    } catch (e) {
      console.error("Gagal menyiapkan akun orang tua:", e instanceof Error ? e.message : e);
    }
  }
  if (current.status !== updated.status) {
    await catatLog(cek.sesi.akunId, "pendaftar.status", {
      objek: "pendaftar",
      objekId: updated.id,
      detail: { dari: current.status, ke: updated.status },
    });
  }

  if (tawarkan) {
    await addNotifikasi({
      jenis: "status",
      judul: `Kursi ditawarkan: ${updated.namaAnak}`,
      pesan: `Kode ${updated.kode}. Tawaran kursi dari daftar tunggu dikirim untuk ${updated.sesiLabel}.`,
      pendaftarId: updated.id,
    });
  } else if (current.status !== updated.status) {
    await addNotifikasi({
      jenis: updated.status === "mulai_belajar" ? "dikonfirmasi" : "status",
      judul: `${labelStatus[updated.status]}: ${updated.namaAnak}`,
      pesan: `Kode ${updated.kode}. Sesi ${updated.sesiLabel}.`,
      pendaftarId: updated.id,
    });
  } else if (current.sesiId !== updated.sesiId) {
    await addNotifikasi({
      jenis: "status",
      judul: `Sesi diubah: ${updated.namaAnak}`,
      pesan: `Kode ${updated.kode}. Dipindahkan ke ${updated.sesiLabel}.`,
      pendaftarId: updated.id,
    });
  }

  return NextResponse.json(
    { item: updated, akunOrtu, akunGagal: Boolean(siswaId && updated.status === "mulai_belajar" && !akunOrtu) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;

  const { id } = await context.params;
  const deleted = await deletePendaftar(id);
  if (deleted) await catatLog(cek.sesi.akunId, "pendaftar.hapus", { objek: "pendaftar", objekId: deleted.id, detail: { kode: deleted.kode, nama: deleted.namaAnak } });
  if (deleted) await keluarkanDariPendaftar(deleted.id);
  if (!deleted) {
    return NextResponse.json({ error: "Data pendaftar tidak ditemukan." }, { status: 404 });
  }

  await addNotifikasi({
    jenis: "dihapus",
    judul: `Data dihapus: ${deleted.namaAnak}`,
    pesan: `Pendaftaran kode ${deleted.kode} dihapus dari daftar.`,
  });

  return NextResponse.json({ ok: true });
}
