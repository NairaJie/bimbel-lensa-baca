import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { periksaCsv } from "@/lib/imporSiswa";
import { hitungSiswaPerSesi, imporSiswa, SiswaError } from "@/lib/siswaStore";
import { getJadwalConfig } from "@/lib/slotStore";

const BATAS_BODY = 600_000; // sekitar 500 baris

// Satu pintu untuk impor: simpan=false hanya memeriksa file (pratinjau), simpan=true menyimpan bila semuanya benar.
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }
  try {
    const teks = await request.text().catch(() => "");
    if (!teks || teks.length > BATAS_BODY) throw new SiswaError("File terlalu besar atau kosong.");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(teks) as Record<string, unknown>;
    } catch {
      throw new SiswaError("Format permintaan tidak valid.");
    }
    const csv = typeof body.csv === "string" ? body.csv : "";
    const mode = body.mode === "ganti" ? "ganti" : "tambah";
    const simpan = body.simpan === true;

    const config = await getJadwalConfig();
    const hasil = periksaCsv(csv, config);

    // Kapasitas dihitung bersama anak yang sudah ada (mode tambah).
    const ada = mode === "tambah" ? await hitungSiswaPerSesi() : {};
    const kapasitas = new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const));
    const galatSesi = hasil.perSesi
      .filter((s) => s.jumlah + (ada[s.sesiId] ?? 0) > s.kapasitas)
      .map((s) => `${s.label}: ${s.jumlah + (ada[s.sesiId] ?? 0)} anak, kapasitas hanya ${s.kapasitas}.`);

    const bisaDisimpan = hasil.galat.length === 0 && galatSesi.length === 0 && hasil.daftar.length > 0;
    let tersimpan = 0;
    if (simpan && bisaDisimpan) tersimpan = (await imporSiswa(hasil.daftar, mode, kapasitas)).jumlah;

    return NextResponse.json({
      jumlahBaris: hasil.daftar.length,
      bisaDisimpan,
      tersimpan,
      galat: hasil.galat.slice(0, 50),
      totalGalat: hasil.galat.length,
      galatSesi,
      perSesi: hasil.perSesi.map((s) => ({ ...s, sudahAda: ada[s.sesiId] ?? 0 })),
    });
  } catch (e) {
    if (e instanceof SiswaError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error("Gagal impor daftar anak:", e instanceof Error ? e.message : "galat tidak dikenal");
    return NextResponse.json({ error: "Terjadi kesalahan di server. Coba lagi." }, { status: 500 });
  }
}
