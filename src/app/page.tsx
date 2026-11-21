import Image from "next/image";
import Link from "next/link";
import FaqTabs from "@/components/FaqTabs";
import SlotBoard from "@/components/SlotBoard";
import { formatRupiah, teksSpp } from "@/lib/konten";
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
  { href: "#daftar", label: "Pendaftaran" },
  { href: "#kontak", label: "Kontak" },
];

const tombolUtama =
  "chunky inline-flex items-center justify-center rounded-full bg-violet px-7 py-3 font-bold text-white [--edge:#3b2594] hover:bg-violet-dark";
const tombolSekunder =
  "chunky inline-flex items-center justify-center rounded-full bg-pink px-7 py-3 font-bold text-ink [--edge:#e08db3] hover:bg-lemon";
const tombolTerang =
  "chunky inline-flex items-center justify-center rounded-full bg-lemon px-7 py-3 font-bold text-ink [--edge:#cfa91c] hover:bg-paper";

const judul = "font-display text-4xl font-bold leading-[1.05] text-ink sm:text-5xl";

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
          <Bintang className="h-5 w-5 text-lemon" />
        </li>
      ))}
    </ul>
  );
  return (
    <div className="pita-wadah relative z-10 overflow-hidden py-6">
      <div className="-rotate-1 scale-x-[1.03] bg-violet py-3.5 text-white shadow-[0_6px_0_0_#3b2594]">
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

function Logo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <circle cx="13" cy="13" r="9" fill="var(--lemon)" stroke="currentColor" strokeWidth="3" />
      <line x1="20" y1="20" x2="28" y2="28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="13" cy="13" r="3" fill="currentColor" />
    </svg>
  );
}

