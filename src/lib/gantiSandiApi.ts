import { NextResponse } from "next/server";
import { gantiSandiSendiri, pasangCookieSesi } from "@/lib/auth";
import { bacaJson, responsGalat } from "@/lib/apiBantu";
import { catatLog } from "@/lib/logStore";
import { batasiLaju, kunciKlien, sudahTerbatas } from "@/lib/rateLimit";

// Ganti sandi oleh pemilik akun. Setelah berhasil, versi sandi naik (sesi di perangkat lain gugur) dan cookie
// perangkat ini diperbarui supaya tetap masuk.
export async function prosesGantiSandi(request: Request, akunId: string, catat: boolean): Promise<NextResponse> {
  try {
    const klien = kunciKlien(request);
    const limit = await sudahTerbatas("ganti-sandi", klien, 10);
    if (!limit.ok) return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
    const body = await bacaJson(request, 1_000);
    const lama = typeof body.lama === "string" ? body.lama : "";
    const baru = typeof body.baru === "string" ? body.baru : "";
    const hasil = await gantiSandiSendiri(akunId, lama, baru);
    if (!hasil.ok) {
      await batasiLaju("ganti-sandi", klien, 10, 10 * 60);
      return NextResponse.json({ error: hasil.error }, { status: 400 });
    }
    await pasangCookieSesi(akunId, hasil.peran, hasil.versiSandi);
    if (catat) await catatLog(akunId, "akun.ganti_sandi", { objek: "akun", objekId: akunId });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return responsGalat(e, "mengganti kata sandi");
  }
}
