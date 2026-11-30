"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { tombolSekunder, tombolTerang, tombolUtama } from "@/components/BrandMark";
import { hariBelajarTeks, type JadwalPengajar, kontak } from "@/content/lembaga";
import { formatNomorHp, hitungUsiaRingkas, validasiNomorHp } from "@/lib/formatPendaftar";
import { cariSesiDiJadwal } from "@/lib/slotHelper";
import { type Hubungan, HUBUNGAN, labelHubungan } from "@/lib/statusPendaftar";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string;
  reset: (id?: string) => void;
  remove: (id?: string) => void;
};

// Widget Cloudflare Turnstile. Tokennya dikirim ke server dan diverifikasi di sana.
function TurnstileWidget({ onToken, resetKey }: { onToken: (token: string) => void; resetKey: number }) {
  const wadah = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let batal = false;

    function pasang() {
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (batal || !api || !wadah.current || widgetId.current) return;
      widgetId.current = api.render(wadah.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: (token: string) => onToken(token),
        "expired-callback": () => onToken(""),
        "error-callback": () => onToken(""),
        language: "id",
      });
    }

    if ((window as unknown as { turnstile?: TurnstileApi }).turnstile) {
      pasang();
    } else {
      let skrip = document.getElementById("cf-turnstile-script") as HTMLScriptElement | null;
      if (!skrip) {
        skrip = document.createElement("script");
        skrip.id = "cf-turnstile-script";
        skrip.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        skrip.async = true;
        document.head.appendChild(skrip);
      }
      skrip.addEventListener("load", pasang);
    }

    return () => {
      batal = true;
      const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
      if (api && widgetId.current) api.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [onToken]);

  // Muat ulang widget setelah pengiriman gagal (token hanya berlaku sekali)
  useEffect(() => {
    const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
    if (resetKey > 0 && api && widgetId.current) {
      onToken("");
      api.reset(widgetId.current);
    }
  }, [resetKey, onToken]);

  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={wadah} className="mt-6" />;
}

type Props = {
  initialJadwal: JadwalPengajar[];
  intro?: ReactNode;
  sidebar?: ReactNode;
};

type FormDataState = {
  namaAnak: string;
  tempatLahir: string;
  tanggalLahir: string;
  namaOrtu: string;
  hubungan: Hubungan | "";
  alamat: string;
  noHp: string;
  sesiId: string;
  website: string; // honeypot
  setuju: boolean;
};

type FormErrors = Partial<Record<keyof FormDataState, string>>;

type HasilDaftar = {
  kode: string;
  status: string;
  namaAnak: string;
};

// Kolom per langkah (di HP formulir dibagi 3 langkah; di tablet/desktop semuanya tampil sekaligus)
const LANGKAH: Record<number, (keyof FormDataState)[]> = {
  1: ["namaAnak", "tempatLahir", "tanggalLahir"],
  2: ["namaOrtu", "hubungan", "alamat", "noHp"],
  3: ["sesiId", "setuju", "website"],
};

const inputKelas =
  "mt-2 w-full rounded-panel bg-lilac-soft/80 px-4 py-3.5 text-ink placeholder:text-muted/65 transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35";

