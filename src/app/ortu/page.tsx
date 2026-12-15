import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/BrandMark";
import GrafikProgres from "@/components/GrafikProgres";
import KonsultasiOrtu from "@/components/KonsultasiOrtu";
import PastelBackdrop from "@/components/PastelBackdrop";
import SppOrtu from "@/components/SppOrtu";
import TombolKeluarOrtu from "@/components/TombolKeluarOrtu";
import { TombolUnduhSertifikat } from "@/components/TombolRapot";
import { ambilSesiOrtu } from "@/lib/auth";
import { dataKonsultasiOrtu } from "@/lib/konsultasiStore";
import { ambilBerandaOrtu } from "@/lib/ortuStore";
import { formatRupiah } from "@/lib/konten";
import { linkWaLembaga } from "@/lib/pesanWa";
import { namaBulan, type Tagihan } from "@/lib/spp";
import { dataSppOrtu } from "@/lib/sppStore";

// Beranda orang tua (UC-M01..M04, N02, N04, L02..L04): sertifikat, rapot terbaru, grafik, linimasa, riwayat, label Baru.
export const metadata: Metadata = {
  title: "Rapot Digital — Bimbel Lensa Baca",
  robots: { index: false, follow: false },
};

function tgl(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

// Pengingat SPP di paling atas (UC-B05): mulai H-7, atau peringatan bila sudah lewat jatuh tempo.
function PengingatSpp({ items }: { items: Tagihan[] }) {
  const belum = items.filter((t) => t.status === "belum");
  if (belum.length === 0) return null;
  const telat = belum.filter((t) => t.telat);
  const t = belum[0];
  return (
    <a
      href="#spp"
      className={`flex items-center justify-between gap-3 rounded-panel px-4 py-3 text-sm font-bold ${telat.length > 0 ? "bg-pink text-[#8f1a46]" : "bg-lemon text-ink"}`}
    >
      <span>
        {telat.length > 0
          ? `SPP ${telat.map((x) => namaBulan(x.bulan)).reverse().join(", ")} sudah lewat jatuh tempo. Mohon segera dibayar ya.`
          : `SPP ${namaBulan(t.bulan)} ${formatRupiah(t.nominal)} jatuh tempo ${t.sisaHari === 0 ? "hari ini" : `${t.sisaHari} hari lagi`}.`}
      </span>
      <span className="shrink-0 underline underline-offset-2">Bayar</span>
    </a>
  );
}

async function Beranda() {
  await connection();
  const sesi = await ambilSesiOrtu();
  if (!sesi) redirect("/masuk");
  if (sesi.wajibGantiSandi) redirect("/masuk/ganti-sandi");
  const data = await ambilBerandaOrtu(sesi.siswaId);
  if (!data) redirect("/masuk");
  const konsultasi = await dataKonsultasiOrtu(sesi.siswaId);
  const spp = await dataSppOrtu(sesi.siswaId);
  const terbaru = data.rapot[0] ?? null;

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

      <PengingatSpp items={spp.items} />

      <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
        <p className="text-sm font-bold text-muted">Halo, Ayah &amp; Bunda dari</p>
        <h1 className="font-display text-3xl font-bold leading-tight text-violet sm:text-4xl">{data.namaAnak}</h1>
        <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-panel bg-lilac-soft px-3 py-2">
            <dt className="text-xs font-bold text-muted">Status</dt>
            <dd className="font-bold text-ink">
              {data.status === "aktif" ? "Sedang belajar" : data.status === "lulus" ? "Sudah lulus" : data.status === "nonaktif" ? "Sedang berhenti sementara" : "Tidak aktif"}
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

      {data.sertifikat && (
        <section className="lapis rounded-card bg-lemon p-6 [--edge:#e0b400] sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wide text-ink/70">Selamat! 🎓</p>
          <h2 className="font-display text-2xl font-bold text-ink">{data.namaPanggilan} sudah lulus</h2>
          <p className="mt-1 text-sm text-ink">
            Lulus pada {tgl(data.sertifikat.tanggalLulus)} · Sertifikat nomor <b>{data.sertifikat.nomor}</b>. Sertifikat dan ringkasan
            belajar bisa diunduh dalam bentuk PDF.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <TombolUnduhSertifikat
              dataUrl="/api/ortu/sertifikat"
              ttdUrl="/api/ortu/sertifikat/ttd"
              className="chunky inline-flex cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60"
            />
          </div>
        </section>
      )}

      {terbaru && (
        <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Rapot terbaru</p>
              <h2 className="font-display text-2xl font-bold text-ink">{terbaru.periode}</h2>
            </div>
            {terbaru.baru && <span className="rounded-full bg-pink px-3 py-1 text-xs font-bold text-[#b4235a]">Baru</span>}
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="rounded-2xl bg-mint px-4 py-3 text-center">
              <p className="font-display text-3xl font-bold text-ok">
                {terbaru.ringkas.tercapai}
                <span className="text-lg text-ok/70">/{terbaru.ringkas.total}</span>
              </p>
              <p className="text-[11px] font-bold text-ok">tercapai</p>
            </div>
            <p className="text-sm leading-relaxed text-ink">
              {data.namaPanggilan} sudah menguasai <b>{terbaru.ringkas.tercapai}</b> dari {terbaru.ringkas.total} kemampuan yang
              dinilai di periode ini.
            </p>
          </div>
          {terbaru.catatanGuru && (
            <blockquote className="mt-4 rounded-2xl bg-lilac-soft p-4 text-sm leading-relaxed text-ink">
              <p className="whitespace-pre-line">&ldquo;{terbaru.catatanGuru}&rdquo;</p>
              <footer className="mt-1 text-xs font-bold text-muted">— {terbaru.guru}</footer>
            </blockquote>
          )}
          <Link
            href={`/ortu/rapot/${terbaru.id}`}
            className="chunky mt-5 inline-flex rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark"
          >
            Lihat rapot lengkap
          </Link>
        </section>
      )}

      {(spp.items.length > 0 || (spp.berjalan && data.status === "aktif")) && <SppOrtu awal={spp} namaAnak={data.namaAnak} />}

      {(data.status === "aktif" || konsultasi.items.length > 0) && (
        <KonsultasiOrtu awal={konsultasi} namaAnak={data.namaAnak} namaPanggilan={data.namaPanggilan} aktif={data.status === "aktif"} />
      )}

      {data.grafik.length > 0 && (
        <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
          <h2 className="font-display text-2xl font-bold text-ink">Perkembangan {data.namaPanggilan}</h2>
          <p className="mt-1 text-sm text-muted">Jumlah kemampuan yang tercapai di setiap periode rapot.</p>
          <div className="mt-4">
            <GrafikProgres titik={[...data.grafik]} />
          </div>
          {data.linimasa.length > 0 && (
            <>
              <h3 className="mt-6 font-display text-lg font-bold text-ink">Kemampuan yang sudah dikuasai</h3>
              <ul className="mt-2 space-y-1.5">
                {[...data.linimasa]
                  .sort((a, b) => Number(!a.sejak) - Number(!b.sejak))
                  .map((n) => (
                    <li key={n.id} className="flex items-start gap-2 text-sm">
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                          n.sejak ? "bg-mint text-ok" : "bg-lilac-soft text-muted"
                        }`}
                        aria-hidden
                      >
                        {n.sejak ? "✓" : "•"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={n.sejak ? "font-bold text-ink" : "text-muted"}>{n.judul}</span>
                        <span className="block text-xs text-muted">{n.sejak ? `Tercapai sejak ${n.sejak}` : "Masih berlatih"}</span>
                      </span>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </section>
      )}

      <section className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
        <h2 className="font-display text-2xl font-bold text-ink">{data.rapot.length ? "Riwayat rapot" : "Rapot"}</h2>
        {data.rapot.length === 0 ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Belum ada rapot. Rapot {data.namaPanggilan} akan muncul di sini setelah guru menerbitkannya di akhir periode belajar
            (setiap 3 bulan).
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-lilac/70">
            {data.rapot.map((r) => (
              <li key={r.id}>
                <Link href={`/ortu/rapot/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-violet">
                  <span>
                    <span className="block font-bold text-ink">
                      {r.periode}
                      {r.baru && <span className="ml-2 rounded-full bg-pink px-2 py-0.5 text-[10px] font-bold text-[#b4235a]">Baru</span>}
                    </span>
                    <span className="text-xs text-muted">
                      {r.ringkas.tercapai} dari {r.ringkas.total} tercapai
                      {r.diperbaruiPada && " · diperbarui"}
                    </span>
                  </span>
                  <span className="text-sm font-bold text-violet">Lihat ›</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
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
