"use client";

import { usePilMeluncur } from "@/components/usePilMeluncur";

// Satu-satunya gaya tab/saringan di dashboard: kapsul ungu muda, pilihan aktif ungu yang meluncur halus, jumlah di belakang label.
// `jumlah` boleh teks pendek (mis. "Penuh"). `latar="putih"` memberi sedikit kontras ungu lembut saat tab berada langsung di atas latar halaman.
export type OpsiTab<T extends string> = { id: T; label: string; jumlah?: number | string; judul?: string };

export default function TabPil<T extends string>({
  label,
  opsi,
  nilai,
  onPilih,
  latar = "ungu",
  penuh = false,
  ukuran = "normal",
}: {
  label: string;
  opsi: readonly OpsiTab<T>[];
  nilai: T;
  onPilih: (id: T) => void;
  latar?: "ungu" | "putih";
  penuh?: boolean; // selebar wadahnya, mis. di dalam jendela
  ukuran?: "normal" | "kecil" | "besar";
}) {
  const kunciOpsi = opsi.map((o) => `${o.id}:${o.label}:${o.jumlah ?? ""}`).join("|");
  const { wadahRef, pillRef, setItemRef } = usePilMeluncur<HTMLDivElement, T>({
    nilaiAktif: nilai,
    kunci: `${ukuran}:${penuh}:${kunciOpsi}`,
  });

  const pad =
    ukuran === "kecil"
      ? "px-3 py-1.5 text-xs"
      : ukuran === "besar"
        ? "px-5 py-2.5 text-sm"
        : "px-3.5 py-2 text-xs";

  return (
    <div
      ref={wadahRef}
      role="group"
      aria-label={label}
      // Di HP tab digeser ke samping, tidak turun jadi beberapa baris.
      className={`group/tabs relative flex max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        penuh ? "w-full" : "w-fit"
      } ${latar === "putih" ? "bg-[#e9e2fc] ring-1 ring-[#ddd2fb]" : "bg-lilac-soft"}`}
    >
      <span
        ref={pillRef}
        aria-hidden
        className="pointer-events-none absolute top-0 left-0 rounded-full bg-violet opacity-0 motion-reduce:transition-none!"
      />
      {opsi.map((o) => {
        const aktif = o.id === nilai;
        return (
          <button
            key={o.id}
            ref={setItemRef(o.id)}
            type="button"
            title={o.judul}
            aria-pressed={aktif}
            onClick={(e) => {
              onPilih(o.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
            }}
            className={`relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-full ${pad} font-bold transition-colors duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${
              penuh ? "flex-1" : ""
            } ${aktif ? "bg-violet text-white group-data-[glide=1]/tabs:bg-transparent" : "text-muted hover:text-ink"}`}
          >
            {o.label}
            {o.jumlah !== undefined && <span className="opacity-75"> {o.jumlah}</span>}
          </button>
        );
      })}
    </div>
  );
}
