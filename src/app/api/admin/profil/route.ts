import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { getAkun, ubahProfilSendiri } from "@/lib/akunStore";
import { bacaJson, responsGalat, TANPA_CACHE } from "@/lib/apiBantu";
import { batasiLaju, kunciKlien, sudahTerbatas } from "@/lib/rateLimit";
import { prosesGantiSandi } from "@/lib/gantiSandiApi";

// Profil Saya: data akun sendiri, ubah nama/username (PATCH), dan ganti kata sandi (POST). Staf.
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

export async function PATCH(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  try {
    const klien = kunciKlien(request);
    const limit = await sudahTerbatas("profil", klien, 10);
    if (!limit.ok) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
    const body = await bacaJson(request, 2_000);
    try {
      const akun = await ubahProfilSendiri(cek.sesi.akunId, { nama: body.nama, username: body.username, sandi: body.sandi });
      return NextResponse.json({ akun }, { headers: TANPA_CACHE });
    } catch (e) {
      await batasiLaju("profil", klien, 10, 10 * 60);
      throw e;
    }
  } catch (e) {
    return responsGalat(e, "mengubah profil");
  }
}
