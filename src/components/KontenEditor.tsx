"use client";

import { IkonAtas, IkonBawah, IkonHapus } from "@/components/TombolIkon";
import { useState } from "react";
import { MAKS_BARIS_DAFTAR, MAKS_FOTO, type Foto, type Konten, formatRupiah } from "@/lib/konten";

type Props = {
  konten: Konten;
  onChange: (k: Konten) => void;
  onTidakSah: () => void;
};

type Kirim = (url: string, init: RequestInit) => Promise<Konten | null>;

const kartu = "lapis rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-6";
const inputKelas =
  "w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";
const tombolSimpan =
  "chunky cursor-pointer rounded-full bg-violet px-5 py-2 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:cursor-default disabled:opacity-50";

function Pesan({ error, ok }: { error: string; ok: string }) {
  if (error)
    return (
      <p className="mt-3 rounded-panel bg-pink px-4 py-2.5 text-sm font-bold text-[#b4235a]" role="alert">
        {error}
      </p>
    );
  if (ok) return <p className="mt-3 rounded-panel bg-mint px-4 py-2.5 text-sm font-bold text-ok">{ok}</p>;
  return null;
}

// Hook kecil untuk mengirim perubahan ke server dan memperbarui data di layar.
function useKirim(onChange: (k: Konten) => void, onTidakSah: () => void) {
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const kirim: Kirim = async (url, init) => {
    setMenyimpan(true);
    setError("");
    setOk("");
    try {
      const res = await fetch(url, init);
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; konten?: Konten };
      if (!res.ok || !data.konten) {
        setError(data.error || "Gagal menyimpan.");
        return null;
      }
      onChange(data.konten);
      setOk("Tersimpan. Perubahan sudah tampil di website.");
      return data.konten;
    } catch {
      setError("Gagal terhubung ke server.");
      return null;
    } finally {
      setMenyimpan(false);
    }
  };
  return { kirim, menyimpan, error, ok };
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/* ----------------------------- Biaya ----------------------------- */

function BiayaCard({ konten, onChange, onTidakSah }: Props) {
  const b = konten.biaya;
  const [spp, setSpp] = useState(String(b.sppRupiah));
  const [daftar, setDaftar] = useState(String(b.pendaftaranRupiah));
  const [catatan, setCatatan] = useState(b.sppCatatan);
  const { kirim, menyimpan, error, ok } = useKirim(onChange, onTidakSah);

  const angka = (t: string) => Number(t.replace(/\D/g, "") || 0);
  const berubah = angka(spp) !== b.sppRupiah || angka(daftar) !== b.pendaftaranRupiah || catatan.trim() !== b.sppCatatan;

  return (
    <section className={kartu}>
      <h2 className="font-display text-xl font-bold text-ink">Biaya</h2>
      <p className="mt-1 text-sm text-muted">SPP dan biaya pendaftaran yang tampil di bagian Kelas dan Tanya Jawab.</p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs font-bold text-muted">
          SPP per bulan (Rp)
          <input
            inputMode="numeric"
            className={`${inputKelas} mt-1`}
            value={spp}
            onChange={(e) => setSpp(e.target.value.replace(/\D/g, "").slice(0, 8))}
          />
          <span className="mt-1 block font-medium text-ok">Tampil: {formatRupiah(angka(spp))} / bulan</span>
        </label>
        <label className="block text-xs font-bold text-muted">
          Biaya pendaftaran (Rp)
          <input
            inputMode="numeric"
            className={`${inputKelas} mt-1`}
            value={daftar}
            onChange={(e) => setDaftar(e.target.value.replace(/\D/g, "").slice(0, 8))}
          />
          <span className="mt-1 block font-medium text-ok">Tampil: {formatRupiah(angka(daftar))}</span>
        </label>
        <label className="block text-xs font-bold text-muted sm:col-span-2">
          Catatan SPP (opsional)
          <input
            className={`${inputKelas} mt-1`}
            maxLength={120}
            value={catatan}
            placeholder="Contoh: Naik Rp 50.000 setiap awal tahun."
            onChange={(e) => setCatatan(e.target.value)}
          />
        </label>
      </div>

      <Pesan error={error} ok={ok} />
      <button
        type="button"
        disabled={menyimpan || !berubah}
        onClick={() =>
          void kirim("/api/admin/konten", json("PUT", { bagian: "biaya", sppRupiah: angka(spp), pendaftaranRupiah: angka(daftar), sppCatatan: catatan }))
        }
        className={`${tombolSimpan} mt-4`}
      >
        {menyimpan ? "Menyimpan..." : "Simpan biaya"}
      </button>
    </section>
  );
}

/* ----------------------- Fasilitas & bonus ----------------------- */

