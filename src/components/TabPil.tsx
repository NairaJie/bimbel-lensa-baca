"use client";

import { usePilMeluncur } from "@/components/usePilMeluncur";

// Satu-satunya gaya tab/saringan di dashboard: segmen abu muda, pilihan aktif putih dengan teks ungu (tahap 5b) yang meluncur halus,
// jumlah di belakang label. `jumlah` boleh teks pendek (mis. "Penuh"). `latar="putih"` dipakai bila tab berada langsung di atas latar halaman.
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
    kunci: `${latar}:${ukuran}:${penuh}:${kunciOpsi}`,
  });

  const pad =
    ukuran === "kecil"
      ? "px-2.5 py-1 text-xs"
      : ukuran === "besar"
        ? "px-4 py-2 text-sm"
        : "px-3 py-1.5 text-[13px]";

  return (
    <div
      ref={wadahRef}
      role="group"
      aria-label={label}
      // Di HP tab digeser ke samping, tidak turun jadi beberapa baris.
      className={`group/tabs relative flex max-w-full gap-0.5 overflow-x-auto rounded-lg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        penuh ? "w-full" : "w-fit"
      } ${latar === "putih" ? "border border-garis bg-white" : "bg-lilac"}`}
    >
      <span
        ref={pillRef}
        aria-hidden
        className={`pointer-events-none absolute top-0 left-0 rounded-md opacity-0 motion-reduce:transition-none! ${
          latar === "putih" ? "bg-sorot" : "bg-white shadow-[0_1px_2px_rgb(29_27_38/0.08)]"
        }`}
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
            className={`relative z-10 shrink-0 cursor-pointer whitespace-nowrap rounded-md ${pad} font-medium transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet ${
              penuh ? "flex-1" : ""
            } ${
              aktif
                ? latar === "putih"
                  ? "bg-sorot font-semibold text-violet group-data-[glide=1]/tabs:bg-transparent"
                  : "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)] group-data-[glide=1]/tabs:bg-transparent group-data-[glide=1]/tabs:shadow-none"
                : "text-muted hover:text-ink"
            }`}
          >
            {o.label}
            {o.jumlah !== undefined && <span className={aktif ? "opacity-80" : "opacity-70"}> {o.jumlah}</span>}
          </button>
        );
      })}
    </div>
  );
}
