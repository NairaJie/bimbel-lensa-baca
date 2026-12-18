"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LencanaCentang } from "@/components/CentangGambar";

export type NadaToast = "info" | "sukses" | "peringatan" | "penting";

export type ItemToast = {
  id: string;
  judul: string;
  pesan: string;
  badge?: string;
  nada?: NadaToast;
  aksiLabel?: string;
  onAksi?: () => void;
};

const MAKS_TOAST = 4;
const DURASI_MS = 7000;

export function useToastAntrean() {
  const [toasts, setToasts] = useState<ItemToast[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const seqRef = useRef(0);

  const tutupToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const tambahToast = useCallback(
    (input: Omit<ItemToast, "id">) => {
      seqRef.current += 1;
      const id = `toast-${Date.now()}-${seqRef.current}`;
      const baru: ItemToast = { id, ...input };
      setToasts((prev) => {
        const gabung = [baru, ...prev];
        const terpotong = gabung.slice(0, MAKS_TOAST);
        for (const sisa of gabung.slice(MAKS_TOAST)) {
          const oldTimer = timersRef.current.get(sisa.id);
          if (oldTimer) {
            clearTimeout(oldTimer);
            timersRef.current.delete(sisa.id);
          }
        }
        return terpotong;
      });
      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, DURASI_MS);
      timersRef.current.set(id, timer);
    },
    [],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  return { toasts, tambahToast, tutupToast };
}

function gayaNada(nada: NadaToast): { edge: string; badge: string; ikon: string } {
  switch (nada) {
    case "sukses":
      return { edge: "[--edge:#7fcfae]", badge: "bg-mint text-ok", ikon: "bg-mint text-ok" };
    case "peringatan":
      return { edge: "[--edge:#f5cb38]", badge: "bg-lemon text-ink", ikon: "bg-lemon text-ink" };
    case "penting":
      return { edge: "[--edge:#f09bbf]", badge: "bg-pink text-[#b4235a]", ikon: "bg-pink text-[#b4235a]" };
    default:
      return { edge: "[--edge:#bba8f2]", badge: "bg-lilac text-violet", ikon: "bg-lilac text-violet" };
  }
}

export default function ToastNotif({
  items,
  onTutup,
}: {
  items: ItemToast[];
  onTutup: (id: string) => void;
}) {
  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifikasi langsung"
      className="pointer-events-none fixed top-[4.25rem] right-3 z-[35] flex w-[calc(100vw-1.5rem)] max-w-sm flex-col gap-2.5 sm:top-[4.5rem] sm:right-6 lg:right-8 print:hidden"
    >
      {items.map((item) => {
        const nada = item.nada ?? "info";
        const gaya = gayaNada(nada);
        return (
          <div
            key={item.id}
            role="status"
            className={`toast-masuk lapis pointer-events-auto flex items-start gap-3 rounded-2xl bg-white p-3.5 shadow-[0_14px_32px_-10px_rgb(43_35_80/0.35)] ${gaya.edge}`}
          >
            {nada === "sukses" ? (
              <LencanaCentang ukuran="kecil" className="mt-0.5" />
            ) : (
              <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${gaya.ikon}`} aria-hidden>
                <svg viewBox="0 0 20 20" className="h-4 w-4">
                  <path
                    d="M10 3a4.5 4.5 0 0 0-4.5 4.5v2.9L4 13v1h12v-1l-1.5-2.6V7.5A4.5 4.5 0 0 0 10 3z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                  <path d="M8.2 15.5a2 2 0 0 0 3.6 0" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
                </svg>
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.badge && (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${gaya.badge}`}>{item.badge}</span>
                )}
              </div>
              <p className="mt-1 text-xs font-bold leading-snug text-ink">{item.judul}</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{item.pesan}</p>
              {item.aksiLabel && item.onAksi && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAksi?.();
                    onTutup(item.id);
                  }}
                  className="mt-2 inline-flex cursor-pointer items-center gap-1 rounded-full bg-lilac-soft px-3 py-1 text-[11px] font-bold text-violet transition-colors hover:bg-lemon hover:text-ink"
                >
                  {item.aksiLabel}
                  <span aria-hidden>›</span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => onTutup(item.id)}
              aria-label="Tutup notifikasi"
              className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-lilac-soft hover:text-ink"
            >
              <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" aria-hidden>
                <path d="M5.5 5.5l9 9M14.5 5.5l-9 9" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        );
      })}
    </div>
  );
}
