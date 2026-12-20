"use client";

import { useState } from "react";
import { tambahHari, tglKonsultasi } from "@/lib/konsultasi";

const HARI = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];

const geserBulan = (bulan: string, n: number) => {
  const [y, m] = bulan.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};

// Kalender satu bulan. Hanya tanggal di `boleh` yang bisa dipilih; `penuh` diberi coretan.
export default function KalenderTanggal({
  boleh,
  penuh,
  nilai,
  onPilih,
}: {
  boleh: string[];
  penuh: string[];
  nilai: string;
  onPilih: (tanggal: string) => void;
}) {
  const awal = boleh[0]?.slice(0, 7) ?? "";
  const akhir = boleh[boleh.length - 1]?.slice(0, 7) ?? "";
  const [bulan, setBulan] = useState(nilai.slice(0, 7) || (boleh.find((t) => !penuh.includes(t)) ?? awal).slice(0, 7));
  if (!awal) return <p className="text-xs text-muted">Belum ada tanggal yang bisa dipilih.</p>;

  const satu = `${bulan}-01`;
  const kosong = (new Date(`${satu}T00:00:00Z`).getUTCDay() + 6) % 7; // minggu dimulai Senin
  const hari: string[] = [];
  for (let t = satu; t.startsWith(bulan); t = tambahHari(t, 1)) hari.push(t);
  const judul = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${satu}T00:00:00Z`));
  const panah = "grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-lilac-soft text-lg font-semibold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-30";

  return (
    <div className="mt-1 rounded-xl border border-lilac bg-white p-3">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Bulan sebelumnya" className={panah} disabled={bulan <= awal} onClick={() => setBulan(geserBulan(bulan, -1))}>
          ‹
        </button>
        <p className="text-sm font-semibold text-ink" aria-live="polite">{judul}</p>
        <button type="button" aria-label="Bulan berikutnya" className={panah} disabled={bulan >= akhir} onClick={() => setBulan(geserBulan(bulan, 1))}>
          ›
        </button>
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 text-center">
        {HARI.map((h) => (
          <span key={h} className="text-[11px] font-semibold text-muted" aria-hidden>{h}</span>
        ))}
        {hari.map((t, i) => {
          const habis = penuh.includes(t);
          const bisa = boleh.includes(t) && !habis;
          const pilih = nilai === t;
          return (
            <button
              key={t}
              type="button"
              disabled={!bisa}
              aria-pressed={pilih}
              aria-label={`${tglKonsultasi(t)}${habis ? ", penuh" : ""}`}
              style={i === 0 ? { gridColumnStart: kosong + 1 } : undefined}
              onClick={() => onPilih(t)}
              className={`h-9 rounded-lg text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-violet ${
                pilih
                  ? "cursor-pointer bg-violet font-semibold text-white"
                  : bisa
                    ? "cursor-pointer bg-lilac-soft font-semibold text-ink hover:bg-lemon"
                    : `cursor-default text-muted/45 ${habis ? "line-through" : ""}`
              }`}
            >
              {Number(t.slice(8))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
