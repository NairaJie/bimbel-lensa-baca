import { wajibOrtu } from "@/lib/auth";
import { prosesGantiSandi } from "@/lib/gantiSandiApi";

export async function POST(request: Request) {
  const cek = await wajibOrtu(true);
  if (!cek.ok) return cek.res;
  return prosesGantiSandi(request, cek.sesi.akunId, false);
}