export default function DaftarForm({ initialJadwal, intro, sidebar }: Props) {
  const searchParams = useSearchParams();
  const sesiParam = searchParams.get("sesi") ?? "";

  const [jadwal, setJadwal] = useState<JadwalPengajar[]>(initialJadwal);
  const [challengeToken, setChallengeToken] = useState("");

  const sesiAwalValid = useMemo(() => {
    if (!sesiParam) return "";
    const found = cariSesiDiJadwal(initialJadwal, sesiParam);
    return found ? found.id : "";
  }, [initialJadwal, sesiParam]);

  const [form, setForm] = useState<FormDataState>({
    namaAnak: "",
    tempatLahir: "",
    tanggalLahir: "",
    namaOrtu: "",
    hubungan: "",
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
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileReset, setTurnstileReset] = useState(0);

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
        const data = (await res.json()) as { jadwal: JadwalPengajar[] };
        setJadwal(data.jadwal);
      }
    } catch {
      // Gunakan data awal
    }
  }, []);

  // Sesi dari tautan (?sesi=...) dipilihkan otomatis. Data awal di halaman ini adalah jadwal bawaan, sedangkan jadwal
  // sebenarnya (yang diubah admin) baru datang dari server sesaat kemudian. Jadi pilihannya dicocokkan lagi saat
  // jadwal terbaru masuk, kalau pengguna belum memilih sendiri.
  const paramSudahDipakai = useRef(false);
  useEffect(() => {
    if (paramSudahDipakai.current || !sesiParam) return;
    const found = cariSesiDiJadwal(jadwal, sesiParam);
    if (!found) return;
    paramSudahDipakai.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- menyelaraskan pilihan dengan jadwal yang datang dari server
    setForm((f) => (f.sesiId ? f : { ...f, sesiId: found.id }));
  }, [jadwal, sesiParam]);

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
      .then((data: { jadwal?: JadwalPengajar[] } | null) => {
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

  const [langkah, setLangkah] = useState(1);
  const formRef = useRef<HTMLFormElement>(null);
  const tampil = (n: number) => (langkah === n ? "" : "max-md:hidden");

  function keLangkah(n: number) {
    setLangkah(n);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function lanjut() {
    const galat = hitungGalat();
    const kunci = LANGKAH[langkah].filter((k) => galat[k]);
    if (kunci.length > 0) {
      setErrors((prev) => ({ ...prev, ...Object.fromEntries(kunci.map((k) => [k, galat[k]])) }));
      return;
    }
    keLangkah(langkah + 1);
  }

  // Validasi semua kolom (dipakai saat kirim, dan per langkah di HP)
  function hitungGalat(): FormErrors {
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
      } else {
        let usia = hariIni.getFullYear() - tgl.getFullYear();
        if (
          hariIni.getMonth() < tgl.getMonth() ||
          (hariIni.getMonth() === tgl.getMonth() && hariIni.getDate() < tgl.getDate())
        ) {
          usia -= 1;
        }
        if (usia < 3 || usia > 12) {
          galat.tanggalLahir = "Lensa Baca menerima anak usia sekitar 3 sampai 12 tahun. Periksa kembali tanggal lahirnya ya.";
        }
      }
    }
    if (namaOrtu.length < 2) {
      galat.namaOrtu = "Isi nama orang tua atau wali yang dapat dihubungi.";
    }
    if (!form.hubungan) {
      galat.hubungan = "Pilih hubungan Anda dengan anak.";
    }
    if (alamat.length < 5) {
      galat.alamat = "Isi alamat tempat tinggal agar tim kami lebih mudah mendata.";
    }
    if (!validasiNomorHp(noHp)) {
      galat.noHp = "Masukkan nomor HP / WhatsApp Indonesia yang valid (contoh: 0812-3456-7890).";
    }
    if (!form.sesiId || !sesiDipilih) {
      galat.sesiId = "Pilih salah satu sesi kelas ya.";
    }
    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      galat.website = "Selesaikan verifikasi keamanan di bawah terlebih dahulu ya.";
    }
    if (!form.setuju) {
      galat.setuju = "Centang persetujuan penggunaan data anak terlebih dahulu ya.";
    }
    return galat;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const galat = hitungGalat();
    const namaAnak = form.namaAnak.trim();
    const tempatLahir = form.tempatLahir.trim();
    const tanggalLahir = form.tanggalLahir.trim();
    const namaOrtu = form.namaOrtu.trim();
    const alamat = form.alamat.trim();
    const noHp = form.noHp.trim();

    if (Object.keys(galat).length > 0) {
      setErrors(galat);
      const pertama = [1, 2, 3].find((n) => LANGKAH[n].some((k) => galat[k]));
      if (pertama && pertama !== langkah) keLangkah(pertama);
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
          hubungan: form.hubungan,
          alamat,
          noHp,
          sesiId: form.sesiId,
          setuju: form.setuju,
          challengeToken,
          turnstileToken,
          website: form.website,
        }),
      });

      const payload = (await res.json().catch(() => ({}))) as { error?: string; kode?: string; status?: string };
      if (!res.ok || !payload.kode) {
        setServerError(payload.error || "Gagal mengirim pendaftaran. Coba periksa kembali isian Anda.");
        void muatToken();
        void muatSlots();
        setTurnstileReset((n) => n + 1);
        return;
      }

      // Data anak tidak ditaruh di URL maupun dikirim lewat tautan WhatsApp. Admin yang menghubungi orang tua.
      setHasil({ kode: payload.kode, status: payload.status ?? "menunggu", namaAnak });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch {
      setServerError("Gagal terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  if (hasil) {
    const tunggu = hasil.status === "daftar_tunggu";
    return (
      <div className="flex min-h-[65vh] items-center justify-center py-6">
        <div className="lapis w-full max-w-3xl rounded-card bg-white p-8 text-center [--edge:#7fcfae] sm:p-14">
          <h1 className="font-display text-3xl font-bold leading-tight text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-5xl">
            Pengajuan pendaftaran {hasil.namaAnak} sudah kami terima
          </h1>

          <p className="mt-7 text-sm font-bold text-muted">Kode pendaftaran Anda</p>
          <p
            className="mx-auto mt-2 inline-block rounded-card bg-lemon px-6 py-3 font-display text-4xl font-bold tracking-[0.25em] text-ink sm:text-5xl"
            aria-label={`Kode pendaftaran ${hasil.kode.split("").join(" ")}`}
          >
            {hasil.kode}
          </p>
          <p className="mt-2 text-sm text-muted">Mohon simpan atau foto kode ini ya, Bapak/Ibu. Kode ini tidak akan ditampilkan lagi.</p>

          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Admin akan menghubungi lewat WhatsApp untuk konfirmasi. Ketersediaan kursi dikonfirmasi admin.
            {tunggu && " Sesi yang Anda pilih sedang penuh, jadi pengajuan Anda masuk daftar tunggu."}
          </p>

          {/* Opsional: orang tua bisa langsung mengabari admin. Pesannya hanya berisi kode, tanpa data anak. */}
          <div className="mt-8 rounded-card bg-mint/50 p-5">
            <p className="font-bold text-ink">Biar pengajuan Bapak/Ibu cepat kami lihat</p>
            <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
              Boleh kirimkan kode pendaftaran ini ke WhatsApp admin kami. Isi pesannya hanya kode, tidak ada data si kecil.
            </p>
            <a
              href={`https://wa.me/${kontak.whatsapp}?text=${encodeURIComponent(
                `Halo Admin Lensa Baca, saya baru mengisi pendaftaran online. Kode pendaftaran saya: ${hasil.kode}. Terima kasih.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`${tombolUtama} mt-4 px-7 py-3 text-sm`}
            >
              Kirim kode ke WhatsApp admin
            </a>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/cek-status" className={`${tombolTerang} px-7 py-3.5`}>
              Cek status pendaftaran
            </Link>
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
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="lapis scroll-mt-24 rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-9">
      <ol className="mb-5 flex items-start gap-2 md:hidden" aria-label="Langkah pengisian">
        {["Data anak", "Data wali", "Pilih sesi"].map((nama, i) => (
          <li key={nama} className="flex-1" aria-current={langkah === i + 1 ? "step" : undefined}>
            <span className={`block h-2 rounded-full ${i + 1 <= langkah ? "bg-violet" : "bg-lilac"}`} />
            <span className={`mt-1.5 block text-xs font-bold ${langkah === i + 1 ? "text-violet" : "text-muted"}`}>
              {i + 1}. {nama}
            </span>
          </li>
        ))}
      </ol>

      <div className="max-md:hidden">
        <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">Data calon murid &amp; orang tua</h2>
        <p className="mt-1 text-sm text-muted">Semua kolom wajib diisi dengan benar ya. Admin akan menghubungi lewat WhatsApp untuk konfirmasi.</p>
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
        <div className={tampil(1)}>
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
        <fieldset className={tampil(1)}>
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
        <div className={tampil(2)}>
          <label htmlFor="namaOrtu" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-mint text-ok" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <path
                  d="M10 17s-6-3.7-6-8.2A3.4 3.4 0 0 1 10 6.5a3.4 3.4 0 0 1 6 2.3C16 13.3 10 17 10 17z"
                  fill="currentColor"
                />
              </svg>
            </span>
            Nama orang tua / wali yang dihubungi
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

        {/* Hubungan dengan anak */}
        <fieldset className={tampil(2)}>
          <legend className="text-sm font-bold text-ink">Hubungan dengan anak</legend>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {HUBUNGAN.map((h) => {
              const aktif = form.hubungan === h;
              return (
                <label
                  key={h}
                  className={`pop cursor-pointer rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
                    aktif ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]" : "bg-lilac-soft/90 text-ink hover:bg-lemon"
                  } has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink`}
                >
                  <input
                    type="radio"
                    name="hubungan"
                    value={h}
                    checked={aktif}
                    onChange={() => ubah("hubungan", h)}
                    className="sr-only"
                  />
                  {labelHubungan[h]}
                </label>
              );
            })}
          </div>
          {errors.hubungan && <p className="mt-1.5 text-sm font-medium text-[#b4235a]">{errors.hubungan}</p>}
        </fieldset>

        {/* 4. Alamat */}
        <div className={tampil(2)}>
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
        <div className={tampil(2)}>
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
        <div className={`rounded-panel bg-mint/45 p-4 sm:p-5 ${tampil(3)}`}>
          <label htmlFor="sesiId" className="flex items-center gap-2.5 text-sm font-bold text-ink">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-ok" aria-hidden>
              <svg viewBox="0 0 20 20" className="h-4 w-4">
                <circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
                <path d="M10 6v4.2l2.8 1.6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </span>
            Slot sesi &amp; pengajar ({hariBelajarTeks})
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
            <option value="">-- Pilih pengajar &amp; jam sesi --</option>
            {jadwal.map((d) => (
              <optgroup key={d.pengajar} label={`${d.pengajar} (${d.kosong > 0 ? `${d.kosong} slot kosong` : "Penuh"})`}>
                {d.sesi.map((s) => {
                  const penuh = s.kosong <= 0;
                  return (
                    <option key={s.id} value={s.id}>
                      {d.pengajar} · {s.kelas} ({s.mulai}–{s.selesai}, {hariBelajarTeks}) ·{" "}
                      {penuh ? "Penuh, masuk daftar tunggu" : `tersisa ${s.kosong} slot`}
                    </option>
                  );
                })}
              </optgroup>
            ))}
          </select>

          {sesiDipilih && (
            <div className="mt-3 space-y-2 rounded-panel bg-white/85 px-3.5 py-2.5 text-xs">
              <p className="font-bold text-ink">
                {sesiDipilih.pengajar} · {sesiDipilih.kelas} ({sesiDipilih.mulai}–{sesiDipilih.selesai}) · Setiap{" "}
                {hariBelajarTeks}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2">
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
                    : "Sesi ini penuh. Pengajuan Anda masuk daftar tunggu."}
                </span>
              </div>
            </div>
          )}

          {errors.sesiId && (
            <p id="err-sesiId" className="mt-1.5 text-sm font-medium text-[#b4235a]">
              {errors.sesiId}
            </p>
          )}
        </div>

        {/* Persetujuan penggunaan data anak (FR-08) */}
        <div className={`rounded-panel bg-lilac-soft/90 p-4 ${tampil(3)}`}>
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

      <div className={tampil(3)}>
        <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileReset} />
        {errors.website && <p className="mt-2 text-sm font-medium text-[#b4235a]">{errors.website}</p>}
      </div>

      {serverError && (
        <p className="mt-5 rounded-panel bg-pink/70 px-4 py-3 text-sm font-bold text-[#b4235a]" role="alert">
          {serverError}
        </p>
      )}

        <div className="mt-6 flex gap-3 md:mt-8">
          {langkah > 1 && (
            <button
              type="button"
              onClick={() => keLangkah(langkah - 1)}
              className="cursor-pointer rounded-full bg-lilac px-6 py-3.5 text-base font-bold text-ink hover:bg-lemon md:hidden"
            >
              Kembali
            </button>
          )}
          {langkah < 3 && (
            <button type="button" onClick={lanjut} className={`${tombolUtama} flex-1 cursor-pointer px-8 py-3.5 text-base md:hidden`}>
              Lanjut
            </button>
          )}
          <button
            type="submit"
            disabled={submitting}
            className={`${tombolUtama} cursor-pointer px-8 py-3.5 text-base disabled:cursor-not-allowed disabled:opacity-60 md:w-auto ${
              langkah < 3 ? "max-md:hidden" : "flex-1 md:flex-none"
            }`}
          >
            {submitting ? "Memeriksa & mengirim..." : "Kirim pengajuan pendaftaran"}
          </button>
        </div>
      </form>
      {sidebar}
      </div>
    </>
  );
}
