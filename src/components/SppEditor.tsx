"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import JumlahBulan from "@/components/JumlahBulan";
import PilihBulan, { type TandaBulan } from "@/components/PilihBulan";
import RekapSpp from "@/components/RekapSpp";
import TabPil from "@/components/TabPil";
import { CentangGambar } from "@/components/CentangGambar";
import TombolIkon, { IkonMata, IkonSilang, IkonUbah, IkonUnduh, IkonWa } from "@/components/TombolIkon";
import { inputIsi, kartu, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { keNomorWa } from "@/lib/formatPendaftar";
import { sekarangWib, tambahHari } from "@/lib/konsultasi";
import { formatRupiah } from "@/lib/konten";
import { unduhKwitansiSpp } from "@/lib/kwitansiSpp";
import { linkWa, pesanPengingatSpp } from "@/lib/pesanWa";
import {
  deretBulan,
  HARI_PENGINGAT,
  jatuhTempoBulan,
  LABEL_METODE,
  MAKS_BULAN_SEKALIGUS,
  METODE,
  type MetodeBayar,
  namaBulan,
  rentangBulan,
  tglSpp,
} from "@/lib/spp";
import type { BelumDicatat, DataSppStaf, TagihanStaf } from "@/lib/sppStore";

// Menu Pembayaran SPP (Master saja, UC-B): cek bukti, catat pembayaran, ingatkan, dan atur nominal.
type Keadaan = "menunggu" | "telat" | "belum" | "lunas";
type Tab = "semua" | "kosong" | Keadaan; // kosong: belum ada catatan di bulan ini
const keadaan = (t: TagihanStaf): Keadaan => (t.telat ? "telat" : t.status);
const URUTAN: Keadaan[] = ["menunggu", "telat", "belum", "lunas"];
const STATUS: Record<Keadaan, { label: string; warna: string }> = {
  menunggu: { label: "Perlu dicek", warna: "bg-lemon text-ink" },
  telat: { label: "Telat", warna: "bg-pink text-[#b4235a]" },
  belum: { label: "Belum bayar", warna: "bg-lilac text-violet-dark" },
  lunas: { label: "Lunas", warna: "bg-mint text-ok" },
};

type Aksi =
  | { jenis: "cek"; t: TagihanStaf; tolak: boolean; alasan: string }
  | { jenis: "atur"; t: TagihanStaf; nominal: string; seterusnya: boolean }
  | { jenis: "batal"; t: TagihanStaf; alasan: string }
  | { jenis: "bukti"; t: TagihanStaf };

// Catat pembayaran satu atau banyak anak, boleh beberapa bulan sekaligus atau di luar bulan aktif (UC-B07, B08).
type Catat = {
  bulan: string;
  anak: BelumDicatat[];
  ditagih: boolean;
  pilihBebas?: boolean;
  jumlah: number;
  status: "lunas" | "belum";
  metode: MetodeBayar;
  tanggal: string;
  nominal: string;
};

const JUDUL: Record<Aksi["jenis"], string> = {
  cek: "Cek bukti pembayaran",
  atur: "Atur tagihan",
  batal: "Kembalikan ke belum bayar",
  bukti: "Bukti pembayaran",
};

// Di HP tiap baris jadi grid ringkas: anak | nominal, lalu status | aksi, lalu keterangan. Di layar lebar jadi tabel biasa.
const sel = "min-w-0 @2xl:table-cell @2xl:px-2.5 @2xl:py-3.5 @2xl:align-middle";
const posNama = `${sel} col-span-2 col-start-1 row-start-1`;
const posNominal = `${sel} col-start-3 row-start-1 text-right @2xl:text-left`;
const posStatus = `${sel} col-start-1 row-start-2`;
const posKet = `${sel} col-span-3 row-start-3 empty:hidden`;
const posAksi = `${sel} col-span-2 col-start-2 row-start-2 @max-2xl:[&_button]:py-1.5`;
const barisHp =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-3 py-2.5 @2xl:table-row @2xl:border-b @2xl:border-garis @2xl:p-0";
const jumlahkan = (d: { nominal: number }[]) => d.reduce((n, x) => n + x.nominal, 0);

function Bukti({ t }: { t: TagihanStaf }) {
  const url = `/api/admin/spp/${t.id}/bukti?v=${t.versi}`;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="block rounded-xl bg-lilac-soft p-2" title="Buka ukuran penuh">
      {/* eslint-disable-next-line @next/next/no-img-element -- gambar pribadi dari API, tidak lewat optimasi */}
      <img src={url} alt={`Bukti pembayaran ${t.namaAnak}`} className="mx-auto max-h-[46vh] w-auto rounded-lg" />
    </a>
  );
}

