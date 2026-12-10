import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/BrandMark";
import PastelBackdrop from "@/components/PastelBackdrop";
import TombolKeluarOrtu from "@/components/TombolKeluarOrtu";
import { ambilSesiOrtu } from "@/lib/auth";
import { ambilBerandaOrtu } from "@/lib/ortuStore";
import { linkWaLembaga } from "@/lib/pesanWa";

// Beranda orang tua (UC-M01). Rapot, grafik, dan sertifikat menyusul di Sprint R2–R3.
export const metadata: Metadata = {
  title: "Rapot Digital — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

function tgl(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

async function Beranda() {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (!sesi) redirect("/masuk");
  if (sesi.wajibGantiSandi) redirect("/masuk/ganti-sandi");
  const data = await ambilBerandaOrtu(sesi.siswaId);
  if (!data) redirect("/masuk");

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-violet">
          <Logo className="h-9 w-9" />
          <span className="font-display text-xl font-bold">Lensa Baca</span>
        </div>
        <TombolKeluarOrtu />
      </header>

      {data.sisaHariAkses !== null && data.sisaHariAkses <= 30 && data.aksesSampai && (
        <p className="rounded-panel bg-lemon px-4 py-3 text-sm font-bold text-ink" role="status">
          Akses akun ini berakhir pada {tgl(data.aksesSampai)}. Simpan rapot yang dibutuhkan sebelum tanggal itu, atau{" "}
          <a href={linkWaLembaga()} target="_blank" rel="noopener noreferrer" className="text-violet underline">
            hubungi admin
          </a>
          .
        </p>
      )}

      <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
        <p className="text-sm font-bold text-muted">Halo, Ayah &amp; Bunda dari</p>
        <h1 className="font-display text-3xl font-bold leading-tight text-violet sm:text-4xl">{data.namaAnak}</h1>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-panel bg-lilac-soft px-3 py-2">
            <dt className="text-xs font-bold text-muted">Status</dt>
            <dd className="font-bold text-ink">
              {data.status === "aktif" ? "Sedang belajar" : data.status === "lulus" ? "Sudah lulus" : "Tidak aktif"}
            </dd>
          </div>
          {data.kelas && (
            <div className="rounded-panel bg-lilac-soft px-3 py-2">
              <dt className="text-xs font-bold text-muted">Kelas</dt>
              <dd className="font-bold text-ink">
                {data.kelas} · {data.jam}
                <span className="block text-xs font-medium text-muted">bersama {data.pengajar}</span>
              </dd>
            </div>
          )}
          <div className="rounded-panel bg-lilac-soft px-3 py-2">
            <dt className="text-xs font-bold text-muted">Mulai belajar</dt>
            <dd className="font-bold text-ink">{tgl(data.tanggalMasuk)}</dd>
          </div>
        </dl>
      </section>

      <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
        <h2 className="font-display text-2xl font-bold text-ink">Rapot</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Belum ada rapot. Rapot {data.namaPanggilan} akan muncul di sini setelah guru menerbitkannya di akhir periode belajar
          (setiap 3 bulan).
        </p>
      </section>
    </div>
  );
}

export default function OrtuPage() {
  return (
    <main className="kertas relative min-h-screen flex-1 overflow-hidden">
      <PastelBackdrop variant="kertas" />
      <div className="relative px-4 py-8 sm:px-6 sm:py-12">
        <Suspense fallback={<p className="text-center text-sm text-muted">Memuat...</p>}>
          <Beranda />
        </Suspense>
      </div>
    </main>
  );
}
