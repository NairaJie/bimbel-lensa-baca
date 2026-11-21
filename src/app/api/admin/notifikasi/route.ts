import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { listNotifikasi, markAllNotifikasiRead, markNotifikasiRead } from "@/lib/notifStore";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

  const items = await listNotifikasi();
  const unreadCount = items.filter((n) => !n.dibaca).length;
  return NextResponse.json({ items, unreadCount });
}

export async function PATCH(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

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

