import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminDashboard from "@/components/AdminDashboard";
import AdminLoginForm from "@/components/AdminLoginForm";
import GantiSandiForm from "@/components/GantiSandiForm";
import { ambilSesiStaf } from "@/lib/auth";
import { listNotifikasi } from "@/lib/notifStore";
import { listPendaftar } from "@/lib/pendaftarStore";
import { getKontenConfig } from "@/lib/kontenStore";
import { getJadwalConfig } from "@/lib/slotStore";
import { menuDariPath } from "@/lib/menuAdmin";

type Params = Promise<{ menu?: string[] }>;

export const metadata: Metadata = {
  title: "Admin — Bimbel Lensa Baca",
  description: "Dashboard admin dan guru Bimbel Lensa Baca.",
  robots: { index: false, follow: false },
};

async function AdminArea({ params }: { params: Params }) {
  await connection();
  // Tiap menu punya alamat sendiri (UC-U01); alamat yang tidak dikenal = 404.
  const { menu } = await params;
  if (!menuDariPath(`/admin/${(menu ?? []).join("/")}`)) notFound();
  const sesi = await ambilSesiStaf();
  if (!sesi) {
    return (
      <div className="px-4 py-10 sm:px-6">
        <AdminLoginForm />
      </div>
    );
  }
  // Login pertama atau setelah reset: wajib ganti kata sandi sebelum membuka dashboard.
  if (sesi.wajibGantiSandi) {
    return (
      <div className="px-4 py-10 sm:px-6">
        <GantiSandiForm untuk="staf" wajib />
      </div>
    );
  }

  const [items, notifs, config, konten] = await Promise.all([
    listPendaftar(),
    listNotifikasi(),
    getJadwalConfig(),
    getKontenConfig(),
  ]);
  return (
    <AdminDashboard
      initialItems={items}
      initialNotifs={notifs}
      initialConfig={config}
      initialKonten={konten}
      sesi={{
        akunId: sesi.akunId,
        nama: sesi.nama,
        username: sesi.username,
        peran: sesi.peran,
        namaPengajar: sesi.namaPengajar,
      }}
    />
  );
}

function AdminFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="lapis w-full max-w-md rounded-card bg-white p-8 text-center [--edge:#bba8f2]">
        <p className="font-display text-xl font-bold text-violet">Memuat dashboard admin...</p>
      </div>
    </div>
  );
}

export default function AdminPage({ params }: { params: Params }) {
  return (
    <main className="min-h-screen bg-lilac-soft print:min-h-0 print:bg-white">
      <Suspense fallback={<AdminFallback />}>
        <AdminArea params={params} />
      </Suspense>
    </main>
  );
}
