import { ImageResponse } from "next/og";
import { LogoIcon } from "@/components/LogoIcon";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<LogoIcon ukuran={512} />, { ...size });
}
