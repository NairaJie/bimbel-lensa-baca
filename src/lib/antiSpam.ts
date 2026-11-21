const WINDOW_MS = 10 * 60 * 1000; // 10 menit
const MAX_PER_WINDOW = 3;
const COOLDOWN_MS = 30 * 1000; // jeda minimal 30 detik antar pengiriman

const globalForRateLimit = globalThis as typeof globalThis & {
  __lbRateLimitMap?: Map<string, number[]>;
};

function getMap(): Map<string, number[]> {
  if (!globalForRateLimit.__lbRateLimitMap) {
    globalForRateLimit.__lbRateLimitMap = new Map();
  }
  return globalForRateLimit.__lbRateLimitMap;
}

export function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local-client";
}

export function checkAndRecordRateLimit(clientKey: string): { ok: true } | { ok: false; message: string } {
  const now = Date.now();
  const map = getMap();
  const history = (map.get(clientKey) ?? []).filter((ts) => now - ts < WINDOW_MS);

  const last = history[history.length - 1];
  if (last && now - last < COOLDOWN_MS) {
    const tungguDetik = Math.ceil((COOLDOWN_MS - (now - last)) / 1000);
    return {
      ok: false,
      message: `Mohon tunggu ${tungguDetik} detik sebelum mengirim pendaftaran lagi agar tidak terdeteksi spam.`,
    };
  }

  if (history.length >= MAX_PER_WINDOW) {
    return {
      ok: false,
      message: "Batas pengiriman pendaftaran tercapai sementara (maks. 3 kali per 10 menit). Coba lagi beberapa menit lagi.",
    };
  }

  history.push(now);
  map.set(clientKey, history);
  return { ok: true };
}

