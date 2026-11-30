export const navItems = [
  { href: "/#slot", label: "Slot" },
  { href: "/#program", label: "Kelas" },
  { href: "/#guru", label: "Guru" },
  { href: "/daftar", label: "Pendaftaran" },
  { href: "/cek-status", label: "Cek Status" },
  { href: "/berita", label: "Berita" },
  { href: "/#kontak", label: "Kontak" },
] as const;

export const tombolUtama =
  "chunky inline-flex items-center justify-center rounded-full bg-violet px-7 py-3 font-bold text-white [--edge:#3b2594] hover:bg-violet-dark";

export const tombolSekunder =
  "chunky inline-flex items-center justify-center rounded-full bg-pink px-7 py-3 font-bold text-ink [--edge:#e08db3] hover:bg-lemon";

export const tombolTerang =
  "chunky inline-flex items-center justify-center rounded-full bg-lemon px-7 py-3 font-bold text-ink [--edge:#cfa91c] hover:bg-paper";

// Logo: kaca pembesar (lensa) yang menyorot buku terbuka, di atas kotak ungu.
export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Logo Lensa Baca">
      <rect width="64" height="64" rx="16" fill="#6a4be0" />
      <line x1="40" y1="40" x2="52" y2="52" stroke="#ffd1e3" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="16" fill="#ffe66d" stroke="#ffffff" strokeWidth="5" />
      <path d="M17.5 23.2Q23 21.4 27.2 24.4V36.4Q23 33.6 17.5 35Z" fill="#ffd1e3" />
      <path d="M38.5 23.2Q33 21.4 28.8 24.4V36.4Q33 33.6 38.5 35Z" fill="#ffd1e3" />
    </svg>
  );
}

export function Bintang({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden>
      <path
        d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z"
        fill="currentColor"
      />
    </svg>
  );
}

export function IkonWhatsApp({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M21 11.5a8.5 8.5 0 0 1-12.5 7.5L3 20.5l1.6-5.2A8.5 8.5 0 1 1 21 11.5z" />
      <path
        d="M9.5 8.8c.2-.4.4-.4.7-.4h.5c.2 0 .4.1.5.4l.7 1.7c.1.2 0 .5-.1.6l-.5.6c.5.9 1.2 1.6 2.1 2.1l.6-.5c.2-.1.4-.2.6-.1l1.7.7c.3.1.4.3.4.5v.5c0 .3 0 .5-.4.7-.5.3-1.4.5-2.5.1-1.3-.5-2.8-1.6-3.8-3.2-1-1.6-1.3-2.9-.5-3.9z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}

export function IkonInstagram({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IkonMaps({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 21s-6-5.2-6-10a6 6 0 1 1 12 0c0 4.8-6 10-6 10z" />
      <circle cx="12" cy="11" r="2.5" />
    </svg>
  );
}

export function SosialIkonBar({
  waHref,
  igHref,
  igHandle,
  mapsHref,
  ukuran = "kontak",
}: {
  waHref: string;
  igHref: string;
  igHandle: string;
  mapsHref?: string;
  ukuran?: "kontak" | "footer";
}) {
  const tombol = ukuran === "footer" ? "h-10 w-10" : "h-12 w-12";
  const ikon = ukuran === "footer" ? "h-5 w-5" : "h-6 w-6";
  return (
    <div className="flex flex-wrap items-center gap-3">
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi via WhatsApp"
        title="Hubungi via WhatsApp"
        className={`chunky flex ${tombol} items-center justify-center rounded-full bg-mint text-ok [--edge:#7fcfae] hover:bg-lemon hover:text-ink`}
      >
        <IkonWhatsApp className={ikon} />
      </a>
      <a
        href={igHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Instagram ${igHandle}`}
        title={`Instagram ${igHandle}`}
        className={`chunky flex ${tombol} items-center justify-center rounded-full bg-pink text-[#b4235a] [--edge:#e08db3] hover:bg-lemon hover:text-ink`}
      >
        <IkonInstagram className={ikon} />
      </a>
      {mapsHref && (
        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Buka di Google Maps"
          title="Buka di Google Maps"
          className={`chunky flex ${tombol} items-center justify-center rounded-full bg-lemon text-ink [--edge:#cfa91c] hover:bg-lilac hover:text-violet`}
        >
          <IkonMaps className={ikon} />
        </a>
      )}
    </div>
  );
}

