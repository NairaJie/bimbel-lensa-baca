import { kirimGambar, responsGalat } from "@/lib/apiBantu";
import { wajibOrtu } from "@/lib/auth";
import { ambilQris } from "@/lib/sppStore";

export async function GET() {
  const cek = await wajibOrtu();
  if (!cek.ok) return cek.res;
  try {
    return kirimGambar(await ambilQris());
  } catch (e) {
    return responsGalat(e, "membaca QRIS");
  }
}
