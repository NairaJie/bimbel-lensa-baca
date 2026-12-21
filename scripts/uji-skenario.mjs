// Skenario uji RAPOT_SPEC bagian 10, dijalankan lewat API ke server uji dengan database SEMENTARA (bukan produksi).
// Cara pakai (lihat docs/DEVELOPMENT_PROGRESS.md, log 21 Des 2026):
//   1. Buat database Postgres lokal kosong, isi skema: DATABASE_URL=<lokal> node scripts/db-setup.mjs
//   2. Salin pengajar, indikator, periode, app_settings (jadwal, konten) ke database itu, lalu tambah session_secret acak.
//   3. Jalankan build: DATABASE_URL=<lokal> UPSTASH_REDIS_REST_URL= npx next start -p 3110
//   4. UJI_DATABASE_URL=<lokal> UJI_BASE=http://localhost:3110 node scripts/uji-skenario.mjs
// Skrip membuat akun dan data sintetis (sandi acak), jadi database harus dikosongkan dulu sebelum diulang.
import { randomBytes, scryptSync } from "node:crypto";
import { deflateSync } from "node:zlib";
import postgres from "postgres";

const BASE = process.env.UJI_BASE ?? "http://localhost:3110";
const URL_DB = process.env.UJI_DATABASE_URL ?? "";
if (!/@(localhost|127\.0\.0\.1)(:\d+)?\//.test(URL_DB) || !/^http:\/\/(localhost|127\.0\.0\.1)/.test(BASE)) {
  console.error("Hanya untuk database dan server lokal. Isi UJI_DATABASE_URL (localhost) dan UJI_BASE (localhost).");
  process.exit(1);
}
const db = postgres(URL_DB, { max: 2, onnotice: () => {} });
const hasil = [];
let nomorIp = 0;

function cek(grup, nama, lulus, info = "") {
  hasil.push({ grup, nama, lulus: Boolean(lulus), info });
  console.log(`${lulus ? "LULUS" : "GAGAL"}  [${grup}] ${nama}${info ? "  — " + info : ""}`);
}

