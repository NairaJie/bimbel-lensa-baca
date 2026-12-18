"use client";

import { type AriaRole, type ReactNode, type RefObject, useLayoutEffect, useRef } from "react";

// Panel dropdown/popover yang meluncur dan membesar dari titik asal tombol pemicunya (origin-aware).
// Tetap terpasang di DOM dengan `inert` saat tertutup agar animasi buka-tutup halus tanpa mengizinkan fokus/klik.
export default function MenuAsal({
  terbuka,
  asal = "atas-kanan",
  jangkarRef,
  as = "div",
  className = "",
  role,
  ariaLabel,
  children,
}: {
  terbuka: boolean;
  asal?: "atas-kiri" | "atas-kanan" | "atas";
  jangkarRef?: RefObject<HTMLElement | null>;
  as?: "div" | "nav";
  className?: string;
  role?: AriaRole;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement & HTMLElement>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    const jangkar = jangkarRef?.current;
    if (!terbuka || !panel || !jangkar) return;
    const rp = panel.getBoundingClientRect();
    const rj = jangkar.getBoundingClientRect();
    if (rp.width <= 0) return;
    const pusatX = rj.left + rj.width / 2 - rp.left;
    const xPct = Math.min(100, Math.max(0, (pusatX / rp.width) * 100));
    const diAtas = rj.top + rj.height / 2 > rp.bottom;
    panel.style.transformOrigin = `${xPct.toFixed(1)}% ${diAtas ? "100%" : "0%"}`;
  }, [terbuka, jangkarRef]);

  const asalKelas =
    asal === "atas-kiri" ? "origin-top-left" : asal === "atas" ? "origin-top" : "origin-top-right";

  const gayaStatus = terbuka
    ? "visible opacity-100 scale-100 translate-y-0"
    : "invisible pointer-events-none opacity-0 scale-95 -translate-y-1.5";

  const Tag = as;

  return (
    <Tag
      ref={panelRef}
      role={role}
      aria-label={ariaLabel}
      aria-hidden={!terbuka}
      inert={!terbuka || undefined}
      className={`${asalKelas} transition-[opacity,transform,visibility] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none! ${gayaStatus} ${className}`}
    >
      {children}
    </Tag>
  );
}
