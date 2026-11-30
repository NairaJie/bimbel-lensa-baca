import Link from "next/link";
import { Logo } from "@/components/BrandMark";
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
      className="lapis group flex h-full flex-col overflow-hidden rounded-card bg-white text-left [--edge:#bba8f2] transition-transform duration-150 hover:-translate-y-1"
    >
      <div className="relative aspect-[3/2] w-full shrink-0 bg-lilac-soft">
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
              <Logo className="h-14 w-14 opacity-85" />
            </div>
          )}
        </div>

        <span
          className={`absolute right-3.5 top-3.5 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${warnaKategoriBerita(berita.kategori)}`}
        >
          {berita.kategori}
        </span>

        <span
          className="absolute -bottom-5 left-5 flex h-11 w-11 items-center justify-center rounded-full bg-violet shadow-sm ring-4 ring-white"
          aria-hidden
        >
          <Logo className="h-7 w-7" />
        </span>
      </div>

      <div className="flex flex-1 flex-col px-5 pb-5 pt-8">
        <h3 className="font-display text-lg font-bold leading-snug text-ink transition-colors group-hover:text-violet sm:text-xl">
          {berita.judul}
        </h3>
        <p className="mb-5 mt-2.5 line-clamp-3 text-sm leading-relaxed text-muted">{berita.ringkasan}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-lilac pt-3.5 text-xs font-semibold text-muted">
          <time dateTime={berita.tanggal}>{formatTanggalBerita(berita.tanggal)}</time>
          <span className="font-bold text-violet group-hover:underline">Baca selengkapnya →</span>
        </div>
      </div>
    </Link>
  );
}
