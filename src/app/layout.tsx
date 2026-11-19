import type { Metadata } from "next";
import { Baloo_2, DM_Sans } from "next/font/google";
import "./globals.css";

// Baloo 2 untuk judul dan angka (bulat, ramah anak), DM Sans untuk teks isi
const heading = Baloo_2({
  variable: "--font-heading",
  subsets: ["latin"],
});

const body = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bimbel Lensa Baca",
  description:
    "Bimbingan belajar calistung (membaca, menulis, berhitung) untuk anak di Sekupang, Batam. Maksimal 6 murid per sesi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
