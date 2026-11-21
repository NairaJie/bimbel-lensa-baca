import { NextResponse } from "next/server";
import { clearAdminSessionCookie, setAdminSessionCookie, verifyAdminCredentials } from "@/lib/adminAuth";
import { batasiLaju, kunciKlien, sudahTerbatas } from "@/lib/rateLimit";

export async function POST(request: Request) {
  // Batasi percobaan GAGAL (maks. 10 per 10 menit per IP) agar kata sandi tidak bisa ditebak berulang.
  // Login yang berhasil tidak dihitung.
  const klien = kunciKlien(request);
  const limit = await sudahTerbatas("login", klien, 10);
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
    await batasiLaju("login", klien, 10, 10 * 60);
    return NextResponse.json({ error: "Nama akun atau kata sandi salah." }, { status: 401 });
  }

  const hasil = await verifyAdminCredentials(username, password);
  if (hasil === "belum_dikonfigurasi") {
    return NextResponse.json(
      { error: "Admin belum siap: pastikan database terhubung dan akun admin sudah dibuat (`npm run admin:set`, lihat docs/SUPABASE_SETUP.md)." },
      { status: 503 },
    );
  }
  if (hasil !== "ok") {
    await batasiLaju("login", klien, 10, 10 * 60);
    return NextResponse.json({ error: "Nama akun atau kata sandi salah." }, { status: 401 });
  }

  await setAdminSessionCookie(username);
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
