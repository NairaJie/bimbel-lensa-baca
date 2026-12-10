// Membuat atau mengubah akun admin di tabel akun. Yang disimpan hanya HASH kata sandi.
// Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>" ["Nama tampilan"]
// Mengubah kata sandi akun yang sudah ada menaikkan versi_sandi, sehingga sesi lama akun itu gugur.
import { randomBytes, scryptSync } from "node:crypto";
import { bukaDb } from "./_db.mjs";

const [usernameMentah, password, namaMentah] = process.argv.slice(2);
const username = usernameMentah?.trim().toLowerCase();
if (!username || !password || password.length < 10) {
  console.error('Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>" ["Nama tampilan"]');
  process.exit(1);
}
if (!/^[a-z0-9._-]{4,30}$/.test(username)) {
  console.error("Username harus 4–30 karakter: huruf kecil, angka, titik, garis bawah, atau tanda minus.");
  process.exit(1);
}
const nama = (namaMentah ?? username).trim();
if (nama.length < 2 || nama.length > 100) {
  console.error("Nama tampilan harus 2–100 karakter.");
  process.exit(1);
}

const sql = bukaDb();
try {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64);
  const simpan = `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
  const [ada] = await sql`select peran from akun where username = ${username}`;
  if (ada && ada.peran !== "admin") {
    console.error(`Username "${username}" sudah dipakai akun ${ada.peran}. Pilih username lain.`);
    process.exitCode = 1;
  } else {
    await sql`
      insert into akun (peran, nama, username, password_hash, wajib_ganti_sandi)
      values ('admin', ${nama}, ${username}, ${simpan}, false)
      on conflict (username) do update set
        password_hash = excluded.password_hash,
        nama = case when ${namaMentah ?? null}::text is null then akun.nama else excluded.nama end,
        versi_sandi = akun.versi_sandi + 1,
        aktif = true,
        wajib_ganti_sandi = false,
        diubah_pada = now()`;
    // Rahasia penanda sesi: dibuat sekali, dipakai ulang.
    await sql`
      insert into app_settings (key, value) values ('session_secret', ${sql.json({ secret: randomBytes(32).toString("hex") })})
      on conflict (key) do nothing`;
    console.log(`Akun admin "${username}" disimpan di database.`);
  }
} catch (e) {
  console.error("Gagal menyimpan akun admin:", e.message, "\nSudah menjalankan `npm run db:setup`?");
  process.exitCode = 1;
} finally {
  await sql.end();
}
