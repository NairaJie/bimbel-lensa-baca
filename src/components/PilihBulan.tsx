"use client";

import { useEffect, useRef, useState } from "react";
import MenuAsal from "@/components/MenuAsal";
import { BULAN_PALING_AWAL, bulanPalingAkhir, geserBulan, namaBulan } from "@/lib/spp";

// Pemilih bulan dan tahun model kalender: panah untuk bulan sebelum/sesudah, klik nama bulan untuk membuka satu tahun penuh.
export type TandaBulan = { teks: string; warna: string };

const NAMA = Array.from({ length: 12 }, (_, i) => new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, i, 1))));
const panah =
  "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-xl font-semibold leading-none text-violet hover:bg-lemon hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-violet disabled:cursor-default disabled:opacity-30";

export default function PilihBulan({
  nilai,
  sekarang,
  tanda,
  onPilih,
}: {
  nilai: string; // "YYYY-MM"
  sekarang: string;
  tanda: (bulan: string) => TandaBulan | null; // keterangan kecil di bawah nama bulan
  onPilih: (bulan: string) => void;
}) {
  const akhir = bulanPalingAkhir();
  const [buka, setBuka] = useState(false);
  const [tahun, setTahun] = useState(Number(nilai.slice(0, 4)));
  const wadah = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!buka) return;
    const diLuar = (e: PointerEvent) => {
      if (!wadah.current?.contains(e.target as Node)) setBuka(false);
    };
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setBuka(false);
      tombol.current?.focus();
    };
    document.addEventListener("pointerdown", diLuar);
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("pointerdown", diLuar);
      document.removeEventListener("keydown", tekan);
    };
  }, [buka]);

  const pilih = (b: string) => {
    setBuka(false);
    if (b !== nilai) onPilih(b);
  };

  return (
    <div ref={wadah} className="relative">
      <div className="flex w-fit items-center rounded-full bg-white p-1 shadow-card">
        <button type="button" className={panah} aria-label="Bulan sebelumnya" disabled={nilai <= BULAN_PALING_AWAL} onClick={() => pilih(geserBulan(nilai, -1))}>
          ‹
        </button>
        <button
          ref={tombol}
          type="button"
          aria-expanded={buka}
          aria-haspopup="dialog"
          onClick={() => {
            setTahun(Number(nilai.slice(0, 4)));
            setBuka(!buka);
          }}
          className="flex h-10 min-w-40 cursor-pointer items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold text-ink hover:bg-lilac-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-violet"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4 text-violet" aria-hidden>
            <rect x="2.8" y="4" width="14.4" height="13" rx="2.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M2.8 8h14.4M6.8 2.4v3M13.2 2.4v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
          {namaBulan(nilai)}
        </button>
        <button type="button" className={panah} aria-label="Bulan berikutnya" disabled={nilai >= akhir} onClick={() => pilih(geserBulan(nilai, 1))}>
          ›
        </button>
      </div>

      <MenuAsal
        terbuka={buka}
        asal="atas-kiri"
        jangkarRef={tombol}
        role="dialog"
        ariaLabel="Pilih bulan"
        className="absolute left-0 top-full z-30 mt-2 w-[min(21rem,calc(100vw-2rem))] rounded-panel bg-white p-3 shadow-lg ring-1 ring-lilac"
      >
        <div className="flex items-center justify-between">
          <button type="button" className={panah} aria-label="Tahun sebelumnya" disabled={`${tahun}-01` <= BULAN_PALING_AWAL} onClick={() => setTahun(tahun - 1)}>
            ‹
          </button>
          <p className="font-display text-lg font-semibold text-ink" aria-live="polite">{tahun}</p>
          <button type="button" className={panah} aria-label="Tahun berikutnya" disabled={`${tahun}-12` >= akhir} onClick={() => setTahun(tahun + 1)}>
            ›
          </button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {NAMA.map((nama, i) => {
            const b = `${tahun}-${String(i + 1).padStart(2, "0")}`;
            const aktif = b === nilai;
            const t = tanda(b);
            return (
              <button
                key={b}
                type="button"
                aria-pressed={aktif}
                aria-label={`${namaBulan(b)}${t ? `, ${t.teks}` : ""}`}
                onClick={() => pilih(b)}
                className={`flex min-h-14 cursor-pointer flex-col items-center justify-center rounded-xl px-1 py-1.5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-violet ${
                  aktif ? "bg-violet text-white" : `text-ink hover:bg-lilac ${b === sekarang ? "bg-lilac-soft ring-1 ring-violet" : "bg-lilac-soft"}`
                }`}
              >
                {nama}
                {t && <span className={`mt-0.5 rounded-full px-1.5 text-[11px] font-semibold leading-4 ${t.warna}`}>{t.teks}</span>}
              </button>
            );
          })}
        </div>
        {nilai !== sekarang && (
          <button type="button" className="mt-2 w-full cursor-pointer rounded-full py-2 text-sm font-semibold text-violet hover:bg-lilac-soft" onClick={() => pilih(sekarang)}>
            Ke bulan ini
          </button>
        )}
      </MenuAsal>
    </div>
  );
}
