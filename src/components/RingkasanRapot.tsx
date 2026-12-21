"use client";

import type { ReactNode } from "react";

// Kartu angka seragam (dipakai dashboard orang tua): putih, angka besar, keterangan kecil. Bisa diklik.
export function KartuAngka({
  label,
  nilai,
  tambahan,
  ket,
  sorot = false,
  onClick,
}: {
  label: string;
  nilai: ReactNode;
  tambahan?: ReactNode;
  ket?: ReactNode;
  sorot?: boolean; // ungu muda: ada yang perlu ditindaklanjuti
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`lapis flex h-full min-w-0 cursor-pointer flex-col rounded-card p-4 text-left transition-colors sm:p-5 ${
        sorot ? "bg-sorot hover:bg-lemon" : "bg-white hover:bg-lilac-soft"
      }`}
    >
      <span className={`text-xs font-medium leading-snug sm:text-[13px] ${sorot ? "text-violet" : "text-muted"}`}>{label}</span>
      <span className="mt-2 font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">
        {nilai}
        {tambahan && <span className="text-base font-semibold text-muted sm:text-lg">{tambahan}</span>}
      </span>
      {ket && <span className="mt-2 text-xs leading-snug text-muted">{ket}</span>}
    </button>
  );
}
