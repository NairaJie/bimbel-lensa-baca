import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { catatLog } from "@/lib/logStore";
import { addNotifikasi } from "@/lib/notifStore";
import { getPendaftarById, updatePendaftar } from "@/lib/pendaftarStore";
import {
  hapusSiswa,
  keluarkanDariPendaftar,
  listDataSiswa,
  listSiswa,
  pendaftarDariSiswa,
  periksaInput,
  SiswaError,
  tambahSiswa,
  ubahSiswa,
} from "@/lib/siswaStore";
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

// Isi Kelas dan Data Siswa: guru dan admin. Hapus permanen: admin (RAPOT_SPEC bagian 3).
async function wajibPeran() {
  const cek = await wajibStaf(PERAN_STAF);
  return cek.ok ? { tolak: null, sesi: cek.sesi } : { tolak: cek.res, sesi: null };
}

// ?data=1 → Data Siswa (semua status + akun orang tua). Tanpa parameter → Isi Kelas (siswa aktif).
export async function GET(request: Request) {
  const { tolak } = await wajibPeran();
  if (tolak) return tolak;
  try {
    const data = new URL(request.url).searchParams.get("data") === "1";
    return NextResponse.json({ items: data ? await listDataSiswa() : await listSiswa() }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return galat(e);
  }
}

export async function POST(request: Request) {
  const { tolak } = await wajibPeran();
  if (tolak) return tolak;
  try {
    const item = await tambahSiswa(periksaInput(await bacaBody(request)), await kapasitas());
    return NextResponse.json({ item }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

export async function PATCH(request: Request) {
  const { tolak } = await wajibPeran();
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
  const { tolak, sesi } = await wajibPeran();
  if (tolak) return tolak;
  try {
    const body = await bacaBody(request);
    const id = typeof body.id === "string" ? body.id : "";
    // Anak yang berasal dari pendaftaran: mengeluarkannya dari kelas berarti pendaftarannya dibatalkan, supaya status tidak
    // tertinggal "Mulai belajar". Harus disetujui secara eksplisit. Sama seperti mengubah status pendaftar, ini boleh untuk guru.
    // Anak yang sudah punya akun orang tua/rapot tidak dihapus, melainkan ditandai keluar (RAPOT_SPEC 9.6).
    const pendaftarId = await pendaftarDariSiswa(id);
    if (pendaftarId && body.batalkanPendaftar !== true) {
      throw new SiswaError("Anak ini berasal dari pendaftaran. Mengeluarkannya akan mengubah status pendaftarnya menjadi Dibatalkan.", 409);
    }
    let hasil: "keluar" | "dihapus" | null = null;
    if (pendaftarId) {
      hasil = await keluarkanDariPendaftar(pendaftarId);
      if (!hasil) throw new SiswaError("Data anak tidak ditemukan.", 404);
    } else {
      // Hapus permanen anak yang ditambah manual (salah input): admin saja.
      if (sesi.peran !== "admin") throw new SiswaError("Hapus permanen hanya untuk Master. Pakai Tandai keluar di Data Siswa.", 403);
      await hapusSiswa(id);
      hasil = "dihapus";
    }
    await catatLog(sesi.akunId, hasil === "keluar" ? "siswa.keluar" : "siswa.hapus", { objek: "siswa", objekId: id });
    if (pendaftarId) {
      const p = await getPendaftarById(pendaftarId);
      if (p && p.status === "mulai_belajar") {
        await updatePendaftar(pendaftarId, { status: "dibatalkan" });
        await addNotifikasi({
          jenis: "status",
          judul: `Dibatalkan: ${p.namaAnak}`,
          pesan: `Kode ${p.kode}. Data anak dihapus dari Data Siswa sehingga pendaftarannya dibatalkan.`,
          pendaftarId: p.id,
        });
      }
    }
    return NextResponse.json({ ok: true, pendaftarDibatalkan: Boolean(pendaftarId), hasil });
  } catch (e) {
    return galat(e);
  }
}
