"use client";

import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const EVENT_SCROLL_ATAS = "lensa-scroll-top";

export function scrollKeAtasInstan() {
  if (typeof window === "undefined") return;
  window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  window.dispatchEvent(new CustomEvent(EVENT_SCROLL_ATAS));
}

export default function SmoothScroll() {
  const pathname = usePathname();
  const pathnameRef = useRef(pathname);
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const onScrollTop = () => {
      lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    };

    const onLinkClick = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!target) return;
      const href = target.getAttribute("href") ?? "";
      if (!href || href.startsWith("http") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      if (href === "#" || (href.startsWith("/") && !href.includes("#") && href === pathnameRef.current)) {
        onScrollTop();
      }
    };

    window.addEventListener(EVENT_SCROLL_ATAS, onScrollTop);
    document.addEventListener("click", onLinkClick);

    const kurangGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (kurangGerak) {
      return () => {
        window.removeEventListener(EVENT_SCROLL_ATAS, onScrollTop);
        document.removeEventListener("click", onLinkClick);
      };
    }

    const lenis = new Lenis({
      autoRaf: true,
      lerp: 0.1,
      smoothWheel: true,
      anchors: { offset: -96 },
      prevent: (node) => Boolean(node.closest('[role="dialog"], [data-lenis-prevent]')),
    });
    lenisRef.current = lenis;

    return () => {
      window.removeEventListener(EVENT_SCROLL_ATAS, onScrollTop);
      document.removeEventListener("click", onLinkClick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Setiap berpindah menu/halaman (tanpa #anchor), langsung mulai dari paling atas.
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.location.hash) return;
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname]);

  return null;
}