function IlustrasiLensa() {
  const baris = [
    "a i u e o  b c d f g",
    "h j k l m  n p r s t",
    "ba bi bu be bo  ca ci",
    "da di du de do  fa fi",
    "ka ki ku ke ko  la li",
    "ma mi mu me mo  na ni",
  ];
  return (
    <svg
      viewBox="0 0 520 480"
      className="h-auto w-full"
      role="img"
      aria-label="Kaca pembesar memperbesar kata baca di atas halaman latihan huruf, dikelilingi balok huruf"
    >
      {/* Bentuk datar di belakang */}
      <circle cx="270" cy="240" r="230" fill="var(--lilac)" />
      <circle cx="58" cy="96" r="22" fill="var(--pink)" />
      <circle cx="486" cy="420" r="16" fill="var(--mint)" />
      <path
        d="M20 430 q12 -16 24 0 t24 0 t24 0 t24 0"
        fill="none"
        stroke="var(--lemon)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Kertas kedua di belakang, memberi kesan bertumpuk */}
      <g transform="rotate(7 250 260)">
        <rect x="74" y="92" width="360" height="330" rx="38" fill="#fff" opacity="0.9" />
      </g>

      {/* Halaman latihan */}
      <g transform="rotate(-3 230 250)">
        <rect x="60" y="76" width="370" height="340" rx="40" fill="var(--lemon)" />
        {baris.map((t, i) => (
          <text key={t} x="88" y={128 + i * 46} fontSize="22" letterSpacing="3" fill="rgba(43,35,80,0.28)" style={fontSvg}>
            {t}
          </text>
        ))}
      </g>

      {/* Balok huruf */}
      <g transform="translate(402 36) rotate(9)">
        <rect width="84" height="84" rx="20" fill="var(--pink)" />
        <text x="42" y="62" textAnchor="middle" fontSize="58" fontWeight="700" fill="var(--violet)" style={fontSvg}>
          A
        </text>
      </g>
      <g transform="translate(14 292) rotate(-10)">
        <rect width="76" height="76" rx="18" fill="var(--mint)" />
        <text x="38" y="56" textAnchor="middle" fontSize="48" fontWeight="700" fill="var(--ink)" style={fontSvg}>
          7
        </text>
      </g>
      <g transform="translate(430 150) rotate(6)">
        <rect width="70" height="70" rx="18" fill="var(--violet)" />
        <text x="35" y="52" textAnchor="middle" fontSize="44" fontWeight="700" fill="#fff" style={fontSvg}>
          b
        </text>
      </g>

      {/* Kaca pembesar */}
      <line x1="372" y1="338" x2="452" y2="418" stroke="var(--violet)" strokeWidth="30" strokeLinecap="round" />
      <circle cx="270" cy="228" r="140" fill="var(--paper)" stroke="var(--violet)" strokeWidth="16" />
      <text x="270" y="262" textAnchor="middle" fontSize="118" fontWeight="700" fill="var(--violet)" style={fontSvg}>
        baca
      </text>
      <path
        d="M168 292 q10 -12 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0"
        fill="none"
        stroke="var(--pink)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text x="270" y="172" textAnchor="middle" fontSize="22" letterSpacing="6" fill="var(--muted)" style={fontSvg}>
        ba · ca
      </text>
    </svg>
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
  const waLink = `https://wa.me/${kontak.whatsapp}`;

  return (
    <>
      <header className="sticky top-3 z-30 px-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 rounded-full bg-lilac py-2 pl-5 pr-2 shadow-card">
          <a href="#" className="goyang flex items-center gap-2 text-violet" aria-label={`${lembaga.nama}, ke atas`}>
            <Logo className="h-8 w-8" />
            <span className="whitespace-nowrap font-display text-[22px] font-bold leading-none">{lembaga.nama}</span>
          </a>

          <nav className="hidden items-center gap-1 text-sm font-medium text-muted md:flex" aria-label="Utama">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="rounded-full px-3.5 py-2 transition-colors duration-150 hover:bg-lemon hover:text-ink"
              >
                {n.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <a href="#slot" className={`${tombolUtama} min-h-11 whitespace-nowrap px-4 py-2 text-sm sm:px-5`}>
              Cek slot
            </a>
            <details className="group relative md:hidden">
              <summary
                className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full bg-paper"
                aria-label="Buka menu"
              >
                <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
                  <path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                </svg>
              </summary>
              <nav className="absolute right-0 mt-3 w-56 rounded-panel bg-paper p-2 shadow-card" aria-label="Menu seluler">
                {nav.map((n) => (
                  <a key={n.href} href={n.href} className="block rounded-full px-4 py-3 font-medium hover:bg-lemon">
                    {n.label}
                  </a>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>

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
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-14 pt-12 sm:px-6 md:grid-cols-[1.05fr_0.95fr] md:pb-16 md:pt-20">
          <div>
            <h1 className="font-display text-5xl font-bold leading-[1.02] text-violet [text-shadow:0_4px_0_#d9ccff] sm:text-6xl lg:text-7xl">
              Dari belum kenal huruf sampai <span className="gelombang">lancar membaca</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">{lembaga.deskripsi}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="#slot" className={tombolUtama}>
                Cek slot kosong
              </a>
              <a href="#program" className={tombolSekunder}>
                Lihat kelas
              </a>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 font-medium text-muted">
              <li>
                <span className="font-display text-2xl font-bold text-ink">{lembaga.statistik[0].angka}</span> siswa
              </li>
              <li>
                <span className="font-display text-2xl font-bold text-ink">{lembaga.statistik[1].angka}</span> pengajar
              </li>
              <li>
                <span className="font-display text-2xl font-bold text-ink">{lembaga.statistik[2].angka}</span> anak maks. per sesi
              </li>
            </ul>
          </div>

          <div className="relative mx-auto w-full max-w-md md:max-w-none">
            <IlustrasiLensa />
            <HeroSlotCard />
          </div>
          </div>
        </section>

        <Pita bonus={konten.bonus} />

        {/* Slot */}
        <section id="slot" className="titik on-violet relative scroll-mt-24 bg-ink text-white">
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <Bintang className="melayang absolute right-[5%] top-10 h-9 w-9 text-lemon [--r:10deg]" />
            <svg viewBox="0 0 40 40" className="melayang absolute bottom-10 left-[4%] hidden h-8 w-8 text-pink [--r:-8deg] md:block">
              <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
          <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.6fr] lg:gap-14">
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className={`${judul} text-white`}>Slot kosong per sesi</h2>
              <ul className="mt-6 space-y-4 text-lg leading-relaxed text-white/80">
                <li>Setiap sesi hanya menerima anak sebanyak kapasitasnya, supaya pengajar bisa mendampingi satu per satu.</li>
                <li>Sesi yang penuh tetap bisa dipilih dan masuk daftar tunggu.</li>
              </ul>
              <p className="mt-6 rounded-panel bg-white/10 px-4 py-3 text-sm leading-relaxed text-white/90">
                {biaya.kuota}. Ketersediaan bersifat perkiraan, kursi dikonfirmasi admin.
                <span className="mt-1 block font-bold text-lemon">
                  <DiperbaruiText />
                </span>
              </p>
              <div className="mt-7 flex gap-6 text-sm font-medium text-white">
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-violet bg-violet ring-2 ring-white/70" aria-hidden />
                  Terisi
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 rounded-full border-2 border-ink bg-lemon ring-2 ring-white/70" aria-hidden />
                  Kosong
                </span>
              </div>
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
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={judul}>Tiga kemampuan dasar</h2>
            <div className="mt-12 grid gap-8 md:grid-cols-3">
              {aspek.map((a, i) => {
                const k = kartuKemampuan[i % kartuKemampuan.length];
                return (
                  <article key={a.judul} className={`kartu-miring lapis rounded-card p-7 ${k.edge} ${k.latar} ${k.miring}`}>
                    <div className={`flex h-28 items-center font-display text-7xl font-bold ${k.huruf}`} aria-hidden>
                      {a.contoh}
                    </div>
                    <h3 className="mt-4 text-xl font-bold">{a.judul}</h3>
                    <p className="mt-1.5 leading-relaxed text-muted">{a.teks}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Kelas */}
        <section id="program" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Bintang className="melayang absolute right-[12%] top-14 h-9 w-9 text-lemon [--r:10deg]" />
            <Dekor jenis="pensil" className="right-[4%] top-24 rotate-[24deg]" />
            <Dekor jenis="penghapus" className="left-[3%] bottom-20 -rotate-12" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={judul}>Kelas</h2>
            <ul className="mt-10">
              {program.map((p) => {
                const tile = "rounded-panel p-4";
                const label = "text-sm font-medium text-muted";
                const nilai = "mt-1 font-display text-2xl font-bold leading-tight text-ink";
                return (
                  <li
                    key={p.nama}
                    className="kartu-miring lapis grid items-center gap-8 rounded-card bg-white p-7 [--edge:#bba8f2] md:grid-cols-[1fr_1.2fr] md:gap-12 md:p-10"
                  >
                    <div>
                      <span className="mb-3 inline-block -rotate-3 rounded-full bg-lemon px-4 py-2 text-base font-bold leading-none">
                        {p.usia}
                      </span>
                      <h3 className="font-display text-3xl font-bold leading-tight sm:text-4xl">{p.nama}</h3>
                      <p className="mt-3 text-lg leading-relaxed text-muted">{p.ringkas}</p>
                    </div>
                    <dl className="grid grid-cols-2 gap-4">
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
                        <dd className="mt-1 font-display text-xl font-bold leading-snug text-ink"><JamSesiText />
                        </dd>
                      </div>
                      <SisaSlotTile className={tile} labelClass={label} nilaiClass={nilai} />
                    </dl>
                  </li>
                );
              })}
            </ul>

            <div className="on-violet lapis relative mt-8 overflow-hidden rounded-card bg-violet p-7 text-white [--edge:#3b2594] md:p-10">
              <div className="pointer-events-none absolute inset-0" aria-hidden>
              </div>
              <dl className="relative grid gap-4 sm:grid-cols-3">
                {[
                  { l: "SPP", v: teksBiaya.spp },
                  { l: "Biaya pendaftaran", v: teksBiaya.pendaftaran },
                  { l: "Usia", v: biaya.usia.replace(/\.$/, "") },
                ].map((x) => (
                  <div key={x.l} className="rounded-panel bg-white/12 p-5">
                    <dt className="text-sm font-medium text-white/80">{x.l}</dt>
                    <dd className="mt-1 font-display text-3xl font-bold leading-tight">{x.v}</dd>
                  </div>
                ))}
              </dl>
              {konten.biaya.sppCatatan && (
                <p className="relative mt-5 inline-block rounded-full bg-lemon px-4 py-2 text-sm font-bold text-ink">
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
            <svg viewBox="0 0 40 40" className="melayang absolute left-[6%] top-20 hidden h-7 w-7 text-violet [--r:8deg] md:block"><path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" /></svg>
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={judul}>Begini anak belajar di sini</h2>
            <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {alurBelajar.map((l, i) => (
                <li key={l.judul} className="lapis rounded-card bg-white p-6 [--edge:#bba8f2]">
                  <span
                    className={`flex h-12 w-12 items-center justify-center rounded-full font-display text-2xl font-bold leading-none text-ink ${warnaLangkah[i % warnaLangkah.length]}`}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-xl font-bold">{l.judul}</h3>
                  <p className="mt-1.5 leading-relaxed text-muted">{l.teks}</p>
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
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={judul}>Fasilitas dan bonus</h2>
            <div className="mt-12 grid items-start gap-8 md:grid-cols-2">
              <div className="lapis rounded-card bg-white p-7 [--edge:#bba8f2]">
                <h3 className="font-display text-2xl font-bold">Fasilitas</h3>
                <ul className="mt-5 space-y-4">
                  {konten.fasilitas.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-lg leading-snug">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint" aria-hidden>
                        <svg viewBox="0 0 20 20" className="h-4 w-4 text-ok">
                          <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="on-violet kartu-miring lapis rounded-card bg-violet p-7 text-white [--edge:#3b2594] md:rotate-1">
                <h3 className="font-display text-2xl font-bold">Gratis untuk murid Lensa Baca</h3>
                <ul className="mt-5 space-y-3">
                  {konten.bonus.map((b) => (
                    <li key={b} className="flex items-center gap-3 rounded-panel bg-white/12 px-4 py-3 text-lg font-medium">
                      <span className="rounded-full bg-lemon px-3 py-1 text-sm font-bold leading-none text-ink">Gratis</span>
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
            <Bintang className="melayang absolute left-[46%] top-12 h-9 w-9 text-lemon [--r:-8deg]" />
            <Dekor jenis="buku" className="left-[3%] top-20 -rotate-6" />
            <Dekor jenis="tas" className="right-[4%] bottom-14 rotate-6" />
            <svg viewBox="0 0 40 40" className="melayang absolute bottom-16 right-[6%] h-8 w-8 text-violet [--r:8deg]">
              <path d="M20 4v32M4 20h32" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            </svg>
          </div>
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-24 sm:px-6 md:grid-cols-[1fr_1.1fr] md:gap-16">
            <div>
              <h2 className={judul}>
                Manfaat belajar di <span className="gelombang">Lensa Baca</span>
              </h2>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">{manfaat.tagline}</p>
              <div className="mt-10 flex items-end gap-3" aria-hidden>
                <Balok huruf="B" warna="bg-pink text-violet" className="h-16 w-16 -rotate-6 text-4xl" />
                <Balok huruf="A" warna="bg-mint text-ink" className="h-20 w-20 rotate-3 text-5xl" />
                <Balok huruf="C" warna="bg-lemon text-ink" className="h-16 w-16 -rotate-3 text-4xl" />
                <Balok huruf="A" warna="bg-violet text-white" className="h-20 w-20 rotate-6 text-5xl" />
              </div>
            </div>
            <ul className="space-y-3.5">
              {manfaat.item.map((m, i) => (
                <li
                  key={m}
                  className={`lapis flex items-center gap-4 rounded-card bg-white px-5 py-4 text-lg font-medium [--edge:#bba8f2] ${i % 2 === 0 ? "md:-rotate-[0.6deg]" : "md:rotate-[0.6deg]"}`}
                >
                  <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-xl font-bold text-ink ${warnaLangkah[i % warnaLangkah.length]}`}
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

        {/* Galeri */}
        <section id="galeri" className="relative scroll-mt-24 overflow-hidden bg-lilac-soft">
          <div className="pointer-events-none absolute inset-0" aria-hidden>
            <Dekor jenis="tas" className="left-[3%] bottom-16 -rotate-6" />
            <Dekor jenis="pensil" className="bottom-8 right-[3%] -rotate-[24deg]" />
            <Bintang className="melayang absolute left-[8%] top-14 h-8 w-8 text-violet [--r:8deg]" />
          </div>
          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className={judul}>
                Suasana <span className="gelombang">belajar</span>
              </h2>
              <p className="max-w-sm text-lg leading-relaxed text-muted">
                Sekilas keseruan anak-anak belajar membaca, menulis, dan berhitung bersama pengajar di Lensa Baca.
              </p>
            </div>
            <ul className="mt-12 flex flex-wrap justify-center gap-x-5 gap-y-9">
              {konten.galeri.map((g, i) => {
                const miring = ["-rotate-2", "rotate-1", "rotate-2", "-rotate-1"][i % 4];
                const selotip = ["bg-lemon/85", "bg-pink/90", "bg-mint/90", "bg-lilac"][i % 4];
                return (
                  <li
                    key={g.id}
                    className={`group relative w-[calc(50%-0.625rem)] md:w-[calc(25%-0.95rem)] ${miring} transition-transform duration-200 hover:z-10 hover:rotate-0 hover:scale-[1.03]`}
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
                      <figcaption className="mt-3 px-1 font-display text-lg font-bold leading-tight text-ink">{g.keterangan}</figcaption>
                    </figure>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>

        {/* Pendaftaran */}
        <section id="daftar" className="scroll-mt-24 px-3 py-16 sm:px-6">
          <div className="on-violet lapis mx-auto max-w-6xl rounded-card bg-violet px-6 py-14 text-white [--edge:#3b2594] sm:px-10">
            <h2 className="font-display text-3xl font-bold sm:text-4xl">
              Cara <span className="gelombang">mendaftar</span>
            </h2>
            <ol className="mt-12 grid gap-10 md:grid-cols-4 md:gap-8">
              {alurDaftar.map((l, i) => (
                <li key={l.judul} className="md:even:translate-y-4">
                  <span
                    className={`flex h-14 w-14 items-center justify-center rounded-full bg-lemon font-display text-3xl font-bold leading-none text-ink ${i % 2 === 0 ? "-rotate-6" : "rotate-6"}`}
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold">{l.judul}</h3>
                  <p className="mt-1.5 leading-relaxed">{l.teks}</p>
                </li>
              ))}
            </ol>
            <div className="mt-16 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-xl">
                Pendaftaran online adalah jalur tambahan. Daftar langsung di lokasi tetap dilayani.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link href="/daftar" className={tombolTerang}>
                  Isi formulir pendaftaran
                </Link>
                <a href="#slot" className="chunky inline-flex items-center justify-center rounded-full bg-white px-7 py-3 font-bold text-violet [--edge:#bba8f2] hover:bg-lilac">
                  Pilih sesi
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="tanya" className="scroll-mt-24">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <h2 className={`${judul} text-center`}>Pertanyaan orang tua</h2>
            <div className="mt-10">
              <FaqTabs kelompok={tanyaKelompokDengan(teksBiaya)} />
            </div>
          </div>
        </section>

        {/* Ajakan penutup */}
        <section className="px-3 pb-16 sm:px-6">
          <div className="lapis relative mx-auto max-w-5xl overflow-hidden rounded-card bg-lemon px-6 py-10 text-center [--edge:#cfa91c] sm:py-12">
            <div className="pointer-events-none absolute inset-0" aria-hidden>
              <Bintang className="melayang absolute right-[22%] top-6 hidden h-8 w-8 text-violet md:block [--r:12deg]" />
              <Dekor jenis="buku" className="left-[22%] top-7 -rotate-6" />
              <Dekor jenis="pensil" className="bottom-6 right-[24%] rotate-[28deg]" />
              <Balok huruf="B" warna="bg-white text-violet" className="absolute left-[6%] top-1/2 hidden h-16 w-16 -translate-y-1/2 -rotate-12 text-4xl lg:flex" />
              <Balok huruf="7" warna="bg-violet text-white" className="absolute right-[6%] top-1/2 hidden h-16 w-16 -translate-y-1/2 rotate-12 text-4xl lg:flex" />
            </div>

            <div className="relative mx-auto flex max-w-xl flex-col items-center gap-4">
              <span className="rounded-full bg-white px-3.5 py-1.5 text-sm font-bold text-violet">{biaya.kuota}</span>
              <h2 className="text-balance font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
                Belajar ceria bersama <span className="gelombang">Lensa Baca</span>
              </h2>
              <p className="text-lg leading-relaxed text-ink/80">Pilih sesi yang masih kosong, lalu daftar.</p>
              <a href="#slot" className={`${tombolUtama} mt-1`}>
                Cek slot kosong
              </a>
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section id="kontak" className="scroll-mt-24 bg-lilac-soft">
          <div className="mx-auto grid max-w-6xl items-stretch gap-10 px-4 py-20 sm:px-6 md:grid-cols-2 md:gap-14">
            <div>
              <h2 className={judul}>Kontak</h2>
              <dl className="mt-8 space-y-6">
                <div>
                  <dt className="text-sm font-medium text-muted">Alamat</dt>
                  <dd className="mt-1 text-lg">{kontak.alamat}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted">Jam buka</dt>
                  <dd className="mt-1 text-lg">{kontak.jam}</dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted">Info lengkap</dt>
                  <dd className="mt-1 space-y-1 text-lg">
                    {kontak.hubungi.map((h) => (
                      <p key={h.nama}>
                        <a href={`https://wa.me/${h.whatsapp}`} className="underline decoration-violet/40 underline-offset-4 hover:decoration-violet">
                          {h.telepon}
                        </a>{" "}
                        <span className="text-muted">({h.nama})</span>
                      </p>
                    ))}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm font-medium text-muted">Instagram</dt>
                  <dd className="mt-1 text-lg">
                    <a href={kontak.instagram.url} className="underline decoration-violet/40 underline-offset-4 hover:decoration-violet">
                      {kontak.instagram.handle}
                    </a>
                  </dd>
                </div>
              </dl>
              <div className="mt-8 flex flex-wrap gap-4">
                <a href={waLink} className={tombolUtama}>
                  Chat WhatsApp
                </a>
                {kontak.mapsUrl && (
                  <a href={kontak.mapsUrl} className={tombolTerang}>
                    Buka di Google Maps
                  </a>
                )}
              </div>
            </div>
            <div className="min-h-80 overflow-hidden rounded-card bg-white shadow-card">
              <iframe
                src={kontak.mapsEmbed}
                title="Peta lokasi Lensa Baca di Google Maps"
                className="h-full min-h-80 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        </section>
        </SlotProvider>
      </main>

      <footer className="on-violet bg-ink text-white/80">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr_1.3fr]">
          <div>
            <a href="#" className="flex items-center gap-2 text-white" aria-label={`${lembaga.nama}, ke atas`}>
              <Logo className="h-9 w-9" />
              <span className="font-display text-2xl font-bold leading-none">{lembaga.nama}</span>
            </a>
            <p className="mt-5 max-w-xs leading-relaxed">{lembaga.deskripsi}</p>
          </div>

          <nav aria-label="Jelajahi">
            <p className="font-display text-lg font-bold text-white">Jelajahi</p>
            <ul className="mt-4 space-y-3">
              {[...nav, { href: "#tanya", label: "Tanya jawab" }].map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="transition-colors duration-150 hover:text-lemon">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Kelas">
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
              {kontak.hubungi.map((h) => (
                <li key={h.nama}>
                  <a href={`https://wa.me/${h.whatsapp}`} className="font-bold text-lemon underline underline-offset-4">
                    {h.telepon}
                  </a>{" "}
                  ({h.nama})
                </li>
              ))}
              <li>
                <a href={kontak.instagram.url} className="font-bold text-lemon underline underline-offset-4">
                  {kontak.instagram.handle}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/15">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-white/65 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>
              © <Tahun /> {lembaga.namaLengkap}
            </p>
            <p>Prototipe: sebagian besar isi masih data contoh.</p>
          </div>
        </div>
      </footer>
    </>
  );
}
