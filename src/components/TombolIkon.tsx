"use client";

import type { ReactNode } from "react";

// Tombol ikon kecil dengan tooltip (muncul saat diarahkan atau difokus) dan aria-label, untuk aksi sekunder per baris.
// Tujuannya layar tidak penuh teks; aksi utama tetap memakai tombol berteks.
type Warna = "biasa" | "bahaya" | "lembut";

const WARNA: Record<Warna, string> = {
  biasa: "border border-garis bg-white text-ink hover:bg-lilac-soft",
  lembut: "bg-sorot text-violet hover:bg-lemon",
  bahaya: "border border-garis bg-white text-[#b4235a] hover:bg-pink",
};

export default function TombolIkon({
  label,
  onClick,
  href,
  unduh,
  warna = "biasa",
  disabled,
  children,
}: {
  label: string;
  onClick?: () => void;
  href?: string;
  unduh?: boolean;
  warna?: Warna;
  disabled?: boolean;
  children: ReactNode;
}) {
  const kelas = `group/ikon relative inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-violet disabled:cursor-not-allowed disabled:opacity-40 ${WARNA[warna]}`;
  const tip = (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] font-semibold text-white opacity-0 shadow transition-opacity group-hover/ikon:opacity-100 group-focus-visible/ikon:opacity-100"
    >
      {label}
    </span>
  );
  if (href) {
    return (
      <a href={href} download={unduh || undefined} aria-label={label} className={kelas}>
        {children}
        {tip}
      </a>
    );
  }
  return (
    <button type="button" aria-label={label} onClick={onClick} disabled={disabled} className={kelas}>
      {children}
      {tip}
    </button>
  );
}

const svg = "h-4 w-4";
const garis = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export const IkonPindah = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M7 7h12l-3-3M17 17H5l3 3" />
  </svg>
);
export const IkonNonaktif = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 9h6" />
  </svg>
);
export const IkonUnggah = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);
export const IkonUnduh = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M12 4v12m0 0-4.5-4.5M12 16l4.5-4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);
export const IkonHapus = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3" />
  </svg>
);
export const IkonUbah = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" />
  </svg>
);
export const IkonTambah = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IkonWa = () => (
  <svg viewBox="0 0 20 20" className={svg} aria-hidden fill="currentColor">
    <path d="M10 2a8 8 0 0 0-6.9 12l-1 3.8 3.9-1A8 8 0 1 0 10 2Zm0 14.5a6.5 6.5 0 0 1-3.3-.9l-.3-.2-2.3.6.6-2.2-.2-.3A6.5 6.5 0 1 1 10 16.5Zm3.6-4.9c-.2-.1-1.2-.6-1.4-.6-.2-.1-.3-.1-.4.1l-.6.8c-.1.1-.2.1-.4 0a5.3 5.3 0 0 1-2.6-2.3c-.2-.3.2-.3.6-1 .1-.1 0-.2 0-.3l-.6-1.5c-.2-.4-.3-.3-.4-.3h-.4a.7.7 0 0 0-.5.2 2.2 2.2 0 0 0-.7 1.6 3.8 3.8 0 0 0 .8 2 8.7 8.7 0 0 0 3.3 2.9c1.2.5 1.7.6 2.3.5.4-.1 1.2-.5 1.4-1 .2-.4.2-.8.1-.9l-.5-.2Z" />
  </svg>
);
export const IkonKunci = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <rect x="5" y="10" width="14" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </svg>
);
export const IkonMata = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const IkonBuka = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="m9 6 6 6-6 6" />
  </svg>
);
export const IkonAkun = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M19 8v6M16 11h6" />
  </svg>
);
export const IkonAktif = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M12 3v8M6.3 7.5a8 8 0 1 0 11.4 0" />
  </svg>
);
export const IkonAtas = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="m6 15 6-6 6 6" />
  </svg>
);
export const IkonBawah = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);
export const IkonSalin = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
  </svg>
);
export const IkonTtd = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M3 17c2.5 0 3.5-9 6-9s1 8 3.5 8 2-4 4-4 1.5 3 4.5 3M3 21h18" />
  </svg>
);
export const IkonSembunyi = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" />
  </svg>
);
export const IkonBukaKunci = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <rect x="5" y="10" width="14" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 7.5-2" />
  </svg>
);
export const IkonLuar = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </svg>
);
export const IkonSilang = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);
export const IkonQr = () => (
  <svg viewBox="0 0 24 24" className={svg} aria-hidden {...garis}>
    <rect x="4" y="4" width="6" height="6" rx="1" />
    <rect x="14" y="4" width="6" height="6" rx="1" />
    <rect x="4" y="14" width="6" height="6" rx="1" />
    <path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18v2M18 14h2" />
  </svg>
);
