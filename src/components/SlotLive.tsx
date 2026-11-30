"use client";

import Link from "next/link";
import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { tombolUtama } from "@/components/BrandMark";
import { type JadwalPublik, jamMulaiUnik } from "@/lib/slotHelper";

// Satu sumber data jadwal untuk seluruh landing page. Nilai awal dari data bawaan (render server),
// lalu diganti dengan data terbaru dari /api/slots yang diubah admin.
const SlotContext = createContext<JadwalPublik | null>(null);

export function SlotProvider({ initial, children }: { initial: JadwalPublik; children: ReactNode }) {
  const [data, setData] = useState<JadwalPublik>(initial);

  useEffect(() => {
    let aktif = true;
    fetch("/api/slots", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((hasil: JadwalPublik | null) => {
        if (aktif && hasil?.jadwal) setData(hasil);
      })
      .catch(() => undefined);
    return () => {
      aktif = false;
    };
  }, []);

  return <SlotContext.Provider value={data}>{children}</SlotContext.Provider>;
}

export function useSlot(): JadwalPublik {
  const ctx = useContext(SlotContext);
  if (!ctx) throw new Error("useSlot harus dipakai di dalam SlotProvider.");
  return ctx;
}

function formatTanggal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(d);
}

export function DiperbaruiText() {
  const { diperbarui } = useSlot();
  return <>Diperbarui: {formatTanggal(diperbarui)}</>;
}

export function JamSesiText() {
  const { jadwal } = useSlot();
  const jam = jamMulaiUnik(jadwal);
  return <>{jam.length > 0 ? jam.join(", ") : "Belum ada jadwal"}</>;
}

// Kotak "Slot tersedia" di kartu kelas.
export function SisaSlotTile({ className, labelClass, nilaiClass }: { className: string; labelClass: string; nilaiClass: string }) {
  const { ringkasSlot } = useSlot();
  const ada = ringkasSlot.kosong > 0;
  return (
    <div className={`${className} ${ada ? "bg-mint" : "bg-lilac"}`}>
      <dt className={labelClass}>Slot tersedia</dt>
      <dd className={`${nilaiClass} ${ada ? "text-ok" : "text-muted"}`}>
        {ada ? `${ringkasSlot.kosong} dari ${ringkasSlot.kapasitas}` : "Penuh"}
      </dd>
    </div>
  );
}

// Kartu "Slot kosong terdekat" di hero.
export function HeroSlotCard() {
  const { ringkasSlot } = useSlot();
  const t = ringkasSlot.sesiTerdekat;
  if (!t) return null;
  return (
    <div className="lapis mt-2 rounded-card bg-white p-5 [--edge:#bba8f2] md:absolute md:-bottom-10 md:-left-6 md:mt-0 md:w-72 md:-rotate-2 lg:-left-12">
      <p className="inline-block rounded-full bg-mint px-3 py-1 text-sm font-bold text-ok">Slot kosong terdekat</p>
      <p className="mt-3 font-display text-2xl font-bold leading-tight text-ink">
        {t.pengajar}, {t.mulai}
      </p>
      <p className="mt-1 text-sm text-muted">
        {t.kelas} (Senin–Jumat), tersisa {t.kosong} slot
      </p>
      <Link
        href={`/daftar?sesi=${encodeURIComponent(t.id)}`}
        className={`${tombolUtama} mt-4 min-h-11 w-full px-5 py-2.5 text-sm`}
      >
        Daftar sesi ini
      </Link>
      <p className="mt-3 text-center text-sm text-muted">
        Tersisa {ringkasSlot.kosong} dari {ringkasSlot.kapasitas} kursi belajar
      </p>
    </div>
  );
}
