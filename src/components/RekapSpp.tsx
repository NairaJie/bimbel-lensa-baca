"use client";

import { useEffect, useRef, useState } from "react";
import PilihBulan, { type TandaBulan } from "@/components/PilihBulan";
import TabPil from "@/components/TabPil";
import { inputIsi, kartu, pesanGalat } from "@/components/gayaAdmin";
import { formatRupiah } from "@/lib/konten";
import { BULAN_PALING_AWAL, bulanPalingAkhir, geserBulan, MAKS_BULAN_REKAP, namaBulan, rentangBulan } from "@/lib/spp";
import type { AnakRekap, DataRekapSpp, SelRekap } from "@/lib/sppStore";

// Rekap SPP satu tahun atau rentang bulan (UC-B09): centang = sudah bayar, silang = belum bayar, di ujungnya total yang sudah dibayar.
const singkat = (b: string) => new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(new Date(`${b}-01T00:00:00Z`));
const ringkas = (n: number) => (n === 0 ? "–" : new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n));
const dibayar = (a: AnakRekap) => Object.values(a.bulan).filter((s) => s.status === "lunas");
const jumlahkan = (d: { nominal: number }[]) => d.reduce((n, x) => n + x.nominal, 0);

type Jenis = "lunas" | "belum" | "menunggu" | "kosong";
const GAYA: Record<Jenis, { label: string; warna: string; gambar: React.ReactNode }> = {
  lunas: { label: "Sudah bayar", warna: "bg-mint text-ok", gambar: <path d="M4.5 10.5 8.3 14 15.5 6" /> },
  belum: { label: "Belum bayar", warna: "bg-pink text-[#b4235a]", gambar: <path d="m5.5 5.5 9 9m0-9-9 9" /> },
  menunggu: { label: "Perlu dicek", warna: "bg-lemon text-ink", gambar: <path d="M10 5v5.5l3.2 2" /> },
  kosong: { label: "Belum dicatat", warna: "bg-lilac-soft text-muted", gambar: null },
};

