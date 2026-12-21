"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { kartu, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import type { DataGrid, HasilSimpanGrid, StatusNilai } from "@/lib/rapotStore";

// Grid penilaian satu sesi (UC-R02): baris anak, kolom kemampuan. Klik sel: – → Tercapai → Belum → –.
// Perubahan dikumpulkan di layar lalu disimpan sekaligus. Rapot terbit/dilewati terkunci (ubah lewat panel per anak).
type Props = {
  periodeId: string;
  sesiId: string;
  onTidakSah: () => void;
  onTersimpan: () => void;
  onBukaAnak: (siswaId: string) => void;
};

const BERIKUT: Record<StatusNilai, StatusNilai> = { belum_dinilai: "tercapai", tercapai: "belum_tercapai", belum_tercapai: "belum_dinilai" };
const SEL: Record<StatusNilai, { teks: string; kelas: string; label: string }> = {
  tercapai: { teks: "✓", kelas: "bg-ok text-white", label: "Tercapai" },
  belum_tercapai: { teks: "B", kelas: "bg-lemon text-ink", label: "Belum Tercapai" },
  belum_dinilai: { teks: "–", kelas: "bg-lilac-soft text-muted", label: "Belum dinilai" },
};

export default function PenilaianGrid({ periodeId, sesiId, onTidakSah, onTersimpan, onBukaAnak }: Props) {
  const [data, setData] = useState<DataGrid | null>(null);
  const [ubah, setUbah] = useState<Record<string, Record<string, StatusNilai>>>({}); // siswaId -> indikatorId -> status
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [gagal, setGagal] = useState<HasilSimpanGrid["gagal"]>([]);
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    setGalat("");
    try {
      const res = await fetch(`/api/admin/rapot/grid?periode=${periodeId}&sesi=${encodeURIComponent(sesiId)}`, { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const d = (await res.json().catch(() => ({}))) as DataGrid & { error?: string };
      if (!res.ok) throw new Error(d.error || "Gagal memuat grid.");
      setData(d);
      setUbah({});
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat grid.");
    }
  }, [periodeId, sesiId, onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- muat ulang saat periode/sesi berganti
    setData(null);
    setInfo("");
    setGagal([]);
    void muat();
  }, [muat]);

  const jumlahUbah = useMemo(() => Object.values(ubah).reduce((n, r) => n + Object.keys(r).length, 0), [ubah]);

  // Peringatan sebelum meninggalkan halaman bila ada perubahan belum disimpan.
  useEffect(() => {
    if (!jumlahUbah) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [jumlahUbah]);

  function nilaiSel(siswaId: string, indikatorId: string): StatusNilai {
    return ubah[siswaId]?.[indikatorId] ?? data!.baris.find((b) => b.siswaId === siswaId)!.nilai[indikatorId];
  }

  function setSel(siswaId: string, indikatorId: string, status: StatusNilai) {
    const asal = data!.baris.find((b) => b.siswaId === siswaId)!.nilai[indikatorId];
    setUbah((u) => {
      const baris = { ...(u[siswaId] ?? {}) };
      if (status === asal) delete baris[indikatorId];
      else baris[indikatorId] = status;
      const baru = { ...u, [siswaId]: baris };
      if (Object.keys(baris).length === 0) delete baru[siswaId];
      return baru;
    });
  }

  async function klikSel(siswaId: string, indikatorId: string, judul: string, namaAnak: string, tercapaiLalu: string[]) {
    const kini = nilaiSel(siswaId, indikatorId);
    const ke = BERIKUT[kini];
    // Menurunkan kemampuan yang sudah Tercapai di periode lalu perlu konfirmasi (UC-R03).
    if (kini === "tercapai" && tercapaiLalu.includes(indikatorId)) {
      if (
        !(await konfirmasi({
          judul: "Turunkan status nilai?",
          pesan: `"${judul}" sudah Tercapai di periode lalu untuk ${namaAnak}. Yakin diubah menjadi Belum Tercapai?`,
          labelOk: "Ya, ubah",
          bahaya: true,
        }))
      )
        return;
    }
    setSel(siswaId, indikatorId, ke);
  }

  async function tandaiSemua(indikatorId: string, judul: string) {
    const bisa = data!.baris.filter((b) => b.bolehUbah);
    if (bisa.length === 0) return;
    if (
      !(await konfirmasi({
        judul: "Tandai semua Tercapai?",
        pesan: `Tandai "${judul}" Tercapai untuk ${bisa.length} anak di sesi ini? Perubahan belum tersimpan sampai Anda menekan Simpan.`,
        labelOk: "Tandai semua",
        bahaya: false,
      }))
    )
      return;
    for (const b of bisa) setSel(b.siswaId, indikatorId, "tercapai");
  }

  async function simpan() {
    if (!data || !jumlahUbah) return;
    setSibuk(true);
    setGalat("");
    setInfo("");
    setGagal([]);
    try {
      const perubahan = Object.entries(ubah).map(([siswaId, nilai]) => {
        const b = data.baris.find((x) => x.siswaId === siswaId)!;
        return { siswaId, versi: b.rapotId ? b.versi : null, nilai };
      });
      const res = await fetch("/api/admin/rapot/grid", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodeId, sesiId, perubahan }),
      });
      if (res.status === 401) return onTidakSah();
      const h = (await res.json().catch(() => ({}))) as HasilSimpanGrid & { error?: string };
      if (!res.ok) throw new Error(h.error || "Gagal menyimpan.");
      setInfo(`${h.tersimpan} anak tersimpan sebagai draf.${h.gagal.length ? ` ${h.gagal.length} gagal, lihat di bawah.` : ""}`);
      setGagal(h.gagal);
      // Muat ulang dari server, lalu pasang lagi perubahan yang gagal supaya tidak hilang dari layar.
      const sisa = Object.fromEntries(Object.entries(ubah).filter(([id]) => h.gagal.some((g) => g.siswaId === id)));
      await muat();
      if (Object.keys(sisa).length) setUbah(sisa);
      onTersimpan();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan.");
    } finally {
      setSibuk(false);
    }
  }

  if (!data) {
    return <div className={kartu}>{galat ? <p className={pesanGalat}>{galat}</p> : <p className="py-6 text-center text-sm text-muted">Memuat grid...</p>}</div>;
  }
  if (data.baris.length === 0) {
    return <div className={`${kartu} text-center text-sm text-muted`}>Belum ada anak aktif di sesi ini.</div>;
  }

  return (
    <div className={`${kartu} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          Klik kotak untuk berganti: <b className="text-ink">–</b> → <b className="text-ok">✓ Tercapai</b> → <b className="text-ink">B Belum</b> → –.
          Klik judul kolom untuk menandai satu kemampuan Tercapai bagi semua anak.
        </p>
        <div className="flex items-center gap-2">
          {jumlahUbah > 0 && (
            <button type="button" className={`${tombolKecil}`} disabled={sibuk} onClick={() => setUbah({})}>
              Batalkan
            </button>
          )}
          <button type="button" className={tombolUtamaKecil} disabled={sibuk || jumlahUbah === 0} onClick={() => void simpan()}>
            {sibuk ? "Menyimpan..." : jumlahUbah ? `Simpan ${jumlahUbah} perubahan` : "Tidak ada perubahan"}
          </button>
        </div>
      </div>
      {galat && <p className={pesanGalat}>{galat}</p>}
      {info && <p className={pesanOk}>{info}</p>}
      {gagal.length > 0 && (
        <ul className={`${pesanGalat} space-y-0.5`}>
          {gagal.map((g) => (
            <li key={g.siswaId}>
              {g.namaAnak}: {g.pesan}
            </li>
          ))}
        </ul>
      )}

      <div className="overflow-x-auto" data-lenis-prevent>
        <table className="border-separate border-spacing-1 text-left text-xs">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 min-w-36 bg-white px-2 align-bottom text-[11px] uppercase tracking-wide text-muted">Anak</th>
              {data.kolom.map((k, i) => (
                <th key={k.id} className="w-11 align-bottom">
                  <button
                    type="button"
                    onClick={() => tandaiSemua(k.id, k.judul)}
                    title={`${k.judul}\nKlik: tandai Tercapai untuk semua anak`}
                    className="flex h-36 w-11 cursor-pointer items-end justify-center rounded-lg px-1 pb-1 hover:bg-lemon"
                  >
                    <span className="max-h-full overflow-hidden text-ellipsis whitespace-nowrap text-[11px] font-semibold text-ink [writing-mode:vertical-rl] rotate-180">
                      {i + 1}. {k.judul}
                    </span>
                  </button>
                </th>
              ))}
              <th className="px-2 align-bottom text-[11px] uppercase tracking-wide text-muted">✓</th>
            </tr>
          </thead>
          <tbody>
            {data.baris.map((b) => {
              const tercapai = data.kolom.filter((k) => nilaiSel(b.siswaId, k.id) === "tercapai").length;
              const adaUbah = Boolean(ubah[b.siswaId]);
              return (
                <tr key={b.siswaId}>
                  <th className="sticky left-0 z-10 bg-white px-2 py-1 text-left font-normal">
                    <button type="button" className="cursor-pointer text-left text-sm font-semibold text-ink hover:text-violet" onClick={async () => {
                        if (
                          jumlahUbah &&
                          !(await konfirmasi({
                            judul: "Buka tanpa menyimpan?",
                            pesan: "Ada perubahan grid yang belum disimpan.",
                            labelOk: "Lanjutkan",
                            bahaya: true,
                          }))
                        )
                          return;
                        onBukaAnak(b.siswaId);
                      }}>
                      {b.namaAnak}
                      {adaUbah && <span className="ml-1 text-violet" title="Ada perubahan belum disimpan">●</span>}
                    </button>
                    <span className="block text-[11px] text-muted">
                      {b.alasanTerkunci ?? (b.status === "draf" ? "Draf" : "Belum dimulai")}
                    </span>
                  </th>
                  {data.kolom.map((k) => {
                    const v = nilaiSel(b.siswaId, k.id);
                    const diubah = ubah[b.siswaId]?.[k.id] !== undefined;
                    return (
                      <td key={k.id} className="p-0">
                        <button
                          type="button"
                          disabled={!b.bolehUbah || sibuk}
                          onClick={() => klikSel(b.siswaId, k.id, k.judul, b.namaAnak, b.tercapaiLalu)}
                          aria-label={`${b.namaAnak}, ${k.judul}: ${SEL[v].label}`}
                          className={`h-10 w-11 cursor-pointer rounded-lg text-sm font-semibold transition-colors disabled:cursor-default disabled:opacity-45 ${SEL[v].kelas} ${
                            diubah ? "ring-2 ring-violet ring-offset-1" : ""
                          }`}
                        >
                          {SEL[v].teks}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-2 text-sm font-semibold text-ink">
                    {tercapai}
                    <span className="text-muted">/{data.kolom.length}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-muted">
        Catatan guru dan tombol Terbitkan ada di panel per anak (klik nama anak). Kotak bergaris ungu = belum disimpan.
      </p>
    </div>
  );
}
