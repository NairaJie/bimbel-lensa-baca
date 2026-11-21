export const navItems = [
  { href: "/#slot", label: "Slot" },
  { href: "/#program", label: "Kelas" },
  { href: "/#tentang", label: "Tentang" },
  { href: "/daftar", label: "Pendaftaran" },
  { href: "/#kontak", label: "Kontak" },
] as const;

export const tombolUtama =
  "chunky inline-flex items-center justify-center rounded-full bg-violet px-7 py-3 font-bold text-white [--edge:#3b2594] hover:bg-violet-dark";

export const tombolSekunder =
  "chunky inline-flex items-center justify-center rounded-full bg-pink px-7 py-3 font-bold text-ink [--edge:#e08db3] hover:bg-lemon";

export const tombolTerang =
  "chunky inline-flex items-center justify-center rounded-full bg-lemon px-7 py-3 font-bold text-ink [--edge:#cfa91c] hover:bg-paper";

export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="13" cy="13" r="9" fill="var(--lemon)" stroke="currentColor" strokeWidth="3" />
      <line x1="20" y1="20" x2="28" y2="28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="13" cy="13" r="3" fill="currentColor" />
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

