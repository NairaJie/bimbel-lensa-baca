"use client";

import { useEffect, useMemo, useState } from "react";
import { tombolSekunder, tombolUtama } from "@/components/BrandMark";
import { galeri } from "@/content/lembaga";
import { formatRupiah, type Konten, teksSpp } from "@/lib/konten";
import { gambarPoster, pdfA5 } from "@/lib/posterQr";
import { buatMatriksQr } from "@/lib/qr";

type ModeCetak = "poster" | "kartu";

const DOMAIN_ONLINE_BAWAAN = "https://bimbel-lensa-baca.vercel.app";

function rapikanBaseUrl(url: string): string {
  const bersih = url.trim().replace(/\/+$/, "");
  if (!bersih) return DOMAIN_ONLINE_BAWAAN;
  if (/^https?:\/\//i.test(bersih)) return bersih;
  return `https://${bersih}`;
}

function unduh(blob: Blob, nama: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nama;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((selesai, gagal) => {
    const img = new Image();
    img.onload = () => selesai(img);
    img.onerror = () => gagal(new Error("Foto gagal dimuat."));
    img.src = src;
  });
}

export default function QrPendaftaran({ konten }: { konten: Konten }) {
  const { biaya, fasilitas, bonus } = konten;
  const [baseUrl, setBaseUrl] = useState(DOMAIN_ONLINE_BAWAAN);
  const [modeCetak, setModeCetak] = useState<ModeCetak>("poster");
  const [judulPoster, setJudulPoster] = useState("Penerimaan Murid Baru");
  const [pakaiFoto, setPakaiFoto] = useState(true);
  const [poster, setPoster] = useState<{ png: Blob; jpeg: string; pratinjau: string } | null>(null);
  const [galatPoster, setGalatPoster] = useState("");
  const [subjudulPoster, setSubjudulPoster] = useState(
    "Arahkan kamera HP ke kode QR untuk langsung membuka formulir pendaftaran online.",
  );

  const targetUrl = useMemo(() => `${rapikanBaseUrl(baseUrl)}/daftar`, [baseUrl]);

  const hasilQr = useMemo(() => {
    try {
      const matriks = buatMatriksQr(targetUrl);
      return { ok: true as const, matriks };
    } catch (e) {
      return {
        ok: false as const,
        pesan: e instanceof Error ? e.message : "Gagal membuat kode QR.",
      };
    }
  }, [targetUrl]);

  // Gambar ulang poster setiap pengaturan berubah.
  useEffect(() => {
    if (!hasilQr.ok) return;
    let batal = false;
    (async () => {
      const gaya = getComputedStyle(document.documentElement);
      const font = {
        judul: gaya.getPropertyValue("--font-heading").trim() || "sans-serif",
        isi: gaya.getPropertyValue("--font-body").trim() || "sans-serif",
      };
      await Promise.all(
        [`700 40px ${font.judul}`, `800 40px ${font.judul}`, `400 40px ${font.isi}`, `700 40px ${font.isi}`].map((f) =>
          document.fonts.load(f),
        ),
      );
      const foto = pakaiFoto ? await Promise.all(galeri.slice(0, 3).map((g) => muatGambar(g.src))) : [];
      const kanvas = document.createElement("canvas");
      gambarPoster(kanvas, font, {
        mode: modeCetak,
        judul: judulPoster.trim() || "Penerimaan Murid Baru",
        keterangan: subjudulPoster.trim(),
        url: targetUrl.replace(/^https?:\/\//, ""),
        qr: hasilQr.matriks,
        teksPendaftaran: formatRupiah(biaya.pendaftaranRupiah),
        teksSpp: teksSpp(biaya),
        fasilitas,
        bonus,
        foto,
      });
      const png = await new Promise<Blob | null>((r) => kanvas.toBlob(r, "image/png"));
      if (batal || !png) return;
      const jpeg = kanvas.toDataURL("image/jpeg", 0.94);
      setPoster({ png, jpeg, pratinjau: jpeg });
      setGalatPoster("");
    })().catch((e) => {
      if (!batal) setGalatPoster(e instanceof Error ? e.message : "Gagal membuat poster.");
    });
    return () => {
      batal = true;
    };
  }, [hasilQr, targetUrl, modeCetak, judulPoster, subjudulPoster, pakaiFoto, biaya, fasilitas, bonus]);

  const siap = hasilQr.ok && poster !== null;
  const namaBerkas = `${modeCetak === "kartu" ? "kartu-qr" : "poster-pendaftaran"}-lensa-baca-A5`;

  const labelKelas = "block text-xs font-bold text-ink";
  const inputKelas =
    "mt-1.5 w-full rounded-panel bg-lilac-soft px-3.5 py-2.5 text-sm font-medium text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-2 focus:ring-violet";

  return (
    <div className="grid gap-6 xl:grid-cols-[24rem_1fr]">
      {/* Panel Pengaturan QR (disembunyikan saat print) */}
      <section className="lapis h-fit rounded-card bg-white p-5 [--edge:#bba8f2] sm:p-6 print:hidden">
        <h2 className="font-display text-xl font-bold text-ink">Pengaturan Poster</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          Ukuran A5. Sesuaikan isinya, lalu cetak atau unduh. Biaya, fasilitas, dan bonus mengikuti menu Konten.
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
            <span className={labelKelas}>Tampilan</span>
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

          {modeCetak === "kartu" ? (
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
          ) : (
            <label className="flex cursor-pointer items-start gap-2 rounded-panel bg-lilac-soft/80 p-3 text-xs text-ink">
              <input type="checkbox" checked={pakaiFoto} onChange={(e) => setPakaiFoto(e.target.checked)} className="mt-0.5" />
              <span>
                <span className="font-bold">Pakai foto kegiatan</span>
                <span className="block text-muted">Pastikan orang tua sudah mengizinkan foto anaknya dicetak.</span>
              </span>
            </label>
          )}

          <div className="rounded-panel bg-lilac-soft/80 p-3">
            <p className="text-[11px] font-bold text-muted">Tautan aktif QR:</p>
            <p className="mt-1 break-all font-mono text-xs font-bold text-violet">{targetUrl}</p>
          </div>

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              disabled={!siap}
              onClick={() => poster && unduh(pdfA5(poster.jpeg), `${namaBerkas}.pdf`)}
              className={`${tombolUtama} w-full cursor-pointer py-3 text-sm disabled:opacity-50`}
            >
              Download PDF (A5)
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!siap}
                onClick={() => poster && unduh(poster.png, `${namaBerkas}.png`)}
                className={`${tombolSekunder} cursor-pointer py-3 text-sm disabled:opacity-50`}
              >
                Download PNG
              </button>
              <button
                type="button"
                disabled={!siap}
                onClick={() => window.print()}
                className={`${tombolSekunder} cursor-pointer py-3 text-sm disabled:opacity-50`}
              >
                Cetak
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Pratinjau: gambar yang sama dengan hasil cetak dan unduhan */}
      <section id="qr-print-sheet" className="flex flex-col items-center">
        {!hasilQr.ok || galatPoster ? (
          <p className="rounded-panel bg-pink px-4 py-3 text-sm font-bold text-[#b4235a]">
            {hasilQr.ok ? galatPoster : hasilQr.pesan}
          </p>
        ) : poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- gambar dibuat di browser dari canvas
          <img
            id="qr-print-area"
            src={poster.pratinjau}
            alt={`Poster pendaftaran A5 dengan kode QR menuju ${targetUrl}`}
            className="lapis aspect-[148/210] w-full max-w-lg rounded-xl [--edge:#bba8f2] print:h-[209mm] print:w-[148mm] print:max-w-none print:rounded-none print:shadow-none"
          />
        ) : (
          <p className="text-sm font-bold text-muted">Menyiapkan poster...</p>
        )}
      </section>
    </div>
  );
}
