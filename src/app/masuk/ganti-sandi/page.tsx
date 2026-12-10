import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import GantiSandiForm from "@/components/GantiSandiForm";
import PastelBackdrop from "@/components/PastelBackdrop";
import { ambilSesiOrtu } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Buat Kata Sandi Baru — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

async function Isi() {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (!sesi) redirect("/masuk");
  return <GantiSandiForm untuk="ortu" wajib />;
}

export default function GantiSandiPage() {
  return (
    <main className="kertas relative flex min-h-screen flex-1 flex-col justify-center overflow-hidden">
      <PastelBackdrop variant="kertas" />
      <div className="relative px-4 py-10 sm:px-6">
        <Suspense fallback={null}>
          <Isi />
        </Suspense>
      </div>
    </main>
  );
}
