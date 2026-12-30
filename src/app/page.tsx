import Image from "next/image";
import { LogoTulisan, SosialIkonBar } from "@/components/BrandMark";
import Link from "next/link";
import FaqTabs from "@/components/FaqTabs";
import GuruSlider from "@/components/GuruSlider";
import GeserSamping from "@/components/GeserSamping";
import TestimoniSection from "@/components/TestimoniSection";
import { linkWaLembaga } from "@/lib/pesanWa";
import KartuBerita from "@/components/KartuBerita";
import PastelBackdrop from "@/components/PastelBackdrop";
import BottomNav from "@/components/BottomNav";
import SiteHeader from "@/components/SiteHeader";
import SlotBoard from "@/components/SlotBoard";
import ChikoBicara, { Balon, Maskot } from "@/components/Chiko";
import FilosofiGabi from "@/components/FilosofiGabi";
import { formatRupiah, teksSpp, urutBeritaTerbaru } from "@/lib/konten";
import { getKonten } from "@/lib/kontenCache";
import { DiperbaruiText, HeroSlotCard, JamSesiText, SisaSlotTile, SlotProvider } from "@/components/SlotLive";
import {
  alurBelajar,
  alurDaftar,
  aspek,
  biaya,
  jadwal,
  kontak,
  lembaga,
  manfaat,
  program,
  ringkasSlot,
  tanyaKelompokDengan,
} from "@/content/lembaga";

async function Tahun() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

const nav = [
  { href: "#slot", label: "Slot" },
  { href: "#program", label: "Kelas" },
  { href: "#guru", label: "Guru" },
  { href: "#daftar", label: "Pendaftaran" },
  { href: "/cek-status", label: "Cek Status" },
  { href: "/berita", label: "Berita" },
  { href: "#kontak", label: "Kontak" },
];

const tombolUtama =
  "chunky inline-flex items-center justify-center rounded-full bg-violet px-7 py-3 font-bold text-white [--edge:#3b2594] hover:bg-violet-dark";
const tombolSekunder =
  "chunky inline-flex items-center justify-center rounded-full bg-pink px-7 py-3 font-bold text-ink [--edge:#e08db3] hover:bg-lemon";
const tombolTerang =
  "chunky inline-flex items-center justify-center rounded-full bg-lemon px-7 py-3 font-bold text-ink [--edge:#cfa91c] hover:bg-paper";

const judul = "font-display text-2xl font-bold leading-[1.1] text-ink sm:text-5xl";

// Warna dan kemiringan tetap per kemampuan: Membaca, Menulis, Berhitung
const kartuKemampuan = [
  { latar: "bg-pink", huruf: "text-violet", miring: "-rotate-[1.5deg]", edge: "[--edge:#e08db3]" },
  { latar: "bg-mint", huruf: "text-violet", miring: "rotate-1", edge: "[--edge:#7fcfae]" },
  { latar: "bg-lemon", huruf: "text-ink", miring: "-rotate-1", edge: "[--edge:#cfa91c]" },
];

const warnaLangkah = ["bg-pink", "bg-mint", "bg-lemon", "bg-lilac"];

const fontSvg = { fontFamily: "var(--font-heading), system-ui, sans-serif" } as const;

function Bintang({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z" fill="currentColor" />
    </svg>
  );
}

