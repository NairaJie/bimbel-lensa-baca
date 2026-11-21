import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { rahasiaServer } from "@/lib/adminAuth";

const MIN_FILL_MS = 2000; // Manusia butuh minimal 2 detik mengisi formulir
const CHALLENGE_TTL_MS = 30 * 60 * 1000; // 30 menit

async function sign(payload: string): Promise<string> {
  const secret = await rahasiaServer();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET belum dikonfigurasi.");
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export async function createHumanChallenge(): Promise<{ token: string }> {
  const issuedAt = Date.now();
  const nonce = randomInt(1000, 9999);
  const payload = `${issuedAt}|${nonce}`;
  const token = Buffer.from(`${payload}.${await sign(payload)}`).toString("base64url");
  return { token };
}

export async function verifyHumanChallenge(token: string): Promise<{ ok: boolean; reason?: string }> {
  if (!token) {
    return { ok: false, reason: "Sesi formulir belum siap. Muat ulang halaman lalu coba lagi." };
  }

  let decoded = "";
  try {
    decoded = Buffer.from(token, "base64url").toString("utf8");
  } catch {
    return { ok: false, reason: "Token formulir tidak valid. Muat ulang halaman ya." };
  }

  const dot = decoded.lastIndexOf(".");
  if (dot <= 0) {
    return { ok: false, reason: "Token formulir tidak valid." };
  }

  const payload = decoded.slice(0, dot);
  const sig = decoded.slice(dot + 1);
  let harapan = "";
  try {
    harapan = await sign(payload);
  } catch {
    return { ok: false, reason: "Formulir belum dikonfigurasi. Hubungi admin." };
  }
  if (!safeEqual(sig, harapan)) {
    return { ok: false, reason: "Token formulir tidak valid. Muat ulang halaman ya." };
  }

  const parts = payload.split("|");
  if (parts.length !== 2) {
    return { ok: false, reason: "Token formulir tidak valid." };
  }

  const issuedAt = Number(parts[0]);
  const elapsed = Date.now() - issuedAt;
  if (!Number.isFinite(issuedAt) || elapsed < 0 || elapsed > CHALLENGE_TTL_MS) {
    return { ok: false, reason: "Sesi formulir sudah kedaluwarsa. Muat ulang halaman lalu kirim kembali ya." };
  }

  if (elapsed < MIN_FILL_MS) {
    return { ok: false, reason: "Pengiriman terlalu cepat. Periksa kembali data Anda lalu kirim lagi." };
  }

  return { ok: true };
}
