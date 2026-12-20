"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { kartu, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { BarisAbsensi, BarisRekapAbsensi, DataAbsensi, DataRekapAbsensi, RentangRekap, StatusAbsensi } from "@/lib/absensiStore";
import {
  batasBulan,
  daftarMingguBulan,
  formatHariTanggal,
  hariIniWib,
  mingguKeDariTanggal,
  PILIHAN_RENTANG_ABSENSI as PILIHAN_RENTANG,
  rentangBawaan,
} from "@/lib/absensiTanggal";
import { tulisCsv } from "@/lib/csv";
import type { JadwalConfig } from "@/lib/slotHelper";

type Props = {
  config: JadwalConfig;
  admin: boolean;
  namaPengajar: string | null;
  onTidakSah: () => void;
};

type ModeAbsensi = "harian" | "rekap";

const PILIHAN_ABSENSI: { nilai: StatusAbsensi; label: string }[] = [
  { nilai: "hadir", label: "Hadir" },
  { nilai: "tidak_hadir", label: "Tidak Hadir" },
  { nilai: "izin", label: "Izin" },
];

function gayaSelectStatus(status: StatusAbsensi | ""): string {
  switch (status) {
    case "hadir":
      return "bg-mint text-ok border-ok/30";
    case "tidak_hadir":
      return "bg-pink text-[#b4235a] border-[#b4235a]/25";
    case "izin":
      return "bg-lemon text-ink border-[#cfa91c]/40";
    default:
      return "bg-lilac-soft text-muted border-lilac";
  }
}

