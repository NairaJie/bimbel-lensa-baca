"use client";

import TombolIkon, { IkonHapus } from "@/components/TombolIkon";
import { useState } from "react";
import { HARI_BELAJAR_TEKS, KAPASITAS_MAKS } from "@/lib/hari";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";

type Props = {
  config: JadwalConfig;
  aktifPerSesi: Record<string, number>;
  tungguPerSesi: Record<string, number>;
  onLihatTunggu: (sesiId: string) => void;
  onLihatKelas: (pengajar: string) => void;
  pengajarAwal?: string;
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
  anakKelas,
  onLihatKelas,
  menyimpan,
  aktif,
  tunggu,
  onLihatTunggu,
  onSimpan,
  onHapus,
}: {
  sesi: SlotConfigShape;
  anakKelas?: number; // jumlah anak di Isi Kelas (hanya petunjuk, tidak mengubah angka terisi)
  onLihatKelas: () => void;
  menyimpan: boolean;
  aktif: number;
  tunggu: number;
  onLihatTunggu: (sesiId: string) => void;
  onSimpan: (s: SlotConfigShape) => void;
  onHapus: (id: string) => void;
}) {
  const [draft, setDraft] = useState<SlotConfigShape>(sesi);
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(false);
  const [konfirmasiBuka, setKonfirmasiBuka] = useState(false);

  const berubah = JSON.stringify(draft) !== JSON.stringify(sesi);
  const kosong = Math.max(0, draft.kapasitas - draft.terisi);
  const penuh = kosong === 0;
  // Slot di website diatur manual dari sini; Isi Kelas hanya pembanding. Bila admin membuka slot (kosong bertambah)
  // padahal kursi nyata di Isi Kelas lebih sedikit, minta konfirmasi dulu supaya tidak menerima pendaftar melebihi kelas.
  const kosongLama = Math.max(0, sesi.kapasitas - sesi.terisi);
  const kosongNyata = anakKelas === undefined ? null : Math.max(0, draft.kapasitas - anakKelas);
  const perluKonfirmasi = kosong > kosongLama && kosongNyata !== null && kosong > kosongNyata;

  function simpan() {
    if (perluKonfirmasi && !konfirmasiBuka) return setKonfirmasiBuka(true);
    setKonfirmasiBuka(false);
    onSimpan(draft);
  }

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
            Nama sesi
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

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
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
            <span className={`text-sm font-bold md:min-w-24 ${penuh ? "text-muted" : "text-ok"}`}>
              {penuh ? "Penuh" : `${kosong} slot kosong`}
            </span>
            {anakKelas !== undefined && (
              <button
                type="button"
                onClick={onLihatKelas}
                title="Jumlah anak yang tercatat di menu Isi Kelas. Angka Terisi di atas diatur manual dan tidak ikut berubah."
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold hover:bg-lemon ${
                  anakKelas < draft.terisi ? "bg-lemon text-ink" : "bg-white text-violet"
                }`}
              >
                Isi Kelas: {anakKelas} anak
                {anakKelas < draft.terisi ? ` · ${draft.terisi - anakKelas} kursi lebih longgar` : ""} →
              </button>
            )}
          </div>

          {tunggu > 0 && (
            <button
              type="button"
              onClick={() => onLihatTunggu(sesi.id)}
              className="cursor-pointer rounded-full bg-lemon px-3 py-1 text-xs font-bold text-ink hover:bg-white"
            >
              {tunggu} daftar tunggu →
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {berubah && (
            <>
              <button
                type="button"
                disabled={menyimpan}
                onClick={simpan}
                className="chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
              >
                {menyimpan ? "Menyimpan..." : "Simpan"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft(sesi);
                  setKonfirmasiBuka(false);
                }}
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
            <TombolIkon label="Hapus sesi" warna="bahaya" onClick={() => setKonfirmasiHapus(true)}>
              <IkonHapus />
            </TombolIkon>
          )}
        </div>
      </div>

      {konfirmasiBuka && perluKonfirmasi && kosongNyata !== null && (
        <div role="alertdialog" aria-label="Konfirmasi buka slot" className="mt-3 rounded-panel border-2 border-[#e3a900] bg-white p-3.5">
          <p className="text-sm font-bold text-ink">
            {kosongNyata === 0 ? "Isi Kelas sesi ini masih penuh." : `Isi Kelas sesi ini hanya punya ${kosongNyata} kursi kosong.`} Tetap buka slot?
          </p>
          <p className="mt-1 text-xs leading-snug text-muted">
            Website akan menampilkan <b className="text-ink">{kosong} slot kosong</b>, padahal di Isi Kelas tercatat {anakKelas} dari {draft.kapasitas} anak.
            Pastikan ada anak yang akan keluar atau anak daftar tunggu sudah diperhitungkan.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={menyimpan}
              onClick={simpan}
              className="cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white hover:bg-violet-dark disabled:opacity-60"
            >
              Ya, tetap buka slot
            </button>
            <button type="button" onClick={onLihatKelas} className="cursor-pointer rounded-full bg-lilac-soft px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon">
              Cek Isi Kelas
            </button>
            <button
              type="button"
              onClick={() => setKonfirmasiBuka(false)}
              className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-muted hover:bg-lemon"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {konfirmasiHapus && aktif > 0 && (
        <p className="mt-2 text-xs font-bold text-[#b4235a]">
          Ada {aktif} pendaftar aktif yang memilih sesi ini. Data mereka tetap ada, tetapi sesinya tidak akan muncul lagi di website.
        </p>
      )}
    </li>
  );
}

export default function JadwalEditor({
  config,
  aktifPerSesi,
  tungguPerSesi,
  onLihatTunggu,
  onLihatKelas,
  pengajarAwal,
  onChange,
  onTidakSah,
}: Props) {
  const [pengajarAktif, setPengajarAktif] = useState<string>(pengajarAwal ?? config.pengajar[0] ?? "");
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [formPengajarTerbuka, setFormPengajarTerbuka] = useState(false);
  const [pengajarBaru, setPengajarBaru] = useState("");
  const [salin, setSalin] = useState(true);
  const [konfirmasiHapusPengajar, setKonfirmasiHapusPengajar] = useState(false);

  const pengajar = config.pengajar.includes(pengajarAktif) ? pengajarAktif : (config.pengajar[0] ?? "");
  const sesiPengajar = config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai));
  const statsPengajar = (nama: string) => {
    const daftar = config.sesi.filter((s) => s.pengajar === nama);
    const kapasitas = daftar.reduce((n, s) => n + s.kapasitas, 0);
    const terisi = daftar.reduce((n, s) => n + Math.min(s.kapasitas, Math.max(0, s.terisi)), 0);
    return { kapasitas, terisi, kosong: Math.max(0, kapasitas - terisi) };
  };
  const aktifDiPengajar = sesiPengajar.reduce((n, s) => n + (aktifPerSesi[s.id] ?? 0), 0);
  const totalKapasitasSemua = config.sesi.reduce((n, s) => n + s.kapasitas, 0);
  const totalTerisiSemua = config.sesi.reduce((n, s) => n + Math.min(s.kapasitas, Math.max(0, s.terisi)), 0);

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

  async function submitTambahPengajar() {
    const nama = pengajarBaru.replace(/\s+/g, " ").trim();
    if (nama.length < 2) {
      setError("Nama pengajar minimal 2 karakter.");
      return;
    }
    const hasil = await kirim({
      aksi: "tambah_pengajar",
      pengajar: nama,
      salinDari: salin && pengajar ? pengajar : undefined,
    });
    if (hasil) {
      setPengajarAktif(nama);
      setFormPengajarTerbuka(false);
      setPengajarBaru("");
    }
  }

  async function submitHapusPengajar() {
    const hasil = await kirim({ aksi: "hapus_pengajar", pengajar });
    if (hasil) {
      setKonfirmasiHapusPengajar(false);
      setPengajarAktif(hasil.pengajar[0] ?? "");
    }
  }

  function tambahSesi() {
    const terakhir = sesiPengajar[sesiPengajar.length - 1];
    const mulai = terakhir ? terakhir.selesai : "08.00";
    const nomorBerikutnya = sesiPengajar.length + 1;
    return kirim({
      aksi: "tambah_sesi",
      pengajar,
      mulai,
      selesai: tambahMenit(mulai, 90),
      kelas: `Sesi ${nomorBerikutnya}`,
      usia: terakhir?.usia ?? "Mulai 4 tahun",
      kapasitas: KAPASITAS_MAKS,
      terisi: 0,
    });
  }

  const statAktif = statsPengajar(pengajar);

  return (
    <div className="space-y-3 md:space-y-5">
      <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-bold text-ink md:text-xl">Jadwal &amp; slot sesi per pengajar</p>
          <span className="rounded-full bg-lilac px-3 py-1 text-xs font-bold text-violet">
            Total semua pengajar: {totalTerisiSemua}/{totalKapasitasSemua} murid ({Math.max(0, totalKapasitasSemua - totalTerisiSemua)} kosong)
          </span>
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Murid belajar setiap <strong>{HARI_BELAJAR_TEKS}</strong> pada jam sesi &amp; bersama pengajar yang sama (maks. 6 murid per sesi). Jika suatu sesi ada kursi kosong, kurangi angka <strong>Terisi</strong> lalu tawarkan ke murid di <strong>daftar tunggu</strong>.
        </p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 md:mt-2">
          <p className="text-xs font-bold text-violet">Terakhir diperbarui: {formatTanggal(config.diperbarui)}</p>
          <button
            type="button"
            onClick={() => onLihatKelas(pengajar)}
            className="cursor-pointer rounded-full bg-lilac px-3.5 py-1.5 text-xs font-bold text-violet hover:bg-lemon"
          >
            Lihat isi kelas {pengajar} →
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
          {error}
        </p>
      )}

      <div className="lapis rounded-2xl bg-white p-3 [--edge:#bba8f2] sm:p-6 md:rounded-card">
        <div className="flex flex-wrap items-stretch gap-2">
          <div
            role="tablist"
            aria-label="Daftar pengajar"
            className="grid min-w-0 flex-1 gap-1.5 sm:gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.max(1, config.pengajar.length)}, minmax(0, 1fr))` }}
          >
            {config.pengajar.map((nama) => {
              const dipilih = nama === pengajar;
              const stat = statsPengajar(nama);
              return (
                <button
                  key={nama}
                  type="button"
                  role="tab"
                  aria-selected={dipilih}
                  onClick={() => {
                    setPengajarAktif(nama);
                    setKonfirmasiHapusPengajar(false);
                  }}
                  className={`pop flex cursor-pointer flex-col items-center gap-1.5 rounded-xl px-2 py-2.5 md:rounded-panel md:py-3 ${
                    dipilih ? "bg-violet text-white shadow-[0_4px_0_0_#3b2594]" : "bg-lilac hover:bg-lemon"
                  }`}
                >
                  <span className="font-display text-sm font-bold leading-none sm:text-lg">{nama}</span>
                  <span
                    className={`min-w-6 rounded-full px-2 py-1 text-[11px] font-bold leading-none ${
                      stat.kosong === 0 ? (dipilih ? "text-white" : "text-muted") : dipilih ? "bg-lemon text-ink" : "bg-white text-ink"
                    }`}
                  >
                    {stat.kosong === 0 ? "Penuh" : `${stat.kosong} kosong`}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFormPengajarTerbuka((v) => !v)}
            className="pop cursor-pointer rounded-xl bg-lemon px-4 py-2.5 text-sm font-bold text-ink hover:bg-paper max-md:w-full md:rounded-panel md:py-3"
            aria-expanded={formPengajarTerbuka}
          >
            + Tambah pengajar
          </button>
        </div>

        {formPengajarTerbuka && (
          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-panel bg-lilac-soft p-4">
            <label className="block text-xs font-bold text-muted">
              Nama pengajar
              <input
                type="text"
                maxLength={50}
                value={pengajarBaru}
                onChange={(e) => setPengajarBaru(e.target.value)}
                placeholder="Contoh: Miss Sari"
                className={`${inputKecil} mt-1 w-48`}
              />
            </label>
            {pengajar && sesiPengajar.length > 0 && (
              <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                <input type="checkbox" checked={salin} onChange={(e) => setSalin(e.target.checked)} className="h-5 w-5 accent-violet" />
                Salin 5 jam sesi dari {pengajar}
              </label>
            )}
            <button
              type="button"
              disabled={menyimpan || pengajarBaru.trim().length < 2}
              onClick={() => void submitTambahPengajar()}
              className="chunky cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
            >
              {menyimpan ? "Menyimpan..." : "Tambah"}
            </button>
            <button
              type="button"
              onClick={() => setFormPengajarTerbuka(false)}
              className="cursor-pointer rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-lemon"
            >
              Batal
            </button>
          </div>
        )}

        {pengajar && (
          <div role="tabpanel" className="mt-4 md:mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-display text-xl font-bold text-ink">
                  {pengajar} <span className="text-sm font-semibold text-muted">({HARI_BELAJAR_TEKS})</span>
                </p>
                <p className="text-xs font-medium text-muted">
                  Terisi {statAktif.terisi} dari {statAktif.kapasitas} murid ({sesiPengajar.length} sesi)
                </p>
              </div>
              {konfirmasiHapusPengajar ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[#b4235a]">
                    Hapus {pengajar} beserta {sesiPengajar.length} sesinya?
                    {aktifDiPengajar > 0 ? ` ${aktifDiPengajar} pendaftar aktif memilih sesi pengajar ini.` : ""}
                  </span>
                  <button
                    type="button"
                    disabled={menyimpan}
                    onClick={() => void submitHapusPengajar()}
                    className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    Ya, hapus pengajar
                  </button>
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusPengajar(false)}
                    className="cursor-pointer rounded-full bg-lilac px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                config.pengajar.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusPengajar(true)}
                    className="cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold text-muted hover:bg-pink/60 hover:text-[#b4235a]"
                  >
                    Hapus jadwal {pengajar}
                  </button>
                )
              )}
            </div>

            {sesiPengajar.length === 0 ? (
              <p className="mt-4 rounded-panel bg-lilac/60 px-5 py-6 text-center font-medium text-muted">
                Belum ada sesi untuk {pengajar}.
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5 md:mt-4 md:space-y-3">
                {sesiPengajar.map((s) => (
                  <BarisSesi
                    key={`${s.id}|${s.mulai}|${s.selesai}|${s.kelas}|${s.usia}|${s.kapasitas}|${s.terisi}`}
                    sesi={s}
                    anakKelas={config.anakPerSesi?.[s.id]}
                    onLihatKelas={() => onLihatKelas(pengajar)}
                    menyimpan={menyimpan}
                    aktif={aktifPerSesi[s.id] ?? 0}
                    tunggu={tungguPerSesi[s.id] ?? 0}
                    onLihatTunggu={onLihatTunggu}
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
              + Tambah sesi untuk {pengajar}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
