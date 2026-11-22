export const navItems = [
  { href: "/#slot", label: "Slot" },
  { href: "/#program", label: "Kelas" },
  { href: "/daftar", label: "Pendaftaran" },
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

