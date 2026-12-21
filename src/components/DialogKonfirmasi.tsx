"use client";

import { useEffect, useRef, useState } from "react";

export type OpsiKonfirmasi = {
  judul?: string;
  pesan: string;
  labelOk?: string;
  labelBatal?: string;
  bahaya?: boolean;
};

type ItemAntrean = Required<OpsiKonfirmasi> & {
  resolve: (ya: boolean) => void;
};

type Listener = (item: ItemAntrean | null) => void;

const listeners = new Set<Listener>();
const antrean: ItemAntrean[] = [];
let aktif: ItemAntrean | null = null;

function siarkan() {
  for (const fn of listeners) fn(aktif);
}

function deteksiBahaya(pesan: string): boolean {
  return /\b(hapus|nonaktifkan|keluar|tolak|reset|batal|lewat|belum tercapai|tanpa menyimpan)\b/i.test(pesan);
}

function normalisasi(opsi: string | OpsiKonfirmasi): Required<OpsiKonfirmasi> {
  if (typeof opsi === "string") {
    const bahaya = deteksiBahaya(opsi);
    return {
      judul: bahaya ? "Konfirmasi Tindakan" : "Konfirmasi",
      pesan: opsi,
      labelOk: "Ya, lanjutkan",
      labelBatal: "Batal",
      bahaya,
    };
  }
  const bahaya = opsi.bahaya ?? deteksiBahaya(opsi.pesan);
  return {
    judul: opsi.judul ?? (bahaya ? "Konfirmasi Tindakan" : "Konfirmasi"),
    pesan: opsi.pesan,
    labelOk: opsi.labelOk ?? "Ya, lanjutkan",
    labelBatal: opsi.labelBatal ?? "Batal",
    bahaya,
  };
}

export function konfirmasi(opsi: string | OpsiKonfirmasi): Promise<boolean> {
  return new Promise((resolve) => {
    const item: ItemAntrean = { ...normalisasi(opsi), resolve };
    if (!aktif) {
      aktif = item;
      siarkan();
    } else {
      antrean.push(item);
    }
  });
}

function selesaikan(ya: boolean) {
  const sekarang = aktif;
  if (!sekarang) return;
  aktif = antrean.shift() ?? null;
  siarkan();
  sekarang.resolve(ya);
}

export default function DialogKonfirmasiHost() {
  const [item, setItem] = useState<ItemAntrean | null>(aktif);
  const okBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const fn: Listener = (baru) => setItem(baru);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  useEffect(() => {
    if (!item) return;
    okBtnRef.current?.focus();
    const saatKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        selesaikan(false);
      }
    };
    window.addEventListener("keydown", saatKey);
    return () => window.removeEventListener("keydown", saatKey);
  }, [item]);

  if (!item) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 print:hidden"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="dialog-konfirmasi-judul"
      aria-describedby="dialog-konfirmasi-pesan"
    >
      <button
        type="button"
        aria-label="Tutup dialog"
        tabIndex={-1}
        onClick={() => selesaikan(false)}
        className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
      />

      <div
        className={`toast-masuk lapis relative z-10 w-full max-w-md rounded-card bg-white p-6 shadow-[0_24px_48px_-14px_rgb(43_35_80/0.42)] ${
          item.bahaya ? "[--edge:#f09bbf]" : "[--edge:#bba8f2]"
        }`}
      >
        <div className="flex items-start gap-3.5">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              item.bahaya ? "bg-pink text-[#b4235a]" : "bg-lilac text-violet"
            }`}
            aria-hidden
          >
            <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
              {item.bahaya ? (
                <>
                  <path d="M10 6.5v4.5" />
                  <circle cx="10" cy="14" r="0.6" fill="currentColor" />
                  <path d="M10 2.6l7.2 13a1.4 1.4 0 0 1-1.2 2.1H4a1.4 1.4 0 0 1-1.2-2.1l7.2-13z" />
                </>
              ) : (
                <>
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M10 6.5v4" />
                  <circle cx="10" cy="13.5" r="0.6" fill="currentColor" />
                </>
              )}
            </svg>
          </span>

          <div className="min-w-0 flex-1">
            <h2 id="dialog-konfirmasi-judul" className="font-display text-xl font-bold leading-snug text-ink">
              {item.judul}
            </h2>
            <p id="dialog-konfirmasi-pesan" className="mt-1.5 text-sm leading-relaxed text-muted">
              {item.pesan}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => selesaikan(false)}
            className="cursor-pointer rounded-full bg-lilac-soft px-5 py-2.5 text-sm font-bold text-ink transition-colors hover:bg-lemon focus:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            {item.labelBatal}
          </button>
          <button
            ref={okBtnRef}
            type="button"
            onClick={() => selesaikan(true)}
            className={`chunky cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-ink ${
              item.bahaya
                ? "bg-[#b4235a] [--edge:#7d153d] hover:bg-[#961b4a]"
                : "bg-violet [--edge:#3b2594] hover:bg-violet-dark"
            }`}
          >
            {item.labelOk}
          </button>
        </div>
      </div>
    </div>
  );
}
