"use client";

import { type ReactNode, useEffect, useRef } from "react";

// Memberi efek kedalaman (skala + opasitas + posisi depan) pada kartu carousel horizontal di layar mobile (<768px).
export function terapkanKedalamanCarousel(el: HTMLElement | null) {
  if (!el) return;
  const anak = Array.from(el.children) as HTMLElement[];
  if (anak.length === 0) return;

  const nonaktif =
    typeof window !== "undefined" &&
    (window.innerWidth >= 768 ||
      el.scrollWidth <= el.clientWidth + 8 ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  if (nonaktif) {
    for (const item of anak) {
      if (item.dataset.depthApplied === "1") {
        item.style.transform = "";
        item.style.opacity = "";
        item.style.zIndex = "";
        item.style.willChange = "";
        delete item.dataset.depthApplied;
      }
    }
    return;
  }

  const pusat = el.scrollLeft + el.clientWidth / 2;
  for (const item of anak) {
    const pusatItem = item.offsetLeft + item.offsetWidth / 2;
    const jarak = Math.abs(pusatItem - pusat);
    const rentang = Math.max(1, item.offsetWidth * 0.92);
    const rasio = Math.min(1, jarak / rentang);
    const skala = 1 - rasio * 0.085;
    const geserY = rasio * 7;
    const opasitas = 1 - rasio * 0.28;
    item.style.transform = `translate3d(0, ${geserY.toFixed(1)}px, 0) scale(${skala.toFixed(3)})`;
    item.style.opacity = opasitas.toFixed(3);
    item.style.zIndex = String(Math.round((1 - rasio) * 10));
    item.style.willChange = "transform, opacity";
    item.dataset.depthApplied = "1";
  }
}

export default function CarouselDepth({
  as = "ul",
  className = "",
  ariaLabel,
  children,
}: {
  as?: "ul" | "div";
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const trackRef = useRef<HTMLUListElement & HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const perbarui = () => {
      rafRef.current = null;
      terapkanKedalamanCarousel(el);
    };
    const jadwalkan = () => {
      if (rafRef.current === null) rafRef.current = window.requestAnimationFrame(perbarui);
    };

    terapkanKedalamanCarousel(el);
    el.addEventListener("scroll", jadwalkan, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(jadwalkan) : null;
    ro?.observe(el);
    window.addEventListener("resize", jadwalkan, { passive: true });
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      el.removeEventListener("scroll", jadwalkan);
      ro?.disconnect();
      window.removeEventListener("resize", jadwalkan);
    };
  }, []);

  const Tag = as;
  return (
    <Tag ref={trackRef} aria-label={ariaLabel} className={className}>
      {children}
    </Tag>
  );
}
