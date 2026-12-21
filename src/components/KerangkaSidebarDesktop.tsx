"use client";

import type { ReactNode } from "react";

export function KerangkaSidebar({
  sidebarMobile,
  onTutupMobile,
  sidebarDesktop,
  kontenSidebar,
  children,
}: {
  sidebarMobile: boolean;
  onTutupMobile: () => void;
  sidebarDesktop: boolean;
  kontenSidebar: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      data-lenis-prevent
      className={`min-h-screen overflow-x-clip print:block lg:grid lg:transition-[grid-template-columns] lg:duration-[350ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        sidebarDesktop ? "lg:grid-cols-[15.5rem_1fr]" : "lg:grid-cols-[0px_1fr]"
      }`}
    >
      <button
        type="button"
        aria-label="Tutup navigasi"
        aria-hidden={!sidebarMobile}
        tabIndex={-1}
        onClick={onTutupMobile}
        className={`fixed inset-0 z-30 bg-ink/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden print:hidden ${
          sidebarMobile ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Sidebar Mobile Push Drawer (<lg) & Desktop Cool Push Rail (>=lg) */}
      <aside
        aria-label="Sidebar navigasi"
        data-desktop-open={sidebarDesktop ? "true" : "false"}
        className={`sidebar-desktop-panel fixed inset-y-0 left-0 z-40 w-64 bg-white shadow-card transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none print:hidden ${
          sidebarMobile ? "translate-x-0" : "-translate-x-full"
        } lg:sticky lg:top-0 lg:z-20 lg:h-screen lg:w-full lg:min-w-0 lg:translate-x-0 lg:overflow-hidden lg:border-r ${
          sidebarDesktop
            ? "lg:border-lilac/80 lg:shadow-[4px_0_24px_-12px_rgb(43_35_80/0.15)]"
            : "lg:border-transparent lg:shadow-none"
        }`}
      >
        <div
          className={`h-full w-64 lg:w-[15.5rem] lg:transition-[transform,opacity] lg:duration-[350ms] lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            sidebarDesktop
              ? "lg:translate-x-0 lg:scale-100 lg:opacity-100"
              : "lg:-translate-x-6 lg:scale-[0.98] lg:opacity-0"
          }`}
        >
          {kontenSidebar}
        </div>
      </aside>

      <div
        className={`flex min-w-0 flex-col max-lg:transition-transform max-lg:duration-300 max-lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          sidebarMobile ? "max-lg:translate-x-64" : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export function TombolSidebarDesktop({
  terbuka,
  onToggle,
}: {
  terbuka: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={terbuka}
      aria-label={terbuka ? "Tutup sidebar" : "Buka sidebar"}
      title={terbuka ? "Tutup sidebar" : "Buka sidebar"}
      className="hidden h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-garis bg-white text-ink transition-colors hover:bg-lilac-soft active:scale-95 lg:flex"
    >
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </button>
  );
}

export function AkordeonSidebar({
  terbuka,
  children,
}: {
  terbuka: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        terbuka ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
      }`}
      inert={!terbuka || undefined}
    >
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}
