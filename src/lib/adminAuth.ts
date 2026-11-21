import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "lb_admin_session";
const MAX_AGE_SECONDS = 60 * 60 * 12; // 12 jam

function getAdminUsername(): string {
  return process.env.ADMIN_USERNAME || "admin";
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || "lensabaca2026";
}

function getSessionSecret(): string {
  return process.env.ADMIN_SESSION_SECRET || "lb-prototipe-session-secret-ganti-di-env";
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function signToken(payload: string): string {
  const sig = createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

function parseToken(token: string): { username: string } | null {
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);

  const expected = createHmac("sha256", getSessionSecret()).update(payload).digest("hex");
  if (!safeEqual(sig, expected)) return null;

  const sep = payload.lastIndexOf("|");
  if (sep <= 0) return null;
  const username = payload.slice(0, sep);
  const expiresAt = Number(payload.slice(sep + 1));
  if (!username || !Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  return { username };
}

export function verifyAdminCredentials(username: string, password: string): boolean {
  const userOk = safeEqual(username.trim(), getAdminUsername());
  const passOk = safeEqual(password, getAdminPassword());
  return userOk && passOk;
}

export async function getAdminSession(): Promise<{ username: string } | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return parseToken(token);
}

export async function isAdminAuthenticated(): Promise<boolean> {
  return (await getAdminSession()) !== null;
}

export async function setAdminSessionCookie(username: string): Promise<void> {
  const expiresAt = Date.now() + MAX_AGE_SECONDS * 1000;
  const token = signToken(`${username.trim()}|${expiresAt}`);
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
