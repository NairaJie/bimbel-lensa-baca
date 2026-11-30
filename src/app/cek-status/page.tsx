import type { Metadata } from "next";
import CekStatusForm from "@/components/CekStatusForm";
import PastelBackdrop from "@/components/PastelBackdrop";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";

export const metadata: Metadata = {
  title: "Cek Status Pendaftaran — Bimbel Lensa Baca",
  description:
    "Cek perkembangan pengajuan pendaftaran Bimbel Lensa Baca menggunakan kode pendaftaran 8 karakter.",
};

export default function CekStatusPage() {
  return (
    <>
      <SiteHeader />

      <main className="kertas margin-buku relative flex flex-1 flex-col justify-center overflow-hidden">
        <PastelBackdrop variant="kertas" />

        <div className="relative mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="text-center">
            <h1 className="font-display text-3xl font-bold leading-[1.15] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-4xl lg:text-5xl">
              Cek status <span className="gelombang whitespace-nowrap">pendaftaran</span>
            </h1>
            <p className="mx-auto mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg md:mt-4">
              Gunakan kode pendaftaran 8 karakter yang Ayah &amp; Bunda dapatkan setelah mendaftar untuk melihat apakah
              pengajuan sedang diproses, diterima, atau ditolak.
            </p>
          </div>

          <div className="mt-8 sm:mt-10">
            <CekStatusForm />
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
