"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { LogoTulisan, navItems, tombolUtama } from "@/components/BrandMark";
import { usePilMeluncur } from "@/components/usePilMeluncur";
import { lembaga } from "@/content/lembaga";

export default function SiteHeader() {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const asideRef = useRef<HTMLElement>(null);
  const burgerBtnRef = useRef<HTMLButtonElement>(null);
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const navAktif =
    navItems.find((n) => !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`)))?.href ?? null;
  const { wadahRef: navWadahRef, pillRef: navPillRef, setItemRef: setNavItemRef } = usePilMeluncur<HTMLElement, string>({
    nilaiAktif: navAktif,
    kunciSimpan: "site-header-nav",
  });

  function tutupMenu() {
    setMenuTerbuka(false);
  }

  useEffect(() => {
    const root = document.documentElement;
    return () => {
      delete root.dataset.siteNav;
    };
  }, []);

  useEffect(() => {
    document.documentElement.dataset.siteNav = menuTerbuka ? "open" : "closed";
  }, [menuTerbuka]);

  useEffect(() => {
    function saatEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setMenuTerbuka(false);
    }
    const mq = window.matchMedia?.("(min-width: 1024px)");
    function saatLayarBesar(e: MediaQueryListEvent) {
      if (e.matches) {
        setMenuTerbuka(false);
      }
    }
    window.addEventListener("keydown", saatEsc);
    mq?.addEventListener("change", saatLayarBesar);
    return () => {
      window.removeEventListener("keydown", saatEsc);
      mq?.removeEventListener("change", saatLayarBesar);
    };
  }, []);

  return (
    <header className="sticky top-3 z-30 px-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-white py-2 pl-5 pr-2 shadow-card">
        <Link
          href="/"
          className="goyang flex shrink-0 items-center"
          aria-label={`${lembaga.nama}, kembali ke beranda`}
        >
          <LogoTulisan className="h-11" />
        </Link>

        <nav ref={navWadahRef} className="group/tabs relative hidden items-center gap-1 text-sm font-medium text-muted lg:flex" aria-label="Utama">
          <span
            ref={navPillRef}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 rounded-full bg-lemon opacity-0 motion-reduce:transition-none!"
          />
          {navItems.map((n) => {
            const aktif = !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`));
            return (
              <Link
                key={n.href}
                ref={n.href.startsWith("/#") ? undefined : setNavItemRef(n.href)}
                href={n.href}
                aria-current={aktif ? "page" : undefined}
                className={`relative z-10 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors duration-150 xl:px-3.5 ${
                  aktif
                    ? "bg-lemon font-bold text-ink group-data-[glide=1]/tabs:bg-transparent"
                    : "hover:bg-lemon/65 hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/#slot" className={`${tombolUtama} min-h-11 whitespace-nowrap px-5 py-2 text-sm lg:hidden`}>
            Cek slot
          </Link>
          <div className="hidden items-center gap-2 lg:flex">
            <Link
              href="/masuk"
              className="chunky inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-lilac px-5 py-2 text-sm font-bold text-violet [--edge:#c9bdf2] hover:bg-lemon hover:text-ink"
            >
              Masuk
            </Link>
            <Link href="/daftar" className={`${tombolUtama} min-h-11 whitespace-nowrap px-5 py-2 text-sm`}>
              Daftar
            </Link>
          </div>
          <div className="lg:hidden">
            <button
              ref={burgerBtnRef}
              type="button"
              onClick={() => setMenuTerbuka((v) => !v)}
              aria-expanded={menuTerbuka}
              aria-controls="nav-samping-seluler"
              aria-haspopup="true"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-lilac transition-colors hover:bg-lemon"
              aria-label={menuTerbuka ? "Tutup menu" : "Buka menu"}
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </button>
            {mounted &&
              createPortal(
                <>
                  <button
                    type="button"
                    aria-label="Tutup menu"
                    tabIndex={-1}
                    onClick={tutupMenu}
                    className={`fixed inset-0 z-[45] bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden ${
                      menuTerbuka ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
                    }`}
                  />
                  <aside
                    ref={asideRef}
                    id="nav-samping-seluler"
                    aria-label="Menu seluler"
                    inert={!menuTerbuka || undefined}
                    className={`fixed inset-y-0 right-0 z-50 flex w-[18rem] max-w-[84vw] flex-col bg-paper shadow-[-16px_0_40px_-12px_rgb(43_35_80/0.28)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
                      menuTerbuka ? "translate-x-0" : "translate-x-full"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-lilac px-4 py-3.5">
                      <Link
                        href="/"
                        onClick={tutupMenu}
                        className="flex shrink-0 items-center"
                        aria-label={`${lembaga.nama}, kembali ke beranda`}
                      >
                        <LogoTulisan className="h-9" />
                      </Link>
                      <button
                        type="button"
                        onClick={tutupMenu}
                        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink transition-colors hover:bg-lemon"
                        aria-label="Tutup menu samping"
                      >
                        <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                          <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
                        </svg>
                      </button>
                    </div>

                    <nav className="flex-1 space-y-1 overflow-y-auto overscroll-contain px-3 py-4" aria-label="Navigasi seluler">
                      {navItems.map((n) => {
                        const aktif = !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`));
                        return (
                          <Link
                            key={n.href}
                            href={n.href}
                            onClick={tutupMenu}
                            aria-current={aktif ? "page" : undefined}
                            className={`block rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                              aktif ? "bg-lemon font-bold text-ink" : "hover:bg-lilac-soft"
                            }`}
                          >
                            {n.label}
                          </Link>
                        );
                      })}
                    </nav>

                    <div className="space-y-2 border-t border-lilac bg-lilac-soft/45 p-4">
                      <Link
                        href="/#slot"
                        onClick={tutupMenu}
                        className={`${tombolUtama} flex w-full items-center justify-center py-2.5 text-sm`}
                      >
                        Cek slot kelas
                      </Link>
                      <Link
                        href="/masuk"
                        onClick={tutupMenu}
                        className="flex w-full items-center justify-center rounded-full bg-white px-4 py-2 text-xs font-bold text-ink shadow-sm transition-colors hover:bg-lemon"
                      >
                        Masuk Orang Tua
                      </Link>
                    </div>
                  </aside>
                </>,
                document.body,
              )}
          </div>
        </div>
      </div>
    </header>
  );
}

