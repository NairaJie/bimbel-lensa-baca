// Membuat atau mengubah akun admin di database. Yang disimpan hanya HASH kata sandi.
// Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>"
import { randomBytes, scryptSync } from "node:crypto";
import { bukaDb } from "./_db.mjs";

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 10) {
  console.error('Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>"');
  process.exit(1);
}

const sql = bukaDb();
try {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  const simpan = `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
  await sql`
    insert into admin_users (username, password_hash) values (${username.trim()}, ${simpan})
    on conflict (username) do update set password_hash = excluded.password_hash`;
  // Rahasia penanda sesi: dibuat sekali, dipakai ulang (mengganti kata sandi tidak mengeluarkan sesi lain).
  await sql`
    insert into app_settings (key, value) values ('session_secret', ${sql.json({ secret: randomBytes(32).toString("hex") })})
    on conflict (key) do nothing`;
  console.log(`Akun admin "${username.trim()}" disimpan di database.`);
} catch (e) {
  console.error("Gagal menyimpan akun admin:", e.message, "\nSudah menjalankan `npm run db:setup`?");
  process.exitCode = 1;
} finally {
  await sql.end();
}
