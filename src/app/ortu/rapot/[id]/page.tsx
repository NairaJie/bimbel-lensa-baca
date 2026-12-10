import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import PastelBackdrop from "@/components/PastelBackdrop";
import RapotView from "@/components/RapotView";
import { TombolUnduhRapot } from "@/components/TombolRapot";
import { ambilSesiOrtu } from "@/lib/auth";
import { bacaRapotOrtu } from "@/lib/rapotStore";

// Rapot lengkap untuk orang tua (UC-M02). Hanya rapot terbit milik anak di sesi; selain itu 404 (UC-M05).
// Membuka halaman ini mengisi dilihat_ortu_pada (label Baru hilang, guru melihat "Dilihat orang tua").
export const metadata: Metadata = {
  title: "Rapot — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

async function Isi({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (!sesi) redirect("/masuk");
  if (sesi.wajibGantiSandi) redirect("/masuk/ganti-sandi");
  const { id } = await params;
  const snapshot = await bacaRapotOrtu(id, sesi.siswaId);
  if (!snapshot) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/ortu" className="inline-flex items-center gap-1 text-sm font-bold text-violet hover:underline">
          ‹ Kembali ke beranda
        </Link>
        <TombolUnduhRapot
          snapshot={snapshot}
          ttdUrl={`/api/ortu/rapot/${id}/ttd`}
          className="chunky inline-flex cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
        />
      </div>
      <div className="lapis rounded-card [--edge:#bba8f2]">
        <RapotView snapshot={snapshot} ttdUrl={`/api/ortu/rapot/${id}/ttd`} />
      </div>
    </div>
  );
}

export default function RapotOrtuPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="kertas relative min-h-screen flex-1 overflow-hidden">
      <PastelBackdrop variant="kertas" />
      <div className="relative px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<p className="text-center text-sm text-muted">Memuat rapot...</p>}>
          <Isi params={params} />
        </Suspense>
      </div>
    </main>
  );
}
