import Link from "next/link";
import Image from "next/image";
import { LogoTulisan } from "@/components/BrandMark";
import { MASKOT } from "@/lib/maskot";
import { type Berita, formatTanggalBerita, type KategoriBerita } from "@/lib/konten";

export function warnaKategoriBerita(k: KategoriBerita): string {
  switch (k) {
    case "Pengumuman":
      return "bg-lemon text-ink";
    case "Kegiatan":
      return "bg-mint text-ok";
    default:
      return "bg-violet text-white";
  }
}

export default function KartuBerita({ berita }: { berita: Berita }) {
  return (
    <Link
      href={`/berita/${berita.slug}`}
      className="@container lapis group flex h-full flex-col overflow-hidden rounded-2xl bg-white md:rounded-card text-left [--edge:#bba8f2] transition-transform duration-150 hover:-translate-y-1"
    >
      <div className="relative aspect-[16/10] w-full shrink-0 bg-lilac-soft md:aspect-[3/2]">
        <div className="absolute inset-0 overflow-hidden">
          {berita.fotoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element -- mendukung file statis dan gambar unggahan /api/galeri
            <img
              src={berita.fotoSrc}
              alt={berita.judul}
              loading="lazy"
              className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-lilac/45">
              <LogoTulisan className="h-14 md:h-20" />
            </div>
          )}
        </div>

        <span
          className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm md:right-3.5 md:top-3.5 md:px-3 md:py-1 md:text-xs ${warnaKategoriBerita(berita.kategori)}`}
        >
          {berita.kategori}
        </span>

        <span
          className="absolute -bottom-4 left-4 flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-lemon shadow-sm ring-[3px] ring-white md:-bottom-5 md:left-5 md:h-11 md:w-11 md:ring-4"
          aria-hidden
        >
          {/* Wajah maskot: gambar dibesarkan lalu digeser supaya hanya kepalanya yang masuk lingkaran */}
          <Image
            src={MASKOT.gemas.src}
            alt=""
            width={MASKOT.gemas.lebar}
            height={MASKOT.gemas.tinggi}
            sizes="64px"
            className="absolute -left-[17%] -top-[9%] h-auto w-[134%] max-w-none"
          />
        </span>
      </div>

      <div className="flex flex-1 flex-col px-3.5 pb-3.5 pt-6 md:px-5 md:pb-5 md:pt-8">
        <h3 className="line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-violet md:line-clamp-none md:text-xl">
          {berita.judul}
        </h3>
        <p className="mb-3 mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted md:mb-5 md:mt-2.5 md:line-clamp-3 md:text-sm">{berita.ringkasan}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-lilac pt-2.5 text-[11px] font-semibold text-muted md:pt-3.5 md:text-xs">
          <time dateTime={berita.tanggal} className="whitespace-nowrap">{formatTanggalBerita(berita.tanggal)}</time>
          <span className="whitespace-nowrap font-bold text-violet group-hover:underline">
            <span className="@max-[13rem]:hidden md:hidden">Baca </span>
            <span className="max-md:hidden">Baca selengkapnya </span>→
          </span>
        </div>
      </div>
    </Link>
  );
}
