// Grafik untuk orang tua (revisi 21 Des 2026): capaian per aspek (bar) dan status semua kemampuan (donat) dari rapot terbit terakhir.
import type { RingkasTerbaru } from "@/lib/perkembangan";

const persen = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : 0);

export function CapaianPerAspek({ data }: { data: RingkasTerbaru }) {
  return (
    <div className="rounded-panel border border-garis p-3.5 sm:p-5">
      <h3 className="text-sm font-semibold text-ink sm:text-[15px]">Capaian per aspek</h3>
      <p className="mt-0.5 text-xs text-muted">Berapa kemampuan yang sudah tercapai di tiap bidang · {data.periode}</p>
      <ul className="mt-4 space-y-3.5">
        {data.aspek.map((a) => {
          const p = persen(a.tercapai, a.total);
          return (
            <li key={a.nama}>
              <div className="flex items-baseline justify-between gap-3 text-[13px] sm:text-sm">
                <span className="min-w-0 truncate font-medium text-ink">{a.nama}</span>
                <span className="shrink-0 tabular-nums text-muted">
                  <b className="font-semibold text-ink">{a.tercapai}</b> dari {a.total}
                </span>
              </div>
              <div
                className="mt-1.5 h-2 overflow-hidden rounded-full bg-lilac"
                role="img"
                aria-label={`${a.nama}: ${a.tercapai} dari ${a.total} kemampuan tercapai`}
              >
                <div className="h-full rounded-full bg-violet" style={{ width: `${p}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DonatStatus({ data }: { data: RingkasTerbaru }) {
  const r = 44;
  const keliling = 2 * Math.PI * r;
  const bagian = [
    { label: "Tercapai", nilai: data.tercapai, warna: "text-violet" },
    { label: "Belum tercapai", nilai: data.belum, warna: "text-violet/40" },
    { label: "Belum dinilai", nilai: data.belumDinilai, warna: "text-garis" },
  ];
  let geser = 0;
  return (
    <div className="rounded-panel border border-garis p-3.5 sm:p-5">
      <h3 className="text-sm font-semibold text-ink sm:text-[15px]">Semua kemampuan</h3>
      <p className="mt-0.5 text-xs text-muted">Status {data.total} kemampuan di rapot terbaru</p>
      <div className="mt-4 flex items-center gap-4 sm:gap-5">
        <svg viewBox="0 0 120 120" className="h-24 w-24 shrink-0 -rotate-90 sm:h-32 sm:w-32" role="img" aria-label={`${data.tercapai} dari ${data.total} kemampuan tercapai`}>
          <circle cx="60" cy="60" r={r} fill="none" strokeWidth="16" className="stroke-current text-lilac" />
          {bagian.map((b) => {
            const panjang = data.total > 0 ? (b.nilai / data.total) * keliling : 0;
            const el =
              panjang > 0 ? (
                <circle
                  key={b.label}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  strokeWidth="16"
                  className={`stroke-current ${b.warna}`}
                  strokeDasharray={`${panjang} ${keliling}`}
                  strokeDashoffset={-geser}
                />
              ) : null;
            geser += panjang;
            return el;
          })}
          <text x="60" y="60" dy="0.35em" textAnchor="middle" className="rotate-90 fill-ink text-[22px] font-semibold" style={{ transformOrigin: "60px 60px" }}>
            {persen(data.tercapai, data.total)}%
          </text>
        </svg>
        <ul className="min-w-0 flex-1 space-y-2 text-xs sm:text-sm">
          {bagian.map((b) => (
            <li key={b.label} className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 shrink-0 rounded-sm bg-current ${b.warna}`} aria-hidden />
              <span className="whitespace-nowrap text-ink">{b.label}</span>
              <b className="ml-auto pl-2 font-semibold tabular-nums text-ink">{b.nilai}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
