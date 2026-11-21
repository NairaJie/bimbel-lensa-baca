import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { verifyHumanChallenge } from "@/lib/humanChallenge";
import { addNotifikasi } from "@/lib/notifStore";
import { addPendaftar, findDuplicatePendaftar, listPendaftar } from "@/lib/pendaftarStore";
import { batasiLaju, kunciKlien } from "@/lib/rateLimit";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";
import { verifikasiTurnstile } from "@/lib/turnstile";
import { validasiPendaftar } from "@/lib/validasiPendaftar";

const BATAS_UKURAN_BODY = 10_000; // byte
const MAKS_PENGAJUAN_PER_JAM = 5;

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const items = await listPendaftar();
  return NextResponse.json({ items });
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
  const humanCheck = await verifyHumanChallenge(typeof r.challengeToken === "string" ? r.challengeToken : "");
  if (!humanCheck.ok) {
    return NextResponse.json({ error: humanCheck.reason }, { status: 400 });
  }

  // 5. Validasi kolom di server (aturan sama dengan input manual admin)
  const cek = validasiPendaftar(r);
  if (!cek.ok) {
    return NextResponse.json({ error: cek.error }, { status: 400 });
  }
  const { namaAnak, tempatLahir, tanggalLahir, namaOrtu, hubungan, alamat, noHp, sesiId } = cek.data;

  try {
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
      sumber: "form",
    });

    await addNotifikasi({
      jenis: status === "daftar_tunggu" ? "daftar_tunggu" : "pendaftar_baru",
      judul: `${status === "daftar_tunggu" ? "Daftar tunggu" : "Pendaftar baru"}: ${item.namaAnak}`,
      pesan: `Kode ${item.kode}. Sesi ${item.sesiLabel}. Menunggu dihubungi admin lewat WhatsApp.`,
      pendaftarId: item.id,
    });

    // Hanya kode dan status yang dikembalikan ke publik. Data anak tidak dikirim balik.
    return NextResponse.json({ kode: item.kode, status: item.status }, { status: 201 });
  } catch (e) {
    // Jangan bocorkan detail galat ke pengguna dan jangan mencatat data anak.
    console.error("Pendaftaran gagal diproses:", e instanceof Error ? e.message : "galat tidak dikenal");
    return NextResponse.json(
      { error: "Layanan pendaftaran sedang bermasalah. Mohon coba lagi sebentar lagi." },
      { status: 503 },
    );
  }
}
