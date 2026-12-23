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

const WARNA_KELOMPOK = [
  { aksen: "bg-violet", pil: "bg-lilac text-violet-dark", garis: "border-lilac" },
  { aksen: "bg-[#22a06b]", pil: "bg-mint text-ok", garis: "border-mint" },
  { aksen: "bg-[#d97706]", pil: "bg-lemon text-ink", garis: "border-lemon" },
  { aksen: "bg-[#c03974]", pil: "bg-pink text-[#9c2056]", garis: "border-pink" },
];

function tglPanjang(isoAtauTgl: string) {
  // "YYYY-MM-DD" = tanggal kalender (tanpa zona); selain itu waktu ISO yang ditampilkan dalam WIB.
  const tanggalSaja = /^\d{4}-\d{2}-\d{2}$/.test(isoAtauTgl);
  const d = tanggalSaja ? new Date(`${isoAtauTgl}T00:00:00Z`) : new Date(isoAtauTgl);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: tanggalSaja ? "UTC" : "Asia/Jakarta" }).format(d);
}

function inisialNama(nama: string): string {
  const kata = nama.trim().split(/\s+/);
  if (!kata[0]) return "?";
  return (kata.length > 1 ? `${kata[0][0]}${kata[1][0]}` : kata[0].slice(0, 2)).toUpperCase();
}

function IkonStatus({ status }: { status: StatusNilai }) {
  if (status === "tercapai") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M3 8.5l3.2 3.2L13 4.8" />
      </svg>
    );
  }
  if (status === "belum_tercapai") {
    return (
      <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
        <circle cx="8" cy="8" r="4.5" />
      </svg>
    );
  }
  return null;
}

