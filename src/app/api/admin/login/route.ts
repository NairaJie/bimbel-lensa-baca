import { NextResponse } from "next/server";
import { clearAdminSessionCookie, setAdminSessionCookie, verifyAdminCredentials } from "@/lib/adminAuth";
import { batasiLaju, kunciKlien } from "@/lib/rateLimit";

export async function POST(request: Request) {
  // Batasi percobaan masuk agar kata sandi tidak bisa ditebak berulang.
  const limit = await batasiLaju("login", kunciKlien(request), 8, 10 * 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(limit.tungguDetik) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const r = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const username = typeof r.username === "string" ? r.username : "";
  const password = typeof r.password === "string" ? r.password : "";

  if (!username.trim() || !password || username.length > 100 || password.length > 200) {
    return NextResponse.json({ error: "Nama akun atau kata sandi salah." }, { status: 401 });
  }

  const hasil = verifyAdminCredentials(username, password);
  if (hasil === "belum_dikonfigurasi") {
    return NextResponse.json(
      { error: "Admin belum dikonfigurasi di server. Isi variabel lingkungan admin (lihat .env.example)." },
      { status: 503 },
    );
  }
  if (hasil !== "ok") {
    return NextResponse.json({ error: "Nama akun atau kata sandi salah." }, { status: 401 });
  }

  await setAdminSessionCookie(username);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
