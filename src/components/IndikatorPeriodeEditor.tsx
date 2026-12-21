"use client";

import TombolIkon, { IkonBukaKunci, IkonHapus, IkonKunci, IkonMata, IkonSembunyi, IkonUbah } from "@/components/TombolIkon";
import { useRef, type FormEvent, useCallback, useEffect, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import { inputIsi, kartu, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { Indikator } from "@/lib/indikatorStore";
import type { Periode } from "@/lib/periodeStore";

// Menu Indikator & Periode (Master): UC-I01, UC-I02.
const KELOMPOK = ["Membaca", "Menulis", "Berhitung", "Persiapan SD"];

type FormIndikator = { id: string | null; judul: string; rincian: string; kelompok: string };
type FormPeriode = { id: string | null; nama: string; mulai: string; selesai: string; tanggalPembagian: string };
type Usulan = { nama: string; mulai: string; selesai: string };

function tgl(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
}

export default function IndikatorPeriodeEditor({ onTidakSah: onTidakSahProp }: { onTidakSah: () => void }) {
  // Fungsi dari dashboard berganti identitas tiap render; simpan di ref supaya data tidak dimuat ulang (isian hilang).
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const onTidakSah = useCallback(() => tidakSahRef.current(), []);
  const [indikator, setIndikator] = useState<Indikator[] | null>(null);
  const [periode, setPeriode] = useState<Periode[] | null>(null);
  const [usulan, setUsulan] = useState<Usulan | null>(null);
  const [galat, setGalat] = useState("");
  const [galatModal, setGalatModal] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [formI, setFormI] = useState<FormIndikator | null>(null);
  const [formP, setFormP] = useState<FormPeriode | null>(null);
  const [lihatNonaktif, setLihatNonaktif] = useState(false);

  const muat = useCallback(async () => {
    try {
      const [ri, rp] = await Promise.all([
        fetch("/api/admin/indikator", { cache: "no-store" }),
        fetch("/api/admin/periode", { cache: "no-store" }),
      ]);
      if (ri.status === 401 || rp.status === 401) return onTidakSah();
      const di = (await ri.json()) as { items?: Indikator[]; error?: string };
      const dp = (await rp.json()) as { items?: Periode[]; usulan?: Usulan; error?: string };
      if (!ri.ok || !di.items) throw new Error(di.error || "Gagal memuat indikator.");
      if (!rp.ok || !dp.items) throw new Error(dp.error || "Gagal memuat periode.");
      setIndikator(di.items);
      setPeriode(dp.items);
      setUsulan(dp.usulan ?? null);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat data.");
    }
  }, [onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  async function panggil(url: string, metode: string, badan: object, diModal = false): Promise<boolean> {
    setSibuk(true);
    setGalat("");
    setGalatModal("");
    const tulis = diModal ? setGalatModal : setGalat;
    try {
      const res = await fetch(url, { method: metode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (res.status === 401) {
        onTidakSah();
        return false;
      }
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        tulis(data.error || "Gagal menyimpan.");
        return false;
      }
      await muat();
      return true;
    } catch {
      tulis("Gagal terhubung ke server.");
      return false;
    } finally {
      setSibuk(false);
    }
  }

  async function simpanIndikator(e: FormEvent) {
    e.preventDefault();
    if (!formI) return;
    const isi = { judul: formI.judul, rincian: formI.rincian, kelompok: formI.kelompok };
    const ok = formI.id
      ? await panggil("/api/admin/indikator", "PATCH", { id: formI.id, aksi: "ubah", ...isi }, true)
      : await panggil("/api/admin/indikator", "POST", isi, true);
    if (ok) setFormI(null);
  }

  async function simpanPeriode(e: FormEvent) {
    e.preventDefault();
    if (!formP) return;
    const isi = { nama: formP.nama, mulai: formP.mulai, selesai: formP.selesai, tanggalPembagian: formP.tanggalPembagian };
    const ok = formP.id
      ? await panggil("/api/admin/periode", "PATCH", { id: formP.id, ...isi }, true)
      : await panggil("/api/admin/periode", "POST", isi, true);
    if (ok) setFormP(null);
  }

  async function tutupPeriode(p: Periode) {
    const pesan = p.ditutup
      ? `Buka lagi periode ${p.nama}? Guru bisa mengisi dan mengubah rapot periode ini lagi.`
      : `Tutup periode ${p.nama}? Guru tidak bisa lagi mengisi atau mengubah rapot periode ini. Master tetap bisa mengoreksi.`;
    if (
      await konfirmasi({
        judul: p.ditutup ? "Buka periode?" : "Tutup periode?",
        pesan,
        labelOk: p.ditutup ? "Buka periode" : "Tutup periode",
        bahaya: !p.ditutup,
      })
    )
      await panggil("/api/admin/periode", "PATCH", { id: p.id, ditutup: !p.ditutup });
  }

  async function hapusPeriode(p: Periode) {
    if (
      await konfirmasi({
        judul: "Hapus periode?",
        pesan: `Hapus periode ${p.nama}? Periode ini belum berisi rapot.`,
        labelOk: "Hapus",
        bahaya: true,
      })
    )
      await panggil("/api/admin/periode", "DELETE", { id: p.id });
  }

  async function aturAktif(i: Indikator) {
    const pesan = i.aktif
      ? `Nonaktifkan "${i.judul}"? Indikator ini tidak muncul lagi di draf rapot baru. Rapot yang sudah terbit tidak berubah.`
      : `Aktifkan lagi "${i.judul}"?`;
    if (
      await konfirmasi({
        judul: i.aktif ? "Nonaktifkan indikator?" : "Aktifkan indikator?",
        pesan,
        labelOk: i.aktif ? "Nonaktifkan" : "Aktifkan",
        bahaya: i.aktif,
      })
    )
      await panggil("/api/admin/indikator", "PATCH", { id: i.id, aksi: "ubah", aktif: !i.aktif });
  }

  async function hapusIndikator(i: Indikator) {
    if (
      await konfirmasi({
        judul: "Hapus indikator?",
        pesan: `Hapus "${i.judul}"? Indikator ini belum pernah dinilai.`,
        labelOk: "Hapus",
        bahaya: true,
      })
    )
      await panggil("/api/admin/indikator", "DELETE", { id: i.id });
  }

  const daftarI = (indikator ?? []).filter((i) => lihatNonaktif || i.aktif);
  const jumlahNonaktif = (indikator ?? []).filter((i) => !i.aktif).length;
  const kepala = "px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-muted";

  return (
    <div className="space-y-5">
      {galat && <p className={pesanGalat} role="alert">{galat}</p>}

      {/* PERIODE */}
      <section className={kartu}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink">Periode rapot</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-muted">
              Satu rapot per anak tiap periode (sekitar 3 bulan). Tanggal periode tidak boleh bertabrakan. Periode yang ditutup tidak bisa
              diisi guru lagi.
            </p>
          </div>
          <button
            type="button"
            className={tombolUtamaKecil}
            onClick={() => {
              setGalatModal("");
              setFormP({ id: null, nama: usulan?.nama ?? "", mulai: usulan?.mulai ?? "", selesai: usulan?.selesai ?? "", tanggalPembagian: "" });
            }}
          >
            + {periode && periode.length > 0 ? "Buat periode berikutnya" : "Buat periode pertama"}
          </button>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr>
                <th className={kepala}>Periode</th>
                <th className={kepala}>Tanggal</th>
                <th className={kepala}>Pembagian rapot</th>
                <th className={kepala}>Rapot</th>
                <th className={kepala}>Status</th>
                <th className={kepala} />
              </tr>
            </thead>
            <tbody>
              {periode === null ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
              ) : periode.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Belum ada periode. Buat periode pertama supaya guru bisa mulai menilai.</td></tr>
              ) : (
                periode.map((p) => (
                  <tr key={p.id} className="border-t border-lilac/60 align-middle">
                    <td className="px-3 py-2.5 font-semibold text-ink">{p.nama}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-ink">{tgl(p.mulai)} – {tgl(p.selesai)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-ink">
                      {p.tanggalPembagian ? tgl(p.tanggalPembagian) : <span className="text-muted">Belum diatur</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted">{p.jumlahTerbit} terbit dari {p.jumlahRapot}</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${p.ditutup ? "bg-lilac text-muted" : "bg-mint text-ok"}`}>
                        {p.ditutup ? "Ditutup" : "Terbuka"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <TombolIkon label="Ubah periode" warna="lembut" onClick={() => { setGalatModal(""); setFormP({ id: p.id, nama: p.nama, mulai: p.mulai, selesai: p.selesai, tanggalPembagian: p.tanggalPembagian ?? "" }); }}>
                          <IkonUbah />
                        </TombolIkon>
                        <TombolIkon label={p.ditutup ? "Buka lagi periode" : "Tutup periode"} warna="lembut" disabled={sibuk} onClick={() => void tutupPeriode(p)}>
                          {p.ditutup ? <IkonBukaKunci /> : <IkonKunci />}
                        </TombolIkon>
                        {p.jumlahRapot === 0 && (
                          <TombolIkon label="Hapus periode" warna="bahaya" disabled={sibuk} onClick={() => void hapusPeriode(p)}>
                            <IkonHapus />
                          </TombolIkon>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* INDIKATOR */}
      <section className={kartu}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-semibold text-ink">Indikator rapot</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-muted">
              Kemampuan yang dinilai tiap periode. Mengubah atau menonaktifkan indikator hanya memengaruhi draf; rapot yang sudah terbit
              tetap seperti saat diterbitkan.
            </p>
          </div>
          <button type="button" className={tombolUtamaKecil} onClick={() => { setGalatModal(""); setFormI({ id: null, judul: "", rincian: "", kelompok: "" }); }}>
            + Tambah indikator
          </button>
        </div>
        {jumlahNonaktif > 0 && (
          <label className="mt-3 flex items-center gap-2 text-xs font-medium text-ink">
            <input type="checkbox" checked={lihatNonaktif} onChange={(e) => setLihatNonaktif(e.target.checked)} />
            Tampilkan {jumlahNonaktif} indikator nonaktif
          </label>
        )}
        <ol className="mt-3 divide-y divide-lilac/60">
          {indikator === null ? (
            <li className="py-6 text-center text-sm text-muted">Memuat...</li>
          ) : daftarI.length === 0 ? (
            <li className="py-6 text-center text-sm text-muted">Belum ada indikator. Isi data awal dengan npm run db:seed-indikator atau tambah di sini.</li>
          ) : (
            daftarI.map((i, n) => (
              <li key={i.id} className={`flex flex-wrap items-start gap-3 py-3 ${i.aktif ? "" : "opacity-55"}`}>
                <div className="flex shrink-0 flex-col gap-0.5">
                  <button type="button" aria-label="Naikkan" disabled={sibuk || n === 0} className="cursor-pointer rounded px-1.5 text-xs text-muted hover:bg-lilac-soft disabled:opacity-30" onClick={() => void panggil("/api/admin/indikator", "PATCH", { id: i.id, aksi: "naik" })}>
                    ▲
                  </button>
                  <button type="button" aria-label="Turunkan" disabled={sibuk || n === daftarI.length - 1} className="cursor-pointer rounded px-1.5 text-xs text-muted hover:bg-lilac-soft disabled:opacity-30" onClick={() => void panggil("/api/admin/indikator", "PATCH", { id: i.id, aksi: "turun" })}>
                    ▼
                  </button>
                </div>
                <span className="mt-0.5 w-6 shrink-0 text-right text-sm font-semibold text-muted">{n + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-ink">
                    {i.judul}
                    {!i.aktif && <span className="ml-2 rounded-full bg-lilac px-2 py-0.5 text-[10px] font-semibold text-muted">Nonaktif</span>}
                  </p>
                  {i.rincian && <p className="text-xs text-muted">{i.rincian}</p>}
                  <p className="mt-1 text-[11px] text-muted">
                    {i.kelompok ? <span className="rounded-full bg-lilac px-2 py-0.5 font-semibold text-violet">{i.kelompok}</span> : "Tanpa kelompok"}
                    {i.dipakai > 0 && <> · dinilai di {i.dipakai} rapot</>}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <TombolIkon label="Ubah indikator" warna="lembut" onClick={() => { setGalatModal(""); setFormI({ id: i.id, judul: i.judul, rincian: i.rincian ?? "", kelompok: i.kelompok ?? "" }); }}>
                    <IkonUbah />
                  </TombolIkon>
                  <TombolIkon label={i.aktif ? "Nonaktifkan (tidak dipakai di rapot baru)" : "Aktifkan lagi"} warna="lembut" disabled={sibuk} onClick={() => void aturAktif(i)}>
                    {i.aktif ? <IkonSembunyi /> : <IkonMata />}
                  </TombolIkon>
                  {i.dipakai === 0 && (
                    <TombolIkon label="Hapus indikator" warna="bahaya" disabled={sibuk} onClick={() => void hapusIndikator(i)}>
                      <IkonHapus />
                    </TombolIkon>
                  )}
                </div>
              </li>
            ))
          )}
        </ol>
      </section>

      {formI && (
        <ModalAdmin judul={formI.id ? "Ubah indikator" : "Tambah indikator"} onTutup={() => setFormI(null)}>
          <form onSubmit={simpanIndikator} className="space-y-3">
            <label className="block text-xs font-semibold text-ink">
              Kemampuan yang dinilai
              <input className={inputIsi} value={formI.judul} maxLength={200} required autoFocus onChange={(e) => setFormI({ ...formI, judul: e.target.value })} placeholder="Contoh: Mengenal huruf kecil a–z" />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Rincian (opsional)
              <textarea className={`${inputIsi} min-h-20`} value={formI.rincian} maxLength={500} onChange={(e) => setFormI({ ...formI, rincian: e.target.value })} />
            </label>
            <label className="block text-xs font-semibold text-ink">
              Kelompok (untuk grafik per aspek)
              <input className={inputIsi} list="kelompok-indikator" value={formI.kelompok} maxLength={40} onChange={(e) => setFormI({ ...formI, kelompok: e.target.value })} placeholder="Membaca, Menulis, Berhitung, Persiapan SD" />
              <datalist id="kelompok-indikator">
                {KELOMPOK.map((k) => <option key={k} value={k} />)}
              </datalist>
            </label>
            {formI.id && <p className="text-[11px] text-muted">Perubahan teks berlaku untuk draf. Rapot yang sudah terbit tetap memakai teks lama.</p>}
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setFormI(null)} className={`${tombolKecil}`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {formP && (
        <ModalAdmin judul={formP.id ? "Ubah periode" : "Periode baru"} subjudul={formP.id ? undefined : "Tanggal sudah diisi otomatis 3 bulan, boleh diubah."} onTutup={() => setFormP(null)}>
          <form onSubmit={simpanPeriode} className="space-y-3">
            <label className="block text-xs font-semibold text-ink">
              Nama periode
              <input className={inputIsi} value={formP.nama} maxLength={60} required onChange={(e) => setFormP({ ...formP, nama: e.target.value })} placeholder="Contoh: Januari–Maret 2027" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                Mulai
                <input type="date" className={inputIsi} value={formP.mulai} required onChange={(e) => setFormP({ ...formP, mulai: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Selesai
                <input type="date" className={inputIsi} value={formP.selesai} required onChange={(e) => setFormP({ ...formP, selesai: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-semibold text-ink">
              Tanggal pembagian rapot (boleh menyusul)
              <input type="date" className={inputIsi} value={formP.tanggalPembagian} min={formP.mulai || undefined} onChange={(e) => setFormP({ ...formP, tanggalPembagian: e.target.value })} />
              <span className="mt-1 block font-medium text-muted">
                Orang tua bisa mengajukan konsultasi mulai tanggal ini sampai 7 hari setelahnya.
              </span>
            </label>
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setFormP(null)} className={`${tombolKecil}`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}
    </div>
  );
}