function DaftarCard({
  judul,
  keterangan,
  bagian,
  asli,
  onChange,
  onTidakSah,
}: {
  judul: string;
  keterangan: string;
  bagian: "fasilitas" | "bonus";
  asli: string[];
  onChange: (k: Konten) => void;
  onTidakSah: () => void;
}) {
  const [baris, setBaris] = useState<string[]>(asli);
  const { kirim, menyimpan, error, ok } = useKirim(onChange, onTidakSah);
  const berubah = JSON.stringify(baris.map((b) => b.trim())) !== JSON.stringify(asli);

  function ubah(i: number, v: string) {
    setBaris((p) => p.map((x, j) => (j === i ? v : x)));
  }
  function geser(i: number, arah: -1 | 1) {
    setBaris((p) => {
      const j = i + arah;
      if (j < 0 || j >= p.length) return p;
      const n = [...p];
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  }

  const ikon = "flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-40";

  return (
    <section className={kartu}>
      <h2 className="font-display text-xl font-bold text-ink">{judul}</h2>
      <p className="mt-1 text-sm text-muted">{keterangan}</p>

      <ul className="mt-4 space-y-2.5">
        {baris.map((b, i) => (
          <li key={i} className="flex items-center gap-2">
            <input
              className={inputKelas}
              value={b}
              maxLength={80}
              aria-label={`${judul} baris ${i + 1}`}
              onChange={(e) => ubah(i, e.target.value)}
            />
            <button type="button" className={ikon} disabled={i === 0} onClick={() => geser(i, -1)} aria-label="Naikkan" title="Naikkan">
              <IkonAtas />
            </button>
            <button type="button" className={ikon} disabled={i === baris.length - 1} onClick={() => geser(i, 1)} aria-label="Turunkan" title="Turunkan">
              <IkonBawah />
            </button>
            <button
              type="button"
              className={`${ikon} hover:bg-pink hover:text-[#b4235a]`}
              disabled={baris.length <= 1}
              onClick={() => setBaris((p) => p.filter((_, j) => j !== i))}
              aria-label="Hapus baris"
              title="Hapus baris"
            >
              <IkonHapus />
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={baris.length >= MAKS_BARIS_DAFTAR}
          onClick={() => setBaris((p) => [...p, ""])}
          className="cursor-pointer rounded-full bg-lemon px-4 py-2 text-sm font-bold text-ink hover:bg-paper disabled:cursor-default disabled:opacity-50"
        >
          + Tambah baris
        </button>
        <button
          type="button"
          disabled={menyimpan || !berubah}
          onClick={async () => {
            const hasil = await kirim("/api/admin/konten", json("PUT", { bagian, baris }));
            if (hasil) setBaris(hasil[bagian]);
          }}
          className={tombolSimpan}
        >
          {menyimpan ? "Menyimpan..." : "Simpan"}
        </button>
        <span className="text-xs text-muted">Maks. {MAKS_BARIS_DAFTAR} baris, tiap baris 2–80 karakter. Baris kosong diabaikan.</span>
      </div>
      <Pesan error={error} ok={ok} />
    </section>
  );
}

/* ------------------------------ Galeri ------------------------------ */

function BarisFoto({
  foto,
  indeks,
  total,
  sibuk,
  kirim,
}: {
  foto: Foto;
  indeks: number;
  total: number;
  sibuk: boolean;
  kirim: Kirim;
}) {
  const [ket, setKet] = useState(foto.keterangan);
  const [hapus, setHapus] = useState(false);
  const aksi = "cursor-pointer rounded-full bg-lilac px-3 py-1.5 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-40";

  return (
    <li className="overflow-hidden rounded-panel bg-lilac-soft">
      <div className="relative aspect-[4/3] bg-lilac">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={foto.src} alt={foto.keterangan} className="h-full w-full object-cover" loading="lazy" />
        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-bold text-violet">{indeks + 1}</span>
      </div>
      <div className="space-y-2.5 p-3">
        <input
          className={inputKelas}
          value={ket}
          maxLength={60}
          aria-label={`Keterangan foto ${indeks + 1}`}
          onChange={(e) => setKet(e.target.value)}
        />
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            className={aksi}
            disabled={sibuk || ket.trim() === foto.keterangan || ket.trim().length < 2}
            onClick={() => void kirim("/api/admin/galeri", json("PATCH", { id: foto.id, keterangan: ket }))}
          >
            Simpan teks
          </button>
          <button type="button" className={aksi} disabled={sibuk || indeks === 0} onClick={() => void kirim("/api/admin/galeri", json("PATCH", { id: foto.id, geser: -1 }))} aria-label="Geser ke depan">
            ←
          </button>
          <button type="button" className={aksi} disabled={sibuk || indeks === total - 1} onClick={() => void kirim("/api/admin/galeri", json("PATCH", { id: foto.id, geser: 1 }))} aria-label="Geser ke belakang">
            →
          </button>
          {hapus ? (
            <>
              <button
                type="button"
                className="cursor-pointer rounded-full bg-[#b4235a] px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-60"
                disabled={sibuk}
                onClick={() => void kirim("/api/admin/galeri", json("DELETE", { id: foto.id }))}
              >
                Ya, hapus
              </button>
              <button type="button" className={aksi} onClick={() => setHapus(false)}>
                Batal
              </button>
            </>
          ) : (
            <button type="button" className={`${aksi} hover:!bg-pink hover:!text-[#b4235a]`} disabled={sibuk || total <= 1} onClick={() => setHapus(true)}>
              Hapus
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

function GaleriCard({ konten, onChange, onTidakSah }: Props) {
  const { kirim, menyimpan, error, ok } = useKirim(onChange, onTidakSah);
  const [file, setFile] = useState<File | null>(null);
  const [ket, setKet] = useState("");
  const [errLokal, setErrLokal] = useState("");
  const [kunciInput, setKunciInput] = useState(0);
  const penuh = konten.galeri.length >= MAKS_FOTO;

  function pilih(f: File | null) {
    setErrLokal("");
    if (f && f.size > 4 * 1024 * 1024) {
      setErrLokal("Ukuran foto maksimal 4 MB. Perkecil dulu fotonya.");
      setFile(null);
      return;
    }
    if (f && !["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      setErrLokal("Format foto harus JPG, PNG, atau WebP.");
      setFile(null);
      return;
    }
    setFile(f);
  }

  async function unggah() {
    if (!file) return;
    // File dikirim apa adanya; keterangan lewat header (di-encode agar aman untuk huruf non-ASCII).
    const hasil = await kirim("/api/admin/galeri", {
      method: "POST",
      headers: { "Content-Type": file.type, "X-Keterangan": encodeURIComponent(ket) },
      body: file,
    });
    if (hasil) {
      setFile(null);
      setKet("");
      setKunciInput((n) => n + 1);
    }
  }

  return (
    <section className={kartu}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-bold text-ink">Foto galeri</h2>
          <p className="mt-1 text-sm text-muted">Bagian &quot;Suasana belajar&quot; di website. Urutan di sini sama dengan urutan di website.</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-bold ${penuh ? "bg-pink text-[#b4235a]" : "bg-mint text-ok"}`}>
          {konten.galeri.length} dari {MAKS_FOTO} foto
        </span>
      </div>

      <ul className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {konten.galeri.map((f, i) => (
          <BarisFoto key={`${f.id}|${f.keterangan}`} foto={f} indeks={i} total={konten.galeri.length} sibuk={menyimpan} kirim={kirim} />
        ))}
      </ul>

      <div className="mt-5 rounded-panel bg-lemon/30 p-4">
        <p className="text-sm font-bold text-ink">{penuh ? `Sudah ${MAKS_FOTO} foto (maksimal). Hapus salah satu untuk menambah.` : "Tambah foto baru"}</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <label className="block text-xs font-bold text-muted">
            File foto (JPG, PNG, WebP, maks. 4 MB)
            <input
              key={kunciInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={penuh || menyimpan}
              onChange={(e) => pilih(e.target.files?.[0] ?? null)}
              className="mt-1 block w-full cursor-pointer rounded-panel bg-white px-3 py-2 text-sm file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-violet file:px-3.5 file:py-1.5 file:text-xs file:font-bold file:text-white disabled:opacity-50"
            />
          </label>
          <label className="block text-xs font-bold text-muted">
            Keterangan foto
            <input className={`${inputKelas} mt-1 bg-white`} maxLength={60} value={ket} placeholder="Contoh: Belajar menulis" disabled={penuh} onChange={(e) => setKet(e.target.value)} />
          </label>
          <button type="button" disabled={!file || penuh || menyimpan} onClick={() => void unggah()} className={tombolSimpan}>
            {menyimpan ? "Mengunggah..." : "Unggah"}
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Pastikan orang tua anak yang tampil di foto sudah mengizinkan fotonya dipakai di website.</p>
      </div>
      <Pesan error={errLokal || error} ok={ok} />
    </section>
  );
}

/* ------------------------------ Utama ------------------------------ */

export default function KontenEditor({ konten, onChange, onTidakSah }: Props) {
  return (
    <div className="space-y-5">
      <div className={kartu}>
        <p className="font-display text-xl font-bold text-ink">Konten website</p>
        <p className="mt-1 text-sm text-muted">
          Ubah biaya, fasilitas, bonus, dan foto galeri. Setelah disimpan, perubahan langsung tampil di website.
        </p>
      </div>
      <BiayaCard konten={konten} onChange={onChange} onTidakSah={onTidakSah} />
      <div className="grid gap-5 xl:grid-cols-2">
        <DaftarCard
          key={`f-${konten.fasilitas.join("|")}`}
          judul="Fasilitas"
          keterangan="Daftar fasilitas di bagian Fasilitas dan bonus."
          bagian="fasilitas"
          asli={konten.fasilitas}
          onChange={onChange}
          onTidakSah={onTidakSah}
        />
        <DaftarCard
          key={`b-${konten.bonus.join("|")}`}
          judul="Bonus gratis"
          keterangan="Daftar yang gratis untuk murid (tampil juga di pita berjalan dan halaman pendaftaran)."
          bagian="bonus"
          asli={konten.bonus}
          onChange={onChange}
          onTidakSah={onTidakSah}
        />
      </div>
      <GaleriCard konten={konten} onChange={onChange} onTidakSah={onTidakSah} />
    </div>
  );
}
