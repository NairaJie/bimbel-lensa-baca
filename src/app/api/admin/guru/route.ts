import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { hapusGuru, tambahGuru, ubahGuru } from "@/lib/kontenStore";
import { type EkstensiGambar, validasiBufferGambar } from "@/lib/uploadGambar";

async function butuhAdmin() {
  return (await isAdminAuthenticated()) ? null : NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
}

function galat(e: unknown) {
  return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan profil guru." }, { status: 400 });
}

async function bacaFotoForm(file: FormDataEntryValue | null): Promise<
  | { ok: true; foto?: { isi: Buffer; ekstensi: EkstensiGambar } }
  | { ok: false; res: NextResponse }
> {
  if (!(file instanceof File) || file.size === 0) return { ok: true };
  const cek = validasiBufferGambar(Buffer.from(await file.arrayBuffer().catch(() => new ArrayBuffer(0))));
  if (!cek.ok) return { ok: false, res: NextResponse.json({ error: cek.error }, { status: cek.status }) };
  return { ok: true, foto: { isi: cek.isi, ekstensi: cek.jenis } };
}

// Tambah guru baru (multipart/form-data: nama, bio?, urutan?, foto?).
export async function POST(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Data formulir tidak valid." }, { status: 400 });

  const baca = await bacaFotoForm(form.get("foto"));
  if (!baca.ok) return baca.res;

  try {
    const konten = await tambahGuru({
      nama: form.get("nama"),
      bio: form.get("bio"),
      peran: form.get("peran"),
      instagram: form.get("instagram"),
      email: form.get("email"),
      urutan: form.get("urutan"),
      foto: baca.foto,
    });
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

// Ubah data guru sekaligus (multipart/form-data atau JSON): nama, bio, urutan, foto, hapusFoto, geser.
export async function PATCH(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;

  const ct = request.headers.get("content-type") ?? "";
  if (ct.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return NextResponse.json({ error: "Data unggahan tidak valid." }, { status: 400 });
    const id = form.get("id");
    if (typeof id !== "string" || !id) {
      return NextResponse.json({ error: "ID guru wajib diisi." }, { status: 400 });
    }

    const baca = await bacaFotoForm(form.get("foto"));
    if (!baca.ok) return baca.res;

    try {
      const konten = await ubahGuru(id, {
        nama: form.has("nama") ? form.get("nama") : undefined,
        bio: form.has("bio") ? form.get("bio") : undefined,
        peran: form.has("peran") ? form.get("peran") : undefined,
        instagram: form.has("instagram") ? form.get("instagram") : undefined,
        email: form.has("email") ? form.get("email") : undefined,
        urutan: form.has("urutan") ? form.get("urutan") : undefined,
        hapusFoto: form.get("hapusFoto") === "true",
        foto: baca.foto,
      });
      revalidateTag("konten", { expire: 0 });
      return NextResponse.json({ konten });
    } catch (e) {
      return galat(e);
    }
  }

  const r = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof r.id !== "string") return NextResponse.json({ error: "ID guru wajib diisi." }, { status: 400 });
  try {
    const konten = await ubahGuru(r.id, {
      nama: r.nama,
      peran: r.peran,
      bio: r.bio,
      instagram: r.instagram,
      email: r.email,
      urutan: r.urutan,
      geser: r.geser,
      hapusFoto: r.hapusFoto,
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
  if (typeof r.id !== "string") return NextResponse.json({ error: "ID guru wajib diisi." }, { status: 400 });
  try {
    const konten = await hapusGuru(r.id);
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}
