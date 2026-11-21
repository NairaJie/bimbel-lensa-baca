import { connection, NextResponse } from "next/server";
import { bangunJadwal } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";

// Jadwal dan angka slot untuk website. Angka diubah admin; tidak berubah otomatis dari pendaftar online.
export async function GET() {
  await connection();
  const data = bangunJadwal(await getJadwalConfig());
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}
