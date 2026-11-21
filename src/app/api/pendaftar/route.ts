import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { checkAndRecordRateLimit, getClientKey } from "@/lib/antiSpam";
import { validasiNomorHp } from "@/lib/formatPendaftar";
import { verifyHumanChallenge } from "@/lib/humanChallenge";
import { addNotifikasi } from "@/lib/notifStore";
import { addPendaftar, findDuplicatePendaftar, listPendaftar } from "@/lib/pendaftarStore";
import { cariSesiDiJadwal, formatLabelSesi, hitungJadwalDenganTerisi } from "@/lib/slotHelper";
import { listSlotConfigs } from "@/lib/slotStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const items = await listPendaftar();
  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }

  const record = body as Record<string, unknown>;

  // 1. Honeypot anti-bot (field tersembunyi tidak boleh terisi)
  const website = typeof record.website === "string" ? record.website.trim() : "";
  if (website.length > 0) {
    return NextResponse.json({ error: "Permintaan ditolak oleh filter keamanan." }, { status: 400 });
  }

  // 2. Verifikasi human senyap (token waktu pengisian bertanda tangan HMAC)
  const challengeToken = typeof record.challengeToken === "string" ? record.challengeToken : "";
  const humanCheck = verifyHumanChallenge(challengeToken);
  if (!humanCheck.ok) {
    return NextResponse.json({ error: humanCheck.reason }, { status: 400 });
  }

  // 3. Anti-spam rate limit per IP
  const rate = checkAndRecordRateLimit(getClientKey(request));
  if (!rate.ok) {
    return NextResponse.json({ error: rate.message }, { status: 429 });
  }

  // 4. Validasi seluruh kolom formulir
  const namaAnak = typeof record.namaAnak === "string" ? record.namaAnak.trim() : "";
  const tempatLahir = typeof record.tempatLahir === "string" ? record.tempatLahir.trim() : "";
  const tanggalLahir = typeof record.tanggalLahir === "string" ? record.tanggalLahir.trim() : "";
  const namaOrtu = typeof record.namaOrtu === "string" ? record.namaOrtu.trim() : "";
  const alamat = typeof record.alamat === "string" ? record.alamat.trim() : "";
  const noHp = typeof record.noHp === "string" ? record.noHp.trim() : "";
  const sesiId = typeof record.sesiId === "string" ? record.sesiId.trim() : "";
  const setuju = record.setuju === true;

  if (
    namaAnak.length < 2 ||
    tempatLahir.length < 2 ||
    !tanggalLahir ||
    namaOrtu.length < 2 ||
    alamat.length < 5 ||
    !validasiNomorHp(noHp) ||
    !sesiId ||
    !setuju
  ) {
    return NextResponse.json(
      { error: "Pastikan seluruh data, pilihan slot sesi, dan persetujuan terisi benar." },
      { status: 400 },
    );
  }

  // 5. Cek duplikat pendaftar agar tidak spam data yang sama
  const duplikat = await findDuplicatePendaftar(namaAnak, tanggalLahir, noHp);
  if (duplikat) {
    return NextResponse.json(
      {
        error: `Pendaftaran untuk ${namaAnak} dengan nomor HP ini sudah tercatat dan sedang menunggu konfirmasi admin.`,
      },
      { status: 409 },
    );
  }

  // 6. Cek ketersediaan slot sesi kelas dari jadwal
  const [semuaPendaftar, slotConfigs] = await Promise.all([listPendaftar(), listSlotConfigs()]);
  const { jadwal } = hitungJadwalDenganTerisi(semuaPendaftar, slotConfigs);
  const sesi = cariSesiDiJadwal(jadwal, sesiId);
  if (!sesi) {
    return NextResponse.json({ error: "Sesi kelas yang dipilih tidak ditemukan." }, { status: 400 });
  }
  if (sesi.kosong <= 0) {
    return NextResponse.json(
      { error: `Maaf, slot untuk ${formatLabelSesi(sesi)} baru saja penuh. Pilih sesi lain yang masih kosong ya.` },
      { status: 409 },
    );
  }

  const sesiLabel = formatLabelSesi(sesi);
  const item = await addPendaftar({
    namaAnak,
    tempatLahir,
    tanggalLahir,
    namaOrtu,
    alamat,
    noHp,
    sesiId: sesi.id,
    sesiLabel,
  });

  // 7. Buat notifikasi baru untuk admin
  await addNotifikasi({
    jenis: "pendaftar_baru",
    judul: `Pendaftar baru: ${item.namaAnak}`,
    pesan: `Wali ${item.namaOrtu} (${item.noHp}) mengajukan sesi ${item.sesiLabel}. Belum fix masuk, menunggu konfirmasi admin.`,
    pendaftarId: item.id,
  });

  return NextResponse.json({ item }, { status: 201 });
}
