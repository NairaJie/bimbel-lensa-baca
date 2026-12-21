"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { usePilMeluncur } from "@/components/usePilMeluncur";
import { hariBelajarTeks } from "@/content/lembaga";
import { useSlot } from "@/components/SlotLive";
import { TitikGeser, useTitikGeser } from "@/components/GeserSamping";

export default function SlotBoard() {
  const { jadwal, ringkasSlot } = useSlot();
  const [dipilihManual, setAktif] = useState<number | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const deretRef = useRef<HTMLDivElement>(null);
  const titik = useTitikGeser(deretRef, jadwal.length);
  // Tab awal = pengajar pertama yang masih punya slot kosong. Jika admin mengubah daftar pengajar, indeks disesuaikan.
  const aktif = Math.min(dipilihManual ?? ringkasSlot.pengajarAwal, Math.max(0, jadwal.length - 1));
  const pengajarAktif = jadwal[aktif];
  const { wadahRef, pillRef, setItemRef } = usePilMeluncur<HTMLDivElement, string>({
    nilaiAktif: pengajarAktif ? pengajarAktif.pengajar : null,
    kunci: jadwal.map((d) => `${d.pengajar}:${d.kosong}`).join("|"),
  });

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
    <div className="min-w-0 rounded-card bg-white p-3 text-ink shadow-[0_6px_0_0_var(--violet),0_30px_50px_-20px_rgb(0_0_0/0.55)] sm:p-6 md:shadow-[0_8px_0_0_var(--violet),0_30px_50px_-20px_rgb(0_0_0/0.55)]">
      <div
        ref={(el) => {
          deretRef.current = el;
          wadahRef.current = el;
        }}
        role="tablist"
        aria-label="Pengajar"
        // Mobile: chip pengajar yang bisa digeser menyamping. Tablet/desktop: kolom sama lebar sesuai jumlah pengajar.
        className="group/tabs relative -mx-1 flex snap-x snap-mandatory gap-1.5 overflow-x-auto rounded-2xl bg-lilac p-1.5 pb-2.5 [scrollbar-width:none] md:mx-0 md:grid md:overflow-visible md:p-1.5 md:pb-2.5 md:[grid-template-columns:repeat(var(--kolom),minmax(0,1fr))] [&::-webkit-scrollbar]:hidden"
        style={{ "--kolom": Math.max(1, jadwal.length) } as React.CSSProperties}
      >
        <span
          ref={pillRef}
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 rounded-panel bg-violet opacity-0 shadow-[0_4px_0_0_#3b2594] motion-reduce:transition-none!"
        />
        {jadwal.map((d, i) => {
          const dipilih = i === aktif;
          const setRef = setItemRef(d.pengajar);
          return (
            <button
              key={d.pengajar}
              ref={(el) => {
                tabRefs.current[i] = el;
                setRef(el);
              }}
              role="tab"
              id={`tab-${i}`}
              aria-selected={dipilih}
              aria-controls="panel-slot"
              tabIndex={dipilih ? 0 : -1}
              onClick={(e) => {
                setAktif(i);
                e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
              }}
              onKeyDown={(e) => tombol(e, i)}
              className={`relative z-10 flex min-w-[6.5rem] shrink-0 cursor-pointer snap-start flex-col items-center gap-1.5 rounded-panel px-3 py-2.5 transition-colors duration-200 active:scale-[0.98] md:min-w-0 md:px-2 md:py-3 ${
                dipilih
                  ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594] group-data-[glide=1]/tabs:bg-transparent group-data-[glide=1]/tabs:shadow-none"
                  : "hover:bg-lemon/70"
              }`}
            >
              <span className="font-display text-base font-bold leading-none sm:text-lg">{d.pengajar}</span>
              <span
                className={`min-w-6 rounded-full px-2.5 py-1 text-xs font-bold leading-none ${
                  d.kosong === 0
                    ? dipilih
                      ? "text-white"
                      : "text-muted"
                    : dipilih
                      ? "bg-lemon text-ink"
                      : "bg-white text-ink"
                }`}
              >
                {d.kosong === 0 ? "Penuh" : `${d.kosong} kosong`}
              </span>
            </button>
          );
        })}
      </div>
      <TitikGeser {...titik} jumlah={jadwal.length} label="Geser daftar pengajar" className="-mt-1 mb-1 md:hidden" />

      <div role="tabpanel" id="panel-slot" aria-labelledby={pengajarAktif ? `tab-${aktif}` : undefined}>
        {pengajarAktif && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-panel bg-lilac-soft/75 px-3.5 py-2 text-xs font-semibold text-ink sm:text-sm">
            <span>
              Jadwal tetap: <strong>{hariBelajarTeks}</strong> (jam &amp; pengajar sama tiap hari)
            </span>
            <span className="text-muted">
              {pengajarAktif.kapasitas - pengajarAktif.kosong}/{pengajarAktif.kapasitas} murid
            </span>
          </div>
        )}

        {(!pengajarAktif || pengajarAktif.sesi.length === 0) && (
          <p className="mt-4 rounded-panel bg-lilac/60 px-5 py-6 text-center font-medium text-muted">
            Belum ada sesi untuk pengajar ini.
          </p>
        )}

        <ul className="mt-2 space-y-2.5 md:mt-4 md:space-y-3">
          {(pengajarAktif?.sesi ?? []).map((s) => {
            const penuh = s.kosong === 0;
            return (
              <li
                key={s.id}
                className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1.5 rounded-panel px-4 py-3 md:grid-cols-[11.5rem_1fr_10.5rem] md:gap-x-6 md:gap-y-3 md:px-5 md:py-4 ${
                  penuh ? "bg-lilac/60" : "bg-mint/70"
                }`}
              >
                <div className="col-start-1 row-start-1 md:col-auto md:row-auto">
                  <p
                    className={`whitespace-nowrap font-display text-2xl font-bold leading-none md:text-3xl ${
                      penuh ? "text-muted" : "text-violet"
                    }`}
                  >
                    {s.mulai}
                    <span className="ml-1.5 text-sm font-medium text-muted">–{s.selesai}</span>
                  </p>
                  <p className="mt-1 whitespace-nowrap text-xs font-medium text-muted md:mt-1.5 md:text-sm">
                    {s.kelas} · {hariBelajarTeks}
                  </p>
                </div>

                <div className="col-start-1 row-start-2 flex items-center gap-2.5 md:col-auto md:row-auto md:block">
                  <div className="flex flex-wrap gap-1 md:gap-1.5" aria-hidden>
                    {Array.from({ length: s.kapasitas }, (_, i) => (
                      <span
                        key={i}
                        className={`h-3.5 w-3.5 rounded-full border-2 md:h-4 md:w-4 ${
                          i < s.terisi ? "border-violet bg-violet" : "border-ink bg-lemon"
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs font-bold md:mt-2 md:text-sm ${penuh ? "text-muted" : "text-ok"}`}>
                    {penuh ? "Penuh" : `${s.kosong} slot kosong`}
                    <span className="sr-only">
                      , {s.terisi} dari {s.kapasitas} terisi
                    </span>
                  </p>
                </div>

                <Link
                  href={`/daftar?sesi=${encodeURIComponent(s.id)}`}
                  className={
                    penuh
                      ? "col-start-2 row-span-2 row-start-1 inline-flex min-h-11 max-w-[5.5rem] items-center justify-center self-center rounded-full bg-white/70 px-3 py-2 text-center text-xs font-bold leading-tight text-violet hover:bg-white md:col-auto md:row-auto md:max-w-none md:px-3 md:py-2.5 md:text-sm"
                      : "chunky col-start-2 row-span-2 row-start-1 inline-flex min-h-11 items-center justify-center self-center rounded-full bg-violet px-5 py-2 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark md:col-auto md:row-auto md:px-4 md:py-2.5"
                  }
                  aria-label={`${penuh ? "Daftar tunggu" : "Daftar"} ${pengajarAktif.pengajar} ${s.kelas} jam ${s.mulai} sampai ${s.selesai} (${hariBelajarTeks})`}
                >
                  {penuh ? (
                    "Daftar tunggu"
                  ) : (
                    <>
                      <span className="md:hidden">Daftar</span>
                      <span className="hidden md:inline">Daftar sesi ini</span>
                    </>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