function Tanda({ jenis }: { jenis: Jenis }) {
  return (
    <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${GAYA[jenis].warna}`}>
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {GAYA[jenis].gambar}
      </svg>
    </span>
  );
}

export default function RekapSpp({
  sekarang,
  segar,
  tanda,
  cari,
  onCari,
  onPilih,
  onTidakSah,
}: {
  sekarang: string;
  segar: unknown; // berubah = data baru disimpan, rekap dimuat ulang
  tanda: (bulan: string) => TandaBulan | null;
  cari: string;
  onCari: (teks: string) => void;
  onPilih: (anak: AnakRekap, bulan: string, sel: SelRekap | undefined) => void;
  onTidakSah: () => void;
}) {
  const tidakSahRef = useRef(onTidakSah);
  useEffect(() => {
    tidakSahRef.current = onTidakSah;
  });
  const [mode, setMode] = useState<"tahun" | "rentang">("tahun");
  const [tahun, setTahun] = useState(Number(sekarang.slice(0, 4)));
  const [rentang, setRentang] = useState({ dari: geserBulan(sekarang, -5), sampai: sekarang });
  const [data, setData] = useState<DataRekapSpp | null>(null);
  const [galat, setGalat] = useState("");
  const { dari, sampai } = mode === "tahun" ? { dari: `${tahun}-01`, sampai: `${tahun}-12` } : rentang;

  useEffect(() => {
    let batal = false;
    fetch(`/api/admin/spp/rekap?dari=${dari}&sampai=${sampai}`, { cache: "no-store" })
      .then(async (res) => {
        if (batal) return;
        if (res.status === 401) return tidakSahRef.current();
        const d = (await res.json()) as DataRekapSpp & { error?: string };
        if (batal) return;
        if (!res.ok) return setGalat(d.error || "Gagal memuat rekap.");
        setGalat("");
        setData(d);
      })
      .catch(() => !batal && setGalat("Gagal terhubung ke server."));
    return () => {
      batal = true;
    };
  }, [dari, sampai, segar]);

  // Ujung yang lain ikut bergeser supaya rentangnya selalu sah.
  const ubahDari = (b: string) => {
    const maks = geserBulan(b, MAKS_BULAN_REKAP - 1);
    setRentang({ dari: b, sampai: rentang.sampai < b ? b : rentang.sampai > maks ? maks : rentang.sampai });
  };
  const ubahSampai = (b: string) => {
    const min = geserBulan(b, 1 - MAKS_BULAN_REKAP);
    setRentang({ sampai: b, dari: rentang.dari > b ? b : rentang.dari < min ? min : rentang.dari });
  };

  const bulan: string[] = [];
  if (data) for (let b = data.dari; b <= data.sampai; b = geserBulan(b, 1)) bulan.push(b);
  const lintasTahun = bulan.length > 0 && bulan[0].slice(0, 4) !== bulan[bulan.length - 1].slice(0, 4);
  const namaKolom = (b: string) => singkat(b) + (lintasTahun ? ` ${b.slice(2, 4)}` : "");
  const q = cari.trim().toLowerCase();
  const anak = (data?.anak ?? []).filter((a) => !q || `${a.namaAnak} ${a.namaOrtu ?? ""}`.toLowerCase().includes(q));
  const total = jumlahkan(anak.flatMap(dibayar));

  const sel = (a: AnakRekap, b: string) => {
    const s = a.bulan[b];
    const jenis: Jenis = s?.status ?? "kosong";
    const keterangan = `${a.namaAnak}, ${namaBulan(b)}: ${GAYA[jenis].label}${s?.telat ? ", telat" : ""}${s ? `, ${formatRupiah(s.nominal)}` : ""}`;
    // Anak tidak aktif tidak bisa dicatat lagi, jadi bulan kosongnya hanya tampilan.
    if (!s && !a.aktif) return <span title={keterangan}><Tanda jenis="kosong" /></span>;
    return (
      <button
        type="button"
        title={keterangan}
        aria-label={keterangan}
        onClick={() => onPilih(a, b, s)}
        className="cursor-pointer rounded-lg align-middle hover:ring-2 hover:ring-violet focus:outline-none focus-visible:ring-2 focus-visible:ring-violet"
      >
        <Tanda jenis={jenis} />
      </button>
    );
  };

  const panah =
    "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-xl font-semibold leading-none text-violet hover:bg-lemon hover:text-ink disabled:cursor-default disabled:opacity-30";

  return (
    <div className="space-y-4">
      {galat && <p className={pesanGalat} role="alert">{galat}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <TabPil
          label="Jangka waktu"
          latar="putih"
          nilai={mode}
          onPilih={setMode}
          opsi={[
            { id: "tahun", label: "Satu tahun" },
            { id: "rentang", label: "Pilih bulan" },
          ]}
        />
        {mode === "tahun" ? (
          <div className="flex w-fit items-center rounded-full bg-white p-1 shadow-card" role="group" aria-label="Tahun">
            <button type="button" className={panah} aria-label="Tahun sebelumnya" disabled={`${tahun}-01` <= BULAN_PALING_AWAL} onClick={() => setTahun(tahun - 1)}>
              ‹
            </button>
            <span className="min-w-16 text-center text-sm font-semibold text-ink" aria-live="polite">{tahun}</span>
            <button type="button" className={panah} aria-label="Tahun berikutnya" disabled={`${tahun}-12` >= bulanPalingAkhir()} onClick={() => setTahun(tahun + 1)}>
              ›
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
            <PilihBulan nilai={rentang.dari} sekarang={sekarang} tanda={tanda} onPilih={ubahDari} />
            sampai
            <PilihBulan nilai={rentang.sampai} sekarang={sekarang} tanda={tanda} onPilih={ubahSampai} />
          </div>
        )}
      </div>

      <section className={`${kartu} @container`}>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-muted">Total dibayar {data && rentangBulan(bulan)}</p>
            <p className="font-display text-2xl font-semibold text-ink">{formatRupiah(total)}</p>
          </div>
          <input
            type="search"
            aria-label="Cari anak"
            placeholder="Cari nama anak atau orang tua"
            value={cari}
            onChange={(e) => onCari(e.target.value)}
            className={`${inputIsi} !mt-0 sm:!w-72`}
          />
        </div>

        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-semibold text-muted" aria-label="Keterangan tanda">
          {(Object.keys(GAYA) as Jenis[]).map((j) => (
            <li key={j} className="flex items-center gap-1.5">
              <Tanda jenis={j} />
              {GAYA[j].label}
            </li>
          ))}
        </ul>

        {!data ? (
          <div
        role="status"
        aria-live="polite"
        className="mt-4 flex h-40 flex-col items-center justify-center gap-3 rounded-panel bg-lilac-soft text-sm font-semibold text-muted"
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-white border-t-violet" aria-hidden />
        <span>Memuat rekap SPP...</span>
      </div>
        ) : anak.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{q ? "Tidak ada anak yang cocok." : "Belum ada anak aktif."}</p>
        ) : (
          <>
            {/* Layar lebar: tabel. Nama dan total tetap terlihat saat bulannya digeser. */}
            <div className="mt-4 hidden overflow-x-auto @3xl:block">
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="text-xs font-semibold text-ink [&>th]:bg-lilac [&>th]:py-2.5">
                    <th className="sticky left-0 z-10 rounded-l-xl px-2.5 text-left">Anak</th>
                    {bulan.map((b) => (
                      <th key={b} className={`min-w-10 whitespace-nowrap px-0.5 text-center ${b === sekarang ? "text-violet underline underline-offset-4" : ""}`}>{namaKolom(b)}</th>
                    ))}
                    <th className="sticky right-0 z-10 whitespace-nowrap rounded-r-xl px-2.5 text-right">Total dibayar</th>
                  </tr>
                </thead>
                <tbody>
                  {anak.map((a) => (
                    <tr key={a.siswaId} className="[&>td]:border-b [&>td]:border-lilac [&>td]:bg-white">
                      <td className="sticky left-0 z-10 min-w-36 max-w-52 px-2.5 py-2">
                        <p className="font-semibold leading-snug text-ink">{a.namaAnak}</p>
                        <p className="text-xs text-muted">{a.aktif ? a.sesi || "Belum ada sesi" : "Tidak aktif"}</p>
                      </td>
                      {bulan.map((b) => (
                        <td key={b} className="px-0.5 py-2 text-center">{sel(a, b)}</td>
                      ))}
                      <td className="sticky right-0 z-10 whitespace-nowrap px-2.5 py-2 text-right">
                        <p className="font-semibold text-ink">{formatRupiah(jumlahkan(dibayar(a)))}</p>
                        <p className="text-xs text-muted">{dibayar(a).length} bulan</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="text-xs font-semibold text-ink [&>td]:bg-lilac-soft [&>td]:py-3">
                    <td className="sticky left-0 z-10 rounded-l-xl px-2.5">Total</td>
                    {bulan.map((b) => (
                      <td key={b} className="whitespace-nowrap px-0.5 text-center text-[11px]">
                        {ringkas(jumlahkan(anak.flatMap((a) => (a.bulan[b]?.status === "lunas" ? [a.bulan[b]] : []))))}
                      </td>
                    ))}
                    <td className="sticky right-0 z-10 whitespace-nowrap rounded-r-xl px-2.5 text-right">{formatRupiah(total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* HP: satu kartu per anak, bulannya berupa kotak-kotak. */}
            <ul className="mt-4 space-y-3 @3xl:hidden">
              {anak.map((a) => (
                <li key={a.siswaId} className="rounded-panel border border-lilac p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold leading-snug text-ink">{a.namaAnak}</p>
                      <p className="text-xs text-muted">{a.aktif ? a.sesi || "Belum ada sesi" : "Tidak aktif"}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-ink">{formatRupiah(jumlahkan(dibayar(a)))}</p>
                      <p className="text-xs text-muted">{dibayar(a).length} bulan dibayar</p>
                    </div>
                  </div>
                  <div className="mt-3 grid grid-cols-6 gap-y-2 @lg:grid-cols-12">
                    {bulan.map((b) => (
                      <div key={b} className="flex flex-col items-center gap-1 text-[11px] font-semibold text-muted">
                        <span aria-hidden>{namaKolom(b)}</span>
                        {sel(a, b)}
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
