import type { Metadata } from "next";
import KartuBerita from "@/components/KartuBerita";
import PastelBackdrop from "@/components/PastelBackdrop";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { urutBeritaTerbaru } from "@/lib/konten";
import { getKonten } from "@/lib/kontenCache";

export const metadata: Metadata = {
  title: "Berita & Update — Bimbel Lensa Baca",
  description: "Berita terbaru, pengumuman jadwal, dan dokumentasi kegiatan belajar di Bimbel Lensa Baca.",
};

export default async function BeritaPage() {
  const konten = await getKonten();
  const beritaTerbit = urutBeritaTerbaru(konten.berita.filter((b) => b.terbit));

  return (
    <>
      <SiteHeader />

      <main className="kertas margin-buku relative flex-1 overflow-hidden">
        <PastelBackdrop variant="kertas" />

        <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h1 className="font-display text-3xl font-bold leading-[1.1] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-5xl">
              Berita &amp; <span className="gelombang whitespace-nowrap">Update</span>
            </h1>
            <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
              Rilis berita, pengumuman, dan informasi kegiatan terbaru di Bimbel Lensa Baca.
            </p>
          </div>

          <div className="mt-8 sm:mt-12">
            {beritaTerbit.length === 0 ? (
              <div className="lapis rounded-card bg-white p-10 text-center [--edge:#bba8f2]">
                <p className="font-display text-xl font-bold text-ink">Belum ada berita tayang</p>
                <p className="mt-2 text-sm text-muted">Berita dan pengumuman terbaru akan tampil di halaman ini.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
                {beritaTerbit.map((item) => (
                  <KartuBerita key={item.id} berita={item} />
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
