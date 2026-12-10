import { linkWaLembaga } from "@/lib/pesanWa";
import Link from "next/link";
import { Logo, navItems, SosialIkonBar } from "@/components/BrandMark";
import { kontak, lembaga, program } from "@/content/lembaga";

async function Tahun() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

export default function SiteFooter() {
  return (
    <footer className="on-violet bg-ink text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:grid-cols-2 sm:px-6 sm:py-16 lg:grid-cols-[1.5fr_1fr_1fr_1.3fr] lg:gap-12">
        <div>
          <Link href="/" className="flex items-center gap-2 text-white" aria-label={`${lembaga.nama}, ke beranda`}>
            <Logo className="h-9 w-9" />
            <span className="font-display text-2xl font-bold leading-none">{lembaga.nama}</span>
          </Link>
          <p className="mt-5 max-w-xs leading-relaxed">{lembaga.deskripsi}</p>
        </div>

        <nav aria-label="Jelajahi">
          <p className="font-display text-lg font-bold text-white">Jelajahi</p>
          <ul className="mt-4 space-y-3">
            {[...navItems, { href: "/#tanya", label: "Tanya jawab" }, { href: "/masuk", label: "Masuk orang tua" }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="transition-colors duration-150 hover:text-lemon">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Kelas">
          <p className="font-display text-lg font-bold text-white">Kelas</p>
          <ul className="mt-4 space-y-3">
            {program.map((p) => (
              <li key={p.nama}>
                <Link href="/#program" className="transition-colors duration-150 hover:text-lemon">
                  {p.nama}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <p className="font-display text-lg font-bold text-white">Kontak</p>
          <ul className="mt-4 space-y-3">
            <li>{kontak.alamat}</li>
            <li>{kontak.jam}</li>
            <li className="pt-1">
              <SosialIkonBar
                waHref={linkWaLembaga()}
                igHref={kontak.instagram.url}
                igHandle={kontak.instagram.handle}
                ukuran="footer"
              />
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-white/65 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            © <Tahun /> {lembaga.namaLengkap}
          </p>
          <p>Prototipe: sebagian besar isi masih data contoh.</p>
        </div>
      </div>
    </footer>
  );
}

