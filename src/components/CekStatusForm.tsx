"use client";

import { linkWa, pesanKeAdmin } from "@/lib/pesanWa";
import Link from "next/link";
import { type FormEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { tombolSekunder, tombolUtama } from "@/components/BrandMark";
import { CentangGambar } from "@/components/CentangGambar";
import { kontak } from "@/content/lembaga";
import { formatWaktuIndo } from "@/lib/formatPendaftar";
import { labelStatus, type StatusPendaftar, warnaStatus } from "@/lib/statusPendaftar";

type HasilCekStatus = {
  kode: string;
  namaSamaran: string;
  status: StatusPendaftar;
  sesiLabel: string;
  pesanOrtu: string | null;
  dibuatPada: string;
  diubahPada: string | null;
};

type KondisiAlur = "selesai" | "aktif" | "tunggu" | "tolak";

type TahapAlur = {
  nomor: string;
  judul: string;
  keterangan: string;
  kondisi: KondisiAlur;
};

function susunTigaAlur(status: StatusPendaftar): TahapAlur[] {
  const langkah2Selesai = status === "mulai_belajar" || status === "ditolak" || status === "dibatalkan";
  const ditolakAtauBatal = status === "ditolak" || status === "dibatalkan";
  const mulaiBelajar = status === "mulai_belajar";

  return [
    {
      nomor: "1",
      judul: "Pengajuan Masuk",
      keterangan: "Formulir pendaftaran sudah tercatat dan kode Anda aktif.",
      kondisi: "selesai",
    },
    {
      nomor: "2",
      judul: status === "daftar_tunggu" ? "Daftar Tunggu" : "Proses Verifikasi",
      keterangan:
        status === "daftar_tunggu"
          ? "Sesi pilihan sedang penuh. Pengajuan masuk antrean sambil menunggu kursi kosong atau sesi lain."
          : langkah2Selesai
            ? "Admin sudah selesai memeriksa data dan ketersediaan slot kelas."
            : "Admin sedang meninjau pengajuan dan akan menghubungi lewat WhatsApp untuk jadwal test class.",
      kondisi: langkah2Selesai ? "selesai" : "aktif",
    },
    {
      nomor: "3",
      judul:
        status === "ditolak"
          ? "Keputusan: Ditolak"
          : status === "dibatalkan"
            ? "Keputusan: Dibatalkan"
            : status === "mulai_belajar"
              ? "Keputusan: Mulai Belajar"
              : "Keputusan Hasil",
      keterangan:
        status === "ditolak"
          ? "Mohon maaf, pengajuan belum dapat kami terima saat ini. Lihat pesan dari admin atau hubungi kami lewat WhatsApp."
          : status === "dibatalkan"
            ? "Pengajuan pendaftaran ini dibatalkan. Anda dapat mengajukan kembali kapan saja."
            : status === "mulai_belajar"
              ? "Murid aktif mengikuti sesi belajar di Lensa Baca. Akun rapot digital untuk orang tua dikirim admin lewat WhatsApp."
              : "Hasil konfirmasi test class dan jadwal belajar akan tampil di sini setelah dikonfirmasi admin.",
      kondisi: mulaiBelajar ? "selesai" : ditolakAtauBatal ? "tolak" : "tunggu",
    },
  ];
}

function gayaLencanaAlur(kondisi: KondisiAlur): string {
  switch (kondisi) {
    case "selesai":
      return "bg-mint text-ok";
    case "aktif":
      return "bg-lemon text-ink";
    case "tolak":
      return "bg-pink text-[#b4235a]";
    case "tunggu":
      return "bg-lilac text-muted";
  }
}

export default function CekStatusForm() {
  const [kodeInput, setKodeInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasil, setHasil] = useState<HasilCekStatus | null>(null);

  const permintaan = useRef<AbortController | null>(null);

  // Buang hasil lama dan batalkan pengecekan yang masih berjalan.
  const bersihkanHasil = useCallback(() => {
    permintaan.current?.abort();
    permintaan.current = null;
    setHasil(null);
    setError("");
    setLoading(false);
  }, []);

  const kosongkan = useCallback(() => {
    bersihkanHasil();
    setKodeInput("");
  }, [bersihkanHasil]);

  // Pencarian tidak boleh tertinggal untuk pengguna berikutnya (HP/komputer bisa dipakai bergantian).
  // Next.js (cacheComponents) hanya menyembunyikan halaman saat pindah, jadi state harus dikosongkan sendiri.
  useLayoutEffect(() => () => kosongkan(), [kosongkan]);

  // Sama halnya saat halaman dipulihkan dari cache browser lewat tombol kembali.
  useEffect(() => {
    const dipulihkan = (e: PageTransitionEvent) => {
      if (e.persisted) kosongkan();
    };
    window.addEventListener("pageshow", dipulihkan);
    return () => window.removeEventListener("pageshow", dipulihkan);
  }, [kosongkan]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const bersih = kodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
    bersihkanHasil();
    if (!/^[A-Z0-9]{8}$/.test(bersih)) {
      setError("Masukkan 8 huruf/angka kode pendaftaran (contoh: K7M3P9X2).");
      return;
    }

    const ctrl = new AbortController();
    permintaan.current = ctrl;
    setLoading(true);
    try {
      const res = await fetch("/api/cek-status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: bersih }),
        signal: ctrl.signal,
      });
      const data = (await res.json().catch(() => ({}))) as Partial<HasilCekStatus> & { error?: string };
      if (ctrl.signal.aborted) return;
      if (!res.ok || !data.kode || !data.status) {
        setError(data.error || "Kode pendaftaran tidak ditemukan.");
        return;
      }
      setHasil(data as HasilCekStatus);
    } catch {
      if (ctrl.signal.aborted) return;
      setError("Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      if (permintaan.current === ctrl) setLoading(false);
    }
  }

  const tigaAlur = hasil ? susunTigaAlur(hasil.status) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
        <form onSubmit={handleSubmit} noValidate className="lapis rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-9">
          <label htmlFor="kode-pendaftaran" className="block font-display text-xl font-bold text-ink sm:text-2xl">
            Masukkan kode pendaftaran
          </label>
          <p className="mt-1 text-sm text-muted">
            Ketik 8 huruf/angka kode yang didapat setelah mengirim formulir pendaftaran.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              id="kode-pendaftaran"
              type="text"
              inputMode="text"
              autoCapitalize="characters"
              autoComplete="off"
              maxLength={10}
              value={kodeInput}
              onChange={(e) => {
                setKodeInput(e.target.value.toUpperCase());
                bersihkanHasil();
              }}
              placeholder="Contoh: K7M3P9X2"
              className="min-w-0 flex-1 rounded-panel bg-lilac-soft px-4 py-3.5 font-mono text-lg font-bold tracking-[0.18em] text-ink placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/40"
            />
            <button
              type="submit"
              disabled={loading}
              className={`${tombolUtama} cursor-pointer whitespace-nowrap px-7 py-3.5 text-sm disabled:opacity-60`}
            >
              {loading ? "Mengecek..." : "Cek Status"}
            </button>
          </div>

          {error && (
            <p className="mt-4 rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
              {error}
            </p>
          )}
        </form>

        {hasil && tigaAlur && (
          <section className="lapis rounded-card bg-white p-5 [--edge:#7fcfae] sm:p-9" aria-live="polite">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Status pengajuan</p>
                <h2 className="mt-1 font-display text-2xl font-bold text-ink sm:text-3xl">
                  Kode <span className="font-mono tracking-wider text-violet">{hasil.kode}</span>
                </h2>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold sm:text-sm ${warnaStatus[hasil.status]}`}>
                {hasil.status === "mulai_belajar" && <CentangGambar className="h-3.5 w-3.5" tebal={2.6} />}
                {labelStatus[hasil.status]}
              </span>
            </div>

            {/* 3 Alur Proses Pendaftaran */}
            <ol className="mt-6 grid gap-3 sm:grid-cols-3" aria-label="3 alur proses pendaftaran">
              {tigaAlur.map((alur) => (
                <li
                  key={alur.nomor}
                  className={`rounded-panel p-4 ${
                    alur.kondisi === "tolak"
                      ? "bg-pink/55"
                      : alur.kondisi === "selesai"
                        ? "bg-mint/45"
                        : alur.kondisi === "aktif"
                          ? "bg-lemon/45"
                          : "bg-lilac-soft/75"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${gayaLencanaAlur(alur.kondisi)}`}
                    >
                      {alur.kondisi === "selesai" ? (
                        <CentangGambar className="h-4 w-4" tebal={2.6} />
                      ) : alur.kondisi === "tolak" ? (
                        "!"
                      ) : (
                        alur.nomor
                      )}
                    </span>
                    <p className="text-sm font-bold leading-tight text-ink">{alur.judul}</p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{alur.keterangan}</p>
                </li>
              ))}
            </ol>

            {/* Ringkasan aman (tanpa data sensitif) */}
            <dl className="mt-6 grid gap-3 rounded-panel bg-lilac-soft/75 p-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-muted">Nama calon murid</dt>
                <dd className="font-bold text-ink">{hasil.namaSamaran}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Sesi pilihan</dt>
                <dd className="font-bold text-ink">{hasil.sesiLabel || "Belum dipilih"}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-muted">Diajukan pada</dt>
                <dd className="font-medium text-ink">{formatWaktuIndo(hasil.dibuatPada)}</dd>
              </div>
              {hasil.diubahPada && (
                <div>
                  <dt className="text-xs font-medium text-muted">Pembaruan terakhir</dt>
                  <dd className="font-medium text-ink">{formatWaktuIndo(hasil.diubahPada)}</dd>
                </div>
              )}
            </dl>

            {hasil.pesanOrtu && (
              <div className="mt-4 rounded-panel bg-lemon/35 p-4">
                <p className="text-xs font-bold text-ink">Pesan dari Admin</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{hasil.pesanOrtu}</p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={linkWa(kontak.whatsapp, pesanKeAdmin.cekStatus(hasil.kode))}
                target="_blank"
                rel="noopener noreferrer"
                className={`${tombolUtama} px-6 py-3 text-sm`}
              >
                Tanya admin via WhatsApp
              </a>
              {hasil.status === "mulai_belajar" && (
                <Link href="/masuk" className={`${tombolSekunder} px-6 py-3 text-sm`}>
                  Masuk akun orang tua
                </Link>
              )}
              {(hasil.status === "ditolak" || hasil.status === "dibatalkan") && (
                <Link href="/daftar" className={`${tombolSekunder} px-6 py-3 text-sm`}>
                  Daftar ulang / pilih sesi lain
                </Link>
              )}
            </div>
          </section>
        )}
    </div>
  );
}
