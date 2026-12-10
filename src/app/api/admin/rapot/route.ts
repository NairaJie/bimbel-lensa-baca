import { NextResponse } from "next/server";
import { bacaJson, GalatPermintaan, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { catatLog } from "@/lib/logStore";
import { bukaRapot, daftarPenilaian, terbitMassal } from "@/lib/rapotStore";

// Penilaian (UC-R01, R06, R09). Guru dan Master.

// ?periode=<id> → daftar siswa + status rapot di periode itu
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const periodeId = wajibUuid(new URL(request.url).searchParams.get("periode"), "Periode tidak ditemukan.");
    return NextResponse.json({ items: await daftarPenilaian(periodeId) }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca daftar penilaian");
  }
}

// { aksi: "buka", siswaId, periodeId } → buka/buat draf
// { aksi: "terbit_massal", periodeId, sesiId? } → terbitkan semua draf yang tidak kosong
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const periodeId = wajibUuid(body.periodeId, "Periode tidak ditemukan.");
    if (body.aksi === "buka") {
      const rapot = await bukaRapot(wajibUuid(body.siswaId, "Siswa tidak ditemukan."), periodeId, cek.sesi);
      return NextResponse.json({ rapot }, { headers: TANPA_CACHE });
    }
    if (body.aksi === "terbit_massal") {
      const sesiId = typeof body.sesiId === "string" && body.sesiId ? body.sesiId.slice(0, 80) : null;
      const hasil = await terbitMassal(periodeId, sesiId, cek.sesi);
      if (hasil.terbit > 0) {
        await catatLog(cek.sesi.akunId, "rapot.terbit_massal", { objek: "periode", objekId: periodeId, detail: { ...hasil, sesi: sesiId } });
      }
      return NextResponse.json(hasil);
    }
    throw new GalatPermintaan("Aksi tidak dikenal.");
  } catch (e) {
    return responsGalat(e, "memproses penilaian");
  }
}
