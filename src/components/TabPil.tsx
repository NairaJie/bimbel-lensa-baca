"use client";

// Satu-satunya gaya tab/saringan di dashboard: kapsul ungu muda, pilihan aktif ungu, jumlah di belakang label.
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
      className={`flex max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
        penuh ? "w-full" : "w-fit"
      } ${latar === "putih" ? "bg-white shadow-card" : "bg-lilac-soft"}`}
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
            className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ink ${
              penuh ? "flex-1" : ""
            } ${aktif ? "bg-violet text-white" : "text-muted hover:text-ink"}`}
          >
            {o.label}
            {o.jumlah !== undefined && <span className="opacity-75"> {o.jumlah}</span>}
          </button>
        );
      })}
    </div>
  );
}
