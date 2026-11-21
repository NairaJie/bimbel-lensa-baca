"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { JadwalHari } from "@/content/lembaga";

type Props = {
  jadwal: JadwalHari[];
  waBase: string;
  awal: number;
};

export default function SlotBoard({ jadwal: jadwalAwal, waBase, awal }: Props) {
  const [jadwal, setJadwal] = useState<JadwalHari[]>(jadwalAwal);
  const [aktif, setAktif] = useState(awal);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const hari = jadwal[aktif];

  // Ambil angka slot terbaru (sudah termasuk pendaftar yang dikonfirmasi admin)
  useEffect(() => {
    let aktifMount = true;
    fetch("/api/slots", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { jadwal?: JadwalHari[] } | null) => {
        if (aktifMount && data?.jadwal) setJadwal(data.jadwal);
      })
      .catch(() => undefined);
    return () => {
      aktifMount = false;
    };
  }, []);

  function pindah(ke: number) {
    const n = (ke + jadwal.length) % jadwal.length;
    setAktif(n);
    tabRefs.current[n]?.focus();
  }

  function tombol(e: React.KeyboardEvent, i: number) {
    const peta: Record<string, number> = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: jadwal.length - 1,
    };
    if (e.key in peta) {
      e.preventDefault();
      pindah(peta[e.key]);
    }
  }

  return (
    <div className="rounded-card bg-white p-4 text-ink shadow-[0_8px_0_0_var(--violet),0_30px_50px_-20px_rgb(0_0_0/0.55)] sm:p-6">
      <div role="tablist" aria-label="Hari" className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {jadwal.map((d, i) => {
          const dipilih = i === aktif;
          return (
            <button
              key={d.hari}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              role="tab"
              id={`tab-${d.hari}`}
              aria-selected={dipilih}
              aria-controls="panel-slot"
              tabIndex={dipilih ? 0 : -1}
              onClick={() => setAktif(i)}
              onKeyDown={(e) => tombol(e, i)}
              className={`pop flex flex-col items-center gap-1.5 rounded-panel px-1 py-3 ${
                dipilih ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594]" : "bg-lilac hover:bg-lemon"
              }`}
            >
              <span className="font-display text-base font-bold leading-none sm:text-lg">
                <span className="sm:hidden" aria-hidden>
                  {d.hari.slice(0, 3)}
                </span>
                <span className="hidden sm:inline">{d.hari}</span>
                <span className="sr-only sm:hidden">{d.hari}</span>
              </span>
              <span
                className={`min-w-6 rounded-full px-2 py-1 text-xs font-bold leading-none ${
                  d.kosong === 0
                    ? dipilih
                      ? "text-white"
                      : "text-muted"
                    : dipilih
                      ? "bg-lemon text-ink"
                      : "bg-white text-ink"
                }`}
              >
                {d.kosong === 0 ? "Penuh" : d.kosong}
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id="panel-slot" aria-labelledby={`tab-${hari.hari}`}>
        <ul className="mt-4 space-y-3">
          {hari.sesi.map((s) => {
            const penuh = s.kosong === 0;
            const pesan = `Halo Lensa Baca, saya mau daftar sesi ${hari.hari} ${s.mulai}–${s.selesai} (${s.kelas}).`;
            return (
              <li
                key={s.id}
                className={`grid items-center gap-x-6 gap-y-3 rounded-panel px-5 py-4 md:grid-cols-[10.5rem_1fr_10.5rem] ${
                  penuh ? "bg-lilac/60" : "bg-mint/70"
                }`}
              >
                <div>
                  <p
                    className={`whitespace-nowrap font-display text-3xl font-bold leading-none ${
                      penuh ? "text-muted" : "text-violet"
                    }`}
                  >
                    {s.mulai}
                    <span className="ml-1.5 text-sm font-medium text-muted">–{s.selesai}</span>
                  </p>
                  <p className="mt-1.5 whitespace-nowrap text-sm font-medium text-muted">{s.kelas}</p>
                </div>

                <div>
                  <div className="flex flex-wrap gap-1.5" aria-hidden>
                    {Array.from({ length: s.kapasitas }, (_, i) => (
                      <span
                        key={i}
                        className={`h-4 w-4 rounded-full border-2 ${
                          i < s.terisi ? "border-violet bg-violet" : "border-ink bg-lemon"
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`mt-2 text-sm font-bold ${penuh ? "text-muted" : "text-ok"}`}>
                    {penuh ? "Penuh" : `${s.kosong} slot kosong`}
                    <span className="sr-only">
                      , {s.terisi} dari {s.kapasitas} terisi
                    </span>
                  </p>
                </div>

                {penuh ? (
                  <a
                    href={`${waBase}?text=${encodeURIComponent(pesan.replace("mau daftar", "mau masuk daftar tunggu"))}`}
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-white/70 px-3 py-2.5 text-center text-sm font-bold text-violet hover:bg-white"
                    aria-label={`Tanya daftar tunggu sesi ${hari.hari} ${s.mulai} sampai ${s.selesai}, ${s.kelas}`}
                  >
                    Tanya daftar tunggu
                  </a>
                ) : (
                  <Link
                    href={`/daftar?sesi=${encodeURIComponent(s.id)}`}
                    className="chunky inline-flex min-h-11 items-center justify-center rounded-full bg-violet px-4 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark"
                    aria-label={`Daftar sesi ${hari.hari} ${s.mulai} sampai ${s.selesai}, ${s.kelas}`}
                  >
                    Daftar sesi ini
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
