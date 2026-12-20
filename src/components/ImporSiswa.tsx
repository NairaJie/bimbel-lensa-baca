"use client";

import { useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";

type Hasil = {
  jumlahBaru: number;
  dilewati: { baris: number; namaAnak: string }[];
  totalDilewati: number;
  contoh: { baris: number; namaAnak: string; namaOrtu: string }[];
  bisaDisimpan: boolean;
  tersimpan: number;
  galat: { baris: number; pesan: string }[];
  totalGalat: number;
  galatSesi: string[];
  perSesi: { label: string; jumlah: number; sudahAda: number; kapasitas: number }[];
};

// Impor data siswa dari CSV (Master): pilih file → pratinjau dan cek kesalahan → simpan.
export default function ImporSiswa({ onTutup, onTersimpan, onTidakSah }: { onTutup: () => void; onTersimpan: () => void; onTidakSah: () => void }) {
  const [csv, setCsv] = useState("");
  const [namaFile, setNamaFile] = useState("");
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [selesai, setSelesai] = useState(0);

  async function kirim(teks: string, simpan: boolean) {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch("/api/admin/siswa/impor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: teks, simpan }),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as Hasil & { error?: string };
      if (!res.ok) {
        setHasil(null);
        return setGalat(data.error || "Gagal memeriksa file.");
      }
      if (simpan) {
        setSelesai(data.tersimpan);
        onTersimpan();
      } else setHasil(data);
    } catch {
      setGalat("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  async function pilihFile(f: File | undefined) {
    if (!f) return;
    setHasil(null);
    setSelesai(0);
    if (f.size > 500_000) return setGalat("File terlalu besar (maks. sekitar 500 baris).");
    if (!/\.(csv|txt)$/i.test(f.name)) return setGalat("Pilih file .csv. Dari Excel: File → Simpan Sebagai → CSV.");
    const teks = await f.text();
    setNamaFile(f.name);
    setCsv(teks);
    void kirim(teks, false);
  }

  return (
    <ModalAdmin judul="Impor data siswa" subjudul="Tambah banyak anak sekaligus dari file CSV (bisa dibuat di Excel atau Google Sheets)." onTutup={onTutup} lebar="max-w-2xl">
      {selesai > 0 ? (
        <div className="space-y-3">
          <p className={pesanOk} role="status">{selesai} anak berhasil ditambahkan ke Data Siswa.</p>
          <p className="text-xs text-muted">
            Akun orang tua belum dibuat otomatis untuk anak hasil impor. Buat per anak lewat tombol &ldquo;Buat akun orang tua&rdquo; di detail anak.
          </p>
          <button type="button" className={tombolUtamaKecil} onClick={onTutup}>Selesai</button>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
            <li>
              {/* Unduhan berkas CSV dari API, bukan navigasi halaman. */}
              <a href="/api/admin/siswa/ekspor?format=templat" download className="font-semibold text-violet underline">Unduh templat</a>, isi satu
              baris per anak. Kolom wajib: Nama anak, Pengajar, Sesi (contoh &ldquo;Sesi 1&rdquo; atau jam &ldquo;08.00&rdquo;).
            </li>
            <li>Tanggal pakai format 21/08/2019. Tanggal masuk kosong = hari ini.</li>
            <li>Anak yang sudah tercatat (nama dan nomor HP sama) otomatis dilewati, jadi file ekspor bisa diimpor ulang dengan aman.</li>
          </ol>
          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-panel border-2 border-dashed border-lilac bg-lilac-soft/50 px-4 py-5 text-sm font-semibold text-violet hover:bg-lemon/40">
            <input type="file" accept=".csv,text/csv,.txt" className="sr-only" onChange={(e) => void pilihFile(e.target.files?.[0])} />
            {namaFile ? `File: ${namaFile} (ganti)` : "Pilih file CSV"}
          </label>

          {sibuk && <p className="text-xs text-muted">Memeriksa...</p>}
          {galat && <p className={pesanGalat} role="alert">{galat}</p>}

          {hasil && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-panel bg-mint/60 p-2">
                  <p className="text-[11px] font-semibold text-muted">Akan ditambah</p>
                  <p className="font-display text-xl font-semibold text-ok">{hasil.jumlahBaru}</p>
                </div>
                <div className="rounded-panel bg-lilac-soft p-2">
                  <p className="text-[11px] font-semibold text-muted">Sudah ada (dilewati)</p>
                  <p className="font-display text-xl font-semibold text-ink">{hasil.totalDilewati}</p>
                </div>
                <div className={`rounded-panel p-2 ${hasil.totalGalat + hasil.galatSesi.length > 0 ? "bg-pink" : "bg-lilac-soft"}`}>
                  <p className="text-[11px] font-semibold text-muted">Perlu diperbaiki</p>
                  <p className="font-display text-xl font-semibold text-ink">{hasil.totalGalat + hasil.galatSesi.length}</p>
                </div>
              </div>

              {(hasil.galat.length > 0 || hasil.galatSesi.length > 0) && (
                <div className="max-h-48 overflow-y-auto rounded-panel bg-pink/50 p-3 text-xs" data-lenis-prevent>
                  <p className="font-semibold text-[#b4235a]">Perbaiki di file, lalu pilih file lagi:</p>
                  <ul className="mt-1 space-y-0.5 text-ink">
                    {hasil.galatSesi.map((g) => <li key={g}>• {g}</li>)}
                    {hasil.galat.map((g) => <li key={`${g.baris}-${g.pesan}`}>• Baris {g.baris}: {g.pesan}</li>)}
                    {hasil.totalGalat > hasil.galat.length && <li>…dan {hasil.totalGalat - hasil.galat.length} lainnya.</li>}
                  </ul>
                </div>
              )}

              {hasil.perSesi.length > 0 && (
                <ul className="space-y-0.5 text-xs text-muted">
                  {hasil.perSesi.map((s) => (
                    <li key={s.label}>
                      {s.label}: +{s.jumlah} anak → {s.jumlah + s.sudahAda}/{s.kapasitas}
                    </li>
                  ))}
                </ul>
              )}
              {hasil.contoh.length > 0 && (
                <p className="text-xs text-muted">
                  Contoh: {hasil.contoh.map((c) => c.namaAnak).join(", ")}
                  {hasil.jumlahBaru > hasil.contoh.length ? `, dan ${hasil.jumlahBaru - hasil.contoh.length} lainnya` : ""}.
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={!hasil.bisaDisimpan || sibuk} className={tombolUtamaKecil} onClick={() => void kirim(csv, true)}>
                  {hasil.jumlahBaru > 0 ? `Simpan ${hasil.jumlahBaru} anak` : "Tidak ada anak baru"}
                </button>
                <button type="button" className={`${tombolKecil}`} onClick={onTutup}>Batal</button>
              </div>
            </div>
          )}
        </div>
      )}
    </ModalAdmin>
  );
}
