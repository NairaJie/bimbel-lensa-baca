// Menyimpan akun admin ke data/admin.json (di-ignore git). Yang disimpan hanya HASH kata sandi.
// Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>"
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const [username, password] = process.argv.slice(2);
if (!username || !password || password.length < 10) {
  console.error('Pakai: npm run admin:set -- <username> "<kata-sandi minimal 10 karakter>"');
  process.exit(1);
}

const dir = path.join(process.cwd(), "data");
const file = path.join(dir, "admin.json");
mkdirSync(dir, { recursive: true });

let sessionSecret = randomBytes(32).toString("hex");
if (existsSync(file)) {
  try {
    const lama = JSON.parse(readFileSync(file, "utf8"));
    if (lama.sessionSecret?.length >= 32) sessionSecret = lama.sessionSecret;
  } catch {
    // abaikan file rusak
  }
}

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
writeFileSync(
  file,
  JSON.stringify({ username: username.trim(), passwordHash: `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`, sessionSecret }, null, 2),
  { mode: 0o600 },
);
console.log(`Akun admin "${username.trim()}" disimpan di data/admin.json`);
