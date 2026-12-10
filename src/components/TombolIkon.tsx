"use client";

import type { ReactNode } from "react";

// Tombol ikon kecil dengan tooltip (muncul saat diarahkan atau difokus) dan aria-label, untuk aksi sekunder per baris.
// Tujuannya layar tidak penuh teks; aksi utama tetap memakai tombol berteks.
type Warna = "biasa" | "bahaya" | "lembut";

const WARNA: Record<Warna, string> = {
  biasa: "bg-white text-ink hover:bg-lemon",
  lembut: "bg-lilac-soft text-violet hover:bg-lemon hover:text-ink",
  bahaya: "bg-white text-[#b4235a] hover:bg-pink",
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
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 -translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[11px] font-bold text-white opacity-0 shadow transition-opacity group-hover/ikon:opacity-100 group-focus-visible/ikon:opacity-100"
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
