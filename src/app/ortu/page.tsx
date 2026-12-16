import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import OrtuDashboard from "@/components/OrtuDashboard";
import { ambilSesiOrtu } from "@/lib/auth";
import { dataKonsultasiOrtu } from "@/lib/konsultasiStore";
import { ambilBerandaOrtu } from "@/lib/ortuStore";
import { dataSppOrtu } from "@/lib/sppStore";

// Beranda orang tua (UC-M01..M04, N02, N04, L02..L04, K, B, H): konsol orang tua dengan menu terpisah.
export const metadata: Metadata = {
  title: "Portal Orang Tua — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

async function Beranda() {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (!sesi) redirect("/masuk");
  if (sesi.wajibGantiSandi) redirect("/masuk/ganti-sandi");
  const data = await ambilBerandaOrtu(sesi.siswaId);
  if (!data) redirect("/masuk");

  const konsultasi = await dataKonsultasiOrtu(sesi.siswaId);
  const spp = await dataSppOrtu(sesi.siswaId);

  const kunciSpp = spp.items.map((x) => `${x.id}:${x.status}:${x.versi}`).join(",");

  return (
    <OrtuDashboard
      key={kunciSpp}
      initialData={data}
      initialKonsultasi={konsultasi}
      initialSpp={spp}
      sesi={{ nama: sesi.nama, username: sesi.username }}
    />
  );
}

function OrtuFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="lapis w-full max-w-md rounded-card bg-white p-8 text-center [--edge:#bba8f2]">
        <p className="font-display text-xl font-bold text-violet">Memuat portal orang tua...</p>
      </div>
    </div>
  );
}

export default function OrtuPage() {
  return (
    <main className="min-h-screen bg-lilac-soft print:min-h-0 print:bg-white">
      <Suspense fallback={<OrtuFallback />}>
        <Beranda />
      </Suspense>
    </main>
  );
}