function formatTglPendek(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

function formatTglTanpaTahun(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

function badgeStatusRekap(status: StatusAbsensi): { teks: string; warna: string } {
  if (status === "hadir") return { teks: "Hadir", warna: "bg-mint text-ok" };
  if (status === "tidak_hadir") return { teks: "Tidak Hadir", warna: "bg-pink text-[#b4235a]" };
  return { teks: "Izin", warna: "bg-lemon text-ink" };
}

export default function AbsensiEditor({ config, admin, namaPengajar, onTidakSah: onTidakSahProp }: Props) {
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const onTidakSah = useCallback(() => tidakSahRef.current(), []);

  const hariIni = hariIniWib();
  const [mode, setMode] = useState<ModeAbsensi>("harian");
  const [tanggal, setTanggal] = useState<string>(() => hariIniWib());
  const [rentang, setRentang] = useState<RentangRekap>("minggu");
  const [dari, setDari] = useState<string>(() => rentangBawaan("minggu", hariIniWib()).mulai);
  const [sampai, setSampai] = useState<string>(() => rentangBawaan("minggu", hariIniWib()).selesai);
  const [pengajar, setPengajar] = useState<string>(() =>
    !admin && namaPengajar ? namaPengajar : (config.pengajar[0] ?? ""),
  );
  const [filterSesi, setFilterSesi] = useState<string>("");

  const [data, setData] = useState<DataAbsensi | null>(null);
  const [draft, setDraft] = useState<BarisAbsensi[]>([]);
  const [diubah, setDiubah] = useState(false);
  const [sedangEdit, setSedangEdit] = useState(false);
  const [memuat, setMemuat] = useState(true);
  const [menyimpan, setMenyimpan] = useState(false);
  const [popupTersimpan, setPopupTersimpan] = useState<{
    tanggal: string;
    pengajar: string;
    hadir: number;
    tidakHadir: number;
    izin: number;
  } | null>(null);

  const [rekap, setRekap] = useState<DataRekapAbsensi | null>(null);
  const [memuatRekap, setMemuatRekap] = useState(false);
  const [detailSiswa, setDetailSiswa] = useState<BarisRekapAbsensi | null>(null);
  const [filterDetail, setFilterDetail] = useState<StatusAbsensi | "semua">("semua");

  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");

  const sesiMap = useMemo(() => new Map(config.sesi.map((s) => [s.id, s] as const)), [config.sesi]);

  function pilihMode(m: ModeAbsensi) {
    if (m === mode) return;
    setGalat("");
    setInfo("");
    setSedangEdit(false);
    if (m === "rekap") setMemuatRekap(true);
    else setMemuat(true);
    setMode(m);
  }

  function pilihPengajar(p: string) {
    if (p === pengajar) return;
    setGalat("");
    setInfo("");
    setFilterSesi("");
    setSedangEdit(false);
    if (mode === "rekap") setMemuatRekap(true);
    else setMemuat(true);
    setPengajar(p);
  }

  function pilihTanggal(t: string) {
    if (!t || t === tanggal) return;
    setMemuat(true);
    setGalat("");
    setInfo("");
    setSedangEdit(false);
    setTanggal(t);
  }

  function pilihRentang(r: RentangRekap) {
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    if (r === "kustom") {
      if (rentang !== "kustom") {
        setMemuatRekap(true);
        setRentang("kustom");
      }
      return;
    }
    const { mulai, selesai } = rentangBawaan(r, hariIni);
    if (r === rentang && mulai === dari && selesai === sampai) return;
    setMemuatRekap(true);
    setRentang(r);
    setDari(mulai);
    setSampai(selesai);
  }

  function ubahDari(tgl: string) {
    if (!tgl) return;
    setMemuatRekap(true);
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    setRentang("kustom");
    setDari(tgl);
    if (tgl > sampai) setSampai(tgl);
  }

  function ubahSampai(tgl: string) {
    if (!tgl) return;
    setMemuatRekap(true);
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    setRentang("kustom");
    setSampai(tgl);
    if (tgl < dari) setDari(tgl);
  }

  function ubahBulan(ym: string) {
    const b = batasBulan(ym);
    if (!b) return;
    setMemuatRekap(true);
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    setRentang("bulan");
    setDari(b.mulai);
    setSampai(b.selesai);
  }

  const mingguAktif = mingguKeDariTanggal(dari);
  const daftarMinggu = useMemo(() => daftarMingguBulan(dari.slice(0, 7)), [dari]);

  function ubahMinggu(ke: number) {
    const m = daftarMinggu.find((item) => item.ke === ke);
    if (!m) return;
    setMemuatRekap(true);
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    setRentang("minggu");
    setDari(m.mulai);
    setSampai(m.selesai);
  }

  function ubahBulanMingguan(ym: string) {
    const daftar = daftarMingguBulan(ym);
    const m = daftar[mingguAktif - 1] ?? daftar[0];
    if (!m) return;
    setMemuatRekap(true);
    setGalat("");
    setInfo("");
    setDetailSiswa(null);
    setRentang("minggu");
    setDari(m.mulai);
    setSampai(m.selesai);
  }

  function bukaDetailSiswa(baris: BarisRekapAbsensi) {
    setDetailSiswa(baris);
    setFilterDetail("semua");
  }

  useEffect(() => {
    if (mode !== "harian") return;
    let batal = false;
    async function muat() {
      try {
        const params = new URLSearchParams({ tanggal });
        if (pengajar) params.set("pengajar", pengajar);
        const res = await fetch(`/api/admin/absensi?${params.toString()}`, { cache: "no-store" });
        if (batal) return;
        if (res.status === 401) return onTidakSah();
        const json = (await res.json().catch(() => ({}))) as Partial<DataAbsensi> & { error?: string };
        if (batal) return;
        if (!res.ok || !json.items) throw new Error(json.error || "Gagal memuat data absensi.");
        const hasil = json as DataAbsensi;
        setData(hasil);
        setDraft(hasil.items);
        setDiubah(false);
        setSedangEdit(false);
      } catch (e) {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat data absensi.");
      } finally {
        if (!batal) setMemuat(false);
      }
    }
    void muat();
    return () => {
      batal = true;
    };
  }, [mode, onTidakSah, tanggal, pengajar]);

  useEffect(() => {
    if (mode !== "rekap") return;
    let batal = false;
    async function muatRekap() {
      try {
        const params = new URLSearchParams({ mode: "rekap", rentang, mulai: dari, selesai: sampai });
        if (rentang === "minggu") params.set("acuan", dari);
        else if (rentang === "bulan") params.set("acuan", dari.slice(0, 7));
        if (pengajar) params.set("pengajar", pengajar);
        const res = await fetch(`/api/admin/absensi?${params.toString()}`, { cache: "no-store" });
        if (batal) return;
        if (res.status === 401) return onTidakSah();
        const json = (await res.json().catch(() => ({}))) as Partial<DataRekapAbsensi> & { error?: string };
        if (batal) return;
        if (!res.ok || !json.items) throw new Error(json.error || "Gagal memuat rekap absensi.");
        setRekap(json as DataRekapAbsensi);
      } catch (e) {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat rekap absensi.");
      } finally {
        if (!batal) setMemuatRekap(false);
      }
    }
    void muatRekap();
    return () => {
      batal = true;
    };
  }, [mode, onTidakSah, rentang, dari, sampai, pengajar]);

  const pengajarAktif = (mode === "rekap" ? rekap?.pengajar : data?.pengajar) ?? (pengajar || null);
  const sesiPengajar = useMemo(
    () =>
      pengajarAktif
        ? config.sesi.filter((s) => s.pengajar === pengajarAktif).sort((a, b) => a.mulai.localeCompare(b.mulai))
        : [],
    [config.sesi, pengajarAktif],
  );

  const barisTampil = useMemo(
    () => (filterSesi ? draft.filter((b) => b.sesiId === filterSesi) : draft),
    [draft, filterSesi],
  );

  const rekapTampil = useMemo(() => rekap?.items ?? [], [rekap]);

  const ringkas = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    let izin = 0;
    let belum = 0;
    for (const b of barisTampil) {
      if (b.status === "hadir") hadir += 1;
      else if (b.status === "tidak_hadir") tidakHadir += 1;
      else if (b.status === "izin") izin += 1;
      else belum += 1;
    }
    return { total: barisTampil.length, hadir, tidakHadir, izin, belum };
  }, [barisTampil]);

  const ringkasRekap = useMemo(() => {
    let hadir = 0;
    let tidakHadir = 0;
    let izin = 0;
    for (const b of rekapTampil) {
      hadir += b.hadir;
      tidakHadir += b.tidakHadir;
      izin += b.izin;
    }
    const total = hadir + tidakHadir + izin;
    const persen = total > 0 ? Math.round((hadir / total) * 100) : null;
    return { hadir, tidakHadir, izin, total, persen };
  }, [rekapTampil]);

  function ubahBaris(siswaId: string, bagian: Partial<Pick<BarisAbsensi, "status" | "catatan">>) {
    setDraft((prev) =>
      prev.map((b) => {
        if (b.siswaId !== siswaId) return b;
        const statusBaru = bagian.status ?? b.status;
        return {
          ...b,
          ...bagian,
          catatan: statusBaru === "izin" ? (bagian.catatan ?? b.catatan) : "",
        };
      }),
    );
    setDiubah(true);
    setInfo("");
  }

  function tandaiSemuaHadir() {
    const idTampil = new Set(barisTampil.map((b) => b.siswaId));
    setDraft((prev) => prev.map((b) => (idTampil.has(b.siswaId) ? { ...b, status: "hadir", catatan: "" } : b)));
    setDiubah(true);
    setInfo("");
  }

  const sudahTersimpan = useMemo(() => (data?.items ?? []).some((b) => b.diubahPada !== null), [data]);
  const terkunci = sudahTersimpan && !sedangEdit;
  const adaIzin = barisTampil.some((b) => b.status === "izin");

  function batalEdit() {
    setDraft(data?.items ?? []);
    setDiubah(false);
    setSedangEdit(false);
    setGalat("");
    setInfo("");
  }

  async function simpan() {
    if (draft.length === 0 || terkunci) return;
    setMenyimpan(true);
    setGalat("");
    setInfo("");
    try {
      const res = await fetch("/api/admin/absensi", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tanggal,
          pengajar: pengajarAktif,
          entri: draft.map((b) => ({
            siswaId: b.siswaId,
            status: b.status,
            catatan: b.catatan,
          })),
        }),
      });
      if (res.status === 401) return onTidakSah();
      const json = (await res.json().catch(() => ({}))) as Partial<DataAbsensi> & { error?: string };
      if (!res.ok || !json.items) throw new Error(json.error || "Gagal menyimpan absensi.");
      const hasil = json as DataAbsensi;
      let jHadir = 0;
      let jTidakHadir = 0;
      let jIzin = 0;
      for (const b of hasil.items) {
        if (b.status === "hadir") jHadir += 1;
        else if (b.status === "tidak_hadir") jTidakHadir += 1;
        else if (b.status === "izin") jIzin += 1;
      }
      setData(hasil);
      setDraft(hasil.items);
      setDiubah(false);
      setSedangEdit(false);
      setInfo(`Absensi tanggal ${formatTglPendek(tanggal)} berhasil disimpan.`);
      setPopupTersimpan({
        tanggal,
        pengajar: hasil.pengajar ?? pengajarAktif ?? "-",
        hadir: jHadir,
        tidakHadir: jTidakHadir,
        izin: jIzin,
      });
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan absensi.");
    } finally {
      setMenyimpan(false);
    }
  }

  function unduhCsvRekap() {
    if (!rekap || rekapTampil.length === 0) return;
    const baris: string[][] = [
      ["Nama Anak", "Pengajar", "Periode", "Hadir", "Tidak Hadir", "Izin", "Total Tercatat", "Kehadiran (%)", "Catatan Izin"],
      ...rekapTampil.map((b) => {
        const izinText = b.detailIzin
          .map((d) => `${formatTglTanpaTahun(d.tanggal)}${d.catatan ? ` (${d.catatan})` : ""}`)
          .join("; ");
        return [
          b.namaAnak,
          pengajarAktif ?? "-",
          rekap.labelPeriode,
          String(b.hadir),
          String(b.tidakHadir),
          String(b.izin),
          String(b.total),
          b.persenHadir !== null ? `${b.persenHadir}%` : "-",
          izinText,
        ];
      }),
    ];
    const csv = tulisCsv(baris);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-absensi-${rekap.mulai}-${rekap.selesai}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const daftarPengajar =
    (mode === "rekap" ? rekap?.daftarPengajar : data?.daftarPengajar) ??
    (admin ? config.pengajar : namaPengajar ? [namaPengajar] : []);
  const sedangMuat = mode === "rekap" ? memuatRekap : memuat;
  const riwayatDetailTersaring = useMemo(() => {
    if (!detailSiswa) return [];
    return filterDetail === "semua"
      ? detailSiswa.riwayat
      : detailSiswa.riwayat.filter((r) => r.status === filterDetail);
  }, [detailSiswa, filterDetail]);

  return (
    <div className="space-y-5">
      {galat && (
        <p className={pesanGalat} role="alert">
          {galat}
        </p>
      )}
      {info && (
        <p className={pesanOk} role="status">
          {info}
        </p>
      )}

      {!admin && !namaPengajar && !sedangMuat ? (
        <section className={kartu}>
          <h2 className="font-display text-lg font-semibold text-ink">Akun guru belum ditautkan ke nama pengajar</h2>
          <p className="mt-1 text-sm text-muted">
            Minta Master menautkan akun ini ke nama pengajar (mis. Miss Rina) di <b>Pengaturan › Akun Staf</b> agar daftar siswa dan absensi kelas
            Anda tampil di sini.
          </p>
        </section>
      ) : (
        <>
          <div className="flex w-fit flex-wrap gap-0.5 rounded-lg bg-lilac p-1" role="tablist" aria-label="Mode absensi">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "harian"}
              onClick={() => pilihMode("harian")}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                mode === "harian" ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
              }`}
            >
              Input Harian
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "rekap"}
              onClick={() => pilihMode("rekap")}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                mode === "rekap" ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
              }`}
            >
              Rekap Absensi
            </button>
          </div>

          {mode === "harian" ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-muted">Total Anak</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">{ringkas.total}</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-ok">Hadir</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ok">{ringkas.hadir}</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-[#b4235a]">Tidak Hadir</p>
                <p className="mt-1 font-display text-2xl font-semibold text-[#b4235a]">{ringkas.tidakHadir}</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-ink">Izin</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">{ringkas.izin}</p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-muted">Kehadiran</p>
                <p className="mt-1 font-display text-2xl font-semibold text-violet">
                  {ringkasRekap.persen !== null ? `${ringkasRekap.persen}%` : "–"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{ringkasRekap.total} catatan</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-ok">Total Hadir</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ok">{ringkasRekap.hadir}</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-[#b4235a]">Total Tidak Hadir</p>
                <p className="mt-1 font-display text-2xl font-semibold text-[#b4235a]">{ringkasRekap.tidakHadir}</p>
              </div>
              <div className="lapis rounded-card bg-white p-4">
                <p className="text-xs font-semibold text-ink">Total Izin</p>
                <p className="mt-1 font-display text-2xl font-semibold text-ink">{ringkasRekap.izin}</p>
              </div>
            </div>
          )}

          <section className={kartu}>
            <div className="space-y-4">
              {mode === "rekap" && (
                <>
                  {/* Mobile Rekap */}
                  <div className="space-y-3 md:hidden">
                    {admin && daftarPengajar.length > 0 && (
                      <div>
                        <label htmlFor="rekap-pengajar-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                          Pengajar
                        </label>
                        <select
                          id="rekap-pengajar-mobile"
                          value={pengajarAktif ?? ""}
                          onChange={(e) => pilihPengajar(e.target.value)}
                          className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        >
                          {daftarPengajar.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Rentang Rekap</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {PILIHAN_RENTANG.map((r) => (
                          <button
                            key={r.nilai}
                            type="button"
                            onClick={() => pilihRentang(r.nilai)}
                            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                              rentang === r.nilai ? "bg-violet text-white" : "bg-lilac-soft text-ink hover:bg-lemon"
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {rentang === "minggu" ? (
                      <div className="grid grid-cols-2 items-end gap-3">
                        <div className="min-w-0">
                          <label htmlFor="rekap-minggu-bulan-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                            Bulan
                          </label>
                          <input
                            id="rekap-minggu-bulan-mobile"
                            type="month"
                            value={dari.slice(0, 7)}
                            onChange={(e) => ubahBulanMingguan(e.target.value)}
                            className="mt-1.5 min-h-0! h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="rekap-minggu-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                            Minggu
                          </label>
                          <select
                            id="rekap-minggu-mobile"
                            value={mingguAktif}
                            onChange={(e) => ubahMinggu(Number(e.target.value))}
                            className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          >
                            {daftarMinggu.map((m) => (
                              <option key={m.ke} value={m.ke}>
                                {m.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ) : rentang === "bulan" ? (
                      <div>
                        <label htmlFor="rekap-bulan-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                          Pilih Bulan
                        </label>
                        <input
                          id="rekap-bulan-mobile"
                          type="month"
                          value={dari.slice(0, 7)}
                          onChange={(e) => ubahBulan(e.target.value)}
                          className="mt-1.5 min-h-0! h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 items-end gap-3">
                        <div className="min-w-0">
                          <label htmlFor="rekap-dari-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                            Dari Tanggal
                          </label>
                          <input
                            id="rekap-dari-mobile"
                            type="date"
                            value={dari}
                            onChange={(e) => ubahDari(e.target.value)}
                            className="mt-1.5 min-h-0! h-[42px] w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          />
                        </div>
                        <div className="min-w-0">
                          <label htmlFor="rekap-sampai-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                            Sampai Tanggal
                          </label>
                          <input
                            id="rekap-sampai-mobile"
                            type="date"
                            value={sampai}
                            min={dari}
                            onChange={(e) => ubahSampai(e.target.value)}
                            className="mt-1.5 min-h-0! h-[42px] w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Desktop Rekap: semua sejajar satu baris */}
                  <div className="hidden md:flex md:flex-wrap md:items-center md:justify-between md:gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {admin && daftarPengajar.length > 0 && (
                        <div className="flex shrink-0 items-center gap-2">
                          <label htmlFor="rekap-pengajar-desktop" className="text-xs font-semibold text-muted">
                            Pengajar
                          </label>
                          <select
                            id="rekap-pengajar-desktop"
                            value={pengajarAktif ?? ""}
                            onChange={(e) => pilihPengajar(e.target.value)}
                            className="h-[38px] cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          >
                            {daftarPengajar.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="flex shrink-0 flex-wrap gap-1 rounded-lg bg-lilac p-1" role="tablist" aria-label="Rentang rekap">
                        {PILIHAN_RENTANG.map((r) => (
                          <button
                            key={r.nilai}
                            type="button"
                            role="tab"
                            aria-selected={rentang === r.nilai}
                            onClick={() => pilihRentang(r.nilai)}
                            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                              rentang === r.nilai ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {rentang === "minggu" ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <label htmlFor="rekap-minggu-bulan-desktop" className="shrink-0 text-xs font-semibold text-muted">
                          Bulan
                        </label>
                        <input
                          id="rekap-minggu-bulan-desktop"
                          type="month"
                          value={dari.slice(0, 7)}
                          onChange={(e) => ubahBulanMingguan(e.target.value)}
                          className="min-h-0! h-[38px] w-auto! cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        />
                        <label htmlFor="rekap-minggu-desktop" className="shrink-0 text-xs font-semibold text-muted">
                          Minggu
                        </label>
                        <select
                          id="rekap-minggu-desktop"
                          value={mingguAktif}
                          onChange={(e) => ubahMinggu(Number(e.target.value))}
                          className="h-[38px] cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        >
                          {daftarMinggu.map((m) => (
                            <option key={m.ke} value={m.ke}>
                              {m.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    ) : rentang === "bulan" ? (
                      <div className="flex shrink-0 items-center gap-2">
                        <label htmlFor="rekap-bulan-desktop" className="shrink-0 text-xs font-semibold text-muted">
                          Bulan
                        </label>
                        <input
                          id="rekap-bulan-desktop"
                          type="month"
                          value={dari.slice(0, 7)}
                          onChange={(e) => ubahBulan(e.target.value)}
                          className="min-h-0! h-[38px] w-auto! cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        />
                      </div>
                    ) : (
                      <div className="flex shrink-0 items-center gap-2">
                        <label htmlFor="rekap-dari-desktop" className="shrink-0 text-xs font-semibold text-muted">
                          Dari
                        </label>
                        <input
                          id="rekap-dari-desktop"
                          type="date"
                          value={dari}
                          onChange={(e) => ubahDari(e.target.value)}
                          className="min-h-0! h-[38px] w-auto! rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        />
                        <label htmlFor="rekap-sampai-desktop" className="shrink-0 text-xs font-semibold text-muted">
                          s.d.
                        </label>
                        <input
                          id="rekap-sampai-desktop"
                          type="date"
                          value={sampai}
                          min={dari}
                          onChange={(e) => ubahSampai(e.target.value)}
                          className="min-h-0! h-[38px] w-auto! rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        />
                      </div>
                    )}
                  </div>
                </>
              )}

              {mode === "harian" && (
                <>
                  {admin && daftarPengajar.length > 0 && (
                    <div className="md:hidden">
                      <label htmlFor="absensi-pengajar-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                        Pengajar
                      </label>
                      <select
                        id="absensi-pengajar-mobile"
                        value={pengajarAktif ?? ""}
                        onChange={(e) => pilihPengajar(e.target.value)}
                        className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                      >
                        {daftarPengajar.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Mobile: dropdown Sesi Belajar & Tanggal Absensi sejajar 50:50 */}
                  <div className="grid grid-cols-2 items-end gap-3 md:hidden">
                    {sesiPengajar.length > 0 && (
                      <div className="min-w-0">
                        <label htmlFor="absensi-filter-sesi-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                          Sesi Belajar
                        </label>
                        <select
                          id="absensi-filter-sesi-mobile"
                          value={filterSesi}
                          onChange={(e) => setFilterSesi(e.target.value)}
                          className="mt-1.5 h-[42px] w-full cursor-pointer rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                        >
                          <option value="">Semua sesi</option>
                          {sesiPengajar.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.kelas} ({s.mulai}–{s.selesai})
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className="min-w-0">
                      <label htmlFor="absensi-tanggal-mobile" className="block text-xs font-semibold uppercase tracking-wide text-muted">
                        Tanggal Absensi
                      </label>
                      <input
                        id="absensi-tanggal-mobile"
                        type="date"
                        value={tanggal}
                        onChange={(e) => {
                          if (e.target.value) pilihTanggal(e.target.value);
                        }}
                        className="mt-1.5 min-h-0! h-[42px] w-full rounded-xl border border-lilac bg-lilac-soft/60 px-3 text-sm font-medium text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                      />
                    </div>
                  </div>

                  {tanggal !== hariIni && (
                    <div className="flex justify-end md:hidden">
                      <button type="button" onClick={() => pilihTanggal(hariIni)} className={tombolKecil}>
                        Kembali ke hari ini
                      </button>
                    </div>
                  )}

                  {/* Desktop: Pengajar (dropdown) & pill bar di kiri, sejajar satu baris dengan Tanggal Absensi di kanan */}
                  <div className="hidden md:flex md:flex-wrap md:items-center md:justify-between md:gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      {admin && daftarPengajar.length > 0 && (
                        <div className="flex shrink-0 items-center gap-2">
                          <label htmlFor="absensi-pengajar-desktop" className="text-xs font-semibold text-muted">
                            Pengajar
                          </label>
                          <select
                            id="absensi-pengajar-desktop"
                            value={pengajarAktif ?? ""}
                            onChange={(e) => pilihPengajar(e.target.value)}
                            className="h-[38px] cursor-pointer rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                          >
                            {daftarPengajar.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {sesiPengajar.length > 0 && (
                        <div className="flex shrink-0 flex-wrap gap-1 rounded-lg bg-lilac p-1" role="tablist" aria-label="Filter sesi belajar">
                          <button
                            type="button"
                            role="tab"
                            aria-selected={filterSesi === ""}
                            onClick={() => setFilterSesi("")}
                            className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                              filterSesi === "" ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
                            }`}
                          >
                            Semua
                          </button>
                          {sesiPengajar.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              role="tab"
                              aria-selected={filterSesi === s.id}
                              title={`${s.kelas} (${s.mulai}–${s.selesai})`}
                              onClick={() => setFilterSesi(s.id)}
                              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                                filterSesi === s.id ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
                              }`}
                            >
                              {s.kelas}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <label htmlFor="absensi-tanggal-desktop" className="text-xs font-semibold text-muted">
                        Tanggal
                      </label>
                      <input
                        id="absensi-tanggal-desktop"
                        type="date"
                        value={tanggal}
                        onChange={(e) => {
                          if (e.target.value) pilihTanggal(e.target.value);
                        }}
                        className="min-h-0! h-[38px] w-auto! rounded-full border border-lilac bg-lilac-soft/60 px-3.5 text-xs font-semibold text-ink focus:border-violet focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet/30"
                      />
                      {tanggal !== hariIni && (
                        <button type="button" onClick={() => pilihTanggal(hariIni)} className={tombolKecil}>
                          Hari ini
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
              </div>

              <div className="pt-2">
          {mode === "harian" ? (
            <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">Daftar Absensi · {pengajarAktif ?? "-"}</h2>
                    <p className="text-xs text-muted">
                      Tanggal {formatTglPendek(tanggal)}
                      {terkunci
                        ? " · Tersimpan (klik Edit Absensi untuk mengubah)"
                        : sedangEdit
                          ? " · Mode edit aktif"
                          : ringkas.belum > 0
                            ? ` · ${ringkas.belum} anak belum dipilih`
                            : " · Siap disimpan"}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={memuat || terkunci || barisTampil.length === 0}
                      onClick={tandaiSemuaHadir}
                      className={`${tombolKecil} disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      Tandai semua Hadir
                    </button>
                  </div>
                </div>

                {memuat ? (
                  <p className="mt-6 text-center text-sm text-muted">Memuat daftar siswa...</p>
                ) : barisTampil.length === 0 ? (
                  <p className="mt-6 rounded-panel bg-lilac-soft p-6 text-center text-sm text-muted">
                    Belum ada siswa aktif di sesi pengajar ini. Tambahkan anak lewat menu <b>Data Siswa</b>.
                  </p>
                ) : (
                  <>
                    {/* Tampilan Mobile */}
                    <ul className="mt-4 space-y-3 md:hidden">
                      {barisTampil.map((b, idx) => {
                        const sesi = sesiMap.get(b.sesiId);
                        return (
                          <li key={b.siswaId} className="rounded-card bg-lilac-soft/60 p-3.5">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <p className="font-semibold text-ink">
                                  {idx + 1}. {b.namaAnak}
                                </p>
                                <p className="text-xs font-medium text-violet">
                                  {sesi ? `${sesi.kelas} (${sesi.mulai}–${sesi.selesai})` : b.sesiId}
                                </p>
                              </div>
                            </div>
                            <div className="mt-2.5 grid gap-2">
                              <select
                                aria-label={`Absensi ${b.namaAnak}`}
                                value={b.status}
                                disabled={terkunci}
                                onChange={(e) => ubahBaris(b.siswaId, { status: e.target.value as StatusAbsensi | "" })}
                                className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet disabled:cursor-not-allowed disabled:opacity-80 ${gayaSelectStatus(b.status)}`}
                              >
                                <option value="">-- Pilih absensi --</option>
                                {PILIHAN_ABSENSI.map((p) => (
                                  <option key={p.nilai} value={p.nilai}>
                                    {p.label}
                                  </option>
                                ))}
                              </select>
                              {b.status === "izin" && (
                                <input
                                  type="text"
                                  value={b.catatan}
                                  maxLength={200}
                                  disabled={terkunci}
                                  onChange={(e) => ubahBaris(b.siswaId, { catatan: e.target.value })}
                                  placeholder="Alasan izin (opsional)..."
                                  className="w-full rounded-xl border border-garis bg-white px-3 py-2 text-xs text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-violet disabled:cursor-not-allowed disabled:opacity-80"
                                />
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Tampilan Desktop */}
                    <div className="mt-4 hidden overflow-x-auto rounded-panel bg-lilac-soft/50 md:block">
                      <table className="w-full min-w-[38rem] border-separate border-spacing-0 text-left text-sm">
                        <caption className="sr-only">Tabel absensi siswa</caption>
                        <thead>
                          <tr className="text-xs font-semibold uppercase tracking-wide text-muted">
                            <th scope="col" className="w-12 px-4 py-3">No</th>
                            <th scope="col" className="px-4 py-3">Nama Anak</th>
                            <th scope="col" className="px-4 py-3">Sesi Kelas</th>
                            <th scope="col" className="w-48 px-4 py-3">Absensi</th>
                            {adaIzin && <th scope="col" className="px-4 py-3">Catatan Izin</th>}
                          </tr>
                        </thead>
                        <tbody>
                          {barisTampil.map((b, idx) => {
                            const sesi = sesiMap.get(b.sesiId);
                            const sel = "border-t border-lilac px-4 py-3 align-middle";
                            return (
                              <tr key={b.siswaId} className="bg-white hover:bg-lemon/15">
                                <td className={`${sel} text-xs font-semibold text-muted`}>{idx + 1}</td>
                                <td className={`${sel} font-semibold text-ink`}>{b.namaAnak}</td>
                                <td className={sel}>
                                  <span className="inline-block rounded-full bg-lilac-soft px-2.5 py-1 text-xs font-semibold text-violet">
                                    {sesi ? `${sesi.kelas} · ${sesi.mulai}–${sesi.selesai}` : b.sesiId}
                                  </span>
                                </td>
                                <td className={sel}>
                                  <select
                                    aria-label={`Absensi ${b.namaAnak}`}
                                    value={b.status}
                                    disabled={terkunci}
                                    onChange={(e) => ubahBaris(b.siswaId, { status: e.target.value as StatusAbsensi | "" })}
                                    className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-violet disabled:cursor-not-allowed disabled:opacity-80 ${gayaSelectStatus(b.status)}`}
                                  >
                                    <option value="">-- Pilih absensi --</option>
                                    {PILIHAN_ABSENSI.map((p) => (
                                      <option key={p.nilai} value={p.nilai}>
                                        {p.label}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                {adaIzin && (
                                  <td className={sel}>
                                    {b.status === "izin" ? (
                                      <input
                                        type="text"
                                        value={b.catatan}
                                        maxLength={200}
                                        disabled={terkunci}
                                        onChange={(e) => ubahBaris(b.siswaId, { catatan: e.target.value })}
                                        placeholder="Alasan izin (opsional)..."
                                        className="w-full rounded-xl bg-lilac-soft/70 px-3 py-2 text-xs text-ink placeholder:text-muted/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet disabled:cursor-not-allowed disabled:opacity-80"
                                      />
                                    ) : (
                                      <span className="text-xs text-muted">–</span>
                                    )}
                                  </td>
                                )}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-lilac/60 pt-4">
                      {terkunci ? (
                        <button
                          type="button"
                          disabled={memuat || draft.length === 0}
                          onClick={() => {
                            setSedangEdit(true);
                            setGalat("");
                            setInfo("");
                          }}
                          className={tombolUtamaKecil}
                        >
                          Edit Absensi
                        </button>
                      ) : (
                        <>
                          {sudahTersimpan && (
                            <button type="button" disabled={menyimpan} onClick={batalEdit} className={tombolKecil}>
                              Batal
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={memuat || menyimpan || draft.length === 0}
                            onClick={() => void simpan()}
                            className={tombolUtamaKecil}
                          >
                            {menyimpan ? "Menyimpan..." : diubah ? "Simpan Absensi*" : "Simpan Absensi"}
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
            </>
          ) : (
            <>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-ink">Rekap Absensi · {pengajarAktif ?? "-"}</h2>
                    <p className="text-xs text-muted">
                      {rekap ? `${rekap.labelPeriode} (${formatTglPendek(rekap.mulai)} – ${formatTglPendek(rekap.selesai)})` : "Memuat periode..."}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={memuatRekap || rekapTampil.length === 0}
                    onClick={unduhCsvRekap}
                    className={tombolKecil}
                  >
                    Unduh CSV
                  </button>
                </div>

                {memuatRekap ? (
                  <p className="mt-6 text-center text-sm text-muted">Memuat rekap absensi...</p>
                ) : rekapTampil.length === 0 ? (
                  <p className="mt-6 rounded-panel bg-lilac-soft p-6 text-center text-sm text-muted">
                    Belum ada data siswa untuk periode ini.
                  </p>
                ) : (
                  <>
                    {/* Rekap Mobile */}
                    <ul className="mt-4 space-y-3 md:hidden">
                      {rekapTampil.map((b, idx) => (
                          <li key={b.siswaId} className="rounded-card bg-lilac-soft/60 p-3.5">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-semibold text-ink">
                                {idx + 1}. {b.namaAnak}
                              </p>
                              <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-violet">
                                {b.persenHadir !== null ? `${b.persenHadir}%` : "–"}
                              </span>
                            </div>
                            <div className="mt-2.5 grid grid-cols-3 gap-2 text-center text-xs">
                              <div className="rounded-xl bg-mint px-2 py-1.5">
                                <span className="block font-semibold text-ok">{b.hadir}</span>
                                <span className="text-[10px] font-semibold text-ok/80">Hadir</span>
                              </div>
                              <div className="rounded-xl bg-pink px-2 py-1.5">
                                <span className="block font-semibold text-[#b4235a]">{b.tidakHadir}</span>
                                <span className="text-[10px] font-semibold text-[#b4235a]/80">Tidak Hadir</span>
                              </div>
                              <div className="rounded-xl bg-lemon px-2 py-1.5">
                                <span className="block font-semibold text-ink">{b.izin}</span>
                                <span className="text-[10px] font-semibold text-ink/75">Izin</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => bukaDetailSiswa(b)}
                              className={`${tombolKecil} mt-2.5 w-full`}
                            >
                              Cek Detail
                            </button>
                          </li>
                      ))}
                    </ul>

                    {/* Rekap Desktop (akumulasi tanpa sesi) */}
                    <div className="mt-4 hidden overflow-x-auto rounded-panel bg-lilac-soft/50 md:block">
                      <table className="w-full min-w-[42rem] border-separate border-spacing-0 text-left text-sm">
                        <caption className="sr-only">Tabel rekap absensi siswa</caption>
                        <thead>
                          <tr className="text-xs font-semibold uppercase tracking-wide text-muted">
                            <th scope="col" className="w-12 px-4 py-3">No</th>
                            <th scope="col" className="px-4 py-3">Nama Anak</th>
                            <th scope="col" className="px-3 py-3 text-center">Hadir</th>
                            <th scope="col" className="px-3 py-3 text-center">Tidak Hadir</th>
                            <th scope="col" className="px-3 py-3 text-center">Izin</th>
                            <th scope="col" className="px-3 py-3 text-center">Total</th>
                            <th scope="col" className="px-3 py-3 text-center">Kehadiran</th>
                            <th scope="col" className="px-4 py-3 text-right">Deskripsi</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rekapTampil.map((b, idx) => {
                            const sel = "border-t border-lilac px-4 py-3 align-middle";
                            return (
                              <tr key={b.siswaId} className="bg-white hover:bg-lemon/15">
                                <td className={`${sel} text-xs font-semibold text-muted`}>{idx + 1}</td>
                                <td className={`${sel} font-semibold text-ink`}>{b.namaAnak}</td>
                                <td className="border-t border-lilac px-3 py-3 text-center align-middle">
                                  <span className="inline-block min-w-7 rounded-full bg-mint px-2 py-0.5 text-xs font-semibold text-ok">
                                    {b.hadir}
                                  </span>
                                </td>
                                <td className="border-t border-lilac px-3 py-3 text-center align-middle">
                                  <span className="inline-block min-w-7 rounded-full bg-pink px-2 py-0.5 text-xs font-semibold text-[#b4235a]">
                                    {b.tidakHadir}
                                  </span>
                                </td>
                                <td className="border-t border-lilac px-3 py-3 text-center align-middle">
                                  <span className="inline-block min-w-7 rounded-full bg-lemon px-2 py-0.5 text-xs font-semibold text-ink">
                                    {b.izin}
                                  </span>
                                </td>
                                <td className="border-t border-lilac px-3 py-3 text-center align-middle text-xs font-semibold text-muted">
                                  {b.total}
                                </td>
                                <td className="border-t border-lilac px-3 py-3 text-center align-middle">
                                  <span className="inline-block rounded-full bg-lilac px-2.5 py-1 text-xs font-semibold text-violet">
                                    {b.persenHadir !== null ? `${b.persenHadir}%` : "–"}
                                  </span>
                                </td>
                                <td className={`${sel} text-right`}>
                                  <button
                                    type="button"
                                    onClick={() => bukaDetailSiswa(b)}
                                    className={tombolKecil}
                                  >
                                    Cek Detail
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
            </>
          )}
            </div>
          </section>
        </>
      )}

      {detailSiswa && (
        <ModalAdmin
          posisi="kanan"
          judul={`Deskripsi Absensi · ${detailSiswa.namaAnak}`}
          subjudul={`${pengajarAktif ?? "-"} · ${rekap?.labelPeriode ?? `${formatTglPendek(dari)} – ${formatTglPendek(sampai)}`}`}
          onTutup={() => setDetailSiswa(null)}
        >
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-mint px-3 py-2">
                <span className="block text-base font-semibold text-ok">{detailSiswa.hadir}</span>
                <span className="text-[11px] font-semibold text-ok/80">Hadir</span>
              </div>
              <div className="rounded-xl bg-pink px-3 py-2">
                <span className="block text-base font-semibold text-[#b4235a]">{detailSiswa.tidakHadir}</span>
                <span className="text-[11px] font-semibold text-[#b4235a]/80">Tidak Hadir</span>
              </div>
              <div className="rounded-xl bg-lemon px-3 py-2">
                <span className="block text-base font-semibold text-ink">{detailSiswa.izin}</span>
                <span className="text-[11px] font-semibold text-ink/75">Izin</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1 rounded-lg bg-lilac p-1" role="tablist" aria-label="Filter detail absensi">
              {(
                [
                  { id: "semua", label: `Semua (${detailSiswa.total})` },
                  { id: "hadir", label: `Hadir (${detailSiswa.hadir})` },
                  { id: "tidak_hadir", label: `Tidak Hadir (${detailSiswa.tidakHadir})` },
                  { id: "izin", label: `Izin (${detailSiswa.izin})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={filterDetail === tab.id}
                  onClick={() => setFilterDetail(tab.id)}
                  className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    filterDetail === tab.id ? "bg-white font-semibold text-violet shadow-[0_1px_2px_rgb(29_27_38/0.08)]" : "text-muted hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {riwayatDetailTersaring.length === 0 ? (
              <p className="rounded-panel bg-lilac-soft p-5 text-center text-sm text-muted">
                {detailSiswa.total === 0
                  ? "Belum ada catatan absensi untuk anak ini pada rentang tanggal tersebut."
                  : "Tidak ada tanggal dengan status yang dipilih."}
              </p>
            ) : (
              <ul className="divide-y divide-lilac/70 rounded-card border border-lilac bg-lilac-soft/20">
                {riwayatDetailTersaring.map((item) => {
                  const infoBadge = badgeStatusRekap(item.status);
                  return (
                    <li key={item.tanggal} className="flex items-start justify-between gap-3 px-4 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="font-semibold text-ink">{formatHariTanggal(item.tanggal)}</p>
                        {item.catatan && (
                          <p className="mt-0.5 text-xs text-muted">Catatan: {item.catatan}</p>
                        )}
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${infoBadge.warna}`}>
                        {infoBadge.teks}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </ModalAdmin>
      )}

      {popupTersimpan && (
        <ModalAdmin
          judul="Absensi Tersimpan"
          subjudul={`${popupTersimpan.pengajar} · ${formatTglPendek(popupTersimpan.tanggal)}`}
          onTutup={() => setPopupTersimpan(null)}
          lebar="max-w-md"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-panel border border-garis p-3.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ok text-white">
                <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
                  <path
                    d="M5 10.5l3.2 3.2L15 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <p className="text-sm font-medium leading-relaxed text-ink">
                Data absensi sudah tersimpan. Tekan tombol <b>Edit Absensi</b> bila ingin mengubah data ini lagi.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="rounded-xl bg-mint px-3 py-2">
                <span className="block text-base font-semibold text-ok">{popupTersimpan.hadir}</span>
                <span className="text-[11px] font-semibold text-ok/80">Hadir</span>
              </div>
              <div className="rounded-xl bg-pink px-3 py-2">
                <span className="block text-base font-semibold text-[#b4235a]">{popupTersimpan.tidakHadir}</span>
                <span className="text-[11px] font-semibold text-[#b4235a]/80">Tidak Hadir</span>
              </div>
              <div className="rounded-xl bg-lemon px-3 py-2">
                <span className="block text-base font-semibold text-ink">{popupTersimpan.izin}</span>
                <span className="text-[11px] font-semibold text-ink/75">Izin</span>
              </div>
            </div>

            <div className="flex justify-end">
              <button type="button" onClick={() => setPopupTersimpan(null)} className={tombolUtamaKecil}>
                OK, Tutup
              </button>
            </div>
          </div>
        </ModalAdmin>
      )}
    </div>
  );
}
