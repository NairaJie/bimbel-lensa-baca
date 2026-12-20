"use client";

import { useState } from "react";
import { tombolUtama } from "@/components/BrandMark";
import { hariBelajarTeks, type JadwalPengajar } from "@/content/lembaga";
import { formatNomorHp, validasiNomorHp } from "@/lib/formatPendaftar";
import type { HasilAkunOrtu } from "@/lib/akunStore";
import type { Pendaftar } from "@/lib/pendaftarStore";
import {
  HUBUNGAN,
  type Hubungan,
  labelHubungan,
  labelStatus,
  STATUS_PENDAFTAR,
  type StatusPendaftar,
} from "@/lib/statusPendaftar";

type Props = {
  jadwal: JadwalPengajar[];
  onSukses: (item: Pendaftar, akunOrtu: HasilAkunOrtu | null) => void;
  onTutup: () => void;
  onTidakSah: () => void;
};

const input =
  "mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";
const label = "block text-xs font-semibold text-muted";

// Formulir input manual oleh admin. Kolomnya sama dengan formulir pendaftaran online.
export default function PendaftarManualForm({ jadwal, onSukses, onTutup, onTidakSah }: Props) {
  const [f, setF] = useState({
    namaAnak: "",
    tempatLahir: "",
    tanggalLahir: "",
    namaOrtu: "",
    hubungan: "" as Hubungan | "",
    alamat: "",
    noHp: "",
    sesiId: "",
    status: "menunggu" as StatusPendaftar,
    catatanAdmin: "",
    setuju: false,
  });
  const [error, setError] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);

  function ubah<K extends keyof typeof f>(k: K, v: (typeof f)[K]) {
    setF((prev) => ({ ...prev, [k]: v }));
    if (error) setError("");
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    if (f.namaAnak.trim().length < 2 || f.tempatLahir.trim().length < 2 || f.namaOrtu.trim().length < 2 || f.alamat.trim().length < 5) {
      setError("Nama anak, tempat lahir, nama orang tua/wali, dan alamat wajib diisi.");
      return;
    }
    if (!f.tanggalLahir) return setError("Tanggal lahir wajib diisi.");
    if (!f.hubungan) return setError("Pilih hubungan dengan anak.");
    if (!validasiNomorHp(f.noHp)) return setError("Nomor HP / WhatsApp tidak valid.");
    if (!f.sesiId) return setError("Pilih sesi kelas.");
    if (!f.setuju) return setError("Centang konfirmasi persetujuan penggunaan data anak.");

    setMenyimpan(true);
    setError("");
    try {
      const res = await fetch("/api/admin/pendaftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      if (res.status === 401) {
        onTidakSah();
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; item?: Pendaftar; akunOrtu?: HasilAkunOrtu | null };
      if (!res.ok || !data.item) {
        setError(data.error || "Gagal menyimpan data pendaftar.");
        return;
      }
      onSukses(data.item, data.akunOrtu ?? null);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-labelledby="judul-manual">
      <button type="button" aria-label="Tutup formulir" onClick={onTutup} className="fixed inset-0 cursor-default" />
      <form
        onSubmit={kirim}
        noValidate
        className="lapis relative z-10 max-h-[92vh] w-full overflow-y-auto rounded-t-card rounded-b-none bg-white p-5 sm:max-w-2xl sm:rounded-card sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="judul-manual" className="font-display text-2xl font-semibold text-ink">
              Tambah pendaftar manual
            </h2>
            <p className="mt-1 text-sm text-muted">
              Untuk pendaftar yang datang langsung atau lewat WhatsApp. Datanya masuk ke daftar yang sama dengan formulir online,
              ditandai sumber &quot;Manual&quot;.
            </p>
          </div>
          <button
            type="button"
            onClick={onTutup}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon"
            aria-label="Tutup"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={`${label} sm:col-span-2`}>
            Nama lengkap anak
            <input className={input} value={f.namaAnak} maxLength={100} onChange={(e) => ubah("namaAnak", e.target.value)} />
          </label>
          <label className={label}>
            Tempat lahir
            <input className={input} value={f.tempatLahir} maxLength={60} onChange={(e) => ubah("tempatLahir", e.target.value)} />
          </label>
          <label className={label}>
            Tanggal lahir
            <input type="date" className={input} value={f.tanggalLahir} onChange={(e) => ubah("tanggalLahir", e.target.value)} />
          </label>
          <label className={label}>
            Nama orang tua / wali
            <input className={input} value={f.namaOrtu} maxLength={100} onChange={(e) => ubah("namaOrtu", e.target.value)} />
          </label>
          <fieldset>
            <legend className={label}>Hubungan dengan anak</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {HUBUNGAN.map((h) => (
                <label
                  key={h}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold ${
                    f.hubungan === h ? "bg-violet text-white" : "bg-lilac-soft text-ink hover:bg-lemon"
                  } has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink`}
                >
                  <input type="radio" name="hubungan-manual" className="sr-only" checked={f.hubungan === h} onChange={() => ubah("hubungan", h)} />
                  {labelHubungan[h]}
                </label>
              ))}
            </div>
          </fieldset>
          <label className={label}>
            No. HP / WhatsApp
            <input
              type="tel"
              inputMode="tel"
              className={input}
              placeholder="0812-3456-7890"
              value={f.noHp}
              onChange={(e) => ubah("noHp", formatNomorHp(e.target.value))}
            />
          </label>
          <label className={`${label} sm:col-span-2`}>
            Alamat
            <textarea className={input} rows={2} maxLength={300} value={f.alamat} onChange={(e) => ubah("alamat", e.target.value)} />
          </label>
          <label className={label}>
            Sesi &amp; pengajar ({hariBelajarTeks})
            <select className={input} value={f.sesiId} onChange={(e) => ubah("sesiId", e.target.value)}>
              <option value="">-- Pilih pengajar &amp; sesi --</option>
              {jadwal.map((d) => (
                <optgroup key={d.pengajar} label={d.pengajar}>
                  {d.sesi.map((s) => (
                    <option key={s.id} value={s.id}>
                      {d.pengajar} · {s.kelas} ({s.mulai}–{s.selesai}) · {s.kosong > 0 ? `${s.kosong} kosong` : "Penuh"}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className={label}>
            Status awal
            <select className={input} value={f.status} onChange={(e) => ubah("status", e.target.value as StatusPendaftar)}>
              {STATUS_PENDAFTAR.map((s) => (
                <option key={s} value={s}>
                  {labelStatus[s]}
                </option>
              ))}
            </select>
          </label>
          <label className={`${label} sm:col-span-2`}>
            Catatan internal, hanya terlihat admin (opsional)
            <textarea className={input} rows={2} maxLength={500} value={f.catatanAdmin} onChange={(e) => ubah("catatanAdmin", e.target.value)} />
          </label>
        </div>

        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-panel bg-lilac-soft/90 p-4 text-sm leading-relaxed text-ink">
          <input
            type="checkbox"
            checked={f.setuju}
            onChange={(e) => ubah("setuju", e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 rounded accent-violet"
          />
          <span>Orang tua/wali sudah menyetujui data anak digunakan Lensa Baca untuk keperluan pendaftaran dan penjadwalan test class.</span>
        </label>

        {error && (
          <p className="mt-4 rounded-panel bg-pink/70 px-4 py-3 text-sm font-semibold text-[#b4235a]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" disabled={menyimpan} className={`${tombolUtama} cursor-pointer px-7 py-2.5 text-sm disabled:opacity-60`}>
            {menyimpan ? "Menyimpan..." : "Simpan pendaftar"}
          </button>
          <button
            type="button"
            onClick={onTutup}
            className="cursor-pointer rounded-full bg-lilac px-6 py-2.5 text-sm font-semibold text-ink hover:bg-lemon"
          >
            Batal
          </button>
        </div>
      </form>
    </div>
  );
}
