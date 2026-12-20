"use client";

// Satu-satunya gaya tab/saringan di dashboard: segmen abu muda, pilihan aktif putih dengan teks ungu (tahap 5b),
// jumlah di belakang label.
// `jumlah` boleh teks pendek (mis. "Penuh"). `latar="putih"` dipakai bila tab berada langsung di atas latar halaman.
export type OpsiTab<T extends string> = { id: T; label: string; jumlah?: number | string };

export default function TabPil<T extends string>({
  label,
  opsi,
  nilai,
  onPilih,
  latar = "ungu",
  penuh = false,
}: {
  label: string;
  opsi: readonly OpsiTab<T>[];
  nilai: T;
  onPilih: (id: T) => void;
  latar?: "ungu" | "putih";
  penuh?: boolean; // selebar wadahnya, mis. di dalam jendela
}) {
  return (
    <div
      role="group"
      aria-label={label}
      // Di HP tab digeser ke samping, tidak turun jadi beberapa baris.
      className={`flex max-w-full gap-0.5 overflow-x-auto rounded-lg p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        penuh ? "w-full" : "w-fit"
      } ${latar === "putih" ? "border border-garis bg-white" : "bg-lilac"}`}
    >
      {opsi.map((o) => {
        const aktif = o.id === nilai;
        return (
          <button
            key={o.id}
            type="button"
            aria-pressed={aktif}
            onClick={(e) => {
              onPilih(o.id);
              e.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
            }}
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet ${
              penuh ? "flex-1" : ""
            } ${
              aktif
                ? latar === "putih"
                  ? "bg-sorot font-semibold text-violet"
                  : "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]"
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
