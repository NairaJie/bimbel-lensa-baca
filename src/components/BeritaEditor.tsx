"use client";

import TombolIkon, { IkonLuar, IkonMata, IkonSembunyi, IkonUbah } from "@/components/TombolIkon";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tombolUtama } from "@/components/BrandMark";
import CropFotoStaff, {
  buatCropAwal,
  eksporCropGambar,
  type NilaiCrop,
  SPEC_CROP_BERITA,
} from "@/components/CropFotoStaff";
import {
  type Berita,
  formatTanggalBerita,
  KATEGORI_BERITA,
  type KategoriBerita,
  type Konten,
  MAKS_BERITA,
  MAKS_FOTO_BERITA,
  urutBeritaTerbaru,
} from "@/lib/konten";

type Props = {
  konten: Konten;
  onChange: (k: Konten) => void;
  onTidakSah: () => void;
};

type ModeModal = { jenis: "tambah" } | { jenis: "ubah"; berita: Berita };

type SumberCrop = {
  src: string;
  namaFile: string;
  objekLokal: boolean;
  sumberLamaSrc?: string; // diisi jika me-recrop foto dokumentasi lama
};

type GaleriLokal = {
  id: string;
  file: File;
  preview: string;
};

const MAKS_BYTE_MENTAH = 15 * 1024 * 1024;
const EKSTENSI_ALLOWED = new Set(["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif"]);

const kartu = "lapis rounded-card bg-white p-5 sm:p-6";
const labelKelas = "block text-xs font-semibold text-muted";
const inputKelas =
  "mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";

function warnaKategori(k: KategoriBerita): string {
  switch (k) {
    case "Pengumuman":
      return "bg-lemon text-ink";
    case "Kegiatan":
      return "bg-mint text-ok";
    default:
      return "bg-violet text-white";
  }
}

function validasiGambarMentah(f: File): string {
  if (f.size === 0) return "File foto kosong.";
  if (f.size > MAKS_BYTE_MENTAH) return "Ukuran file sumber maksimal 15 MB.";
  const ext = f.name.split(".").pop()?.toLowerCase() ?? "";
  if (f.type && !f.type.startsWith("image/")) return "File harus berupa gambar (JPG, PNG, WebP, dll.).";
  if (!f.type && !EKSTENSI_ALLOWED.has(ext)) return "Format file tidak dikenali sebagai gambar.";
  return "";
}

function hariIniYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function ModalFormBerita({
  mode,
  sibuk,
  onSimpan,
  onHapus,
  onTutup,
}: {
  mode: ModeModal;
  sibuk: boolean;
  onSimpan: (fd: FormData) => Promise<void>;
  onHapus: (id: string) => Promise<void>;
  onTutup: () => void;
}) {
  const isUbah = mode.jenis === "ubah";
  const awal = isUbah ? mode.berita : null;

  const [judul, setJudul] = useState(awal?.judul ?? "");
  const [kategori, setKategori] = useState<KategoriBerita>(awal?.kategori ?? "Berita");
  const [tanggal, setTanggal] = useState(awal?.tanggal ?? hariIniYmd());
  const terbit = awal?.terbit ?? true;
  const [ringkasan, setRingkasan] = useState(awal?.ringkasan ?? "");
  const [isi, setIsi] = useState(awal?.isi ?? "");

  // Crop sampul utama (rasio potret 3:4 -> 720x960 px)
  const [cropSampul, setCropSampul] = useState<SumberCrop | null>(null);
  const [cropSampulState, setCropSampulState] = useState<NilaiCrop | null>(null);
  const [hapusFoto, setHapusFoto] = useState(false);

  // Foto dokumentasi tambahan (juga di-crop potret 3:4)
  const [galeriLama, setGaleriLama] = useState<string[]>(awal?.galeriFoto ?? []);
  const [hapusGaleriSrcs, setHapusGaleriSrcs] = useState<string[]>([]);
  const [galeriBaru, setGaleriBaru] = useState<GaleriLokal[]>([]);
  const [antreanCropGaleri, setAntreanCropGaleri] = useState<SumberCrop[]>([]);
  const [cropGaleriState, setCropGaleriState] = useState<NilaiCrop | null>(null);

  const [memprosesCrop, setMemprosesCrop] = useState(false);
  const [konfirmHapus, setKonfirmHapus] = useState(false);
  const [errLokal, setErrLokal] = useState("");

  const sampulInputRef = useRef<HTMLInputElement>(null);
  const galeriInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (cropSampul?.objekLokal) URL.revokeObjectURL(cropSampul.src);
    };
  }, [cropSampul]);

  useEffect(() => {
    return () => {
      for (const item of galeriBaru) URL.revokeObjectURL(item.preview);
    };
  }, [galeriBaru]);

  useEffect(() => {
    return () => {
      for (const item of antreanCropGaleri) {
        if (item.objekLokal) URL.revokeObjectURL(item.src);
      }
    };
  }, [antreanCropGaleri]);

  const previewTersimpan = hapusFoto ? null : (awal?.fotoSrc ?? null);
  const totalGaleri = galeriLama.length + galeriBaru.length;
  const cropGaleriAktif = antreanCropGaleri[0] ?? null;
  const busy = sibuk || memprosesCrop;

  function pilihSampul(f: File | undefined) {
    if (!f) return;
    setErrLokal("");
    const galat = validasiGambarMentah(f);
    if (galat) {
      setErrLokal(galat);
      return;
    }
    const url = URL.createObjectURL(f);
    setCropSampul((prev) => {
      if (prev?.objekLokal) URL.revokeObjectURL(prev.src);
      return { src: url, namaFile: f.name, objekLokal: true };
    });
    setCropSampulState(null);
    setHapusFoto(false);
  }

  function antreGaleriFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setErrLokal("");
    const sisa = Math.max(0, MAKS_FOTO_BERITA - totalGaleri - antreanCropGaleri.length);
    if (sisa === 0) {
      setErrLokal(`Maksimal ${MAKS_FOTO_BERITA} foto dokumentasi tambahan per berita.`);
      return;
    }

    const tambahan: SumberCrop[] = [];
    for (const f of Array.from(files).slice(0, sisa)) {
      const galat = validasiGambarMentah(f);
      if (galat) {
        setErrLokal(galat);
        continue;
      }
      tambahan.push({
        src: URL.createObjectURL(f),
        namaFile: f.name,
        objekLokal: true,
      });
    }
    if (tambahan.length > 0) {
      setAntreanCropGaleri((prev) => [...prev, ...tambahan]);
      if (!cropGaleriAktif) setCropGaleriState(null);
    }
  }

  function mulaiCropGaleriLama(src: string) {
    setErrLokal("");
    setAntreanCropGaleri((prev) => [
      { src, namaFile: "dokumentasi-berita", objekLokal: false, sumberLamaSrc: src },
      ...prev,
    ]);
    setCropGaleriState(null);
  }

  async function terapkanCropGaleriAktif() {
    if (!cropGaleriAktif) return;
    setMemprosesCrop(true);
    setErrLokal("");
    try {
      const nilai = cropGaleriState ?? buatCropAwal(SPEC_CROP_BERITA.lebar, SPEC_CROP_BERITA.tinggi, SPEC_CROP_BERITA);
      const file = await eksporCropGambar(cropGaleriAktif.src, nilai, cropGaleriAktif.namaFile, SPEC_CROP_BERITA);
      const preview = URL.createObjectURL(file);

      if (cropGaleriAktif.sumberLamaSrc) {
        const lama = cropGaleriAktif.sumberLamaSrc;
        setGaleriLama((prev) => prev.filter((x) => x !== lama));
        setHapusGaleriSrcs((prev) => (prev.includes(lama) ? prev : [...prev, lama]));
      }
      setGaleriBaru((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, file, preview },
      ]);

      if (cropGaleriAktif.objekLokal) URL.revokeObjectURL(cropGaleriAktif.src);
      setAntreanCropGaleri((prev) => prev.slice(1));
      setCropGaleriState(null);
    } catch (err) {
      setErrLokal(err instanceof Error ? err.message : "Gagal memproses hasil crop foto dokumentasi.");
    } finally {
      setMemprosesCrop(false);
    }
  }

  function lewatiCropGaleriAktif() {
    if (!cropGaleriAktif) return;
    if (cropGaleriAktif.objekLokal) URL.revokeObjectURL(cropGaleriAktif.src);
    setAntreanCropGaleri((prev) => prev.slice(1));
    setCropGaleriState(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErrLokal("");
    if (judul.trim().length < 3) {
      setErrLokal("Judul berita wajib diisi minimal 3 karakter.");
      return;
    }
    if (isi.trim().length < 10) {
      setErrLokal("Isi berita wajib diisi minimal 10 karakter.");
      return;
    }
    if (cropGaleriAktif) {
      setErrLokal("Selesaikan atau lewati proses crop foto dokumentasi yang masih aktif dulu.");
      return;
    }

    let fileSampulCropped: File | null = null;
    if (cropSampul) {
      setMemprosesCrop(true);
      try {
        const nilai = cropSampulState ?? buatCropAwal(SPEC_CROP_BERITA.lebar, SPEC_CROP_BERITA.tinggi, SPEC_CROP_BERITA);
        fileSampulCropped = await eksporCropGambar(cropSampul.src, nilai, cropSampul.namaFile, SPEC_CROP_BERITA);
      } catch (err) {
        setErrLokal(err instanceof Error ? err.message : "Gagal memproses hasil crop foto sampul.");
        setMemprosesCrop(false);
        return;
      }
      setMemprosesCrop(false);
    }

    const fd = new FormData();
    if (isUbah && awal) fd.append("id", awal.id);
    fd.append("judul", judul.trim());
    fd.append("kategori", kategori);
    fd.append("tanggal", tanggal);
    fd.append("terbit", terbit ? "true" : "false");
    fd.append("ringkasan", ringkasan.trim());
    fd.append("isi", isi.trim());
    if (fileSampulCropped) fd.append("foto", fileSampulCropped);
    if (isUbah && hapusFoto && !fileSampulCropped) fd.append("hapusFoto", "true");
    if (isUbah && hapusGaleriSrcs.length > 0) {
      fd.append("hapusGaleriSrcs", JSON.stringify(hapusGaleriSrcs));
    }
    for (const item of galeriBaru) {
      fd.append("galeri", item.file);
    }

    await onSimpan(fd);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-berita-judul"
    >
      <button type="button" aria-label="Tutup jendela" onClick={onTutup} className="fixed inset-0" />

      <form
        onSubmit={submit}
        className="lapis relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-card bg-white p-5 sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="modal-berita-judul" className="font-display text-xl font-semibold text-ink sm:text-2xl">
            {isUbah ? "Ubah Artikel Berita" : "Tambah Berita Baru"}
          </h2>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="berita-judul" className={labelKelas}>
              Judul Berita / Pengumuman *
            </label>
            <input
              id="berita-judul"
              type="text"
              maxLength={140}
              required
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="Contoh: Pembukaan Sesi Pagi Baru & Test Class Gratis"
              className={inputKelas}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="berita-kategori" className={labelKelas}>
                Kategori
              </label>
              <select
                id="berita-kategori"
                value={kategori}
                onChange={(e) => setKategori(e.target.value as KategoriBerita)}
                className={inputKelas}
              >
                {KATEGORI_BERITA.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="berita-tanggal" className={labelKelas}>
                Tanggal Terbit
              </label>
              <input
                id="berita-tanggal"
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className={inputKelas}
              />
            </div>
          </div>

          <div>
            <label htmlFor="berita-ringkasan" className={labelKelas}>
              Ringkasan Kartu Berita (opsional)
            </label>
            <textarea
              id="berita-ringkasan"
              rows={2}
              maxLength={260}
              value={ringkasan}
              onChange={(e) => setRingkasan(e.target.value)}
              placeholder="Kosongkan jika ingin diambil otomatis dari paragraf awal isi berita..."
              className={inputKelas}
            />
          </div>

          <div>
            <label htmlFor="berita-isi" className={labelKelas}>
              Isi Berita Lengkap *
            </label>
            <textarea
              id="berita-isi"
              rows={6}
              maxLength={10000}
              required
              value={isi}
              onChange={(e) => setIsi(e.target.value)}
              placeholder="Tulis isi lengkap berita atau pengumuman di sini. Tekan Enter untuk membuat paragraf baru."
              className={inputKelas}
            />
          </div>

          {/* Foto Sampul Utama (Rasio 3:2 + Crop Interaktif) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelKelas}>Foto Sampul Utama (otomatis di-crop ke rasio 3:2)</span>
              {cropSampul && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => sampulInputRef.current?.click()}
                    className="cursor-pointer text-[11px] font-semibold text-violet hover:underline"
                  >
                    Ganti file foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCropSampul((prev) => {
                        if (prev?.objekLokal) URL.revokeObjectURL(prev.src);
                        return null;
                      });
                      setCropSampulState(null);
                    }}
                    className="cursor-pointer text-[11px] font-semibold text-[#b4235a] hover:underline"
                  >
                    Batalkan pilih
                  </button>
                </div>
              )}
            </div>

            <input
              ref={sampulInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                pilihSampul(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {cropSampul ? (
              <div className="mt-2">
                <CropFotoStaff
                  src={cropSampul.src}
                  nilai={cropSampulState}
                  onChange={setCropSampulState}
                  spec={SPEC_CROP_BERITA}
                  judul="Sesuaikan posisi foto sampul"
                />
              </div>
            ) : previewTersimpan ? (
              <div className="mt-2 flex flex-wrap items-center gap-4 rounded-panel border border-lilac bg-lilac-soft/45 p-3.5">
                <div className="aspect-[3/2] w-32 shrink-0 overflow-hidden rounded-card bg-[#f7f7fb] ring-2 ring-white">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau sampul rasio 3:2 tersimpan */}
                  <img src={previewTersimpan} alt={judul || "Sampul berita"} className="h-full w-full object-cover" />
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="text-xs font-semibold text-ok">Foto Sampul Aktif (Rasio 3:2)</p>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setCropSampul({ src: previewTersimpan, namaFile: "sampul-berita", objekLokal: false });
                        setCropSampulState(null);
                      }}
                      className="cursor-pointer rounded-full bg-lilac px-3 py-1 text-[11px] font-semibold text-violet hover:bg-lemon hover:text-ink"
                    >
                      Crop / Atur posisi foto ini
                    </button>
                    <button
                      type="button"
                      onClick={() => sampulInputRef.current?.click()}
                      className="cursor-pointer text-[11px] font-semibold text-violet hover:underline"
                    >
                      Ganti foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setHapusFoto(true)}
                      className="cursor-pointer text-[11px] font-semibold text-[#b4235a] hover:underline"
                    >
                      Hapus foto
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => sampulInputRef.current?.click()}
                className="mt-1.5 flex w-full cursor-pointer items-center justify-center rounded-panel border-2 border-dashed border-violet/35 bg-lilac-soft/45 px-4 py-5 text-sm font-semibold text-ink transition-colors hover:border-violet hover:bg-lilac-soft"
              >
                + Pilih Foto Sampul Berita (Rasio 3:2)
              </button>
            )}
          </div>

          {/* Foto Dokumentasi Tambahan di halaman detail artikel (juga Crop Rasio 3:2) */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelKelas}>
                Foto Dokumentasi Tambahan ({totalGaleri}/{MAKS_FOTO_BERITA} · rasio 3:2)
              </span>
              {totalGaleri < MAKS_FOTO_BERITA && !cropGaleriAktif && (
                <button
                  type="button"
                  onClick={() => galeriInputRef.current?.click()}
                  className="cursor-pointer rounded-full bg-lilac px-3 py-1 text-[11px] font-semibold text-violet hover:bg-lemon hover:text-ink"
                >
                  + Tambah Foto
                </button>
              )}
            </div>

            <input
              ref={galeriInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                antreGaleriFiles(e.target.files);
                e.target.value = "";
              }}
            />

            {cropGaleriAktif && (
              <div className="mt-2.5 space-y-2.5 rounded-panel border-2 border-violet/40 bg-white p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-violet">
                    Crop Foto Dokumentasi ({antreanCropGaleri.length > 1 ? `sisa ${antreanCropGaleri.length} foto` : "1 foto"})
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={lewatiCropGaleriAktif}
                      className="cursor-pointer rounded-full bg-lilac-soft px-3 py-1 text-[11px] font-semibold text-muted hover:bg-pink hover:text-[#b4235a]"
                    >
                      Batal foto ini
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void terapkanCropGaleriAktif()}
                      className="cursor-pointer rounded-full bg-violet px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-violet-dark"
                    >
                      {memprosesCrop ? "Memproses..." : "Terapkan Crop"}
                    </button>
                  </div>
                </div>
                <CropFotoStaff
                  src={cropGaleriAktif.src}
                  nilai={cropGaleriState}
                  onChange={setCropGaleriState}
                  spec={SPEC_CROP_BERITA}
                  judul="Sesuaikan foto dokumentasi"
                />
              </div>
            )}

            {totalGaleri > 0 && (
              <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {galeriLama.map((src) => (
                  <div key={src} className="group relative aspect-[3/2] overflow-hidden rounded-card border border-lilac bg-lilac-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element -- foto dokumentasi rasio 3:2 */}
                    <img src={src} alt="Dokumentasi berita" className="h-full w-full object-cover" />
                    <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between gap-1">
                      <button
                        type="button"
                        onClick={() => mulaiCropGaleriLama(src)}
                        className="cursor-pointer rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-violet shadow hover:bg-lemon hover:text-ink"
                      >
                        Crop
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGaleriLama((prev) => prev.filter((x) => x !== src));
                          setHapusGaleriSrcs((prev) => (prev.includes(src) ? prev : [...prev, src]));
                        }}
                        className="cursor-pointer rounded-full bg-[#b4235a] px-2 py-0.5 text-[10px] font-semibold text-white shadow"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
                {galeriBaru.map((item) => (
                  <div key={item.id} className="group relative aspect-[3/2] overflow-hidden rounded-card border border-lilac bg-lilac-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau dokumentasi baru hasil crop */}
                    <img src={item.preview} alt="Dokumentasi baru" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        URL.revokeObjectURL(item.preview);
                        setGaleriBaru((prev) => prev.filter((x) => x.id !== item.id));
                      }}
                      className="absolute right-1.5 top-1.5 cursor-pointer rounded-full bg-[#b4235a] px-2 py-0.5 text-[10px] font-semibold text-white shadow"
                    >
                      Batal
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {errLokal && (
          <p className="mt-4 rounded-panel bg-pink px-4 py-2.5 text-sm font-semibold text-[#b4235a]" role="alert">
            {errLokal}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-lilac pt-4">
          {isUbah && awal ? (
            konfirmHapus ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onHapus(awal.id)}
                  className="cursor-pointer rounded-full bg-[#b4235a] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                >
                  Ya, hapus
                </button>
                <button
                  type="button"
                  onClick={() => setKonfirmHapus(false)}
                  className="cursor-pointer rounded-full bg-lilac-soft px-3.5 py-2 text-xs font-semibold text-ink hover:bg-lemon"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => setKonfirmHapus(true)}
                className="cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold text-muted transition-colors hover:bg-pink/60 hover:text-[#b4235a]"
              >
                Hapus berita
              </button>
            )
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={onTutup}
              className="cursor-pointer rounded-full bg-lilac-soft px-5 py-2.5 text-sm font-semibold text-ink hover:bg-lemon disabled:opacity-50"
            >
              Kembali
            </button>
            <button type="submit" disabled={busy} className={`${tombolUtama} cursor-pointer px-6 py-2.5 text-sm disabled:opacity-60`}>
              {memprosesCrop ? "Memproses foto..." : sibuk ? "Menyimpan..." : isUbah ? "Simpan Perubahan" : "Simpan Berita"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default function BeritaEditor({ konten, onChange, onTidakSah }: Props) {
  const [modal, setModal] = useState<ModeModal | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const daftarBerita = urutBeritaTerbaru(konten.berita);
  const penuh = daftarBerita.length >= MAKS_BERITA;

  async function kirim(init: RequestInit, pesanSukses?: string): Promise<boolean> {
    setMenyimpan(true);
    setError("");
    if (pesanSukses) setOk("");
    try {
      const res = await fetch("/api/admin/berita", init);
      if (res.status === 401) {
        onTidakSah();
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; konten?: Konten };
      if (!res.ok || !data.konten) {
        setError(data.error || "Gagal menyimpan berita.");
        return false;
      }
      onChange(data.konten);
      if (pesanSukses) setOk(pesanSukses);
      return true;
    } catch {
      setError("Gagal terhubung ke server.");
      return false;
    } finally {
      setMenyimpan(false);
    }
  }

  async function handleSimpan(fd: FormData) {
    if (!modal) return;
    if (modal.jenis === "tambah") {
      const sukses = await kirim({ method: "POST", body: fd }, "Berita baru berhasil ditambahkan.");
      if (sukses) setModal(null);
      return;
    }
    const sukses = await kirim({ method: "PATCH", body: fd }, "Artikel berita berhasil diperbarui.");
    if (sukses) setModal(null);
  }

  async function handleHapus(id: string) {
    const target = konten.berita.find((b) => b.id === id);
    const sukses = await kirim(
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      },
      `Berita "${target?.judul ?? "artikel"}" dihapus.`,
    );
    if (sukses) setModal(null);
  }

  async function toggleTerbit(b: Berita) {
    await kirim(
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: b.id, terbit: !b.terbit }),
      },
      b.terbit ? `"${b.judul}" dipindahkan ke draf.` : `"${b.judul}" sekarang tayang di website.`,
    );
  }

  return (
    <div className="space-y-5">
      <section className={kartu}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Berita &amp; Update</h2>
            <p className="mt-1 text-sm text-muted">
              3 berita terbaru yang tayang otomatis tampil di halaman utama; seluruh berita tersedia di halaman{" "}
              <Link href="/berita" target="_blank" className="font-semibold text-violet underline">
                /berita
              </Link>
              .
            </p>
          </div>

          <button
            type="button"
            disabled={penuh}
            onClick={() => {
              setError("");
              setOk("");
              setModal({ jenis: "tambah" });
            }}
            className={`${tombolUtama} cursor-pointer px-5 py-2.5 text-sm disabled:opacity-50`}
          >
            {penuh ? `Maks. ${MAKS_BERITA} Berita` : "+ Tambah Berita"}
          </button>
        </div>

        {error && (
          <p className="mt-4 rounded-panel bg-pink px-4 py-2.5 text-sm font-semibold text-[#b4235a]" role="alert">
            {error}
          </p>
        )}
        {ok && <p className="mt-4 rounded-panel bg-mint px-4 py-2.5 text-sm font-semibold text-ok">{ok}</p>}

        {daftarBerita.length === 0 ? (
          <div className="mt-6 rounded-panel bg-lilac-soft p-8 text-center">
            <p className="font-display text-base font-semibold text-ink">Belum ada berita</p>
            <p className="mt-1 text-sm text-muted">Klik tombol + Tambah Berita untuk menerbitkan kabar pertama.</p>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {daftarBerita.map((b) => (
              <li
                key={b.id}
                className="flex flex-col overflow-hidden rounded-panel border border-lilac bg-lilac-soft/35 transition-colors hover:border-violet/45"
              >
                <div className="relative aspect-[3/2] w-full shrink-0 overflow-hidden bg-lilac-soft">
                  {b.fotoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element -- pratinjau kartu berita admin rasio 3:2
                    <img src={b.fotoSrc} alt={b.judul} className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-muted">
                      Tanpa foto sampul
                    </div>
                  )}
                  <span
                    className={`absolute right-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${warnaKategori(b.kategori)}`}
                  >
                    {b.kategori}
                  </span>
                  <span
                    className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold shadow-sm ${
                      b.terbit ? "bg-mint text-ok" : "bg-white text-muted"
                    }`}
                  >
                    {b.terbit ? "Tayang" : "Draf"}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[11px] font-semibold text-muted">
                    {formatTanggalBerita(b.tanggal)}
                    {b.galeriFoto.length > 0 ? ` · ${b.galeriFoto.length} foto dokumentasi` : ""}
                  </p>
                  <h3 className="mt-1 line-clamp-2 font-display text-base font-semibold text-ink">{b.judul}</h3>
                  <p className="mb-4 mt-1.5 line-clamp-3 text-xs leading-relaxed text-muted">{b.ringkasan}</p>

                  <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-lilac pt-3">
                    <TombolIkon
                      label="Ubah berita"
                      warna="lembut"
                      onClick={() => {
                        setError("");
                        setOk("");
                        setModal({ jenis: "ubah", berita: b });
                      }}
                    >
                      <IkonUbah />
                    </TombolIkon>
                    <TombolIkon label={b.terbit ? "Jadikan draf (sembunyikan)" : "Tayangkan"} warna="lembut" disabled={menyimpan} onClick={() => void toggleTerbit(b)}>
                      {b.terbit ? <IkonSembunyi /> : <IkonMata />}
                    </TombolIkon>
                    {b.terbit && (
                      <Link
                        href={`/berita/${b.slug}`}
                        target="_blank"
                        aria-label="Lihat di website"
                        title="Lihat di website"
                        className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full text-violet hover:bg-lemon"
                      >
                        <IkonLuar />
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modal && (
        <ModalFormBerita
          mode={modal}
          sibuk={menyimpan}
          onSimpan={handleSimpan}
          onHapus={handleHapus}
          onTutup={() => setModal(null)}
        />
      )}
    </div>
  );
}
