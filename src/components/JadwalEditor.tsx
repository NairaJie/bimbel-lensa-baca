"use client";

import TabPil from "@/components/TabPil";
import TombolIkon, { IkonHapus, IkonUbah } from "@/components/TombolIkon";
import { useState } from "react";
import { HARI_BELAJAR_TEKS, KAPASITAS_MAKS } from "@/lib/hari";
import { hitungKursi, type JadwalConfig, type SlotConfigShape } from "@/lib/slotHelper";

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
  "w-full rounded-panel border border-garis bg-white px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet";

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
  config,
  onLihatKelas,
  menyimpan,
  aktif,
  tunggu,
  onLihatTunggu,
  onSimpan,
  onHapus,
}: {
  sesi: SlotConfigShape;
  config: JadwalConfig;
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

  const berubah = JSON.stringify(draft) !== JSON.stringify(sesi);
  // Angka slot dihitung otomatis (UC-U04): anak aktif di Data Siswa + daftar tunggu. Admin hanya mengatur kapasitas
  // dan bisa menutup pendaftaran sesi.
  const { anak, tunggu: tungguKursi, kosong } = hitungKursi(draft, config);
  const penuh = kosong === 0;

  function simpan() {
    onSimpan(draft);
  }

  function ubah<K extends keyof SlotConfigShape>(k: K, v: SlotConfigShape[K]) {
    setDraft((d) => {
      return { ...d, [k]: v };
    });
  }

  return (
    <li className={`rounded-panel border border-garis p-3 md:p-4 ${penuh ? "bg-lilac-soft" : "bg-white"}`}>
      <div className="grid grid-cols-2 gap-2.5 md:grid-cols-[8.5rem_8.5rem_1fr] md:gap-3">
        <label className="block text-xs font-semibold text-muted">
          Mulai
          <input
            type="time"
            value={keTime(draft.mulai)}
            onChange={(e) => ubah("mulai", e.target.value.replace(":", "."))}
            className={`${inputKecil} mt-1`}
          />
        </label>
        <label className="block text-xs font-semibold text-muted">
          Selesai
          <input
            type="time"
            value={keTime(draft.selesai)}
            onChange={(e) => ubah("selesai", e.target.value.replace(":", "."))}
            className={`${inputKecil} mt-1`}
          />
        </label>
        <div className="col-span-2 grid gap-2.5 sm:grid-cols-2 md:col-span-1 md:gap-3">
          <label className="block text-xs font-semibold text-muted">
            Nama sesi
            <input
              type="text"
              value={draft.kelas}
              maxLength={60}
              onChange={(e) => ubah("kelas", e.target.value)}
              className={`${inputKecil} mt-1`}
            />
          </label>
          <label className="block text-xs font-semibold text-muted">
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
            <span className="text-xs font-semibold text-muted">Kapasitas</span>
            <select
              value={draft.kapasitas}
              onChange={(e) => ubah("kapasitas", Number(e.target.value))}
              className="rounded-panel border border-garis bg-white px-2.5 py-1.5 text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-violet"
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
            <div className="flex gap-1.5" aria-hidden>
              {Array.from({ length: draft.kapasitas }, (_, i) => (
                <span
                  key={i}
                  className={`h-4 w-4 rounded-full border-2 ${
                    i < anak ? "border-violet bg-violet" : i < anak + tungguKursi ? "border-violet bg-lilac" : "border-ink bg-lemon"
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={onLihatKelas}
              title="Anak aktif di sesi ini, dihitung otomatis dari Data Siswa."
              className="cursor-pointer rounded-full bg-white px-3 py-1 text-xs font-semibold text-violet hover:bg-lemon"
            >
              {anak} anak di kelas →
            </button>
            <span className={`text-sm font-semibold ${penuh ? "text-muted" : "text-ok"}`}>
              {draft.tutup ? "Pendaftaran ditutup" : penuh ? "Penuh di website" : `${kosong} slot kosong di website`}
            </span>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted">
            <input
              type="checkbox"
              checked={Boolean(draft.tutup)}
              onChange={(e) => ubah("tutup", e.target.checked)}
              className="h-4 w-4 accent-violet"
            />
            Tutup pendaftaran sesi ini
          </label>

          {tunggu > 0 && (
            <button
              type="button"
              onClick={() => onLihatTunggu(sesi.id)}
              className="cursor-pointer rounded-full bg-lemon px-3 py-1 text-xs font-semibold text-ink hover:bg-white"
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
                className="cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
              >
                {menyimpan ? "Menyimpan..." : "Simpan"}
              </button>
              <button
                type="button"
                onClick={() => setDraft(sesi)}
                className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-lemon"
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
                className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                Ya, hapus sesi
              </button>
              <button
                type="button"
                onClick={() => setKonfirmasiHapus(false)}
                className="cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-ink hover:bg-lemon"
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

      {konfirmasiHapus && aktif > 0 && (
        <p className="mt-2 text-xs font-semibold text-[#b4235a]">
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
  // Form ganti nama: disimpan bersama nama pengajarnya, supaya pindah tab otomatis menutup form.
  const [gantiNama, setGantiNama] = useState<{ pengajar: string; teks: string } | null>(null);

  const pengajar = config.pengajar.includes(pengajarAktif) ? pengajarAktif : (config.pengajar[0] ?? "");
  const sesiPengajar = config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai));
  const statsPengajar = (nama: string) => {
    const daftar = config.sesi.filter((s) => s.pengajar === nama);
    const kapasitas = daftar.reduce((n, s) => n + s.kapasitas, 0);
    const kosong = daftar.reduce((n, s) => n + hitungKursi(s, config).kosong, 0);
    return { kapasitas, terisi: kapasitas - kosong, kosong };
  };
  const aktifDiPengajar = sesiPengajar.reduce((n, s) => n + (aktifPerSesi[s.id] ?? 0), 0);
  const totalKapasitasSemua = config.sesi.reduce((n, s) => n + s.kapasitas, 0);
  const totalTerisiSemua = config.sesi.reduce((n, s) => n + s.kapasitas - hitungKursi(s, config).kosong, 0);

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

  async function submitGantiNama() {
    if (!gantiNama) return;
    const baru = gantiNama.teks.replace(/\s+/g, " ").trim();
    if (baru.length < 2) {
      setError("Nama pengajar minimal 2 karakter.");
      return;
    }
    const hasil = await kirim({ aksi: "ganti_nama_pengajar", pengajar: gantiNama.pengajar, namaBaru: baru });
    if (hasil) {
      setPengajarAktif(baru);
      setGantiNama(null);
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
      <div className="lapis rounded-card bg-white p-4 md:rounded-card md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-display text-lg font-semibold text-ink md:text-xl">Jadwal &amp; slot sesi per pengajar</p>
          <span className="rounded-full bg-lilac px-3 py-1 text-xs font-semibold text-violet">
            Total semua pengajar: {totalTerisiSemua}/{totalKapasitasSemua} murid ({Math.max(0, totalKapasitasSemua - totalTerisiSemua)} kosong)
          </span>
        </div>
        <p className="mt-1.5 text-sm text-muted">
          Murid belajar setiap <strong>{HARI_BELAJAR_TEKS}</strong> pada jam sesi &amp; bersama pengajar yang sama (maks. 6 murid per sesi). Slot kosong di website dihitung otomatis: kapasitas dikurangi anak aktif di Data Siswa dan anak di <strong>daftar tunggu</strong>.
        </p>
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 md:mt-2">
          <p className="text-xs font-semibold text-violet">Terakhir diperbarui: {formatTanggal(config.diperbarui)}</p>
          <button
            type="button"
            onClick={() => onLihatKelas(pengajar)}
            className="cursor-pointer rounded-full bg-lilac px-3.5 py-1.5 text-xs font-semibold text-violet hover:bg-lemon"
          >
            Lihat isi kelas {pengajar} →
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-panel bg-pink px-4 py-3 text-sm font-semibold text-[#b4235a]" role="alert">
          {error}
        </p>
      )}

      <div className="lapis rounded-card bg-white p-3 sm:p-6 md:rounded-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabPil
            label="Daftar pengajar"
            nilai={pengajar}
            onPilih={(nama) => {
              setPengajarAktif(nama);
              setKonfirmasiHapusPengajar(false);
            }}
            opsi={config.pengajar.map((nama) => {
              const { kosong } = statsPengajar(nama);
              return { id: nama, label: nama, jumlah: kosong === 0 ? "Penuh" : `${kosong} kosong` };
            })}
          />

          <button
            type="button"
            onClick={() => setFormPengajarTerbuka((v) => !v)}
            className="shrink-0 cursor-pointer rounded-full bg-lemon px-4 py-2 text-xs font-semibold text-ink hover:bg-lilac-soft"
            aria-expanded={formPengajarTerbuka}
          >
            + Tambah pengajar
          </button>
        </div>

        {formPengajarTerbuka && (
          <div className="mt-4 flex flex-wrap items-end gap-3 rounded-panel bg-lilac-soft p-4">
            <label className="block text-xs font-semibold text-muted">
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
              className="cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
            >
              {menyimpan ? "Menyimpan..." : "Tambah"}
            </button>
            <button
              type="button"
              onClick={() => setFormPengajarTerbuka(false)}
              className="cursor-pointer rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:bg-lemon"
            >
              Batal
            </button>
          </div>
        )}

        {pengajar && (
          <div className="mt-4 md:mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                {gantiNama?.pengajar === pengajar ? (
                  <form
                    className="flex flex-wrap items-center gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitGantiNama();
                    }}
                  >
                    <label className="sr-only" htmlFor="ganti-nama-pengajar">
                      Nama baru {pengajar}
                    </label>
                    <input
                      id="ganti-nama-pengajar"
                      type="text"
                      maxLength={50}
                      autoFocus
                      value={gantiNama.teks}
                      onChange={(e) => setGantiNama({ pengajar, teks: e.target.value })}
                      className={`${inputKecil} w-48`}
                    />
                    <button
                      type="submit"
                      disabled={menyimpan || gantiNama.teks.trim().length < 2 || gantiNama.teks.trim() === pengajar}
                      className="cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
                    >
                      {menyimpan ? "Menyimpan..." : "Simpan"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGantiNama(null)}
                      className="cursor-pointer rounded-full bg-lilac px-3.5 py-2 text-xs font-semibold text-ink hover:bg-lemon"
                    >
                      Batal
                    </button>
                  </form>
                ) : (
                  <p className="flex flex-wrap items-center gap-2 font-display text-xl font-semibold text-ink">
                    {pengajar} <span className="text-sm font-semibold text-muted">({HARI_BELAJAR_TEKS})</span>
                    <TombolIkon label={`Ganti nama ${pengajar}`} onClick={() => setGantiNama({ pengajar, teks: pengajar })}>
                      <IkonUbah />
                    </TombolIkon>
                  </p>
                )}
                <p className="text-xs font-medium text-muted">
                  Terisi {statAktif.terisi} dari {statAktif.kapasitas} murid ({sesiPengajar.length} sesi)
                </p>
              </div>
              {konfirmasiHapusPengajar ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-[#b4235a]">
                    Hapus {pengajar} beserta {sesiPengajar.length} sesinya?
                    {aktifDiPengajar > 0 ? ` ${aktifDiPengajar} pendaftar aktif memilih sesi pengajar ini.` : ""}
                  </span>
                  <button
                    type="button"
                    disabled={menyimpan}
                    onClick={() => void submitHapusPengajar()}
                    className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                  >
                    Ya, hapus pengajar
                  </button>
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusPengajar(false)}
                    className="cursor-pointer rounded-full bg-lilac px-3.5 py-2 text-xs font-semibold text-ink hover:bg-lemon"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                config.pengajar.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setKonfirmasiHapusPengajar(true)}
                    className="cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold text-muted hover:bg-pink/60 hover:text-[#b4235a]"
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
                    key={`${s.id}|${s.mulai}|${s.selesai}|${s.kelas}|${s.usia}|${s.kapasitas}|${s.tutup ? 1 : 0}`}
                    sesi={s}
                    config={config}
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
              className="mt-4 cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-dark disabled:opacity-60"
            >
              + Tambah sesi untuk {pengajar}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
