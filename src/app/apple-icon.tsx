import { ImageResponse } from "next/og";
import { LogoIcon } from "@/components/LogoIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS membulatkan sudut sendiri, jadi gambarnya dibuat penuh (tanpa sudut membulat).
export default function AppleIcon() {
  return new ImageResponse(<LogoIcon ukuran={180} bulat={0} />, { ...size });
}
