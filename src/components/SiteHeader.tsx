"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Logo, navItems, tombolUtama } from "@/components/BrandMark";
import MenuAsal from "@/components/MenuAsal";
import { usePilMeluncur } from "@/components/usePilMeluncur";
import { lembaga } from "@/content/lembaga";

const SUB_MENU_STATUS = [
  {
    href: "/cek-status",
    label: "Cek Status Pendaftaran",
    ket: "Pantau status pendaftaran baru",
    aktif: (p: string) => p === "/cek-status" || p.startsWith("/cek-status/"),
  },
  {
    href: "/masuk",
    label: "Masuk Orang Tua",
    ket: "Rapot digital & sertifikat anak",
    aktif: (p: string) => p.startsWith("/masuk") || p.startsWith("/ortu"),
  },
] as const;

export default function SiteHeader() {
  const pathname = usePathname();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const asideRef = useRef<HTMLElement>(null);
  const burgerBtnRef = useRef<HTMLButtonElement>(null);
  const cekRef = useRef<HTMLDivElement>(null);
  const cekBtnRef = useRef<HTMLButtonElement>(null);
  const [cekTerbuka, setCekTerbuka] = useState(false);
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [cekSeluler, setCekSeluler] = useState(false);

  const cekAktif = SUB_MENU_STATUS.some((s) => s.aktif(pathname));
  const navAktif = cekAktif
    ? "cek-status"
    : (navItems.find((n) => n.href !== "/cek-status" && !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`)))?.href ??
      null);
  const { wadahRef: navWadahRef, pillRef: navPillRef, setItemRef: setNavItemRef } = usePilMeluncur<HTMLElement, string>({
    nilaiAktif: navAktif,
    kunciSimpan: "site-header-nav",
  });

  function tutupMenu() {
    setMenuTerbuka(false);
    setCekSeluler(false);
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
    function saatKlikLuar(e: PointerEvent) {
      const target = e.target as Node;
      if (cekRef.current && !cekRef.current.contains(target)) setCekTerbuka(false);
    }
    function saatEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setCekTerbuka(false);
      setMenuTerbuka(false);
      setCekSeluler(false);
    }
    const mq = window.matchMedia?.("(min-width: 1024px)");
    function saatLayarBesar(e: MediaQueryListEvent) {
      if (e.matches) {
        setMenuTerbuka(false);
        setCekSeluler(false);
      }
    }
    document.addEventListener("pointerdown", saatKlikLuar);
    window.addEventListener("keydown", saatEsc);
    mq?.addEventListener("change", saatLayarBesar);
    return () => {
      document.removeEventListener("pointerdown", saatKlikLuar);
      window.removeEventListener("keydown", saatEsc);
      mq?.removeEventListener("change", saatLayarBesar);
    };
  }, []);

  return (
    <header className="sticky top-3 z-30 px-3 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-lilac py-2 pl-5 pr-2 shadow-card">
        <Link
          href="/"
          className="goyang flex items-center gap-2 text-violet"
          aria-label={`${lembaga.nama}, kembali ke beranda`}
        >
          <Logo className="h-8 w-8" />
          <span className="whitespace-nowrap font-display text-[22px] font-bold leading-none">{lembaga.nama}</span>
        </Link>

        <nav ref={navWadahRef} className="group/tabs relative hidden items-center gap-1 text-sm font-medium text-muted lg:flex" aria-label="Utama">
          <span
            ref={navPillRef}
            aria-hidden
            className="pointer-events-none absolute left-0 top-0 rounded-full bg-lemon opacity-0 motion-reduce:transition-none!"
          />
          {navItems.map((n) => {
            if (n.href === "/cek-status") {
              const setCekPilRef = setNavItemRef("cek-status");
              return (
                <div key={n.href} ref={cekRef} className="relative">
                  <button
                    ref={(el) => {
                      cekBtnRef.current = el;
                      setCekPilRef(el);
                    }}
                    type="button"
                    onClick={() => setCekTerbuka((v) => !v)}
                    aria-expanded={cekTerbuka}
                    aria-haspopup="true"
                    className={`relative z-10 inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors duration-150 xl:px-3.5 ${
                      cekAktif
                        ? "bg-lemon font-bold text-ink group-data-[glide=1]/tabs:bg-transparent"
                        : cekTerbuka
                          ? "bg-lemon font-bold text-ink"
                          : "hover:bg-lemon/65 hover:text-ink"
                    }`}
                  >
                    <span>{n.label}</span>
                    <svg
                      viewBox="0 0 20 20"
                      className={`h-4 w-4 transition-transform duration-200 ${cekTerbuka ? "rotate-180" : ""}`}
                      aria-hidden
                    >
                      <path
                        d="M6 8l4 4 4-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>
                  <MenuAsal
                    terbuka={cekTerbuka}
                    asal="atas-kiri"
                    jangkarRef={cekBtnRef}
                    className="absolute left-0 top-full mt-3 w-64 rounded-panel border border-lilac bg-paper p-2 shadow-card"
                  >
                    {SUB_MENU_STATUS.map((sub) => {
                      const subAktif = sub.aktif(pathname);
                      return (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => setCekTerbuka(false)}
                          aria-current={subAktif ? "page" : undefined}
                          className={`block rounded-2xl px-3.5 py-2.5 transition-colors duration-150 ${
                            subAktif ? "bg-lemon text-ink" : "hover:bg-lilac-soft"
                          }`}
                        >
                          <span className="block text-sm font-bold text-ink">{sub.label}</span>
                          <span className="block text-xs text-muted">{sub.ket}</span>
                        </Link>
                      );
                    })}
                  </MenuAsal>
                </div>
              );
            }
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
              className="chunky inline-flex min-h-11 items-center justify-center whitespace-nowrap rounded-full bg-paper px-5 py-2 text-sm font-bold text-violet [--edge:#c9bdf2] hover:bg-lemon hover:text-ink"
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
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-paper transition-colors hover:bg-lemon"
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
                        className="flex items-center gap-2 text-violet"
                        aria-label={`${lembaga.nama}, kembali ke beranda`}
                      >
                        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet text-white shadow-[0_3px_0_0_#3b2594]">
                          <Logo className="h-5 w-5" />
                        </span>
                        <span className="font-display text-lg font-bold leading-none text-ink">{lembaga.nama}</span>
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
                        if (n.href === "/cek-status") {
                          return (
                            <div key={n.href} className="my-0.5">
                              <button
                                type="button"
                                onClick={() => setCekSeluler((v) => !v)}
                                aria-expanded={cekSeluler}
                                className={`flex w-full cursor-pointer items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-medium transition-colors ${
                                  cekAktif ? "bg-lemon font-bold text-ink" : "hover:bg-lilac-soft"
                                }`}
                              >
                                <span>{n.label}</span>
                                <svg
                                  viewBox="0 0 20 20"
                                  className={`h-4 w-4 transition-transform duration-200 ${cekSeluler ? "rotate-180" : ""}`}
                                  aria-hidden
                                >
                                  <path
                                    d="M6 8l4 4 4-4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                </svg>
                              </button>
                              <div
                                className={`grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                                  cekSeluler ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                }`}
                                inert={!cekSeluler || undefined}
                              >
                                <div className="overflow-hidden">
                                  <div className="mt-1 space-y-1 rounded-2xl bg-lilac-soft/80 p-1.5">
                                    {SUB_MENU_STATUS.map((sub) => {
                                      const subAktif = sub.aktif(pathname);
                                      return (
                                        <Link
                                          key={sub.href}
                                          href={sub.href}
                                          onClick={tutupMenu}
                                          aria-current={subAktif ? "page" : undefined}
                                          className={`block rounded-xl px-3 py-2 transition-colors ${
                                            subAktif ? "bg-lemon text-ink" : "hover:bg-lemon"
                                          }`}
                                        >
                                          <span className="block text-sm font-bold text-ink">{sub.label}</span>
                                          <span className="block text-[11px] font-medium text-muted">{sub.ket}</span>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }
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