export default function RapotView({ snapshot, ttdUrl }: { snapshot: Snapshot; ttdUrl: string | null }) {
  const s = snapshot;
  const total = s.ringkas.total;
  const persen = total ? Math.round((s.ringkas.tercapai / total) * 100) : 0;

  // Kelompokkan indikator berdasarkan `kelompok` sambil menjaga urutan aslinya.
  const perKelompok: { nama: string; items: { data: Snapshot["indikator"][number]; nomor: number }[] }[] = [];
  const indeksKelompok = new Map<string, number>();
  s.indikator.forEach((n, i) => {
    const nama = n.kelompok?.trim() || "Kemampuan Umum";
    const ada = indeksKelompok.get(nama);
    if (ada !== undefined) perKelompok[ada].items.push({ data: n, nomor: i + 1 });
    else {
      indeksKelompok.set(nama, perKelompok.length);
      perKelompok.push({ nama, items: [{ data: n, nomor: i + 1 }] });
    }
  });

  return (
    <article className="overflow-hidden rounded-card bg-white text-ink shadow-[0_14px_38px_-14px_rgb(43_35_80/0.18)]">
      {/* Header gradasi lembut */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#ede7ff] via-[#f6f3ff] to-[#fff9e6] px-5 pb-6 pt-6 sm:px-8 sm:pt-7">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-lemon/35 blur-2xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-28 w-28 rounded-full bg-pink/30 blur-2xl" aria-hidden />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <LogoTulisan className="h-12 sm:h-14" />
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-violet shadow-sm">
              Rapot Perkembangan Belajar
            </span>
          </div>
          <div className="rounded-2xl border border-lilac bg-white/90 px-4 py-2.5 shadow-sm sm:text-right">
            <p className="font-display text-base font-bold leading-tight text-ink">{s.periode.nama}</p>
            <p className="mt-0.5 text-xs font-medium text-muted">
              {tglPanjang(s.periode.mulai)} – {tglPanjang(s.periode.selesai)}
            </p>
          </div>
        </div>

        {/* Kartu profil siswa + ringkasan capaian */}
        <div className="relative mt-5 rounded-card border border-white/90 bg-white/95 p-4 shadow-[0_8px_24px_-12px_rgb(91_63_214/0.22)] sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3.5">
              <span
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet font-display text-lg font-bold text-white shadow-[0_4px_0_0_#3b2594] sm:h-14 sm:w-14 sm:text-xl"
                aria-hidden
              >
                {inisialNama(s.siswa.nama)}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Nama anak</p>
                <h2 className="truncate font-display text-xl font-bold leading-tight text-ink sm:text-2xl">{s.siswa.nama}</h2>
                <p className="mt-0.5 inline-flex items-center rounded-full bg-lilac-soft px-2.5 py-0.5 text-xs font-semibold text-violet-dark">
                  {s.siswa.sesi}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 rounded-2xl bg-mint/75 px-4 py-2.5">
              <div className="text-center">
                <p className="font-display text-2xl font-bold leading-none text-ok sm:text-3xl">
                  {s.ringkas.tercapai}
                  <span className="text-base font-semibold text-ok/65">/{total}</span>
                </p>
                <p className="mt-0.5 text-[11px] font-bold text-ok">Tercapai</p>
              </div>
              <div className="h-9 w-px bg-ok/20" aria-hidden />
              <div className="text-center">
                <p className="font-display text-xl font-bold leading-none text-ok sm:text-2xl">{persen}%</p>
                <p className="mt-0.5 text-[11px] font-semibold text-ok/85">Capaian</p>
              </div>
            </div>
          </div>

          {/* Progress bar + 3 ringkasan angka */}
          <div className="mt-4">
            <div className="h-3 overflow-hidden rounded-full bg-lilac-soft p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet to-[#22a06b] transition-all duration-500"
                style={{ width: `${persen}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-mint/55 px-2 py-2">
                <p className="font-display text-lg font-bold leading-none text-ok">{s.ringkas.tercapai}</p>
                <p className="mt-1 text-[11px] font-semibold text-ok">Tercapai</p>
              </div>
              <div className="rounded-xl bg-lemon/65 px-2 py-2">
                <p className="font-display text-lg font-bold leading-none text-ink">{s.ringkas.belum_tercapai}</p>
                <p className="mt-1 text-[11px] font-semibold text-ink">Berlatih</p>
              </div>
              <div className="rounded-xl bg-lilac-soft px-2 py-2">
                <p className="font-display text-lg font-bold leading-none text-muted">{s.ringkas.belum_dinilai}</p>
                <p className="mt-1 text-[11px] font-semibold text-muted">Belum Dinilai</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Daftar kemampuan dikelompokkan per aspek */}
      <div className="space-y-4 px-5 py-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-ink">Rincian Kemampuan</h3>
          <p className="text-[11px] font-medium text-muted">
            <b className="text-ok">Tercapai</b> = dikuasai · <b className="text-ink">Belum Tercapai</b> = masih berlatih · <b>–</b> = belum diukur
          </p>
        </div>

        <div className="space-y-3.5">
          {perKelompok.map((grup, idx) => {
            const tema = WARNA_KELOMPOK[idx % WARNA_KELOMPOK.length];
            const jmlTercapai = grup.items.filter((x) => x.data.status === "tercapai").length;
            const pctGrup = grup.items.length ? Math.round((jmlTercapai / grup.items.length) * 100) : 0;
            return (
              <section key={grup.nama} className={`overflow-hidden rounded-2xl border ${tema.garis} bg-white shadow-sm`}>
                <div className="flex items-center justify-between gap-3 bg-lilac-soft/65 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${tema.aksen}`} aria-hidden />
                    <h4 className="font-display text-sm font-bold text-ink">{grup.nama}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-white sm:block">
                      <div className={`h-full rounded-full ${tema.aksen}`} style={{ width: `${pctGrup}%` }} />
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${tema.pil}`}>
                      {jmlTercapai}/{grup.items.length}
                    </span>
                  </div>
                </div>
                <ol className="divide-y divide-lilac/60">
                  {grup.items.map(({ data: n, nomor }) => (
                    <li key={n.id} className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-lilac-soft/25">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-lilac-soft text-[11px] font-bold text-violet-dark">
                        {nomor}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold leading-snug text-ink">{n.judul}</p>
                        {n.rincian && <p className="mt-0.5 text-xs leading-relaxed text-muted">{n.rincian}</p>}
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow-[inset_0_0_0_1px_rgb(0_0_0/0.04)] ${WARNA_NILAI[n.status]}`}
                      >
                        <IkonStatus status={n.status} />
                        {LABEL_NILAI[n.status]}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            );
          })}
        </div>

        {/* Catatan guru */}
        <section className="relative overflow-hidden rounded-2xl border border-lilac bg-gradient-to-br from-[#f4f1fd] to-[#fffdf5] p-4 shadow-sm sm:p-5">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1 self-start">
              <p className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-violet shadow-sm">
                Catatan Guru
              </p>
              <blockquote className="mt-2.5 border-l-4 border-violet/45 pl-3.5 text-sm leading-relaxed text-ink">
                <p className="whitespace-pre-line break-words">{s.catatan_guru || "–"}</p>
              </blockquote>
            </div>
            <Image
              src={MASKOT.catat.src}
              alt="Gabi mencatat perkembangan belajar"
              width={MASKOT.catat.lebar}
              height={MASKOT.catat.tinggi}
              unoptimized
              className="-mb-4 h-24 w-auto shrink-0 sm:-mb-5 sm:h-32"
            />
          </div>
        </section>

        {/* Footer penerbitan & tanda tangan */}
        <footer className="flex flex-wrap items-end justify-between gap-4 border-t border-lilac/80 pt-5">
          <div className="space-y-1">
            <span className="inline-flex rounded-full bg-lilac-soft px-3 py-1 text-[11px] font-semibold text-muted">
              Diterbitkan {tglPanjang(s.diterbitkan_pada)}
            </span>
            {s.diperbarui_pada && (
              <p className="px-1 text-[11px] text-muted">Diperbarui {tglPanjang(s.diperbarui_pada)}</p>
            )}
          </div>
          <div className="min-w-[190px] rounded-2xl border border-lilac bg-lilac-soft/45 px-5 py-3 text-center">
            <p className="text-xs font-semibold text-muted">Guru pengajar,</p>
            {ttdUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={ttdUrl} alt={`Tanda tangan ${s.guru}`} className="mx-auto h-16 w-auto max-w-[180px] object-contain" />
            ) : (
              <div className="h-16" />
            )}
            <p className="border-t border-ink/25 pt-1.5 font-display text-sm font-bold text-ink">{s.guru}</p>
          </div>
        </footer>
      </div>
    </article>
  );
}
