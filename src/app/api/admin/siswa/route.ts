import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { addNotifikasi } from "@/lib/notifStore";
import { getPendaftarById, updatePendaftar } from "@/lib/pendaftarStore";
import { hapusSiswa, listSiswa, pendaftarDariSiswa, periksaInput, SiswaError, tambahSiswa, ubahSiswa } from "@/lib/siswaStore";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";

const BATAS_BODY = 4_000;

async function kapasitas() {
  const config = await getJadwalConfig();
  return new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const));
}

async function bacaBody(request: Request): Promise<Record<string, unknown>> {
  const teks = await request.text().catch(() => "");
  if (!teks || teks.length > BATAS_BODY) throw new SiswaError("Permintaan tidak valid.");
  try {
    const nilai = JSON.parse(teks) as unknown;
    if (typeof nilai !== "object" || nilai === null) throw new Error();
    return nilai as Record<string, unknown>;
  } catch {
    throw new SiswaError("Format data tidak valid.");
  }
}

function galat(e: unknown) {
  if (e instanceof SiswaError) return NextResponse.json({ error: e.message }, { status: e.status });
  console.error("Gagal memproses daftar anak:", e instanceof Error ? e.message : "galat tidak dikenal");
  return NextResponse.json({ error: "Terjadi kesalahan di server. Coba lagi." }, { status: 500 });
}

async function wajibAdmin() {
  return (await isAdminAuthenticated()) ? null : NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
}

export async function GET() {
  const tolak = await wajibAdmin();
  if (tolak) return tolak;
  try {
    return NextResponse.json({ items: await listSiswa() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return galat(e);
  }
}

export async function POST(request: Request) {
  const tolak = await wajibAdmin();
  if (tolak) return tolak;
  try {
    const item = await tambahSiswa(periksaInput(await bacaBody(request)), await kapasitas());
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

export async function PATCH(request: Request) {
  const tolak = await wajibAdmin();
  if (tolak) return tolak;
  try {
    const body = await bacaBody(request);
    const id = typeof body.id === "string" ? body.id : "";
    const item = await ubahSiswa(id, periksaInput(body), await kapasitas());
    // Anak yang berasal dari pendaftaran: sesi pendaftarnya ikut disamakan.
    if (item.pendaftarId) {
      const { jadwal } = bangunJadwal(await getJadwalConfig());
      const sesi = cariSesiDiJadwal(jadwal, item.sesiId);
      if (sesi) await updatePendaftar(item.pendaftarId, { sesiId: sesi.id, sesiLabel: formatLabelSesi(sesi) });
    }
    return NextResponse.json({ item });
  } catch (e) {
    return galat(e);
  }
}

export async function DELETE(request: Request) {
  const tolak = await wajibAdmin();
  if (tolak) return tolak;
  try {
    const body = await bacaBody(request);
    const id = typeof body.id === "string" ? body.id : "";
    // Anak yang berasal dari pendaftaran: menghapusnya dari kelas berarti pendaftarannya dibatalkan, supaya status tidak
    // tertinggal "Mulai belajar". Admin harus menyetujuinya secara eksplisit.
    const pendaftarId = await pendaftarDariSiswa(id);
    if (pendaftarId && body.batalkanPendaftar !== true) {
      throw new SiswaError("Anak ini berasal dari pendaftaran. Menghapusnya akan mengubah status pendaftarnya menjadi Dibatalkan.", 409);
    }
    await hapusSiswa(id);
    if (pendaftarId) {
      const p = await getPendaftarById(pendaftarId);
      if (p && p.status === "mulai_belajar") {
        await updatePendaftar(pendaftarId, { status: "dibatalkan" });
        await addNotifikasi({
          jenis: "status",
          judul: `Dibatalkan: ${p.namaAnak}`,
          pesan: `Kode ${p.kode}. Anak dihapus dari Isi Kelas sehingga pendaftarannya dibatalkan.`,
          pendaftarId: p.id,
        });
      }
    }
    return NextResponse.json({ ok: true, pendaftarDibatalkan: Boolean(pendaftarId) });
  } catch (e) {
    return galat(e);
  }
}
