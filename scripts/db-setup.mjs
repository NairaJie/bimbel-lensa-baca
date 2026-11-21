// Membuat tabel di database (aman dijalankan berulang kali). Pakai: npm run db:setup
import { readFileSync } from "node:fs";
import path from "node:path";
import { bukaDb } from "./_db.mjs";

const sql = bukaDb();
try {
  await sql.unsafe(readFileSync(path.join(process.cwd(), "supabase", "schema.sql"), "utf8"));
  const tabel = await sql`select table_name from information_schema.tables where table_schema = 'public' order by 1`;
  console.log("Skema siap. Tabel:", tabel.map((t) => t.table_name).join(", "));
} catch (e) {
  console.error("Gagal menyiapkan skema:", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
