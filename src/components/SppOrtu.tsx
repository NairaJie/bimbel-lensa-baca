"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import JumlahBulan from "@/components/JumlahBulan";
import TabPil from "@/components/TabPil";
import TombolIkon, { IkonUnduh, IkonWa } from "@/components/TombolIkon";
import { pesanGalat } from "@/components/gayaAdmin";
import { CentangGambar } from "@/components/CentangGambar";
import { kecilkanGambar } from "@/lib/kecilkanGambar";
import { formatRupiah } from "@/lib/konten";
import { unduhKwitansiSpp } from "@/lib/kwitansiSpp";
import { linkWaLembaga, pesanKabariSpp } from "@/lib/pesanWa";
import { LABEL_METODE, MAKS_BULAN_SEKALIGUS, METODE, type MetodeBayar, namaBulan, rentangBulan, type Tagihan, tglSpp } from "@/lib/spp";
import type { DataSppOrtu } from "@/lib/sppStore";

// Bagian SPP di beranda orang tua (UC-B): tagihan yang belum selesai, cara bayar, kirim bukti, dan riwayat.
const utama =
  "inline-flex cursor-pointer items-center gap-2 rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark disabled:cursor-default disabled:opacity-60";
const kedua = "cursor-pointer rounded-full bg-lilac-soft px-4 py-2.5 text-sm font-semibold text-ink hover:bg-lemon disabled:opacity-60";

