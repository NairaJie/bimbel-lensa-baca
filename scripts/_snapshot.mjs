// Ringkasan keadaan database untuk membandingkan sebelum/sesudah pengujian (tanpa data pribadi).
import { createHash } from "node:crypto";
import { bukaDb } from "./_db.mjs";

const sql = bukaDb();
try {
  const [p] = await sql`select count(*)::int c from pendaftar`;
  const [n] = await sql`select count(*)::int c from notifikasi`;
  const [f] = await sql`select count(*)::int c from galeri_foto`;
  const [a] = await sql`select count(*)::int c from admin_users`;
  const dok = async (k) => {
    const [r] = await sql`select value from app_settings where key = ${k}`;
    const v = { ...(r?.value ?? {}) };
    delete v.diperbarui;
    return createHash("sha256").update(JSON.stringify(v)).digest("hex").slice(0, 12);
  };
  console.log(JSON.stringify({ pendaftar: p.c, notifikasi: n.c, foto: f.c, admin: a.c, jadwal: await dok("jadwal"), konten: await dok("konten") }));
} finally {
  await sql.end();
}
