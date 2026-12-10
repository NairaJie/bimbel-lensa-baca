"use client";

import TombolIkon, { IkonNonaktif, IkonPindah } from "@/components/TombolIkon";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { kartu, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { buatPdfJadwal } from "@/lib/jadwalPdf";
import { unduhBlob } from "@/lib/pdfGambar";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";
import type { Siswa } from "@/lib/siswaStore";

// Isi Kelas: tampilan jadwal per pengajar dan sesi, diambil dari Data Siswa (data master anak).
// Di sini bisa pindah sesi, menonaktifkan anak (bukan hapus: data dan rapot tetap), dan mengunduh jadwal PDF.
// Tambah dan ubah data anak lewat Data Siswa.
type Props = {
  config: JadwalConfig;
  pengajarAwal?: string;
  onAturSesi?: (pengajar: string) => void; // buka Jadwal & Slot (Master) untuk mengubah jam, nama, kapasitas
  onBukaSiswa: (siswaId: string | null) => void; // buka Data Siswa (null = form tambah anak)
  onBerubah: () => void;
  onTidakSah: () => void;
};

function jam(s: SlotConfigShape): string {
  return `${s.mulai}–${s.selesai}`;
}

export default function KelasEditor({ config, pengajarAwal, onAturSesi, onBukaSiswa, onBerubah, onTidakSah: onTidakSahProp }: Props) {
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const onTidakSah = useCallback(() => tidakSahRef.current(), []);

  const [daftar, setDaftar] = useState<Siswa[] | null>(null);
  const [pengajar, setPengajar] = useState(pengajarAwal && config.pengajar.includes(pengajarAwal) ? pengajarAwal : (config.pengajar[0] ?? ""));
  const [pindahId, setPindahId] = useState<string | null>(null);
  const [sesiTujuan, setSesiTujuan] = useState("");
  const [nonaktifId, setNonaktifId] = useState<string | null>(null);
  const [alasan, setAlasan] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/siswa", { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { items?: Siswa[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat daftar anak.");
      setDaftar(data.items);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat daftar anak.");
    }
  }, [onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  const jumlahPerSesi = useMemo(() => {
    const m: Record<string, number> = {};
    for (const s of daftar ?? []) m[s.sesiId] = (m[s.sesiId] ?? 0) + 1;
    return m;
  }, [daftar]);

  const sesiPengajar = useMemo(
    () => config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai)),
    [config.sesi, pengajar],
  );
  const total = daftar?.length ?? 0;
  const kapasitasTotal = config.sesi.reduce((n, s) => n + s.kapasitas, 0);
  const sesiIdValid = new Set(config.sesi.map((s) => s.id));
  const tanpaSesi = (daftar ?? []).filter((s) => !sesiIdValid.has(s.sesiId));

  async function pindah(x: Siswa) {
    if (!sesiTujuan || sesiTujuan === x.sesiId) return setPindahId(null);
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const res = await fetch("/api/admin/siswa", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: x.id, namaAnak: x.namaAnak, namaOrtu: x.namaOrtu, noHp: x.noHp, sesiId: sesiTujuan, catatan: x.catatan }),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setGalat(data.error || "Gagal memindahkan anak.");
      const tujuan = config.sesi.find((s) => s.id === sesiTujuan);
      setInfo(`${x.namaAnak} dipindah ke ${tujuan ? `${tujuan.pengajar} · ${tujuan.kelas} (${jam(tujuan)})` : "sesi baru"}.`);
      setPindahId(null);
      await muat();
      onBerubah();
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  async function nonaktifkan(x: Siswa) {
    if (!alasan.trim()) return setGalat("Isi alasan singkat dulu.");
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const res = await fetch(`/api/admin/siswa/${x.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "nonaktif", alasan }),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) return setGalat(data.error || "Gagal menonaktifkan anak.");
      setInfo(`${x.namaAnak} dinonaktifkan dan keluar dari kelas. Aktifkan lagi lewat Data Siswa (saringan Nonaktif).`);
      setNonaktifId(null);
      await muat();
      onBerubah();
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  async function unduhJadwal() {
    if (!daftar) return;
    setSibuk(true);
    setGalat("");
    try {
      const gaya = getComputedStyle(document.documentElement);
      const font = {
        judul: gaya.getPropertyValue("--font-heading").trim() || "sans-serif",
        isi: gaya.getPropertyValue("--font-body").trim() || "sans-serif",
      };
      await Promise.all(
        [`700 30px ${font.judul}`, `800 30px ${font.judul}`, `400 20px ${font.isi}`, `500 20px ${font.isi}`].map((f) => document.fonts.load(f)),
      );
      const sekarang = new Date();
      const pdf = buatPdfJadwal(config, daftar.map((s) => ({ nama: s.namaAnak, sesiId: s.sesiId })), font, sekarang);
      const tgl = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(sekarang);
      unduhBlob(pdf, `jadwal-kelas-lensa-baca-${tgl}.pdf`);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat PDF jadwal.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div className="space-y-3 md:space-y-5">
      <div className={kartu}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-ink md:text-xl">Isi kelas per pengajar dan sesi</p>
            <p className="mt-0.5 text-xs text-muted md:text-sm">
              {daftar === null ? "Memuat..." : `${total} anak aktif dari ${kapasitasTotal} kursi.`} Data anak diambil dari Data Siswa.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={`${tombolKecil} !bg-lilac-soft`} onClick={() => onBukaSiswa(null)}>
              + Tambah anak di Data Siswa
            </button>
            <button type="button" disabled={sibuk || !daftar} className={tombolUtamaKecil} onClick={() => void unduhJadwal()}>
              {sibuk ? "Menyiapkan..." : "Unduh jadwal (PDF)"}
            </button>
          </div>
        </div>
        <p className="mt-3 rounded-panel bg-lilac-soft px-3 py-2.5 text-xs text-ink">
          <strong>Daftar ini tidak mengubah angka slot di website.</strong> Angka slot dibuka manual di menu Jadwal &amp; Slot saat bimbel
          siap menerima pendaftar baru.
          {onAturSesi && (
            <>
              {" "}Mengubah jam, nama, atau kapasitas sesi:{" "}
              <button type="button" onClick={() => onAturSesi(pengajar)} className="cursor-pointer font-bold text-violet underline">
                Jadwal &amp; Slot
              </button>
              .
            </>
          )}
        </p>
      </div>

      {galat && <p className={pesanGalat} role="alert">{galat}</p>}
      {info && <p className={pesanOk} role="status">{info}</p>}
      {tanpaSesi.length > 0 && (
        <p className={pesanGalat} role="alert">
          {tanpaSesi.length} anak berada di sesi yang sudah tidak ada di jadwal ({tanpaSesi.map((s) => s.namaAnak).join(", ")}). Pindahkan
          lewat Data Siswa.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {config.pengajar.map((p) => {
          const n = config.sesi.filter((s) => s.pengajar === p).reduce((a, s) => a + (jumlahPerSesi[s.id] ?? 0), 0);
          const aktif = p === pengajar;
          return (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPengajar(p);
                setPindahId(null);
              }}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold ${
                aktif ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]" : "bg-white text-ink hover:bg-lemon"
              }`}
            >
              {p} <span className={aktif ? "text-white/80" : "text-muted"}>· {n} anak</span>
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {sesiPengajar.map((s) => {
          const anak = (daftar ?? []).filter((x) => x.sesiId === s.id);
          const penuh = anak.length >= s.kapasitas;
          const kosong = Math.max(0, s.kapasitas - anak.length);
          return (
            <section key={s.id} className={kartu}>
              <header className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-display text-base font-bold text-ink">{s.kelas}</p>
                  <p className="text-xs font-medium text-muted">
                    {jam(s)}
                    {s.usia && ` · ${s.usia}`}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${penuh ? "bg-lilac text-muted" : "bg-mint text-ok"}`}>
                  {anak.length}/{s.kapasitas}
                  {penuh ? " penuh" : ""}
                </span>
              </header>
              <ol className="mt-3 space-y-1">
                {anak.map((x, i) => (
                  <li key={x.id} className="rounded-xl bg-lilac-soft/60 px-2.5 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="w-5 shrink-0 text-right text-xs font-bold text-muted">{i + 1}.</span>
                      <button
                        type="button"
                        onClick={() => onBukaSiswa(x.id)}
                        className="min-w-0 flex-1 cursor-pointer truncate text-left text-sm font-bold text-ink hover:text-violet"
                        title="Buka di Data Siswa"
                      >
                        {x.namaAnak}
                        {x.namaOrtu && <span className="ml-1.5 text-xs font-medium text-muted">· {x.namaOrtu}</span>}
                      </button>
                      {pindahId !== x.id && nonaktifId !== x.id && (
                        <span className="flex shrink-0 gap-1">
                          <TombolIkon
                            label="Pindah sesi"
                            onClick={() => {
                              setPindahId(x.id);
                              setNonaktifId(null);
                              setSesiTujuan(x.sesiId);
                              setGalat("");
                              setInfo("");
                            }}
                          >
                            <IkonPindah />
                          </TombolIkon>
                          <TombolIkon
                            label="Nonaktifkan"
                            warna="bahaya"
                            onClick={() => {
                              setNonaktifId(x.id);
                              setPindahId(null);
                              setAlasan("");
                              setGalat("");
                              setInfo("");
                            }}
                          >
                            <IkonNonaktif />
                          </TombolIkon>
                        </span>
                      )}
                    </div>
                    {nonaktifId === x.id && (
                      <div className="mt-2 space-y-1.5 rounded-xl border-2 border-pink bg-white p-2.5 pl-3" role="alertdialog" aria-label={`Nonaktifkan ${x.namaAnak}`}>
                        <p className="text-xs font-bold text-ink">Nonaktifkan {x.namaAnak}?</p>
                        <p className="text-[11px] leading-snug text-muted">
                          Anak keluar dari kelas ini dan kursinya terbuka. Data, rapot, dan akun orang tua tetap tersimpan; bisa diaktifkan lagi di Data Siswa.
                        </p>
                        <input
                          value={alasan}
                          maxLength={200}
                          onChange={(e) => setAlasan(e.target.value)}
                          placeholder="Alasan singkat (wajib), mis. cuti sakit"
                          className="w-full rounded-panel border border-lilac bg-white px-2 py-1.5 text-xs font-medium text-ink"
                          aria-label="Alasan nonaktif"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          <button type="button" disabled={sibuk || !alasan.trim()} className={`${tombolKecil} !bg-pink !py-1.5 disabled:opacity-50`} onClick={() => void nonaktifkan(x)}>
                            Ya, nonaktifkan
                          </button>
                          <button type="button" className={`${tombolKecil} !bg-lilac-soft !py-1.5`} onClick={() => setNonaktifId(null)}>
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                    {pindahId === x.id && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 pl-7">
                        <select
                          value={sesiTujuan}
                          onChange={(e) => setSesiTujuan(e.target.value)}
                          className="w-full basis-full rounded-panel border border-lilac bg-white px-2 py-1.5 text-xs font-medium text-ink"
                          aria-label={`Sesi tujuan ${x.namaAnak}`}
                        >
                          {config.sesi.map((t) => {
                            const n = jumlahPerSesi[t.id] ?? 0;
                            const tPenuh = n >= t.kapasitas && t.id !== x.sesiId;
                            return (
                              <option key={t.id} value={t.id} disabled={tPenuh}>
                                {t.pengajar} · {t.kelas} ({jam(t)}) · {n}/{t.kapasitas}
                                {tPenuh ? " penuh" : ""}
                              </option>
                            );
                          })}
                        </select>
                        <button type="button" disabled={sibuk || sesiTujuan === x.sesiId} className={`${tombolUtamaKecil} !py-1.5`} onClick={() => void pindah(x)}>
                          Pindahkan
                        </button>
                        <button type="button" className={`${tombolKecil} !bg-white !py-1.5`} onClick={() => setPindahId(null)}>
                          Batal
                        </button>
                      </div>
                    )}
                  </li>
                ))}
                {kosong > 0 && (
                  <li className="px-2.5 py-1.5 text-xs italic text-muted">
                    {kosong} kursi kosong
                  </li>
                )}
              </ol>
            </section>
          );
        })}
        {sesiPengajar.length === 0 && <p className={`${kartu} text-sm text-muted`}>Pengajar ini belum punya sesi.</p>}
      </div>
    </div>
  );
}
