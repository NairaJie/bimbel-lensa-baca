import { NextResponse } from "next/server";
import { clearAdminSessionCookie, setAdminSessionCookie, verifyAdminCredentials } from "@/lib/adminAuth";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const username =
    typeof body === "object" && body !== null && "username" in body && typeof body.username === "string"
      ? body.username
      : "";
  const password =
    typeof body === "object" && body !== null && "password" in body && typeof body.password === "string"
      ? body.password
      : "";

  if (!username.trim() || !password || !verifyAdminCredentials(username, password)) {
    return NextResponse.json({ error: "Nama akun atau kata sandi salah." }, { status: 401 });
  }

  await setAdminSessionCookie(username);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