function Chip({ t }: { t: Tagihan }) {
  const [label, warna] = t.telat
    ? ["Telat", "bg-pink text-[#b4235a]"]
    : t.status === "belum"
      ? ["Belum dibayar", "bg-lemon text-ink"]
      : t.status === "menunggu"
        ? ["Sedang dicek", "bg-lilac text-violet-dark"]
        : ["Lunas", "bg-mint text-ok"];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${warna}`}>
      {label === "Lunas" && <CentangGambar className="h-3.5 w-3.5" tebal={2.6} />}
      {label}
    </span>
  );
}

const BARU = "baru"; // pembayaran di muka, tagihannya belum dibuat
const jumlahkan = (d: { nominal: number }[]) => d.reduce((n, x) => n + x.nominal, 0);

function FormBayar({ t, kelompok, data, onTutup, onTerkirim, onUsang }: { t: Pick<Tagihan, "id" | "status" | "bulan" | "versi">; kelompok: Tagihan[]; data: DataSppOrtu; onTutup: () => void; onTerkirim: (d: DataSppOrtu) => void; onUsang: (pesan: string) => void }) {
  const router = useRouter();
  const [metode, setMetode] = useState<MetodeBayar>(data.rekening ? "transfer" : data.adaQris ? "qris" : "cash");
  const [bukti, setBukti] = useState<{ blob: Blob; url: string } | null>(null);
  const [jumlah, setJumlah] = useState(1);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [tersalin, setTersalin] = useState(false);

  useEffect(() => {
    const url = bukti?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [bukti]);

  async function pilihFoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setGalat("");
    try {
      const blob = await kecilkanGambar(file);
      setBukti({ blob, url: URL.createObjectURL(blob) });
    } catch (err) {
      setGalat(err instanceof Error ? err.message : "Gambar tidak bisa dibuka.");
    }
  }

  async function kirim(e: FormEvent) {
    e.preventDefault();
    if (!bukti) return setGalat("Pilih foto bukti pembayarannya dulu ya.");
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch(`/api/ortu/spp/${t.id}/bukti?metode=${metode}&versi=${t.versi}&bulan=${dibayar.map((x) => x.bulan).join(",")}`, {
        method: "PUT",
        headers: { "Content-Type": bukti.blob.type },
        body: bukti.blob,
      });
      if (res.status === 401) return router.replace("/masuk");
      const d = (await res.json().catch(() => ({}))) as DataSppOrtu & { error?: string };
      if (res.ok) return onTerkirim(d);
      if (res.status === 409) return onUsang(d.error || "Tagihan ini baru saja berubah.");
      setGalat(d.error || "Gagal mengirim. Coba lagi ya.");
    } catch {
      setGalat("Gagal terhubung ke server. Coba lagi ya.");
    } finally {
      setSibuk(false);
    }
  }

  // Mengganti bukti berlaku untuk bulan yang sama dengan kiriman sebelumnya; jumlah bulan hanya bisa dipilih di kiriman pertama.
  const ganti = t.status === "menunggu";
  const bebasBulan = t.id === BARU;
  const [bulanMulai, setBulanMulai] = useState(t.bulan);
  const awalIdx = Math.max(0, data.bisaDibayar.findIndex((x) => x.bulan === (bebasBulan ? bulanMulai : t.bulan)));
  const bisa = data.bisaDibayar.slice(awalIdx).slice(0, MAKS_BULAN_SEKALIGUS);
  const dibayar = ganti ? kelompok : bisa.slice(0, jumlah);
  const total = jumlahkan(dibayar);

  const pilihan = METODE.filter((m) => m === "cash" || (m === "transfer" ? data.rekening : data.adaQris));
  return (
    <form onSubmit={kirim} className="mt-4 space-y-4 rounded-card bg-paper p-4">
      {bebasBulan && data.bisaDibayar.length > 0 && (
        <label className="block text-sm font-semibold text-ink">
          Pilih bulan yang mau dibayar
          <select
            className="mt-1.5 w-full rounded-xl border border-lilac bg-white px-3 py-2.5 text-sm font-medium text-ink focus:border-violet focus:outline-none"
            value={bulanMulai}
            onChange={(e) => {
              setBulanMulai(e.target.value);
              setJumlah(1);
            }}
          >
            {data.bisaDibayar.map((b) => {
              const aktif = data.items.some((x) => x.bulan === b.bulan && x.status === "belum");
              return (
                <option key={b.bulan} value={b.bulan}>
                  {namaBulan(b.bulan)} ({aktif ? "Tagihan aktif" : "Bayar di muka"}) — {formatRupiah(b.nominal)}
                </option>
              );
            })}
          </select>
        </label>
      )}
      {!ganti && bisa.length > 1 && (
        <JumlahBulan jumlah={jumlah} maks={bisa.length} bulan={dibayar.map((x) => x.bulan)} total={jumlah > 1 ? total : null} onUbah={setJumlah} />
      )}
      <TabPil label="Cara bayar" penuh nilai={metode} onPilih={setMetode} opsi={pilihan.map((m) => ({ id: m, label: LABEL_METODE[m] }))} />

      {metode === "cash" && (
        <p className="text-sm leading-relaxed text-ink">
          Bayar langsung ke Miss Rina di bimbel sebesar <b>{formatRupiah(total)}</b>. Statusnya berubah jadi Lunas setelah dicatat, jadi tidak
          perlu mengirim bukti.
        </p>
      )}
      {metode === "transfer" && data.rekening && (
        <div className="text-sm text-ink">
          <p>
            Transfer <b>{formatRupiah(total)}</b> ke:
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-panel bg-white px-4 py-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-muted">{data.rekening.bank}</p>
              <p className="break-all font-display text-xl font-semibold text-ink">{data.rekening.nomor}</p>
              <p className="text-xs text-muted">a.n. {data.rekening.atasNama}</p>
            </div>
            <button
              type="button"
              className={kedua}
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(data.rekening!.nomor.replace(/\D/g, ""))
                  .then(() => setTersalin(true))
                  .catch(() => setGalat("Nomor tidak bisa disalin otomatis. Salin manual ya."));
              }}
            >
              {tersalin ? "Tersalin" : "Salin nomor"}
            </button>
          </div>
        </div>
      )}
      {metode === "qris" && (
        <div className="text-sm text-ink">
          <p>
            Pindai QRIS ini dan bayar <b>{formatRupiah(total)}</b>:
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element -- gambar pribadi dari API, tidak lewat optimasi */}
          <img src="/api/ortu/spp/qris" alt="Kode QRIS Lensa Baca" className="mx-auto mt-2 w-full max-w-64 rounded-panel bg-white p-2" />
          <p className="mt-2 text-center">
            <a href="/api/ortu/spp/qris" download="qris-lensa-baca.jpg" className="font-semibold text-violet underline underline-offset-2">
              Simpan gambar QRIS
            </a>
          </p>
        </div>
      )}

      {metode !== "cash" && (
        <div>
          <p className="text-sm font-semibold text-ink">Foto atau tangkapan layar bukti bayar</p>
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal */}
            {bukti && <img src={bukti.url} alt="Bukti yang dipilih" className="h-20 w-20 rounded-xl border border-lilac bg-white object-cover" />}
            <label className={`${kedua} focus-within:ring-2 focus-within:ring-violet`}>
              {bukti ? "Ganti foto" : "Pilih foto"}
              <input type="file" accept="image/*" className="sr-only" disabled={sibuk} onChange={pilihFoto} />
            </label>
          </div>
        </div>
      )}

      {galat && <p className={pesanGalat} role="alert">{galat}</p>}
      <div className="flex flex-wrap gap-2">
        {metode !== "cash" && (
          <button type="submit" disabled={sibuk || !bukti} className={utama}>
            {sibuk ? "Mengirim..." : "Kirim bukti bayar"}
          </button>
        )}
        <button type="button" disabled={sibuk} className={kedua} onClick={onTutup}>
          Tutup
        </button>
      </div>
    </form>
  );
}

type FilterDetailSpp = "semua" | "belum" | "lunas";

type BarisLedgerSpp = {
  kunci: string;
  deskripsi: string;
  subDeskripsi?: string | null;
  periode: string;
  tanggal: string;
  jatuhTempo: string;
  tagihan: string;
  pembayaran: string;
  tagihanMerah?: boolean;
  pembayaranHijau?: boolean;
  tag?: Tagihan;
};

function bangunLedgerSpp(items: Tagihan[]): BarisLedgerSpp[] {
  const urut = [...items].sort((a, b) => a.bulan.localeCompare(b.bulan));
  const baris: BarisLedgerSpp[] = [];
  for (const t of urut) {
    const labelBulan = namaBulan(t.bulan);
    baris.push({
      kunci: `${t.id}-tagihan`,
      deskripsi: `Tagihan SPP ${labelBulan}`,
      subDeskripsi: null,
      periode: labelBulan,
      tanggal: "–",
      jatuhTempo: tglSpp(t.jatuhTempo),
      tagihan: formatRupiah(t.nominal),
      pembayaran: "–",
      tagihanMerah: t.status === "belum",
      tag: t,
    });
    if (t.status === "lunas" && t.dibayarPada) {
      baris.push({
        kunci: `${t.id}-bayar`,
        deskripsi: `Pembayaran (${t.metode ? LABEL_METODE[t.metode] : "–"})`,
        periode: "",
        tanggal: tglSpp(t.dibayarPada),
        jatuhTempo: "",
        tagihan: "–",
        pembayaran: formatRupiah(t.nominal),
        pembayaranHijau: true,
      });
    } else if (t.status === "menunggu" && t.dibayarPada) {
      baris.push({
        kunci: `${t.id}-menunggu`,
        deskripsi: `Pembayaran (${t.metode ? LABEL_METODE[t.metode] : "–"}) · Menunggu verifikasi`,
        periode: "",
        tanggal: tglSpp(t.dibayarPada),
        jatuhTempo: "",
        tagihan: "–",
        pembayaran: formatRupiah(t.nominal),
      });
    }
  }
  return baris;
}

export default function SppOrtu({ data, onData, namaAnak }: { data: DataSppOrtu; onData: (d: DataSppOrtu) => void; namaAnak: string }) {
  const [buka, setBuka] = useState<string | null>(null);
  const [filterDetail, setFilterDetail] = useState<FilterDetailSpp>("semua");
  const [galat, setGalat] = useState("");
  const [unduhId, setUnduhId] = useState<string | null>(null);

  async function cetakKwitansi(t: Tagihan) {
    setUnduhId(t.id);
    setGalat("");
    try {
      const sekaligus = t.kelompok
        ? data.items.filter((x) => x.kelompok === t.kelompok).map(({ bulan, nominal }) => ({ bulan, nominal }))
        : [];
      await unduhKwitansiSpp({
        id: t.id,
        bulan: t.bulan,
        nominal: t.nominal,
        status: t.status,
        metode: t.metode,
        dibayarPada: t.dibayarPada,
        namaAnak,
        sekaligus,
      });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat kwitansi PDF. Coba lagi ya.");
    } finally {
      setUnduhId(null);
    }
  }

  // Yang paling lama didahulukan, supaya tunggakan terlihat lebih dulu. Bulan yang dibayar sekaligus tampil jadi satu.
  const terbuka = data.items
    .filter((t) => t.status === "belum" || t.status === "menunggu")
    .reverse()
    .reduce<Tagihan[][]>((hasil, t) => {
      const sama = t.kelompok ? hasil.find((k) => k[0].kelompok === t.kelompok) : undefined;
      if (sama) sama.push(t);
      else hasil.push([t]);
      return hasil;
    }, []);
  const riwayat = data.items.filter((t) => t.status === "lunas");

  const itemTersaring =
    filterDetail === "semua"
      ? data.items
      : filterDetail === "belum"
        ? data.items.filter((t) => t.status === "belum" || t.status === "menunggu")
        : riwayat;
  const ledger = bangunLedgerSpp(itemTersaring);

  // Utamakan bulan depan yang belum punya tagihan terbuka agar langsung terasa "bayar di luar bulan".
  const muka = data.berjalan
    ? (data.bisaDibayar.find((b) => !data.items.some((x) => x.bulan === b.bulan && (x.status === "belum" || x.status === "menunggu"))) ??
      data.bisaDibayar.find((b) => !data.items.some((x) => x.bulan === b.bulan && x.status === "menunggu")))
    : undefined;

  const terkirim = (d: DataSppOrtu) => {
    onData(d);
    setBuka(null);
  };
  const usang = (pesan: string) => {
    setGalat(pesan);
    setBuka(null);
    void fetch("/api/ortu/spp", { cache: "no-store" })
      .then(async (r) => r.ok && onData((await r.json()) as DataSppOrtu))
      .catch(() => { });
  };

  return (
    <div className="space-y-5">
      <section id="spp" className="lapis scroll-mt-6 rounded-card bg-white p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-ink">Tagihan SPP</h2>
        {galat && <p className={`${pesanGalat} mt-3`} role="alert">{galat}</p>}

        {terbuka.length === 0 && (
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {riwayat[0] ? `SPP ${namaBulan(riwayat[0].bulan)} sudah selesai. Terima kasih ya!` : "Belum ada tagihan SPP."}
          </p>
        )}

        <ul className="divide-y divide-lilac/70">
          {terbuka.map((k) => {
            const t = k[0];
            return (
              <li key={t.id} className="py-4 first:pt-3 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-ink">{rentangBulan(k.map((x) => x.bulan))}</p>
                    <p className={`font-display text-3xl font-semibold leading-tight ${t.status === "belum" ? "text-[#b4235a]" : "text-violet"}`}>
                      {formatRupiah(jumlahkan(k))}
                    </p>
                    {k.length === 1 && (
                      <p className={`mt-1 text-sm ${t.telat ? "font-semibold text-[#b4235a]" : "text-muted"}`}>
                        Jatuh tempo {tglSpp(t.jatuhTempo)}
                        {t.telat && `, lewat ${-t.sisaHari} hari`}
                        {t.status === "belum" && !t.telat && (t.sisaHari === 0 ? ", hari ini" : `, ${t.sisaHari} hari lagi`)}
                      </p>
                    )}
                  </div>
                  <Chip t={t} />
                </div>

                {t.status === "belum" && t.alasan && (
                  <p className="mt-3 break-words rounded-panel bg-lemon/60 px-3 py-2 text-sm text-ink">
                    <b>Pesan dari Miss Rina:</b> {t.alasan}
                  </p>
                )}
                {t.status === "menunggu" && buka !== t.id && (
                  <p className="mt-3 text-sm leading-relaxed text-ink">
                    Bukti {t.metode && LABEL_METODE[t.metode]} sudah terkirim dan sedang dicek. Kabari Miss Rina supaya cepat dicek ya.
                  </p>
                )}

                {buka === t.id ? (
                  <FormBayar
                    key={t.versi}
                    t={t}
                    kelompok={k}
                    data={data}
                    onTutup={() => setBuka(null)}
                    onTerkirim={terkirim}
                    onUsang={usang}
                  />
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {t.status === "menunggu" && t.metode && (
                      <a
                        href={linkWaLembaga(pesanKabariSpp({ namaAnak, bulan: rentangBulan(k.map((x) => x.bulan)), metode: LABEL_METODE[t.metode] }))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={utama}
                      >
                        <IkonWa />
                        Kabari Miss Rina
                      </a>
                    )}
                    <button
                      type="button"
                      className={t.status === "belum" ? utama : kedua}
                      onClick={() => {
                        setGalat("");
                        setBuka(t.id);
                      }}
                    >
                      {t.status === "belum" ? "Bayar SPP" : "Ganti bukti"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        {muka &&
          (buka === BARU ? (
            <div className="mt-5 border-t border-lilac/80 pt-4">
              <p className="text-sm font-bold text-ink">Bayar SPP di luar bulan aktif</p>
              <p className="mt-0.5 text-xs text-muted">Pilih bulan depan atau beberapa bulan sekaligus, lalu kirim bukti pembayaran.</p>
              <FormBayar
                t={{ id: BARU, status: "belum", bulan: muka.bulan, versi: 0 }}
                kelompok={[]}
                data={data}
                onTutup={() => setBuka(null)}
                onTerkirim={terkirim}
                onUsang={usang}
              />
            </div>
          ) : (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lilac bg-lilac-soft/55 p-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">Ingin bayar SPP untuk bulan lain?</p>
                <p className="text-xs text-muted">Kamu bisa bayar lebih awal untuk bulan depan atau beberapa bulan sekaligus.</p>
              </div>
              <button
                type="button"
                className={`${kedua} shrink-0 !bg-white shadow-sm`}
                onClick={() => {
                  setGalat("");
                  setBuka(BARU);
                }}
              >
                Bayar bulan lain
              </button>
            </div>
          ))}
      </section>

      <section className="lapis rounded-card bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Detail Tagihan & Riwayat Pembayaran</h2>
          {data.items.length > 0 && (
            <TabPil
              label="Filter riwayat SPP"
              nilai={filterDetail}
              onPilih={setFilterDetail}
              opsi={[
                { id: "semua", label: `Semua (${data.items.length})` },
                { id: "belum", label: `Belum Lunas (${terbuka.length})` },
                { id: "lunas", label: `Lunas (${riwayat.length})` },
              ]}
            />
          )}
        </div>

        {ledger.length === 0 ? (
          <p className="mt-4 rounded-panel bg-lilac-soft p-5 text-center text-sm text-muted">
            {data.items.length === 0 ? "Belum ada riwayat tagihan maupun pembayaran SPP." : "Tidak ada data pada filter yang dipilih."}
          </p>
        ) : (
          <>
            {/* Tampilan Mobile */}
            <ul className="mt-4 space-y-3 md:hidden">
              {[...itemTersaring]
                .sort((a, b) => a.bulan.localeCompare(b.bulan))
                .map((t) => (
                  <li key={t.id} className="rounded-card bg-lilac-soft/60 p-3.5 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-ink">Tagihan SPP {namaBulan(t.bulan)}</p>
                        <p className="text-xs text-muted">Jatuh tempo {tglSpp(t.jatuhTempo)}</p>
                      </div>
                      <Chip t={t} />
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-white px-3 py-2 text-xs">
                      <div>
                        <span className="block text-[11px] text-muted">Tagihan</span>
                        <span className={`font-semibold ${t.status === "belum" ? "text-[#b4235a]" : "text-ink"}`}>
                          {formatRupiah(t.nominal)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-muted">Pembayaran</span>
                        <span className={`font-semibold ${t.status === "lunas" ? "text-ok" : "text-muted"}`}>
                          {t.status === "lunas" ? formatRupiah(t.nominal) : "–"}
                        </span>
                      </div>
                    </div>
                    {t.status === "lunas" && t.dibayarPada && (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted">
                          Dibayar {tglSpp(t.dibayarPada)} via {t.metode ? LABEL_METODE[t.metode] : "-"}
                        </p>
                        <button
                          type="button"
                          disabled={unduhId === t.id}
                          onClick={() => void cetakKwitansi(t)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-violet shadow-sm hover:bg-lemon hover:text-ink disabled:opacity-60"
                        >
                          <IkonUnduh />
                          {unduhId === t.id ? "Menyiapkan..." : "Kwitansi"}
                        </button>
                      </div>
                    )}
                    {t.alasan && <p className="mt-1 text-xs text-muted">Catatan: {t.alasan}</p>}
                  </li>
                ))}
            </ul>

            {/* Tampilan Desktop: tabel detail tagihan & pembayaran */}
            <div className="mt-4 hidden overflow-x-auto rounded-panel bg-lilac-soft/50 md:block">
              <table className="w-full min-w-[46rem] border-separate border-spacing-0 text-left text-sm">
                <caption className="sr-only">Tabel detail tagihan dan riwayat pembayaran SPP</caption>
                <thead>
                  <tr className="text-xs font-semibold uppercase tracking-wide text-muted">
                    <th scope="col" className="w-12 px-4 py-3">No</th>
                    <th scope="col" className="px-4 py-3">Deskripsi</th>
                    <th scope="col" className="px-4 py-3">Periode</th>
                    <th scope="col" className="px-4 py-3">Tanggal Bayar</th>
                    <th scope="col" className="px-4 py-3">Jatuh Tempo</th>
                    <th scope="col" className="px-4 py-3 text-right">Tagihan</th>
                    <th scope="col" className="px-4 py-3 text-right">Pembayaran</th>
                    <th scope="col" className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ledger.map((row, idx) => {
                    const sel = "border-t border-lilac px-4 py-3 align-middle";
                    return (
                      <tr key={row.kunci} className="bg-white hover:bg-lemon/15">
                        <td className={`${sel} text-xs font-semibold text-muted`}>{idx + 1}</td>
                        <td className={sel}>
                          <p className="font-semibold text-ink">{row.deskripsi}</p>
                          {row.subDeskripsi && <p className="text-xs text-muted">{row.subDeskripsi}</p>}
                        </td>
                        <td className={`${sel} text-xs text-ink`}>{row.periode}</td>
                        <td className={`${sel} text-xs text-muted`}>{row.tanggal}</td>
                        <td className={`${sel} text-xs text-muted`}>{row.jatuhTempo}</td>
                        <td className={`${sel} text-right font-semibold ${row.tagihanMerah ? "text-[#b4235a]" : "text-ink"}`}>
                          {row.tagihan}
                        </td>
                        <td className={`${sel} text-right font-semibold ${row.pembayaranHijau ? "text-ok" : "text-muted"}`}>
                          {row.pembayaran}
                        </td>
                        <td className={`${sel} text-right`}>
                          {row.tag ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Chip t={row.tag} />
                              {row.tag.status === "lunas" && (
                                <TombolIkon
                                  label="Unduh kwitansi PDF"
                                  warna="lembut"
                                  disabled={unduhId === row.tag.id}
                                  onClick={() => void cetakKwitansi(row.tag!)}
                                >
                                  <IkonUnduh />
                                </TombolIkon>
                              )}
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
