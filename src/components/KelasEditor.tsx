"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { JadwalConfig, SlotConfigShape } from "@/lib/slotHelper";
import type { Siswa } from "@/lib/siswaStore";

type Props = {
  config: JadwalConfig;
  pengajarAwal?: string;
  onAturSesi?: (pengajar: string) => void; // buka menu Jadwal & Slot (admin saja) untuk mengubah jam, nama, kapasitas, atau menghapus sesi
  admin: boolean; // impor/ekspor dan hapus permanen hanya untuk admin
  onBerubah: () => void; // minta dashboard memuat ulang jadwal (angka terisi ikut berubah)
  onTidakSah: () => void;
};

type Form = { id: string | null; namaAnak: string; namaOrtu: string; noHp: string; sesiId: string; catatan: string };

type HasilImpor = {
  jumlahBaris: number;
  bisaDisimpan: boolean;
  tersimpan: number;
  galat: { baris: number; pesan: string }[];
  totalGalat: number;
  galatSesi: string[];
  perSesi: { sesiId: string; label: string; jumlah: number; kapasitas: number; sudahAda: number }[];
};

const inputKelas =
  "mt-1 w-full rounded-panel bg-white px-3 py-2 text-sm font-medium text-ink focus:outline-none focus:ring-2 focus:ring-violet";
const tombolKecil =
  "cursor-pointer rounded-full bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-lemon disabled:cursor-default disabled:opacity-50";
const tombolUtamaKecil =
  "chunky cursor-pointer rounded-full bg-violet px-4 py-2 text-xs font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60";

function jam(s: SlotConfigShape): string {
  return `${s.mulai}–${s.selesai}`;
}

