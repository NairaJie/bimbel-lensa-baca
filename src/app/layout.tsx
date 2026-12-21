import type { Metadata, Viewport } from "next";
import { Baloo_2, DM_Sans } from "next/font/google";
import { Suspense } from "react";
import DialogKonfirmasiHost from "@/components/DialogKonfirmasi";
import SmoothScroll from "@/components/SmoothScroll";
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

// Tidak boleh lebih kecil dari ukuran layar (tidak bisa di-zoom out); memperbesar tetap boleh demi aksesibilitas.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export const metadata: Metadata = {
  title: "Bimbel Lensa Baca",
  // Nama di bawah ikon saat ditambahkan ke layar utama iPhone.
  appleWebApp: { title: "Lensa Baca" },
  description:
    "Bimbingan belajar calistung (membaca, menulis, berhitung) untuk anak di Sekupang, Batam. Maksimal 6 murid per sesi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${heading.variable} ${body.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Suspense fallback={null}>
          <SmoothScroll />
        </Suspense>
        {children}
        <DialogKonfirmasiHost />
      </body>
    </html>
  );
}
