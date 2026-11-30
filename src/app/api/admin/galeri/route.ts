import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { hapusFoto, tambahFoto, ubahFoto } from "@/lib/kontenStore";
import { MAKS_BYTE_GAMBAR, validasiBufferGambar } from "@/lib/uploadGambar";

async function butuhAdmin() {
  return (await isAdminAuthenticated()) ? null : NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
}

function galat(e: unknown) {
  return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan foto." }, { status: 400 });
}

// Unggah foto baru. Isi file dikirim apa adanya sebagai badan permintaan (bukan multipart), dengan
// keterangan di header X-Keterangan (di-encode URI). Jenis file ditentukan dari isinya.
export async function POST(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;

  const panjang = Number(request.headers.get("content-length") ?? "0");
  if (panjang > MAKS_BYTE_GAMBAR) {
    return NextResponse.json({ error: "Ukuran foto maksimal 4 MB. Perkecil dulu fotonya." }, { status: 413 });
  }
  const isi = Buffer.from(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  const cek = validasiBufferGambar(isi);
  if (!cek.ok) {
    return NextResponse.json({ error: cek.error }, { status: cek.status });
  }

  let keterangan = "";
  try {
    keterangan = decodeURIComponent(request.headers.get("x-keterangan") ?? "");
  } catch {
    keterangan = "";
  }

  try {
    const konten = await tambahFoto(cek.isi, cek.jenis, keterangan);
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

// Ubah keterangan atau geser urutan: { id, keterangan? , geser?: -1 | 1 }
export async function PATCH(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;
  const r = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof r.id !== "string") return NextResponse.json({ error: "ID foto wajib diisi." }, { status: 400 });
  try {
    const konten = await ubahFoto(r.id, { keterangan: r.keterangan, geser: r.geser });
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}

export async function DELETE(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;
  const r = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof r.id !== "string") return NextResponse.json({ error: "ID foto wajib diisi." }, { status: 400 });
  try {
    const konten = await hapusFoto(r.id);
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}
