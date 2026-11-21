import { createHash } from "node:crypto";

// Pembatas laju per kunci (biasanya IP). Memakai Upstash Redis lewat REST jika
// UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN diisi (tahan di server serverless),
// dan memakai memori proses sebagai cadangan (hanya cukup untuk satu server, mis. saat pengembangan).

export type HasilLimit = { ok: true } | { ok: false; tungguDetik: number };

const memori = (globalThis as typeof globalThis & { __lbRl2?: Map<string, { n: number; reset: number }> }).__lbRl2 ??
  new Map<string, { n: number; reset: number }>();
(globalThis as typeof globalThis & { __lbRl2?: typeof memori }).__lbRl2 = memori;

function hitMemori(kunci: string, maks: number, jendelaDetik: number): HasilLimit {
  const sekarang = Date.now();
  const ada = memori.get(kunci);
  if (!ada || ada.reset <= sekarang) {
    memori.set(kunci, { n: 1, reset: sekarang + jendelaDetik * 1000 });
    return { ok: true };
  }
  if (ada.n >= maks) return { ok: false, tungguDetik: Math.max(1, Math.ceil((ada.reset - sekarang) / 1000)) };
  ada.n += 1;
  return { ok: true };
}

async function hitUpstash(kunci: string, maks: number, jendelaDetik: number): Promise<HasilLimit | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["INCR", kunci],
        ["EXPIRE", kunci, jendelaDetik, "NX"],
        ["TTL", kunci],
      ]),
      signal: AbortSignal.timeout(3000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { result?: number }[];
    const n = Number(data[0]?.result ?? 0);
    const ttl = Number(data[2]?.result ?? jendelaDetik);
    if (n > maks) return { ok: false, tungguDetik: Math.max(1, ttl) };
    return { ok: true };
  } catch {
    return null; // gagal menghubungi Redis: pakai cadangan memori
  }
}

export function kunciKlien(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim() || "lokal";
  return createHash("sha256").update(ip).digest("hex").slice(0, 32); // IP tidak disimpan mentah
}

export async function batasiLaju(lingkup: string, kunci: string, maks: number, jendelaDetik: number): Promise<HasilLimit> {
  const k = `lb:rl:${lingkup}:${kunci}`;
  return (await hitUpstash(k, maks, jendelaDetik)) ?? hitMemori(k, maks, jendelaDetik);
}

// Hanya membaca: apakah kunci sudah mencapai batas? (tanpa menambah hitungan)
export async function sudahTerbatas(lingkup: string, kunci: string, maks: number): Promise<HasilLimit> {
  const k = `lb:rl:${lingkup}:${kunci}`;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) {
    try {
      const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["GET", k], ["TTL", k]]),
        signal: AbortSignal.timeout(3000),
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { result?: string | number | null }[];
        const n = Number(data[0]?.result ?? 0);
        if (n >= maks) return { ok: false, tungguDetik: Math.max(1, Number(data[1]?.result ?? 60)) };
        return { ok: true };
      }
    } catch {
      // pakai memori
    }
  }
  const ada = memori.get(k);
  if (ada && ada.reset > Date.now() && ada.n >= maks) {
    return { ok: false, tungguDetik: Math.max(1, Math.ceil((ada.reset - Date.now()) / 1000)) };
  }
  return { ok: true };
}
