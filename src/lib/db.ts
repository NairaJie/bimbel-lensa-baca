import postgres from "postgres";

// Koneksi ke database PostgreSQL (Supabase) dari server. DATABASE_URL berisi connection string
// (di Supabase: Project Settings > Database > Connection string, pakai yang "Transaction pooler").
// Hanya dipakai di server; jangan pernah dikirim ke browser.

export class DbBelumDikonfigurasi extends Error {
  constructor() {
    super("DATABASE_URL belum diisi. Lihat docs/SUPABASE_SETUP.md.");
    this.name = "DbBelumDikonfigurasi";
  }
}

type Sql = ReturnType<typeof postgres>;
const g = globalThis as typeof globalThis & { __lbSql?: Sql };

function dbUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

export function dbTersedia(): boolean {
  return Boolean(dbUrl());
}

export function sql(): Sql {
  if (!g.__lbSql) {
    const url = dbUrl();
    if (!url) throw new DbBelumDikonfigurasi();
    g.__lbSql = postgres(url, {
      max: Number(process.env.DATABASE_POOL_MAX ?? 3),
      prepare: false, // wajib untuk pooler mode transaksi
      // Wajib untuk pooler Supabase: tanpa ini, beberapa query yang dikirim berurutan bisa macet tanpa kesalahan.
      max_pipeline: 1,
      idle_timeout: 20,
      connect_timeout: 10,
      onnotice: () => undefined,
    });
  }
  return g.__lbSql;
}

type Tx = Parameters<Parameters<Sql["begin"]>[1]>[0];

// Dokumen pengaturan (JSON) di tabel app_settings.
export async function bacaDokumen<T>(key: string): Promise<T | null> {
  const [row] = await sql()`select value from app_settings where key = ${key}`;
  return row ? (row.value as T) : null;
}

// Baca-ubah-tulis dokumen dalam satu transaksi dengan kunci baris, supaya dua perubahan bersamaan tidak saling menimpa.
// Jika `fn` melempar error, seluruh perubahan dibatalkan.
//
// Di dalam satu proses, transaksi dijalankan satu per satu (antrean di JS). Tanpa ini, beberapa transaksi yang menunggu
// kunci baris bisa menahan seluruh koneksi di pool sehingga query lain (mis. baca jadwal) tidak kebagian koneksi dan macet.
// Kunci baris di database tetap dipakai untuk menjaga antar-proses (mis. beberapa instance serverless).
const antrean = globalThis as typeof globalThis & { __lbAntreanDok?: Promise<unknown> };

export function ubahDokumen<T>(key: string, bawaan: () => T, fn: (nilai: T, tx: Tx) => T | Promise<T>): Promise<T> {
  const jalankan = () =>
    sql().begin(async (tx) => {
      await tx`insert into app_settings (key, value) values (${key}, ${tx.json(bawaan() as never)}) on conflict (key) do nothing`;
      const [row] = await tx`select value from app_settings where key = ${key} for update`;
      const baru = await fn(row.value as T, tx);
      await tx`update app_settings set value = ${tx.json(baru as never)}, diubah_pada = now() where key = ${key}`;
      return baru;
    });
  const hasil = (antrean.__lbAntreanDok ?? Promise.resolve()).then(jalankan, jalankan);
  antrean.__lbAntreanDok = hasil.then(
    () => undefined,
    () => undefined,
  );
  return hasil;
}

export const kodeGalatUnik = "23505";
