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

      <div className="toast-masuk relative z-10 w-full max-w-md rounded-2xl border border-garis bg-white p-5 shadow-[0_18px_40px_-14px_rgb(29_27_38/0.24)] sm:p-6">
        <div className="flex items-start gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-garis ${
              item.bahaya ? "bg-lilac-soft text-[#b4235a]" : "bg-sorot text-violet"
            }`}
            aria-hidden
          >
            <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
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
            <h2 id="dialog-konfirmasi-judul" className="font-display text-base font-semibold leading-snug text-ink sm:text-lg">
              {item.judul}
            </h2>
            <p id="dialog-konfirmasi-pesan" className="mt-1 text-sm leading-relaxed text-muted">
              {item.pesan}
            </p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-garis pt-4">
          <button
            type="button"
            onClick={() => selesaikan(false)}
            className="cursor-pointer rounded-full border border-garis bg-white px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-lilac-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-violet"
          >
            {item.labelBatal}
          </button>
          <button
            ref={okBtnRef}
            type="button"
            onClick={() => selesaikan(true)}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-violet ${
              item.bahaya
                ? "bg-[#b4235a] hover:bg-[#961b4a]"
                : "bg-violet hover:bg-violet-dark"
            }`}
          >
            {item.labelOk}
          </button>
        </div>
      </div>
    </div>
  );
}
