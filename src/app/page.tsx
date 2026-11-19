import { aspek, alurDaftar, isPlaceholder, kontak, lembaga, program } from "@/content/lembaga";

function Teks({ children, className = "" }: { children: string; className?: string }) {
  if (isPlaceholder(children)) {
    return (
      <span className={`rounded border border-dashed border-rose-300 bg-rose-50 px-1.5 text-sm text-rose-600 ${className}`}>
        {children}
      </span>
    );
  }
  return <span className={className}>{children}</span>;
}

async function Tahun() {
  "use cache";
  return <>{new Date().getFullYear()}</>;
}

const nav = [
  { href: "#tentang", label: "Tentang" },
  { href: "#program", label: "Program" },
  { href: "#pendaftaran", label: "Pendaftaran" },
  { href: "#kontak", label: "Kontak" },
];

export default function Home() {
  const waLink = kontak.whatsapp ? `https://wa.me/${kontak.whatsapp}` : null;

  return (
    <div className="bg-amber-50 text-stone-800">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-amber-100 bg-amber-50/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <a href="#" className="flex items-center gap-2 text-xl font-extrabold text-amber-700">
            <span aria-hidden>🔍</span> {lembaga.nama}
          </a>
          <nav className="hidden gap-6 text-sm font-medium text-stone-600 sm:flex">
            {nav.map((n) => (
              <a key={n.href} href={n.href} className="hover:text-amber-700">
                {n.label}
              </a>
            ))}
          </nav>
          <a
            href="#pendaftaran"
            className="rounded-full bg-amber-600 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-700"
          >
            Daftar
          </a>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-16 sm:py-24 md:grid-cols-2">
          <div>
            <p className="font-semibold text-amber-700">{lembaga.tagline}</p>
            <h1 className="mt-2 text-4xl font-extrabold leading-tight sm:text-5xl">
              Belajar calistung, dari belum bisa sampai lancar
            </h1>
            <p className="mt-4 text-lg text-stone-600">{lembaga.deskripsi}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#pendaftaran"
                className="rounded-full bg-amber-600 px-6 py-3 font-semibold text-white hover:bg-amber-700"
              >
                Daftarkan Anak
              </a>
              <a
                href="#program"
                className="rounded-full border-2 border-amber-600 px-6 py-3 font-semibold text-amber-700 hover:bg-amber-100"
              >
                Lihat Program
              </a>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3" aria-hidden>
            {["A", "B", "C", "1", "2", "3"].map((h, i) => (
              <div
                key={h}
                className={`flex aspect-square items-center justify-center rounded-3xl text-5xl font-extrabold text-white shadow-sm ${
                  ["bg-amber-500", "bg-sky-500", "bg-emerald-500", "bg-rose-400", "bg-violet-500", "bg-orange-500"][i]
                }`}
              >
                {h}
              </div>
            ))}
          </div>
        </section>

        {/* Tentang */}
        <section id="tentang" className="scroll-mt-20 bg-white px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold">Tentang {lembaga.namaLengkap}</h2>
            <p className="mt-4 max-w-3xl text-stone-600">
              {lembaga.namaLengkap} didirikan dan dikelola oleh {lembaga.pendiri}.{" "}
              <Teks>{lembaga.sejarah}</Teks>
            </p>
            <p className="mt-3 max-w-3xl text-stone-600">
              <Teks>{lembaga.visiMisi}</Teks>
            </p>
            <div className="mt-8 flex gap-4">
              {lembaga.statistik.map((s) => (
                <div key={s.label} className="rounded-2xl bg-amber-100 px-6 py-4 text-center">
                  <div className="text-3xl font-extrabold text-amber-700">{s.angka}</div>
                  <div className="text-sm text-stone-600">{s.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-10 grid gap-5 sm:grid-cols-3">
              {aspek.map((a) => (
                <div key={a.judul} className="rounded-2xl border border-amber-100 bg-amber-50 p-6">
                  <div className="text-3xl" aria-hidden>{a.ikon}</div>
                  <h3 className="mt-3 text-lg font-bold">{a.judul}</h3>
                  <p className="mt-1 text-stone-600">{a.teks}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Program */}
        <section id="program" className="scroll-mt-20 px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold">Program</h2>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {program.map((p, i) => (
                <div key={i} className="rounded-2xl bg-white p-6 shadow-sm">
                  <h3 className="text-lg font-bold text-amber-700">
                    <Teks>{p.nama}</Teks>
                  </h3>
                  <dl className="mt-3 space-y-2 text-sm">
                    {[
                      ["Untuk", p.sasaran],
                      ["Format", p.format],
                      ["Jadwal", p.jadwal],
                    ].map(([k, v]) => (
                      <div key={k} className="flex gap-2">
                        <dt className="w-16 shrink-0 font-semibold text-stone-500">{k}</dt>
                        <dd><Teks>{v}</Teks></dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pendaftaran */}
        <section id="pendaftaran" className="scroll-mt-20 bg-amber-100 px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold">Cara Mendaftar</h2>
            <p className="mt-2 text-stone-600">Daftar dari rumah, tanpa perlu datang ke lokasi.</p>
            <ol className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {alurDaftar.map((l, i) => (
                <li key={l.judul} className="rounded-2xl bg-white p-6">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-600 font-bold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-3 font-bold">{l.judul}</h3>
                  <p className="mt-1 text-sm text-stone-600"><Teks>{l.teks}</Teks></p>
                </li>
              ))}
            </ol>
            <p className="mt-6 rounded-xl bg-white/70 p-4 text-sm text-stone-600">
              Pre-test hanya memberi gambaran awal kemampuan anak. Hasilnya bukan penentu diterima atau tidak,
              dan kemampuan anak tetap dinilai langsung oleh pengajar.
            </p>
            <div className="mt-8">
              <span
                aria-disabled
                className="inline-block cursor-not-allowed rounded-full bg-stone-300 px-6 py-3 font-semibold text-stone-600"
                title="Formulir dibuat di Sprint 1"
              >
                Formulir pendaftaran segera hadir
              </span>
            </div>
          </div>
        </section>

        {/* Kontak */}
        <section id="kontak" className="scroll-mt-20 px-5 py-16">
          <div className="mx-auto max-w-5xl">
            <h2 className="text-3xl font-bold">Hubungi Kami</h2>
            <dl className="mt-6 grid gap-5 sm:grid-cols-3">
              {[
                ["📍 Alamat", kontak.alamat],
                ["🕒 Jam operasional", kontak.jam],
                ["📞 Telepon / WhatsApp", kontak.telepon],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white p-6 shadow-sm">
                  <dt className="font-semibold">{k}</dt>
                  <dd className="mt-2 text-stone-600"><Teks>{v}</Teks></dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              {waLink && (
                <a href={waLink} target="_blank" rel="noopener noreferrer"
                   className="rounded-full bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700">
                  Chat WhatsApp
                </a>
              )}
              {kontak.mapsUrl && (
                <a href={kontak.mapsUrl} target="_blank" rel="noopener noreferrer"
                   className="rounded-full border-2 border-stone-400 px-6 py-3 font-semibold hover:bg-white">
                  Buka di Google Maps
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-stone-800 px-5 py-8 text-center text-sm text-stone-300">
        © <Tahun /> {lembaga.namaLengkap}
      </footer>
    </div>
  );
}
