import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";

const COOKIE_NAME = "lb_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

// Kredensial admin dibaca dari data/admin.json (dibuat dengan `npm run admin:set`, di-ignore git, berisi hash
// kata sandi, bukan kata sandi asli). Jika file itu tidak ada, dipakai variabel lingkungan sebagai cadangan:
//   ADMIN_USERNAME, ADMIN_SESSION_SECRET (min. 32 karakter), ADMIN_PASSWORD_HASH atau ADMIN_PASSWORD (hanya lokal).
// Tidak ada nilai bawaan di kode.
type KonfigAdmin = { username: string; passwordHash?: string; password?: string; secret: string };

const FILE_ADMIN = path.join(process.cwd(), "data", "admin.json");

function bacaFile(): KonfigAdmin | null {
  try {
    const j = JSON.parse(readFileSync(FILE_ADMIN, "utf8")) as { username?: string; passwordHash?: string; sessionSecret?: string };
    if (j.username && j.passwordHash && j.sessionSecret && j.sessionSecret.length >= 32) {
      return { username: j.username.trim(), passwordHash: j.passwordHash, secret: j.sessionSecret };
    }
  } catch {
    // file belum ada
  }
  return null;
}

function bacaKonfig(): KonfigAdmin | null {
  const dariFile = bacaFile();
  if (dariFile) return dariFile;
  const username = process.env.ADMIN_USERNAME?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const passwordHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !secret || secret.length < 32) return null;
  if (!passwordHash && !password) return null;
  return { username, secret, passwordHash: passwordHash || undefined, password: password || undefined };
}

export function adminTerkonfigurasi(): boolean {
  return bacaKonfig() !== null;
}

// Rahasia untuk token lain (mis. token pengisian formulir). Null jika belum dikonfigurasi.
export function rahasiaServer(): string | null {
  return bacaKonfig()?.secret ?? null;
}

function samaPersis(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function cekHash(password: string, simpan: string): boolean {
  // Format: scrypt$<salt hex>$<hash hex>
  const [skema, salt, hash] = simpan.split("$");
  if (skema !== "scrypt" || !salt || !hash) return false;
  try {
    const hasil = scryptSync(password, Buffer.from(salt, "hex"), hash.length / 2);
    return timingSafeEqual(hasil, Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

function tandatangani(payload: string, secret: string): string {
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("hex")}`;
}

function bacaToken(token: string, secret: string): { username: string } | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const harapan = createHmac("sha256", secret).update(payload).digest("hex");
  if (!samaPersis(sig, harapan)) return null;

  const sep = payload.lastIndexOf("|");
  if (sep <= 0) return null;
  const username = payload.slice(0, sep);
  const kedaluwarsa = Number(payload.slice(sep + 1));
  if (!username || !Number.isFinite(kedaluwarsa) || kedaluwarsa <= Date.now()) return null;
  return { username };
}

export type HasilLogin = "ok" | "salah" | "belum_dikonfigurasi";

export function verifyAdminCredentials(username: string, password: string): HasilLogin {
  const konfig = bacaKonfig();
  if (!konfig) return "belum_dikonfigurasi";
  const userOk = samaPersis(username.trim(), konfig.username);
  const passOk = konfig.passwordHash ? cekHash(password, konfig.passwordHash) : samaPersis(password, konfig.password ?? "");
  return userOk && passOk ? "ok" : "salah";
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const konfig = bacaKonfig();
  if (!konfig) return null;
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const sesi = bacaToken(token, konfig.secret);
  // Sesi hanya sah untuk akun yang sedang dikonfigurasi.
  return sesi && samaPersis(sesi.username, konfig.username) ? sesi : null;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const konfig = bacaKonfig();
  if (!konfig) throw new Error("Admin belum dikonfigurasi.");
  const kedaluwarsa = Date.now() + MAX_AGE_SECONDS * 1000;
  const token = tandatangani(`${username.trim()}|${kedaluwarsa}`, konfig.secret);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}
