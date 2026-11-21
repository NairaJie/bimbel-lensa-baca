// Verifikasi token Cloudflare Turnstile di server.
// Kunci rahasia dibaca dari TURNSTILE_SECRET_KEY (jangan di-commit).

export type HasilTurnstile = { ok: true } | { ok: false; alasan: string };

export function turnstileAktif(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY);
}

export async function verifikasiTurnstile(token: string, ip?: string): Promise<HasilTurnstile> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Tanpa kunci: hanya boleh saat pengembangan. Di produksi pendaftaran ditolak (gagal tertutup).
    if (process.env.NODE_ENV === "production") {
      return { ok: false, alasan: "Verifikasi keamanan belum dikonfigurasi. Hubungi admin." };
    }
    return { ok: true };
  }
  if (!token) return { ok: false, alasan: "Verifikasi keamanan belum selesai. Muat ulang halaman lalu coba lagi." };

  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    const data = (await res.json()) as { success?: boolean };
    if (data.success) return { ok: true };
    return { ok: false, alasan: "Verifikasi keamanan gagal. Muat ulang halaman lalu coba lagi." };
  } catch {
    return { ok: false, alasan: "Verifikasi keamanan tidak dapat dihubungi. Coba lagi sebentar lagi." };
  }
}
