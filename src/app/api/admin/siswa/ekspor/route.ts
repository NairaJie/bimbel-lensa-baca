import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { tulisCsv } from "@/lib/csv";
import { KOLOM_TEMPLAT } from "@/lib/imporSiswa";
import { listSiswa } from "@/lib/siswaStore";
import { getJadwalConfig } from "@/lib/slotStore";

function unduh(nama: string, isi: string) {
  return new NextResponse(isi, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${nama}"`,
      "Cache-Control": "no-store",
    },
  });
}

// ?format=daftar (satu baris per anak, bisa diimpor lagi) | jadwal (tabel sesi x pengajar) | templat (judul kolom saja)
export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }
  const format = new URL(request.url).searchParams.get("format");
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());

  if (format === "templat") return unduh("templat-daftar-anak-per-kelas.csv", tulisCsv([KOLOM_TEMPLAT]));

  const [config, semua] = await Promise.all([getJadwalConfig(), listSiswa()]);
  const urutPengajar = new Map(config.pengajar.map((p, i) => [p, i] as const));
  const sesiPerId = new Map(config.sesi.map((s) => [s.id, s] as const));

  if (format === "jadwal") {
    const jam = [...new Set(config.sesi.map((s) => `${s.mulai}–${s.selesai}`))].sort();
    const baris: string[][] = [["Sesi", ...config.pengajar]];
    for (const j of jam) {
      baris.push([
        j,
        ...config.pengajar.map((p) => {
          const sesi = config.sesi.find((s) => s.pengajar === p && `${s.mulai}–${s.selesai}` === j);
          if (!sesi) return "";
          const anak = semua.filter((x) => x.sesiId === sesi.id);
          return [`${anak.length}/${sesi.kapasitas} anak`, ...anak.map((x, i) => `${i + 1}. ${x.namaAnak}`)].join("\n");
        }),
      ]);
    }
    return unduh(`jadwal-kelas-${tanggal}.csv`, tulisCsv(baris));
  }

  const urut = semua
    .filter((x) => sesiPerId.has(x.sesiId))
    .sort((a, b) => {
      const sa = sesiPerId.get(a.sesiId)!;
      const sb = sesiPerId.get(b.sesiId)!;
      return (
        (urutPengajar.get(sa.pengajar) ?? 99) - (urutPengajar.get(sb.pengajar) ?? 99) ||
        sa.mulai.localeCompare(sb.mulai) ||
        a.namaAnak.localeCompare(b.namaAnak)
      );
    });
  const baris = [
    KOLOM_TEMPLAT,
    ...urut.map((x) => {
      const s = sesiPerId.get(x.sesiId)!;
      return [s.pengajar, s.kelas, x.namaAnak, x.namaOrtu, x.noHp, x.catatan];
    }),
  ];
  return unduh(`daftar-anak-per-kelas-${tanggal}.csv`, tulisCsv(baris));
}
