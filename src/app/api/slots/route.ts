import { connection, NextResponse } from "next/server";
import { listPendaftar } from "@/lib/pendaftarStore";
import { hitungJadwalDenganTerisi } from "@/lib/slotHelper";
import { listSlotConfigs } from "@/lib/slotStore";

export async function GET() {
  await connection();
  const [items, slotConfigs] = await Promise.all([listPendaftar(), listSlotConfigs()]);
  const data = hitungJadwalDenganTerisi(items, slotConfigs);
  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}

