import { Bintang } from "@/components/BrandMark";

type Variant = "kertas" | "cerah" | "lilac" | "gelap";

export default function PastelBackdrop({ variant = "kertas" }: { variant?: Variant }) {
  if (variant === "gelap") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -right-16 top-6 h-44 w-44 rounded-full bg-violet/35 sm:-right-20 sm:h-64 sm:w-64 lg:h-80 lg:w-80" />
        <div className="absolute -bottom-14 -left-14 h-40 w-40 rounded-full bg-lemon/15 sm:h-56 sm:w-56" />
        <div className="melayang absolute left-[8%] top-12 h-5 w-5 rounded-full bg-pink/35 sm:h-7 sm:w-7 [--r:0deg]" />
        <div
          className="melayang absolute right-[12%] bottom-16 h-6 w-6 rounded-full border-2 border-mint/40 sm:h-8 sm:w-8 [--r:0deg]"
          style={{ animationDelay: "1.4s" }}
        />
        <Bintang
          className="melayang absolute right-[6%] top-10 h-6 w-6 text-lemon/50 sm:h-8 sm:w-8 [--r:12deg]"
        />
        <Bintang
          className="melayang hidden sm:block absolute left-[42%] bottom-10 h-7 w-7 text-pink/40 [--r:-10deg]"
          aria-hidden
        />
      </div>
    );
  }

  if (variant === "cerah") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -left-16 top-10 h-36 w-36 rounded-full bg-pink/30 sm:h-52 sm:w-52" />
        <div className="absolute -right-16 bottom-8 h-40 w-40 rounded-full bg-mint/35 sm:h-56 sm:w-56" />
        <Bintang className="melayang absolute right-[7%] top-8 h-6 w-6 text-lemon sm:h-8 sm:w-8 [--r:10deg]" />
        <div
          className="melayang absolute left-[6%] bottom-12 h-4 w-4 rounded-full bg-lilac sm:h-6 sm:w-6 [--r:0deg]"
          style={{ animationDelay: "1.2s" }}
        />
        <div
          className="melayang hidden md:block absolute right-[18%] top-20 h-5 w-5 rounded-full border-2 border-pink/70 [--r:0deg]"
          style={{ animationDelay: "2.1s" }}
        />
      </div>
    );
  }

  if (variant === "lilac") {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
        <div className="absolute -right-16 top-6 h-40 w-40 rounded-full bg-white/55 sm:h-60 sm:w-60" />
        <div className="absolute -left-14 bottom-6 h-36 w-36 rounded-full bg-pink/30 sm:h-52 sm:w-52" />
        <Bintang
          className="melayang absolute left-[5%] top-10 h-6 w-6 text-lemon sm:h-8 sm:w-8 [--r:-12deg]"
          aria-hidden
        />
        <div
          className="melayang absolute right-[8%] bottom-12 h-5 w-5 rounded-full bg-mint/80 sm:h-7 sm:w-7 [--r:0deg]"
          style={{ animationDelay: "1.5s" }}
        />
        <div
          className="melayang hidden sm:block absolute right-[16%] top-14 h-4 w-4 rounded-full border-2 border-violet/30 [--r:0deg]"
          style={{ animationDelay: "0.8s" }}
        />
      </div>
    );
  }

  // "kertas" — untuk Hero dan halaman Pendaftaran
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Bubble pastel lembut di sudut layar (responsif untuk mobile, tablet, desktop) */}
      <div className="absolute -right-14 -top-10 h-40 w-40 rounded-full bg-pink/35 sm:-right-16 sm:h-60 sm:w-60 lg:h-72 lg:w-72" />
      <div className="absolute -left-16 bottom-10 h-36 w-36 rounded-full bg-mint/45 sm:h-56 sm:w-56 lg:h-64 lg:w-64" />
      <div className="absolute right-[14%] bottom-6 h-24 w-24 rounded-full bg-lemon/30 sm:h-36 sm:w-36 lg:h-44 lg:w-44" />
      <div className="hidden sm:block absolute left-[28%] -top-12 h-36 w-36 rounded-full bg-lilac/65 lg:h-44 lg:w-44" />

      {/* Bintang dan bubble kecil melayang */}
      <Bintang className="melayang absolute right-[7%] top-7 h-7 w-7 text-lemon sm:right-[10%] sm:top-10 sm:h-10 sm:w-10 [--r:12deg]" />
      <Bintang
        className="melayang absolute left-[6%] top-20 h-5 w-5 text-pink sm:left-[44%] sm:top-8 sm:h-9 sm:w-9 [--r:-10deg]"
        style={{ animationDelay: "1.1s" }}
      />
      <Bintang
        className="melayang absolute right-[8%] bottom-16 h-6 w-6 text-mint sm:bottom-24 sm:h-8 sm:w-8 [--r:-8deg]"
        style={{ animationDelay: "2s" }}
      />
      <Bintang
        className="melayang hidden md:block absolute left-[12%] bottom-24 h-7 w-7 text-violet/30 [--r:15deg]"
        style={{ animationDelay: "0.6s" }}
      />

      {/* Gelembung (bubble) kecil berisi dan cincin */}
      <div
        className="melayang absolute right-[22%] top-16 h-4 w-4 rounded-full bg-mint sm:h-6 sm:w-6 [--r:0deg]"
        style={{ animationDelay: "0.7s" }}
      />
      <div
        className="melayang absolute left-[14%] bottom-10 h-5 w-5 rounded-full border-2 border-pink sm:h-7 sm:w-7 [--r:0deg]"
        style={{ animationDelay: "1.7s" }}
      />
      <div
        className="melayang hidden sm:block absolute right-[28%] bottom-20 h-4 w-4 rounded-full border-2 border-violet/35 [--r:0deg]"
        style={{ animationDelay: "2.4s" }}
      />
      <svg
        viewBox="0 0 40 40"
        className="melayang hidden md:block absolute right-[5%] top-44 h-8 w-8 text-violet/45 [--r:8deg]"
        style={{ animationDelay: "1.3s" }}
      >
        <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>
  );
}

