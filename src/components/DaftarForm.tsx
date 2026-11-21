"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { tombolSekunder, tombolUtama } from "@/components/BrandMark";
import type { JadwalHari } from "@/content/lembaga";
import {
  formatNomorHp,
  formatTanggalIndo,
  formatWaktuIndo,
  hitungUsiaRingkas,
  validasiNomorHp,
} from "@/lib/formatPendaftar";
import { cariSesiDiJadwal, formatLabelSesi } from "@/lib/slotHelper";

type Props = {
  initialJadwal: JadwalHari[];
  waBase: string;
  intro?: ReactNode;
  sidebar?: ReactNode;
};

type FormDataState = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  alamat: string;
  noHp: string;
  sesiId: string;
  website: string; // honeypot
  setuju: boolean;
};

type FormErrors = Partial<Record<keyof FormDataState, string>>;

type HasilDaftar = {
  namaAnak: string;
  ttl: string;
  usia: string | null;
  namaOrtu: string;
  alamat: string;
  noHp: string;
  sesiLabel: string;
  waktuDaftar: string;
};

function buatPesanWa(data: HasilDaftar): string {
  const ttlLengkap = data.usia ? `${data.ttl} (Usia ± ${data.usia})` : data.ttl;
  return [
    "Halo Bimbel Lensa Baca, saya ingin mengajukan pendaftaran murid baru:",
    "",
    "*PENGAJUAN PENDAFTARAN MURID BARU*",
    `Tanggal Pengajuan: ${data.waktuDaftar}`,
    "Status: Menunggu cek slot & konfirmasi admin",
    "",
    "*Pilihan Slot Sesi Kelas*",
    `• Sesi Diajukan: ${data.sesiLabel}`,
    "",
    "*Data Calon Murid*",
    `• Nama Lengkap Anak: ${data.namaAnak}`,
    `• Tempat, Tanggal Lahir: ${ttlLengkap}`,
    "",
    "*Data Orang Tua / Wali*",
    `• Nama Orang Tua/Wali: ${data.namaOrtu}`,
    `• Alamat Lengkap: ${data.alamat}`,
    `• No. HP / WhatsApp: ${data.noHp}`,
    "",
    "_Saya memahami pendaftaran ini belum langsung mengunci kursi kelas dan menunggu konfirmasi slot & jadwal test class dari admin Lensa Baca._",
    "",
    "Mohon konfirmasinya ya. Terima kasih!",
  ].join("\n");
}

const inputKelas =
  "mt-2 w-full rounded-panel bg-lilac-soft/80 px-4 py-3.5 text-ink placeholder:text-muted/65 transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35";

