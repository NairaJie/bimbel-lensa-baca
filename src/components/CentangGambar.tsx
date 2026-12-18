// Ikon centang SVG dengan animasi menggambar garis (checkmark draw) saat status disetujui, selesai, lunas, atau tersimpan.
export function CentangGambar({
  className = "h-4 w-4",
  tebal = 2.4,
  jedaMs = 70,
}: {
  className?: string;
  tebal?: number;
  jedaMs?: number;
}) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden>
      <path
        d="M4.5 10.5l3.5 3.5L15.5 6.5"
        fill="none"
        stroke="currentColor"
        strokeWidth={tebal}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={32}
        strokeDashoffset={32}
        className="animasi-centang-garis animate-[gambar-centang_420ms_cubic-bezier(0.22,1,0.36,1)_forwards]"
        style={{ animationDelay: `${jedaMs}ms` }}
      />
    </svg>
  );
}

export function LencanaCentang({
  ukuran = "sedang",
  className = "",
}: {
  ukuran?: "kecil" | "sedang" | "besar";
  className?: string;
}) {
  const dimensi =
    ukuran === "besar"
      ? "h-14 w-14 shadow-[0_5px_0_0_#7fcfae]"
      : ukuran === "kecil"
        ? "h-6 w-6"
        : "h-9 w-9";
  const ikonKelas = ukuran === "besar" ? "h-7 w-7" : ukuran === "kecil" ? "h-3.5 w-3.5" : "h-4 w-4";

  return (
    <span
      className={`animasi-centang-bulat inline-flex shrink-0 items-center justify-center rounded-full bg-ok text-white animate-[muncul-centang_340ms_cubic-bezier(0.22,1,0.36,1)_forwards] ${dimensi} ${className}`}
    >
      <CentangGambar className={ikonKelas} tebal={ukuran === "besar" ? 2.6 : 2.4} jedaMs={110} />
    </span>
  );
}