function FormAnak({
  awal,
  config,
  jumlahPerSesi,
  menyimpan,
  galat,
  onSimpan,
  onBatal,
}: {
  awal: Form;
  config: JadwalConfig;
  jumlahPerSesi: Record<string, number>;
  menyimpan: boolean;
  galat: string;
  onSimpan: (f: Form) => void;
  onBatal: () => void;
}) {
  const [f, setF] = useState(awal);
  const ubah = (k: keyof Form, v: string) => setF((x) => ({ ...x, [k]: v }));

  function kirim(e: FormEvent) {
    e.preventDefault();
    onSimpan(f);
  }

  return (
    <form onSubmit={kirim} className="mt-2 space-y-2.5 rounded-panel bg-lilac-soft p-3 md:p-4">
      <div className="grid gap-2.5 sm:grid-cols-2">
        <label className="block text-xs font-bold text-muted">
          Nama anak
          <input
            required
            autoFocus
            maxLength={100}
            value={f.namaAnak}
            onChange={(e) => ubah("namaAnak", e.target.value)}
            className={inputKelas}
          />
        </label>
        <label className="block text-xs font-bold text-muted">
          Nama orang tua/wali (opsional)
          <input maxLength={100} value={f.namaOrtu} onChange={(e) => ubah("namaOrtu", e.target.value)} className={inputKelas} />
        </label>
        <label className="block text-xs font-bold text-muted">
          No HP/WhatsApp (opsional)
          <input
            inputMode="tel"
            maxLength={30}
            value={f.noHp}
            onChange={(e) => ubah("noHp", e.target.value)}
            className={inputKelas}
          />
        </label>
        <label className="block text-xs font-bold text-muted">
          Pindah ke sesi
          <select value={f.sesiId} onChange={(e) => ubah("sesiId", e.target.value)} className={inputKelas}>
            {config.sesi.map((s) => {
              const n = jumlahPerSesi[s.id] ?? 0;
              const penuh = n >= s.kapasitas && s.id !== awal.sesiId;
              return (
                <option key={s.id} value={s.id} disabled={penuh}>
                  {s.pengajar} · {s.kelas} ({jam(s)}) · {n}/{s.kapasitas}
                  {penuh ? " penuh" : ""}
                </option>
              );
            })}
          </select>
        </label>
      </div>
      <label className="block text-xs font-bold text-muted">
        Catatan (opsional)
        <input maxLength={200} value={f.catatan} onChange={(e) => ubah("catatan", e.target.value)} className={inputKelas} />
      </label>
      {galat && (
        <p className="rounded-panel bg-pink px-3 py-2 text-xs font-bold text-[#b4235a]" role="alert">
          {galat}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={menyimpan} className={tombolUtamaKecil}>
          {menyimpan ? "Menyimpan..." : "Simpan"}
        </button>
        <button type="button" onClick={onBatal} className={tombolKecil}>
          Batal
        </button>
      </div>
    </form>
  );
}

export default function KelasEditor({ config, pengajarAwal, onAturSesi, admin, onBerubah, onTidakSah }: Props) {
  const [daftar, setDaftar] = useState<Siswa[] | null>(null);
  const [pengajar, setPengajar] = useState(pengajarAwal && config.pengajar.includes(pengajarAwal) ? pengajarAwal : (config.pengajar[0] ?? ""));
  const [form, setForm] = useState<Form | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [galat, setGalat] = useState("");
  const [galatUmum, setGalatUmum] = useState("");
  const [hapusId, setHapusId] = useState<string | null>(null);

  const [bukaImpor, setBukaImpor] = useState(false);
  const [namaFile, setNamaFile] = useState("");
  const [csv, setCsv] = useState("");
  const [mode, setMode] = useState<"tambah" | "ganti">("tambah");
  const [mengerti, setMengerti] = useState(false);
  const [periksa, setPeriksa] = useState<HasilImpor | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [pesanImpor, setPesanImpor] = useState("");
  const inputFile = useRef<HTMLInputElement>(null);

  // Mengambil daftar anak; tidak mengubah state sendiri supaya aman dipanggil dari efek maupun setelah perubahan.
  const ambil = useCallback(async (): Promise<{ items?: Siswa[]; error?: string; tidakSah?: boolean }> => {
    try {
      const res = await fetch("/api/admin/siswa", { cache: "no-store" });
      if (res.status === 401) return { tidakSah: true };
      const data = (await res.json().catch(() => ({}))) as { items?: Siswa[]; error?: string };
      if (!res.ok || !data.items) {
        return { error: data.error || "Gagal memuat daftar anak. Pastikan database sudah disiapkan (npm run db:setup)." };
      }
      return { items: data.items };
    } catch {
      return { error: "Gagal terhubung ke server." };
    }
  }, []);

  const muat = useCallback(async () => {
    const hasil = await ambil();
    if (hasil.tidakSah) return onTidakSah();
    if (hasil.items) {
      setDaftar(hasil.items);
      setGalatUmum("");
    } else setGalatUmum(hasil.error ?? "");
  }, [ambil, onTidakSah]);

  useEffect(() => {
    let batal = false;
    void ambil().then((hasil) => {
      if (batal) return;
      if (hasil.tidakSah) onTidakSah();
      else if (hasil.items) setDaftar(hasil.items);
      else setGalatUmum(hasil.error ?? "");
    });
    return () => {
      batal = true;
    };
  }, [ambil, onTidakSah]);

  const jumlahPerSesi = useMemo(() => {
    const m: Record<string, number> = {};
    for (const s of daftar ?? []) m[s.sesiId] = (m[s.sesiId] ?? 0) + 1;
    return m;
  }, [daftar]);

  const sesiPengajar = useMemo(
    () => config.sesi.filter((s) => s.pengajar === pengajar).sort((a, b) => a.mulai.localeCompare(b.mulai)),
    [config.sesi, pengajar],
  );

  const total = daftar?.length ?? 0;
  const kapasitasTotal = config.sesi.reduce((n, s) => n + s.kapasitas, 0);

  async function panggil(metode: "POST" | "PATCH" | "DELETE", badan: object): Promise<{ ok: boolean; error?: string }> {
    const res = await fetch("/api/admin/siswa", {
      method: metode,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(badan),
    });
    if (res.status === 401) {
      onTidakSah();
      return { ok: false, error: "Sesi login habis." };
    }
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    return { ok: res.ok, error: data.error };
  }

  async function simpanForm(f: Form) {
    setMenyimpan(true);
    setGalat("");
    try {
      const hasil = await panggil(f.id ? "PATCH" : "POST", f);
      if (!hasil.ok) {
        setGalat(hasil.error || "Gagal menyimpan.");
        return;
      }
      setForm(null);
      await muat();
      onBerubah();
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function hapus(id: string, dariPendaftaran: boolean) {
    setMenyimpan(true);
    setGalatUmum("");
    try {
      const hasil = await panggil("DELETE", { id, batalkanPendaftar: dariPendaftaran });
      if (!hasil.ok) {
        setGalatUmum(hasil.error || "Gagal menghapus.");
        return;
      }
      setHapusId(null);
      await muat();
      onBerubah();
    } catch {
      setGalatUmum("Gagal terhubung ke server.");
    } finally {
      setMenyimpan(false);
    }
  }

  async function kirimImpor(teks: string, simpan: boolean, modeImpor: "tambah" | "ganti") {
    setSibuk(true);
    setPesanImpor("");
    try {
      const res = await fetch("/api/admin/siswa/impor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: teks, mode: modeImpor, simpan }),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as HasilImpor & { error?: string };
      if (!res.ok) {
        setPeriksa(null);
        setPesanImpor(data.error || "Gagal memeriksa file.");
        return;
      }
      setPeriksa(data);
      if (simpan && data.tersimpan > 0) {
        setPesanImpor(`${data.tersimpan} anak berhasil disimpan ke kelas.`);
        setCsv("");
        setNamaFile("");
        setMengerti(false);
        if (inputFile.current) inputFile.current.value = "";
        await muat();
        onBerubah();
      }
    } catch {
      setPesanImpor("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  async function pilihFile(file: File | undefined) {
    setPeriksa(null);
    setPesanImpor("");
    if (!file) return;
    if (file.size > 500_000) {
      setPesanImpor("File terlalu besar (maksimal sekitar 500 KB).");
      return;
    }
    const teks = await file.text();
    setNamaFile(file.name);
    setCsv(teks);
    await kirimImpor(teks, false, mode);
  }

  const butuhKonfirmasiGanti = mode === "ganti" && !mengerti;

  return (
    <div className="space-y-3 md:space-y-5">
      <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-display text-lg font-bold text-ink md:text-xl">Isi kelas per pengajar dan sesi</p>
            <p className="mt-0.5 text-xs text-muted md:text-sm">
              {daftar === null ? "Memuat..." : `${total} anak tercatat dari ${kapasitasTotal} kursi.`} Setiap sesi maksimal{" "}
              {Math.max(...config.sesi.map((s) => s.kapasitas), 0)} anak.
            </p>
          </div>
          {admin && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setBukaImpor((b) => !b)} className={tombolUtamaKecil}>
              {bukaImpor ? "Tutup impor" : "Impor dari Excel (CSV)"}
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- unduhan CSV dari API, bukan halaman */}
            <a href="/api/admin/siswa/ekspor?format=daftar" className={tombolKecil + " bg-lilac"}>
              Ekspor daftar
            </a>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- unduhan CSV dari API, bukan halaman */}
            <a href="/api/admin/siswa/ekspor?format=jadwal" className={tombolKecil + " bg-lilac"}>
              Ekspor jadwal
            </a>
          </div>
          )}
        </div>
        <p className="mt-3 rounded-panel bg-lilac-soft px-3 py-2.5 text-xs text-ink">
          <strong>Daftar ini tidak mengubah angka slot di website.</strong> Kursi yang kosong di kelas belum tentu langsung dibuka
          untuk pendaftar baru (mis. daftar tunggu didahulukan). Angka slot dibuka manual di menu Jadwal &amp; Slot saat bimbel
          siap menerima pendaftar baru.
        </p>
        <p className="mt-2 text-xs text-muted">
          Pendaftar yang statusnya diubah menjadi <strong>Mulai belajar</strong> otomatis masuk ke sesinya di sini (dan keluar lagi
          bila statusnya diubah ke yang lain; anak yang sudah punya akun orang tua ditandai <strong>keluar</strong>, datanya tetap
          ada di Data Siswa). Anak yang lulus atau keluar tidak dihitung di sini.
          {onAturSesi && (
            <>
              {" "}Mengubah jam, nama, kapasitas, atau menghapus sesi dilakukan di menu{" "}
              <button type="button" onClick={() => onAturSesi(pengajar)} className="cursor-pointer font-bold text-violet underline">
                Jadwal &amp; Slot
              </button>
              .
            </>
          )}
        </p>
        {galatUmum && (
          <p className="mt-3 rounded-panel bg-pink px-3 py-2 text-xs font-bold text-[#b4235a]" role="alert">
            {galatUmum}
          </p>
        )}
      </div>

      {admin && bukaImpor && (
        <div className="lapis rounded-2xl bg-white p-4 [--edge:#bba8f2] md:rounded-card md:p-5">
          <p className="font-display text-lg font-bold text-ink">Impor daftar anak</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-muted md:text-sm">
            <li>
              Unduh templat, isi di Excel, lalu simpan sebagai <strong>CSV</strong> (File &gt; Save As &gt; CSV).{" "}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- unduhan CSV dari API, bukan halaman */}
              <a href="/api/admin/siswa/ekspor?format=templat" className="font-bold text-violet underline">
                Unduh templat
              </a>
            </li>
            <li>
              Kolom <strong>Pengajar</strong> dan <strong>Sesi</strong> harus sama dengan jadwal: {config.pengajar.join(", ")}; sesi
              seperti &ldquo;Sesi 1&rdquo; atau jam mulai (mis. 08.00).
            </li>
            <li>Pilih file di bawah. File diperiksa dulu, belum ada yang tersimpan sampai kamu menekan Simpan.</li>
          </ol>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              ref={inputFile}
              type="file"
              accept=".csv,.txt,text/csv"
              onChange={(e) => void pilihFile(e.target.files?.[0])}
              className="text-xs"
            />
            {namaFile && <span className="text-xs font-bold text-muted">{namaFile}</span>}
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {(
              [
                { id: "tambah", judul: "Tambahkan ke daftar yang ada", teks: "Anak lama tetap, anak di file ditambahkan." },
                { id: "ganti", judul: "Ganti seluruh daftar", teks: "Anak lama dihapus lalu diganti isi file. Anak yang masuk dari pendaftaran tetap ada." },
              ] as const
            ).map((m) => (
              <label
                key={m.id}
                className={`cursor-pointer rounded-panel p-3 text-xs ${mode === m.id ? "bg-lilac ring-2 ring-violet" : "bg-lilac-soft"}`}
              >
                <input
                  type="radio"
                  name="mode-impor"
                  checked={mode === m.id}
                  onChange={() => {
                    setMode(m.id);
                    setMengerti(false);
                    if (csv) void kirimImpor(csv, false, m.id);
                  }}
                  className="mr-2"
                />
                <span className="font-bold text-ink">{m.judul}</span>
                <span className="mt-0.5 block text-muted">{m.teks}</span>
              </label>
            ))}
          </div>

          {pesanImpor && (
            <p
              className={`mt-3 rounded-panel px-3 py-2 text-xs font-bold ${
                pesanImpor.includes("berhasil") ? "bg-mint text-ok" : "bg-pink text-[#b4235a]"
              }`}
              role="status"
            >
              {pesanImpor}
            </p>
          )}

          {periksa && !periksa.tersimpan && (
            <div className="mt-3 space-y-2 text-xs md:text-sm">
              <p className="font-bold text-ink">
                {periksa.jumlahBaris} baris siap dibaca
                {periksa.totalGalat > 0 && `, ${periksa.totalGalat} baris bermasalah`}.
              </p>
              {periksa.galat.length > 0 && (
                <ul className="max-h-48 space-y-1 overflow-auto rounded-panel bg-pink/60 p-3 text-[#8a1a45]">
                  {periksa.galat.map((g) => (
                    <li key={`${g.baris}-${g.pesan}`}>
                      <strong>Baris {g.baris}:</strong> {g.pesan}
                    </li>
                  ))}
                  {periksa.totalGalat > periksa.galat.length && <li>...dan {periksa.totalGalat - periksa.galat.length} lainnya.</li>}
                </ul>
              )}
              {periksa.galatSesi.length > 0 && (
                <ul className="space-y-1 rounded-panel bg-pink/60 p-3 text-[#8a1a45]">
                  {periksa.galatSesi.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              )}
              {periksa.perSesi.length > 0 && (
                <ul className="grid gap-1 sm:grid-cols-2">
                  {periksa.perSesi.map((s) => (
                    <li key={s.sesiId} className="rounded-panel bg-lilac-soft px-3 py-1.5">
                      <strong>{s.label}</strong>: {s.sudahAda > 0 ? `${s.sudahAda} + ` : ""}
                      {s.jumlah} anak / {s.kapasitas}
                    </li>
                  ))}
                </ul>
              )}
              {mode === "ganti" && (
                <label className="flex items-start gap-2 rounded-panel bg-lemon/60 p-3 text-xs font-bold text-ink">
                  <input type="checkbox" checked={mengerti} onChange={(e) => setMengerti(e.target.checked)} className="mt-0.5" />
                  Saya mengerti: anak yang tercatat sekarang (selain yang dari pendaftaran) akan dihapus dan diganti isi file ini.
                </label>
              )}
              <button
                type="button"
                disabled={sibuk || !periksa.bisaDisimpan || butuhKonfirmasiGanti}
                onClick={() => void kirimImpor(csv, true, mode)}
                className={tombolUtamaKecil}
              >
                {sibuk ? "Menyimpan..." : `Simpan ${periksa.jumlahBaris} anak ke kelas`}
              </button>
              {!periksa.bisaDisimpan && (
                <p className="text-xs text-muted">Perbaiki file di Excel sesuai daftar di atas, lalu pilih file itu lagi.</p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {config.pengajar.map((p) => {
          const n = config.sesi.filter((s) => s.pengajar === p).reduce((a, s) => a + (jumlahPerSesi[s.id] ?? 0), 0);
          const aktif = p === pengajar;
          return (
            <button
              key={p}
              type="button"
              onClick={() => {
                setPengajar(p);
                setForm(null);
              }}
              className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold ${
                aktif ? "bg-violet text-white shadow-[0_3px_0_0_#3b2594]" : "bg-white text-ink hover:bg-lemon"
              }`}
            >
              {p} <span className={aktif ? "text-white/80" : "text-muted"}>· {n} anak</span>
            </button>
          );
        })}
      </div>

      <div className="lapis overflow-x-auto rounded-2xl bg-white [--edge:#bba8f2] md:rounded-card">
        <table className="w-full min-w-[52rem] border-collapse text-left text-sm">
          <thead>
            <tr className="bg-lilac text-xs font-bold text-violet">
              <th className="w-32 px-4 py-3">Sesi</th>
              <th className="w-10 px-2 py-3">No</th>
              <th className="px-3 py-3">Nama anak</th>
              <th className="px-3 py-3">Orang tua/wali</th>
              <th className="px-3 py-3">No HP</th>
              <th className="px-3 py-3">Catatan</th>
              <th className="w-36 px-3 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          {sesiPengajar.map((s, urutan) => {
            const anak = (daftar ?? []).filter((x) => x.sesiId === s.id);
            const penuh = anak.length >= s.kapasitas;
            const kosong = Math.max(0, s.kapasitas - anak.length);
            const barisKosong = Array.from({ length: kosong }, (_, i) => i);
            const sedangTambah = form !== null && form.id === null && form.sesiId === s.id;
            const jumlahBaris = anak.length + kosong;
            const selSesi = (
              <td
                rowSpan={jumlahBaris}
                className={`align-top px-4 py-3 ${penuh ? "bg-lilac/60" : "bg-mint/70"}`}
              >
                <p className="font-display text-base font-bold text-ink">{s.kelas}</p>
                <p className="text-xs font-medium text-muted">{jam(s)}</p>
                {onAturSesi && (
                  <button
                    type="button"
                    onClick={() => onAturSesi(pengajar)}
                    className="mt-1.5 cursor-pointer text-xs font-bold text-violet underline"
                  >
                    Atur sesi
                  </button>
                )}
                <span
                  className={`mt-2 inline-block rounded-full bg-white px-3 py-1 text-xs font-bold ${penuh ? "text-muted" : "text-ok"}`}
                >
                  {anak.length}/{s.kapasitas}
                  {penuh ? " penuh" : ""}
                </span>
              </td>
            );
            return (
              <tbody key={s.id}>
                {urutan > 0 && (
                  <tr aria-hidden>
                    <td colSpan={7} className="h-2 bg-lilac-soft p-0" />
                  </tr>
                )}
                {anak.map((x, i) =>
                  form?.id === x.id ? (
                    <tr key={x.id}>
                      {i === 0 && selSesi}
                      <td colSpan={6} className="px-3 pb-3">
                        <FormAnak
                          awal={form}
                          config={config}
                          jumlahPerSesi={jumlahPerSesi}
                          menyimpan={menyimpan}
                          galat={galat}
                          onSimpan={(f) => void simpanForm(f)}
                          onBatal={() => setForm(null)}
                        />
                      </td>
                    </tr>
                  ) : (
                    <tr key={x.id} className="odd:bg-white even:bg-lilac-soft/50">
                      {i === 0 && selSesi}
                      <td className="px-2 py-2.5 text-xs font-bold text-muted">{i + 1}</td>
                      <td className="px-3 py-2.5 font-bold text-ink">{x.namaAnak}</td>
                      <td className="px-3 py-2.5 text-ink">{x.namaOrtu || <span className="text-muted">-</span>}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-ink">{x.noHp || <span className="text-muted">-</span>}</td>
                      <td className="px-3 py-2.5 text-xs text-muted">
                        {x.pendaftarId && <span className="mr-1.5 rounded-full bg-lemon px-2 py-0.5 font-bold text-ink">dari pendaftaran</span>}
                        {x.pendaftarId ? "" : x.catatan}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex justify-end gap-1.5">
                          {hapusId === x.id ? (
                            <>
                              <button
                                type="button"
                                disabled={menyimpan}
                                onClick={() => void hapus(x.id, Boolean(x.pendaftarId))}
                                className="cursor-pointer rounded-full bg-pink px-3 py-1.5 text-xs font-bold text-[#b4235a]"
                              >
                                {x.pendaftarId ? "Keluarkan & batalkan pendaftaran?" : "Hapus permanen?"}
                              </button>
                              <button type="button" onClick={() => setHapusId(null)} className={`${tombolKecil} !bg-lilac !py-1.5`}>
                                Batal
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setGalat("");
                                  setForm({
                                    id: x.id,
                                    namaAnak: x.namaAnak,
                                    namaOrtu: x.namaOrtu,
                                    noHp: x.noHp,
                                    sesiId: x.sesiId,
                                    catatan: x.catatan,
                                  });
                                }}
                                className={`${tombolKecil} !bg-lilac !py-1.5`}
                              >
                                Ubah
                              </button>
                              {(admin || x.pendaftarId) && (
                                <button type="button" onClick={() => setHapusId(x.id)} className={`${tombolKecil} !bg-lilac !py-1.5`}>
                                  {x.pendaftarId ? "Keluarkan" : "Hapus"}
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ),
                )}
                {barisKosong.map((j) => {
                  const nomor = anak.length + j + 1;
                  const pertama = j === 0;
                  const awalSel = anak.length === 0 && pertama;
                  if (pertama && sedangTambah && form) {
                    return (
                      <tr key={`kosong-${j}`}>
                        {awalSel && selSesi}
                        <td colSpan={6} className="px-3 pb-3">
                          <FormAnak
                            awal={form}
                            config={config}
                            jumlahPerSesi={jumlahPerSesi}
                            menyimpan={menyimpan}
                            galat={galat}
                            onSimpan={(f) => void simpanForm(f)}
                            onBatal={() => setForm(null)}
                          />
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={`kosong-${j}`} className="odd:bg-white even:bg-lilac-soft/50">
                      {awalSel && selSesi}
                      <td className="px-2 py-2.5 text-xs font-bold text-muted">{nomor}</td>
                      <td colSpan={4} className="px-3 py-2.5 text-xs italic text-muted">
                        Kosong
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        {pertama && (
                          <button
                            type="button"
                            onClick={() => {
                              setGalat("");
                              setForm({ id: null, namaAnak: "", namaOrtu: "", noHp: "", sesiId: s.id, catatan: "" });
                            }}
                            className={`${tombolKecil} !bg-mint !py-1.5`}
                          >
                            + Tambah
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            );
          })}
        </table>
      </div>
    </div>
  );
}
