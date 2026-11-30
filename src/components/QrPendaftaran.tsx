"use client";

import { useMemo, useState } from "react";
import { Logo, tombolUtama } from "@/components/BrandMark";
import { lembaga } from "@/content/lembaga";
import { buatMatriksQr } from "@/lib/qr";

type ModeCetak = "poster" | "kartu";

const DOMAIN_ONLINE_BAWAAN = "https://bimbel-lensa-baca.vercel.app";

function rapikanBaseUrl(url: string): string {
  const bersih = url.trim().replace(/\/+$/, "");
  if (!bersih) return DOMAIN_ONLINE_BAWAAN;
  if (/^https?:\/\//i.test(bersih)) return bersih;
  return `https://${bersih}`;
}

export default function QrPendaftaran() {
  const [baseUrl, setBaseUrl] = useState(DOMAIN_ONLINE_BAWAAN);
  const [modeCetak, setModeCetak] = useState<ModeCetak>("poster");
  const [judulPoster, setJudulPoster] = useState("Daftar Bimbel Lensa Baca");
  const [subjudulPoster, setSubjudulPoster] = useState(
    "Arahkan kamera HP ke kode QR untuk langsung membuka formulir pendaftaran online.",
  );

  const targetUrl = useMemo(() => `${rapikanBaseUrl(baseUrl)}/daftar`, [baseUrl]);

  const hasilQr = useMemo(() => {
    try {
      const matriks = buatMatriksQr(targetUrl);
      const total = matriks.length + 8; // quiet zone 4 modul di tiap sisi
      const jalur: string[] = [];
      for (let r = 0; r < matriks.length; r++) {
        for (let c = 0; c < matriks[r].length; c++) {
          if (matriks[r][c]) jalur.push(`M${c + 4},${r + 4}h1v1h-1z`);
        }
      }
      return { ok: true as const, matriks, total, d: jalur.join("") };
    } catch (e) {
      return {
        ok: false as const,
        pesan: e instanceof Error ? e.message : "Gagal membuat kode QR.",
      };
    }
  }, [targetUrl]);

  const labelKelas = "block text-xs font-bold text-ink";
  const inputKelas =
    "mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";

  return (
    <div className="grid gap-6 xl:grid-cols-[24rem_1fr]">
      {/* Panel Pengaturan QR (disembunyikan saat print) */}
      <section className="lapis h-fit rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-6 print:hidden">
        <h2 className="font-display text-xl font-bold text-ink">Pengaturan QR</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Sesuaikan tautan pendaftaran dan tampilan lembar sebelum dicetak.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="qr-base-url" className={labelKelas}>
              Alamat website tujuan
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={DOMAIN_ONLINE_BAWAAN}
              className={inputKelas}
            />
            {baseUrl !== DOMAIN_ONLINE_BAWAAN && (
              <button
                type="button"
                onClick={() => setBaseUrl(DOMAIN_ONLINE_BAWAAN)}
                className="mt-2 cursor-pointer rounded-full bg-mint px-3 py-1 text-[11px] font-bold text-ok hover:bg-lemon hover:text-ink"
              >
                Kembalikan ke link Vercel
              </button>
            )}
          </div>

          <div>
            <span className={labelKelas}>Tampilan cetak</span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(
                [
                  { id: "poster", label: "Poster Lengkap" },
                  { id: "kartu", label: "Kartu Ringkas" },
                ] as { id: ModeCetak; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModeCetak(m.id)}
                  className={`cursor-pointer rounded-panel px-3 py-2 text-xs font-bold transition-colors ${
                    modeCetak === m.id
                      ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]"
                      : "bg-lilac-soft text-ink hover:bg-lemon"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="qr-judul" className={labelKelas}>
              Judul poster / kartu
            </label>
            <input
              id="qr-judul"
              type="text"
              maxLength={60}
              value={judulPoster}
              onChange={(e) => setJudulPoster(e.target.value)}
              className={inputKelas}
            />
          </div>

          <div>
            <label htmlFor="qr-subjudul" className={labelKelas}>
              Keterangan singkat
            </label>
            <textarea
              id="qr-subjudul"
              rows={2}
              maxLength={140}
              value={subjudulPoster}
              onChange={(e) => setSubjudulPoster(e.target.value)}
              className={inputKelas}
            />
          </div>

          <div className="rounded-panel bg-lilac-soft/80 p-3">
            <p className="text-[11px] font-bold text-muted">Tautan aktif QR:</p>
            <p className="mt-1 break-all font-mono text-xs font-bold text-violet">{targetUrl}</p>
          </div>

          <div className="pt-1">
            <button
              type="button"
              disabled={!hasilQr.ok}
              onClick={() => window.print()}
              aria-label="Cetak QR"
              title="Cetak QR"
              className={`${tombolUtama} w-full cursor-pointer py-3 disabled:opacity-50`}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M6 9V3h12v6" />
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <rect x="6" y="14" width="12" height="7" rx="1" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      {/* Area Pratinjau & Lembar Siap Cetak */}
      <section id="qr-print-sheet" className="flex flex-col items-center">
        <div
          id="qr-print-area"
          className={`lapis w-full rounded-card bg-white text-center [--edge:#bba8f2] print:mx-auto print:shadow-none print:ring-2 print:ring-violet/30 ${
            modeCetak === "kartu"
              ? "max-w-md p-6 sm:p-8 print:max-w-[10.5cm]"
              : "max-w-xl p-6 sm:p-10 print:max-w-[16cm] print:p-8"
          }`}
        >
          {/* Header Lembaga */}
          <div className="flex items-center justify-center gap-3">
            <Logo className="h-11 w-11 shrink-0" />
            <p className="font-display text-xl font-bold leading-none text-violet">{lembaga.namaLengkap}</p>
          </div>

          <h3 className="mt-6 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
            {judulPoster.trim() || "Daftar Bimbel Lensa Baca"}
          </h3>
          {subjudulPoster.trim() && (
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{subjudulPoster.trim()}</p>
          )}

          {/* Bingkai QR Code */}
          <div className="mt-6 flex justify-center">
            {hasilQr.ok ? (
              <div className="inline-block rounded-3xl border-4 border-violet bg-white p-3 sm:p-4">
                <svg
                  viewBox={`0 0 ${hasilQr.total} ${hasilQr.total}`}
                  shapeRendering="crispEdges"
                  className={modeCetak === "kartu" ? "h-52 w-52 sm:h-60 sm:w-60" : "h-64 w-64 sm:h-72 sm:w-72"}
                  role="img"
                  aria-label={`Kode QR menuju ${targetUrl}`}
                >
                  <rect width={hasilQr.total} height={hasilQr.total} fill="#ffffff" />
                  <path d={hasilQr.d} fill="#000000" />
                </svg>
              </div>
            ) : (
              <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]">{hasilQr.pesan}</p>
            )}
          </div>

          {modeCetak === "poster" && (
            <ol className="mx-auto mt-6 grid max-w-lg gap-2.5 text-left sm:grid-cols-3">
              {[
                { no: "1", judul: "Scan QR", teks: "Buka kamera HP atau Google Lens" },
                { no: "2", judul: "Isi Formulir", teks: "Pilih sesi kosong & lengkapi data anak" },
                { no: "3", judul: "Konfirmasi", teks: "Admin hubungi via WhatsApp + test class gratis" },
              ].map((step) => (
                <li key={step.no} className="rounded-panel bg-lilac-soft/80 p-3">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-violet text-xs font-bold text-white">
                    {step.no}
                  </span>
                  <p className="mt-1.5 text-xs font-bold text-ink">{step.judul}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">{step.teks}</p>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
