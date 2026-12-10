import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { getAkun } from "@/lib/akunStore";
import { TANPA_CACHE } from "@/lib/apiBantu";
import { prosesGantiSandi } from "@/lib/gantiSandiApi";

// Profil Saya: data akun sendiri dan ganti kata sandi (staf).
export async function GET() {
  const cek = await wajibStaf(PERAN_STAF, true);
  if (!cek.ok) return cek.res;
  return NextResponse.json({ akun: await getAkun(cek.sesi.akunId) }, { headers: TANPA_CACHE });
}

export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_STAF, true);
  if (!cek.ok) return cek.res;
  return prosesGantiSandi(request, cek.sesi.akunId, true);
}