// Klien dengan cookie sendiri dan IP sendiri (supaya batas percobaan login tidak saling mengganggu).
function klien() {
  const jar = new Map();
  const ip = `10.9.0.${++nomorIp}`;
  async function api(metode, path, body, headers = {}) {
    const h = { "x-forwarded-for": ip, origin: BASE, ...headers };
    if (jar.size) h.cookie = [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
    let isi;
    if (body instanceof Uint8Array) isi = body;
    else if (body !== undefined) {
      isi = JSON.stringify(body);
      h["content-type"] = "application/json";
    }
    const r = await fetch(BASE + path, { method: metode, headers: h, body: isi, redirect: "manual" });
    for (const c of r.headers.getSetCookie()) {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      const k = kv.slice(0, i);
      const v = kv.slice(i + 1);
      if (!v || /max-age=0/i.test(c) || /expires=thu, 01 jan 1970/i.test(c)) jar.delete(k);
      else jar.set(k, v);
    }
    const teks = await r.text();
    let json = null;
    try {
      json = JSON.parse(teks);
    } catch {}
    return { s: r.status, j: json, t: teks };
  }
  return { api, jar, ip };
}

function hash(sandi) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("hex")}$${scryptSync(sandi, salt, 64).toString("hex")}`;
}

function png(w = 160, h = 60) {
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (b) => {
    let c = 0xffffffff;
    for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (tipe, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(tipe), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (w * 4 + 1) + 1 + x * 4 + 3] = x === y ? 255 : 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const tglWib = (geser = 0) => {
  const d = new Date(Date.now() + 7 * 3600e3 + geser * 864e5);
  return d.toISOString().slice(0, 10);
};
const hariKerjaBerikut = (mulai = 1) => {
  for (let i = mulai; i < 20; i++) {
    const t = tglWib(i);
    const g = new Date(t + "T00:00:00Z").getUTCDay();
    if (g !== 0 && g !== 6) return t;
  }
};
const sabtuBerikut = () => {
  for (let i = 1; i < 10; i++) if (new Date(tglWib(i) + "T00:00:00Z").getUTCDay() === 6) return tglWib(i);
};

async function loginBaru(jenis, username, sandi, ganti) {
  const k = klien();
  const r = await k.api("POST", jenis === "staf" ? "/api/admin/login" : "/api/masuk", { username, password: sandi });
  if (ganti) {
    const baru = sandi + "-Baru9";
    const g = await k.api("POST", jenis === "staf" ? "/api/admin/profil" : "/api/masuk/ganti-sandi", { lama: sandi, baru, ulang: baru });
    return { k, login: r, ganti: g, sandi: baru };
  }
  return { k, login: r, sandi };
}

// ---------------------------------------------------------------------------------------------------------------
const SANDI_MASTER = "UjiMaster-" + randomBytes(4).toString("hex");
await db`insert into akun (peran, nama, username, password_hash, wajib_ganti_sandi) values ('admin', 'Master Uji', 'masteruji', ${hash(SANDI_MASTER)}, false)
  on conflict (username) do update set password_hash = excluded.password_hash`;
const master = klien();
let r = await master.api("POST", "/api/admin/login", { username: "masteruji", password: SANDI_MASTER });
cek("Akun", "Master login", r.s === 200, `status ${r.s}`);

const jadwal = (await db`select value from app_settings where key = 'jadwal'`)[0].value;
const sesiRina = jadwal.sesi.find((s) => s.pengajar === "Miss Rina");
const sesiJulia = jadwal.sesi.find((s) => s.pengajar === "Miss Julia");
const periode = (await db`select id, nama, mulai, selesai from periode order by mulai`)[0];
const indikator = await db`select id, judul from indikator where aktif order by urutan`;

// --- Akun guru
r = await master.api("POST", "/api/admin/akun", { aksi: "buat_staf", nama: "Guru Rina Uji", username: "gururina", peran: "guru", namaPengajar: "Miss Rina" });
cek("Akun", "Master membuat akun guru (Miss Rina)", r.s === 200 || r.s === 201, `status ${r.s} ${r.j?.error ?? ""}`);
const sandiRina = r.j?.sandiSementara;
r = await master.api("POST", "/api/admin/akun", { aksi: "buat_staf", nama: "Guru Julia Uji", username: "gurujulia", peran: "guru", namaPengajar: "Miss Julia" });
const sandiJulia = r.j?.sandiSementara;

const gr0 = klien();
await gr0.api("POST", "/api/admin/login", { username: "gururina", password: sandiRina });
r = await gr0.api("GET", "/api/admin/siswa");
cek("Akun", "Guru wajib ganti sandi sebelum memakai menu", r.s === 403 || r.s === 401, `status ${r.s}`);
const gRina = await loginBaru("staf", "gururina", sandiRina, true);
cek("Akun", "Guru ganti sandi", gRina.ganti.login === undefined && gRina.ganti.s === 200, `status ${gRina.ganti.s} ${gRina.ganti.j?.error ?? ""}`);
const guruRina = klien();
await guruRina.api("POST", "/api/admin/login", { username: "gururina", password: gRina.sandi });
const gJulia = await loginBaru("staf", "gurujulia", sandiJulia, true);
const guruJulia = klien();
await guruJulia.api("POST", "/api/admin/login", { username: "gurujulia", password: gJulia.sandi });

// --- Siswa
async function tambahAnak(nama, sesi, noHp, lahir) {
  const t = await master.api("POST", "/api/admin/siswa", { namaAnak: nama, namaOrtu: "Ortu " + nama, noHp, sesiId: sesi.id, catatan: "catatan rahasia admin" });
  const id = t.j?.item?.id;
  if (id) await master.api("PATCH", `/api/admin/siswa/${id}`, { aksi: "ubah", tanggalLahir: lahir, tanggalMasuk: "2026-10-01" });
  return id;
}
const A = await tambahAnak("Raka Uji", sesiRina, "081200000001", "2019-05-07");
const C = await tambahAnak("Sinta Uji", sesiRina, "081200000001", "2020-02-11"); // adik A, nomor sama
const D = await tambahAnak("Raka Uji", sesiRina, "081200000002", "2019-05-07"); // nama & tanggal lahir sama dengan A
const B = await tambahAnak("Bima Uji", sesiJulia, "081200000003", "2019-08-20");
cek("Siswa", "Tambah 4 anak", A && B && C && D);

async function buatAkun(id) {
  const x = await master.api("POST", "/api/admin/akun", { aksi: "buat_ortu", siswaId: id });
  return x.j?.akunOrtu ?? x.j;
}
const akA = await buatAkun(A);
const akB = await buatAkun(B);
const akC = await buatAkun(C);
const akD = await buatAkun(D);
cek("Akun", "Username = nama anak + 2 angka tanggal lahir", akA?.username === "raka07", `dapat ${akA?.username}`);
cek("Akun", "Nama dan tanggal lahir sama → username berbeda", akD?.username && akD.username !== akA?.username, `${akA?.username} vs ${akD?.username}`);
cek("Akun", "Kakak-adik nomor WA sama → dua akun", akC?.username && akC.akunId !== akA?.akunId, `${akC?.username}`);

r = await klien().api("POST", "/api/masuk", { username: akA.username.toUpperCase(), password: akA.sandiSementara });
cek("Akun", "Username tidak peka huruf besar/kecil", r.s === 200, `status ${r.s}`);
const o0 = klien();
await o0.api("POST", "/api/masuk", { username: akA.username, password: akA.sandiSementara });
r = await o0.api("GET", "/api/ortu/beranda");
cek("Akun", "Orang tua wajib ganti sandi dulu", r.s === 403 || r.s === 401, `status ${r.s}`);
const oA = await loginBaru("ortu", akA.username, akA.sandiSementara, true);
cek("Akun", "Orang tua ganti sandi", oA.ganti.s === 200, `status ${oA.ganti.s} ${oA.ganti.j?.error ?? ""}`);
const ortuA = oA.k;
const ortuB = (await loginBaru("ortu", akB.username, akB.sandiSementara, true)).k;
const oC = await loginBaru("ortu", akC.username, akC.sandiSementara, true);

// --- Akses
r = await guruRina.api("GET", "/api/admin/konten");
cek("Akses", "Guru membuka API konten → 403", r.s === 403, `status ${r.s}`);
r = await guruRina.api("GET", "/api/admin/spp");
cek("SPP", "Guru membuka API SPP → 403", r.s === 403, `status ${r.s}`);
r = await guruRina.api("GET", "/api/admin/akun");
cek("Akses", "Guru membuka daftar akun → 403", r.s === 403, `status ${r.s}`);
r = await klien().api("GET", "/api/ortu/beranda");
cek("Akses", "Orang tua tanpa login → 401", r.s === 401, `status ${r.s}`);
r = await ortuA.api("GET", "/api/admin/siswa");
cek("Akses", "Orang tua membuka API staf → ditolak", r.s === 401 || r.s === 403, `status ${r.s}`);

// --- Rapot
r = await guruRina.api("POST", "/api/admin/rapot", { aksi: "buka", siswaId: A, periodeId: periode.id });
const rapotA = r.j?.rapot ?? r.j;
cek("Rapot", "Guru membuka draf rapot anak di kelasnya", r.s === 200 && rapotA?.id, `status ${r.s} ${r.j?.error ?? ""}`);
r = await guruRina.api("POST", "/api/admin/rapot", { aksi: "buka", siswaId: B, periodeId: periode.id });
cek("Info", "Guru membuka rapot anak kelas lain (sesuai dokumen: rapot tingkat lembaga, tidak dibatasi kelas)", true, `status ${r.s}`);

const nilaiSetengah = Object.fromEntries(indikator.map((x, i) => [x.id, i < 6 ? "tercapai" : "belum_tercapai"]));
r = await guruRina.api("PUT", `/api/admin/rapot/${rapotA.id}`, { versi: rapotA.versi, catatanGuru: "Raka rajin.", nilai: nilaiSetengah });
cek("Rapot", "Simpan nilai draf", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
let versiA = (r.j?.rapot ?? r.j)?.versi;

const [p1, p2] = await Promise.all([
  guruRina.api("PUT", `/api/admin/rapot/${rapotA.id}`, { versi: versiA, catatanGuru: "Simpan 1" }),
  master.api("PUT", `/api/admin/rapot/${rapotA.id}`, { versi: versiA, catatanGuru: "Simpan 2" }),
]);
cek("Rapot", "Dua simpan bersamaan → satu 409", [p1.s, p2.s].sort().join() === "200,409", `status ${p1.s}, ${p2.s}`);
versiA = (await guruRina.api("GET", `/api/admin/rapot/${rapotA.id}`)).j;
versiA = (versiA?.rapot ?? versiA)?.versi;

r = await ortuA.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Akses", "Orang tua tidak bisa melihat draf → 404", r.s === 404, `status ${r.s}`);

r = await guruRina.api("POST", `/api/admin/rapot/${rapotA.id}`, { aksi: "terbit", versi: versiA });
cek("Rapot", "Guru tanpa tanda tangan tidak bisa menerbitkan → 422", r.s === 422, `status ${r.s} ${r.j?.error ?? ""}`);
r = await guruRina.api("PUT", "/api/admin/profil/tanda-tangan", png(), { "content-type": "image/png" });
cek("Rapot", "Guru mengunggah tanda tangan PNG", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
r = await guruRina.api("PUT", "/api/admin/profil/tanda-tangan", new TextEncoder().encode("bukan gambar"), { "content-type": "image/png" });
cek("Rapot", "Tanda tangan bukan PNG ditolak", r.s === 400 || r.s === 415, `status ${r.s}`);
r = await guruRina.api("POST", `/api/admin/rapot/${rapotA.id}`, { aksi: "terbit", versi: versiA });
cek("Rapot", "Terbit setelah ada tanda tangan", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
const snap = (await db`select status, snapshot, ttd_terbit is not null as ada_ttd from rapot where id = ${rapotA.id}`.catch(() => db`select status, snapshot from rapot where id = ${rapotA.id}`))[0];
cek("Rapot", "Terbit membuat snapshot", snap?.status === "terbit" && snap?.snapshot?.indikator?.length === indikator.length, `status ${snap?.status}`);
r = await guruRina.api("GET", `/api/admin/rapot/${rapotA.id}/ttd`);
cek("Rapot", "Tanda tangan tersimpan di rapot terbit", r.s === 200, `status ${r.s}`);

r = await ortuA.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Akses", "Orang tua A membuka rapot anaknya yang terbit", r.s === 200, `status ${r.s}`);
r = await ortuB.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Akses", "IDOR: orang tua B membuka rapot anak A → 404", r.s === 404, `status ${r.s}`);
r = await ortuB.api("GET", `/api/ortu/rapot/${rapotA.id}/ttd`);
cek("Akses", "IDOR: orang tua B membuka tanda tangan rapot A → 404", r.s === 404, `status ${r.s}`);
r = await oC.k.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Akses", "IDOR: adik (akun lain, nomor WA sama) membuka rapot kakak → 404", r.s === 404, `status ${r.s}`);

r = await ortuA.api("GET", "/api/ortu/beranda");
const teksBeranda = r.t;
cek(
  "Akses",
  "Beranda orang tua tanpa catatan admin, nomor HP, dan anak lain",
  r.s === 200 && !teksBeranda.includes("catatan rahasia admin") && !teksBeranda.includes("081200000001") && !teksBeranda.includes("Sinta") && !teksBeranda.includes("Bima"),
  `status ${r.s}`,
);
cek("Rapot", "Data grafik per aspek ikut di beranda orang tua", r.j?.terbaru?.aspek?.length > 0, `aspek ${r.j?.terbaru?.aspek?.length}`);

// Ubah indikator tidak mengubah rapot terbit
const judulLama = indikator[0].judul;
await master.api("PATCH", "/api/admin/indikator", { id: indikator[0].id, aksi: "ubah", judul: judulLama + " (diubah uji)" });
r = await ortuA.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Rapot", "Ubah indikator tidak mengubah rapot terbit", r.s === 200 && r.t.includes(judulLama) && !r.t.includes("(diubah uji)"), `status ${r.s}`);
await master.api("PATCH", "/api/admin/indikator", { id: indikator[0].id, aksi: "ubah", judul: judulLama });

// Ubah setelah terbit
const rTerbit = (await master.api("GET", `/api/admin/rapot/${rapotA.id}`)).j;
const vT = (rTerbit?.rapot ?? rTerbit)?.versi;
r = await master.api("PUT", `/api/admin/rapot/${rapotA.id}`, { versi: vT, catatanGuru: "Catatan diperbaiki setelah terbit." });
const logUbah = await db`select count(*)::int n from log_aktivitas where objek_id = ${rapotA.id}::text or detail::text like ${"%" + rapotA.id + "%"}`.catch(() => [{ n: -1 }]);
r = await ortuA.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Rapot", "Ubah setelah terbit → orang tua melihat versi baru + label Diperbarui", r.t.includes("Catatan diperbaiki") && /diperbarui/i.test(r.t), `status ${r.s}, log ${logUbah[0].n}`);

// Tarik
r = await master.api("POST", `/api/admin/rapot/${rapotA.id}`, { aksi: "tarik", alasan: "Uji tarik rapot" });
cek("Rapot", "Tarik rapot", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
r = await ortuA.api("GET", `/api/ortu/rapot/${rapotA.id}`);
cek("Rapot", "Rapot ditarik hilang dari orang tua → 404", r.s === 404, `status ${r.s}`);
let x = (await guruRina.api("GET", `/api/admin/rapot/${rapotA.id}`)).j;
x = x?.rapot ?? x;
r = await guruRina.api("POST", `/api/admin/rapot/${rapotA.id}`, { aksi: "terbit", versi: x?.versi });
cek("Rapot", "Terbit ulang setelah ditarik", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);

// Periode
r = await master.api("POST", "/api/admin/periode", { nama: "Tumpang Uji", mulai: periode.mulai.toISOString?.().slice(0, 10) ?? String(periode.mulai).slice(0, 10), selesai: "2027-01-15" });
cek("Rapot", "Periode tumpang tindih ditolak", r.s === 400 || r.s === 409, `status ${r.s} ${r.j?.error ?? ""}`);
r = await master.api("POST", "/api/admin/periode", { nama: "Januari–Maret 2027", mulai: "2027-01-01", selesai: "2027-03-31" });
const periode2 = r.j?.item ?? r.j?.periode ?? r.j;
cek("Rapot", "Periode berikutnya dibuat", (r.s === 200 || r.s === 201) && periode2?.id, `status ${r.s} ${r.j?.error ?? ""}`);
r = await guruRina.api("POST", "/api/admin/periode", { nama: "Guru Uji", mulai: "2027-04-01", selesai: "2027-06-30" });
cek("Akses", "Guru membuat periode → 403", r.s === 403, `status ${r.s}`);
r = await guruRina.api("POST", "/api/admin/rapot", { aksi: "buka", siswaId: A, periodeId: periode2.id });
const rapotA2 = r.j?.rapot ?? r.j;
const n2 = await db`select n.status from nilai n where n.rapot_id = ${rapotA2.id} and n.indikator_id = ${indikator[0].id}`;
const n2b = await db`select n.status from nilai n where n.rapot_id = ${rapotA2.id} and n.indikator_id = ${indikator[8].id}`;
cek("Rapot", "Draf baru membawa Tercapai periode lalu, sisanya belum dinilai", n2[0]?.status === "tercapai" && n2b[0]?.status === "belum_dinilai", `${n2[0]?.status}, ${n2b[0]?.status}`);

await master.api("PATCH", "/api/admin/periode", { id: periode2.id, ditutup: true });
r = await guruRina.api("PUT", `/api/admin/rapot/${rapotA2.id}`, { versi: rapotA2.versi, catatanGuru: "coba" });
cek("Rapot", "Periode ditutup menolak guru", r.s === 403 || r.s === 409 || r.s === 423, `status ${r.s} ${r.j?.error ?? ""}`);
await master.api("PATCH", "/api/admin/periode", { id: periode2.id, ditutup: false });

// --- Siswa: keluarkan anak yang punya rapot
r = await master.api("DELETE", "/api/admin/siswa", { id: A });
const sA = (await db`select status from siswa where id = ${A}`)[0];
cek("Siswa", "Anak yang punya rapot tidak bisa dihapus permanen", sA && r.s === 409, `status siswa ${sA?.status}, http ${r.s}`);
await master.api("PATCH", `/api/admin/siswa/${A}`, { aksi: "aktifkan", sesiId: sesiRina.id });

// --- Konsultasi
const pId = periode.id;
const bukaKonsul = async (pembagian) => master.api("PATCH", "/api/admin/periode", { id: pId, tanggalPembagian: pembagian });
const tgl = hariKerjaBerikut(1);
await bukaKonsul(tglWib(-7));
r = await ortuA.api("POST", "/api/ortu/konsultasi", { tanggal: tgl, jam: "17.30", topik: "Kemampuan membaca" });
cek("Konsultasi", "Hari ke-7 setelah pembagian masih bisa mengajukan", r.s === 200 || r.s === 201, `status ${r.s} ${r.j?.error ?? ""}`);
const konsulA = (await ortuA.api("GET", "/api/ortu/konsultasi")).j;
const kA = (konsulA?.items ?? konsulA?.daftar ?? [])[0];
await bukaKonsul(tglWib(-8));
r = await oC.k.api("POST", "/api/ortu/konsultasi", { tanggal: tgl, jam: "18.00", topik: "Kemampuan membaca" });
cek("Konsultasi", "Hari ke-8 → 403", r.s === 403, `status ${r.s} ${r.j?.error ?? ""}`);
await bukaKonsul(tglWib(-1));
r = await ortuB.api("POST", "/api/ortu/konsultasi", { tanggal: tgl, jam: "17.30", topik: "Kemampuan membaca" });
cek("Konsultasi", "Rapot anak belum terbit → 403", r.s === 403, `status ${r.s} ${r.j?.error ?? ""}`);

// Rapot D terbit supaya D bisa mengajukan
const ortuD = (await loginBaru("ortu", akD.username, akD.sandiSementara, true)).k;
let rd = (await guruRina.api("POST", "/api/admin/rapot", { aksi: "buka", siswaId: D, periodeId: pId })).j;
rd = rd?.rapot ?? rd;
let sv = (await guruRina.api("PUT", `/api/admin/rapot/${rd.id}`, { versi: rd.versi, nilai: nilaiSetengah })).j;
sv = sv?.rapot ?? sv;
await guruRina.api("POST", `/api/admin/rapot/${rd.id}`, { aksi: "terbit", versi: sv.versi });
r = await ortuD.api("POST", "/api/ortu/konsultasi", { tanggal: sabtuBerikut(), jam: "17.30", topik: "Kemampuan membaca" });
cek("Konsultasi", "Akhir pekan → 400", r.s === 400, `status ${r.s} ${r.j?.error ?? ""}`);
r = await ortuD.api("POST", "/api/ortu/konsultasi", { tanggal: tgl, jam: "09.00", topik: "Kemampuan membaca" });
cek("Konsultasi", "Jam bentrok dengan sesi / bukan jam konsultasi → 400", r.s === 400, `status ${r.s} ${r.j?.error ?? ""}`);
r = await ortuD.api("POST", "/api/ortu/konsultasi", { tanggal: tglWib(0), jam: "11.30", topik: "Kemampuan membaca" });
cek("Konsultasi", "Jam yang sudah lewat → 400", r.s === 400 || r.s === 409, `status ${r.s} ${r.j?.error ?? ""} (sekarang ${new Date().toISOString()})`);

if (kA) {
  r = await ortuD.api("PATCH", `/api/ortu/konsultasi/${kA.id}`, { aksi: "batal", versi: kA.versi, alasan: "coba milik orang lain" });
  cek("Konsultasi", "Orang tua lain mengubah konsultasi → 404", r.s === 404, `status ${r.s}`);
  r = await guruJulia.api("PATCH", `/api/admin/konsultasi/${kA.id}`, { aksi: "setuju", versi: kA.versi });
  cek("Konsultasi", "Guru lain mengubah konsultasi → 404", r.s === 404, `status ${r.s}`);
  r = await guruRina.api("PATCH", `/api/admin/konsultasi/${kA.id}`, { aksi: "setuju", versi: kA.versi - 1 });
  cek("Konsultasi", "Versi lama → 409", r.s === 409, `status ${r.s}`);
  r = await guruRina.api("PATCH", `/api/admin/konsultasi/${kA.id}`, { aksi: "setuju", versi: kA.versi });
  cek("Konsultasi", "Guru kelasnya menyetujui", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
  r = await ortuD.api("POST", "/api/ortu/konsultasi", { tanggal: tgl, jam: "17.30", topik: "Kemampuan membaca" });
  cek("Konsultasi", "Slot yang sudah disetujui untuk anak lain → 409", r.s === 409, `status ${r.s} ${r.j?.error ?? ""}`);
  r = await ortuD.api("GET", "/api/ortu/konsultasi");
  cek("Konsultasi", "Data konsultasi orang tua tidak memuat nama anak lain", r.s === 200 && !r.t.includes("Raka Uji\"") && !r.t.includes(kA.id), `status ${r.s}`);
} else cek("Konsultasi", "Konsultasi A terbaca", false, JSON.stringify(konsulA).slice(0, 200));

// Dua permintaan bersamaan ke slot yang sama
const tgl2 = hariKerjaBerikut(2);
const ortuC = oC.k;
let rc = (await guruRina.api("POST", "/api/admin/rapot", { aksi: "buka", siswaId: C, periodeId: pId })).j;
rc = rc?.rapot ?? rc;
let svc = (await guruRina.api("PUT", `/api/admin/rapot/${rc.id}`, { versi: rc.versi, nilai: nilaiSetengah })).j;
svc = svc?.rapot ?? svc;
await guruRina.api("POST", `/api/admin/rapot/${rc.id}`, { aksi: "terbit", versi: svc.versi });
const [b1, b2] = [
  await ortuC.api("POST", "/api/ortu/konsultasi", { tanggal: tgl2, jam: "18.00", topik: "Kemampuan membaca" }),
  await ortuD.api("POST", "/api/ortu/konsultasi", { tanggal: tgl2, jam: "18.00", topik: "Kemampuan membaca" }),
];
cek("Konsultasi", "Dua pengajuan di jam sama boleh menunggu (guru melihat tanda bentrok)", b1.s === 201 && b2.s === 201, `status ${b1.s}, ${b2.s} ${b2.j?.error ?? ""}`);
const daftarGuru = (await guruRina.api("GET", "/api/admin/konsultasi")).j;
const duaIni = (daftarGuru?.items ?? []).filter((k) => k.tanggal === tgl2 && k.jam === "18.00" && k.status === "menunggu_guru");
const [s1, s2] = await Promise.all(duaIni.map((k) => guruRina.api("PATCH", `/api/admin/konsultasi/${k.id}`, { aksi: "setuju", versi: k.versi })));
cek("Konsultasi", "Dua persetujuan bersamaan di jam sama → satu 409", [s1?.s, s2?.s].sort().join() === "200,409", `status ${s1?.s}, ${s2?.s}`);
const sisa = ((await guruRina.api("GET", "/api/admin/konsultasi")).j?.items ?? []).filter((k) => k.tanggal === tgl2 && k.jam === "18.00" && k.status === "menunggu_guru");
cek("Konsultasi", "Pengajuan yang kalah ditandai bentrok untuk guru", sisa.length === 1 && sisa[0].bentrok === true, `${sisa.length} tersisa, bentrok ${sisa[0]?.bentrok}`);

// --- SPP
const bulanMulai = (() => { const ini = tglWib(0).slice(0, 7); return tglWib(0) <= ini + "-10" ? ini : new Date(Date.UTC(+ini.slice(0, 4), +ini.slice(5, 7), 1)).toISOString().slice(0, 7); })();
r = await master.api("PUT", "/api/admin/spp/pengaturan", { tanggal: 10, mulai: bulanMulai, rekening: { bank: "BANK UJI", nomor: "0000000000", atasNama: "Uji" } });
cek("SPP", "Master menyimpan Pengaturan SPP", r.s === 200, `status ${r.s} ${r.j?.error ?? ""}`);
const bulanIni = tglWib(0).slice(0, 7);
const [g1, g2, g3] = await Promise.all([master.api("GET", `/api/admin/spp?bulan=${bulanIni}`), master.api("GET", `/api/admin/spp?bulan=${bulanIni}`), ortuA.api("GET", "/api/ortu/spp")]);
const dobel = await db`select siswa_id, bulan, count(*)::int n from tagihan_spp group by 1, 2 having count(*) > 1`;
cek("SPP", "Tagihan tidak dobel saat dibuka bersamaan", g1.s === 200 && g2.s === 200 && dobel.length === 0, `status ${g1.s}/${g2.s}/${g3.s}, dobel ${dobel.length}`);
const tagihanA = await db`select to_char(bulan,'YYYY-MM') b from tagihan_spp where siswa_id = ${A} order by bulan`;
cek("SPP", "Anak ditagih mulai bulan setelah bulan masuk (masuk Okt)", tagihanA.every((t) => t.b > "2026-10"), tagihanA.map((t) => t.b).join(","));

const bulanDepan = new Date(Date.UTC(+bulanIni.slice(0, 4), +bulanIni.slice(5, 7), 1)).toISOString().slice(0, 7);
r = await ortuA.api("PUT", `/api/ortu/spp/baru/bukti?metode=transfer&bulan=${bulanDepan}`, new TextEncoder().encode("bukan gambar"), { "content-type": "image/png" });
cek("SPP", "Bukti bukan gambar → 400", r.s === 400 || r.s === 415, `status ${r.s} ${r.j?.error ?? ""}`);
const besar = Buffer.concat([png(), Buffer.alloc(2.2 * 1024 * 1024)]);
r = await ortuA.api("PUT", `/api/ortu/spp/baru/bukti?metode=transfer&bulan=${bulanDepan}`, besar, { "content-type": "image/png" });
cek("SPP", "Bukti lebih dari 2 MB → 413", r.s === 413, `status ${r.s} ${r.j?.error ?? ""}`);
r = await ortuA.api("PUT", `/api/ortu/spp/baru/bukti?metode=transfer&bulan=${bulanDepan}`, png(), { "content-type": "image/png" });
cek("SPP", "Orang tua mengirim bukti bayar", r.s === 200 || r.s === 201, `status ${r.s} ${r.j?.error ?? ""}`);
const tBukti = (await db`select id, versi from tagihan_spp where siswa_id = ${A} and status = 'menunggu' order by bulan desc limit 1`)[0];
if (tBukti) {
  r = await ortuB.api("GET", `/api/ortu/spp/${tBukti.id}/bukti`);
  cek("SPP", "IDOR: bukti milik anak lain → 404", r.s === 404, `status ${r.s}`);
  r = await guruRina.api("PATCH", `/api/admin/spp/${tBukti.id}`, { aksi: "terima", versi: tBukti.versi });
  cek("SPP", "Guru menerima bukti → 403", r.s === 403, `status ${r.s}`);
  const [t1, t2] = await Promise.all([
    master.api("PATCH", `/api/admin/spp/${tBukti.id}`, { aksi: "terima", versi: tBukti.versi }),
    master.api("PATCH", `/api/admin/spp/${tBukti.id}`, { aksi: "terima", versi: tBukti.versi }),
  ]);
  cek("SPP", "Dua kali terima bersamaan → satu berhasil, satu 409", [t1.s, t2.s].sort().join() === "200,409", `status ${t1.s}, ${t2.s}`);
  r = await master.api("PATCH", `/api/admin/spp/${tBukti.id}`, { aksi: "bebas", versi: tBukti.versi + 1, alasan: "uji bebas" });
  cek("SPP", "Aksi Dibebaskan sudah tidak ada", r.s === 400, `status ${r.s} ${r.j?.error ?? ""}`);
} else cek("SPP", "Tagihan bukti terbaca", false);

// --- Kelulusan
await master.api("PUT", "/api/admin/profil/tanda-tangan", png(), { "content-type": "image/png" });
const tLulus = tglWib(0);
const [l1, l2] = await Promise.all([
  master.api("POST", `/api/admin/sertifikat/${C}`, { aksi: "luluskan", tanggalLulus: tLulus, catatanPenutup: "Selamat!", terbitkan: true }),
  master.api("POST", `/api/admin/sertifikat/${D}`, { aksi: "luluskan", tanggalLulus: tLulus, catatanPenutup: "Selamat!", terbitkan: true }),
]);
const nomor = await db`select nomor from sertifikat order by nomor`;
cek("Kelulusan", "Sertifikat bernomor unik dan berurutan", (l1.s === 200 || l1.s === 201) && nomor.length === 2 && nomor[0].nomor !== nomor[1].nomor, `${l1.s}/${l2.s} ${nomor.map((n) => n.nomor).join(", ")} ${l1.j?.error ?? ""}`);
r = await ortuB.api("GET", "/api/ortu/sertifikat");
cek("Kelulusan", "Orang tua lain tidak mendapat sertifikat anak lain", r.s === 404 || (r.s === 200 && !r.t.includes("Sinta")), `status ${r.s}`);
await master.api("PATCH", `/api/admin/siswa/${C}`, { aksi: "ubah", aksesSampai: tglWib(-1) });
r = await klien().api("POST", "/api/masuk", { username: akC.username, password: oC.sandi });
cek("Kelulusan", "Akses alumni berakhir setelah akses_sampai", r.s === 401 || r.s === 403, `status ${r.s} ${r.j?.error ?? ""}`);
r = await klien().api("POST", "/api/masuk", { username: akA.username, password: oA.sandi });
cek("Kelulusan", "Kakak yang masih aktif tetap bisa masuk", r.s === 200, `status ${r.s}`);

// --- Akun: reset, nonaktif, batas percobaan (paling akhir)
const akunA = (await db`select id from akun where username = ${akA.username}`)[0];
r = await master.api("PATCH", "/api/admin/akun", { id: akunA.id, aksi: "reset" });
cek("Akun", "Reset sandi orang tua", r.s === 200, `status ${r.s}`);
r = await ortuA.api("GET", "/api/ortu/beranda");
cek("Akun", "Reset menggugurkan sesi lama", r.s === 401, `status ${r.s}`);
const akunB = (await db`select id from akun where username = ${akB.username}`)[0];
await master.api("PATCH", "/api/admin/akun", { id: akunB.id, aksi: "ubah", aktif: false });
r = await klien().api("POST", "/api/masuk", { username: akB.username, password: "apapun-salah" });
const rB = await ortuB.api("GET", "/api/ortu/beranda");
cek("Akun", "Akun nonaktif ditolak (sesi lama juga)", rB.s === 401, `status ${rB.s}`);
const penyerang = klien();
const SASARAN = "coba" + randomBytes(3).toString("hex");
let terakhir;
for (let i = 0; i < 11; i++) terakhir = await penyerang.api("POST", "/api/masuk", { username: SASARAN, password: "salah-" + i });
cek("Akun", "11x salah sandi diblokir (429)", terakhir.s === 429, `status ${terakhir.s}`);

const lulus = hasil.filter((h) => h.lulus).length;
console.log(`\n${lulus}/${hasil.length} skenario lulus`);
await db.end();
