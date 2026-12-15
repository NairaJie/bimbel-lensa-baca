"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useEffect, useState } from "react";
import JumlahBulan from "@/components/JumlahBulan";
import TabPil from "@/components/TabPil";
import { IkonWa } from "@/components/TombolIkon";
import { pesanGalat } from "@/components/gayaAdmin";
import { kecilkanGambar } from "@/lib/kecilkanGambar";
import { formatRupiah } from "@/lib/konten";
import { linkWaLembaga, pesanKabariSpp } from "@/lib/pesanWa";
import { LABEL_METODE, MAKS_BULAN_SEKALIGUS, METODE, type MetodeBayar, namaBulan, rentangBulan, type Tagihan, tglSpp } from "@/lib/spp";
import type { DataSppOrtu } from "@/lib/sppStore";

// Bagian SPP di beranda orang tua (UC-B): tagihan yang belum selesai, cara bayar, kirim bukti, dan riwayat.
const utama =
  "chunky inline-flex cursor-pointer items-center gap-2 rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:cursor-default disabled:opacity-60";
const kedua = "cursor-pointer rounded-full bg-lilac-soft px-4 py-2.5 text-sm font-bold text-ink hover:bg-lemon disabled:opacity-60";

function Chip({ t }: { t: Tagihan }) {
  const [label, warna] = t.telat
    ? ["Telat", "bg-pink text-[#b4235a]"]
    : t.status === "belum"
      ? ["Belum dibayar", "bg-lemon text-ink"]
      : t.status === "menunggu"
        ? ["Sedang dicek", "bg-lilac text-violet-dark"]
        : t.status === "lunas"
          ? ["Lunas", "bg-mint text-ok"]
          : ["Dibebaskan", "bg-lilac text-muted"];
  return <span className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${warna}`}>{label}</span>;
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
  const bisa = data.bisaDibayar.slice(Math.max(0, data.bisaDibayar.findIndex((x) => x.bulan === t.bulan))).slice(0, MAKS_BULAN_SEKALIGUS);
  const dibayar = ganti ? kelompok : bisa.slice(0, jumlah);
  const total = jumlahkan(dibayar);

  const pilihan = METODE.filter((m) => m === "cash" || (m === "transfer" ? data.rekening : data.adaQris));
  return (
    <form onSubmit={kirim} className="mt-4 space-y-4 rounded-2xl bg-paper p-4">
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
              <p className="text-xs font-bold text-muted">{data.rekening.bank}</p>
              <p className="break-all font-display text-xl font-bold text-ink">{data.rekening.nomor}</p>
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
            <a href="/api/ortu/spp/qris" download="qris-lensa-baca.jpg" className="font-bold text-violet underline underline-offset-2">
              Simpan gambar QRIS
            </a>
          </p>
        </div>
      )}

      {metode !== "cash" && (
        <div>
          <p className="text-sm font-bold text-ink">Foto atau tangkapan layar bukti bayar</p>
          <div className="mt-2 flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal */}
            {bukti && <img src={bukti.url} alt="Bukti yang dipilih" className="h-20 w-20 rounded-xl border border-lilac bg-white object-cover" />}
            <label className={`${kedua} !bg-white focus-within:ring-2 focus-within:ring-violet`}>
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

export default function SppOrtu({ awal, namaAnak }: { awal: DataSppOrtu; namaAnak: string }) {
  const router = useRouter();
  const [data, setData] = useState(awal);
  const [buka, setBuka] = useState<string | null>(null);
  const [galat, setGalat] = useState("");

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
  const riwayat = data.items.filter((t) => t.status === "lunas" || t.status === "bebas");

  // Tidak ada tagihan yang belum selesai, tapi orang tua boleh membayar bulan depan lebih awal.
  const muka = data.berjalan && terbuka.length === 0 ? data.bisaDibayar[0] : undefined;

  const terkirim = (d: DataSppOrtu) => {
    setData(d);
    setBuka(null);
    router.refresh(); // banner pengingat di atas halaman ikut diperbarui
  };
  const usang = (pesan: string) => {
    setGalat(pesan);
    setBuka(null);
    void fetch("/api/ortu/spp", { cache: "no-store" })
      .then(async (r) => r.ok && setData((await r.json()) as DataSppOrtu))
      .catch(() => {});
  };

  return (
    <section id="spp" className="lapis scroll-mt-6 rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
      <h2 className="font-display text-2xl font-bold text-ink">Pembayaran SPP</h2>
      {galat && <p className={`${pesanGalat} mt-3`} role="alert">{galat}</p>}

      {terbuka.length === 0 && (
        <p className="mt-2 text-sm leading-relaxed text-muted">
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
                  <p className="text-sm font-bold text-ink">{rentangBulan(k.map((x) => x.bulan))}</p>
                  <p className="font-display text-3xl font-bold leading-tight text-violet">{formatRupiah(jumlahkan(k))}</p>
                  {k.length === 1 && (
                    <p className={`mt-1 text-sm ${t.telat ? "font-bold text-[#b4235a]" : "text-muted"}`}>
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
          <FormBayar
            t={{ id: BARU, status: "belum", bulan: muka.bulan, versi: 0 }}
            kelompok={[]}
            data={data}
            onTutup={() => setBuka(null)}
            onTerkirim={terkirim}
            onUsang={usang}
          />
        ) : (
          <button
            type="button"
            className={`${kedua} mt-4`}
            onClick={() => {
              setGalat("");
              setBuka(BARU);
            }}
          >
            Bayar SPP lebih awal
          </button>
        ))}

      {riwayat.length > 0 && (
        <details className="mt-5" open={terbuka.length === 0}>
          <summary className="cursor-pointer text-sm font-bold text-violet">Riwayat pembayaran ({riwayat.length})</summary>
          <ul className="mt-2 divide-y divide-lilac/70">
            {riwayat.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 text-sm">
                  <p className="font-bold text-ink">{namaBulan(t.bulan)}</p>
                  <p className="break-words text-xs text-muted">
                    {t.status === "lunas" && t.metode && t.dibayarPada
                      ? `${formatRupiah(t.nominal)} · ${LABEL_METODE[t.metode]} · ${tglSpp(t.dibayarPada)}`
                      : t.alasan}
                  </p>
                </div>
                <Chip t={t} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
