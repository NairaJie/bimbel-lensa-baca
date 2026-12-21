"use client";

import KalenderTanggal from "@/components/KalenderTanggal";
import { jamSelesai, sudahLewat, tglKonsultasi } from "@/lib/konsultasi";

// Pilih hari lalu jam konsultasi. Jam yang sudah terisi atau lewat tidak bisa dipilih (dicek lagi di server).
export type Waktu = { tanggal: string; jam: string };

export default function PilihWaktuKonsultasi({
  tanggal,
  jam,
  terisi,
  nilai,
  onUbah,
}: {
  tanggal: string[];
  jam: string[];
  terisi: { tanggal: string; jam: string }[];
  nilai: Waktu;
  onUbah: (w: Waktu) => void;
}) {
  const penuh = (t: string, j: string) => sudahLewat(t, j) || terisi.some((x) => x.tanggal === t && x.jam === j);
  if (jam.length === 0) {
    return <p className="rounded-panel bg-lemon px-3 py-2 text-xs font-semibold text-ink">Semua jam konsultasi bentrok dengan jadwal mengajar pengajar ini.</p>;
  }
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Pilih hari">
        <p className="text-xs font-semibold text-ink">Hari{nilai.tanggal && <span className="text-violet">: {tglKonsultasi(nilai.tanggal)}</span>}</p>
        <KalenderTanggal
          boleh={tanggal}
          penuh={tanggal.filter((t) => jam.every((j) => penuh(t, j)))}
          nilai={nilai.tanggal}
          onPilih={(t) => onUbah({ tanggal: t, jam: "" })}
        />
      </div>
      <fieldset disabled={!nilai.tanggal}>
        <legend className="text-xs font-semibold text-ink">Jam (30 menit)</legend>
        <div className="mt-1 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {jam.map((j) => {
            const tutup = !nilai.tanggal || penuh(nilai.tanggal, j);
            const pilih = nilai.jam === j;
            return (
              <button
                key={j}
                type="button"
                disabled={tutup}
                aria-pressed={pilih}
                onClick={() => onUbah({ ...nilai, jam: j })}
                className={`min-h-11 cursor-pointer rounded-xl px-2 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-violet disabled:cursor-not-allowed ${
                  pilih ? "bg-violet text-white" : tutup ? "bg-lilac-soft/60 text-muted/60" : "bg-lilac-soft text-ink hover:bg-lemon"
                } ${nilai.tanggal && tutup ? "line-through" : ""}`}
              >
                {j}–{jamSelesai(j)}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
