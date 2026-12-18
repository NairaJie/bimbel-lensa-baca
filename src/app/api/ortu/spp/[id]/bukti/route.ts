import { NextResponse } from "next/server";
import { bacaBiner, GalatPermintaan, kirimGambar, responsGalat, TANPA_CACHE, wajibUuid } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { sql } from "@/lib/db";
import { addNotifikasi } from "@/lib/notifStore";
import { batasiLaju } from "@/lib/rateLimit";
import { MAKS_BYTE_BUKTI, rentangBulan } from "@/lib/spp";
import { buktiOrtu, dataSppOrtu, kirimBukti } from "@/lib/sppStore";

type Ctx = { params: Promise<{ id: string }> };

// Bukti milik anak lain → 404.
export async function GET(_request: Request, ctx: Ctx) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    return kirimGambar(await buktiOrtu(wajibUuid((await ctx.params).id), cek.sesi.siswaId));
  } catch (e) {
    return responsGalat(e, "membaca bukti pembayaran");
  }
}

// Isi file mentah; ?metode=qris|transfer&versi=n&bulan=2027-01,2027-02 (semua bulan yang dibayar; kosong = bulan tagihan ini).
// id "baru": bayar di muka saat belum ada tagihan, `bulan` wajib.
export async function PUT(request: Request, ctx: Ctx) {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    const mentah = (await ctx.params).id;
    const id = mentah === "baru" ? null : wajibUuid(mentah, "Tagihan tidak ditemukan.");
    const laju = await batasiLaju("spp", cek.sesi.akunId, 20, 3600);
    if (!laju.ok) throw new GalatPermintaan("Terlalu banyak percobaan. Coba lagi nanti ya.", 429);
    const p = new URL(request.url).searchParams;
    const bukti = await bacaBiner(request, MAKS_BYTE_BUKTI, "Ukuran foto maksimal 2 MB.");
    const daftarBulan = p.get("bulan")?.split(",").slice(0, 20).filter(Boolean) ?? [];
    await kirimBukti(cek.sesi, id, { metode: p.get("metode"), versi: Number(p.get("versi")), bulan: daftarBulan, bukti });
    const dataSpp = await dataSppOrtu(cek.sesi.siswaId);
    const [sn] = await sql()<{ nama_anak: string }[]>`select nama_anak from siswa where id = ${cek.sesi.siswaId}`.catch(() => []);
    const labelBulan = daftarBulan.length > 0 ? rentangBulan([...daftarBulan].sort()) : "SPP";
    await addNotifikasi({
      jenis: "spp_bukti",
      judul: `Bukti SPP: ${sn?.nama_anak ?? "Siswa"}`,
      pesan: `Bukti pembayaran ${labelBulan} dikirim dan menunggu dikonfirmasi.`,
    }).catch(() => undefined);
    return NextResponse.json(dataSpp, { headers: TANPA_CACHE });
  } catch (e) {
    return responsGalat(e, "mengirim bukti pembayaran");
  }
}
