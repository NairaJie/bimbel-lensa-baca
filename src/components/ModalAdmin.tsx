"use client";

import { type ReactNode, useEffect } from "react";

// Jendela kecil di atas dashboard (form ubah, atur sandi, tanda tangan, detail siswa).
// posisi "tengah" untuk form, "kanan" untuk panel detail yang lebih panjang. Tutup lewat tombol, latar, atau Esc.
export default function ModalAdmin({
  judul,
  subjudul,
  onTutup,
  children,
  posisi = "tengah",
  lebar = "max-w-lg",
}: {
  judul: ReactNode;
  subjudul?: ReactNode;
  onTutup: () => void;
  children: ReactNode;
  posisi?: "tengah" | "kanan";
  lebar?: string;
}) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onTutup();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onTutup]);

  const kanan = posisi === "kanan";
  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-[60] flex bg-ink/40 ${kanan ? "justify-end" : "items-end justify-center sm:items-center sm:p-6"}`}
    >
      <button type="button" aria-label="Tutup" className="absolute inset-0 cursor-default" onClick={onTutup} />
      <div
        className={`relative flex w-full ${lebar} flex-col bg-white shadow-card ${
          kanan ? "h-full" : "max-h-[92vh] rounded-t-3xl sm:rounded-card"
        }`}
      >
        <div className="flex items-start justify-between gap-3 border-b border-lilac/70 px-5 py-4">
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold leading-tight text-ink">{judul}</div>
            {subjudul && <div className="mt-0.5 text-xs text-muted">{subjudul}</div>}
          </div>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
