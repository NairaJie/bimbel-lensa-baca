import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { hapusTestimoni, tambahTestimoni, ubahTestimoni } from "@/lib/kontenStore";

async function butuhAdmin() {
  return (await isAdminAuthenticated()) ? null : NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
}

async function bacaJson(request: Request): Promise<Record<string, unknown>> {
  const teks = await request.text().catch(() => "");
  if (!teks || teks.length > 5_000) throw new Error("Permintaan tidak valid.");
  const nilai = JSON.parse(teks) as unknown;
  if (typeof nilai !== "object" || nilai === null) throw new Error("Permintaan tidak valid.");
  return nilai as Record<string, unknown>;
}

function galat(e: unknown) {
  return NextResponse.json({ error: e instanceof Error ? e.message : "Gagal menyimpan testimoni." }, { status: 400 });
}

export async function POST(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;
  try {
    const konten = await tambahTestimoni(await bacaJson(request));
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten }, { status: 201 });
  } catch (e) {
    return galat(e);
  }
}

export async function PATCH(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;
  try {
    const body = await bacaJson(request);
    const konten = await ubahTestimoni(typeof body.id === "string" ? body.id : "", body);
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}

export async function DELETE(request: Request) {
  const tolak = await butuhAdmin();
  if (tolak) return tolak;
  try {
    const body = await bacaJson(request);
    const konten = await hapusTestimoni(typeof body.id === "string" ? body.id : "");
    revalidateTag("konten", { expire: 0 });
    return NextResponse.json({ konten });
  } catch (e) {
    return galat(e);
  }
}
