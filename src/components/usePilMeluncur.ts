"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

type Rect = { left: number; top: number; width: number; height: number };

const posisiTersimpan = new Map<string, Rect>();

export function usePilMeluncur<E extends HTMLElement = HTMLDivElement, K extends string = string>({
  nilaiAktif,
  kunci = "",
  kunciSimpan,
  durasiMs = 300,
}: {
  nilaiAktif: K | null;
  kunci?: string;
  kunciSimpan?: string;
  durasiMs?: number;
}) {
  const wadahRef = useRef<E | null>(null);
  const pillRef = useRef<HTMLSpanElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const sudahUkurRef = useRef(false);
  const nilaiSebelumnyaRef = useRef<K | null>(null);
  const ukuranWadahRef = useRef({ w: 0, h: 0 });
  const nilaiAktifRef = useRef<K | null>(nilaiAktif);

  useLayoutEffect(() => {
    nilaiAktifRef.current = nilaiAktif;
    const wadah = wadahRef.current;
    const pill = pillRef.current;
    const aktifEl = nilaiAktif !== null && nilaiAktif !== undefined ? itemRefs.current[nilaiAktif] : null;
    if (!wadah || !pill) return;

    const ukuran = () => ({ w: wadah.clientWidth, h: wadah.clientHeight });

    if (!aktifEl) {
      delete wadah.dataset.glide;
      pill.style.transition = "none";
      pill.style.opacity = "0";
      ukuranWadahRef.current = ukuran();
      nilaiSebelumnyaRef.current = nilaiAktif;
      return;
    }

    const rWadah = wadah.getBoundingClientRect();
    const rAktif = aktifEl.getBoundingClientRect();
    if (rAktif.width <= 0 || rWadah.width <= 0) {
      pill.style.opacity = "0";
      ukuranWadahRef.current = { w: 0, h: 0 };
      return;
    }

    const target: Rect = {
      left: rAktif.left - rWadah.left + wadah.scrollLeft - wadah.clientLeft,
      top: rAktif.top - rWadah.top + wadah.scrollTop - wadah.clientTop,
      width: rAktif.width,
      height: rAktif.height,
    };

    const kurangiGerak = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const transisi = `transform ${durasiMs}ms cubic-bezier(0.22, 1, 0.36, 1), width ${durasiMs}ms cubic-bezier(0.22, 1, 0.36, 1), height ${durasiMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease`;

    const rectAwal = !sudahUkurRef.current && kunciSimpan ? posisiTersimpan.get(kunciSimpan) : undefined;
    if (
      rectAwal &&
      !kurangiGerak &&
      (Math.abs(rectAwal.left - target.left) > 1 ||
        Math.abs(rectAwal.top - target.top) > 1 ||
        Math.abs(rectAwal.width - target.width) > 1)
    ) {
      pill.style.transition = "none";
      pill.style.width = `${rectAwal.width}px`;
      pill.style.height = `${rectAwal.height}px`;
      pill.style.transform = `translate3d(${rectAwal.left}px, ${rectAwal.top}px, 0)`;
      pill.style.opacity = "1";
      wadah.dataset.glide = "1";
      void pill.offsetWidth;
      pill.style.transition = transisi;
      pill.style.width = `${target.width}px`;
      pill.style.height = `${target.height}px`;
      pill.style.transform = `translate3d(${target.left}px, ${target.top}px, 0)`;
    } else {
      const bolehAnimasi = sudahUkurRef.current && !kurangiGerak;
      pill.style.transition = bolehAnimasi ? transisi : "none";
      pill.style.width = `${target.width}px`;
      pill.style.height = `${target.height}px`;
      pill.style.transform = `translate3d(${target.left}px, ${target.top}px, 0)`;
      pill.style.opacity = "1";
      wadah.dataset.glide = "1";
      if (!sudahUkurRef.current) {
        void pill.offsetWidth;
      }
    }

    sudahUkurRef.current = true;
    nilaiSebelumnyaRef.current = nilaiAktif;
    ukuranWadahRef.current = ukuran();
    if (kunciSimpan) posisiTersimpan.set(kunciSimpan, target);
  }, [nilaiAktif, kunci, kunciSimpan, durasiMs]);

  useEffect(() => {
    const wadah = wadahRef.current;
    if (!wadah || typeof ResizeObserver === "undefined") return;

    const ro = new ResizeObserver(() => {
      const pill = pillRef.current;
      const aktifKey = nilaiAktifRef.current;
      const aktifEl = aktifKey !== null && aktifKey !== undefined ? itemRefs.current[aktifKey] : null;
      const w = wadah.clientWidth;
      const h = wadah.clientHeight;
      if (Math.abs(w - ukuranWadahRef.current.w) <= 1 && Math.abs(h - ukuranWadahRef.current.h) <= 1) {
        return;
      }
      ukuranWadahRef.current = { w, h };
      if (!pill || !aktifEl) return;
      const rWadah = wadah.getBoundingClientRect();
      const rAktif = aktifEl.getBoundingClientRect();
      if (rAktif.width <= 0 || rWadah.width <= 0) {
        pill.style.opacity = "0";
        return;
      }
      const left = rAktif.left - rWadah.left + wadah.scrollLeft - wadah.clientLeft;
      const top = rAktif.top - rWadah.top + wadah.scrollTop - wadah.clientTop;
      pill.style.transition = "none";
      pill.style.width = `${rAktif.width}px`;
      pill.style.height = `${rAktif.height}px`;
      pill.style.transform = `translate3d(${left}px, ${top}px, 0)`;
      pill.style.opacity = "1";
      wadah.dataset.glide = "1";
      sudahUkurRef.current = true;
      if (kunciSimpan) {
        posisiTersimpan.set(kunciSimpan, {
          left,
          top,
          width: rAktif.width,
          height: rAktif.height,
        });
      }
    });

    ro.observe(wadah);
    return () => ro.disconnect();
  }, [kunciSimpan]);

  const setItemRef = (key: string) => (el: HTMLElement | null) => {
    itemRefs.current[key] = el;
  };

  return { wadahRef, pillRef, setItemRef };
}
