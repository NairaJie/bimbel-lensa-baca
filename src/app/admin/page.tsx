import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminDashboard from "@/components/AdminDashboard";
import AdminLoginForm from "@/components/AdminLoginForm";
import { getAdminSession } from "@/lib/adminAuth";
import { listNotifikasi } from "@/lib/notifStore";
import { listPendaftar } from "@/lib/pendaftarStore";
import { getKontenConfig } from "@/lib/kontenStore";
import { getJadwalConfig } from "@/lib/slotStore";

export const metadata: Metadata = {
  title: "Admin — Bimbel Lensa Baca",
  description: "Dashboard admin terpisah untuk mengelola pendaftaran dan slot sesi Bimbel Lensa Baca.",
  robots: { index: false, follow: false },
};

async function AdminArea() {
  await connection();
  const session = await getAdminSession();
  if (!session) {
    return (
      <div className="px-4 py-10 sm:px-6">
        <AdminLoginForm />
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
      username={session.username}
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

export default function AdminPage() {
  return (
    <main className="min-h-screen bg-lilac-soft print:min-h-0 print:bg-white">
      <Suspense fallback={<AdminFallback />}>
        <AdminArea />
      </Suspense>
    </main>
  );
}
