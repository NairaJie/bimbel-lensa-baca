"use client";

import { type FormEvent, useState } from "react";
import { type Konten, MAKS_TESTIMONI, type Testimoni } from "@/lib/konten";

type Props = {
  konten: Konten;
  onChange: (k: Konten) => void;
  onTidakSah: () => void;
};

type Form = { id: string | null; nama: string; keterangan: string; isi: string; izin: boolean; terbit: boolean };

const kosong: Form = { id: null, nama: "", keterangan: "Orang tua murid", isi: "", izin: false, terbit: false };
const inputKelas =
  "mt-1.5 w-full rounded-panel bg-lilac-soft px-4 py-3 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";

export default function TestimoniEditor({ konten, onChange, onTidakSah }: Props) {
  const [form, setForm] = useState<Form | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState("");
  const [hapusId, setHapusId] = useState<string | null>(null);

  const daftar = konten.testimoni;
  const tayang = daftar.filter((t) => t.terbit).length;

  async function kirim(metode: "POST" | "PATCH" | "DELETE", badan: object): Promise<boolean> {
    setMenyimpan(true);
    setGalat("");
    try {
      const res = await fetch("/api/admin/testimoni", {
        method: metode,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(badan),
      });
      if (res.status === 401) {
        onTidakSah();
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as { konten?: Konten; error?: string };
      if (!res.ok || !data.konten) {
        setGalat(data.error || "Gagal menyimpan.");
        return false;
      }
      onChange(data.konten);
      return true;
    } catch {
      setGalat("Gagal terhubung ke server.");
      return false;
    } finally {
      setMenyimpan(false);
    }
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (await kirim(form.id ? "PATCH" : "POST", form)) setForm(null);
  }

  async function ubahTayang(t: Testimoni) {
    await kirim("PATCH", { ...t, terbit: !t.terbit });
  }

  return (
    <div className="space-y-4">
      <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-ink md:text-xl">Testimoni orang tua</p>
            <p className="mt-0.5 text-xs text-muted md:text-sm">
              {tayang} tayang dari {daftar.length} testimoni. Bagian &ldquo;Kata orang tua&rdquo; di website baru muncul setelah ada
              yang tayang.
            </p>
          </div>
          <button
            type="button"
            disabled={daftar.length >= MAKS_TESTIMONI}
            onClick={() => {
              setGalat("");
              setForm({ ...kosong });
            }}
            className="chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
          >
            + Tambah testimoni
          </button>
        </div>
        <p className="mt-3 rounded-panel bg-lemon/60 px-3 py-2 text-xs font-medium text-ink">
          Hanya tulis kutipan yang benar-benar disampaikan orang tua, dan minta izin mereka dulu. Jangan menulis nama lengkap anak
          (cukup &ldquo;Bunda Maysille&rdquo; atau &ldquo;Ayah Bima&rdquo;).
        </p>
      </div>

      {form && (
        <form onSubmit={simpan} className="lapis space-y-3 rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
          <p className="font-display text-lg font-bold text-ink">{form.id ? "Ubah testimoni" : "Testimoni baru"}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-ink">
              Nama pengirim
              <input
                required
                maxLength={60}
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Contoh: Bunda Maysille"
                className={inputKelas}
              />
            </label>
            <label className="block text-xs font-bold text-ink">
              Keterangan (opsional)
              <input
                maxLength={60}
                value={form.keterangan}
                onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                className={inputKelas}
              />
            </label>
          </div>
          <label className="block text-xs font-bold text-ink">
            Isi testimoni ({form.isi.trim().length}/400)
            <textarea
              required
              rows={4}
              maxLength={400}
              value={form.isi}
              onChange={(e) => setForm({ ...form, isi: e.target.value })}
              className={inputKelas}
            />
          </label>
          <label className="flex cursor-pointer items-start gap-2 rounded-panel bg-lilac-soft px-3 py-2.5 text-xs text-ink">
            <input
              type="checkbox"
              checked={form.izin}
              onChange={(e) => setForm({ ...form, izin: e.target.checked, terbit: e.target.checked ? form.terbit : false })}
              className="mt-0.5"
            />
            <span>
              <span className="font-bold">Orang tua sudah mengizinkan kutipan ini ditampilkan di website</span>
              <span className="block text-muted">Wajib dicentang sebelum testimoni boleh tayang.</span>
            </span>
          </label>
          <label className={`flex items-start gap-2 text-xs ${form.izin ? "cursor-pointer text-ink" : "opacity-50"}`}>
            <input
              type="checkbox"
              disabled={!form.izin}
              checked={form.terbit}
              onChange={(e) => setForm({ ...form, terbit: e.target.checked })}
              className="mt-0.5"
            />
            <span className="font-bold">Tayangkan di website</span>
          </label>
          {galat && (
            <p className="rounded-panel bg-pink px-3 py-2 text-xs font-bold text-[#b4235a]" role="alert">
              {galat}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={menyimpan}
              className="chunky cursor-pointer rounded-full bg-violet px-5 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
            >
              {menyimpan ? "Menyimpan..." : "Simpan"}
            </button>
            <button type="button" onClick={() => setForm(null)} className="cursor-pointer rounded-full bg-lilac-soft px-4 py-2 text-xs font-bold text-ink hover:bg-lemon">
              Batal
            </button>
          </div>
        </form>
      )}

      {galat && !form && (
        <p className="rounded-panel bg-pink px-3 py-2 text-xs font-bold text-[#b4235a]" role="alert">
          {galat}
        </p>
      )}

      {daftar.length === 0 && !form ? (
        <p className="rounded-card bg-white p-8 text-center text-sm text-muted">
          Belum ada testimoni. Tambahkan kutipan dari orang tua yang sudah memberi izin.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {daftar.map((t) => (
            <li key={t.id} className="rounded-xl bg-white p-4 md:rounded-panel">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink">{t.nama}</p>
                  {t.keterangan && <p className="truncate text-xs text-muted">{t.keterangan}</p>}
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${t.terbit ? "bg-mint text-ok" : "bg-lilac text-muted"}`}
                >
                  {t.terbit ? "Tayang" : "Draf"}
                </span>
              </div>
              <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-ink/90">&ldquo;{t.isi}&rdquo;</p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={menyimpan || (!t.izin && !t.terbit)}
                  title={t.izin ? "" : "Centang izin orang tua dulu lewat Ubah"}
                  onClick={() => void ubahTayang(t)}
                  className="cursor-pointer rounded-full bg-lilac px-3 py-1.5 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-50"
                >
                  {t.terbit ? "Sembunyikan" : "Tayangkan"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGalat("");
                    setForm({ id: t.id, nama: t.nama, keterangan: t.keterangan, isi: t.isi, izin: t.izin, terbit: t.terbit });
                  }}
                  className="cursor-pointer rounded-full bg-lilac px-3 py-1.5 text-xs font-bold text-ink hover:bg-lemon"
                >
                  Ubah
                </button>
                {hapusId === t.id ? (
                  <>
                    <button
                      type="button"
                      disabled={menyimpan}
                      onClick={async () => {
                        if (await kirim("DELETE", { id: t.id })) setHapusId(null);
                      }}
                      className="cursor-pointer rounded-full bg-pink px-3 py-1.5 text-xs font-bold text-[#b4235a]"
                    >
                      Hapus?
                    </button>
                    <button type="button" onClick={() => setHapusId(null)} className="cursor-pointer rounded-full bg-lilac-soft px-3 py-1.5 text-xs font-bold text-ink">
                      Batal
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => setHapusId(t.id)} className="cursor-pointer rounded-full bg-lilac px-3 py-1.5 text-xs font-bold text-ink hover:bg-lemon">
                    Hapus
                  </button>
                )}
                {!t.izin && <span className="text-[11px] font-bold text-[#b4235a]">belum ada izin</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
