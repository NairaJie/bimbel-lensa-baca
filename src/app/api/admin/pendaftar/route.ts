import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { type HasilAkunOrtu, siapkanAkunOrtu } from "@/lib/akunStore";
import { addNotifikasi } from "@/lib/notifStore";
import { addPendaftar, deletePendaftar, findDuplicatePendaftar } from "@/lib/pendaftarStore";
import { masukkanDariPendaftar, SiswaError } from "@/lib/siswaStore";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";
import { labelStatus, statusValid } from "@/lib/statusPendaftar";
import { bersihkan, validasiPendaftar } from "@/lib/validasiPendaftar";

// Input manual oleh admin (mis. orang tua datang langsung ke lokasi). Datanya sama dengan formulir online,
// hanya ditandai sumber "manual". Tidak perlu Turnstile/rate limit karena hanya admin yang sudah login.
export async function POST(request: Request) {
  const akses = await wajibStaf(PERAN_STAF);
  if (!akses.ok) return akses.res;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Data pendaftaran tidak valid." }, { status: 400 });
  }
  const r = body as Record<string, unknown>;

  const cek = validasiPendaftar(r);
  if (!cek.ok) {
    return NextResponse.json({ error: cek.error }, { status: 400 });
  }
  const d = cek.data;

  if (r.status !== undefined && !statusValid(r.status)) {
    return NextResponse.json({ error: "Status tidak dikenal." }, { status: 400 });
  }
  const status = statusValid(r.status) ? r.status : "menunggu";
  const catatanAdmin = bersihkan(r.catatanAdmin, 500) || undefined;

  const duplikat = await findDuplicatePendaftar(d.namaAnak, d.tanggalLahir, d.noHp);
  if (duplikat) {
    return NextResponse.json(
      { error: `Data ini sudah ada (kode ${duplikat.kode}, status ${labelStatus[duplikat.status]}). Buka datanya di daftar pendaftar.` },
      { status: 409 },
    );
  }

  const config = await getJadwalConfig();
  const { jadwal } = bangunJadwal(config);
  const sesi = cariSesiDiJadwal(jadwal, d.sesiId);
  if (!sesi) {
    return NextResponse.json({ error: "Sesi kelas yang dipilih tidak ditemukan." }, { status: 400 });
  }

  const item = await addPendaftar({
    ...d,
    sesiId: sesi.id,
    sesiLabel: formatLabelSesi(sesi),
    status,
    sumber: "manual",
    catatanAdmin,
  });

  // Input manual langsung berstatus Mulai belajar: anak ikut masuk ke daftar kelas, atau dibatalkan bila sesinya penuh.
  let akunOrtu: HasilAkunOrtu | null = null;
  if (item.status === "mulai_belajar") {
    try {
      const siswa = await masukkanDariPendaftar(
        {
          id: item.id,
          kode: item.kode,
          namaAnak: item.namaAnak,
          namaOrtu: item.namaOrtu,
          noHp: item.noHp,
          sesiId: item.sesiId,
          tanggalLahir: item.tanggalLahir,
        },
        new Map(config.sesi.map((s) => [s.id, s.kapasitas] as const)),
      );
      akunOrtu = await siapkanAkunOrtu(siswa.id, akses.sesi.akunId).catch((e) => {
        console.error("Gagal menyiapkan akun orang tua:", e instanceof Error ? e.message : e);
        return null;
      });
    } catch (e) {
      await deletePendaftar(item.id);
      if (e instanceof SiswaError) return NextResponse.json({ error: e.message }, { status: e.status });
      throw e;
    }
  }

  await addNotifikasi({
    jenis: "status",
    judul: `Input manual: ${item.namaAnak}`,
    pesan: `Kode ${item.kode}. Status ${labelStatus[item.status]}. Sesi ${item.sesiLabel}.`,
    pendaftarId: item.id,
  });

  return NextResponse.json({ item, akunOrtu }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
