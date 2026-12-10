import { gambarRapotDigital, ukuranOg } from "@/lib/og/gambarRapot";

export const alt = "Rapot Digital Bimbel Lensa Baca";
export const size = ukuranOg;
export const contentType = "image/png";

export default function Image() {
  return gambarRapotDigital();
}
