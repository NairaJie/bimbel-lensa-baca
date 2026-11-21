import { connection, NextResponse } from "next/server";
import { createHumanChallenge } from "@/lib/humanChallenge";

export async function GET() {
  await connection();
  try {
    return NextResponse.json(await createHumanChallenge(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Formulir belum dikonfigurasi." }, { status: 503 });
  }
}
