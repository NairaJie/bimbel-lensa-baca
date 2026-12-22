import Image from "next/image";
import { LogoTulisan } from "@/components/BrandMark";
import { MASKOT } from "@/lib/maskot";
import type { Snapshot, StatusNilai } from "@/lib/rapotStore";

// Tampilan rapot terbit (dari snapshot). Dipakai di akun orang tua dan pratinjau staf.
// Tanda tangan diambil dari salinan saat terbit (ttdUrl), bukan tanda tangan guru saat ini.

export const LABEL_NILAI: Record<StatusNilai, string> = {
  tercapai: "Tercapai",
  belum_tercapai: "Belum Tercapai",
  belum_dinilai: "–",
};

export const WARNA_NILAI: Record<StatusNilai, string> = {
  tercapai: "bg-mint text-ok",
  belum_tercapai: "bg-lemon text-ink",
  belum_dinilai: "bg-lilac-soft text-muted",
};

function tglPanjang(isoAtauTgl: string) {
  // "YYYY-MM-DD" = tanggal kalender (tanpa zona); selain itu waktu ISO yang ditampilkan dalam WIB.
  const tanggalSaja = /^\d{4}-\d{2}-\d{2}$/.test(isoAtauTgl);
  const d = tanggalSaja ? new Date(`${isoAtauTgl}T00:00:00Z`) : new Date(isoAtauTgl);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: tanggalSaja ? "UTC" : "Asia/Jakarta" }).format(d);
}

export default function RapotView({ snapshot, ttdUrl }: { snapshot: Snapshot; ttdUrl: string | null }) {
  const s = snapshot;
  const persen = s.ringkas.total ? Math.round((s.ringkas.tercapai / s.ringkas.total) * 100) : 0;
  return (
    <article className="rounded-card bg-white p-5 text-ink sm:p-8">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-lilac pb-4">
        <div>
          <LogoTulisan className="h-14" />
          <p className="mt-1.5 text-xs font-semibold text-muted">Rapot Perkembangan Belajar</p>
        </div>
        <div className="sm:text-right">
          <p className="font-display text-base font-semibold">{s.periode.nama}</p>
          <p className="text-xs text-muted">
            {tglPanjang(s.periode.mulai)} – {tglPanjang(s.periode.selesai)}
          </p>
        </div>
      </header>

      <section className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <p className="text-xs font-semibold text-muted">Nama anak</p>
          <h2 className="font-display text-2xl font-semibold leading-tight text-violet">{s.siswa.nama}</h2>
          <p className="text-sm text-muted">{s.siswa.sesi}</p>
        </div>
        <div className="rounded-card bg-mint px-4 py-2.5 text-center">
          <p className="font-display text-2xl font-semibold text-ok">
            {s.ringkas.tercapai}
            <span className="text-base text-ok/70">/{s.ringkas.total}</span>
          </p>
          <p className="text-[11px] font-semibold text-ok">kemampuan tercapai ({persen}%)</p>
        </div>
      </section>

      <ol className="mt-5 divide-y divide-lilac/70 rounded-card border border-lilac">
        {s.indikator.map((n, i) => (
          <li key={n.id} className="flex items-start gap-3 px-3 py-2.5 sm:px-4">
            <span className="mt-0.5 w-5 shrink-0 text-right text-xs font-semibold text-muted">{i + 1}.</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{n.judul}</p>
              {n.rincian && <p className="text-xs leading-snug text-muted">{n.rincian}</p>}
              {n.kelompok && <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-violet/70">{n.kelompok}</p>}
            </div>
            <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${WARNA_NILAI[n.status]}`}>{LABEL_NILAI[n.status]}</span>
          </li>
        ))}
      </ol>

      <p className="mt-3 text-[11px] text-muted">
        Keterangan: <b className="text-ok">Tercapai</b> = sudah dikuasai · <b className="text-ink">Belum Tercapai</b> = masih berlatih ·{" "}
        <b>–</b> = belum diukur di periode ini.
      </p>

      <section className="mt-5 flex items-end justify-between gap-3 rounded-card bg-lilac-soft p-4">
        <div className="min-w-0 self-start">
          <p className="text-xs font-semibold text-muted">Catatan guru</p>
          <p className="mt-1 whitespace-pre-line break-words text-sm leading-relaxed">{s.catatan_guru || "–"}</p>
        </div>
        <Image src={MASKOT.catat.src} alt="" width={MASKOT.catat.lebar} height={MASKOT.catat.tinggi} unoptimized className="h-24 w-auto shrink-0 sm:h-28" />
      </section>

      <footer className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <p className="text-[11px] text-muted">
          Diterbitkan {tglPanjang(s.diterbitkan_pada)}
          {s.diperbarui_pada && <> · Diperbarui {tglPanjang(s.diperbarui_pada)}</>}
        </p>
        <div className="text-center">
          <p className="text-xs text-muted">Guru,</p>
          {ttdUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={ttdUrl} alt={`Tanda tangan ${s.guru}`} className="mx-auto h-16 w-auto max-w-[180px] object-contain" />
          ) : (
            <div className="h-16" />
          )}
          <p className="border-t border-ink/30 pt-1 text-sm font-semibold">{s.guru}</p>
        </div>
      </footer>
    </article>
  );
}
