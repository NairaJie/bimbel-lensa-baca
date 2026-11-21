import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { hapusFoto, tambahFoto, ubahFoto } from "@/lib/kontenStore";

const MAKS_BYTE = 4 * 1024 * 1024; // 4 MB

// Kenali jenis gambar dari isi file (bukan dari nama atau tipe yang dikirim browser).
function jenisGambar(b: Buffer): "jpg" | "png" | "webp" | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.length > 12 && b.subarray(0, 4).toString("ascii") === "RIFF" && b.subarray(8, 12).toString("ascii") === "WEBP") return "webp";
  return null;
}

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
  if (panjang > MAKS_BYTE) {
    return NextResponse.json({ error: "Ukuran foto maksimal 4 MB. Perkecil dulu fotonya." }, { status: 413 });
  }
  const isi = Buffer.from(await request.arrayBuffer().catch(() => new ArrayBuffer(0)));
  if (isi.length === 0) {
    return NextResponse.json({ error: "Pilih file foto terlebih dahulu." }, { status: 400 });
  }
  if (isi.length > MAKS_BYTE) {
    return NextResponse.json({ error: "Ukuran foto maksimal 4 MB. Perkecil dulu fotonya." }, { status: 413 });
  }
  const jenis = jenisGambar(isi);
  if (!jenis) {
    return NextResponse.json({ error: "Format foto harus JPG, PNG, atau WebP." }, { status: 400 });
  }

  let keterangan = "";
  try {
    keterangan = decodeURIComponent(request.headers.get("x-keterangan") ?? "");
  } catch {
    keterangan = "";
  }

  try {
    const konten = await tambahFoto(isi, jenis, keterangan);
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
