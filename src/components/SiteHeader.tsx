"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { Logo, navItems, tombolUtama } from "@/components/BrandMark";
import { lembaga } from "@/content/lembaga";

export default function SiteHeader() {
  const pathname = usePathname();
  const menuRef = useRef<HTMLDetailsElement>(null);

  function tutupMenu() {
    if (menuRef.current) {
      menuRef.current.open = false;
    }
  }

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
            const aktif = !n.href.startsWith("/#") && (pathname === n.href || pathname.startsWith(`${n.href}/`));
            return (
              <Link
                key={n.href}
                href={n.href}
                aria-current={aktif ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-2.5 py-2 transition-colors duration-150 lg:px-3.5 ${
                  aktif ? "bg-lemon font-bold text-ink" : "hover:bg-lemon hover:text-ink"
                }`}
              >
                {n.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/masuk"
            title="Khusus orang tua siswa yang sudah punya akun"
            aria-current={pathname.startsWith("/masuk") ? "page" : undefined}
            className="hidden min-h-11 items-center whitespace-nowrap rounded-full bg-paper px-4 py-2 text-sm font-bold text-violet hover:bg-lemon hover:text-ink sm:inline-flex"
          >
            Masuk
          </Link>
          <Link href="/daftar" className={`${tombolUtama} min-h-11 whitespace-nowrap px-4 py-2 text-sm sm:px-5`}>
            Daftar
          </Link>
          <details ref={menuRef} className="group relative lg:hidden">
            <summary
              className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full bg-paper"
              aria-label="Buka menu"
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </summary>
            <nav className="absolute right-0 mt-3 w-56 rounded-panel bg-paper p-2 shadow-card" aria-label="Menu seluler">
              {navItems.map((n) => {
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
              <Link href="/masuk" onClick={tutupMenu} className="mt-1 block rounded-full bg-lilac-soft px-4 py-3 font-bold text-violet hover:bg-lemon">
                Masuk orang tua
                <span className="block text-[11px] font-medium text-muted">Khusus yang sudah punya akun</span>
              </Link>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}

