import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { LOGO_TULISAN } from "@/lib/logo";

// Gambar pratinjau tautan untuk halaman rapot digital (/masuk, /ortu/*). Umum, TANPA data anak (UC-N01).
export const ukuranOg = { width: 1200, height: 630 };

export async function gambarRapotDigital() {
  const logo = `data:image/png;base64,${await readFile(join(process.cwd(), "public/logo/lensa-baca.png"), "base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 56,
          padding: "0 90px",
          background: "#6a4be0",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- next/og hanya mendukung <img> */}
        <img src={logo} alt="" width={400} height={Math.round((400 * LOGO_TULISAN.tinggi) / LOGO_TULISAN.lebar)} />
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 640 }}>
          <div style={{ fontSize: 34, color: "#ffe66d", fontWeight: 700 }}>Bimbel Lensa Baca</div>
          <div style={{ fontSize: 82, fontWeight: 800, lineHeight: 1.05, marginTop: 10 }}>Rapot Digital</div>
          <div style={{ fontSize: 32, marginTop: 22, color: "#e9e3ff", lineHeight: 1.3 }}>Masuk untuk melihat rapot dan perkembangan anak</div>
        </div>
      </div>
    ),
    { ...ukuranOg },
  );
}
