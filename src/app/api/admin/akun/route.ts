import { NextResponse } from "next/server";
import { PERAN_ADMIN, PERAN_STAF, wajibStaf } from "@/lib/auth";
import { AkunError, aturSandi, buatAkunOrtuMassal, buatAkunStaf, listAkun, resetSandi, siapkanAkunOrtu, ubahAkun } from "@/lib/akunStore";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";

// Menu Akun (UC-A04, A05, A06). Admin: semua. Guru: hanya reset sandi akun orang tua (lewat Data Siswa).

export async function GET() {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    return NextResponse.json({ items: await listAkun() }, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "membaca akun");
  }
}

// { aksi: "buat_staf", nama, username, peran?, namaPengajar? } | { aksi: "buat_ortu", siswaId }
// | { aksi: "buat_ortu_massal" }: semua anak aktif/nonaktif yang belum punya akun
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    if (body.aksi === "buat_ortu") {
      const hasil = await siapkanAkunOrtu(typeof body.siswaId === "string" ? body.siswaId : "", cek.sesi.akunId);
      return NextResponse.json({ akunOrtu: hasil }, { status: 201, headers: TANPA_CACHE });
    }
    if (body.aksi === "buat_ortu_massal") {
      const hasil = await buatAkunOrtuMassal(cek.sesi);
      return NextResponse.json({ items: hasil }, { status: 201, headers: TANPA_CACHE });
    }
    if (body.aksi === "buat_staf") {
      const hasil = await buatAkunStaf({ nama: body.nama, username: body.username, peran: body.peran, namaPengajar: body.namaPengajar }, cek.sesi);
      return NextResponse.json(hasil, { status: 201, headers: TANPA_CACHE });
    }
    throw new AkunError("Aksi tidak dikenal.");
  } catch (e) {
    return responsGalat(e, "membuat akun");
  }
}

// { id, aksi: "reset" } (admin; guru untuk akun orang tua) | { id, aksi: "ubah", nama?, username?, aktif?, namaPengajar? } (admin)
// | { id, aksi: "atur_sandi", sandi, wajibGanti? } (admin)
export async function PATCH(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const body = await bacaJson(request);
    const id = typeof body.id === "string" ? body.id : "";
    if (body.aksi === "reset") {
      const hasil = await resetSandi(id, cek.sesi);
      return NextResponse.json(hasil, { headers: TANPA_CACHE });
    }
    if (body.aksi === "atur_sandi") {
      return NextResponse.json({ akun: await aturSandi(id, { sandi: body.sandi, wajibGanti: body.wajibGanti }, cek.sesi) }, { headers: TANPA_CACHE });
    }
    if (body.aksi === "ubah") {
      if (cek.sesi.peran !== "admin") throw new AkunError("Menu ini hanya untuk Master.", 403);
      return NextResponse.json({ akun: await ubahAkun(id, body, cek.sesi) });
    }
    throw new AkunError("Aksi tidak dikenal.");
  } catch (e) {
    return responsGalat(e, "mengubah akun");
  }
}
