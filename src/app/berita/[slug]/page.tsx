import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import KartuBerita, { warnaKategoriBerita } from "@/components/KartuBerita";
import PastelBackdrop from "@/components/PastelBackdrop";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { formatTanggalBerita, urutBeritaTerbaru } from "@/lib/konten";
import { getKonten } from "@/lib/kontenCache";
import { getKontenConfig } from "@/lib/kontenStore";

export const metadata: Metadata = {
  title: "Detail Berita — Bimbel Lensa Baca",
  description: "Artikel berita, pengumuman, dan kegiatan Bimbel Lensa Baca.",
};

export async function generateStaticParams() {
  const konten = await getKontenConfig();
  const slugs = konten.berita.filter((b) => b.terbit).map((b) => ({ slug: b.slug }));
  return slugs.length > 0 ? slugs : [{ slug: "test-class-gratis-30-menit-sebelum-pilih-sesi" }];
}

async function BeritaDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const konten = await getKonten();
  const semuaTerbit = urutBeritaTerbaru(konten.berita.filter((b) => b.terbit));
  const artikel = semuaTerbit.find((b) => b.slug === slug);

  if (!artikel) {
    notFound();
  }

  const paragraf = artikel.isi
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const beritaLainnya = semuaTerbit.filter((b) => b.id !== artikel.id).slice(0, 3);

  return (
    <>
      {/* Header artikel: ditarik setinggi navbar (60px) supaya latar ungu menempel ke atas layar */}
      <section className="on-violet relative -mt-[60px] overflow-hidden bg-violet text-white">
        <PastelBackdrop variant="gelap" />
        <div className="relative mx-auto max-w-6xl px-4 pb-8 pt-[100px] sm:px-6 sm:pb-12 sm:pt-[116px]">
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-white/90">
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${warnaKategoriBerita(artikel.kategori)} ring-2 ring-white/25`}>
              {artikel.kategori}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg viewBox="0 0 20 20" className="h-4 w-4 text-lemon" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden>
                <rect x="3" y="4.5" width="14" height="12.5" rx="2.5" />
                <path d="M7 2.5v3M13 2.5v3M3 8.5h14" strokeLinecap="round" />
              </svg>
              <time dateTime={artikel.tanggal}>{formatTanggalBerita(artikel.tanggal)}</time>
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold leading-tight text-white sm:text-4xl lg:text-[2.6rem]">
            {artikel.judul}
          </h1>
        </div>
      </section>

      {/* Isi artikel lebar (foto di atas tengah, paragraf melebar di bawahnya) */}
      <article className="kertas margin-buku relative overflow-hidden">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <div className="lapis rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-8 lg:p-10">
            {artikel.fotoSrc && (
              <div className="relative mx-auto aspect-[3/2] w-full max-w-3xl overflow-hidden rounded-panel bg-lilac-soft shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element -- foto utama artikel rasio 3:2 */}
                <img src={artikel.fotoSrc} alt={artikel.judul} className="absolute inset-0 h-full w-full object-cover" />
              </div>
            )}

            <div className={`${artikel.fotoSrc ? "mt-7 sm:mt-9" : ""} space-y-5 text-base leading-relaxed text-ink/90 sm:text-lg`}>
              {paragraf.map((teks, i) => (
                <p key={i}>{teks}</p>
              ))}
            </div>

            {artikel.galeriFoto.length > 0 && (
              <div className="mt-8 space-y-6 lg:mt-10">
                {artikel.galeriFoto.map((src, i) => (
                  <div
                    key={`${src}-${i}`}
                    className="relative mx-auto aspect-[3/2] w-full max-w-3xl overflow-hidden rounded-panel bg-lilac-soft shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- foto dokumentasi tambahan rasio 3:2 */}
                    <img
                      src={src}
                      alt={`Dokumentasi ${artikel.judul} (${i + 1})`}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Berita lainnya di bagian bawah seperti referensi */}
      {beritaLainnya.length > 0 && (
        <section className="border-t border-lilac bg-lilac-soft/65">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Berita Lainnya</h2>
              <Link href="/berita" className="text-sm font-bold text-violet hover:underline">
                Lihat semua berita →
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 md:gap-6 lg:grid-cols-3">
              {beritaLainnya.map((item) => (
                <KartuBerita key={item.id} berita={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function DetailFallback() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
      <div className="lapis rounded-card bg-white p-10 [--edge:#bba8f2]">
        <p className="font-display text-xl font-bold text-violet">Memuat artikel berita...</p>
      </div>
    </div>
  );
}

export default function BeritaDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<DetailFallback />}>
          <BeritaDetail params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
