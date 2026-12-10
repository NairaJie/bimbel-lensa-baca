import { NextResponse } from "next/server";
import { hapusCookieSesi, normalisasiUsername, pasangCookieSesi, periksaLogin } from "@/lib/auth";
import { catatLog } from "@/lib/logStore";
import { batasiLaju, kunciKlien, sudahTerbatas } from "@/lib/rateLimit";
import { createHash } from "node:crypto";

// Login staf (/api/admin/login) dan orang tua (/api/masuk) memakai alur yang sama (UC-A03):
// - Percobaan GAGAL dibatasi 10 per 10 menit per IP dan per username (login berhasil tidak dihitung).
// - Pesan galat tidak membedakan username tidak ada dan sandi salah.

const MAKS_GAGAL = 10;
const JENDELA = 10 * 60;

function kunciUsername(u: string) {
  return createHash("sha256").update(normalisasiUsername(u)).digest("hex").slice(0, 32);
}

export async function prosesLogin(request: Request, kelompok: "staf" | "ortu"): Promise<NextResponse> {
  const lingkup = kelompok === "ortu" ? "login-ortu" : "login";
  const klien = kunciKlien(request);

  let body: Record<string, unknown> = {};
  try {
    const nilai = (await request.json()) as unknown;
    if (typeof nilai === "object" && nilai !== null) body = nilai as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }
  const username = typeof body.username === "string" ? body.username : "";
  const password = typeof body.password === "string" ? body.password : "";
  const kUser = kunciUsername(username);

  for (const [l, k] of [[`${lingkup}-ip`, klien], [`${lingkup}-user`, kUser]] as const) {
    const limit = await sudahTerbatas(l, k, MAKS_GAGAL);
    if (!limit.ok) {
      return NextResponse.json(
        { error: "Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi." },
        { status: 429, headers: { "Retry-After": String(limit.tungguDetik) } },
      );
    }
  }

  const gagal = async (pesan = "Username atau kata sandi salah.", status = 401) => {
    await batasiLaju(`${lingkup}-ip`, klien, MAKS_GAGAL, JENDELA);
    await batasiLaju(`${lingkup}-user`, kUser, MAKS_GAGAL, JENDELA);
    return NextResponse.json({ error: pesan }, { status });
  };

  if (!username.trim() || !password || username.length > 100 || password.length > 200) return gagal();

  const hasil = await periksaLogin(username, password, kelompok);
  if (hasil.status === "belum_dikonfigurasi") {
    return NextResponse.json(
      { error: "Sistem belum siap: pastikan database terhubung dan akun admin sudah dibuat (lihat docs/SUPABASE_SETUP.md)." },
      { status: 503 },
    );
  }
  if (hasil.status === "salah") return gagal();
  if (hasil.status === "nonaktif") {
    return NextResponse.json({ error: "Akun ini sedang tidak aktif. Silakan hubungi admin.", kode: "nonaktif" }, { status: 403 });
  }
  if (hasil.status === "akses_berakhir") {
    return NextResponse.json({ error: "Akses sudah berakhir, hubungi admin.", kode: "akses_berakhir" }, { status: 403 });
  }

  await pasangCookieSesi(hasil.akunId, hasil.peran, hasil.versiSandi);
  if (kelompok === "staf") await catatLog(hasil.akunId, "akun.login");
  return NextResponse.json({ ok: true, wajibGantiSandi: hasil.wajibGantiSandi });
}

export async function prosesLogout(kelompok: "staf" | "ortu"): Promise<NextResponse> {
  await hapusCookieSesi(kelompok);
  return NextResponse.json({ ok: true });
}
