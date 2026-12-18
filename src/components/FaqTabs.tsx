"use client";

import { useRef, useState } from "react";
import { usePilMeluncur } from "@/components/usePilMeluncur";

type Kelompok = { nama: string; item: { q: string; a: string }[] };

function Chevron() {
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-lemon transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none">
      <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
        <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default function FaqTabs({ kelompok }: { kelompok: Kelompok[] }) {
  const [aktif, setAktif] = useState(0);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const grup = kelompok[aktif];
  const { wadahRef, pillRef, setItemRef } = usePilMeluncur<HTMLDivElement, string>({
    nilaiAktif: grup?.nama ?? null,
    kunci: kelompok.map((k) => k.nama).join("|"),
  });

  function pindah(ke: number) {
    const n = (ke + kelompok.length) % kelompok.length;
    setAktif(n);
    tabRefs.current[n]?.focus();
  }

  function tombol(e: React.KeyboardEvent, i: number) {
    const peta: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: kelompok.length - 1,
    };
    if (e.key in peta) {
      e.preventDefault();
      pindah(peta[e.key]);
    }
  }

  return (
    <div>
      <div
        ref={wadahRef}
        role="tablist"
        aria-label="Topik pertanyaan"
        className="group/tabs relative mx-auto flex w-fit max-w-full flex-wrap justify-center gap-1.5 rounded-[28px] bg-lilac p-1.5 pb-2.5 sm:rounded-full"
      >
        <span
          ref={pillRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 rounded-full bg-violet opacity-0 shadow-[0_4px_0_0_#3b2594] motion-reduce:transition-none!"
        />
        {kelompok.map((k, i) => {
          const dipilih = i === aktif;
          const setRef = setItemRef(k.nama);
          return (
            <button
              key={k.nama}
              ref={(el) => {
                tabRefs.current[i] = el;
                setRef(el);
              }}
              role="tab"
              id={`faq-tab-${k.nama}`}
              aria-selected={dipilih}
              aria-controls="faq-panel"
              tabIndex={dipilih ? 0 : -1}
              onClick={() => setAktif(i)}
              onKeyDown={(e) => tombol(e, i)}
              className={`relative z-10 cursor-pointer rounded-full px-5 py-2 text-sm font-bold transition-colors duration-200 active:scale-[0.98] sm:px-6 sm:py-2.5 sm:text-base ${
                dipilih
                  ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594] group-data-[glide=1]/tabs:bg-transparent group-data-[glide=1]/tabs:shadow-none"
                  : "text-ink hover:bg-lemon/75"
              }`}
            >
              {k.nama}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id="faq-panel"
        aria-labelledby={`faq-tab-${grup.nama}`}
        key={grup.nama}
        className="mx-auto mt-8 max-w-3xl space-y-3"
      >
        {grup.item.map((t, i) => (
          <details
            key={t.q}
            open={i === 0}
            className="group rounded-panel bg-lilac px-5 transition-colors duration-200 open:bg-mint open:shadow-card"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold leading-snug">
              {t.q}
              <Chevron />
            </summary>
            <p className="pb-5 pr-10 leading-relaxed text-muted">{t.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
