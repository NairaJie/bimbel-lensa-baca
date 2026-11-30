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
      <line x1="40" y1="40" x2="52" y2="52" stroke="#ffe66d" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="16" fill="#3b2594" stroke="#ffffff" strokeWidth="5" />
      <path d="M17 23Q22.5 21 26.8 24V36.5Q22.5 33.8 17 35.6Z" fill="#ffd1e3" />
      <path d="M39 23Q33.5 21 29.2 24V36.5Q33.5 33.8 39 35.6Z" fill="#ffd1e3" />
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

