import { Bintang } from "@/components/BrandMark";
import { Balon, Maskot } from "@/components/Chiko";

// Section khusus landing page (tepat di atas papan slot). Desain ulang dari poster "Filosofi Gabi".
export default function FilosofiGabi() {
  return (
    <section id="filosofi-gabi" className="kertas margin-buku relative scroll-mt-24 overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <Bintang className="melayang absolute left-[6%] top-12 h-8 w-8 text-lemon [--r:-12deg]" />
        <Bintang className="melayang absolute right-[7%] top-20 h-7 w-7 text-pink [--r:14deg]" />
        <svg viewBox="0 0 40 40" className="melayang absolute bottom-12 right-[10%] hidden h-8 w-8 text-violet [--r:10deg] md:block">
          <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
        </svg>
      </div>

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-20">
        {/* Judul terpusat */}
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-3xl font-bold leading-[1.12] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-4xl lg:text-5xl">
            Filosofi <span className="gelombang">Gabi</span>
          </h2>
        </div>

        {/* Layout dua kolom: maskot di kiri, kutipan filosofi di kanan */}
        <div className="mt-8 grid items-center gap-8 md:mt-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
          {/* Kolom kiri: Maskot Gabi */}
          <div className="relative mx-auto flex w-full max-w-xs flex-col items-center sm:max-w-sm">
            <Balon arah="bawah" className="relative z-10 mb-3 w-fit text-center md:text-base">
              &ldquo;Yuk, belajar bersama Gabi!&rdquo;
            </Balon>

            <div className="relative flex w-full items-end justify-center pt-2">
              <div
                className="pointer-events-none absolute inset-x-4 bottom-2 top-8 rounded-full bg-gradient-to-b from-lilac via-lilac-soft to-lemon/45"
                aria-hidden
              />
              {/* Balok huruf dekoratif terinspirasi poster */}
              <span
                aria-hidden
                className="absolute left-2 top-16 flex h-11 w-11 -rotate-12 items-center justify-center rounded-xl bg-pink font-display text-2xl font-bold text-white shadow-[0_4px_0_0_#d982ab] sm:left-4 sm:h-12 sm:w-12"
              >
                A
              </span>
              <span
                aria-hidden
                className="absolute bottom-14 right-1 flex h-10 w-10 rotate-12 items-center justify-center rounded-xl bg-[#72bef2] font-display text-2xl font-bold text-white shadow-[0_4px_0_0_#3f8ec9] sm:right-3 sm:h-12 sm:w-12"
              >
                b
              </span>
              <Maskot nama="sambut" className="relative z-10 h-56 drop-shadow-[0_14px_18px_rgb(43_35_80/0.16)] sm:h-72" />
            </div>
          </div>

          {/* Kolom kanan: kutipan filosofi */}
          <blockquote className="lapis rounded-card border border-lilac bg-white p-6 text-ink [--edge:#cbbcf6] sm:p-8 md:p-10">
            <p className="border-l-4 border-violet pl-5 text-base leading-relaxed text-ink/90 sm:text-lg md:text-xl md:leading-relaxed">
              &ldquo;Gajah melambangkan kecerdasan, ingatan, dan kebijaksanaan. Kacamata menggambarkan semangat mencari ilmu dan rasa ingin
              tahu. Topi warna-warni melambangkan kreativitas dan keceriaan. Tas ransel menggambarkan kesiapan untuk menjelajahi dunia
              pengetahuan. Baju biru melambangkan ketenangan dan kepercayaan diri.&rdquo;
            </p>
          </blockquote>
        </div>
      </div>
    </section>
  );
}
