import type { ReactNode } from "react";
import Image from "next/image";
import { MASKOT, type NamaMaskot } from "@/lib/maskot";

// Chiko, maskot gajah Lensa Baca. Ia mengenalkan tiap bagian landing page dan menyebut dirinya "Chiko", bukan "aku".

export function Maskot({ nama, className }: { nama: NamaMaskot; className: string }) {
  const m = MASKOT[nama];
  return <Image src={m.src} alt="" width={m.lebar} height={m.tinggi} className={`pointer-events-none w-auto ${className}`} />;
}

const ekor = {
  kanan: "-right-[9px] top-1/2 -translate-y-1/2 border-r-2 border-t-2",
  kiri: "-left-[9px] top-1/2 -translate-y-1/2 border-b-2 border-l-2",
  bawah: "-bottom-[9px] left-1/2 -translate-x-1/2 border-b-2 border-r-2",
};

// Balon obrolan. `arah` = sisi tempat Chiko berada.
export function Balon({ arah, className = "", children }: { arah: keyof typeof ekor; className?: string; children: ReactNode }) {
  return (
    <p
      className={`relative rounded-2xl border-2 border-[#bba8f2] bg-white px-3.5 py-2.5 text-left font-display text-[15px] font-bold leading-snug text-ink md:px-5 md:py-3.5 md:text-lg ${className}`}
    >
      <span className="sr-only">Kata Chiko: </span>
      {children}
      <span className={`absolute h-4 w-4 rotate-45 border-[#bba8f2] bg-white ${ekor[arah]}`} aria-hidden />
    </p>
  );
}

// Chiko dan balonnya berdampingan. Kakinya sedikit menimpa kartu di bawahnya, jadi ia tampak berdiri di situ.
export default function ChikoBicara({
  nama,
  sisi = "kanan",
  className = "",
  ukuran = "-mb-5 h-28 md:-mb-14 md:h-48",
  children,
}: {
  nama: NamaMaskot;
  sisi?: "kiri" | "kanan";
  className?: string;
  ukuran?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex items-end gap-4 md:gap-5 ${sisi === "kiri" ? "flex-row-reverse justify-end" : "justify-end"} ${className}`}>
      <Balon arah={sisi} className="mb-6 min-w-0 md:mb-10 md:max-w-72">
        {children}
      </Balon>
      <Maskot nama={nama} className={`relative z-10 shrink-0 ${ukuran}`} />
    </div>
  );
}
