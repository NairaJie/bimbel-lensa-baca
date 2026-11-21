import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { validasiNomorHp } from "@/lib/formatPendaftar";
import { verifyHumanChallenge } from "@/lib/humanChallenge";
import { addNotifikasi } from "@/lib/notifStore";
import { addPendaftar, findDuplicatePendaftar, listPendaftar } from "@/lib/pendaftarStore";
import { batasiLaju, kunciKlien } from "@/lib/rateLimit";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";
import { hubunganValid } from "@/lib/statusPendaftar";
import { verifikasiTurnstile } from "@/lib/turnstile";

const BATAS_UKURAN_BODY = 10_000; // byte
const MAKS_PENGAJUAN_PER_JAM = 5;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const items = await listPendaftar();
  return NextResponse.json({ items });
}

// Bersihkan spasi berlebih dan karakter kontrol; potong sesuai batas panjang.
function bersihkan(nilai: unknown, maks: number): string {
  if (typeof nilai !== "string") return "";
  return nilai.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, maks);
}

// Usia dalam tahun penuh pada hari ini, atau null jika tanggal tidak valid / di masa depan.
function usiaTahun(tanggal: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) return null;
  const lahir = new Date(`${tanggal}T00:00:00`);
  if (Number.isNaN(lahir.getTime())) return null;
  const sekarang = new Date();
  if (lahir > sekarang) return null;
  let usia = sekarang.getFullYear() - lahir.getFullYear();
  const belumUlangTahun =
    sekarang.getMonth() < lahir.getMonth() ||
    (sekarang.getMonth() === lahir.getMonth() && sekarang.getDate() < lahir.getDate());
  if (belumUlangTahun) usia -= 1;
  return usia;
}

const ALFABET_KODE = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function kodePalsu(): string {
  let kode = "";
  for (let i = 0; i < 8; i++) kode += ALFABET_KODE[randomInt(ALFABET_KODE.length)];
  return kode;
}

export async function POST(request: Request) {
  const teks = await request.text().catch(() => "");
  if (teks.length === 0 || teks.length > BATAS_UKURAN_BODY) {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(teks);
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }
  const r = body as Record<string, unknown>;

  // 1. Honeypot: kolom tersembunyi terisi berarti bot. Tolak diam-diam (bot mengira berhasil, tidak ada yang disimpan).
  if (typeof r.website === "string" && r.website.trim().length > 0) {
    return NextResponse.json({ kode: kodePalsu(), status: "menunggu" }, { status: 201 });
  }

  // 2. Batas pengajuan per IP (maks. 5 per jam)
  const klien = kunciKlien(request);
  const limit = await batasiLaju("daftar", klien, MAKS_PENGAJUAN_PER_JAM, 60 * 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak pengajuan dari perangkat ini. Coba lagi dalam beberapa menit." },
      { status: 429, headers: { "Retry-After": String(limit.tungguDetik) } },
    );
  }

  // 3. Cloudflare Turnstile, diverifikasi di server
  const ipMentah = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined;
  const turnstile = await verifikasiTurnstile(typeof r.turnstileToken === "string" ? r.turnstileToken : "", ipMentah);
  if (!turnstile.ok) {
    return NextResponse.json({ error: turnstile.alasan }, { status: 400 });
  }

  // 4. Waktu pengisian minimal (token bertanda tangan)
  const humanCheck = verifyHumanChallenge(typeof r.challengeToken === "string" ? r.challengeToken : "");
  if (!humanCheck.ok) {
    return NextResponse.json({ error: humanCheck.reason }, { status: 400 });
  }

  // 5. Validasi kolom di server
  const namaAnak = bersihkan(r.namaAnak, 100);
  const tempatLahir = bersihkan(r.tempatLahir, 60);
  const tanggalLahir = bersihkan(r.tanggalLahir, 10);
  const namaOrtu = bersihkan(r.namaOrtu, 100);
  const alamat = bersihkan(r.alamat, 300);
  const noHp = bersihkan(r.noHp, 20);
  const sesiId = bersihkan(r.sesiId, 40);
  const hubungan = r.hubungan;
  const setuju = r.setuju === true;

  if (namaAnak.length < 2 || tempatLahir.length < 2 || namaOrtu.length < 2 || alamat.length < 5) {
    return NextResponse.json({ error: "Pastikan nama, tempat lahir, dan alamat terisi dengan benar." }, { status: 400 });
  }
  if (!hubunganValid(hubungan)) {
    return NextResponse.json({ error: "Pilih hubungan Anda dengan anak (ibu, ayah, atau saudara)." }, { status: 400 });
  }
  if (!validasiNomorHp(noHp)) {
    return NextResponse.json({ error: "Nomor HP / WhatsApp tidak valid." }, { status: 400 });
  }
  const usia = usiaTahun(tanggalLahir);
  if (usia === null || usia < 3 || usia > 12) {
    return NextResponse.json(
      { error: "Tanggal lahir tidak sesuai. Lensa Baca menerima anak usia sekitar 3 sampai 12 tahun." },
      { status: 400 },
    );
  }
  if (!sesiId) {
    return NextResponse.json({ error: "Pilih salah satu sesi kelas." }, { status: 400 });
  }
  if (!setuju) {
    return NextResponse.json({ error: "Persetujuan penggunaan data anak wajib dicentang." }, { status: 400 });
  }

  // 6. Duplikat
  const duplikat = await findDuplicatePendaftar(namaAnak, tanggalLahir, noHp);
  if (duplikat) {
    return NextResponse.json(
      {
        error:
          "Pendaftaran untuk anak ini dengan nomor HP yang sama sudah kami terima. Admin akan menghubungi lewat WhatsApp.",
      },
      { status: 409 },
    );
  }

  // 7. Sesi: sesi penuh tetap boleh dipilih dan masuk daftar tunggu
  const { jadwal } = bangunJadwal(await getJadwalConfig());
  const sesi = cariSesiDiJadwal(jadwal, sesiId);
  if (!sesi) {
    return NextResponse.json({ error: "Sesi kelas yang dipilih tidak ditemukan." }, { status: 400 });
  }
  const status = sesi.kosong > 0 ? "menunggu" : "daftar_tunggu";

  const item = await addPendaftar({
    namaAnak,
    tempatLahir,
    tanggalLahir,
    namaOrtu,
    hubungan,
    alamat,
    noHp,
    sesiId: sesi.id,
    sesiLabel: formatLabelSesi(sesi),
    status,
  });

  await addNotifikasi({
    jenis: status === "daftar_tunggu" ? "daftar_tunggu" : "pendaftar_baru",
    judul: `${status === "daftar_tunggu" ? "Daftar tunggu" : "Pendaftar baru"}: ${item.namaAnak}`,
    pesan: `Kode ${item.kode}. Sesi ${item.sesiLabel}. Menunggu dihubungi admin lewat WhatsApp.`,
    pendaftarId: item.id,
  });

  // Hanya kode dan status yang dikembalikan ke publik. Data anak tidak dikirim balik.
  return NextResponse.json({ kode: item.kode, status: item.status }, { status: 201 });
}
