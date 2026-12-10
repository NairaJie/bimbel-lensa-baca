import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { siapkanAkunOrtu } from "@/lib/akunStore";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { catatLog } from "@/lib/logStore";
import { aktifkanLagi, getSiswa, nonaktifkan, SiswaError, tandaiKeluar, ubahDataTambahan } from "@/lib/siswaStore";
import { getJadwalConfig } from "@/lib/slotStore";

// Data Siswa per anak (UC-S01, S02, S05). Staf; perpanjang akses alumni dan buat akun orang tua: admin.
type Ctx = { params: Promise<{ id: string }> };

// { aksi: "keluar", alasan } | { aksi: "nonaktif", alasan } | { aksi: "aktifkan", sesiId? } | { aksi: "ubah", tanggalLahir?, tanggalMasuk?, aksesSampai? }
// | { aksi: "buat_akun" }
export async function PATCH(request: Request, ctx: Ctx) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  const { id } = await ctx.params;
  try {
    const body = await bacaJson(request);
    const sebelum = await getSiswa(id);
    if (!sebelum) throw new SiswaError("Data anak tidak ditemukan.", 404);

    if (body.aksi === "keluar") {
      const alasan = typeof body.alasan === "string" ? body.alasan : "";
      if (!alasan.trim()) throw new SiswaError("Isi alasan singkat anak keluar.");
      const item = await tandaiKeluar(id, alasan);
      await catatLog(cek.sesi.akunId, "siswa.keluar", { objek: "siswa", objekId: id, detail: { alasan: item.alasanKeluar } });
      return NextResponse.json({ item });
    }

    if (body.aksi === "nonaktif") {
      const alasan = typeof body.alasan === "string" ? body.alasan : "";
      if (!alasan.trim()) throw new SiswaError("Isi alasan singkat anak dinonaktifkan.");
      const item = await nonaktifkan(id, alasan);
      await catatLog(cek.sesi.akunId, "siswa.nonaktif", { objek: "siswa", objekId: id, detail: { alasan: item.alasanKeluar } });
      return NextResponse.json({ item });
    }

    if (body.aksi === "aktifkan") {
      const config = await getJadwalConfig();
      const sesiId = typeof body.sesiId === "string" && body.sesiId ? body.sesiId : undefined;
      const item = await aktifkanLagi(id, new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const)), sesiId);
      await catatLog(cek.sesi.akunId, "siswa.aktifkan", { objek: "siswa", objekId: id });
      return NextResponse.json({ item });
    }

    if (body.aksi === "ubah") {
      const data: { tanggalLahir?: string | null; tanggalMasuk?: string; aksesSampai?: string | null } = {};
      if (body.tanggalLahir !== undefined) data.tanggalLahir = typeof body.tanggalLahir === "string" && body.tanggalLahir ? body.tanggalLahir : null;
      if (typeof body.tanggalMasuk === "string" && body.tanggalMasuk) data.tanggalMasuk = body.tanggalMasuk;
      if (body.aksesSampai !== undefined) {
        if (cek.sesi.peran !== "admin") throw new SiswaError("Batas akses alumni hanya bisa diubah admin.", 403);
        data.aksesSampai = typeof body.aksesSampai === "string" && body.aksesSampai ? body.aksesSampai : null;
      }
      const item = await ubahDataTambahan(id, data);
      await catatLog(cek.sesi.akunId, "siswa.ubah", { objek: "siswa", objekId: id, detail: data });
      return NextResponse.json({ item });
    }

    if (body.aksi === "buat_akun") {
      if (cek.sesi.peran !== "admin") throw new SiswaError("Membuat akun orang tua hanya untuk Master.", 403);
      if (sebelum.status !== "aktif" && sebelum.status !== "nonaktif") throw new SiswaError("Akun hanya dibuat untuk anak yang masih aktif atau nonaktif sementara.", 409);
      const akunOrtu = await siapkanAkunOrtu(id, cek.sesi.akunId);
      return NextResponse.json({ akunOrtu }, { headers: TANPA_CACHE });
    }

    throw new SiswaError("Aksi tidak dikenal.");
  } catch (e) {
    return responsGalat(e, "mengubah data siswa");
  }
}
