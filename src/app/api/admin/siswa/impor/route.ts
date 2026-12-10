import { NextResponse } from "next/server";
import { responsGalat } from "@/lib/apiBantu";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { kunciAnak, periksaCsv } from "@/lib/imporSiswa";
import { catatLog } from "@/lib/logStore";
import { hitungSiswaPerSesi, imporSiswa, kunciSiswaAda, SiswaError } from "@/lib/siswaStore";
import { getJadwalConfig } from "@/lib/slotStore";

const BATAS_BODY = 600_000; // sekitar 500 baris

// Impor data siswa (Master). simpan=false: hanya pratinjau. simpan=true: simpan bila tidak ada kesalahan.
// Anak yang sudah tercatat (nama + HP sama, status apa pun) dilewati, bukan digandakan.
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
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
    const config = await getJadwalConfig();
    const hasil = periksaCsv(csv, config);

    const sudahAda = await kunciSiswaAda();
    const dilewati = hasil.daftar.filter((d) => sudahAda.has(kunciAnak(d.namaAnak, d.noHp)));
    const baru = hasil.daftar.filter((d) => !sudahAda.has(kunciAnak(d.namaAnak, d.noHp)));

    const terisi = await hitungSiswaPerSesi();
    const hitung = new Map<string, number>();
    for (const d of baru) hitung.set(d.sesiId, (hitung.get(d.sesiId) ?? 0) + 1);
    const perSesi = config.sesi
      .filter((s) => hitung.has(s.id))
      .map((s) => ({ label: `${s.pengajar} · ${s.kelas}`, jumlah: hitung.get(s.id) ?? 0, sudahAda: terisi[s.id] ?? 0, kapasitas: s.kapasitas }));
    const galatSesi = perSesi
      .filter((s) => s.jumlah + s.sudahAda > s.kapasitas)
      .map((s) => `${s.label}: jadi ${s.jumlah + s.sudahAda} anak, kapasitas hanya ${s.kapasitas}.`);

    const bisaDisimpan = hasil.galat.length === 0 && galatSesi.length === 0 && baru.length > 0;
    let tersimpan = 0;
    if (body.simpan === true) {
      if (!bisaDisimpan) {
        throw new SiswaError(
          hasil.galat.length + galatSesi.length > 0 ? "Perbaiki dulu kesalahan di file sebelum menyimpan." : "Semua anak di file ini sudah tercatat, tidak ada yang ditambahkan.",
        );
      }
      tersimpan = await imporSiswa(baru, new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const)));
      await catatLog(cek.sesi.akunId, "siswa.impor", { objek: "siswa", detail: { jumlah: tersimpan, dilewati: dilewati.length } });
    }

    return NextResponse.json({
      jumlahBaru: baru.length,
      dilewati: dilewati.map((d) => ({ baris: d.baris, namaAnak: d.namaAnak })).slice(0, 50),
      totalDilewati: dilewati.length,
      contoh: baru.slice(0, 8).map((d) => ({ baris: d.baris, namaAnak: d.namaAnak, namaOrtu: d.namaOrtu, sesiId: d.sesiId })),
      bisaDisimpan,
      tersimpan,
      galat: hasil.galat.slice(0, 50),
      totalGalat: hasil.galat.length,
      galatSesi,
      perSesi,
    });
  } catch (e) {
    return responsGalat(e, "mengimpor data siswa");
  }
}
