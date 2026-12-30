import { Bintang } from "@/components/BrandMark";
import { Balon, Maskot } from "@/components/Chiko";

const ELEMEN_FILOSOFI = [
  {
    judul: "Gajah",
    makna: "Kecerdasan, ingatan, dan kebijaksanaan",
    latar: "bg-lilac-soft",
    edge: "[--edge:#cbbcf6]",
    ikonBg: "bg-violet text-white",
    ikon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4L12 3z" />
        <path d="M5 17l.8 2L8 19.8 5.8 20.6 5 22.5l-.8-1.9L2 19.8l2.2-.8L5 17z" />
        <path d="M19 15l.6 1.4L21 17l-1.4.6L19 19l-.6-1.4L17 17l1.4-.6L19 15z" />
      </svg>
    ),
  },
  {
    judul: "Kacamata",
    makna: "Semangat mencari ilmu dan rasa ingin tahu",
    latar: "bg-mint/65",
    edge: "[--edge:#82d6b3]",
    ikonBg: "bg-[#1f7a4f] text-white",
    ikon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <circle cx="6.5" cy="14" r="3.5" />
        <circle cx="17.5" cy="14" r="3.5" />
        <path d="M10 14h4M3 14L4.5 7.5A2 2 0 0 1 6.4 6H7M21 14l-1.5-6.5A2 2 0 0 0 17.6 6H17" />
      </svg>
    ),
  },
  {
    judul: "Topi warna-warni",
    makna: "Kreativitas dan keceriaan",
    latar: "bg-lemon/65",
    edge: "[--edge:#dec046]",
    ikonBg: "bg-[#b7860b] text-white",
    ikon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M4 17a8 8 0 0 1 16 0" />
        <path d="M3 17h18M12 9V5M8.5 5h7" />
      </svg>
    ),
  },
  {
    judul: "Tas ransel",
    makna: "Kesiapan menjelajahi dunia pengetahuan",
    latar: "bg-pink/75",
    edge: "[--edge:#e498bc]",
    ikonBg: "bg-[#b4235a] text-white",
    ikon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M8 7a4 4 0 0 1 8 0" />
        <rect x="5" y="7" width="14" height="14" rx="4" />
        <path d="M9 14h6v4H9z" />
      </svg>
    ),
  },
  {
    judul: "Baju biru",
    makna: "Ketenangan dan kepercayaan diri",
    latar: "bg-[#e3f1ff]",
    edge: "[--edge:#8abdf0]",
    ikonBg: "bg-[#1d63b8] text-white",
    ikon: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M8 4l4 3 4-3 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3z" />
      </svg>
    ),
  },
] as const;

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
          <span className="inline-flex items-center gap-2 rounded-full bg-lemon px-4 py-1.5 text-xs font-bold text-ink shadow-sm md:text-sm">
            <span>Lensa Baca</span>
            <Bintang className="h-3.5 w-3.5 text-violet" />
            <span>Teman Belajar Anak</span>
          </span>
          <h2 className="mt-3 font-display text-3xl font-bold leading-[1.12] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-4xl lg:text-5xl">
            Filosofi <span className="gelombang">Gabi</span>
          </h2>
        </div>

        {/* Layout dua kolom: maskot di kiri, cerita + 5 makna di kanan */}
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

          {/* Kolom kanan: kutipan & 5 kartu makna */}
          <div className="space-y-5">
            <blockquote className="lapis rounded-card border border-lilac bg-white p-5 text-ink [--edge:#cbbcf6] sm:p-7">
              <p className="border-l-4 border-violet pl-4 text-sm leading-relaxed text-ink/90 sm:text-base md:text-[17px]">
                &ldquo;Gajah melambangkan kecerdasan, ingatan, dan kebijaksanaan. Kacamata menggambarkan semangat mencari ilmu dan rasa ingin
                tahu. Topi warna-warni melambangkan kreativitas dan keceriaan. Tas ransel menggambarkan kesiapan untuk menjelajahi dunia
                pengetahuan. Baju biru melambangkan ketenangan dan kepercayaan diri.&rdquo;
              </p>
            </blockquote>

            <ul className="grid gap-3 sm:grid-cols-2" aria-label="Lima makna filosofi Gabi">
              {ELEMEN_FILOSOFI.map((item, i) => (
                <li
                  key={item.judul}
                  className={`lapis flex items-start gap-3.5 rounded-2xl p-3.5 sm:p-4 ${item.latar} ${item.edge} ${
                    i === ELEMEN_FILOSOFI.length - 1 ? "sm:col-span-2" : ""
                  }`}
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${item.ikonBg}`}
                    aria-hidden
                  >
                    {item.ikon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-bold leading-tight text-ink">{item.judul}</h3>
                    <p className="mt-0.5 text-xs leading-snug text-ink/80 sm:text-sm">{item.makna}.</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
