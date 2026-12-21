import { createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { bacaDokumen, sql } from "@/lib/db";

// Sesi untuk semua peran (RAPOT_SPEC bagian 1, T1–T4).
// - Akun ada di tabel `akun` (admin, guru, ortu), kata sandi disimpan sebagai hash scrypt.
// - Sesi = cookie bertanda tangan HMAC berisi {akunId, peran, versiSandi, exp}. versi_sandi naik saat reset/ganti
//   sandi sehingga sesi lama gugur. Setiap request memeriksa akun di database (aktif, versi sandi, akses alumni).
// - Dua cookie terpisah: staf (admin/guru, 12 jam) dan orang tua (30 hari).

export type Peran = "admin" | "guru" | "ortu";
export type PeranStaf = "admin" | "guru";

export const PERAN_ADMIN: PeranStaf[] = ["admin"];
export const PERAN_STAF: PeranStaf[] = ["admin", "guru"];

const COOKIE_STAF = "lb_staf_session";
const COOKIE_ORTU = "lb_ortu_session";
const UMUR_STAF = 60 * 60 * 12;
const UMUR_ORTU = 60 * 60 * 24 * 30;

export const POLA_USERNAME = /^[a-z0-9._-]{4,30}$/;
const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------------------------------------------------------------------------------------------------------------
// Rahasia penanda sesi (app_settings key session_secret, cadangan ADMIN_SESSION_SECRET)
// ---------------------------------------------------------------------------------------------------------------

const g = globalThis as typeof globalThis & { __lbRahasia?: { dibaca: number; nilai: string | null } };

export async function rahasiaServer(): Promise<string | null> {
  const sekarang = Date.now();
  if (g.__lbRahasia && sekarang - g.__lbRahasia.dibaca < 60_000) return g.__lbRahasia.nilai;
  let nilai: string | null = null;
  try {
    const dok = await bacaDokumen<{ secret?: string }>("session_secret");
    if (dok?.secret && dok.secret.length >= 32) nilai = dok.secret;
  } catch {
    // database belum siap
  }
  if (!nilai) {
    const env = process.env.ADMIN_SESSION_SECRET;
    if (env && env.length >= 32) nilai = env;
  }
  g.__lbRahasia = { dibaca: sekarang, nilai };
  return nilai;
}

// ---------------------------------------------------------------------------------------------------------------
// Hash dan kata sandi sementara
// ---------------------------------------------------------------------------------------------------------------

export function buatHash(password: string): string {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
}

export function cekHash(password: string, simpan: string): boolean {
  const [skema, salt, hash] = simpan.split("$");
  if (skema !== "scrypt" || !salt || !hash) return false;
  try {
    return timingSafeEqual(scryptSync(password, Buffer.from(salt, "hex"), hash.length / 2), Buffer.from(hash, "hex"));
  } catch {
    return false;
  }
}

// Hash palsu agar waktu pemeriksaan sama walaupun username tidak ada.
const HASH_PALSU = `scrypt$${"00".repeat(16)}$${"00".repeat(64)}`;

// 8 karakter tanpa 0/O/1/I/L supaya mudah dibaca dari WhatsApp (UC-A01).
const HURUF_SANDI = "abcdefghjkmnpqrstuvwxyz23456789";
export function buatSandiSementara(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += HURUF_SANDI[randomInt(HURUF_SANDI.length)];
  return s;
}

// Aturan kata sandi baru (ganti sandi): minimal 8 karakter, maks. 200.
export function periksaSandiBaru(baru: string, lama?: string): string | null {
  if (baru.length < 8) return "Kata sandi baru minimal 8 karakter.";
  if (baru.length > 200) return "Kata sandi terlalu panjang.";
  if (lama !== undefined && baru === lama) return "Kata sandi baru tidak boleh sama dengan yang lama.";
  return null;
}

// ---------------------------------------------------------------------------------------------------------------
// Token
// ---------------------------------------------------------------------------------------------------------------

type IsiToken = { a: string; p: Peran; v: number; e: number };

function tandatangani(isi: IsiToken, secret: string): string {
  const payload = Buffer.from(JSON.stringify(isi)).toString("base64url");
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}

function bacaToken(token: string, secret: string): IsiToken | null {
  const titik = token.lastIndexOf(".");
  if (titik <= 0) return null;
  const payload = token.slice(0, titik);
  const sig = Buffer.from(token.slice(titik + 1));
  const harapan = Buffer.from(createHmac("sha256", secret).update(payload).digest("base64url"));
  if (sig.length !== harapan.length || !timingSafeEqual(sig, harapan)) return null;
  try {
    const isi = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as IsiToken;
    if (typeof isi.a !== "string" || !POLA_UUID.test(isi.a) || typeof isi.v !== "number" || typeof isi.e !== "number") return null;
    if (isi.e <= Date.now()) return null;
    if (isi.p !== "admin" && isi.p !== "guru" && isi.p !== "ortu") return null;
    return isi;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------------------------------------------

type BarisLogin = {
  id: string;
  peran: Peran;
  nama: string;
  username: string;
  password_hash: string;
  aktif: boolean;
  versi_sandi: number;
  wajib_ganti_sandi: boolean;
  siswa_id: string | null;
  akses_ok: boolean | null;
};

export type HasilLogin =
  | { status: "ok"; akunId: string; peran: Peran; wajibGantiSandi: boolean; versiSandi: number }
  | { status: "salah" }
  | { status: "nonaktif" }
  | { status: "akses_berakhir" }
  | { status: "belum_dikonfigurasi" };

export function normalisasiUsername(u: string): string {
  return u.trim().toLowerCase();
}

// Memeriksa username + sandi untuk kelompok peran tertentu (staf atau ortu). Pesan "salah" tidak membedakan
// username tidak ada, sandi salah, atau peran tidak cocok.
export async function periksaLogin(usernameMentah: string, password: string, kelompok: "staf" | "ortu"): Promise<HasilLogin> {
  if (!(await rahasiaServer())) return { status: "belum_dikonfigurasi" };
  const username = normalisasiUsername(usernameMentah);
  let akun: BarisLogin | undefined;
  try {
    [akun] = await sql()<BarisLogin[]>`
      select a.id, a.peran, a.nama, a.username, a.password_hash, a.aktif, a.versi_sandi, a.wajib_ganti_sandi, a.siswa_id,
        case when a.siswa_id is null then null
             else (s.status = 'aktif' or s.akses_sampai >= (now() at time zone 'Asia/Jakarta')::date) end as akses_ok
      from akun a left join siswa s on s.id = a.siswa_id
      where a.username = ${username}`;
  } catch {
    return { status: "belum_dikonfigurasi" };
  }
  const cocokPeran = akun && (kelompok === "ortu" ? akun.peran === "ortu" : akun.peran !== "ortu");
  const sandiOk = cekHash(password, akun && cocokPeran ? akun.password_hash : HASH_PALSU);
  if (!akun || !cocokPeran || !sandiOk) return { status: "salah" };
  if (!akun.aktif) return { status: "nonaktif" };
  if (akun.peran === "ortu" && !akun.akses_ok) return { status: "akses_berakhir" };
  await sql()`update akun set login_terakhir = now() where id = ${akun.id}`;
  return {
    status: "ok",
    akunId: akun.id,
    peran: akun.peran,
    wajibGantiSandi: akun.wajib_ganti_sandi,
    versiSandi: akun.versi_sandi,
  };
}

export async function pasangCookieSesi(akunId: string, peran: Peran, versiSandi: number): Promise<void> {
  const secret = await rahasiaServer();
  if (!secret) throw new Error("Rahasia sesi belum dikonfigurasi.");
  const ortu = peran === "ortu";
  const umur = ortu ? UMUR_ORTU : UMUR_STAF;
  const token = tandatangani({ a: akunId, p: peran, v: versiSandi, e: Date.now() + umur * 1000 }, secret);
  const store = await cookies();
  store.set(ortu ? COOKIE_ORTU : COOKIE_STAF, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: umur,
  });
}

export async function hapusCookieSesi(kelompok: "staf" | "ortu"): Promise<void> {
  const store = await cookies();
  store.delete(kelompok === "ortu" ? COOKIE_ORTU : COOKIE_STAF);
}

// ---------------------------------------------------------------------------------------------------------------
// Membaca sesi
// ---------------------------------------------------------------------------------------------------------------

export type SesiStaf = {
  akunId: string;
  peran: PeranStaf;
  nama: string;
  username: string;
  wajibGantiSandi: boolean;
  // Pengajar yang ditautkan ke akun ini (tabel pengajar, T12). Nama selalu nama terbaru dari tabel.
  pengajarId: string | null;
  namaPengajar: string | null;
};

export type SesiOrtu = {
  akunId: string;
  siswaId: string;
  nama: string;
  username: string;
  wajibGantiSandi: boolean;
};

type BarisSesi = {
  id: string;
  peran: Peran;
  nama: string;
  username: string;
  aktif: boolean;
  versi_sandi: number;
  wajib_ganti_sandi: boolean;
  pengajar_id: string | null;
  nama_pengajar: string | null;
  siswa_id: string | null;
  akses_ok: boolean | null;
};

async function bacaSesi(kelompok: "staf" | "ortu"): Promise<BarisSesi | null> {
  // Cookie dibaca sebelum query apa pun: saat build, prerender berhenti rapi di sini. Bila query lebih dulu, build bisa gagal acak.
  const store = await cookies();
  const secret = await rahasiaServer();
  if (!secret) return null;
  const token = store.get(kelompok === "ortu" ? COOKIE_ORTU : COOKIE_STAF)?.value;
  if (!token) return null;
  const isi = bacaToken(token, secret);
  if (!isi || (kelompok === "ortu") !== (isi.p === "ortu")) return null;
  try {
    const [r] = await sql()<BarisSesi[]>`
      select a.id, a.peran, a.nama, a.username, a.aktif, a.versi_sandi, a.wajib_ganti_sandi, a.pengajar_id,
        p.nama as nama_pengajar, a.siswa_id,
        case when a.siswa_id is null then null
             else (s.status = 'aktif' or s.akses_sampai >= (now() at time zone 'Asia/Jakarta')::date) end as akses_ok
      from akun a left join siswa s on s.id = a.siswa_id left join pengajar p on p.id = a.pengajar_id
      where a.id = ${isi.a}`;
    if (!r || !r.aktif || r.versi_sandi !== isi.v || r.peran !== isi.p) return null;
    if (r.peran === "ortu" && !r.akses_ok) return null;
    return r;
  } catch {
    return null;
  }
}

export async function ambilSesiStaf(): Promise<SesiStaf | null> {
  const r = await bacaSesi("staf");
  if (!r || r.peran === "ortu") return null;
  return {
    akunId: r.id,
    peran: r.peran,
    nama: r.nama,
    username: r.username,
    wajibGantiSandi: r.wajib_ganti_sandi,
    pengajarId: r.pengajar_id,
    namaPengajar: r.nama_pengajar,
  };
}

export async function ambilSesiOrtu(): Promise<SesiOrtu | null> {
  const r = await bacaSesi("ortu");
  if (!r || r.peran !== "ortu" || !r.siswa_id) return null;
  return { akunId: r.id, siswaId: r.siswa_id, nama: r.nama, username: r.username, wajibGantiSandi: r.wajib_ganti_sandi };
}

// ---------------------------------------------------------------------------------------------------------------
// Penjaga untuk route handler. Pakai:
//   const cek = await wajibStaf(PERAN_ADMIN); if (!cek.ok) return cek.res; cek.sesi...
// `bolehWajibGanti`: true hanya untuk endpoint ganti sandi/logout; selain itu akun yang wajib ganti sandi ditolak (403).
// ---------------------------------------------------------------------------------------------------------------

type Hasil<T> = { ok: true; sesi: T } | { ok: false; res: NextResponse };

function tolak(status: number, error: string, kode?: string): { ok: false; res: NextResponse } {
  return { ok: false, res: NextResponse.json({ error, ...(kode ? { kode } : {}) }, { status }) };
}

export async function wajibStaf(peran: PeranStaf[] = PERAN_STAF, bolehWajibGanti = false): Promise<Hasil<SesiStaf>> {
  const sesi = await ambilSesiStaf();
  if (!sesi) return tolak(401, "Sesi berakhir. Silakan masuk lagi.");
  if (sesi.wajibGantiSandi && !bolehWajibGanti) return tolak(403, "Ganti kata sandi dulu sebelum melanjutkan.", "ganti_sandi");
  if (!peran.includes(sesi.peran)) return tolak(403, "Menu ini hanya untuk Master.");
  return { ok: true, sesi };
}

export async function wajibOrtu(bolehWajibGanti = false): Promise<Hasil<SesiOrtu>> {
  const sesi = await ambilSesiOrtu();
  if (!sesi) return tolak(401, "Sesi berakhir. Silakan masuk lagi.");
  if (sesi.wajibGantiSandi && !bolehWajibGanti) return tolak(403, "Ganti kata sandi dulu sebelum melanjutkan.", "ganti_sandi");
  return { ok: true, sesi };
}

// ---------------------------------------------------------------------------------------------------------------
// Ganti sandi oleh pemilik akun
// ---------------------------------------------------------------------------------------------------------------

export async function gantiSandiSendiri(
  akunId: string,
  lama: string,
  baru: string,
): Promise<{ ok: true; peran: Peran; versiSandi: number } | { ok: false; error: string }> {
  const [r] = await sql()<{ password_hash: string; peran: Peran }[]>`select password_hash, peran from akun where id = ${akunId}`;
  if (!r || !cekHash(lama, r.password_hash)) return { ok: false, error: "Kata sandi lama salah." };
  const masalah = periksaSandiBaru(baru, lama);
  if (masalah) return { ok: false, error: masalah };
  const [u] = await sql()<{ versi_sandi: number }[]>`
    update akun set password_hash = ${buatHash(baru)}, wajib_ganti_sandi = false, versi_sandi = versi_sandi + 1, diubah_pada = now()
    where id = ${akunId} returning versi_sandi`;
  return { ok: true, peran: r.peran, versiSandi: u.versi_sandi };
}
