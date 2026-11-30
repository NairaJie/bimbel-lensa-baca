import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { hapusBerita, tambahBerita, ubahBerita } from "@/lib/kontenStore";
import { type EkstensiGambar, validasiBufferGambar } from "@/lib/uploadGambar";

async function butuhAdmin() {
  return (await isAdminAuthenticated()) ? null : NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
}

function galat(e: unknown) {
  return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan berita." }, { status: 400 });
}

type GambarTerbaca = { isi: Buffer; ekstensi: EkstensiGambar };

async function bacaSatuGambar(file: FormDataEntryValue | null): Promise<
  | { ok: true; foto?: GambarTerbaca }
  | { ok: false; res: NextResponse }
> {
  if (!(file instanceof File) || file.size === 0) return { ok: true };
  const cek = validasiBufferGambar(Buffer.from(await file.arrayBuffer().catch(() => new ArrayBuffer(0))));
  if (!cek.ok) return { ok: false, res: NextResponse.json({ error: cek.error }, { status: cek.status }) };
  return { ok: true, foto: { isi: cek.isi, ekstensi: cek.jenis } };
}

async function bacaBanyakGambar(entries: FormDataEntryValue[]): Promise<
  | { ok: true; daftar: GambarTerbaca[] }
  | { ok: false; res: NextResponse }
> {
  const daftar: GambarTerbaca[] = [];
  for (const entry of entries) {
    const hasil = await bacaSatuGambar(entry);
    if (!hasil.ok) return hasil;
    if (hasil.foto) daftar.push(hasil.foto);
  }
  return { ok: true, daftar };
}

export async function POST(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Data formulir tidak valid." }, { status: 400 });

  const bacaFoto = await bacaSatuGambar(form.get("foto"));
  if (!bacaFoto.ok) return bacaFoto.res;

  const bacaGaleri = await bacaBanyakGambar(form.getAll("galeri"));
  if (!bacaGaleri.ok) return bacaGaleri.res;

  try {
    const konten = await tambahBerita({
      judul: form.get("judul"),
      kategori: form.get("kategori"),
      ringkasan: form.get("ringkasan"),
      isi: form.get("isi"),
      tanggal: form.get("tanggal"),
      terbit: form.get("terbit"),
      foto: bacaFoto.foto,
      galeriTambahan: bacaGaleri.daftar,
    });
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

export async function PATCH(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;

  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Data unggahan tidak valid." }, { status: 400 });
    const id = form.get("id");
    if (typeof id !== "string" || !id) {
      return NextResponse.json({ error: "ID berita wajib diisi." }, { status: 400 });
    }

    const bacaFoto = await bacaSatuGambar(form.get("foto"));
    if (!bacaFoto.ok) return bacaFoto.res;

    const bacaGaleri = await bacaBanyakGambar(form.getAll("galeri"));
    if (!bacaGaleri.ok) return bacaGaleri.res;

    const hapusGaleriRaw = form.get("hapusGaleriSrcs");
    let hapusGaleriSrcs: string[] | undefined;
    if (typeof hapusGaleriRaw === "string" && hapusGaleriRaw) {
      try {
        const parsed = JSON.parse(hapusGaleriRaw);
        if (Array.isArray(parsed)) {
          hapusGaleriSrcs = parsed.filter((x): x is string => typeof x === "string");
        }
      } catch {
        // Abaikan jika bukan JSON array valid
      }
    }

    try {
      const konten = await ubahBerita(id, {
        judul: form.has("judul") ? form.get("judul") : undefined,
        kategori: form.has("kategori") ? form.get("kategori") : undefined,
        ringkasan: form.has("ringkasan") ? form.get("ringkasan") : undefined,
        isi: form.has("isi") ? form.get("isi") : undefined,
        tanggal: form.has("tanggal") ? form.get("tanggal") : undefined,
        terbit: form.has("terbit") ? form.get("terbit") : undefined,
        hapusFoto: form.get("hapusFoto") === "true",
        foto: bacaFoto.foto,
        galeriTambahan: bacaGaleri.daftar,
        hapusGaleriSrcs,
      });
      revalidateTag("konten", { expire: 0 });
      return NextResponse.json({ konten });
    } catch (e) {
      return galat(e);
    }
  }

  const r = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof r.id !== "string" || !r.id) {
    return NextResponse.json({ error: "ID berita wajib diisi." }, { status: 400 });
  }
  try {
    const konten = await ubahBerita(r.id, {
      judul: r.judul,
      kategori: r.kategori,
      ringkasan: r.ringkasan,
      isi: r.isi,
      tanggal: r.tanggal,
      terbit: r.terbit,
    });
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
  if (typeof r.id !== "string" || !r.id) {
    return NextResponse.json({ error: "ID berita wajib diisi." }, { status: 400 });
  }
  try {
    const konten = await hapusBerita(r.id);
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}
