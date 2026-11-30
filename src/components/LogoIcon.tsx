// Gambar logo untuk ikon tab browser dan ikon layar utama (dipakai oleh icon.tsx dan apple-icon.tsx).
export function LogoIcon({ ukuran, bulat = 0.25 }: { ukuran: number; bulat?: number }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
      <rect width="64" height="64" rx={64 * bulat} fill="#6a4be0" />
      <line x1="40" y1="40" x2="52" y2="52" stroke="#ffe66d" strokeWidth="7.5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="16" fill="#3b2594" stroke="#ffffff" strokeWidth="5" />
      <path d="M17 23Q22.5 21 26.8 24V36.5Q22.5 33.8 17 35.6Z" fill="#ffd1e3" />
      <path d="M39 23Q33.5 21 29.2 24V36.5Q33.5 33.8 39 35.6Z" fill="#ffd1e3" />
    </svg>
  );
}
