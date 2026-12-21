"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { terapkanKedalamanCarousel } from "@/components/CarouselDepth";
import { ekstrakHandleInstagram, type Guru, urlInstagram } from "@/lib/konten";

const temaKartu = [
  { edge: "[--edge:#e08db3]", avatar: "bg-pink text-violet" },
  { edge: "[--edge:#7fcfae]", avatar: "bg-mint text-ok" },
  { edge: "[--edge:#cfa91c]", avatar: "bg-lemon text-ink" },
  { edge: "[--edge:#bba8f2]", avatar: "bg-lilac text-violet" },
];

function inisialNama(nama: string): string {
  const bagian = nama.trim().split(/\s+/);
  if (!bagian[0]) return "?";
  return bagian.length === 1 ? bagian[0].slice(0, 1).toUpperCase() : `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

export default function GuruSlider({ guru, dekorasi }: { guru: Guru[]; dekorasi?: ReactNode }) {
  const trackRef = useRef<HTMLUListElement>(null);
  const [halamanAktif, setHalamanAktif] = useState(0);
  const [jumlahHalaman, setJumlahHalaman] = useState(1);
  const [jedaAuto, setJedaAuto] = useState(false);

  const hitungScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    terapkanKedalamanCarousel(el);
    const maksScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    if (maksScroll <= 8 || el.clientWidth === 0) {
      setJumlahHalaman(1);
      setHalamanAktif(0);
      return;
    }

    const anak = Array.from(el.children) as HTMLElement[];
    const satuPerLayar = anak.length > 0 && anak[0].offsetWidth >= el.clientWidth * 0.6;
    if (satuPerLayar) {
      const pusatViewport = el.scrollLeft + el.clientWidth / 2;
      let terdekat = 0;
      let jarakMin = Infinity;
      for (let i = 0; i < anak.length; i++) {
        const pusatAnak = anak[i].offsetLeft + anak[i].offsetWidth / 2;
        const jarak = Math.abs(pusatAnak - pusatViewport);
        if (jarak < jarakMin) {
          jarakMin = jarak;
          terdekat = i;
        }
      }
      setJumlahHalaman(anak.length);
      setHalamanAktif(terdekat);
      return;
    }

    const halaman = Math.max(2, Math.round(maksScroll / (el.clientWidth * 0.7)) + 1);
    const rasio = el.scrollLeft / maksScroll;
    setJumlahHalaman(halaman);
    setHalamanAktif(Math.min(halaman - 1, Math.round(rasio * (halaman - 1))));
  }, []);

  useEffect(() => {
    hitungScroll();
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => hitungScroll());
    ro.observe(el);
    return () => ro.disconnect();
  }, [guru.length, hitungScroll]);

  const geserKeHalaman = useCallback(
    (idx: number) => {
      const el = trackRef.current;
      if (!el || jumlahHalaman <= 1) return;
      const target = Math.max(0, Math.min(jumlahHalaman - 1, idx));
      const anak = el.children[target] as HTMLElement | undefined;
      const satuPerLayar = anak && anak.offsetWidth >= el.clientWidth * 0.6;
      if (satuPerLayar && anak) {
        const left = Math.max(0, anak.offsetLeft - (el.clientWidth - anak.offsetWidth) / 2);
        el.scrollTo({ left, behavior: "smooth" });
        return;
      }

      const maksScroll = Math.max(0, el.scrollWidth - el.clientWidth);
      el.scrollTo({
        left: (maksScroll * target) / (jumlahHalaman - 1),
        behavior: "smooth",
      });
    },
    [jumlahHalaman],
  );

  // Geser otomatis tiap 3 detik saat ada lebih dari 1 slide, jeda saat disentuh/disorot/difokus.
  useEffect(() => {
    if (jumlahHalaman <= 1 || jedaAuto) return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = setInterval(() => {
      geserKeHalaman((halamanAktif + 1) % jumlahHalaman);
    }, 3000);
    return () => clearInterval(timer);
  }, [jumlahHalaman, halamanAktif, jedaAuto, geserKeHalaman]);

  if (guru.length === 0) return null;

  return (
    <section id="guru" className="relative scroll-mt-24 overflow-hidden">
      {dekorasi}
      <div className="relative mx-auto max-w-6xl px-4 py-10 sm:px-6 md:py-20">
        <div className="max-w-3xl">
          <h2 className="font-display text-3xl font-bold leading-[1.15] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-4xl lg:text-5xl">
            Kenalan dengan <span className="gelombang whitespace-nowrap">pengajar kami</span>
          </h2>
          <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg md:mt-4">
            Para pengajar Bimbingan Belajar Lensa Baca mendampingi anak belajar membaca, menulis, dan berhitung dalam
            kelompok kecil (maksimal 6 anak per sesi) dengan sabar dan menyenangkan.
          </p>
        </div>

        <div
          className="relative mt-6 md:mt-10"
          onMouseEnter={() => setJedaAuto(true)}
          onMouseLeave={() => setJedaAuto(false)}
          onTouchStart={() => setJedaAuto(true)}
          onTouchEnd={() => setJedaAuto(false)}
          onFocus={() => setJedaAuto(true)}
          onBlur={() => setJedaAuto(false)}
        >
          <ul
            ref={trackRef}
            onScroll={hitungScroll}
            className={`-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-5 pt-2 sm:mx-0 sm:gap-6 sm:pb-8 scroll-smooth [scrollbar-width:none] sm:px-1 [&::-webkit-scrollbar]:hidden ${
              guru.length <= 3 ? "lg:justify-center" : ""
            }`}
          >
            {guru.map((g, i) => {
              const tema = temaKartu[i % temaKartu.length];
              const deskripsi = g.bio || g.peran;
              return (
                <li
                  key={g.id}
                  className={`lapis flex w-[74%] shrink-0 snap-center flex-col overflow-hidden rounded-2xl bg-white p-3 sm:w-[calc(50%-0.75rem)] sm:snap-start sm:rounded-card sm:p-6 lg:w-[calc(33.333%-1rem)] ${tema.edge}`}
                >
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-[#f7f7fb] sm:aspect-[10/9] sm:rounded-panel">
                    {g.fotoSrc ? (
                      // eslint-disable-next-line @next/next/no-img-element -- foto profil guru dari /api/galeri
                      <img
                        src={g.fotoSrc}
                        alt={`Foto profil ${g.nama}`}
                        className="h-full w-full object-cover object-[50%_32%]"
                        loading="lazy"
                      />
                    ) : (
                      <div
                        className={`flex h-full w-full items-center justify-center font-display text-4xl font-bold sm:text-5xl ${tema.avatar}`}
                      >
                        {inisialNama(g.nama)}
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-1 flex-col sm:mt-4">
                    <h3 className="font-display text-lg font-bold leading-snug text-ink sm:text-2xl">{g.nama}</h3>
                    {deskripsi && <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-muted sm:mt-1.5 sm:line-clamp-none sm:text-sm">{deskripsi}</p>}
                    {(g.instagram || g.email) && (
                      <div className="mt-auto flex items-center gap-2 pt-3 sm:gap-2.5 sm:pt-4">
                        {urlInstagram(g.instagram) && (
                          <a
                            href={urlInstagram(g.instagram)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Instagram @${ekstrakHandleInstagram(g.instagram)}`}
                            title={`Instagram @${ekstrakHandleInstagram(g.instagram)}`}
                            className="chunky flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 bg-pink text-[#b4235a] [--edge:#e08db3] hover:bg-lemon hover:text-ink"
                          >
                            <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <rect x="3" y="3" width="18" height="18" rx="5" />
                              <circle cx="12" cy="12" r="4" />
                              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                            </svg>
                          </a>
                        )}
                        {g.email && (
                          <a
                            href={`mailto:${g.email}`}
                            aria-label={`Email ${g.nama}`}
                            title={`Email ${g.email}`}
                            className="chunky flex h-8 w-8 items-center justify-center rounded-full sm:h-10 sm:w-10 bg-lilac text-violet [--edge:#bba8f2] hover:bg-lemon hover:text-ink"
                          >
                            <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <rect x="3" y="5" width="18" height="14" rx="3" />
                              <path d="M3 7l9 6 9-6" />
                            </svg>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {jumlahHalaman > 1 && (
            <div className="mt-1 flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => geserKeHalaman(halamanAktif - 1)}
                disabled={halamanAktif === 0}
                aria-label="Slide pengajar sebelumnya"
                className="chunky flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-ink [--edge:#bba8f2] hover:bg-lemon disabled:cursor-default disabled:opacity-40"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                  <path d="M12.5 5l-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <div className="flex items-center gap-2" role="tablist" aria-label="Navigasi slide pengajar">
                {Array.from({ length: jumlahHalaman }, (_, idx) => {
                  const aktif = idx === halamanAktif;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={aktif}
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => geserKeHalaman(idx)}
                      className={`h-2.5 cursor-pointer rounded-full transition-all ${
                        aktif ? "w-7 bg-violet" : "w-2.5 bg-lilac hover:bg-violet/45"
                      }`}
                    />
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => geserKeHalaman(halamanAktif + 1)}
                disabled={halamanAktif >= jumlahHalaman - 1}
                aria-label="Slide pengajar berikutnya"
                className="chunky flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-ink [--edge:#bba8f2] hover:bg-lemon disabled:cursor-default disabled:opacity-40"
              >
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                  <path d="M7.5 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
