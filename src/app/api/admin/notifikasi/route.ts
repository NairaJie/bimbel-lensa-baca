import { NextResponse } from "next/server";
import { PERAN_STAF, wajibStaf } from "@/lib/auth";
import { listNotifikasi, markAllNotifikasiRead, markNotifikasiRead } from "@/lib/notifStore";

export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;

  const items = await listNotifikasi();
  const unreadCount = items.filter((n) => !n.dibaca).length;
  return NextResponse.json({ items, unreadCount });
}

export async function PATCH(request: Request) {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // Kosong berarti tandai semua dibaca
  }

  const id =
    typeof body === "object" && body !== null && "id" in body && typeof body.id === "string"
      ? body.id
      : null;

  const items = id ? await markNotifikasiRead(id) : await markAllNotifikasiRead();
  const unreadCount = items.filter((n) => !n.dibaca).length;
  return NextResponse.json({ items, unreadCount });
}

