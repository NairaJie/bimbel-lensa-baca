import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { formatTanggalIndo } from "@/lib/formatPendaftar";
import { listPendaftar } from "@/lib/pendaftarStore";
import { labelHubungan, labelStatus, statusValid } from "@/lib/statusPendaftar";

// Cegah "formula injection" saat CSV dibuka di Excel/Sheets: sel yang diawali = + - @ diberi tanda kutip.
function sel(nilai: string | undefined): string {
  let t = (nilai ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return `"${t.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const url = new URL(request.url);
  const status = url.searchParams.get("status");
  const sesi = url.searchParams.get("sesi");

  const semua = await listPendaftar();
  const items = semua.filter((p) => {
    if (status && statusValid(status) && p.status !== status) return false;
    if (sesi && p.sesiId !== sesi) return false;
    return true;
  });

  const kepala = [
    "Kode",
    "Waktu daftar",
    "Status",
    "Sumber",
    "Nama anak",
    "Tempat lahir",
    "Tanggal lahir",
    "Nama orang tua/wali",
    "Hubungan",
    "Alamat",
    "No. HP/WhatsApp",
    "Sesi",
    "Catatan internal",
    "Pesan untuk orang tua",
    "Persetujuan data",
  ];

  const baris = items.map((p) =>
    [
      p.kode,
      p.dibuatPada,
      labelStatus[p.status],
      p.sumber === "manual" ? "Manual (admin)" : "Formulir online",
      p.namaAnak,
      p.tempatLahir,
      formatTanggalIndo(p.tanggalLahir),
      p.namaOrtu,
      p.hubungan ? labelHubungan[p.hubungan] : "",
      p.alamat,
      p.noHp,
      p.sesiLabel,
      p.catatanAdmin,
      p.pesanOrtu,
      p.persetujuanPada,
    ]
      .map((v) => sel(v))
      .join(","),
  );

  // BOM supaya Excel membaca UTF-8 dengan benar
  const csv = `﻿${[kepala.map(sel).join(","), ...baris].join("\r\n")}\r\n`;
  const tanggal = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pendaftar-${tanggal}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