// Pengaturan SPP (jatuh tempo, rekening, QRIS) ada di Pengaturan › Pembayaran SPP (UC-U01); di sini cukup tautan onAtur.
export default function SppEditor({ onTidakSah, onBerubah, onAtur }: { onTidakSah: () => void; onBerubah: () => void; onAtur: () => void }) {
  const tidakSahRef = useRef(onTidakSah);
  useEffect(() => {
    tidakSahRef.current = onTidakSah;
  });
  const [data, setData] = useState<DataSppStaf | null>(null);
  const [tab, setTab] = useState<Tab>("semua");
  const [cari, setCari] = useState("");
  const [tampilan, setTampilan] = useState<"bulanan" | "tahunan">("bulanan");
  const [galat, setGalat] = useState("");
  const [galatModal, setGalatModal] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [aksi, setAksi] = useState<Aksi | null>(null);
  const [pilih, setPilih] = useState<string[]>([]);
  const [catat, setCatat] = useState<Catat | null>(null);
  const [unduhId, setUnduhId] = useState<string | null>(null);

  async function cetakKwitansi(t: TagihanStaf) {
    setUnduhId(t.id);
    setGalat("");
    setGalatModal("");
    try {
      await unduhKwitansiSpp(t);
    } catch (e) {
      const pesan = e instanceof Error ? e.message : "Gagal membuat kwitansi PDF.";
      if (aksi?.jenis === "bukti") setGalatModal(pesan);
      else setGalat(pesan);
    } finally {
      setUnduhId(null);
    }
  }

  const muat = useCallback(async (bulan?: string | null) => {
    setGalat("");
    try {
      const res = await fetch(`/api/admin/spp${bulan ? `?bulan=${bulan}` : ""}`, { cache: "no-store" });
      if (res.status === 401) return tidakSahRef.current();
      const d = (await res.json()) as DataSppStaf & { error?: string };
      if (!res.ok) throw new Error(d.error || "Gagal memuat pembayaran SPP.");
      setData(d);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat pembayaran SPP.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    void muat();
  }, [muat]);

  async function kirim(t: TagihanStaf, badan: object, diModal = true): Promise<boolean> {
    setSibuk(true);
    setGalat("");
    setGalatModal("");
    const tulis = diModal ? setGalatModal : setGalat;
    try {
      const res = await fetch(`/api/admin/spp/${t.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ versi: t.versi, ...badan }),
      });
      if (res.status === 401) {
        tidakSahRef.current();
        return false;
      }
      const d = (await res.json().catch(() => ({}))) as DataSppStaf & { error?: string };
      if (!res.ok) {
        if (res.status === 409) {
          // Data berubah di tempat lain: muat keadaan terbaru, lalu jelaskan di halaman.
          setAksi(null);
          await muat(t.bulan);
          setGalat(d.error || "Data baru saja berubah.");
        } else tulis(d.error || "Gagal menyimpan.");
        return false;
      }
      setData(d);
      setAksi(null);
      onBerubah();
      return true;
    } catch {
      tulis("Gagal terhubung ke server.");
      return false;
    } finally {
      setSibuk(false);
    }
  }

  async function simpanCatat(e: FormEvent) {
    e.preventDefault();
    if (!catat || !data) return;
    setSibuk(true);
    setGalatModal("");
    try {
      const res = await fetch("/api/admin/spp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bulan: catat.bulan,
          siswaIds: catat.anak.map((a) => a.siswaId),
          jumlah: catat.status === "lunas" ? catat.jumlah : 1,
          status: catat.status,
          metode: catat.metode,
          tanggal: catat.tanggal,
          nominal: catat.nominal ? Number(catat.nominal) : null,
        }),
      });
      if (res.status === 401) return tidakSahRef.current();
      const d = (await res.json().catch(() => ({}))) as DataSppStaf & { error?: string };
      if (!res.ok) return setGalatModal(d.error || "Gagal menyimpan.");
      setData(d);
      setPilih([]);
      setCatat(null);
      onBerubah();
    } catch {
      setGalatModal("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  async function hapusCatatan(t: TagihanStaf) {
    if (
      await konfirmasi({
        judul: "Hapus catatan SPP?",
        pesan: `Hapus catatan SPP ${t.namaAnak} bulan ${namaBulan(t.bulan)}? Statusnya kembali jadi belum dicatat.`,
        labelOk: "Hapus catatan",
        bahaya: true,
      })
    ) {
      void kirim(t, { aksi: "hapus" }, false);
    }
  }

  const buka = (a: Aksi) => {
    setGalatModal("");
    setAksi(a);
  };

  function simpan(e: FormEvent) {
    e.preventDefault();
    if (!aksi) return;
    if (aksi.jenis === "cek") void kirim(aksi.t, aksi.tolak ? { aksi: "tolak", alasan: aksi.alasan } : { aksi: "terima" });
    else if (aksi.jenis === "batal") void kirim(aksi.t, { aksi: "batal", alasan: aksi.alasan });
    else if (aksi.jenis === "atur") {
      void kirim(aksi.t, { aksi: "nominal", nominal: Number(aksi.nominal), seterusnya: aksi.seterusnya });
    }
  }

  function ingatkan(t: TagihanStaf) {
    // Bulan sebelumnya yang belum dibayar ikut disebut supaya cukup satu pesan.
    const semua = [...t.tunggakanLain, { bulan: t.bulan, nominal: t.nominal }].sort((a, b) => a.bulan.localeCompare(b.bulan));
    const teks = pesanPengingatSpp({
      namaOrtu: t.namaOrtu ?? "",
      namaAnak: t.namaAnak,
      bulan: semua.map((x) => namaBulan(x.bulan)),
      total: formatRupiah(jumlahkan(semua)),
      jatuhTempo: tglSpp(t.jatuhTempo),
      telat: t.telat,
      url: `${window.location.origin}/ortu#spp`,
    });
    window.open(linkWa(keNomorWa(t.noHp ?? ""), teks), "_blank", "noopener,noreferrer");
    void kirim(t, { aksi: "ingatkan" }, false);
  }

  if (!data) {
    return galat ? (
      <p className={pesanGalat} role="alert">{galat}</p>
    ) : (
      <div
        role="status"
        aria-live="polite"
        className="lapis flex h-44 flex-col items-center justify-center gap-3 rounded-card bg-white text-sm font-semibold text-muted"
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-lilac border-t-violet" aria-hidden />
        <span>Memuat pembayaran SPP...</span>
      </div>
    );
  }

  const p = data.pengaturan;
  if (!p.mulai || !data.bulan) {
    return (
      <div className="space-y-4">
        {galat && <p className={pesanGalat} role="alert">{galat}</p>}
        <section className={`${kartu} py-10 text-center`}>
          <h2 className="font-display text-xl font-semibold text-ink">Penagihan SPP belum dijalankan</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
            Atur tanggal jatuh tempo, rekening, dan QRIS dulu. Setelah itu tagihan dibuat otomatis tiap bulan untuk semua anak aktif, dan bulan
            sebelumnya bisa dicatat manual.
          </p>
          <button type="button" className={`${tombolUtamaKecil} mt-5`} onClick={onAtur}>
            Atur pembayaran SPP
          </button>
        </section>
      </div>
    );
  }

  const hari = sekarangWib().tanggal;
  const hitung = (k: Keadaan) => data.items.filter((t) => keadaan(t) === k).length;
  const opsiTab = URUTAN;
  const tabAktif: Tab = tab === "kosong" ? (data.belumDicatat.length > 0 ? tab : "semua") : tab !== "semua" && !opsiTab.includes(tab) ? "semua" : tab;
  const q = cari.trim().toLowerCase();
  const daftar = data.items
    .filter((t) => (tabAktif === "semua" || keadaan(t) === tabAktif) && (!q || `${t.namaAnak} ${t.namaOrtu ?? ""}`.toLowerCase().includes(q)))
    .sort((a, b) => {
      const selisihStatus = URUTAN.indexOf(keadaan(a)) - URUTAN.indexOf(keadaan(b));
      if (selisihStatus !== 0) return selisihStatus;
      const tglA = a.dibayarPada ?? "";
      const tglB = b.dibayarPada ?? "";
      if (tglA !== tglB) return tglB.localeCompare(tglA);
      return a.namaAnak.localeCompare(b.namaAnak, "id");
    });
  const kosong = data.belumDicatat.filter((a) => (tabAktif === "semua" || tabAktif === "kosong") && (!q || a.namaAnak.toLowerCase().includes(q)));
  const terpilih = kosong.filter((a) => pilih.includes(a.siswaId));
  const bulanIni = hari.slice(0, 7);
  const labelKosong = data.otomatis ? "Tidak ditagih" : "Belum dicatat";
  const tanda = (b: string): TandaBulan | null => {
    const x = data.daftarBulan.find((d) => d.bulan === b);
    if (!x) return null;
    if (x.menunggu > 0) return { teks: `${x.menunggu} dicek`, warna: "bg-lemon text-ink" };
    if (x.belum > 0) return { teks: `${x.belum} belum`, warna: "bg-pink text-[#b4235a]" };
    return x.tercatat >= data.anakAktif ? { teks: "Lunas", warna: "bg-mint text-ok" } : { teks: `${x.tercatat} lunas`, warna: "bg-white text-violet-dark" };
  };
  const gantiBulan = (b: string) => {
    setPilih([]);
    void muat(b);
  };
  const dicekLain = data.perluDicek.filter((x) => x.bulan !== data.bulan && hitung("menunggu") === 0);
  const bukaCatat = (anak: BelumDicatat[], sudahDitagih = false, bulan = data.bulan!, pilihBebas = false) => {
    setGalatModal("");
    const jt = jatuhTempoBulan(bulan, p.tanggal);
    setCatat({
      bulan,
      anak,
      ditagih: sudahDitagih,
      pilihBebas,
      jumlah: 1,
      status: "lunas",
      metode: "cash",
      tanggal: sudahDitagih || jt > hari ? hari : jt,
      nominal: "",
    });
  };
  const semuaAnakAktif: BelumDicatat[] = (() => {
    const map = new Map<string, BelumDicatat>();
    for (const a of data.belumDicatat) map.set(a.siswaId, a);
    for (const t of data.items) {
      if (t.aktif && !map.has(t.siswaId)) {
        map.set(t.siswaId, {
          siswaId: t.siswaId,
          namaAnak: t.namaAnak,
          sesi: t.sesi,
          nominal: t.sppKhusus ?? data.sppBiasa,
          sppAnak: t.sppKhusus ?? data.sppBiasa,
        });
      }
    }
    return [...map.values()].sort((a, b) => a.namaAnak.localeCompare(b.namaAnak, "id"));
  })();
  const lunas = data.items.filter((t) => t.status === "lunas");
  const ditagih = [...data.items, ...(data.otomatis ? [] : data.belumDicatat)];

  // Bulan pertama memakai nominal tagihannya, bulan berikutnya SPP anak itu sekarang. Banyak anak: jumlah semuanya.
  const totalCatat = catat
    ? catat.anak.reduce((n, a) => {
        if (catat.nominal) return n + Number(catat.nominal) * catat.jumlah;
        return n + a.nominal + a.sppAnak * (catat.jumlah - 1);
      }, 0)
    : 0;

  return (
    <div className="space-y-4">
      {galat && <p className={pesanGalat} role="alert">{galat}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <TabPil
          label="Tampilan"
          latar="putih"
          nilai={tampilan}
          onPilih={setTampilan}
          opsi={[
            { id: "bulanan", label: "Bulanan" },
            { id: "tahunan", label: "Tahunan" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          {semuaAnakAktif.length > 0 && (
            <button
              type="button"
              className={tombolUtamaKecil}
              onClick={() => bukaCatat([semuaAnakAktif[0]], false, data.bulan!, true)}
            >
              + Catat bulan lain
            </button>
          )}
          <button type="button" className={tombolKecil} onClick={onAtur}>⚙ Pengaturan SPP</button>
        </div>
      </div>

      {tampilan === "tahunan" ? (
        <RekapSpp
          sekarang={bulanIni}
          segar={data}
          tanda={tanda}
          cari={cari}
          onCari={setCari}
          onTidakSah={() => tidakSahRef.current()}
          onPilih={(a, b, s) => {
            // Yang belum dibayar langsung dicatat di sini; lainnya (cek bukti, batalkan) dibuka di tampilan bulanan.
            if (!s || s.status === "belum") {
              return bukaCatat([{ siswaId: a.siswaId, namaAnak: a.namaAnak, sesi: a.sesi, nominal: s?.nominal ?? a.sppAnak, sppAnak: a.sppAnak }], Boolean(s), b);
            }
            setTab("semua");
            setCari(a.namaAnak);
            setTampilan("bulanan");
            gantiBulan(b);
          }}
        />
      ) : (
        <>
          <PilihBulan nilai={data.bulan} sekarang={bulanIni} tanda={tanda} onPilih={gantiBulan} />

          {dicekLain.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
              Perlu dicek juga di
              {dicekLain.map((x) => (
                <button key={x.bulan} type="button" className="cursor-pointer rounded-full bg-lemon px-3 py-1.5 text-xs font-semibold text-ink hover:bg-lemon/70" onClick={() => gantiBulan(x.bulan)}>
                  {namaBulan(x.bulan)} ({x.jumlah})
                </button>
              ))}
            </div>
          )}

          {!data.otomatis && (
            <p className="text-sm text-muted">
              {data.bulan < p.mulai
                ? `Bulan ini dicatat manual, orang tua hanya melihat yang sudah dicatat. Tagihan otomatis mulai ${namaBulan(p.mulai)}.`
                : `Tagihan bulan ini muncul otomatis ${tglSpp(tambahHari(jatuhTempoBulan(data.bulan, p.tanggal), -HARI_PENGINGAT))}. Yang membayar di muka bisa dicatat dari sekarang.`}
            </p>
          )}

          <section className={kartu}>
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div>
                <p className="text-xs font-semibold text-muted">SPP {namaBulan(data.bulan)} yang sudah dibayar</p>
                <p className="font-display text-2xl font-semibold text-ink">
                  {formatRupiah(jumlahkan(lunas))} <span className="text-sm font-semibold text-muted">dari {formatRupiah(jumlahkan(ditagih))}</span>
                </p>
              </div>
              {lunas.length > 0 && (
                <p className="text-xs text-muted">
                  {METODE.map((m) => `${LABEL_METODE[m]} ${formatRupiah(jumlahkan(lunas.filter((t) => t.metode === m)))}`).join(" · ")}
                </p>
              )}
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-lilac">
              <div className="h-full bg-violet" style={{ width: `${(jumlahkan(lunas) / (jumlahkan(ditagih) || 1)) * 100}%` }} />
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <TabPil
                label="Status pembayaran"
                nilai={tabAktif}
                onPilih={setTab}
                opsi={[
                  { id: "semua", label: "Semua", jumlah: data.items.length + data.belumDicatat.length },
                  ...(data.belumDicatat.length > 0 ? [{ id: "kosong" as const, label: labelKosong, jumlah: data.belumDicatat.length }] : []),
                  ...opsiTab.map((k) => ({ id: k, label: STATUS[k].label, jumlah: hitung(k) })),
                ]}
              />
              <input
                id="spp-cari"
                name="spp-cari"
                type="search"
                aria-label="Cari anak"
                placeholder="Cari nama anak atau orang tua"
                value={cari}
                onChange={(e) => setCari(e.target.value)}
                className={`${inputIsi} !mt-0 sm:ml-auto sm:!w-72`}
              />
            </div>

            {kosong.length > 0 && (
              <div className="mt-3 flex min-h-10 flex-wrap items-center justify-between gap-3 px-2.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-violet"
                    checked={terpilih.length === kosong.length}
                    onChange={(e) => setPilih(e.target.checked ? kosong.map((a) => a.siswaId) : [])}
                  />
                  Pilih semua yang {labelKosong.toLowerCase()} ({kosong.length})
                </label>
                {terpilih.length > 0 && (
                  <button type="button" className={tombolUtamaKecil} onClick={() => bukaCatat(terpilih)}>
                    Catat {terpilih.length} anak
                  </button>
                )}
              </div>
            )}

            {daftar.length + kosong.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted">
                {q ? "Tidak ada anak yang cocok." : tabAktif === "menunggu" ? "Tidak ada bukti yang perlu dicek." : "Tidak ada tagihan di sini."}
              </p>
            ) : (
              // Bila cukup lebar berupa tabel; di HP tiap baris jadi kartu supaya tidak perlu digeser ke samping.
              <div className="@container">
                <table className="mt-3 block w-full text-left text-sm @2xl:table">
                  <thead className="hidden @2xl:table-header-group">
                    <tr className="bg-lilac text-xs font-semibold text-ink">
                      <th className="rounded-l-xl px-2.5 py-2.5">Anak</th>
                      <th className="px-2.5 py-2.5">Nominal</th>
                      <th className="px-2.5 py-2.5">Status</th>
                      <th className="px-2.5 py-2.5">Pembayaran</th>
                      <th className="rounded-r-xl px-2.5 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="block divide-y divide-garis overflow-hidden rounded-panel border border-garis @2xl:table-row-group @2xl:divide-y-0 @2xl:rounded-none @2xl:border-0">
                    {daftar.map((t) => {
                      const k = keadaan(t);
                      return (
                        <tr
                          key={t.id}
                          className={`${barisHp} ${k === "menunggu" ? "bg-sorot/60" : ""}`}
                        >
                          <td className={posNama}>
                            <p className="truncate text-sm font-semibold leading-snug text-ink">{t.namaAnak}</p>
                            <p className="truncate text-[11px] text-muted @2xl:text-xs">{t.aktif ? t.sesi || "Belum ada sesi" : "Tidak aktif"}</p>
                            {t.tunggakanLain.length > 0 && (
                              <p className="text-[11px] font-semibold text-[#b4235a] @2xl:text-xs">
                                Belum bayar juga: {t.tunggakanLain.map((x) => namaBulan(x.bulan)).join(", ")}
                              </p>
                            )}
                          </td>
                          <td className={posNominal}>
                            <p className="whitespace-nowrap text-[13px] font-semibold text-ink @2xl:text-sm">{formatRupiah(t.nominal)}</p>
                            {t.sppKhusus !== null && <p className="text-[11px] text-muted @2xl:text-xs">SPP khusus</p>}
                          </td>
                          <td className={posStatus}>
                            <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold @2xl:px-2.5 @2xl:py-1 @2xl:text-xs ${STATUS[k].warna}`}>
                              {k === "lunas" && <CentangGambar className="h-3.5 w-3.5" tebal={2.6} />}
                              {STATUS[k].label}
                              {k === "telat" && ` ${-t.sisaHari} hari`}
                            </span>
                          </td>
                          <td className={`${posKet} text-[11px] text-ink @2xl:text-xs`}>
                            {t.metode && t.dibayarPada && (
                              <p>
                                <b>{LABEL_METODE[t.metode]}</b>
                                <span className="block text-muted">{tglSpp(t.dibayarPada)}</span>
                                {t.sekaligus.length > 1 && <span className="block text-muted">Sekaligus {rentangBulan(t.sekaligus.map((x) => x.bulan))}</span>}
                              </p>
                            )}
                            {t.status === "belum" && (
                              <p className="text-muted">
                                Jatuh tempo {tglSpp(t.jatuhTempo)}
                                {t.diingatkanPada && (
                                  <span className="block">
                                    Diingatkan {tglSpp(new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date(t.diingatkanPada)))}
                                  </span>
                                )}
                              </p>
                            )}
                            {t.alasan && <p className="max-w-56 break-words text-muted">Alasan: {t.alasan}</p>}
                          </td>
                          <td className={posAksi}>
                            <div className="flex items-center justify-end gap-1.5">
                              {t.status === "menunggu" && (
                                <button type="button" className={`${tombolUtamaKecil} whitespace-nowrap`} onClick={() => buka({ jenis: "cek", t, tolak: false, alasan: "" })}>
                                  Cek bukti
                                </button>
                              )}
                              {t.status === "belum" && (
                                <button
                                  type="button"
                                  className={`${tombolKecil} whitespace-nowrap hover:!bg-lemon`}
                                  onClick={() => bukaCatat([t], true)}
                                >
                                  Catat bayar
                                </button>
                              )}
                              {t.status === "belum" && t.noHp && (
                                <TombolIkon label="Ingatkan lewat WhatsApp" warna="lembut" disabled={sibuk} onClick={() => ingatkan(t)}>
                                  <IkonWa />
                                </TombolIkon>
                              )}
                              {t.status === "belum" && (
                                <TombolIkon
                                  label="Atur tagihan"
                                  warna="lembut"
                                  onClick={() =>
                                    buka({ jenis: "atur", t, nominal: String(t.nominal || data.sppBiasa), seterusnya: false })
                                  }
                                >
                                  <IkonUbah />
                                </TombolIkon>
                              )}
                              {t.status === "lunas" && (
                                <button
                                  type="button"
                                  disabled={unduhId === t.id}
                                  className={`${tombolKecil} inline-flex items-center gap-1.5 whitespace-nowrap !text-violet hover:!bg-lemon hover:!text-ink`}
                                  onClick={() => void cetakKwitansi(t)}
                                >
                                  <IkonUnduh />
                                  {unduhId === t.id ? "Menyiapkan..." : "Kwitansi"}
                                </button>
                              )}
                              {t.status === "lunas" && t.adaBukti && (
                                <TombolIkon label="Lihat bukti" warna="lembut" onClick={() => buka({ jenis: "bukti", t })}>
                                  <IkonMata />
                                </TombolIkon>
                              )}
                              {!data.otomatis && !t.adaBukti && t.status !== "menunggu" && (
                                <TombolIkon label="Hapus catatan" warna="bahaya" disabled={sibuk} onClick={() => hapusCatatan(t)}>
                                  <IkonSilang />
                                </TombolIkon>
                              )}
                              {t.status === "lunas" && (data.otomatis || t.adaBukti) && (
                                <TombolIkon label="Batalkan lunas" warna="bahaya" onClick={() => buka({ jenis: "batal", t, alasan: "" })}>
                                  <IkonSilang />
                                </TombolIkon>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {kosong.map((a) => (
                      <tr key={a.siswaId} className={barisHp}>
                        <td className={posNama}>
                          <label className="flex cursor-pointer items-start gap-2.5">
                            <input
                              type="checkbox"
                              className="mt-1 h-4 w-4 shrink-0 accent-violet"
                              checked={pilih.includes(a.siswaId)}
                              onChange={(e) => setPilih(e.target.checked ? [...pilih, a.siswaId] : pilih.filter((x) => x !== a.siswaId))}
                            />
                            <span>
                              <span className="block truncate text-sm font-semibold leading-snug text-ink">{a.namaAnak}</span>
                              <span className="block truncate text-[11px] text-muted @2xl:text-xs">{a.sesi || "Belum ada sesi"}</span>
                            </span>
                          </label>
                        </td>
                        <td className={posNominal}>
                          <p className="whitespace-nowrap text-[13px] font-semibold text-muted @2xl:text-sm">{formatRupiah(a.nominal)}</p>
                        </td>
                        <td className={`${posStatus} pl-[26px] @2xl:pl-2.5`}>
                          <span className="inline-block whitespace-nowrap rounded-full bg-lilac-soft px-2 py-0.5 text-[11px] font-semibold text-muted @2xl:px-2.5 @2xl:py-1 @2xl:text-xs">{labelKosong}</span>
                        </td>
                        <td className="hidden @2xl:table-cell" />
                        <td className={posAksi}>
                          <div className="flex justify-end">
                            <button type="button" className={`${tombolKecil} whitespace-nowrap hover:!bg-lemon`} onClick={() => bukaCatat([a])}>
                              Catat
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}


      {catat && (
        <ModalAdmin
          judul="Catat pembayaran SPP"
          subjudul={`${catat.anak.length === 1 ? catat.anak[0].namaAnak : `${catat.anak.length} anak sekaligus`} · ${namaBulan(catat.bulan)}`}
          onTutup={() => setCatat(null)}
        >
          <form onSubmit={simpanCatat} className="space-y-3">
            {catat.pilihBebas && semuaAnakAktif.length > 0 && (
              <label className="block text-xs font-semibold text-ink">
                Siswa
                <select
                  className={inputIsi}
                  value={catat.anak[0]?.siswaId ?? ""}
                  onChange={(e) => {
                    const terpilihAnak = semuaAnakAktif.find((a) => a.siswaId === e.target.value);
                    if (terpilihAnak) setCatat({ ...catat, anak: [terpilihAnak], ditagih: false });
                  }}
                >
                  {semuaAnakAktif.map((a) => (
                    <option key={a.siswaId} value={a.siswaId}>
                      {a.namaAnak}{a.sesi ? ` — ${a.sesi}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block text-xs font-semibold text-ink">
              Bulan tagihan (boleh pilih di luar bulan ini)
              <input
                type="month"
                required
                min="2015-01"
                max={`${Number(hari.slice(0, 4)) + 3}-12`}
                className={inputIsi}
                value={catat.bulan}
                onChange={(e) => {
                  const bulanBaru = e.target.value;
                  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(bulanBaru)) return;
                  setCatat({
                    ...catat,
                    bulan: bulanBaru,
                    ditagih: bulanBaru === catat.bulan ? catat.ditagih : false,
                    status: bulanBaru > bulanIni ? "lunas" : catat.status,
                  });
                }}
              />
            </label>
            {!catat.ditagih && catat.bulan <= bulanIni && (
              <TabPil
                label="Status"
                penuh
                nilai={catat.status}
                onPilih={(status) => setCatat({ ...catat, status })}
                opsi={[
                  { id: "lunas", label: "Sudah bayar" },
                  { id: "belum", label: "Belum bayar" },
                ]}
              />
            )}
            {catat.status === "lunas" ? (
              <>
                <JumlahBulan
                  jumlah={catat.jumlah}
                  maks={MAKS_BULAN_SEKALIGUS}
                  bulan={deretBulan(catat.bulan, catat.jumlah)}
                  total={totalCatat}
                  onUbah={(jumlah) => setCatat({ ...catat, jumlah })}
                />
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-ink">Cara bayar</p>
                  <TabPil
                    label="Cara bayar"
                    penuh
                    nilai={catat.metode}
                    onPilih={(metode) => setCatat({ ...catat, metode })}
                    opsi={METODE.map((m) => ({ id: m, label: LABEL_METODE[m] }))}
                  />
                </div>
                <label className="block text-xs font-semibold text-ink">
                  Tanggal bayar
                  <input type="date" required max={hari} className={inputIsi} value={catat.tanggal} onChange={(e) => setCatat({ ...catat, tanggal: e.target.value })} />
                </label>
              </>
            ) : (
              <p className="rounded-panel bg-lemon/60 px-3 py-2 text-sm text-ink">
                Orang tua akan melihat tagihan ini{jatuhTempoBulan(catat.bulan, p.tanggal) < hari && " sebagai telat"} di akunnya.
              </p>
            )}
            <label className="block text-xs font-semibold text-ink">
              Nominal per bulan (Rp), boleh dikosongkan
              <input
                inputMode="numeric"
                className={inputIsi}
                placeholder={catat.anak.length === 1 ? String(catat.anak[0].nominal) : "Sesuai SPP tiap anak"}
                value={catat.nominal}
                onChange={(e) => setCatat({ ...catat, nominal: e.target.value.replace(/\D/g, "").slice(0, 8) })}
              />
              <span className="mt-1 block font-medium text-muted">Isi kalau nominalnya berbeda dari yang tercatat.</span>
            </label>
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" className={`${tombolKecil}`} onClick={() => setCatat(null)}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {aksi && (
        <ModalAdmin judul={JUDUL[aksi.jenis]} subjudul={`${aksi.t.namaAnak} · ${namaBulan(aksi.t.bulan)} · ${formatRupiah(aksi.t.nominal)}`} onTutup={() => setAksi(null)}>
          <form onSubmit={simpan} className="space-y-3">
            {(aksi.jenis === "cek" || aksi.jenis === "bukti") && (
              <>
                <p className="text-sm text-ink">
                  Dibayar lewat <b>{aksi.t.metode && LABEL_METODE[aksi.t.metode]}</b>, {aksi.t.dibayarPada && tglSpp(aksi.t.dibayarPada)}.
                  {aksi.jenis === "cek" && " Cocokkan dengan uang yang masuk sebelum diterima."}
                </p>
                {aksi.t.sekaligus.length > 1 && (
                  <p className="rounded-panel bg-lemon/60 px-3 py-2 text-sm text-ink">
                    Satu pembayaran untuk <b>{aksi.t.sekaligus.length} bulan</b>: {rentangBulan(aksi.t.sekaligus.map((x) => x.bulan))}. Total{" "}
                    <b>{formatRupiah(jumlahkan(aksi.t.sekaligus))}</b>.
                  </p>
                )}
                <Bukti t={aksi.t} />
              </>
            )}
            {aksi.jenis === "atur" && (
              <label className="block text-xs font-semibold text-ink">
                Nominal (Rp)
                <input
                  inputMode="numeric"
                  required
                  className={inputIsi}
                  value={aksi.nominal}
                  onChange={(e) => setAksi({ ...aksi, nominal: e.target.value.replace(/\D/g, "").slice(0, 8) })}
                />
                <span className="mt-1 block font-medium text-muted">{formatRupiah(Number(aksi.nominal))}. SPP biasa {formatRupiah(data.sppBiasa)}.</span>
              </label>
            )}
            {((aksi.jenis === "cek" && aksi.tolak) || aksi.jenis === "batal") && (
              <label className="block text-xs font-semibold text-ink">
                Alasan (terlihat orang tua)
                <textarea
                  required
                  minLength={5}
                  maxLength={200}
                  className={`${inputIsi} min-h-20`}
                  value={aksi.alasan}
                  onChange={(e) => setAksi({ ...aksi, alasan: e.target.value })}
                />
              </label>
            )}
            {aksi.jenis === "atur" && (
              <label className="flex cursor-pointer items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={aksi.seterusnya}
                  onChange={(e) => setAksi({ ...aksi, seterusnya: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-violet"
                />
                Berlaku juga untuk bulan-bulan berikutnya
              </label>
            )}
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            {aksi.jenis === "bukti" && (
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {aksi.t.status === "lunas" && (
                  <button
                    type="button"
                    disabled={unduhId === aksi.t.id}
                    className={tombolUtamaKecil}
                    onClick={() => void cetakKwitansi(aksi.t)}
                  >
                    {unduhId === aksi.t.id ? "Menyiapkan PDF..." : "Unduh kwitansi PDF"}
                  </button>
                )}
                <button type="button" className={tombolKecil} onClick={() => setAksi(null)}>Tutup</button>
              </div>
            )}
            {aksi.jenis !== "bukti" && (
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {aksi.jenis === "cek" ? (
                  <button type="button" className={`${tombolKecil}`} onClick={() => setAksi({ ...aksi, tolak: !aksi.tolak })}>
                    {aksi.tolak ? "Kembali" : "Tolak"}
                  </button>
                ) : (
                  <button type="button" className={`${tombolKecil}`} onClick={() => setAksi(null)}>Batal</button>
                )}
                <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>
                  {sibuk
                    ? "Menyimpan..."
                    : aksi.jenis === "cek"
                      ? aksi.tolak ? "Tolak bukti" : "Terima, tandai lunas"
                      : aksi.jenis === "batal"
                        ? "Ya, kembalikan"
                        : "Simpan"}
                </button>
              </div>
            )}
          </form>
        </ModalAdmin>
      )}
    </div>
  );
}
