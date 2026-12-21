"use client";

import type { ReactNode } from "react";
import type { AbsensiHariIni, SesiHariIni } from "@/lib/absensiStore";
import type { KonsultasiTerjadwal } from "@/lib/konsultasiStore";
import { formatRupiah } from "@/lib/konten";
import type { MenuAdmin } from "@/lib/menuAdmin";
import type { RingkasanRapot } from "@/lib/ringkasanStore";
import { namaBulan } from "@/lib/spp";
import type { RingkasSpp } from "@/lib/sppStore";
import type { StatusPendaftar } from "@/lib/statusPendaftar";

// Beranda dasbor (revisi 21 Des 2026): angka kondisi tiap menu di atas, lalu apa yang perlu dikerjakan hari ini.
// Semua blok bisa diklik menuju menunya. Data SPP hanya untuk Master; absensi dan konsultasi guru hanya kelasnya.

export type DataBeranda = {
  ringkasan: RingkasanRapot | null;
  absensi: AbsensiHariIni | null;
  konsultasi: KonsultasiTerjadwal[] | null;
  spp: RingkasSpp | undefined; // undefined = masih dimuat, null = Pengaturan SPP belum disimpan
  konsultasiMenunggu: number;
  sppMenunggu: number;
};

type Buka = (menu: MenuAdmin, tab?: "menunggu" | "daftar_tunggu") => void;

