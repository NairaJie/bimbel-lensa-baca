import { linkWa, pesanKeAdmin } from "@/lib/pesanWa";
import type { Metadata } from "next";
import { Suspense } from "react";
import DaftarForm from "@/components/DaftarForm";
import PastelBackdrop from "@/components/PastelBackdrop";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { jadwal, kontak } from "@/content/lembaga";
import { getKonten } from "@/lib/kontenCache";

export const metadata: Metadata = {
  title: "Pendaftaran Murid Baru — Bimbel Lensa Baca",
  description:
    "Formulir pendaftaran online Bimbel Calistung Lensa Baca di Sekupang, Batam. Test class gratis 30 menit.",
};

function FormFallback() {
  return (
    <div className="lapis rounded-card bg-white p-8 [--edge:#bba8f2]">
      <p className="font-display text-xl font-bold text-violet">Menyiapkan formulir pendaftaran...</p>
    </div>
  );
}

export default async function DaftarPage() {
  const { bonus: bonusGratis } = await getKonten();
  const intro = (
    <div className="max-w-4xl">
      <h1 className="font-display text-3xl font-bold leading-[1.15] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-4xl lg:text-5xl">
        Yuk, daftarkan si kecil di <span className="gelombang whitespace-nowrap">Lensa Baca</span>
      </h1>
      <p className="mt-2 max-w-2xl text-base leading-relaxed text-muted sm:text-lg md:mt-4">
        <span className="md:hidden">Isi 3 langkah singkat. Admin akan menghubungi lewat WhatsApp untuk konfirmasi.</span>
        <span className="max-md:hidden">
          Cukup isi data singkat dan pilih slot sesi di bawah ini, Ayah &amp; Bunda. Setelah dikirim, admin akan mengecek
          slot dan mengonfirmasi ulang jadwal belajar anak.
        </span>
      </p>
    </div>
  );

  const sidebar = (
    <aside className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
      {/* Kartu bonus gratis */}
      <div className="on-violet kartu-miring lapis rounded-card bg-violet p-6 text-white [--edge:#3b2594] max-md:hidden sm:p-7 lg:rotate-1">
        <h2 className="font-display text-2xl font-bold">Gratis untuk murid Lensa Baca</h2>
        <p className="mt-1 text-sm text-white/85">Yang didapat si kecil di Lensa Baca:</p>
        <ul className="mt-5 space-y-2.5">
          {bonusGratis.map((b) => (
            <li
              key={b}
              className="flex items-center gap-3 rounded-panel bg-white/12 px-4 py-2.5 text-sm font-medium sm:text-base"
            >
              <span className="shrink-0 rounded-full bg-lemon px-2.5 py-0.5 text-xs font-bold text-ink">Gratis</span>
              {b}
            </li>
          ))}
        </ul>
      </div>

      {/* Kartu bantuan WhatsApp */}
      <div className="lapis rounded-card bg-mint p-6 [--edge:#7fcfae] sm:p-7">
        <p className="font-display text-xl font-bold text-ink">Butuh tanya jadwal dulu?</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Ayah &amp; Bunda bisa mengobrol langsung dengan pengajar kami lewat WhatsApp.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {kontak.hubungi.map((h) => (
            <a
              key={h.nama}
              href={linkWa(h.whatsapp, pesanKeAdmin.tanya)}
              target="_blank"
              rel="noopener noreferrer"
              className="chunky inline-flex w-full items-center justify-center rounded-full bg-white px-4 py-2.5 text-sm font-bold text-ink [--edge:#7fcfae] hover:bg-lemon sm:w-auto"
            >
              Chat {h.nama} via WhatsApp
            </a>
          ))}
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <SiteHeader />

      <main className="kertas margin-buku relative flex-1 overflow-hidden">
        <PastelBackdrop variant="kertas" />

        <div className="relative mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-10 md:pt-14">
          <Suspense fallback={<FormFallback />}>
            <DaftarForm initialJadwal={jadwal} intro={intro} sidebar={sidebar} />
          </Suspense>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
