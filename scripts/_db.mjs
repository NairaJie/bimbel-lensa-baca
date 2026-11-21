// Pembantu untuk skrip: memuat .env.local (jika ada) lalu membuka koneksi ke DATABASE_URL.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";

export function muatEnv() {
  for (const nama of [".env.local", ".env"]) {
    const file = path.join(process.cwd(), nama);
    if (!existsSync(file)) continue;
    for (const baris of readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = baris.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!m || baris.trim().startsWith("#")) continue;
      if (process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

export function bukaDb() {
  muatEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL belum diisi. Isi di .env.local (lihat docs/SUPABASE_SETUP.md).");
    process.exit(1);
  }
  return postgres(url, { max: 1, prepare: false, onnotice: () => undefined, connect_timeout: 15 });
}
