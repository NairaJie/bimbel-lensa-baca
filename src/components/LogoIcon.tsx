// Gambar logo untuk ikon tab browser dan ikon layar utama (dipakai oleh icon.tsx dan apple-icon.tsx).
export function LogoIcon({ ukuran, bulat = 0.25 }: { ukuran: number; bulat?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx={64 * bulat} fill="#6a4be0" />
      <line x1="40" y1="40" x2="52" y2="52" stroke="#ffd1e3" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="16" fill="#ffe66d" stroke="#ffffff" strokeWidth="5" />
      <path d="M17.5 23.2Q23 21.4 27.2 24.4V36.4Q23 33.6 17.5 35Z" fill="#ffd1e3" />
      <path d="M38.5 23.2Q33 21.4 28.8 24.4V36.4Q33 33.6 38.5 35Z" fill="#ffd1e3" />
    </svg>
  );
}