// Pita berjalan berisi hal-hal nyata dari lembaga. Daftar bonus mengikuti yang diatur admin.
function Pita({ bonus }: { bonus: string[] }) {
  const itemPita = [
    ...bonus.map((b) => `Gratis ${b.toLowerCase()}`),
    "Maksimal 6 murid per sesi",
    "Ruang tunggu dengan area bermain anak",
    "Dilengkapi CCTV",
  ];
  const baris = (tersembunyi: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={tersembunyi || undefined}>
      {itemPita.map((t) => (
        <li key={t} className="flex items-center whitespace-nowrap font-display text-xl font-bold">
          <span className="px-6">{t}</span>
          <Bintang className="h-5 w-5 text-violet" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="pita-wadah relative z-10 overflow-hidden py-6">
      <div className="-rotate-1 scale-x-[1.03] bg-lemon py-3.5 text-ink shadow-[0_6px_0_0_#cfa91c]">
        <div className="pita-jalan flex w-max">
          {baris(false)}
          {baris(true)}
        </div>
      </div>
    </div>
  );
}

type JenisDekor = "buku" | "pensil" | "penghapus" | "tas";

// Hiasan kecil bertema belajar. Hanya tampil di layar lebar dan diletakkan di tepi, supaya isi tetap jadi pusat perhatian.
function Dekor({ jenis, className = "" }: { jenis: JenisDekor; className?: string }) {
  const dasar = `pointer-events-none absolute hidden lg:block ${className}`;
  if (jenis === "buku")
    return (
      <svg viewBox="0 0 56 40" className={`${dasar} h-10 w-14`} aria-hidden>
        <path d="M3 6q13-5 25 3v28q-12-7-25-2z" fill="var(--pink)" />
        <path d="M53 6q-13-5-25 3v28q12-7 25-2z" fill="var(--mint)" />
        <path d="M28 9v28" stroke="var(--violet)" strokeWidth="3" strokeLinecap="round" />
        <path d="M9 15q6-1 12 2M9 22q6-1 12 2M35 17q6-3 12-2M35 24q6-3 12-2" stroke="var(--violet)" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.45" />
      </svg>
    );
  if (jenis === "pensil")
    return (
      <svg viewBox="0 0 24 68" className={`${dasar} h-16 w-6`} aria-hidden>
        <rect x="3" y="4" width="18" height="9" rx="3" fill="var(--pink)" />
        <rect x="3" y="13" width="18" height="5" fill="var(--violet)" />
        <rect x="3" y="18" width="18" height="30" fill="var(--lemon)" />
        <path d="M3 48h18l-9 17z" fill="#f4c9a0" />
        <path d="M9 59h6l-3 6z" fill="var(--ink)" />
      </svg>
    );
  if (jenis === "penghapus")
    return (
      <svg viewBox="0 0 48 26" className={`${dasar} h-7 w-12`} aria-hidden>
        <rect width="48" height="26" rx="7" fill="var(--pink)" />
        <rect x="24" width="24" height="26" rx="7" fill="var(--violet)" />
        <rect x="24" width="9" height="26" fill="var(--violet)" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 48" className={`${dasar} h-12 w-10`} aria-hidden>
      <path d="M13 13V9a7 7 0 0 1 14 0v4" fill="none" stroke="var(--violet)" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="3" y="12" width="34" height="34" rx="11" fill="var(--violet)" />
      <rect x="10" y="27" width="20" height="13" rx="6" fill="var(--lemon)" />
      <path d="M13 33h14" stroke="var(--violet)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Balok({ huruf, className = "", warna }: { huruf: string; className?: string; warna: string }) {
  return (
    <span
      className={`flex items-center justify-center rounded-[20px] font-display font-bold shadow-[0_6px_0_0_rgba(43,35,80,0.14)] ${warna} ${className}`}
      aria-hidden
    >
      {huruf}
    </span>
  );
}

// Maskot gajah di depan lingkaran, dengan balok huruf di sudut yang kosong. Kaki mejanya ditutup HeroSlotCard.
function IlustrasiMaskot() {
  return (
    <div className="relative mx-auto w-3/5 md:w-full">
      <svg viewBox="0 0 520 540" className="block h-auto w-full" aria-hidden>
        <circle cx="260" cy="290" r="232" fill="var(--lilac)" />
        <circle cx="478" cy="262" r="11" fill="var(--pink)" />
        <g transform="translate(398 24) rotate(9)">
          <rect width="84" height="84" rx="20" fill="var(--pink)" />
          <text x="42" y="62" textAnchor="middle" fontSize="58" fontWeight="700" fill="var(--violet)" style={fontSvg}>
            A
          </text>
        </g>
        <g transform="translate(436 306) rotate(8)">
          <rect width="66" height="66" rx="17" fill="var(--violet)" />
          <text x="33" y="49" textAnchor="middle" fontSize="42" fontWeight="700" fill="#fff" style={fontSvg}>
            b
          </text>
        </g>
      </svg>
      <Image
        src="/maskot/gajah-belajar.webp"
        alt="Gabi, gajah kecil berkacamata, sedang menulis di meja belajar"
        width={556}
        height={750}
        preload
        sizes="(min-width: 768px) 360px, 170px"
        className="absolute left-[14%] top-[3%] h-auto w-[72%]"
      />
    </div>
  );
}

// Data awal papan slot (render server). Setelah halaman terbuka, angka terbaru diambil dari /api/slots (diubah admin).
const slotAwal = { jadwal, ringkasSlot, diperbarui: "2026-11-21T00:00:00+07:00" };

export default async function Home() {
  const konten = await getKonten();
  const teksBiaya = {
    spp: teksSpp(konten.biaya),
    pendaftaran: formatRupiah(konten.biaya.pendaftaranRupiah),
    sppCatatan: konten.biaya.sppCatatan,
  };
  const waLink = linkWaLembaga();
  const beritaBeranda = urutBeritaTerbaru(konten.berita.filter((b) => b.terbit)).slice(0, 3);

  return (
    <>
      <SiteHeader />

      <BottomNav />

      <main>
        <SlotProvider initial={slotAwal}>
        {/* Hero */}
        <section className="kertas margin-buku relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
            <Bintang className="melayang absolute left-[44%] top-8 h-10 w-10 text-lemon [--r:-10deg]" />
            <svg viewBox="0 0 40 40" className="melayang absolute right-[8%] top-6 h-9 w-9 text-violet [--r:8deg]">
              <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
          {/* Mobile: judul, maskot dan kartu slot, lalu tombol. Desktop: teks di kiri, maskot dan kartu di kanan. */}
          <div className="relative mx-auto grid max-w-6xl items-center gap-x-12 gap-y-5 px-4 pb-8 pt-10 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:gap-y-0 md:pb-16 md:pt-20">
            <div className="md:col-start-1 md:row-start-1 md:self-end">
              <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] text-violet [text-shadow:0_3px_0_#d9ccff] sm:text-6xl md:[text-shadow:0_4px_0_#d9ccff] lg:text-7xl">
                Dari belum kenal huruf sampai <span className="gelombang">lancar membaca</span>
              </h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-muted md:mt-6 md:text-lg">{lembaga.deskripsi}</p>
            </div>

            <div className="relative mx-auto w-full max-w-md md:col-start-2 md:row-span-2 md:row-start-1 md:max-w-[30rem]">
              <Balon arah="bawah" className="mx-auto mb-4 w-fit md:absolute md:-left-8 md:top-0 md:z-10 md:mb-0 md:w-48">
                Halo, ini Gabi! Yuk, keliling Lensa Baca bareng Gabi.
              </Balon>
              <IlustrasiMaskot />
              <HeroSlotCard />
            </div>

            <div className="md:col-start-1 md:row-start-2 md:self-start">
              <div className="flex gap-3 md:mt-8 md:gap-4 [&>a]:flex-1 md:[&>a]:flex-none">
                <a href="#slot" className={`${tombolUtama} px-5 py-3 md:px-7`}>
                  <span className="md:hidden">Cek slot</span>
                  <span className="max-md:hidden">Cek slot kosong</span>
                </a>
                <a href="#program" className={`${tombolSekunder} px-5 py-3 md:px-7`}>
                  Lihat kelas
                </a>
              </div>
              <ul className="mt-5 grid grid-cols-3 gap-2 text-center text-sm font-medium text-muted md:mt-10 md:flex md:flex-wrap md:gap-x-8 md:gap-y-3 md:text-left md:text-base">
                <li>
                  <span className="block font-display text-2xl font-bold text-ink md:inline">{lembaga.statistik[0].angka}</span> siswa
                </li>
                <li>
                  <span className="block font-display text-2xl font-bold text-ink md:inline">{lembaga.statistik[1].angka}</span> pengajar
                </li>
                <li>
                  <span className="block font-display text-2xl font-bold text-ink md:inline">{lembaga.statistik[2].angka}</span> anak maks. per sesi
                </li>
              </ul>
            </div>
          </div>
        </section>

        <Pita bonus={konten.bonus} />

        <FilosofiGabi />

        {/* Slot */}
        <section id="slot" className="titik on-violet relative scroll-mt-24 bg-ink text-white">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <Bintang className="melayang absolute right-[5%] top-10 h-9 w-9 text-lemon [--r:10deg]" />
            <svg viewBox="0 0 40 40" className="melayang absolute bottom-10 left-[4%] hidden h-8 w-8 text-pink [--r:-8deg] md:block">
              <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
          <div className="relative mx-auto grid max-w-6xl gap-5 px-4 py-10 sm:px-6 md:gap-12 md:py-24 lg:grid-cols-[0.8fr_1.6fr] lg:gap-14">
            <div className="min-w-0 lg:sticky lg:top-28 lg:self-start">
              <h2 className={`${judul} text-white`}>Slot kosong per pengajar</h2>
              <ul className="mt-3 space-y-4 text-base leading-relaxed text-white/80 md:mt-6 md:text-lg">
                <li>
                  Anak belajar setiap <strong>Senin – Jumat</strong> pada jam sesi &amp; bersama pengajar yang sama (maks. 6 anak per sesi).
                </li>
              </ul>
              <p className="mt-3 rounded-panel bg-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-white/90 md:mt-6 md:px-4 md:py-3 md:text-sm">
                {biaya.kuota}. Ketersediaan bersifat perkiraan, kursi dikonfirmasi admin.
                <span className="mt-1 block font-bold text-lemon">
                  <DiperbaruiText />
                </span>
              </p>
              <div className="mt-3 flex gap-6 text-xs font-medium text-white md:mt-7 md:text-sm">
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-violet bg-violet ring-2 ring-white/70" aria-hidden />
                  Terisi
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-ink bg-lemon ring-2 ring-white/70" aria-hidden />
                  Kosong
                </span>
              </div>
              <ChikoBicara nama="sapa" sisi="kiri" className="mt-5 md:mt-10" ukuran="h-28 md:h-44">
                Cari bulatan kuning, itu kursi kosong! Kalau penuh, masuk daftar tunggu dulu, ya.
              </ChikoBicara>
            </div>
            <SlotBoard />
          </div>
        </section>

        {/* Tiga kemampuan */}
        <section id="kemampuan" className="relative scroll-mt-24 overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Dekor jenis="buku" className="right-[4%] top-20 rotate-6" />
            <Dekor jenis="pensil" className="left-[3%] bottom-20 -rotate-[25deg]" />
            <Bintang className="melayang absolute right-[14%] bottom-16 h-8 w-8 text-lemon [--r:10deg]" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>Tiga kemampuan dasar</h2>
              <ChikoBicara nama="papan" className="mt-3 lg:mt-0 lg:shrink-0" ukuran="-mb-5 h-28 md:-mb-16 md:h-52">
                Di sini Gabi belajar membaca, menulis, dan berhitung. Seru banget!
              </ChikoBicara>
            </div>
            {/* Mobile: kartu bisa digeser menyamping. Desktop: tiga kolom. */}
            <GeserSamping
              label="Kemampuan"
              jumlah={aspek.length}
              className="-mx-4 mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 pt-2 [scrollbar-width:none] md:mx-0 md:mt-12 md:grid md:grid-cols-3 md:gap-8 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {aspek.map((a, i) => {
                const k = kartuKemampuan[i % kartuKemampuan.length];
                return (
                  <article key={a.judul} className={`kartu-miring lapis w-[58%] shrink-0 snap-center md:snap-align-none rounded-2xl p-3.5 md:w-auto md:shrink md:rounded-card md:p-7 ${k.edge} ${k.latar} ${k.miring}`}>
                    <div className={`flex h-12 items-center font-display text-4xl font-bold md:h-28 md:text-7xl ${k.huruf}`} aria-hidden>
                      {a.contoh}
                    </div>
                    <h3 className="mt-2 text-base font-bold md:mt-4 md:text-xl">{a.judul}</h3>
                    <p className="mt-1 text-sm leading-snug text-muted md:mt-1.5 md:text-base md:leading-relaxed">{a.teks}</p>
                  </article>
                );
              })}
            </GeserSamping>
          </div>
        </section>

        {/* Kelas */}
        <section id="program" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Bintang className="melayang absolute right-[12%] top-14 h-9 w-9 text-lemon [--r:10deg]" />
            <Dekor jenis="pensil" className="right-[4%] top-24 rotate-[24deg]" />
            <Dekor jenis="penghapus" className="left-[3%] bottom-20 -rotate-12" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>Kelas</h2>
              <ChikoBicara nama="tulis" className="mt-3 lg:mt-0 lg:shrink-0">
                Ini kelas Gabi! Temannya sedikit, jadi Gabi lebih gampang fokus.
              </ChikoBicara>
            </div>
            <ul className="mt-4 md:mt-10">
              {program.map((p) => {
                const tile = "rounded-xl p-3 md:rounded-panel md:p-4";
                const label = "text-xs font-medium text-muted md:text-sm";
                const nilai = "mt-0.5 font-display text-base font-bold leading-tight text-ink md:mt-1 md:text-2xl";
                return (
                  <li
                    key={p.nama}
                    className="kartu-miring lapis grid items-center gap-3 rounded-2xl bg-white p-4 [--edge:#bba8f2] md:grid-cols-[1fr_1.2fr] md:rounded-card md:gap-12 md:p-10"
                  >
                    <div>
                      <span className="mb-2 inline-block -rotate-3 rounded-full bg-lemon px-3 py-1.5 text-sm font-bold leading-none md:mb-3 md:px-4 md:py-2 md:text-base">
                        {p.usia}
                      </span>
                      <h3 className="font-display text-xl font-bold leading-tight sm:text-4xl">{p.nama}</h3>
                      <p className="mt-1 text-sm leading-snug text-muted md:mt-3 md:text-lg md:leading-relaxed">{p.ringkas}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-2 md:gap-4">
                      <div className={`${tile} bg-pink`}>
                        <dt className={label}>Per sesi</dt>
                        <dd className={nilai}>Maks. 6 anak</dd>
                      </div>
                      <div className={`${tile} bg-lilac`}>
                        <dt className={label}>Durasi</dt>
                        <dd className={nilai}>{biaya.menit}</dd>
                      </div>
                      <div className={`${tile} bg-lemon/70`}>
                        <dt className={label}>Sesi dimulai</dt>
                        <dd className="mt-0.5 font-display text-base font-bold leading-snug text-ink md:mt-1 md:text-xl"><JamSesiText />
                        </dd>
                      </div>
                      <SisaSlotTile className={tile} labelClass={label} nilaiClass={nilai} />
                    </dl>
                  </li>
                );
              })}
            </ul>

            <div className="on-violet lapis relative mt-3 overflow-hidden rounded-2xl bg-violet p-3 text-white [--edge:#3b2594] md:mt-8 md:rounded-card md:p-10">
              <div className="pointer-events-none absolute inset-0" aria-hidden>
              </div>
              <dl className="relative grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-4">
                {[
                  { l: "SPP", v: teksBiaya.spp },
                  { l: "Biaya pendaftaran", v: teksBiaya.pendaftaran },
                  { l: "Usia", v: biaya.usia.replace(/\.$/, "") },
                ].map((x) => (
                  <div key={x.l} className={`rounded-xl bg-white/12 p-3 md:rounded-panel md:p-5 ${x.l === "Usia" ? "col-span-2 sm:col-span-1" : ""}`}>
                    <dt className="text-xs font-medium text-white/80 md:text-sm">{x.l}</dt>
                    <dd className="mt-0.5 font-display text-lg font-bold leading-tight md:mt-1 md:text-3xl">{x.v}</dd>
                  </div>
                ))}
              </dl>
              {konten.biaya.sppCatatan && (
                <p className="relative mt-3 inline-block rounded-full bg-lemon px-3 py-1.5 text-xs font-bold text-ink md:mt-5 md:px-4 md:py-2 md:text-sm">
                  SPP: {konten.biaya.sppCatatan.replace(/\.$/, "")}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Alur belajar */}
        <section id="belajar" className="relative scroll-mt-24 overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Dekor jenis="tas" className="right-[4%] top-16 rotate-6" />
            <Dekor jenis="penghapus" className="left-[3%] bottom-16 -rotate-12" />
            <svg viewBox="0 0 40 40" className="melayang absolute left-[6%] top-20 hidden h-7 w-7 text-violet [--r:8deg] lg:block"><path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>Begini anak belajar di sini</h2>
              <ChikoBicara nama="lompat" className="mt-3 lg:mt-0 lg:shrink-0">
                Kita naik pelan-pelan. Belum paham? Diulang lagi sampai bisa!
              </ChikoBicara>
            </div>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2 md:mt-12 md:gap-6 lg:grid-cols-4">
              {alurBelajar.map((l, i) => (
                <li key={l.judul} className="lapis flex items-start gap-3 rounded-2xl bg-white p-3 [--edge:#bba8f2] md:block md:rounded-card md:p-6">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center md:h-12 md:w-12 justify-center rounded-full font-display text-lg md:text-2xl font-bold leading-none text-ink ${warnaLangkah[i % warnaLangkah.length]}`}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="text-base font-bold leading-tight md:mt-4 md:text-xl">{l.judul}</h3>
                    <p className="mt-0.5 text-sm leading-snug text-muted md:mt-1.5 md:text-base md:leading-relaxed">{l.teks}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Fasilitas dan bonus */}
        <section id="fasilitas" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Dekor jenis="buku" className="left-[3%] top-16 -rotate-6" />
            <Dekor jenis="pensil" className="right-[4%] bottom-16 rotate-[28deg]" />
            <Bintang className="melayang absolute right-[8%] top-16 h-8 w-8 text-lemon [--r:-12deg]" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>Fasilitas dan bonus</h2>
              <ChikoBicara nama="rayakan" className="mt-3 lg:mt-0 lg:shrink-0">
                Tempat belajar Gabi nyaman, dan banyak yang gratis. Hore!
              </ChikoBicara>
            </div>
            <div className="mt-4 grid items-start gap-3 md:mt-12 md:grid-cols-2 md:gap-8">
              <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-7">
                <h3 className="font-display text-lg font-bold md:text-2xl">Fasilitas</h3>
                <ul className="mt-2.5 space-y-2 md:mt-5 md:space-y-4">
                  {konten.fasilitas.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-sm leading-snug md:gap-3 md:text-lg">
                      <span className="flex h-6 w-6 shrink-0 md:mt-0.5 md:h-7 md:w-7 items-center justify-center rounded-full bg-mint" aria-hidden>
                        <svg viewBox="0 0 20 20" className="h-4 w-4 text-ok">
                          <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="on-violet kartu-miring lapis rounded-2xl bg-violet p-4 text-white [--edge:#3b2594] md:rotate-1 md:rounded-card md:p-7">
                <h3 className="font-display text-lg font-bold md:text-2xl">Gratis untuk murid Lensa Baca</h3>
                <ul className="mt-2.5 space-y-1.5 md:mt-5 md:space-y-3">
                  {konten.bonus.map((b) => (
                    <li key={b} className="flex items-center gap-3 rounded-xl bg-white/12 px-3 py-2 text-sm font-medium md:rounded-panel md:px-4 md:py-3 md:text-lg">
                      <span className="rounded-full bg-lemon px-2.5 py-1 text-xs font-bold md:px-3 md:text-sm leading-none text-ink">Gratis</span>
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Manfaat */}
        <section id="manfaat" className="relative scroll-mt-24 overflow-hidden">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Bintang className="melayang absolute left-[46%] top-12 h-9 w-9 max-md:hidden text-lemon [--r:-8deg]" />
            <Dekor jenis="buku" className="left-[3%] top-20 -rotate-6" />
            <Dekor jenis="tas" className="right-[4%] bottom-14 rotate-6" />
            <svg viewBox="0 0 40 40" className="melayang absolute bottom-16 right-[6%] h-8 w-8 text-violet [--r:8deg]">
              <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-4 px-4 py-8 sm:px-6 md:grid-cols-[1fr_1.1fr] md:gap-16 md:py-24">
            <div>
              <h2 className={judul}>
                Manfaat belajar di <span className="gelombang">Lensa Baca</span>
              </h2>
              <p className="mt-2 max-w-md text-sm leading-snug text-muted md:mt-5 md:text-base md:text-lg">{manfaat.tagline}</p>
              <ChikoBicara nama="baca" className="mt-3 lg:hidden" ukuran="h-28">
                Sejak rajin membaca, Gabi jadi makin percaya diri!
              </ChikoBicara>
              <div className="relative mt-8 hidden items-end gap-3 lg:flex">
                <div className="absolute left-0 top-4 w-72">
                  <Balon arah="kanan">Sejak rajin membaca, Gabi jadi makin percaya diri!</Balon>
                </div>
                <Balok huruf="B" warna="bg-pink text-violet" className="h-16 w-16 -rotate-6 text-4xl" />
                <Balok huruf="A" warna="bg-mint text-ink" className="h-20 w-20 rotate-3 text-5xl" />
                <Balok huruf="C" warna="bg-lemon text-ink" className="h-16 w-16 -rotate-3 text-4xl" />
                <Balok huruf="A" warna="bg-violet text-white" className="h-20 w-20 rotate-6 text-5xl" />
                <Maskot nama="baca" className="-mb-2 ml-3 h-56" />
              </div>
            </div>
            <ul className="space-y-2 md:space-y-3.5">
              {manfaat.item.map((m, i) => (
                <li
                  key={m}
                  className={`lapis flex items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-sm font-medium [--edge:#bba8f2] md:rounded-card md:gap-4 md:px-5 md:py-4 md:text-lg ${i % 2 === 0 ? "md:-rotate-[0.6deg]" : "md:rotate-[0.6deg]"}`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-base font-bold text-ink md:h-11 md:w-11 md:text-xl ${warnaLangkah[i % warnaLangkah.length]}`}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  {m}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Rapot digital untuk orang tua (fitur sistem, bukan data lembaga) */}
        <section id="rapot-digital" className="scroll-mt-24 px-3 pb-6 sm:px-6 md:pb-16">
          <div className="lapis mx-auto grid max-w-6xl gap-5 rounded-card bg-lilac p-6 [--edge:#bba8f2] md:p-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
            <div>
              <p className="text-sm font-bold text-violet">Untuk orang tua siswa</p>
              <h2 className="mt-1 font-display text-2xl font-bold leading-tight sm:text-4xl">Pantau perkembangan anak lewat rapot digital</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted md:text-base">
                Setiap periode belajar, guru menilai kemampuan calistung anak. Ayah dan Bunda bisa membuka rapotnya dari HP, melihat
                grafik perkembangan, membaca catatan guru, dan mengunduh rapot atau sertifikat kelulusan dalam bentuk PDF.
              </p>
              <Link
                href="/masuk"
                className="chunky mt-5 inline-flex min-h-11 items-center rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark"
              >
                Masuk akun orang tua
              </Link>
              <p className="mt-2 text-xs text-muted">Akun dibuat oleh admin dan dikirim lewat WhatsApp saat anak mulai belajar.</p>
            </div>
            <div>
              <ChikoBicara nama="catat" className="justify-center!" ukuran="-mb-3 h-36 md:h-56">
                Psst, rapot Gabi bisa dibuka dari HP Ayah Bunda, lho!
              </ChikoBicara>
            <ul className="grid grid-cols-2 gap-2 text-sm font-bold text-ink sm:gap-3">
              {["Rapot tiap periode", "Grafik perkembangan", "Catatan guru", "Unduh PDF & sertifikat"].map((t, i) => (
                <li key={t} className={`flex items-center justify-center rounded-2xl px-3 py-4 text-center ${["bg-mint", "bg-lemon", "bg-pink", "bg-white"][i]}`}>
                  {t}
                </li>
              ))}
            </ul>
            </div>
          </div>
        </section>

        {/* Galeri */}
        <section id="galeri" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Dekor jenis="tas" className="left-[3%] bottom-16 -rotate-6" />
            <Dekor jenis="pensil" className="bottom-8 right-[3%] -rotate-[24deg]" />
            <Bintang className="melayang absolute left-[8%] top-14 h-8 w-8 max-md:hidden text-violet [--r:8deg]" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>
                Suasana <span className="gelombang">belajar</span>
              </h2>
              <ChikoBicara nama="sambut" className="mt-3 lg:mt-0 lg:shrink-0" ukuran="-mb-3 h-28 md:-mb-8 md:h-48">
                Ini foto teman-teman Gabi waktu belajar. Kelihatan serunya, kan?
              </ChikoBicara>
            </div>
            <GeserSamping
              as="ul"
              label="Foto suasana belajar"
              jumlah={konten.galeri.length}
              className="-mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-3 [scrollbar-width:none] md:mx-0 md:mt-12 md:flex-wrap md:justify-center md:gap-x-5 md:gap-y-9 md:overflow-visible md:px-0 md:pb-0 [&::-webkit-scrollbar]:hidden"
            >
              {konten.galeri.map((g, i) => {
                const miring = ["-rotate-2", "rotate-1", "rotate-2", "-rotate-1"][i % 4];
                const selotip = ["bg-lemon/85", "bg-pink/90", "bg-mint/90", "bg-lilac"][i % 4];
                return (
                  <li
                    key={g.id}
                    className={`group relative w-[46%] shrink-0 snap-center sm:w-[40%] md:w-[calc(25%-0.95rem)] md:shrink md:snap-align-none ${miring} transition-transform duration-200 hover:z-10 hover:rotate-0 hover:scale-[1.03]`}
                  >
                    <span
                      className={`absolute -top-3 left-1/2 z-10 h-6 w-20 -translate-x-1/2 -rotate-3 rounded-[3px] shadow-sm ${selotip}`}
                      aria-hidden
                    />
                    <figure className="rounded-[22px] bg-white p-2.5 pb-3 shadow-[0_6px_0_0_#bba8f2,0_20px_30px_-16px_rgb(43_35_80/0.4)]">
                      <div className="relative aspect-[4/5] overflow-hidden rounded-[16px] bg-lilac">
                        <Image
                          src={g.src}
                          alt={g.keterangan}
                          fill
                          sizes="(min-width: 768px) 25vw, 50vw"
                          className="object-cover"
                        />
                      </div>
                      <figcaption className="mt-2 px-1 font-display text-sm font-bold leading-tight text-ink md:mt-3 md:text-lg">{g.keterangan}</figcaption>
                    </figure>
                  </li>
                );
              })}
            </GeserSamping>
          </div>
        </section>

        {/* Profil Guru (slide) */}
        <GuruSlider
          guru={konten.guru}
          dekorasi={
            <>
              <PastelBackdrop variant="kertas" />
              <Dekor jenis="buku" className="left-[3%] top-16 -rotate-6" />
              <Dekor jenis="penghapus" className="right-[4%] top-28 rotate-12" />
            </>
          }
        />

        {/* Pendaftaran */}
        <section id="daftar" className="scroll-mt-24 px-3 pb-6 pt-32 sm:px-6 md:pb-16 md:pt-40">
          <div className="on-violet lapis relative mx-auto max-w-6xl rounded-2xl bg-violet px-5 py-7 text-white [--edge:#3b2594] sm:px-10 md:rounded-card md:py-14">
            <ChikoBicara nama="jalan" className="absolute bottom-full left-3 right-4 -mb-1.5 md:right-14" ukuran="h-28 md:h-48">
              Mau belajar bareng Gabi? Cuma {alurDaftar.length} langkah, kok!
            </ChikoBicara>
            <h2 className="font-display text-2xl font-bold sm:text-4xl">
              Cara <span className="gelombang">mendaftar</span>
            </h2>
            <ol className="relative mt-5 grid gap-4 md:mt-12 md:grid-cols-4 md:gap-7">
              {alurDaftar.map((l, i) => {
                const keBawah = i % 2 === 0;
                return (
                  <li key={l.judul} className="relative flex items-start gap-3 md:block md:even:translate-y-4">
                    {/* Tali penghubung melengkung antar nomor 1 sampai 4 di layar desktop */}
                    {i < alurDaftar.length - 1 && (
                      <svg
                        viewBox={keBawah ? "0 0 100 32" : "0 0 100 40"}
                        preserveAspectRatio="none"
                        aria-hidden
                        className={`pointer-events-none absolute left-7 hidden w-[calc(100%+1.75rem)] md:block ${
                          keBawah ? "top-5 h-8" : "top-0 h-10"
                        }`}
                      >
                        <path
                          d={keBawah ? "M 0 8 C 38 0, 62 28, 100 24" : "M 0 28 C 38 36, 62 4, 100 12"}
                          fill="none"
                          stroke="#ffe66d"
                          strokeOpacity="0.65"
                          strokeWidth="2.5"
                          strokeDasharray="6 6"
                          strokeLinecap="round"
                          vectorEffect="non-scaling-stroke"
                        />
                      </svg>
                    )}

                    <span
                      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-lemon font-display text-xl font-bold leading-none text-ink md:h-14 md:w-14 md:text-3xl ${
                        keBawah ? "-rotate-6" : "rotate-6"
                      }`}
                      aria-hidden
                    >
                      {i + 1}
                    </span>
                    <div className="relative z-10">
                      <h3 className="text-base font-bold leading-tight md:mt-4 md:text-lg">{l.judul}</h3>
                      <p className="mt-0.5 text-sm leading-snug text-white/90 md:mt-1.5 md:text-base md:leading-relaxed">
                        {l.teks}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 flex flex-col items-start gap-4 md:mt-14 md:border-t md:border-white/20 md:pt-8 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
              <p className="text-sm leading-relaxed text-white/90 md:text-base lg:max-w-md">
                Pendaftaran online adalah jalur tambahan. Daftar langsung di lokasi tetap dilayani.
              </p>
              <div className="flex w-full flex-wrap gap-3 md:w-auto md:flex-nowrap md:gap-3.5 [&>a]:flex-1 sm:[&>a]:flex-none">
                <Link href="/daftar" className={`${tombolTerang} whitespace-nowrap px-6`}>
                  Isi formulir pendaftaran
                </Link>
                <Link
                  href="/cek-status"
                  className="chunky inline-flex items-center justify-center whitespace-nowrap rounded-full bg-white px-6 py-3 font-bold text-violet [--edge:#bba8f2] hover:bg-lilac"
                >
                  Cek status
                </Link>
                <a
                  href="#slot"
                  className="chunky inline-flex items-center justify-center whitespace-nowrap rounded-full bg-white px-6 py-3 font-bold text-violet [--edge:#bba8f2] hover:bg-lilac"
                >
                  Pilih sesi
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="tanya" className="scroll-mt-24">
          <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
            <div className="mx-auto max-w-3xl lg:flex lg:items-end lg:justify-between lg:gap-8">
              <h2 className={`${judul} lg:mb-4`}>Pertanyaan orang tua</h2>
              <ChikoBicara nama="gemas" className="mt-3 lg:mt-0 lg:shrink-0" ukuran="h-28 md:h-40">
                Ayah Bunda masih penasaran? Gabi bantu jawab, ya!
              </ChikoBicara>
            </div>
            <div className="mt-4 md:mt-6">
              <FaqTabs kelompok={tanyaKelompokDengan(teksBiaya)} />
            </div>
          </div>
        </section>

        {/* Testimoni orang tua (hanya tampil bila ada yang tayang dan berizin) */}
        <TestimoniSection testimoni={konten.testimoni} />

        {/* Berita & Update */}
        {beritaBeranda.length > 0 && (
          <section id="berita" className="relative scroll-mt-24 overflow-hidden">
            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 md:py-20">
              <div className="lg:flex lg:items-end lg:justify-between lg:gap-8">
                <h2 className={`${judul} lg:mb-4`}>Berita &amp; Update</h2>
                <ChikoBicara nama="ajak" className="mt-3 lg:mt-0 lg:shrink-0" ukuran="-mb-5 h-28 md:-mb-10 md:h-48">
                  Ada kabar baru di Lensa Baca! Sini, Gabi ceritain.
                </ChikoBicara>
              </div>

              {/* Mobile: kartu ringkas digeser menyamping. Tablet/desktop: grid. */}
              <GeserSamping
                label="Berita"
                jumlah={beritaBeranda.length}
                className="-mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none] md:mx-0 md:mt-10 md:grid md:grid-cols-2 md:gap-6 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden [&>*]:w-[70%] [&>*]:shrink-0 [&>*]:snap-start sm:[&>*]:w-[45%] md:[&>*]:w-auto"
              >
                {beritaBeranda.map((item) => (
                  <KartuBerita key={item.id} berita={item} />
                ))}
              </GeserSamping>

              <div className="mt-5 text-center md:mt-10">
                <Link href="/berita" className={tombolTerang}>
                  Lihat semua berita
                </Link>
              </div>
            </div>
          </section>
        )}

        {/* Ajakan penutup */}
        <section className="px-3 pb-8 sm:px-6 md:pb-16">
          <div className="lapis relative mx-auto max-w-5xl overflow-hidden rounded-2xl bg-lemon px-5 py-6 text-center md:rounded-card md:px-6 md:py-10 [--edge:#cfa91c] sm:py-12">
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <Bintang className="melayang absolute right-[22%] top-6 hidden h-8 w-8 text-violet md:block [--r:12deg]" />
              <Dekor jenis="buku" className="left-[22%] top-7 -rotate-6" />
              <Dekor jenis="pensil" className="bottom-6 right-[24%] rotate-[28deg]" />
              <Maskot nama="sorak" className="absolute -bottom-6 left-[5%] h-60 max-lg:hidden" />
              <Balok huruf="7" warna="bg-violet text-white" className="absolute right-[6%] top-1/2 hidden h-16 w-16 -translate-y-1/2 rotate-12 text-4xl lg:flex" />
            </div>

            <div className="relative mx-auto flex max-w-xl flex-col items-center gap-2.5 md:gap-4">
              <span className="rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-violet">{biaya.kuota}</span>
              <h2 className="text-balance font-display text-2xl font-bold leading-tight text-ink sm:text-4xl">
                Gabi tunggu di <span className="gelombang">Lensa Baca</span>, ya!
              </h2>
              <Maskot nama="sorak" className="order-first h-28 lg:hidden" />
              <p className="text-sm leading-snug text-ink/80 md:text-lg">Pilih sesi yang masih kosong, lalu daftar.</p>
              <a href="#slot" className={`${tombolUtama} mt-1`}>
                Cek slot kosong
              </a>
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section id="kontak" className="scroll-mt-24 bg-lilac-soft">
          <div className="mx-auto grid max-w-6xl items-stretch gap-4 px-4 py-8 sm:px-6 md:grid-cols-2 md:gap-14 md:py-20">
            <div>
              <h2 className={judul}>Kontak</h2>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 md:mt-8 md:block md:space-y-6">
                <div className="col-span-2">
                  <dt className="text-sm font-medium text-muted">Alamat</dt>
                  <dd className="mt-0.5 text-sm md:mt-1 md:text-lg">{kontak.alamat}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted">Jam buka</dt>
                  <dd className="mt-1 text-base md:text-lg">{kontak.jam}</dd>
                </div>
                <div>
                  <dt className="sr-only">WhatsApp, Instagram, dan Google Maps</dt>
                  <dd>
                    <SosialIkonBar
                      waHref={waLink}
                      igHref={kontak.instagram.url}
                      igHandle={kontak.instagram.handle}
                      mapsHref={kontak.mapsUrl}
                      ukuran="kontak"
                    />
                  </dd>
                </div>
              </dl>
            </div>
            <div className="min-h-56 overflow-hidden rounded-card bg-white shadow-card md:min-h-80">
              <iframe
                src={kontak.mapsEmbed}
                title="Peta lokasi Lensa Baca di Google Maps"
                className="h-full min-h-56 w-full border-0 md:min-h-80"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>
        </SlotProvider>
      </main>

      <footer className="on-violet bg-ink pb-20 text-white/80 md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1.3fr] md:gap-12 md:py-16">
          <div>
            <a href="#" className="inline-flex" aria-label={`${lembaga.nama}, ke atas`}>
              <LogoTulisan className="h-16" />
            </a>
            <p className="mt-5 max-w-xs leading-relaxed">{lembaga.deskripsi}</p>
          </div>

          <nav aria-label="Jelajahi" className="hidden md:block">
            <p className="font-display text-lg font-bold text-white">Jelajahi</p>
            <ul className="mt-4 space-y-3">
              {[...nav, { href: "#tanya", label: "Tanya jawab" }].map((n) => (
                <li key={n.href}>
                  {n.href.startsWith("/") ? (
                    <Link href={n.href} className="transition-colors duration-150 hover:text-lemon">
                      {n.label}
                    </Link>
                  ) : (
                    <a href={n.href} className="transition-colors duration-150 hover:text-lemon">
                      {n.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Kelas" className="hidden md:block">
            <p className="font-display text-lg font-bold text-white">Kelas</p>
            <ul className="mt-4 space-y-3">
              {program.map((p) => (
                <li key={p.nama}>
                  <a href="#program" className="transition-colors duration-150 hover:text-lemon">
                    {p.nama}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="font-display text-lg font-bold text-white">Kontak</p>
            <ul className="mt-4 space-y-3">
              <li>{kontak.alamat}</li>
              <li>{kontak.jam}</li>
              <li className="pt-1">
                <SosialIkonBar
                  waHref={waLink}
                  igHref={kontak.instagram.url}
                  igHandle={kontak.instagram.handle}
                  ukuran="footer"
                />
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-white/65 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              © <Tahun /> {lembaga.namaLengkap}
            </p>
          </div>
        </div>
      </footer>
    </>
  );
}
