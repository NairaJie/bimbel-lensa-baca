import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { bacaDokumen, sql } from "@/lib/db";

const COOKIE_NAME = "lb_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

// Akun admin disimpan di database (tabel admin_users, hanya hash kata sandi) dan rahasia sesi di app_settings.
// Buat/ubah akun dengan `npm run admin:set -- <username> "<kata-sandi>"`.
// Cadangan lewat variabel lingkungan jika database belum berisi akun:
//   ADMIN_USERNAME, ADMIN_SESSION_SECRET (min. 32 karakter), ADMIN_PASSWORD_HASH atau ADMIN_PASSWORD (hanya lokal).
// Tidak ada nilai bawaan di kode.
type Akun = { hash?: string; plain?: string };
type KonfigAdmin = { akun: Map<string, Akun>; secret: string };

const g = globalThis as typeof globalThis & { __lbAdminCfg?: { dibaca: number; nilai: KonfigAdmin | null } };
const TTL_MS = 10_000; // perubahan kata sandi berlaku paling lambat 10 detik

async function dariDatabase(): Promise<KonfigAdmin | null> {
  try {
    const users = await sql()<{ username: string; password_hash: string }[]>`select username, password_hash from admin_users`;
    const rahasia = await bacaDokumen<{ secret?: string }>("session_secret");
    if (users.length === 0 || !rahasia?.secret || rahasia.secret.length < 32) return null;
    return { akun: new Map(users.map((u) => [u.username, { hash: u.password_hash }])), secret: rahasia.secret };
  } catch {
    return null; // database belum siap
  }
}

function dariEnv(): KonfigAdmin | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const hash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const plain = process.env.ADMIN_PASSWORD;
  if (!username || !secret || secret.length < 32 || (!hash && !plain)) return null;
  return { akun: new Map([[username, { hash: hash || undefined, plain: hash ? undefined : plain }]]), secret };
}

async function bacaKonfig(): Promise<KonfigAdmin | null> {
  const sekarang = Date.now();
  if (g.__lbAdminCfg && sekarang - g.__lbAdminCfg.dibaca < TTL_MS) return g.__lbAdminCfg.nilai;
  const nilai = (await dariDatabase()) ?? dariEnv();
  g.__lbAdminCfg = { dibaca: sekarang, nilai };
  return nilai;
}

export async function adminTerkonfigurasi(): Promise<boolean> {
  return (await bacaKonfig()) !== null;
}

// Rahasia untuk token lain (mis. token pengisian formulir). Null jika belum dikonfigurasi.
export async function rahasiaServer(): Promise<string | null> {
  return (await bacaKonfig())?.secret ?? null;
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

// Hash palsu agar waktu pemeriksaan tetap sama walaupun nama akun tidak ada.
const HASH_PALSU = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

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

export async function verifyAdminCredentials(username: string, password: string): Promise<HasilLogin> {
  const konfig = await bacaKonfig();
  if (!konfig) return "belum_dikonfigurasi";
  const nama = username.trim();
  const akun = konfig.akun.get(nama);
  let passOk: boolean;
  if (!akun) {
    cekHash(password, HASH_PALSU);
    passOk = false;
  } else if (akun.hash) {
    passOk = cekHash(password, akun.hash);
  } else {
    passOk = samaPersis(password, akun.plain ?? "");
  }
  return akun && passOk ? "ok" : "salah";
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const konfig = await bacaKonfig();
  if (!konfig) return null;
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const sesi = bacaToken(token, konfig.secret);
  // Sesi hanya sah untuk akun yang masih ada.
  return sesi && konfig.akun.has(sesi.username) ? sesi : null;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const konfig = await bacaKonfig();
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
