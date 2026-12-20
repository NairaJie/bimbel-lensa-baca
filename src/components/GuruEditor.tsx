"use client";

import { useEffect, useRef, useState } from "react";
import { tombolUtama } from "@/components/BrandMark";
import CropFotoStaff, { buatCropAwal, eksporCropGambar, type NilaiCrop } from "@/components/CropFotoStaff";
import { ekstrakHandleInstagram, type Guru, type Konten, MAKS_GURU, urlInstagram } from "@/lib/konten";

type Props = {
  konten: Konten;
  onChange: (k: Konten) => void;
  onTidakSah: () => void;
};

type ModeModal =
  | { jenis: "tambah" }
  | { jenis: "ubah"; guru: Guru };

type ItemAntreanBatch = {
  id: string;
  file: File;
  preview: string;
  nama: string;
  bio: string;
  instagram: string;
  email: string;
  crop: NilaiCrop | null;
};

const MAKS_MENTAH_BYTE = 15 * 1024 * 1024; // 15 MB sebelum di-crop di browser
const EKSTENSI_GAMBAR = /\.(jpe?g|png|webp|gif|bmp|avif|svg)$/i;

const kartu = "lapis rounded-card bg-white p-5 sm:p-6";
const inputKelas =
  "mt-1.5 w-full rounded-panel bg-lilac-soft px-4 py-3 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";
const labelKelas = "block text-xs font-semibold text-ink";

