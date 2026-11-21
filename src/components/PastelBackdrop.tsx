import { Bintang } from "@/components/BrandMark";

type Variant = "kertas" | "cerah" | "lilac" | "gelap";

// Hiasan latar: hanya bintang dan tanda tambah (tanpa lingkaran besar), supaya isi tetap jadi pusat perhatian.
export default function PastelBackdrop({ variant = "kertas" }: { variant?: Variant }) {
  const gelap = variant === "gelap";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <Bintang
        className={`melayang absolute right-[7%] top-8 h-7 w-7 sm:h-9 sm:w-9 [--r:12deg] ${gelap ? "text-lemon/60" : "text-lemon"}`}
      />
      <Bintang
        className={`melayang absolute left-[6%] bottom-16 hidden h-7 w-7 sm:block [--r:-10deg] ${gelap ? "text-pink/50" : "text-pink"}`}
      />
      <svg
        viewBox="0 0 40 40"
        className={`melayang absolute right-[5%] bottom-20 hidden h-7 w-7 md:block [--r:8deg] ${gelap ? "text-white/40" : "text-violet/45"}`}
      >
        <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
      </svg>
    </div>
  );
}
