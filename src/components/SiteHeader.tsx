"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Logo, navItems, tombolUtama } from "@/components/BrandMark";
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
  const menuRef = useRef<HTMLDetailsElement>(null);
  const cekRef = useRef<HTMLDivElement>(null);
  const [cekTerbuka, setCekTerbuka] = useState(false);
  const [cekSeluler, setCekSeluler] = useState(false);

  const cekAktif = SUB_MENU_STATUS.some((s) => s.aktif(pathname));

  function tutupMenu() {
    if (menuRef.current) {
      menuRef.current.open = false;
    }
    setCekSeluler(false);
  }

  useEffect(() => {
    function saatKlikLuar(e: PointerEvent) {
      const target = e.target as Node;
      if (cekRef.current && !cekRef.current.contains(target)) setCekTerbuka(false);
      if (menuRef.current && !menuRef.current.contains(target)) {
        menuRef.current.open = false;
        setCekSeluler(false);
      }
    }
    function saatEsc(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setCekTerbuka(false);
      if (menuRef.current) menuRef.current.open = false;
      setCekSeluler(false);
    }
    document.addEventListener("pointerdown", saatKlikLuar);
    window.addEventListener("keydown", saatEsc);
    return () => {
      document.removeEventListener("pointerdown", saatKlikLuar);
      window.removeEventListener("keydown", saatEsc);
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

        <nav className="hidden items-center gap-1 text-sm font-medium text-muted lg:flex" aria-label="Utama">
          {navItems.map((n) => {
            if (n.href === "/cek-status") {
              return (
                <div key={n.href} ref={cekRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setCekTerbuka((v) => !v)}
                    aria-expanded={cekTerbuka}
                    aria-haspopup="true"
                    className={`inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 transition-colors duration-150 xl:px-3.5 ${
                      cekAktif || cekTerbuka ? "bg-lemon font-bold text-ink" : "hover:bg-lemon hover:text-ink"
                    }`}
                  >
                    <span>{n.label}</span>
                    <svg
                      viewBox="0 0 20 20"
                      className={`h-4 w-4 transition-transform duration-150 ${cekTerbuka ? "rotate-180" : ""}`}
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
                  {cekTerbuka && (
                    <div className="absolute left-0 top-full mt-3 w-64 rounded-panel border border-lilac bg-paper p-2 shadow-card">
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
                    </div>
                  )}
                </div>
              );
            }
            const aktif = !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`));
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={aktif ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-2.5 py-2 transition-colors duration-150 xl:px-3.5 ${
                  aktif ? "bg-lemon font-bold text-ink" : "hover:bg-lemon hover:text-ink"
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
          <details ref={menuRef} className="group relative lg:hidden">
            <summary
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full bg-paper"
              aria-label="Buka menu"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </summary>
            <nav className="absolute right-0 mt-3 w-64 rounded-panel bg-paper p-2 shadow-card" aria-label="Menu seluler">
              {navItems.map((n) => {
                if (n.href === "/cek-status") {
                  return (
                    <div key={n.href} className="my-0.5">
                      <button
                        type="button"
                        onClick={() => setCekSeluler((v) => !v)}
                        aria-expanded={cekSeluler}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-full px-4 py-3 text-left font-medium ${
                          cekAktif ? "bg-lemon font-bold text-ink" : "hover:bg-lemon"
                        }`}
                      >
                        <span>{n.label}</span>
                        <svg
                          viewBox="0 0 20 20"
                          className={`h-4 w-4 transition-transform duration-150 ${cekSeluler ? "rotate-180" : ""}`}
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
                      {cekSeluler && (
                        <div className="mt-1 space-y-1 rounded-2xl bg-lilac-soft/80 p-1.5">
                          {SUB_MENU_STATUS.map((sub) => {
                            const subAktif = sub.aktif(pathname);
                            return (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                onClick={tutupMenu}
                                aria-current={subAktif ? "page" : undefined}
                                className={`block rounded-xl px-3 py-2 ${
                                  subAktif ? "bg-lemon text-ink" : "hover:bg-lemon"
                                }`}
                              >
                                <span className="block text-sm font-bold text-ink">{sub.label}</span>
                                <span className="block text-[11px] font-medium text-muted">{sub.ket}</span>
                              </Link>
                            );
                          })}
                        </div>
                      )}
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
                    className={`block rounded-full px-4 py-3 font-medium ${
                      aktif ? "bg-lemon font-bold text-ink" : "hover:bg-lemon"
                    }`}
                  >
                    {n.label}
                  </Link>
                );
              })}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