function inisial(nama: string): string {
  const bagian = nama.trim().split(/\s+/);
  if (!bagian[0]) return "?";
  return bagian.length === 1 ? bagian[0].slice(0, 1).toUpperCase() : `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

function validasiGambarMentah(f: File): string | null {
  if (f.size > MAKS_MENTAH_BYTE) return `Ukuran "${f.name}" melebihi batas 15 MB.`;
  if (!f.type.startsWith("image/") && !EKSTENSI_GAMBAR.test(f.name)) {
    return `File "${f.name}" bukan gambar yang didukung.`;
  }
  return null;
}

function namaDariFile(namaFile: string): string {
  const tanpaExt = namaFile.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!tanpaExt) return "Pengajar Baru";
  return tanpaExt
    .split(" ")
    .map((k) => (k ? k[0].toUpperCase() + k.slice(1) : ""))
    .join(" ")
    .slice(0, 60);
}

// Modal bersama untuk Tambah 1 Staff atau Ubah Data Staff (dengan crop dimensi web 10:9).
function ModalFormGuru({
  mode,
  sibuk,
  onSimpan,
  onHapus,
  onPilihBanyak,
  onTutup,
}: {
  mode: ModeModal;
  sibuk: boolean;
  onSimpan: (data: {
    nama: string;
    bio: string;
    instagram: string;
    email: string;
    file: File | null;
    hapusFoto: boolean;
  }) => Promise<void>;
  onHapus?: (id: string) => Promise<void>;
  onPilihBanyak?: (files: File[]) => void;
  onTutup: () => void;
}) {
  const isUbah = mode.jenis === "ubah";
  const guruAwal = isUbah ? mode.guru : null;

  const [nama, setNama] = useState(guruAwal?.nama ?? "");
  const [bio, setBio] = useState(guruAwal ? guruAwal.bio || guruAwal.peran : "");
  const [instagram, setInstagram] = useState(guruAwal?.instagram ? ekstrakHandleInstagram(guruAwal.instagram) : "");
  const [email, setEmail] = useState(guruAwal?.email ?? "");
  const [tersalin, setTersalin] = useState<"ig" | "email" | null>(null);

  // Sumber gambar untuk cropper: file lokal baru (object URL) atau foto tersimpan (ketika admin ingin crop ulang).
  const [cropSumber, setCropSumber] = useState<{ src: string; namaFile: string; objekLokal: boolean } | null>(null);
  const [cropState, setCropState] = useState<NilaiCrop | null>(null);
  const [hapusFoto, setHapusFoto] = useState(false);
  const [memprosesCrop, setMemprosesCrop] = useState(false);
  const [seret, setSeret] = useState(false);
  const [konfirmHapus, setKonfirmHapus] = useState(false);
  const [errLokal, setErrLokal] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const banyakFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (cropSumber?.objekLokal) URL.revokeObjectURL(cropSumber.src);
    };
  }, [cropSumber]);

  const previewTersimpan = hapusFoto ? null : (guruAwal?.fotoSrc ?? null);
  const sedangCrop = Boolean(cropSumber);

  function terimaFiles(fileList: FileList | File[] | null) {
    setErrLokal("");
    if (!fileList) return;
    const daftar = Array.from(fileList);
    if (daftar.length === 0) return;

    if (!isUbah && daftar.length > 1 && onPilihBanyak) {
      onPilihBanyak(daftar);
      return;
    }

    const f = daftar[0];
    const galat = validasiGambarMentah(f);
    if (galat) {
      setErrLokal(galat);
      return;
    }
    const url = URL.createObjectURL(f);
    setCropSumber((prev) => {
      if (prev?.objekLokal) URL.revokeObjectURL(prev.src);
      return { src: url, namaFile: f.name, objekLokal: true };
    });
    setCropState(null);
    setHapusFoto(false);
  }

  async function salinTeks(jenis: "ig" | "email", nilai: string) {
    if (!nilai.trim()) return;
    try {
      await navigator.clipboard.writeText(nilai.trim());
      setTersalin(jenis);
      setTimeout(() => setTersalin(null), 1800);
    } catch {
      // Abaikan jika izin clipboard diblokir browser
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (nama.trim().length < 2) {
      setErrLokal("Nama guru wajib diisi minimal 2 karakter.");
      return;
    }

    let fileHasilCrop: File | null = null;
    if (cropSumber) {
      setMemprosesCrop(true);
      setErrLokal("");
      try {
        const nilai = cropState ?? buatCropAwal(800, 720);
        fileHasilCrop = await eksporCropGambar(cropSumber.src, nilai, cropSumber.namaFile);
      } catch (err) {
        setErrLokal(err instanceof Error ? err.message : "Gagal memproses hasil crop foto.");
        setMemprosesCrop(false);
        return;
      }
      setMemprosesCrop(false);
    }

    await onSimpan({
      nama: nama.trim(),
      bio: bio.trim(),
      instagram: instagram.trim(),
      email: email.trim(),
      file: fileHasilCrop,
      hapusFoto,
    });
  }

  const busy = sibuk || memprosesCrop;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-guru-judul"
    >
      <button type="button" aria-label="Tutup jendela" onClick={onTutup} className="fixed inset-0" />

      <form
        onSubmit={submit}
        className="lapis relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-card bg-white p-5 sm:p-7"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id="modal-guru-judul" className="font-display text-xl font-semibold text-ink sm:text-2xl">
            {isUbah ? "Ubah Data Profil Guru" : "Tambah Profil Guru Baru"}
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
            <label htmlFor="guru-nama" className={labelKelas}>
              Nama Lengkap / Panggilan Guru *
            </label>
            <input
              id="guru-nama"
              type="text"
              maxLength={60}
              required
              value={nama}
              onChange={(e) => {
                setNama(e.target.value);
                if (errLokal) setErrLokal("");
              }}
              placeholder="Contoh: Miss Rina"
              className={inputKelas}
            />
          </div>

          <div>
            <label htmlFor="guru-deskripsi" className={labelKelas}>
              Deskripsi Guru
            </label>
            <textarea
              id="guru-deskripsi"
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Contoh: Pengajar calistung yang sabar membimbing anak mengenal huruf, menulis rapi, dan berhitung dasar."
              className={inputKelas}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="guru-ig" className={labelKelas}>
                Nama Instagram (opsional)
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <div className="relative min-w-0 flex-1">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 select-none text-sm font-semibold text-muted">
                    @
                  </span>
                  <input
                    id="guru-ig"
                    type="text"
                    maxLength={80}
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    placeholder="Contoh: missrina"
                    className={`${inputKelas} mt-0 pl-8`}
                  />
                </div>
                {instagram.trim() && (
                  <button
                    type="button"
                    onClick={() => void salinTeks("ig", urlInstagram(instagram) || instagram)}
                    className="shrink-0 cursor-pointer rounded-panel bg-lilac px-3 text-xs font-semibold text-ink hover:bg-lemon"
                  >
                    {tersalin === "ig" ? "Tersalin" : "Salin"}
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="guru-email" className={labelKelas}>
                Email Guru (opsional)
              </label>
              <div className="mt-1.5 flex gap-1.5">
                <input
                  id="guru-email"
                  type="email"
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className={`${inputKelas} mt-0 min-w-0 flex-1`}
                />
                {email.trim() && (
                  <button
                    type="button"
                    onClick={() => void salinTeks("email", email)}
                    className="shrink-0 cursor-pointer rounded-panel bg-lilac px-3 text-xs font-semibold text-ink hover:bg-lemon"
                  >
                    {tersalin === "email" ? "Tersalin" : "Salin"}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Bagian Foto + Crop Dimensi Web */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={labelKelas}>Foto Profil (JPG, PNG, WebP, AVIF, GIF, BMP · otomatis di-crop ke 10:9)</span>
              {sedangCrop && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="cursor-pointer text-[11px] font-semibold text-violet hover:underline"
                  >
                    Ganti file foto
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCropSumber((prev) => {
                        if (prev?.objekLokal) URL.revokeObjectURL(prev.src);
                        return null;
                      });
                      setCropState(null);
                    }}
                    className="cursor-pointer text-[11px] font-semibold text-[#b4235a] hover:underline"
                  >
                    Batalkan pilih
                  </button>
                </div>
              )}
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple={!isUbah}
              className="hidden"
              onChange={(e) => {
                terimaFiles(e.target.files);
                e.target.value = "";
              }}
            />

            {sedangCrop && cropSumber ? (
              <div className="mt-2">
                <CropFotoStaff src={cropSumber.src} nilai={cropState} onChange={setCropState} />
              </div>
            ) : (
              <>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setSeret(true);
                  }}
                  onDragLeave={() => setSeret(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setSeret(false);
                    terimaFiles(e.dataTransfer.files);
                  }}
                  className={`mt-1.5 flex min-h-28 cursor-pointer items-center gap-3.5 rounded-panel border-2 border-dashed p-3.5 transition-colors ${
                    seret ? "border-violet bg-lilac/60" : "border-violet/35 bg-lilac-soft/45 hover:border-violet hover:bg-lilac-soft"
                  }`}
                >
                  {previewTersimpan ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau foto profil guru tersimpan */}
                      <img
                        src={previewTersimpan}
                        alt={nama || "Foto profil guru"}
                        className="h-20 w-22 shrink-0 rounded-card bg-[#f7f7fb] object-cover object-[50%_32%] ring-2 ring-white"
                      />
                      <div className="min-w-0 text-left">
                        <p className="text-xs font-semibold text-ok">Foto Profil Aktif</p>
                        <p className="mt-0.5 text-[11px] text-muted">Klik atau tarik foto baru ke sini untuk mengganti</p>
                      </div>
                    </>
                  ) : (
                    <div className="mx-auto py-1 text-center">
                      <svg
                        viewBox="0 0 24 24"
                        className="mx-auto h-6 w-6 text-violet"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden
                      >
                        <path d="M12 16V7" />
                        <path d="M8.5 10.5L12 7l3.5 3.5" />
                        <path d="M20 16.5A4.5 4.5 0 0 0 17.5 8h-1.2A7 7 0 1 0 4 14.9" />
                      </svg>
                      <p className="mt-1 text-xs font-semibold text-ink">
                        {isUbah ? "Klik atau Tarik file foto ke sini" : "Klik atau Tarik 1 / beberapa foto staff ke sini"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        JPG, PNG, WebP, AVIF, GIF, BMP · langsung bisa di-crop sesuai dimensi web
                      </p>
                    </div>
                  )}
                </div>

                {previewTersimpan && (
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setCropSumber({ src: previewTersimpan, namaFile: nama || "foto-guru", objekLokal: false });
                        setCropState(null);
                      }}
                      className="cursor-pointer rounded-full bg-lilac px-3 py-1 text-[11px] font-semibold text-violet hover:bg-lemon hover:text-ink"
                    >
                      Crop / Atur posisi foto ini
                    </button>
                    <button
                      type="button"
                      onClick={() => setHapusFoto(true)}
                      className="cursor-pointer text-[11px] font-semibold text-[#b4235a] hover:underline"
                    >
                      Hapus foto
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {errLokal && (
          <p className="mt-4 rounded-panel bg-pink px-4 py-2.5 text-sm font-semibold text-[#b4235a]" role="alert">
            {errLokal}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-lilac pt-4">
          {isUbah && guruAwal && onHapus ? (
            konfirmHapus ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onHapus(guruAwal.id)}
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
                Hapus guru
              </button>
            )
          ) : !isUbah && onPilihBanyak ? (
            <>
              <input
                ref={banyakFileRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    onPilihBanyak(Array.from(e.target.files));
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => banyakFileRef.current?.click()}
                className="cursor-pointer rounded-full bg-lemon px-4 py-2 text-xs font-semibold text-ink hover:bg-paper disabled:opacity-50 sm:text-sm"
              >
                + Upload Banyak Foto
              </button>
            </>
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
            <button
              type="submit"
              disabled={busy}
              className={`${tombolUtama} cursor-pointer px-6 py-2.5 text-sm disabled:opacity-50`}
            >
              {memprosesCrop ? "Memproses foto..." : sibuk ? "Menyimpan..." : isUbah ? "Simpan Perubahan" : "Tambahkan Data"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// Modal untuk mengunggah beberapa file foto staff sekaligus dan mengatur crop tiap foto sesuai dimensi web.
function ModalBatchGuru({
  filesAwal,
  sisaSlot,
  onTambahSatu,
  onTutup,
  onSelesai,
}: {
  filesAwal: File[];
  sisaSlot: number;
  onTambahSatu: (fd: FormData) => Promise<boolean>;
  onTutup: () => void;
  onSelesai: (jumlahBerhasil: number) => void;
}) {
  const [antrean, setAntrean] = useState<ItemAntreanBatch[]>(() =>
    filesAwal.slice(0, sisaSlot).map((f, idx) => ({
      id: `${Date.now()}-${idx}-${f.name}`,
      file: f,
      preview: URL.createObjectURL(f),
      nama: namaDariFile(f.name),
      bio: "",
      instagram: "",
      email: "",
      crop: null,
    })),
  );
  const [aktifId, setAktifId] = useState<string>(() => antrean[0]?.id ?? "");
  const [error, setError] = useState(() =>
    filesAwal.length > sisaSlot
      ? `Sisa slot guru hanya ${sisaSlot} (maks. ${MAKS_GURU}). ${sisaSlot} file pertama yang dimasukkan ke antrean.`
      : "",
  );
  const [progres, setProgres] = useState<{ saatIni: number; total: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const antreanRef = useRef(antrean);

  useEffect(() => {
    antreanRef.current = antrean;
  }, [antrean]);

  useEffect(() => {
    return () => {
      for (const item of antreanRef.current) URL.revokeObjectURL(item.preview);
    };
  }, []);

  const aktif = antrean.find((a) => a.id === aktifId) ?? antrean[0] ?? null;

  function tambahFiles(fileList: FileList | null) {
    if (!fileList) return;
    setError("");
    const sisa = sisaSlot - antrean.length;
    if (sisa <= 0) {
      setError(`Maksimal ${MAKS_GURU} guru. Hapus item di antrean jika ingin mengganti.`);
      return;
    }
    const valid: ItemAntreanBatch[] = [];
    const ditolak: string[] = [];
    for (const f of Array.from(fileList)) {
      const galat = validasiGambarMentah(f);
      if (galat) {
        ditolak.push(galat);
        continue;
      }
      if (valid.length >= sisa) break;
      valid.push({
        id: `${Date.now()}-${Math.random()}-${f.name}`,
        file: f,
        preview: URL.createObjectURL(f),
        nama: namaDariFile(f.name),
        bio: "",
        instagram: "",
        email: "",
        crop: null,
      });
    }
    if (ditolak.length > 0) setError(ditolak[0]);
    if (valid.length > 0) {
      setAntrean((prev) => [...prev, ...valid]);
      if (!aktif) setAktifId(valid[0].id);
    }
  }

  function ubahAktif(patch: Partial<ItemAntreanBatch>) {
    if (!aktif) return;
    setAntrean((prev) => prev.map((it) => (it.id === aktif.id ? { ...it, ...patch } : it)));
  }

  function hapusItem(id: string) {
    setAntrean((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.preview);
      const sisa = prev.filter((p) => p.id !== id);
      if (aktifId === id) setAktifId(sisa[0]?.id ?? "");
      return sisa;
    });
  }

  async function unggahSemua() {
    setError("");
    const kurang = antrean.find((a) => a.nama.trim().length < 2);
    if (kurang) {
      setAktifId(kurang.id);
      setError("Setiap staff wajib memiliki nama minimal 2 karakter.");
      return;
    }

    let suksesCount = 0;
    for (let i = 0; i < antrean.length; i++) {
      const item = antrean[i];
      setProgres({ saatIni: i + 1, total: antrean.length });
      try {
        const nilai = item.crop ?? buatCropAwal(800, 720);
        const hasilCrop = await eksporCropGambar(item.preview, nilai, item.nama);
        const fd = new FormData();
        fd.append("nama", item.nama.trim());
        fd.append("bio", item.bio.trim());
        fd.append("instagram", item.instagram.trim());
        fd.append("email", item.email.trim());
        fd.append("foto", hasilCrop);

        const ok = await onTambahSatu(fd);
        if (!ok) {
          setProgres(null);
          setAktifId(item.id);
          return;
        }
        suksesCount++;
      } catch (err) {
        setError(err instanceof Error ? err.message : `Gagal memproses foto "${item.nama}".`);
        setProgres(null);
        setAktifId(item.id);
        return;
      }
    }
    setProgres(null);
    onSelesai(suksesCount);
  }

  const sibuk = progres !== null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-batch-guru"
    >
      <button type="button" aria-label="Tutup jendela" disabled={sibuk} onClick={onTutup} className="fixed inset-0" />

      <div className="lapis relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-card bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="modal-batch-guru" className="font-display text-xl font-semibold text-ink sm:text-2xl">
              Upload &amp; Sesuaikan Beberapa Foto Staff ({antrean.length})
            </h2>
            <p className="mt-1 text-xs text-muted">
              Pilih tiap foto di daftar, geser/zoom agar pas dimensi kartu website (10:9), lalu unggah sekaligus.
            </p>
          </div>
          <button
            type="button"
            disabled={sibuk}
            onClick={onTutup}
            aria-label="Tutup"
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-ink hover:bg-lemon disabled:opacity-50"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            tambahFiles(e.target.files);
            e.target.value = "";
          }}
        />

        <div className="mt-5 grid gap-5 lg:grid-cols-[15rem_1fr]">
          {/* Daftar antrean file foto */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink">Antrean foto ({antrean.length}/{sisaSlot})</span>
              {antrean.length < sisaSlot && (
                <button
                  type="button"
                  disabled={sibuk}
                  onClick={() => fileRef.current?.click()}
                  className="cursor-pointer rounded-full bg-lilac px-2.5 py-1 text-[11px] font-semibold text-violet hover:bg-lemon hover:text-ink"
                >
                  + Tambah file
                </button>
              )}
            </div>

            {antrean.length === 0 ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full cursor-pointer flex-col items-center justify-center rounded-panel border-2 border-dashed border-violet/35 bg-lilac-soft/50 p-6 text-center hover:border-violet hover:bg-lilac-soft"
              >
                <span className="text-xs font-semibold text-ink">Klik untuk pilih beberapa foto</span>
                <span className="mt-1 text-[11px] text-muted">JPG, PNG, WebP, AVIF, GIF, BMP</span>
              </button>
            ) : (
              <ul className="max-h-72 space-y-2 overflow-y-auto pr-1 lg:max-h-[26rem]">
                {antrean.map((it, idx) => {
                  const dipilih = aktif?.id === it.id;
                  return (
                    <li key={it.id} className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={sibuk}
                        onClick={() => setAktifId(it.id)}
                        className={`flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-panel p-2 text-left transition-colors ${
                          dipilih ? "bg-violet text-white" : "bg-lilac-soft text-ink hover:bg-lilac"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail antrean batch */}
                        <img
                          src={it.preview}
                          alt={it.nama}
                          className="h-10 w-11 shrink-0 rounded-lg bg-white object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">
                            #{idx + 1} {it.nama || "Tanpa nama"}
                          </p>
                          <p className={`text-[10px] ${dipilih ? "text-white/80" : "text-muted"}`}>
                            {it.crop ? "Sudah diatur" : "Siap di-crop"}
                          </p>
                        </div>
                      </button>
                      <button
                        type="button"
                        disabled={sibuk}
                        onClick={() => hapusItem(it.id)}
                        aria-label={`Hapus ${it.nama} dari antrean`}
                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-lilac-soft text-xs font-semibold text-muted hover:bg-pink hover:text-[#b4235a] disabled:opacity-40"
                      >
                        ×
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Editor crop + data staff untuk foto yang sedang dipilih */}
          {aktif ? (
            <div className="space-y-4">
              <CropFotoStaff
                key={aktif.id}
                src={aktif.preview}
                nilai={aktif.crop}
                onChange={(crop) => ubahAktif({ crop })}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="batch-nama" className={labelKelas}>
                    Nama Lengkap / Panggilan Staff *
                  </label>
                  <input
                    id="batch-nama"
                    type="text"
                    maxLength={60}
                    value={aktif.nama}
                    onChange={(e) => ubahAktif({ nama: e.target.value })}
                    className={inputKelas}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="batch-bio" className={labelKelas}>
                    Deskripsi Guru (opsional)
                  </label>
                  <textarea
                    id="batch-bio"
                    rows={2}
                    maxLength={240}
                    value={aktif.bio}
                    onChange={(e) => ubahAktif({ bio: e.target.value })}
                    placeholder="Contoh: Pengajar calistung ramah anak..."
                    className={inputKelas}
                  />
                </div>
                <div>
                  <label htmlFor="batch-ig" className={labelKelas}>
                    Nama Instagram (opsional)
                  </label>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 select-none text-sm font-semibold text-muted">
                      @
                    </span>
                    <input
                      id="batch-ig"
                      type="text"
                      maxLength={80}
                      value={aktif.instagram}
                      onChange={(e) => ubahAktif({ instagram: e.target.value })}
                      placeholder="missrina"
                      className={`${inputKelas} mt-0 pl-8`}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="batch-email" className={labelKelas}>
                    Email (opsional)
                  </label>
                  <input
                    id="batch-email"
                    type="email"
                    maxLength={120}
                    value={aktif.email}
                    onChange={(e) => ubahAktif({ email: e.target.value })}
                    placeholder="nama@email.com"
                    className={inputKelas}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-panel bg-lilac-soft/50 p-10 text-sm text-muted">
              Pilih foto dari tombol di sebelah kiri untuk mulai menyesuaikan posisi gambar.
            </div>
          )}
        </div>

        {error && (
          <p className="mt-4 rounded-panel bg-pink px-4 py-2.5 text-sm font-semibold text-[#b4235a]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-lilac pt-4">
          <button
            type="button"
            disabled={sibuk}
            onClick={onTutup}
            className="cursor-pointer rounded-full bg-lilac-soft px-5 py-2.5 text-sm font-semibold text-ink hover:bg-lemon disabled:opacity-50"
          >
            Kembali
          </button>
          <button
            type="button"
            disabled={sibuk || antrean.length === 0}
            onClick={() => void unggahSemua()}
            className={`${tombolUtama} cursor-pointer px-6 py-2.5 text-sm disabled:opacity-50`}
          >
            {progres
              ? `Mengunggah ${progres.saatIni} dari ${progres.total}...`
              : `Simpan & Upload Semua (${antrean.length} Staff)`}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function GuruEditor({ konten, onChange, onTidakSah }: Props) {
  const [modal, setModal] = useState<ModeModal | null>(null);
  const [batchFiles, setBatchFiles] = useState<File[] | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  const sisaSlot = Math.max(0, MAKS_GURU - konten.guru.length);
  const penuh = sisaSlot === 0;

  async function kirim(init: RequestInit, pesanSukses?: string): Promise<boolean> {
    setMenyimpan(true);
    setError("");
    if (pesanSukses) setOk("");
    try {
      const res = await fetch("/api/admin/guru", init);
      if (res.status === 401) {
        onTidakSah();
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string; konten?: Konten };
      if (!res.ok || !data.konten) {
        setError(data.error || "Gagal menyimpan profil guru.");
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

  async function handleSimpan(data: {
    nama: string;
    bio: string;
    instagram: string;
    email: string;
    file: File | null;
    hapusFoto: boolean;
  }) {
    if (!modal) return;
    const fd = new FormData();
    fd.append("nama", data.nama);
    fd.append("bio", data.bio);
    fd.append("instagram", data.instagram);
    fd.append("email", data.email);
    if (data.file) fd.append("foto", data.file);

    if (modal.jenis === "tambah") {
      const sukses = await kirim({ method: "POST", body: fd }, `Guru baru "${data.nama}" berhasil ditambahkan.`);
      if (sukses) setModal(null);
      return;
    }

    fd.append("id", modal.guru.id);
    if (data.hapusFoto) fd.append("hapusFoto", "true");
    const sukses = await kirim({ method: "PATCH", body: fd }, `Profil "${data.nama}" berhasil diperbarui.`);
    if (sukses) setModal(null);
  }

  async function handleHapus(id: string) {
    const target = konten.guru.find((g) => g.id === id);
    const sukses = await kirim(
      {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      },
      `Profil "${target?.nama ?? "guru"}" dihapus.`,
    );
    if (sukses) setModal(null);
  }

  function bukaBatchDariFiles(files: File[]) {
    const valid: File[] = [];
    for (const f of files) {
      const galat = validasiGambarMentah(f);
      if (galat) {
        setError(galat);
        continue;
      }
      valid.push(f);
    }
    if (valid.length === 0) return;
    setModal(null);
    setBatchFiles(valid);
  }

  return (
    <div className="space-y-5">
      <section className={kartu}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-ink">Profil Guru &amp; Staff</h2>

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
            {penuh ? `Maks. ${MAKS_GURU} Staff` : "+ Tambah Guru"}
          </button>
        </div>

        <p className="mt-1.5 text-xs text-muted">
          Klik kartu untuk mengedit atau men-crop ulang foto agar pas di dimensi kartu website (10:9). Gunakan{" "}
          <strong>+ Upload Banyak Foto</strong> untuk mengunggah beberapa foto staff sekaligus.
        </p>

        {error && (
          <p className="mt-4 rounded-panel bg-pink px-4 py-2.5 text-sm font-semibold text-[#b4235a]" role="alert">
            {error}
          </p>
        )}
        {ok && <p className="mt-4 rounded-panel bg-mint px-4 py-2.5 text-sm font-semibold text-ok">{ok}</p>}

        {konten.guru.length === 0 ? (
          <div className="mt-5 rounded-panel bg-lilac-soft/75 p-8 text-center">
            <p className="font-display text-lg font-semibold text-ink">Belum ada profil guru</p>
            <p className="mt-1 text-sm text-muted">
              Klik <strong>+ Tambah Guru</strong> atau <strong>+ Upload Banyak Foto</strong> di kanan atas untuk menambahkan pengajar.
            </p>
          </div>
        ) : (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {konten.guru.map((g, i) => {
              const deskripsi = g.bio || g.peran;
              return (
                <li key={g.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setOk("");
                      setModal({ jenis: "ubah", guru: g });
                    }}
                    className="group flex h-full w-full cursor-pointer flex-col overflow-hidden rounded-card bg-lilac-soft/65 text-left ring-2 ring-lilac transition-all hover:-translate-y-0.5 hover:bg-white hover:ring-violet"
                  >
                    <div className="relative aspect-[10/9] w-full overflow-hidden bg-[#f7f7fb]">
                      {g.fotoSrc ? (
                        // eslint-disable-next-line @next/next/no-img-element -- foto profil guru dari /api/galeri
                        <img
                          src={g.fotoSrc}
                          alt={`Foto ${g.nama}`}
                          className="h-full w-full object-cover object-[50%_32%] transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-pink/75 font-display text-4xl font-semibold text-violet">
                          {inisial(g.nama)}
                        </div>
                      )}
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-ink/80 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        #{i + 1}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col justify-center p-4 text-center">
                      <p className="font-display text-base font-semibold leading-snug text-ink">{g.nama}</p>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">
                        {deskripsi || "Klik untuk tambah deskripsi guru"}
                      </p>
                      {(g.instagram || g.email) && (
                        <div className="mt-2.5 flex items-center justify-center gap-2 text-muted">
                          {g.instagram && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-pink/70 px-2 py-0.5 text-[10px] font-semibold text-[#b4235a]">
                              IG
                            </span>
                          )}
                          {g.email && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-lilac px-2 py-0.5 text-[10px] font-semibold text-violet">
                              Email
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {modal && (
        <ModalFormGuru
          mode={modal}
          sibuk={menyimpan}
          onSimpan={handleSimpan}
          onHapus={handleHapus}
          onPilihBanyak={bukaBatchDariFiles}
          onTutup={() => setModal(null)}
        />
      )}

      {batchFiles && (
        <ModalBatchGuru
          filesAwal={batchFiles}
          sisaSlot={sisaSlot}
          onTambahSatu={(fd) => kirim({ method: "POST", body: fd })}
          onTutup={() => setBatchFiles(null)}
          onSelesai={(jumlah) => {
            setBatchFiles(null);
            setOk(`${jumlah} profil staff beserta foto hasil crop berhasil diunggah.`);
          }}
        />
      )}
    </div>
  );
}