export default function DaftarForm({ initialJadwal, waBase, intro, sidebar }: Props) {
  const searchParams = useSearchParams();
  const sesiParam = searchParams.get("sesi") ?? "";

  const [jadwal, setJadwal] = useState<JadwalHari[]>(initialJadwal);
  const [challengeToken, setChallengeToken] = useState("");

  const sesiAwalValid = useMemo(() => {
    if (!sesiParam) return "";
    const found = cariSesiDiJadwal(initialJadwal, sesiParam);
    return found && found.kosong > 0 ? found.id : "";
  }, [initialJadwal, sesiParam]);

  const [form, setForm] = useState<FormDataState>({
    namaAnak: "",
    tempatLahir: "",
    tanggalLahir: "",
    namaOrtu: "",
    alamat: "",
    noHp: "",
    sesiId: sesiAwalValid,
    website: "",
    setuju: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasil, setHasil] = useState<HasilDaftar | null>(null);

  const muatToken = useCallback(async () => {
    try {
      const res = await fetch("/api/human-challenge", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { token: string };
        setChallengeToken(data.token);
      }
    } catch {
      // Abaikan jika gagal sementara
    }
  }, []);

  const muatSlots = useCallback(async () => {
    try {
      const res = await fetch("/api/slots", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { jadwal: JadwalHari[] };
        setJadwal(data.jadwal);
      }
    } catch {
      // Gunakan data awal
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    const raf = requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    });
    return () => cancelAnimationFrame(raf);
  }, [sesiParam]);

  useEffect(() => {
    let aktif = true;
    fetch("/api/human-challenge", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { token?: string } | null) => {
        if (aktif && data?.token) {
          setChallengeToken(data.token);
        }
      })
      .catch(() => undefined);

    fetch("/api/slots", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { jadwal?: JadwalHari[] } | null) => {
        if (aktif && data?.jadwal) {
          setJadwal(data.jadwal);
        }
      })
      .catch(() => undefined);

    return () => {
      aktif = false;
    };
  }, []);

  const sesiDipilih = useMemo(
    () => (form.sesiId ? cariSesiDiJadwal(jadwal, form.sesiId) : null),
    [jadwal, form.sesiId],
  );
  const usiaRingkas = hitungUsiaRingkas(form.tanggalLahir);

  function ubah<K extends keyof FormDataState>(key: K, value: FormDataState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (serverError) setServerError("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const galat: FormErrors = {};

    const namaAnak = form.namaAnak.trim();
    const tempatLahir = form.tempatLahir.trim();
    const tanggalLahir = form.tanggalLahir.trim();
    const namaOrtu = form.namaOrtu.trim();
    const alamat = form.alamat.trim();
    const noHp = form.noHp.trim();

    if (namaAnak.length < 2) {
      galat.namaAnak = "Yuk isi nama lengkap anak minimal 2 huruf.";
    }
    if (tempatLahir.length < 2) {
      galat.tempatLahir = "Isi kota/tempat lahir anak ya.";
    }
    if (!tanggalLahir) {
      galat.tanggalLahir = "Pilih tanggal lahir anak ya.";
    } else {
      const tgl = new Date(`${tanggalLahir}T00:00:00`);
      const hariIni = new Date();
      if (Number.isNaN(tgl.getTime()) || tgl > hariIni) {
        galat.tanggalLahir = "Tanggal lahir tidak boleh melebihi hari ini.";
      }
    }
    if (namaOrtu.length < 2) {
      galat.namaOrtu = "Isi nama orang tua atau wali yang dapat dihubungi.";
    }
    if (alamat.length < 5) {
      galat.alamat = "Isi alamat tempat tinggal agar tim kami lebih mudah mendata.";
    }
    if (!validasiNomorHp(noHp)) {
      galat.noHp = "Masukkan nomor HP / WhatsApp Indonesia yang valid (contoh: 0812-3456-7890).";
    }
    if (!form.sesiId || !sesiDipilih) {
      galat.sesiId = "Pilih salah satu slot sesi kelas yang masih kosong ya.";
    } else if (sesiDipilih.kosong <= 0) {
      galat.sesiId = "Slot sesi ini sudah penuh. Pilih sesi lain yang masih kosong.";
    }
    if (!form.setuju) {
      galat.setuju = "Centang persetujuan penggunaan data anak terlebih dahulu ya.";
    }

    if (Object.keys(galat).length > 0) {
      setErrors(galat);
      return;
    }

    setSubmitting(true);
    setServerError("");

    try {
      const res = await fetch("/api/pendaftar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          namaAnak,
          tempatLahir,
          tanggalLahir,
          namaOrtu,
          alamat,
          noHp,
          sesiId: form.sesiId,
          setuju: form.setuju,
          challengeToken,
          website: form.website,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as { error?: string; item?: { sesiLabel?: string } };
      if (!res.ok) {
        setServerError(payload.error || "Gagal mengirim pendaftaran. Coba periksa kembali isian Anda.");
        void muatToken();
        void muatSlots();
        return;
      }

      const dataHasil: HasilDaftar = {
        namaAnak,
        ttl: `${tempatLahir}, ${formatTanggalIndo(tanggalLahir)}`,
        usia: hitungUsiaRingkas(tanggalLahir),
        namaOrtu,
        alamat,
        noHp,
        sesiLabel: payload.item?.sesiLabel ?? formatLabelSesi(sesiDipilih!),
        waktuDaftar: formatWaktuIndo(new Date()),
      };

      setHasil(dataHasil);
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      const waUrl = `${waBase}?text=${encodeURIComponent(buatPesanWa(dataHasil))}`;
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } catch {
      setServerError("Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (hasil) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center py-6">
        <div className="lapis w-full max-w-3xl rounded-card bg-white p-8 text-center [--edge:#7fcfae] sm:p-14">
          <h1 className="font-display text-3xl font-bold leading-tight text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-5xl">
            Selamat! Pendaftaran {hasil.namaAnak} telah kami terima
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Terima kasih, Ayah &amp; Bunda <strong>{hasil.namaOrtu}</strong>. Data pendaftaran calon murid sudah
            tersimpan dengan baik. Mohon menunggu konfirmasi selanjutnya dari admin Bimbel Lensa Baca melalui WhatsApp
            mengenai ketersediaan slot kelas dan jadwal belajar anak.
          </p>

          <div className="mt-9 flex justify-center">
            <Link href="/" className={`${tombolSekunder} px-8 py-3.5`}>
              Kembali
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {intro}
      <div className="mt-8 grid items-start gap-6 sm:mt-10 sm:gap-8 lg:grid-cols-[1.35fr_0.85fr]">
        <form onSubmit={handleSubmit} noValidate className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-9">
      <div>
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Data calon murid &amp; orang tua</h2>
        <p className="mt-1 text-sm text-muted">Semua kolom wajib diisi dengan benar ya, Ayah &amp; Bunda.</p>
      </div>

      {/* Honeypot anti-bot: tersembunyi dari pengguna manusia */}
      <div className="sr-only" aria-hidden>
        <label htmlFor="website">Jangan isi kolom ini</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(e) => ubah("website", e.target.value)}
        />
      </div>

      <div className="mt-7 space-y-6">
        {/* 1. Nama lengkap anak */}
        <div>
          <label htmlFor="namaAnak" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink text-violet" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <circle cx="10" cy="7" r="3.2" fill="currentColor" />
                <path
                  d="M4 16.5c.8-3 3.2-4.5 6-4.5s5.2 1.5 6 4.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            Nama lengkap anak
          </label>
          <input
            id="namaAnak"
            name="namaAnak"
            type="text"
            autoComplete="name"
            placeholder="Contoh: Aisyah Putri Ramadhani"
            value={form.namaAnak}
            onChange={(e) => ubah("namaAnak", e.target.value)}
            aria-invalid={Boolean(errors.namaAnak)}
            aria-describedby={errors.namaAnak ? "err-namaAnak" : undefined}
            className={inputKelas}
          />
          {errors.namaAnak && (
            <p id="err-namaAnak" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.namaAnak}
            </p>
          )}
        </div>

        {/* 2. Tempat & Tanggal Lahir */}
        <fieldset>
          <legend className="flex flex-wrap items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lemon text-ink" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <rect x="3" y="4.5" width="14" height="12.5" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
                <path
                  d="M7 2.5v3M13 2.5v3M3 8.5h14"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            Tempat &amp; Tanggal Lahir
            {usiaRingkas && (
              <span className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-bold text-ok">
                Usia ± {usiaRingkas}
              </span>
            )}
          </legend>
          <div className="mt-2 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="tempatLahir" className="block text-xs font-medium text-muted">
                Tempat lahir
              </label>
              <input
                id="tempatLahir"
                name="tempatLahir"
                type="text"
                placeholder="Contoh: Batam"
                value={form.tempatLahir}
                onChange={(e) => ubah("tempatLahir", e.target.value)}
                aria-invalid={Boolean(errors.tempatLahir)}
                aria-describedby={errors.tempatLahir ? "err-tempatLahir" : undefined}
                className={`${inputKelas} mt-1.5`}
              />
              {errors.tempatLahir && (
                <p id="err-tempatLahir" className="mt-1.5 text-sm font-medium text-[#b4235a]">
                  {errors.tempatLahir}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="tanggalLahir" className="block text-xs font-medium text-muted">
                Tanggal lahir
              </label>
              <input
                id="tanggalLahir"
                name="tanggalLahir"
                type="date"
                value={form.tanggalLahir}
                onChange={(e) => ubah("tanggalLahir", e.target.value)}
                aria-invalid={Boolean(errors.tanggalLahir)}
                aria-describedby={errors.tanggalLahir ? "err-tanggalLahir" : undefined}
                className={`${inputKelas} mt-1.5`}
              />
              {errors.tanggalLahir && (
                <p id="err-tanggalLahir" className="mt-1.5 text-sm font-medium text-[#b4235a]">
                  {errors.tanggalLahir}
                </p>
              )}
            </div>
          </div>
        </fieldset>

        {/* 3. Nama orang tua */}
        <div>
          <label htmlFor="namaOrtu" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-mint text-ok" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <path
                  d="M10 17s-6-3.7-6-8.2A3.4 3.4 0 0 1 10 6.5a3.4 3.4 0 0 1 6 2.3C16 13.3 10 17 10 17z"
                  fill="currentColor"
                />
              </svg>
            </span>
            Nama orang tua / wali
          </label>
          <input
            id="namaOrtu"
            name="namaOrtu"
            type="text"
            placeholder="Contoh: Ibu Siti Aminah"
            value={form.namaOrtu}
            onChange={(e) => ubah("namaOrtu", e.target.value)}
            aria-invalid={Boolean(errors.namaOrtu)}
            aria-describedby={errors.namaOrtu ? "err-namaOrtu" : undefined}
            className={inputKelas}
          />
          {errors.namaOrtu && (
            <p id="err-namaOrtu" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.namaOrtu}
            </p>
          )}
        </div>

        {/* 4. Alamat */}
        <div>
          <label htmlFor="alamat" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lilac text-violet" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <path
                  d="M10 2.5a5 5 0 0 0-5 5c0 3.7 5 9.8 5 9.8s5-6.1 5-9.8a5 5 0 0 0-5-5zm0 6.8a1.8 1.8 0 1 1 0-3.6 1.8 1.8 0 0 1 0 3.6z"
                  fill="currentColor"
                />
              </svg>
            </span>
            Alamat lengkap
          </label>
          <textarea
            id="alamat"
            name="alamat"
            rows={3}
            autoComplete="street-address"
            placeholder="Contoh: Perumahan Tiban Indah Blok B No. 12, Sekupang, Batam"
            value={form.alamat}
            onChange={(e) => ubah("alamat", e.target.value)}
            aria-invalid={Boolean(errors.alamat)}
            aria-describedby={errors.alamat ? "err-alamat" : undefined}
            className={inputKelas}
          />
          {errors.alamat && (
            <p id="err-alamat" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.alamat}
            </p>
          )}
        </div>

        {/* 5. No HP */}
        <div>
          <label htmlFor="noHp" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-pink text-violet" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <path
                  d="M5.5 3.5h2.3l1.2 3-1.5 1.4a9.2 9.2 0 0 0 4.6 4.6l1.4-1.5 3 1.2v2.3a1.5 1.5 0 0 1-1.6 1.5A11.5 11.5 0 0 1 4 5.1 1.5 1.5 0 0 1 5.5 3.5z"
                  fill="currentColor"
                />
              </svg>
            </span>
            No. HP / WhatsApp aktif
          </label>
          <input
            id="noHp"
            name="noHp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Contoh: 0812-3456-7890"
            value={form.noHp}
            onChange={(e) => ubah("noHp", formatNomorHp(e.target.value))}
            aria-invalid={Boolean(errors.noHp)}
            aria-describedby={errors.noHp ? "err-noHp" : undefined}
            className={inputKelas}
          />
          {errors.noHp && (
            <p id="err-noHp" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.noHp}
            </p>
          )}
        </div>

        {/* 6. Slot Sesi Kelas (Mengikuti Menu Slot) */}
        <div className="rounded-panel bg-mint/45 p-4 sm:p-5">
          <label htmlFor="sesiId" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-ok" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M10 6v4.2l2.8 1.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            Slot sesi kelas yang diajukan
          </label>

          <select
            id="sesiId"
            name="sesiId"
            value={form.sesiId}
            onChange={(e) => ubah("sesiId", e.target.value)}
            aria-invalid={Boolean(errors.sesiId)}
            aria-describedby={errors.sesiId ? "err-sesiId" : undefined}
            className="mt-2.5 w-full rounded-panel bg-white px-4 py-3.5 text-ink transition-colors focus:outline-none focus:ring-3 focus:ring-violet/35"
          >
            <option value="">-- Pilih jadwal sesi yang masih kosong --</option>
            {jadwal.map((d) => (
              <optgroup key={d.hari} label={`${d.hari} (${d.kosong > 0 ? `${d.kosong} slot kosong` : "Penuh"})`}>
                {d.sesi.map((s) => {
                  const penuh = s.kosong <= 0;
                  return (
                    <option key={s.id} value={s.id} disabled={penuh}>
                      {d.hari}, {s.mulai}–{s.selesai} · {s.kelas} ({penuh ? "Penuh" : `tersisa ${s.kosong} slot`})
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>

          {sesiDipilih && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-panel bg-white/85 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5" aria-hidden>
                {Array.from({ length: sesiDipilih.kapasitas }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3.5 w-3.5 rounded-full border-2 ${
                      i < sesiDipilih.terisi ? "border-violet bg-violet" : "border-ink bg-lemon"
                    }`}
                  />
                ))}
              </div>
              <span className={`font-bold ${sesiDipilih.kosong > 0 ? "text-ok" : "text-[#b4235a]"}`}>
                {sesiDipilih.kosong > 0
                  ? `Tersisa ${sesiDipilih.kosong} dari ${sesiDipilih.kapasitas} slot (${sesiDipilih.usia})`
                  : "Slot sesi ini baru saja penuh"}
              </span>
            </div>
          )}

          {errors.sesiId && (
            <p id="err-sesiId" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.sesiId}
            </p>
          )}
        </div>

        {/* Persetujuan penggunaan data anak (FR-08) */}
        <div className="rounded-panel bg-lilac-soft/90 p-4">
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink">
            <input
              type="checkbox"
              name="setuju"
              checked={form.setuju}
              onChange={(e) => ubah("setuju", e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 rounded accent-violet"
            />
            <span>
              Saya selaku orang tua/wali menyetujui data anak digunakan oleh <strong>Lensa Baca</strong> untuk keperluan
              pendaftaran dan penjadwalan test class. Data hanya dilihat oleh pengelola lembaga.
            </span>
          </label>
          {errors.setuju && <p className="mt-2 pl-8 text-sm font-medium text-[#b4235a]">{errors.setuju}</p>}
        </div>
      </div>

      {serverError && (
        <p className="mt-5 rounded-panel bg-pink/70 px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
          {serverError}
        </p>
      )}

        <div className="mt-8">
          <button
            type="submit"
            disabled={submitting}
            className={`${tombolUtama} w-full cursor-pointer px-8 py-3.5 text-base disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`}
          >
            {submitting ? "Memeriksa & mengirim..." : "Daftar & Kirim ke WhatsApp"}
          </button>
        </div>
      </form>
      {sidebar}
      </div>
    </>
  );
}
