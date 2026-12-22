import ChikoBicara from "@/components/Chiko";
import GeserSamping from "@/components/GeserSamping";
import type { Testimoni } from "@/lib/konten";

const warnaKartu = ["bg-pink", "bg-mint", "bg-lemon", "bg-lilac"];

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/);
  return (kata.length > 1 ? `${kata[0][0]}${kata[1][0]}` : kata[0].slice(0, 2)).toUpperCase();
}

// Kesan orang tua murid. Tidak tampil sama sekali bila belum ada testimoni yang tayang (dan sudah berizin).
export default function TestimoniSection({ testimoni }: { testimoni: Testimoni[] }) {
  const tayang = testimoni.filter((t) => t.terbit && t.izin).slice(0, 6);
  if (tayang.length === 0) return null;

  return (
    <section id="testimoni" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
        <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
          <h2 className="font-display text-2xl font-bold text-ink sm:text-4xl lg:mb-4">
            Kata <span className="gelombang">orang tua</span>
          </h2>
          <ChikoBicara nama="malu" className="mt-3 lg:mt-0 lg:shrink-0" ukuran="-mb-6 h-28 md:-mb-10 md:h-48">
            Ini cerita Ayah Bunda teman-teman Chiko. Chiko jadi malu, hihi!
          </ChikoBicara>
        </div>

        <GeserSamping
          as="ul"
          label="Testimoni"
          jumlah={tayang.length}
          className="-mx-4 mt-6 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-3 [scrollbar-width:none] md:mx-0 md:mt-10 md:flex-wrap md:justify-center md:gap-6 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
        >
          {tayang.map((t, i) => (
            <li
              key={t.id}
              className="lapis flex w-[82%] shrink-0 snap-center flex-col rounded-card bg-white p-5 [--edge:#bba8f2] sm:w-[60%] md:w-[calc(50%-12px)] md:p-7 lg:w-[calc(33.333%-16px)]"
            >
              <span className="font-display text-5xl leading-none text-violet/30" aria-hidden>
                &ldquo;
              </span>
              <blockquote className="-mt-3 flex-1 text-base leading-relaxed text-ink/90">{t.isi}</blockquote>
              <figcaption className="mt-5 flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-violet ${warnaKartu[i % warnaKartu.length]}`}
                  aria-hidden
                >
                  {inisial(t.nama)}
                </span>
                <span>
                  <span className="block text-sm font-bold text-ink">{t.nama}</span>
                  {t.keterangan && <span className="block text-xs text-muted">{t.keterangan}</span>}
                </span>
              </figcaption>
            </li>
          ))}
        </GeserSamping>
      </div>
    </section>
  );
}
