// Memindahkan data lama dari folder data/ (file JSON) ke database. Aman dijalankan berulang kali:
// data yang sudah ada tidak ditimpa. Pakai: npm run db:import-json
import { randomInt } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { bukaDb } from "./_db.mjs";

const dir = path.join(process.cwd(), "data");
const baca = (nama) => {
  const f = path.join(dir, nama);
  if (!existsSync(f)) return null;
  try {
    return JSON.parse(readFileSync(f, "utf8"));
  } catch {
    console.warn(`Lewati ${nama}: bukan JSON yang valid.`);
    return null;
  }
};

const STATUS = ["menunggu", "daftar_tunggu", "diterima", "mulai_belajar", "ditolak", "dibatalkan"];
const ALFABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const kodeAcak = () => Array.from({ length: 8 }, () => ALFABET[randomInt(ALFABET.length)]).join("");
const normHp = (n) => {
  const d = String(n).replace(/\D/g, "");
  return d.startsWith("62") ? `0${d.slice(2)}` : d;
};
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

const sql = bukaDb();
const hitung = { pendaftar: 0, notifikasi: 0, dokumen: 0, foto: 0, admin: 0 };
try {
  // Pendaftar (status lama "dikonfirmasi" menjadi "diterima"; kode dibuat jika belum ada)
  for (const p of baca("pendaftar.json") ?? []) {
    const status = STATUS.includes(p.status) ? p.status : p.status === "dikonfirmasi" ? "diterima" : "menunggu";
    const kode = /^[A-Z0-9]{8}$/.test(p.kode ?? "") ? p.kode : kodeAcak();
    const r = await sql`
      insert into pendaftar (kode, nama_anak, tempat_lahir, tanggal_lahir, nama_ortu, hubungan, alamat, no_hp, no_hp_norm,
                             sesi_id, sesi_label, status, sumber, catatan_admin, persetujuan_pada, dibuat_pada)
      values (${kode}, ${p.namaAnak}, ${p.tempatLahir}, ${p.tanggalLahir}::date, ${p.namaOrtu},
              ${["ibu", "ayah", "saudara"].includes(p.hubungan) ? p.hubungan : null}, ${p.alamat}, ${p.noHp}, ${normHp(p.noHp)},
              ${p.sesiId ?? ""}, ${p.sesiLabel ?? ""}, ${status}, ${p.sumber === "manual" ? "manual" : "form"},
              ${p.catatanAdmin ?? p.catatanKonfirmasi ?? null}, ${p.persetujuanPada ?? p.dibuatPada ?? new Date().toISOString()},
              ${p.dibuatPada ?? new Date().toISOString()})
      on conflict do nothing returning id`;
    hitung.pendaftar += r.length;
  }

  // Notifikasi tidak punya kunci unik, jadi hanya diimpor jika tabelnya masih kosong.
  const [{ jumlah }] = await sql`select count(*)::int as jumlah from notifikasi`;
  for (const n of jumlah === 0 ? (baca("notifikasi.json") ?? []) : []) {
    const r = await sql`
      insert into notifikasi (jenis, judul, pesan, dibaca, dibuat_pada)
      values (${n.jenis}, ${n.judul}, ${n.pesan}, ${Boolean(n.dibaca)}, ${n.dibuatPada ?? new Date().toISOString()}) returning id`;
    hitung.notifikasi += r.length;
  }

  // Dokumen: jadwal dan konten (tidak menimpa yang sudah ada)
  for (const [kunci, berkas] of [
    ["jadwal", "jadwal.json"],
    ["konten", "konten.json"],
  ]) {
    const nilai = baca(berkas);
    if (!nilai) continue;
    const r = await sql`insert into app_settings (key, value) values (${kunci}, ${sql.json(nilai)}) on conflict (key) do nothing returning key`;
    hitung.dokumen += r.length;
  }

  // Foto galeri unggahan
  const dirFoto = path.join(dir, "galeri");
  if (existsSync(dirFoto)) {
    for (const nama of readdirSync(dirFoto)) {
      const ext = nama.split(".").pop();
      if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(nama)) continue;
      const r = await sql`
        insert into galeri_foto (file, tipe, isi) values (${nama}, ${MIME[ext]}, ${readFileSync(path.join(dirFoto, nama))})
        on conflict (file) do nothing returning file`;
      hitung.foto += r.length;
    }
  }

  // Akun admin lama (data/admin.json)
  const admin = baca("admin.json");
  if (admin?.username && admin?.passwordHash && admin?.sessionSecret) {
    const r = await sql`
      insert into admin_users (username, password_hash) values (${admin.username}, ${admin.passwordHash})
      on conflict (username) do nothing returning username`;
    hitung.admin += r.length;
    await sql`insert into app_settings (key, value) values ('session_secret', ${sql.json({ secret: admin.sessionSecret })}) on conflict (key) do nothing`;
  }

  console.log("Selesai diimpor:", hitung);
} catch (e) {
  console.error("Gagal mengimpor:", e.message, "\nSudah menjalankan `npm run db:setup`?");
  process.exitCode = 1;
} finally {
  await sql.end();
}
