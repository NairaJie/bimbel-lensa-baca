import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/BrandMark";
import PastelBackdrop from "@/components/PastelBackdrop";
import { lembaga } from "@/content/lembaga";
import { verifikasiSertifikat } from "@/lib/sertifikatStore";

// Verifikasi sertifikat lewat kode QR (UC-L02, Could). Publik, nama anak disamarkan, tidak diindeks mesin pencari.
export const metadata: Metadata = {
  title: "Cek Sertifikat — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

function tgl(t: string) {
  const [y, m, d] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

async function Hasil({ params }: { params: Promise<{ kode: string }> }) {
  await connection();
  const { kode } = await params;
  const h = await verifikasiSertifikat(kode);
  if (!h) {
    return (
      <>
        <p className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-pink text-2xl font-bold text-[#b4235a]" aria-hidden>
          ?
        </p>
        <h1 className="mt-3 font-display text-2xl font-bold text-ink">Sertifikat tidak ditemukan</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Kode ini tidak cocok dengan sertifikat mana pun di {lembaga.namaLengkap}. Pastikan kode QR dipindai dari sertifikat asli.
        </p>
      </>
    );
  }
  return (
    <>
      <p className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mint text-2xl font-bold text-ok" aria-hidden>
        ✓
      </p>
      <h1 className="mt-3 font-display text-2xl font-bold text-ink">Sertifikat sah</h1>
      <p className="mt-1 text-sm text-muted">Diterbitkan oleh {lembaga.namaLengkap}</p>
      <dl className="mt-5 grid gap-2 text-left text-sm">
        <div className="rounded-panel bg-lilac-soft px-4 py-3">
          <dt className="text-xs font-bold text-muted">Nomor sertifikat</dt>
          <dd className="font-bold text-ink">{h.nomor}</dd>
        </div>
        <div className="rounded-panel bg-lilac-soft px-4 py-3">
          <dt className="text-xs font-bold text-muted">Nama (disamarkan)</dt>
          <dd className="font-bold text-ink">{h.namaSamar}</dd>
        </div>
        <div className="rounded-panel bg-lilac-soft px-4 py-3">
          <dt className="text-xs font-bold text-muted">Lulus pada</dt>
          <dd className="font-bold text-ink">{tgl(h.tanggalLulus)}</dd>
        </div>
      </dl>
    </>
  );
}

export default function CekSertifikatPage({ params }: { params: Promise<{ kode: string }> }) {
  return (
    <main className="kertas relative flex min-h-screen flex-1 items-center justify-center overflow-hidden px-4 py-10">
      <PastelBackdrop variant="kertas" />
      <div className="lapis relative w-full max-w-md rounded-card bg-white p-6 text-center [--edge:#bba8f2] sm:p-8">
        <Link href="/" className="mb-5 inline-flex items-center gap-2 text-violet">
          <Logo className="h-8 w-8" />
          <span className="font-display text-lg font-bold">{lembaga.nama}</span>
        </Link>
        <Suspense fallback={<p className="text-sm text-muted">Memeriksa sertifikat...</p>}>
          <Hasil params={params} />
        </Suspense>
      </div>
    </main>
  );
}