function tglHari(t: string) {
  const [y, m, d] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

function Kartu({ judul, children, onClick }: { judul: ReactNode; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="lapis flex h-full min-w-0 cursor-pointer flex-col rounded-card bg-white p-3.5 text-left transition-colors hover:bg-lilac-soft sm:p-5"
    >
      <span title={typeof judul === "string" ? judul : undefined} className="truncate text-[11px] font-medium text-muted sm:text-[13px]">
        {judul}
      </span>
      {children}
    </button>
  );
}

function Angka({ nilai, tambahan, rupiah = false }: { nilai: ReactNode; tambahan?: ReactNode; rupiah?: boolean }) {
  return (
    <span
      className={`mt-2 font-display font-semibold leading-none text-ink ${
        rupiah ? "whitespace-nowrap text-xl sm:text-3xl" : "text-xl sm:text-3xl"
      }`}
    >
      {nilai}
      {tambahan && <span className="text-xs font-medium text-muted sm:text-base"> {tambahan}</span>}
    </span>
  );
}

function Bilah({ persen }: { persen: number }) {
  return (
    <span className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-lilac sm:mt-3" aria-hidden>
      <span className="block h-full rounded-full bg-violet" style={{ width: `${Math.min(100, Math.max(0, persen))}%` }} />
    </span>
  );
}

function Ket({ children }: { children: ReactNode }) {
  return <span className="mt-1.5 text-[11px] leading-snug text-muted sm:mt-2 sm:text-xs">{children}</span>;
}

function Panel({ judul, aksi, children }: { judul: string; aksi?: ReactNode; children: ReactNode }) {
  return (
    <section className="lapis min-w-0 rounded-card bg-white p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink sm:text-[15px]">{judul}</h2>
        {aksi}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function TautanKecil({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer text-xs font-semibold text-violet hover:underline">
      {children}
    </button>
  );
}

// Angka besar di kartu: "Rp 250 rb", "Rp 21,25 jt". Angka lengkap tetap di keterangan.
const rupiahRingkas = (n: number) =>
  `Rp ${new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 2 }).format(n)}`;

const sesiSelesai = (s: SesiHariIni) => s.jumlahAnak > 0 && s.tercatat >= s.jumlahAnak;

export default function BerandaAdmin({
  admin,
  data,
  hitungStatus,
  kursiUntukTunggu,
  sisaSlot,
  onBuka,
}: {
  admin: boolean;
  data: DataBeranda;
  hitungStatus: Record<StatusPendaftar, number>;
  kursiUntukTunggu: number; // jumlah sesi yang punya kursi longgar dan anak di daftar tunggu
  sisaSlot: number;
  onBuka: Buka;
}) {
  const { ringkasan: r, absensi, konsultasi, spp } = data;
  const p = r?.periode ?? null;
  const totalRapot = p ? p.belumDimulai + p.draf + p.terbit + p.dilewati : 0;

  const sesiTertinggal = absensi?.hariKerja ? absensi.sesi.filter((s) => s.sudahMulai && !sesiSelesai(s)) : [];

  // Daftar tugas: hanya yang angkanya lebih dari nol, urut dari yang paling mendesak.
  const tugas: { id: string; teks: ReactNode; menu: MenuAdmin; tab?: "menunggu" | "daftar_tunggu" }[] = [];
  if (sesiTertinggal.length > 0)
    tugas.push({ id: "absen", teks: <><b>{sesiTertinggal.length} sesi</b> hari ini belum selesai diabsen</>, menu: "absensi" });
  if (data.konsultasiMenunggu > 0)
    tugas.push({ id: "kons", teks: <><b>{data.konsultasiMenunggu}</b> pengajuan konsultasi perlu dijawab</>, menu: "konsultasi" });
  if (admin && data.sppMenunggu > 0)
    tugas.push({ id: "bukti", teks: <><b>{data.sppMenunggu}</b> bukti pembayaran SPP perlu dicek</>, menu: "spp" });
  if (hitungStatus.menunggu > 0)
    tugas.push({ id: "test", teks: <><b>{hitungStatus.menunggu}</b> pendaftar menunggu konfirmasi test</>, menu: "pendaftaran", tab: "menunggu" });
  if (kursiUntukTunggu > 0)
    tugas.push({
      id: "kursi",
      teks: <><b>{kursiUntukTunggu} sesi</b> punya kursi kosong untuk anak di daftar tunggu</>,
      menu: "pendaftaran",
      tab: "daftar_tunggu",
    });
  if (admin && spp && spp.telat > 0)
    tugas.push({ id: "telat", teks: <><b>{spp.telat}</b> tagihan SPP {namaBulan(spp.bulan)} telat</>, menu: "spp" });
  if (p && !p.ditutup && p.sisaHari <= 14 && p.belumDimulai + p.draf > 0)
    tugas.push({
      id: "rapot",
      teks: <><b>{p.belumDimulai + p.draf}</b> rapot belum terbit, periode berakhir {p.sisaHari <= 0 ? "hari ini atau sudah lewat" : `${p.sisaHari} hari lagi`}</>,
      menu: "penilaian",
    });
  if (p && p.belumDikabari > 0)
    tugas.push({ id: "wa", teks: <><b>{p.belumDikabari}</b> rapot terbit belum dikabari lewat WhatsApp</>, menu: "penilaian" });
  if (r && r.kelulusan.tanpaSertifikat > 0)
    tugas.push({ id: "serti", teks: <><b>{r.kelulusan.tanpaSertifikat}</b> alumni belum mendapat sertifikat</>, menu: "kelulusan" });

  // Absensi hari ini dikelompokkan per jam, satu chip per pengajar.
  const perJam = new Map<string, SesiHariIni[]>();
  for (const s of absensi?.sesi ?? []) perJam.set(s.mulai, [...(perJam.get(s.mulai) ?? []), s]);
  const total = (absensi?.sesi ?? []).reduce(
    (a, s) => ({ hadir: a.hadir + s.hadir, izin: a.izin + s.izin, tidak: a.tidak + s.tidakHadir }),
    { hadir: 0, izin: 0, tidak: 0 },
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Angka kondisi tiap menu, paling atas (revisi user 21 Des) */}
      <div className={`grid grid-cols-2 gap-2.5 sm:gap-4 ${admin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        <Kartu judul="Siswa aktif" onClick={() => onBuka("siswa")}>
          <Angka nilai={r ? r.siswa.aktif : "–"} />
          <Ket>
            Sisa {sisaSlot} kursi{r && r.siswa.nonaktif > 0 ? ` · ${r.siswa.nonaktif} nonaktif` : ""}
          </Ket>
        </Kartu>

        {admin && (
          <Kartu judul={spp ? `SPP ${namaBulan(spp.bulan)}` : "Pembayaran SPP"} onClick={() => onBuka(spp ? "spp" : "atur-spp")}>
            {spp ? (
              <>
                <Angka nilai={rupiahRingkas(spp.terkumpul)} rupiah />
                <Bilah persen={(spp.terkumpul / (spp.ditagih || 1)) * 100} />
                <Ket>
                  <span className="hidden sm:inline">{formatRupiah(spp.terkumpul)} </span>dari {formatRupiah(spp.ditagih)}
                  {spp.telat > 0 ? ` · ${spp.telat} telat` : ""}
                  {spp.belumDicatat > 0 ? ` · ${spp.belumDicatat} belum dicatat` : ""}
                </Ket>
              </>
            ) : (
              <>
                <Angka nilai="–" />
                <Ket>{spp === undefined ? "Memuat..." : "Pengaturan SPP belum disimpan."}</Ket>
              </>
            )}
          </Kartu>
        )}

        <Kartu judul={p ? `Rapot ${p.nama}` : "Rapot"} onClick={() => onBuka("penilaian")}>
          {p ? (
            <>
              <Angka nilai={p.terbit} tambahan={`/ ${totalRapot} terbit`} />
              <Bilah persen={totalRapot ? ((p.terbit + p.dilewati) / totalRapot) * 100 : 0} />
              <Ket>
                {p.ditutup
                  ? "Periode sudah ditutup."
                  : p.sisaHari >= 0
                    ? `Berakhir ${p.sisaHari === 0 ? "hari ini" : `${p.sisaHari} hari lagi`} · ${p.draf} draf`
                    : "Sudah lewat, belum ditutup."}
              </Ket>
            </>
          ) : (
            <>
              <Angka nilai="–" />
              <Ket>{r ? "Belum ada periode rapot." : "Memuat..."}</Ket>
            </>
          )}
        </Kartu>

        <Kartu judul="Pendaftaran" onClick={() => onBuka("pendaftaran", hitungStatus.menunggu > 0 ? "menunggu" : undefined)}>
          <Angka nilai={hitungStatus.menunggu + hitungStatus.daftar_tunggu} tambahan="perlu diproses" />
          <Ket>
            {hitungStatus.menunggu} menunggu test · {hitungStatus.daftar_tunggu} daftar tunggu
          </Ket>
        </Kartu>
      </div>

      {/* 2. Perlu tindakan */}
      <Panel judul="Perlu tindakan" aksi={r && absensi && tugas.length > 0 ? <span className="text-xs text-muted">{tugas.length} hal</span> : undefined}>
        {!r || !absensi ? (
          <div className="h-16 animate-pulse rounded-panel bg-lilac-soft" aria-label="Memuat" />
        ) : tugas.length === 0 ? (
          <p className="rounded-panel border border-dashed border-garis px-4 py-5 text-center text-[13px] text-muted sm:text-sm">
            Semua beres. Tidak ada yang perlu ditindaklanjuti saat ini.
          </p>
        ) : (
          <ul className="divide-y divide-garis overflow-hidden rounded-panel border border-garis">
            {tugas.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onBuka(t.menu, t.tab)}
                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-left text-[13px] leading-snug text-ink hover:bg-lilac-soft sm:px-3.5 sm:text-sm [&_b]:font-semibold [&_b]:text-violet"
                >
                  <span className="min-w-0">{t.teks}</span>
                  <span className="shrink-0 text-xs font-semibold text-muted"><span className="hidden sm:inline">Buka </span>›</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      {/* 3. Hari ini dan minggu ini */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Panel judul="Absensi hari ini" aksi={<TautanKecil onClick={() => onBuka("absensi")}>Buka absensi ›</TautanKecil>}>
          {!absensi ? (
            <div className="h-24 animate-pulse rounded-panel bg-lilac-soft" aria-label="Memuat" />
          ) : !absensi.hariKerja ? (
            <p className="rounded-panel border border-dashed border-garis px-4 py-5 text-center text-[13px] text-muted sm:text-sm">
              Hari ini bukan hari belajar (Senin–Jumat).
            </p>
          ) : absensi.sesi.length === 0 ? (
            <p className="rounded-panel border border-dashed border-garis px-4 py-5 text-center text-[13px] text-muted sm:text-sm">
              Belum ada anak aktif di sesi mana pun.
            </p>
          ) : (
            <>
              <ul className="divide-y divide-garis overflow-hidden rounded-panel border border-garis">
                {[...perJam.entries()].map(([jam, daftar]) => (
                  <li key={jam} className="flex flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3 sm:px-3.5">
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums text-ink sm:w-24 sm:text-sm">
                      {daftar[0].mulai}–{daftar[0].selesai}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-wrap gap-1.5">
                      {daftar.map((s) => {
                        const selesai = sesiSelesai(s);
                        return (
                          <span
                            key={s.sesiId}
                            title={`${s.pengajar} · ${s.kelas}: ${s.tercatat} dari ${s.jumlahAnak} anak tercatat`}
                            className={`rounded-full px-2 py-0.5 text-[11px] font-medium sm:px-2.5 sm:text-xs ${
                              selesai
                                ? "bg-mint text-ok"
                                : s.sudahMulai
                                  ? "bg-sorot text-violet"
                                  : "border border-garis text-muted"
                            }`}
                          >
                            {s.pengajar}{" "}
                            {selesai ? `✓ ${s.hadir} hadir` : s.sudahMulai ? `${s.tercatat}/${s.jumlahAnak} diabsen` : `${s.jumlahAnak} anak`}
                          </span>
                        );
                      })}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2.5 text-[11px] text-muted sm:text-xs">
                Hari ini: {total.hadir} hadir · {total.izin} izin · {total.tidak} tidak hadir.{" "}
                <span className="text-muted/80">Hijau = selesai, ungu = sudah mulai tapi belum lengkap.</span>
              </p>
            </>
          )}
        </Panel>

        <Panel judul="Konsultasi 7 hari ke depan" aksi={<TautanKecil onClick={() => onBuka("konsultasi")}>Buka konsultasi ›</TautanKecil>}>
          {!konsultasi ? (
            <div className="h-24 animate-pulse rounded-panel bg-lilac-soft" aria-label="Memuat" />
          ) : konsultasi.length === 0 ? (
            <p className="rounded-panel border border-dashed border-garis px-4 py-5 text-center text-[13px] text-muted sm:text-sm">
              Belum ada konsultasi terjadwal.
            </p>
          ) : (
            <ul className="divide-y divide-garis overflow-hidden rounded-panel border border-garis">
              {konsultasi.map((k) => (
                <li key={k.id} className="px-3 py-2.5 sm:px-3.5">
                  <p className="flex items-baseline justify-between gap-2 text-[13px] sm:text-sm">
                    <span className="truncate font-semibold text-ink">{k.namaAnak}</span>
                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-violet sm:text-xs">
                      {tglHari(k.tanggal)} · {k.jam}
                    </span>
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-muted sm:text-xs">
                    {k.pengajar} · {k.topik}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
