import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminLoginForm from "@/components/AdminLoginForm";
import PastelBackdrop from "@/components/PastelBackdrop";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { ambilSesiOrtu } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Masuk Orang Tua — Bimbel Lensa Baca",
  description: "Masuk untuk melihat rapot digital dan perkembangan belajar Ananda di Bimbel Lensa Baca.",
  robots: { index: false, follow: false },
};

async function Isi() {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (sesi) redirect(sesi.wajibGantiSandi ? "/masuk/ganti-sandi" : "/ortu");
  return <AdminLoginForm untuk="ortu" />;
}

export default function MasukPage() {
  return (
    <>
      <SiteHeader />
      <main className="kertas relative flex flex-1 flex-col justify-center overflow-hidden">
        <PastelBackdrop variant="kertas" />
        <div className="relative px-4 py-10 sm:px-6">
          <Suspense fallback={null}>
            <Isi />
          </Suspense>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
