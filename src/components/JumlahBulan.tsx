"use client";

import { rentangBulan } from "@/lib/spp";
import { formatRupiah } from "@/lib/konten";

// Pengatur jumlah bulan dalam satu pembayaran, dengan keterangan bulan dan totalnya. Dipakai Master dan orang tua.
const tombol =
  "flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-xl font-semibold leading-none text-violet hover:bg-lemon hover:text-ink disabled:cursor-default disabled:opacity-40";

export default function JumlahBulan({ jumlah, maks, bulan, total, onUbah }: { jumlah: number; maks: number; bulan: string[]; total: number | null; onUbah: (n: number) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-panel bg-lilac-soft px-3 py-2.5">
      <div className="min-w-0 text-sm">
        <p className="text-xs font-semibold text-muted">Untuk bulan</p>
        <p className="font-semibold text-ink">{rentangBulan(bulan)}</p>
        {total !== null && <p className="font-semibold text-violet">Total {formatRupiah(total)}</p>}
      </div>
      <div className="flex items-center gap-1" role="group" aria-label="Jumlah bulan">
        <button type="button" className={tombol} aria-label="Kurangi bulan" disabled={jumlah <= 1} onClick={() => onUbah(jumlah - 1)}>
          −
        </button>
        <span className="min-w-16 text-center text-sm font-semibold text-ink" aria-live="polite">{jumlah} bulan</span>
        <button type="button" className={tombol} aria-label="Tambah bulan" disabled={jumlah >= maks} onClick={() => onUbah(jumlah + 1)}>
          +
        </button>
      </div>
    </div>
  );
}
