import { geist } from "@/app/fontAdmin";

// Tema admin (tahap 5): font Geist dan palet netral dengan ungu sebagai warna utama. Lihat .tema-admin di globals.css.
export default function Layout({ children }: LayoutProps<"/admin">) {
  return <div className={`${geist.variable} tema-admin flex min-h-full flex-1 flex-col`}>{children}</div>;
}
