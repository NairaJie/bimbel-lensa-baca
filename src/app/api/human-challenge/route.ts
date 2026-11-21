import { connection, NextResponse } from "next/server";
import { createHumanChallenge } from "@/lib/humanChallenge";

export async function GET() {
  await connection();
  const challenge = createHumanChallenge();
  return NextResponse.json(challenge, {
    headers: { "Cache-Control": "no-store" },
  });
}

