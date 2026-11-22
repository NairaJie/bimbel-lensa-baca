"use client";

import { useState } from "react";
import { HARI_MINGGU, KAPASITAS_MAKS, urutHari } from "@/lib/hari";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";

type Props = {
  config: JadwalConfig;
  aktifPerSesi: Record<string, number>; // jumlah pendaftar aktif per id sesi, untuk peringatan saat menghapus
  onChange: (config: JadwalConfig) => void;
  onTidakSah: () => void;
};

const inputKecil =
  "w-full rounded-panel bg-white px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet";

function keTime(jam: string): string {
  return jam.replace(".", ":");
}

function tambahMenit(jam: string, menit: number): string {
  const [j, m] = jam.split(".").map(Number);
  const total = Math.min(23 * 60 + 59, j * 60 + m + menit);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}.${String(total % 60).padStart(2, "0")}`;
}

function formatTanggal(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(d);
}

function BarisSesi({
  sesi,
  menyimpan,
  aktif,
  onSimpan,
  onHapus,
}: {
  sesi: SlotConfigShape;
  menyimpan: boolean;
  aktif: number;
  onSimpan: (s: SlotConfigShape) => void;
  onHapus: (id: string) => void;
}) {
  const [draft, setDraft] = useState<SlotConfigShape>(sesi);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);

  const berubah = JSON.stringify(draft) !== JSON.stringify(sesi);
  const kosong = Math.max(0, draft.kapasitas - draft.terisi);
  const penuh = kosong === 0;

  function ubah<K extends keyof SlotConfigShape>(k: K, v: SlotConfigShape[K]) {
    setDraft((d) => {
      const baru = { ...d, [k]: v };
      if (baru.terisi > baru.kapasitas) baru.terisi = baru.kapasitas;
      return baru;
    });
  }

  return (
    <li className={`rounded-xl p-3 md:rounded-panel md:p-4 ${penuh ? "bg-lilac/60" : "bg-mint/70"}`}>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-[8.5rem_8.5rem_1fr] md:gap-3">
        <label className="block text-xs font-bold text-muted">
          Mulai
          <input
            type="time"
            value={keTime(draft.mulai)}
            onChange={(e) => ubah("mulai", e.target.value.replace(":", "."))}
            className={`${inputKecil} mt-1`}
          />
        </label>
        <label className="block text-xs font-bold text-muted">
          Selesai
          <input
            type="time"
            value={keTime(draft.selesai)}
            onChange={(e) => ubah("selesai", e.target.value.replace(":", "."))}
            className={`${inputKecil} mt-1`}
          />
        </label>
        <div className="col-span-2 grid gap-2.5 sm:grid-cols-2 md:col-span-1 md:gap-3">
          <label className="block text-xs font-bold text-muted">
            Nama sesi / kelas
            <input
              type="text"
              value={draft.kelas}
              maxLength={60}
              onChange={(e) => ubah("kelas", e.target.value)}
              className={`${inputKecil} mt-1`}
            />
          </label>
          <label className="block text-xs font-bold text-muted">
            Keterangan usia
            <input
              type="text"
              value={draft.usia}
              maxLength={30}
              onChange={(e) => ubah("usia", e.target.value)}
              className={`${inputKecil} mt-1`}
            />
          </label>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4">
          {/* Kapasitas */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-muted">Kapasitas</span>
            <select
              value={draft.kapasitas}
              onChange={(e) => ubah("kapasitas", Number(e.target.value))}
              className="rounded-panel bg-white px-2.5 py-1.5 text-sm font-bold text-ink focus:outline-none focus:ring-2 focus:ring-violet"
              aria-label="Kapasitas sesi"
            >
              {Array.from({ length: KAPASITAS_MAKS }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>

          {/* Murid terisi: sama dengan titik-titik di papan slot website */}
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-bold text-muted">Terisi</span>
            <button
              type="button"
              onClick={() => ubah("terisi", Math.max(0, draft.terisi - 1))}
              disabled={draft.terisi <= 0}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-lg font-bold text-ink hover:bg-lemon disabled:opacity-40"
              aria-label="Kurangi murid terisi"
            >
              −
            </button>
            <div className="flex gap-1.5" aria-hidden>
              {Array.from({ length: draft.kapasitas }, (_, i) => (
                <span
                  key={i}
                  className={`h-4 w-4 rounded-full border-2 ${i < draft.terisi ? "border-violet bg-violet" : "border-ink bg-lemon"}`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => ubah("terisi", Math.min(draft.kapasitas, draft.terisi + 1))}
              disabled={draft.terisi >= draft.kapasitas}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white text-lg font-bold text-ink hover:bg-lemon disabled:opacity-40"
              aria-label="Tambah murid terisi"
            >
              +
            </button>
            <span className={`min-w-24 text-sm font-bold ${penuh ? "text-muted" : "text-ok"}`}>
              {penuh ? "Penuh" : `${kosong} slot kosong`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {berubah && (
            <>
              <button
                type="button"
                disabled={menyimpan}
                onClick={() => onSimpan(draft)}
                className="chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
              >
                {menyimpan ? "Menyimpan..." : "Simpan"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(sesi)}
                className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
              >
                Batal
              </button>
            </>
          )}
          {konfirmasiHapus ? (
            <>
              <button
                type="button"
                disabled={menyimpan}
                onClick={() => onHapus(sesi.id)}
                className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
              >
                Ya, hapus sesi
              </button>
              <button
                type="button"
                onClick={() => setKonfirmasiHapus(false)}
                className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
              >
                Batal
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setKonfirmasiHapus(true)}
              className="cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold text-muted hover:bg-pink/60 hover:text-[#b4235a]"
            >
              Hapus sesi
            </button>
          )}
        </div>
      </div>

      {konfirmasiHapus && aktif > 0 && (
        <p className="mt-2 text-xs font-bold text-[#b4235a]">
          Ada {aktif} pendaftar aktif yang memilih sesi ini. Data mereka tetap ada, tetapi sesinya tidak akan muncul lagi di website.
        </p>
      )}
    </li>
  );
}

export default function JadwalEditor({ config, aktifPerSesi, onChange, onTidakSah }: Props) {
  const [hariAktif, setHariAktif] = useState<string>(config.hari[0] ?? "");
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [formHariTerbuka, setFormHariTerbuka] = useState(false);
  const [hariBaru, setHariBaru] = useState("");
  const [salin, setSalin] = useState(true);
  const [konfirmasiHapusHari, setKonfirmasiHapusHari] = useState(false);

  const hari = config.hari.includes(hariAktif) ? hariAktif : (config.hari[0] ?? "");
  const sesiHari = config.sesi.filter((s) => s.hari === hari).sort((a, b) => a.mulai.localeCompare(b.mulai));
  const hariTersedia = HARI_MINGGU.filter((h) => !config.hari.includes(h));
  const kosongHari = (h: string) =>
    config.sesi.filter((s) => s.hari === h).reduce((n, s) => n + Math.max(0, s.kapasitas - s.terisi), 0);
  const aktifDiHari = sesiHari.reduce((n, s) => n + (aktifPerSesi[s.id] ?? 0), 0);

  async function kirim(aksi: Record<string, unknown>): Promise<JadwalConfig | null> {
    setMenyimpan(true);
    setError("");
    try {
      const res = await fetch("/api/admin/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(aksi),
      });
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; config?: JadwalConfig };
      if (!res.ok || !data.config) {
        setError(data.error || "Gagal menyimpan jadwal.");
        return null;
      }
      onChange(data.config);
      return data.config;
    } catch {
      setError("Gagal terhubung ke server.");
      return null;
    } finally {
      setMenyimpan(false);
    }
  }

  async function tambahHari() {
    if (!hariBaru) return;
    const hasil = await kirim({ aksi: "tambah_hari", hari: hariBaru, salinDari: salin && hari ? hari : undefined });
    if (hasil) {
      setHariAktif(hariBaru);
      setFormHariTerbuka(false);
      setHariBaru("");
    }
  }

  async function hapusHari() {
    const hasil = await kirim({ aksi: "hapus_hari", hari });
    if (hasil) {
      setKonfirmasiHapusHari(false);
      setHariAktif(hasil.hari[0] ?? "");
    }
  }

  function tambahSesi() {
    const terakhir = sesiHari[sesiHari.length - 1];
    const mulai = terakhir ? terakhir.selesai : "08.00";
    return kirim({
      aksi: "tambah_sesi",
      hari,
      mulai,
      selesai: tambahMenit(mulai, 90),
      kelas: terakhir?.kelas ?? "Kelas Pra Sekolah",
      usia: terakhir?.usia ?? "Mulai 4 tahun",
      kapasitas: KAPASITAS_MAKS,
      terisi: 0,
    });
  }

  return (
    <div className="space-y-3 md:space-y-5">
      <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
        <p className="font-display text-lg font-bold text-ink md:text-xl">Jadwal &amp; slot sesi</p>
        <p className="mt-1 text-sm text-muted md:hidden">Ubah jam, kapasitas, dan jumlah murid terisi. Perubahan langsung tampil di website.</p>
        <p className="mt-1 hidden text-sm text-muted md:block">
          Tampilan ini mengikuti papan slot di website. Angka <strong>terisi</strong> diubah di sini oleh admin, tidak
          berkurang otomatis dari pendaftar online. Perubahan langsung tampil di website dan formulir pendaftaran.
        </p>
        <p className="mt-1.5 text-xs font-bold text-violet md:mt-2">Terakhir diperbarui: {formatTanggal(config.diperbarui)}</p>
      </div>

      {error && (
        <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
          {error}
        </p>
      )}

      <div className="lapis rounded-2xl bg-white p-3 [--edge:#bba8f2] sm:p-6 md:rounded-card">
        {/* Tab hari: jumlah kolom menyesuaikan jumlah hari, sama seperti di website */}
        <div className="flex flex-wrap items-stretch gap-2">
          <div
            role="tablist"
            aria-label="Hari belajar"
            className="grid min-w-0 flex-1 gap-1.5 sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, config.hari.length)}, minmax(0, 1fr))` }}
          >
            {config.hari.map((h) => {
              const dipilih = h === hari;
              const kosong = kosongHari(h);
              return (
                <button
                  key={h}
                  type="button"
                  role="tab"
                  aria-selected={dipilih}
                  onClick={() => {
                    setHariAktif(h);
                    setKonfirmasiHapusHari(false);
                  }}
                  className={`pop flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-1 py-2 md:rounded-panel md:py-3 ${
                    dipilih ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594]" : "bg-lilac hover:bg-lemon"
                  }`}
                >
                  <span className="font-display text-base font-bold leading-none sm:text-lg">
                    <span className="sm:hidden">{h.slice(0, 3)}</span>
                    <span className="hidden sm:inline">{h}</span>
                  </span>
                  <span
                    className={`min-w-6 rounded-full px-2 py-1 text-xs font-bold leading-none ${
                      kosong === 0 ? (dipilih ? "text-white" : "text-muted") : dipilih ? "bg-lemon text-ink" : "bg-white text-ink"
                    }`}
                  >
                    {kosong === 0 ? <><span className="md:hidden">0</span><span className="max-md:hidden">Penuh</span></> : kosong}
                  </span>
                </button>
              );
            })}
          </div>

          {hariTersedia.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setFormHariTerbuka((v) => !v);
                setHariBaru(hariTersedia[0]);
              }}
              className="pop cursor-pointer rounded-xl bg-lemon px-4 py-2.5 text-sm font-bold text-ink hover:bg-paper max-md:w-full md:rounded-panel md:py-3"
              aria-expanded={formHariTerbuka}
            >
              + Tambah hari
            </button>
          )}
        </div>

        {formHariTerbuka && (
          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-panel bg-lilac-soft p-4">
            <label className="block text-xs font-bold text-muted">
              Hari
              <select value={hariBaru} onChange={(e) => setHariBaru(e.target.value)} className={`${inputKecil} mt-1 w-40`}>
                {hariTersedia
                  .slice()
                  .sort((a, b) => urutHari(a) - urutHari(b))
                  .map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
              </select>
            </label>
            {hari && sesiHari.length > 0 && (
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input type="checkbox" checked={salin} onChange={(e) => setSalin(e.target.checked)} className="h-5 w-5 accent-violet" />
                Salin jam sesi dari {hari}
              </label>
            )}
            <button
              type="button"
              disabled={menyimpan || !hariBaru}
              onClick={() => void tambahHari()}
              className="chunky cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
            >
              {menyimpan ? "Menyimpan..." : "Tambah"}
            </button>
            <button
              type="button"
              onClick={() => setFormHariTerbuka(false)}
              className="cursor-pointer rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-lemon"
            >
              Batal
            </button>
          </div>
        )}

        {hari && (
          <div role="tabpanel" className="mt-3 md:mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-display text-xl font-bold text-ink">{hari}</p>
              {konfirmasiHapusHari ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#b4235a]">
                    Hapus {hari} beserta {sesiHari.length} sesinya?
                    {aktifDiHari > 0 ? ` ${aktifDiHari} pendaftar aktif memilih sesi di hari ini.` : ""}
                  </span>
                  <button
                    type="button"
                    disabled={menyimpan}
                    onClick={() => void hapusHari()}
                    className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    Ya, hapus hari
                  </button>
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusHari(false)}
                    className="cursor-pointer rounded-full bg-lilac px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                config.hari.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusHari(true)}
                    className="cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold text-muted hover:bg-pink/60 hover:text-[#b4235a]"
                  >
                    Hapus hari {hari}
                  </button>
                )
              )}
            </div>

            {sesiHari.length === 0 ? (
              <p className="mt-4 rounded-panel bg-lilac/60 px-5 py-6 text-center font-medium text-muted">
                Belum ada sesi di hari ini.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5 md:mt-4 md:space-y-3">
                {sesiHari.map((s) => (
                  <BarisSesi
                    key={`${s.id}|${s.mulai}|${s.selesai}|${s.kelas}|${s.usia}|${s.kapasitas}|${s.terisi}`}
                    sesi={s}
                    menyimpan={menyimpan}
                    aktif={aktifPerSesi[s.id] ?? 0}
                    onSimpan={(d) => void kirim({ ...d, aksi: "ubah_sesi", id: s.id })}
                    onHapus={(id) => void kirim({ aksi: "hapus_sesi", id })}
                  />
                ))}
              </ul>
            )}

            <button
              type="button"
              disabled={menyimpan}
              onClick={() => void tambahSesi()}
              className="chunky mt-4 cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
            >
              + Tambah sesi di {hari}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
