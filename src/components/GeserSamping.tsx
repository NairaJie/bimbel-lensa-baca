"use client";

import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { terapkanKedalamanCarousel } from "@/components/CarouselDepth";

// Posisi geser untuk titik penanda: satu titik per item, titik terakhir aktif saat sudah mentok kanan.
// Titik hanya muncul bila isi memang lebih lebar dari layar.
export function useTitikGeser(ref: RefObject<HTMLElement | null>, jumlah: number) {
  const [aktif, setAktif] = useState(0);
  const [bisaGeser, setBisaGeser] = useState(false);

  const hitung = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    terapkanKedalamanCarousel(el);
    const maks = el.scrollWidth - el.clientWidth;
    setBisaGeser(maks > 8);
    if (maks <= 8) return setAktif(0);
    if (el.scrollLeft >= maks - 4) return setAktif(jumlah - 1);
    const anak = Array.from(el.children) as HTMLElement[];
    const awal = (anak[0]?.offsetLeft ?? 0) + el.scrollLeft;
    let terdekat = 0;
    let jarakMin = Infinity;
    anak.forEach((a, i) => {
      const jarak = Math.abs(a.offsetLeft - awal);
      if (jarak < jarakMin) {
        jarakMin = jarak;
        terdekat = i;
      }
    });
    setAktif(Math.min(jumlah - 1, terdekat));
  }, [ref, jumlah]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    hitung();
    el.addEventListener("scroll", hitung, { passive: true });
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(hitung);
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", hitung);
      ro?.disconnect();
    };
  }, [ref, hitung]);

  const geserKe = useCallback(
    (i: number) => {
      const el = ref.current;
      const a = el?.children[i] as HTMLElement | undefined;
      if (!el || !a) return;
      const awal = (el.children[0] as HTMLElement).offsetLeft;
      el.scrollTo({ left: a.offsetLeft - awal, behavior: "smooth" });
    },
    [ref],
  );

  return { aktif, bisaGeser, geserKe };
}

export function TitikGeser({
  jumlah,
  aktif,
  bisaGeser,
  geserKe,
  label,
  gelap = false,
  className = "",
}: {
  jumlah: number;
  aktif: number;
  bisaGeser: boolean;
  geserKe: (i: number) => void;
  label: string;
  gelap?: boolean;
  className?: string;
}) {
  if (!bisaGeser || jumlah < 2) return null;
  return (
    <div role="group" className={`flex items-center justify-center gap-1.5 ${className}`} aria-label={label}>
      {Array.from({ length: jumlah }, (_, i) => (
        <button
          key={i}
          type="button"
          onClick={() => geserKe(i)}
          aria-label={`${label}: ke ${i + 1} dari ${jumlah}`}
          aria-current={i === aktif ? "true" : undefined}
          // Area sentuh 24px, titiknya sendiri kecil.
          className="flex h-6 cursor-pointer items-center justify-center px-0.5"
        >
          <span
            className={`block h-2 rounded-full transition-all duration-200 ${
              i === aktif ? `w-5 ${gelap ? "bg-white" : "bg-violet"}` : `w-2 ${gelap ? "bg-white/35" : "bg-violet/25"}`
            }`}
          />
        </button>
      ))}
    </div>
  );
}

// Daftar yang bisa digeser menyamping di HP, dengan titik penanda di bawahnya.
// Di desktop biasanya jadi grid (atur lewat className); titik disembunyikan dengan titikClassName "md:hidden".
export default function GeserSamping({
  as: Tag = "div",
  className,
  titikClassName = "md:hidden",
  label,
  jumlah,
  children,
}: {
  as?: "div" | "ul";
  className: string;
  titikClassName?: string;
  label: string;
  jumlah: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const titik = useTitikGeser(ref, jumlah);
  return (
    <>
      <Tag ref={ref as never} className={className}>
        {children}
      </Tag>
      <TitikGeser {...titik} jumlah={jumlah} label={label} className={titikClassName} />
    </>
  );
}
