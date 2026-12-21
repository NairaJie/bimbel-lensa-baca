"use client";

import { type ChangeEvent, type FormEvent, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import { inputIsi, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { kecilkanGambar } from "@/lib/kecilkanGambar";
import { formatRupiah } from "@/lib/konten";
import { HARI_PENGINGAT, namaBulan, pilihanMulai } from "@/lib/spp";
import type { DataSppStaf } from "@/lib/sppStore";

// Pengaturan pembayaran SPP (UC-B01): tanggal jatuh tempo, bulan pertama, rekening, dan gambar QRIS.
export default function PengaturanSpp({
  data,
  onTutup,
  onTersimpan,
  onTidakSah,
}: {
  data: DataSppStaf;
  onTutup: () => void;
  onTersimpan: (d: DataSppStaf) => void;
  onTidakSah: () => void;
}) {
  const p = data.pengaturan;
  const [tanggal, setTanggal] = useState(p.tanggal);
  const [mulai, setMulai] = useState(p.mulai ?? "");
  const [rek, setRek] = useState(p.rekening ?? { bank: "", nomor: "", atasNama: "" });
  const [adaQris, setAdaQris] = useState(data.adaQris);
  const [versiQris, setVersiQris] = useState(0);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const terkunci = Boolean(p.terbitTerakhir);
  const pilihan = pilihanMulai(tanggal);
  const mulaiDipilih = terkunci ? (p.mulai ?? "") : pilihan.includes(mulai) ? mulai : pilihan[0];

  async function jalankan(fn: () => Promise<Response>): Promise<Response | null> {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fn();
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { error?: string };
        setGalat(d.error || "Gagal menyimpan.");
        return null;
      }
      return res;
    } catch (e) {
      setGalat(e instanceof Error && e.message.startsWith("Gambar") ? e.message : "Gagal terhubung ke server.");
      return null;
    } finally {
      setSibuk(false);
    }
  }

  async function unggahQris(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const res = await jalankan(async () => fetch("/api/admin/spp/qris", { method: "PUT", body: await kecilkanGambar(file) }));
    if (res) {
      setAdaQris(true);
      setVersiQris((v) => v + 1);
    }
  }

  async function hapusQris() {
    if (
      !(await konfirmasi({
        judul: "Hapus gambar QRIS?",
        pesan: "Orang tua tidak bisa memilih QRIS sampai gambar baru diunggah.",
        labelOk: "Hapus QRIS",
        bahaya: true,
      }))
    )
      return;
    if (await jalankan(() => fetch("/api/admin/spp/qris", { method: "DELETE" }))) setAdaQris(false);
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    const res = await jalankan(() =>
      fetch("/api/admin/spp/pengaturan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tanggal, mulai: mulaiDipilih, rekening: rek }),
      }),
    );
    if (res) onTersimpan((await res.json()) as DataSppStaf);
  }

  return (
    <ModalAdmin judul="Pengaturan pembayaran SPP" onTutup={onTutup}>
      <form onSubmit={simpan} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-xs font-bold text-ink">
            Jatuh tempo tiap tanggal
            <select className={inputIsi} value={tanggal} onChange={(e) => setTanggal(Number(e.target.value))}>
              {Array.from({ length: 28 }, (_, i) => i + 1).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="block text-xs font-bold text-ink">
            Mulai ditagih bulan
            <select className={inputIsi} value={mulaiDipilih} disabled={terkunci} onChange={(e) => setMulai(e.target.value)}>
              {(terkunci ? [mulaiDipilih] : pilihan).map((b) => (
                <option key={b} value={b}>{namaBulan(b)}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-xs leading-relaxed text-muted">
          Tagihan {formatRupiah(data.sppBiasa)} muncul otomatis {HARI_PENGINGAT} hari sebelum jatuh tempo. Nominalnya diubah di menu Konten
          Website. {terkunci && "Tagihan yang sudah dibuat tidak ikut berubah."}
        </p>

        <fieldset className="space-y-2 border-t border-lilac/70 pt-4">
          <legend className="sr-only">Rekening transfer</legend>
          <p className="text-sm font-bold text-ink">Rekening transfer</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-ink">
              Bank
              <input className={inputIsi} maxLength={40} value={rek.bank} onChange={(e) => setRek({ ...rek, bank: e.target.value })} />
            </label>
            <label className="block text-xs font-bold text-ink">
              Nomor rekening
              <input className={inputIsi} inputMode="numeric" maxLength={30} value={rek.nomor} onChange={(e) => setRek({ ...rek, nomor: e.target.value })} />
            </label>
          </div>
          <label className="block text-xs font-bold text-ink">
            Atas nama
            <input className={inputIsi} maxLength={60} value={rek.atasNama} onChange={(e) => setRek({ ...rek, atasNama: e.target.value })} />
          </label>
        </fieldset>

        <div className="border-t border-lilac/70 pt-4">
          <p className="text-sm font-bold text-ink">Gambar QRIS</p>
          <div className="mt-2 flex items-center gap-4">
            {adaQris && (
              // eslint-disable-next-line @next/next/no-img-element -- gambar pribadi dari API, tidak lewat optimasi
              <img src={`/api/admin/spp/qris?v=${versiQris}`} alt="QRIS lembaga" className="h-28 w-28 rounded-xl border border-lilac object-contain" />
            )}
            <div className="flex flex-wrap items-center gap-2">
              <label className={`${tombolKecil} !bg-lilac-soft focus-within:ring-2 focus-within:ring-violet`}>
                {adaQris ? "Ganti gambar" : "Unggah gambar"}
                <input type="file" accept="image/*" className="sr-only" disabled={sibuk} onChange={unggahQris} />
              </label>
              {adaQris && (
                <button type="button" disabled={sibuk} className={`${tombolKecil} text-[#b4235a]`} onClick={() => void hapusQris()}>
                  Hapus
                </button>
              )}
            </div>
          </div>
          <p className="mt-2 text-xs text-muted">Gambar langsung tersimpan. Rekening atau QRIS yang kosong tidak ditawarkan ke orang tua.</p>
        </div>

        {galat && <p className={pesanGalat} role="alert">{galat}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={`${tombolKecil} !bg-lilac-soft`} onClick={onTutup}>Batal</button>
          <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>
            {sibuk ? "Menyimpan..." : p.mulai ? "Simpan" : "Simpan dan mulai penagihan"}
          </button>
        </div>
      </form>
    </ModalAdmin>
  );
}
