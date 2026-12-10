import { NextResponse } from "next/server";
import { PERAN_ADMIN, wajibStaf } from "@/lib/auth";
import { tulisCsv } from "@/lib/csv";
import { KOLOM_TEMPLAT } from "@/lib/imporSiswa";
import { catatLog } from "@/lib/logStore";
import { listDataSiswa } from "@/lib/siswaStore";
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

const tglIndo = (t: string | null) => (t ? t.split("-").reverse().join("/") : "");
const LABEL: Record<string, string> = { aktif: "Aktif", nonaktif: "Nonaktif", lulus: "Lulus", keluar: "Keluar" };

// Ekspor Data Siswa (Master, berisi nomor HP). ?format=templat → judul kolom saja. ?status=aktif|nonaktif|lulus|keluar
// menyaring. File bisa diimpor lagi (kolom info di belakang diabaikan; anak yang sudah ada dilewati).
export async function GET(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  const q = new URL(request.url).searchParams;
  const tanggal = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  if (q.get("format") === "templat") {
    return unduh("templat-data-siswa.csv", tulisCsv([KOLOM_TEMPLAT, ["Contoh Nama Anak", "21/08/2019", "Ibu Contoh", "081200000000", "Miss Rina", "Sesi 1", tglIndo(tanggal), ""]]));
  }
  const status = q.get("status");
  const [config, semua] = await Promise.all([getJadwalConfig(), listDataSiswa()]);
  const sesiPerId = new Map(config.sesi.map((s) => [s.id, s] as const));
  const daftar = status && LABEL[status] ? semua.filter((s) => s.status === status) : semua;
  const baris = [
    [...KOLOM_TEMPLAT, "Status", "Tanggal selesai", "Alasan", "Username orang tua"],
    ...daftar.map((x) => {
      const s = sesiPerId.get(x.sesiId);
      return [
        x.namaAnak,
        tglIndo(x.tanggalLahir),
        x.namaOrtu,
        x.noHp,
        s?.pengajar ?? "",
        s ? `${s.kelas} (${s.mulai}–${s.selesai})` : x.sesiId,
        tglIndo(x.tanggalMasuk),
        x.catatan,
        LABEL[x.status] ?? x.status,
        tglIndo(x.tanggalSelesai),
        x.alasanKeluar,
        x.akun?.username ?? "",
      ];
    }),
  ];
  await catatLog(cek.sesi.akunId, "siswa.ekspor", { objek: "siswa", detail: { jumlah: daftar.length, status: status || "semua" } });
  return unduh(`data-siswa-${status && LABEL[status] ? `${status}-` : ""}${tanggal}.csv`, tulisCsv(baris));
}
