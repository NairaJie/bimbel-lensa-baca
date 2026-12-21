"use client";

import { IkonMata, IkonUbah } from "@/components/TombolIkon";
import { useRef, useCallback, useEffect, useMemo, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import PenilaianGrid from "@/components/PenilaianGrid";
import RapotView, { LABEL_NILAI } from "@/components/RapotView";
import TabPil from "@/components/TabPil";
import { TombolCetakSesi, TombolKirimWa, TombolUnduhRapot } from "@/components/TombolRapot";
import { inputIsi, kartu, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { Periode } from "@/lib/periodeStore";
import type { BarisPenilaian, DetailRapot, Snapshot, StatusNilai } from "@/lib/rapotStore";
import type { JadwalConfig } from "@/lib/slotHelper";

// Menu Penilaian (guru dan Master): UC-R01, R03..R09, N02 (status dilihat orang tua).
type Props = { config: JadwalConfig; admin: boolean; onTidakSah: () => void; onBukaProfil: () => void };
type FilterStatus = "" | "belum" | "draf" | "terbit" | "dilewati";

const LABEL_STATUS: Record<Exclude<FilterStatus, "">, string> = {
  belum: "Belum dimulai",
  draf: "Draf",
  terbit: "Terbit",
  dilewati: "Dilewati",
};
const WARNA_STATUS: Record<Exclude<FilterStatus, "">, string> = {
  belum: "bg-lilac-soft text-muted",
  draf: "bg-lemon text-ink",
  terbit: "bg-mint text-ok",
  dilewati: "bg-lilac text-muted",
};

function statusBaris(b: BarisPenilaian): Exclude<FilterStatus, ""> {
  return b.status ?? "belum";
}

function waktu(iso: string | null) {
  if (!iso) return "";
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

export default function PenilaianEditor({ config, admin, onTidakSah: onTidakSahProp, onBukaProfil }: Props) {
  // Fungsi dari dashboard berganti identitas tiap render; simpan di ref supaya data tidak dimuat ulang (isian hilang).
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const onTidakSah = useCallback(() => tidakSahRef.current(), []);
  const [periodeList, setPeriodeList] = useState<Periode[] | null>(null);
  const [periodeId, setPeriodeId] = useState("");
  const [items, setItems] = useState<BarisPenilaian[] | null>(null);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [filterPengajar, setFilterPengajar] = useState("");
  const [filterSesi, setFilterSesi] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("");
  const [cari, setCari] = useState("");
  const [bukaSiswa, setBukaSiswa] = useState<string | null>(null);
  const [mode, setMode] = useState<"anak" | "grid">("anak");
  const [versiGrid, setVersiGrid] = useState(0);

  const sesiPerId = useMemo(() => new Map(config.sesi.map((s) => [s.id, s] as const)), [config]);
  const labelSesi = useCallback(
    (id: string) => {
      const s = sesiPerId.get(id);
      return s ? `${s.pengajar} · ${s.kelas} (${s.mulai}–${s.selesai})` : "Sesi tidak ada di jadwal";
    },
    [sesiPerId],
  );

  const muatPeriode = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/periode", { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json()) as { items?: Periode[]; bawaanId?: string | null; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat periode.");
      setPeriodeList(data.items);
      setPeriodeId((lama) => lama || data.bawaanId || "");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat periode.");
    }
  }, [onTidakSah]);

  const muatDaftar = useCallback(async () => {
    if (!periodeId) return;
    try {
      const res = await fetch(`/api/admin/rapot?periode=${periodeId}`, { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json()) as { items?: BarisPenilaian[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat daftar penilaian.");
      setItems(data.items);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat daftar penilaian.");
    }
  }, [periodeId, onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muatPeriode();
  }, [muatPeriode]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setItems(null);
    void muatDaftar();
  }, [muatDaftar]);

  const periode = periodeList?.find((p) => p.id === periodeId) ?? null;
  const sesiPengajar = config.sesi.filter((s) => !filterPengajar || s.pengajar === filterPengajar);
  const sesiBerisi = sesiPengajar.filter((s) => (items ?? []).some((b) => b.sesiId === s.id));

  // Saringan pengajar/sesi dipakai untuk progres; saringan status dan cari hanya untuk tabel.
  const dalamKelas = useMemo(
    () =>
      (items ?? []).filter((b) => {
        const s = sesiPerId.get(b.sesiId);
        if (filterPengajar && s?.pengajar !== filterPengajar) return false;
        if (filterSesi && b.sesiId !== filterSesi) return false;
        return true;
      }),
    [items, filterPengajar, filterSesi, sesiPerId],
  );
  const hitung = useMemo(() => {
    const h = { belum: 0, draf: 0, terbit: 0, dilewati: 0 };
    for (const b of dalamKelas) h[statusBaris(b)] += 1;
    return h;
  }, [dalamKelas]);
  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return dalamKelas.filter(
      (b) => (!filterStatus || statusBaris(b) === filterStatus) && (!q || b.namaAnak.toLowerCase().includes(q) || b.namaOrtu.toLowerCase().includes(q)),
    );
  }, [dalamKelas, filterStatus, cari]);
  const siapTerbit = dalamKelas.filter((b) => b.status === "draf" && b.ringkas && b.ringkas.belum_dinilai < b.ringkas.total).length;
  const totalKelas = dalamKelas.length || 1;

  async function terbitMassal() {
    if (!periode) return;
    const lingkup = filterSesi ? labelSesi(filterSesi) : filterPengajar ? `semua sesi ${filterPengajar}` : "semua sesi";
    if (
      !(await konfirmasi({
        judul: "Terbitkan rapot massal?",
        pesan: `Terbitkan ${siapTerbit} draf yang sudah berisi nilai (${lingkup}, ${periode.nama})? Draf yang masih kosong dilewati. Rapot langsung terlihat orang tua.`,
        labelOk: "Terbitkan",
        bahaya: false,
      }))
    )
      return;
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      // Saringan pengajar tanpa sesi: terbitkan per sesi milik pengajar itu.
      const daftarSesi = filterSesi ? [filterSesi] : filterPengajar ? sesiPengajar.map((s) => s.id) : [null];
      let terbit = 0;
      let kosong = 0;
      for (const sesiId of daftarSesi) {
        const res = await fetch("/api/admin/rapot", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aksi: "terbit_massal", periodeId, sesiId }),
        });
        if (res.status === 401) return onTidakSah();
        const data = (await res.json().catch(() => ({}))) as { terbit?: number; kosong?: number; error?: string };
        if (!res.ok) {
          setGalat(data.error || "Gagal menerbitkan.");
          if (res.status === 422) setInfo("");
          break;
        }
        terbit += data.terbit ?? 0;
        kosong += data.kosong ?? 0;
      }
      if (terbit || kosong) setInfo(`${terbit} rapot diterbitkan.${kosong ? ` ${kosong} draf masih kosong, belum diterbitkan.` : ""}`);
      await muatDaftar();
    } finally {
      setSibuk(false);
    }
  }

  if (periodeList && periodeList.length === 0) {
    return (
      <div className={`${kartu} text-center`}>
        <p className="font-display text-lg font-bold text-ink">Belum ada periode rapot</p>
        <p className="mt-1 text-sm text-muted">
          {admin ? "Buat periode pertama di menu Indikator & Periode." : "Minta Master membuat periode rapot terlebih dahulu."}
        </p>
      </div>
    );
  }

  const urutanTampil = tampil.map((b) => b.siswaId);

  return (
    <div className="space-y-4">
      <div className={`${kartu} space-y-3`}>
        <div className="grid gap-2 md:grid-cols-[14rem_12rem_minmax(0,1fr)]">
          <select value={periodeId} onChange={(e) => setPeriodeId(e.target.value)} className={`${inputIsi} !mt-0 font-bold`} aria-label="Periode">
            {(periodeList ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
                {p.ditutup ? " (ditutup)" : ""}
              </option>
            ))}
          </select>
          <select
            value={filterPengajar}
            onChange={(e) => {
              setFilterPengajar(e.target.value);
              setFilterSesi("");
            }}
            className={`${inputIsi} !mt-0`}
            aria-label="Pengajar"
          >
            <option value="">Semua pengajar</option>
            {config.pengajar.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <select value={filterSesi} onChange={(e) => setFilterSesi(e.target.value)} className={`${inputIsi} !mt-0`} aria-label="Sesi">
            <option value="">Semua sesi</option>
            {sesiPengajar.map((s) => (
              <option key={s.id} value={s.id}>
                {labelSesi(s.id)}
              </option>
            ))}
          </select>
        </div>

        {periode?.ditutup && (
          <p className="rounded-xl bg-lilac px-3 py-2 text-xs font-bold text-ink">
            Periode ini sudah ditutup. {admin ? "Sebagai Master, Anda masih bisa mengoreksi." : "Rapot hanya bisa dilihat."}
          </p>
        )}

        {/* Progres (UC-R09) */}
        <div>
          <div className="flex h-2.5 overflow-hidden rounded-full bg-lilac-soft">
            <div className="bg-ok" style={{ width: `${(hitung.terbit / totalKelas) * 100}%` }} />
            <div className="bg-[#e7c33f]" style={{ width: `${(hitung.draf / totalKelas) * 100}%` }} />
            <div className="bg-lilac" style={{ width: `${(hitung.dilewati / totalKelas) * 100}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <TabPil
              label="Status rapot"
              nilai={filterStatus}
              onPilih={setFilterStatus}
              opsi={(["", "belum", "draf", "terbit", "dilewati"] as const).map((s) => ({
                id: s,
                label: s ? LABEL_STATUS[s] : "Semua",
                jumlah: s ? hitung[s] : dalamKelas.length,
              }))}
            />
            <div className="flex flex-wrap items-center gap-2">
              {filterSesi && periode && hitung.terbit > 0 && (
                <TombolCetakSesi
                  periodeId={periodeId}
                  sesiId={filterSesi}
                  namaBerkas={`rapot-${filterSesi}-${periode.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`}
                  className={`${tombolKecil} !bg-lilac-soft`}
                />
              )}
              <button type="button" disabled={sibuk || siapTerbit === 0} onClick={() => void terbitMassal()} className={tombolUtamaKecil}>
                {sibuk ? "Menerbitkan..." : `Terbitkan semua yang siap (${siapTerbit})`}
              </button>
            </div>
          </div>
        </div>
      </div>

      {galat && (
        <p className={pesanGalat} role="alert">
          {galat}{" "}
          {galat.includes("Profil Saya") && (
            <button type="button" className="ml-1 underline" onClick={onBukaProfil}>
              Buka Profil Saya
            </button>
          )}
        </p>
      )}
      {info && <p className={pesanOk} role="status">{info}</p>}

      <div className="flex flex-wrap items-center gap-2">
        <TabPil
          label="Tampilan penilaian"
          latar="putih"
          nilai={mode}
          onPilih={setMode}
          opsi={[
            { id: "anak", label: "Per anak" },
            { id: "grid", label: "Grid satu sesi" },
          ]}
        />
        {mode === "grid" && filterSesi && (
          <span className="flex items-center gap-1.5 rounded-full bg-lilac-soft py-1 pl-3 pr-1 text-xs font-bold text-ink">
            {labelSesi(filterSesi)}
            <button
              type="button"
              onClick={() => setFilterSesi("")}
              className="cursor-pointer rounded-full bg-white px-2.5 py-1 text-[11px] text-violet hover:bg-lemon"
            >
              Ganti sesi
            </button>
          </span>
        )}
      </div>

      {mode === "grid" ? (
        filterSesi && periodeId ? (
          <PenilaianGrid
            key={`${periodeId}-${filterSesi}-${versiGrid}`}
            periodeId={periodeId}
            sesiId={filterSesi}
            onTidakSah={onTidakSah}
            onTersimpan={() => void muatDaftar()}
            onBukaAnak={(id) => setBukaSiswa(id)}
          />
        ) : (
          <div className={kartu}>
            <p className="font-display text-lg font-bold text-ink">Pilih sesi yang mau dinilai</p>
            <p className="mb-3 text-xs text-muted">Grid menampilkan semua anak di satu sesi sekaligus. Klik salah satu sesi.</p>
            {sesiBerisi.length === 0 ? (
              <p className="text-sm text-muted">Belum ada anak di sesi mana pun untuk saringan ini.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {sesiBerisi.map((x) => {
                  const anak = (items ?? []).filter((b) => b.sesiId === x.id);
                  const draf = anak.filter((b) => statusBaris(b) === "belum" || statusBaris(b) === "draf").length;
                  return (
                    <button
                      key={x.id}
                      type="button"
                      onClick={() => setFilterSesi(x.id)}
                      className="flex cursor-pointer items-center justify-between gap-3 rounded-panel bg-lilac-soft/70 px-3.5 py-3 text-left hover:bg-lemon"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-ink">{x.kelas}</span>
                        <span className="block text-xs text-muted">
                          {x.pengajar} · {x.mulai}–{x.selesai}
                        </span>
                      </span>
                      <span className="shrink-0 text-right text-xs font-bold">
                        <span className="block text-ink">{anak.length} anak</span>
                        <span className={draf ? "text-[#a87a00]" : "text-ok"}>{draf ? `${draf} belum terbit` : "semua terbit"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {sesiPengajar.length > sesiBerisi.length && (
              <p className="mt-2 text-[11px] text-muted">{sesiPengajar.length - sesiBerisi.length} sesi tanpa anak tidak ditampilkan.</p>
            )}
          </div>
        )
      ) : (
      <div className={kartu}>
        <input type="search" placeholder="Cari nama anak atau orang tua" value={cari} onChange={(e) => setCari(e.target.value)} className={`${inputIsi} !mt-0 sm:max-w-sm`} aria-label="Cari anak" />
        <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Anak</th>
              <th className="px-3 py-2">Sesi</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Tercapai</th>
              <th className="px-3 py-2">Orang tua</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {items === null ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
            ) : tampil.length === 0 ? (
              <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Tidak ada siswa yang cocok.</td></tr>
            ) : (
              tampil.map((b) => {
                const st = statusBaris(b);
                return (
                  <tr key={b.siswaId} onClick={() => setBukaSiswa(b.siswaId)} className="cursor-pointer border-t border-lilac/60 hover:bg-lilac-soft">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">{b.namaAnak}</p>
                      <p className="text-xs text-muted">
                        {b.namaOrtu || "-"}
                        {b.statusSiswa !== "aktif" && <> · {b.statusSiswa}</>}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">{labelSesi(b.sesiId)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${WARNA_STATUS[st]}`}>{LABEL_STATUS[st]}</span>
                      {b.diperbaruiSetelahTerbit && <span className="mt-1 block text-[11px] text-muted">Diperbarui {waktu(b.diperbaruiSetelahTerbit)}</span>}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {b.ringkas ? (
                        <>
                          <b>{b.ringkas.tercapai}</b>/{b.ringkas.total}
                          {b.ringkas.belum_dinilai > 0 && b.status === "draf" && <span className="block text-muted">{b.ringkas.belum_dinilai} belum dinilai</span>}
                        </>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {b.status === "terbit" ? (
                        b.dilihatOrtuPada ? (
                          <span className="font-bold text-ok">Dilihat {waktu(b.dilihatOrtuPada)}</span>
                        ) : (
                          <span className="text-muted">Belum dilihat</span>
                        )
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                      {b.status === "terbit" &&
                        (b.waDikirimPada ? (
                          <span className="block text-[11px] text-muted">WA {waktu(b.waDikirimPada)}</span>
                        ) : (
                          <span className="block text-[11px] font-bold text-[#b4235a]">Belum dikabari</span>
                        ))}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex" aria-hidden title={st === "terbit" ? "Lihat rapot" : "Isi nilai"}>
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-lilac-soft text-violet">
                          {st === "terbit" ? <IkonMata /> : <IkonUbah />}
                        </span>
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>
      </div>
      )}

      {bukaSiswa && periodeId && (
        <PanelRapot
          key={`${bukaSiswa}:${periodeId}`}
          siswaId={bukaSiswa}
          periodeId={periodeId}
          urutan={urutanTampil}
          labelSesi={labelSesi}
          onPindah={(id) => setBukaSiswa(id)}
          onTutup={() => {
            setBukaSiswa(null);
            void muatDaftar();
            setVersiGrid((v) => v + 1);
          }}
          onBerubah={() => void muatDaftar()}
          onTidakSah={onTidakSah}
          onBukaProfil={() => {
            setBukaSiswa(null);
            onBukaProfil();
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Panel isi nilai satu siswa
// ---------------------------------------------------------------------------------------------------------------

const PILIHAN: { v: StatusNilai; label: string; aktif: string }[] = [
  { v: "tercapai", label: "Tercapai", aktif: "bg-ok text-white shadow-[0_3px_0_0_#1f7a4f]" },
  { v: "belum_tercapai", label: "Belum", aktif: "bg-[#e7c33f] text-ink shadow-[0_3px_0_0_#b8961c]" },
  { v: "belum_dinilai", label: "–", aktif: "bg-muted text-white shadow-[0_3px_0_0_#4b4470]" },
];

function PanelRapot({
  siswaId,
  periodeId,
  urutan,
  labelSesi,
  onPindah,
  onTutup,
  onBerubah,
  onTidakSah,
  onBukaProfil,
}: {
  siswaId: string;
  periodeId: string;
  urutan: string[];
  labelSesi: (id: string) => string;
  onPindah: (siswaId: string) => void;
  onTutup: () => void;
  onBerubah: () => void;
  onTidakSah: () => void;
  onBukaProfil: () => void;
}) {
  const [rapot, setRapot] = useState<DetailRapot | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [nilai, setNilai] = useState<Record<string, StatusNilai>>({});
  const [catatan, setCatatan] = useState("");
  const [galat, setGalat] = useState("");
  const [kodeGalat, setKodeGalat] = useState(0);
  const [info, setInfo] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [pratinjau, setPratinjau] = useState(false);
  const [tarik, setTarik] = useState<string | null>(null);

  const terapkan = useCallback((r: DetailRapot, snap: Snapshot | null) => {
    setRapot(r);
    setSnapshot(snap);
    setNilai(Object.fromEntries(r.nilai.map((n) => [n.indikatorId, n.status])));
    setCatatan(r.catatanGuru);
  }, []);

  const muat = useCallback(async () => {
    setGalat("");
    setKodeGalat(0);
    try {
      const res = await fetch("/api/admin/rapot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "buka", siswaId, periodeId }),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { rapot?: DetailRapot; error?: string };
      if (!res.ok || !data.rapot) throw new Error(data.error || "Gagal membuka rapot.");
      let snap: Snapshot | null = null;
      if (data.rapot.status === "terbit") {
        const r2 = await fetch(`/api/admin/rapot/${data.rapot.id}`, { cache: "no-store" });
        snap = ((await r2.json().catch(() => ({}))) as { snapshot?: Snapshot }).snapshot ?? null;
      }
      terapkan(data.rapot, snap);
      onBerubah();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuka rapot.");
    }
    // onBerubah sengaja tidak masuk dependensi: cukup sekali saat panel dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [siswaId, periodeId, onTidakSah, terapkan]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  const berubah = useMemo(() => {
    if (!rapot) return false;
    if (catatan.trim() !== rapot.catatanGuru.trim()) return true;
    return rapot.nilai.some((n) => nilai[n.indikatorId] !== n.status);
  }, [rapot, nilai, catatan]);

  const idx = urutan.indexOf(siswaId);
  const berikut = idx >= 0 && idx < urutan.length - 1 ? urutan[idx + 1] : null;

  async function tutup() {
    if (
      berubah &&
      !(await konfirmasi({
        judul: "Tutup tanpa menyimpan?",
        pesan: "Ada perubahan yang belum disimpan.",
        labelOk: "Tutup tanpa simpan",
        bahaya: true,
      }))
    )
      return;
    onTutup();
  }

  async function kirim(url: string, metode: string, badan: object): Promise<{ rapot: DetailRapot; snapshot: Snapshot | null } | null> {
    setSibuk(true);
    setGalat("");
    setKodeGalat(0);
    setInfo("");
    try {
      const res = await fetch(url, { method: metode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as { rapot?: DetailRapot; snapshot?: Snapshot | null; error?: string };
      if (!res.ok || !data.rapot) {
        setGalat(data.error || "Gagal menyimpan.");
        setKodeGalat(res.status);
        return null;
      }
      return { rapot: data.rapot, snapshot: data.snapshot ?? null };
    } catch {
      setGalat("Gagal terhubung ke server.");
      return null;
    } finally {
      setSibuk(false);
    }
  }

  async function simpan(): Promise<DetailRapot | null> {
    if (!rapot) return null;
    if (
      rapot.status === "terbit" &&
      !(await konfirmasi({
        judul: "Ubah rapot terbit?",
        pesan: "Rapot ini sudah terbit. Perubahan langsung terlihat orang tua dan rapot diberi label Diperbarui.",
        labelOk: "Simpan perubahan",
        bahaya: false,
      }))
    ) {
      return null;
    }
    const diubah = Object.fromEntries(rapot.nilai.filter((n) => nilai[n.indikatorId] !== n.status).map((n) => [n.indikatorId, nilai[n.indikatorId]]));
    const hasil = await kirim(`/api/admin/rapot/${rapot.id}`, "PUT", { versi: rapot.versi, catatanGuru: catatan, nilai: diubah });
    if (!hasil) return null;
    let snap = hasil.snapshot;
    if (hasil.rapot.status === "terbit") {
      const r2 = await fetch(`/api/admin/rapot/${hasil.rapot.id}`, { cache: "no-store" });
      snap = ((await r2.json().catch(() => ({}))) as { snapshot?: Snapshot }).snapshot ?? null;
    }
    terapkan(hasil.rapot, snap);
    setInfo("Tersimpan.");
    onBerubah();
    return hasil.rapot;
  }

  async function terbitkan() {
    if (!rapot) return;
    let r: DetailRapot | null = rapot;
    if (berubah) r = await simpan();
    if (!r) return;
    const semuaKosong = r.nilai.every((n) => n.status === "belum_dinilai");
    const peringatan = [
      semuaKosong ? "semua indikator masih \"–\"" : "",
      !r.catatanGuru.trim() ? "catatan guru masih kosong" : "",
    ].filter(Boolean);
    const pesan = peringatan.length
      ? `Perhatian: ${peringatan.join(" dan ")}. Tetap terbitkan rapot ${r.siswa.nama}?`
      : `Terbitkan rapot ${r.siswa.nama} untuk ${r.periode.nama}? Rapot langsung terlihat di akun orang tua, dengan tanda tangan Anda.`;
    if (
      !(await konfirmasi({
        judul: "Terbitkan rapot?",
        pesan,
        labelOk: "Terbitkan",
        bahaya: false,
      }))
    )
      return;
    const hasil = await kirim(`/api/admin/rapot/${r.id}`, "POST", { aksi: "terbit", versi: r.versi });
    if (hasil) {
      terapkan(hasil.rapot, hasil.snapshot);
      setInfo("Rapot diterbitkan dan sudah terlihat di akun orang tua.");
      onBerubah();
    }
  }

  async function aksi(nama: "lewati" | "batal_lewati") {
    if (!rapot) return;
    if (
      nama === "lewati" &&
      !(await konfirmasi({
        judul: "Lewati rapot?",
        pesan: `Lewati rapot ${rapot.siswa.nama} untuk ${rapot.periode.nama}? Cocok untuk anak yang baru masuk beberapa hari. Rapot tidak tampil ke orang tua.`,
        labelOk: "Lewati rapot",
        bahaya: true,
      }))
    )
      return;
    const hasil = await kirim(`/api/admin/rapot/${rapot.id}`, "POST", { aksi: nama });
    if (hasil) {
      terapkan(hasil.rapot, hasil.snapshot);
      onBerubah();
    }
  }

  async function kirimTarik() {
    if (!rapot || tarik === null) return;
    const hasil = await kirim(`/api/admin/rapot/${rapot.id}`, "POST", { aksi: "tarik", alasan: tarik });
    if (hasil) {
      setTarik(null);
      terapkan(hasil.rapot, hasil.snapshot);
      setInfo("Rapot ditarik kembali menjadi draf dan tidak terlihat orang tua lagi.");
      onBerubah();
    }
  }

  async function lanjut() {
    if (!berikut) return;
    if (berubah) {
      const ok = await simpan();
      if (!ok) return;
    }
    onPindah(berikut);
  }

  async function pilihNilai(indikatorId: string, v: StatusNilai, statusLalu: StatusNilai | null, judul: string) {
    if (statusLalu === "tercapai" && v === "belum_tercapai" && nilai[indikatorId] === "tercapai") {
      if (
        !(await konfirmasi({
          judul: "Turunkan status nilai?",
          pesan: `"${judul}" sudah Tercapai di rapot sebelumnya. Yakin diubah menjadi Belum Tercapai?`,
          labelOk: "Ya, ubah",
          bahaya: true,
        }))
      )
        return;
    }
    setNilai((n) => ({ ...n, [indikatorId]: v }));
  }

  const ringkas = rapot
    ? rapot.nilai.reduce(
        (a, n) => {
          a[nilai[n.indikatorId] ?? n.status] += 1;
          return a;
        },
        { tercapai: 0, belum_tercapai: 0, belum_dinilai: 0 } as Record<StatusNilai, number>,
      )
    : null;
  const bolehUbah = rapot?.bolehUbah ?? false;

  return (
    <ModalAdmin
      posisi="kanan"
      lebar="max-w-2xl"
      onTutup={tutup}
      judul={rapot ? rapot.siswa.nama : "Memuat..."}
      subjudul={
        rapot && (
          <span className="flex flex-wrap items-center gap-1.5">
            <span>{rapot.periode.nama}</span>
            <span>·</span>
            <span>{labelSesi(rapot.siswa.sesiId)}</span>
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${WARNA_STATUS[rapot.status]}`}>{LABEL_STATUS[rapot.status]}</span>
          </span>
        )
      }
    >
      {!rapot ? (
        galat ? <p className={pesanGalat}>{galat}</p> : <p className="py-10 text-center text-sm text-muted">Memuat rapot...</p>
      ) : pratinjau && snapshot ? (
        <div className="space-y-3">
          <button type="button" className={`${tombolKecil} !bg-lilac-soft`} onClick={() => setPratinjau(false)}>
            ‹ Kembali ke penilaian
          </button>
          <div className="rounded-card border border-lilac">
            <RapotView snapshot={snapshot} ttdUrl={`/api/admin/rapot/${rapot.id}/ttd`} />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {rapot.status === "terbit" && (
            <div className="rounded-xl bg-mint/60 px-3 py-2 text-xs text-ink">
              <b>Terbit</b> {waktu(rapot.diterbitkanPada)} oleh {rapot.diterbitkanOleh ?? "-"}
              {rapot.diperbaruiSetelahTerbit && <> · diperbarui {waktu(rapot.diperbaruiSetelahTerbit)}</>} ·{" "}
              {rapot.dilihatOrtuPada ? <b className="text-ok">dilihat orang tua {waktu(rapot.dilihatOrtuPada)}</b> : "belum dilihat orang tua"}
              {snapshot && (
                <button type="button" className="ml-2 font-bold text-violet underline" onClick={() => setPratinjau(true)}>
                  Lihat seperti orang tua
                </button>
              )}
              {snapshot && (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <TombolKirimWa
                    rapotId={rapot.id}
                    snapshot={snapshot}
                    namaOrtu={rapot.siswa.namaOrtu}
                    noHp={rapot.siswa.noHp}
                    baruTercapai={rapot.nilai.filter((n) => n.status === "tercapai" && n.statusLalu !== "tercapai").map((n) => n.judul)}
                    className={`${tombolUtamaKecil} !bg-[#1f9d55]`}
                    onTerkirim={() => {
                      setRapot((r) => (r ? { ...r, waDikirimPada: new Date().toISOString() } : r));
                      onBerubah();
                    }}
                  />
                  <TombolUnduhRapot snapshot={snapshot} ttdUrl={`/api/admin/rapot/${rapot.id}/ttd`} className={tombolKecil} />
                  <span className="text-[11px] text-muted">
                    {rapot.waDikirimPada ? `WA dikirim ${waktu(rapot.waDikirimPada)}` : "Orang tua belum dikabari lewat WA"}
                  </span>
                </div>
              )}
            </div>
          )}
          {rapot.alasanTerkunci && <p className="rounded-xl bg-lilac px-3 py-2 text-xs font-bold text-ink">{rapot.alasanTerkunci}</p>}

          {ringkas && (
            <p className="text-xs text-muted">
              <b className="text-ok">{ringkas.tercapai} Tercapai</b> · <b className="text-ink">{ringkas.belum_tercapai} Belum</b> ·{" "}
              {ringkas.belum_dinilai} belum dinilai (–)
            </p>
          )}

          <ol className="space-y-2">
            {rapot.nilai.map((n, i) => {
              const v = nilai[n.indikatorId] ?? n.status;
              return (
                <li key={n.indikatorId} className="rounded-2xl border border-lilac/80 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-snug text-ink">
                        <span className="mr-1 text-muted">{i + 1}.</span>
                        {n.judul}
                      </p>
                      {n.rincian && <p className="text-xs leading-snug text-muted">{n.rincian}</p>}
                      {n.statusLalu === "tercapai" && <p className="mt-0.5 text-[11px] font-bold text-ok">Sudah tercapai di periode lalu</p>}
                    </div>
                    <div className="flex shrink-0 gap-1" role="radiogroup" aria-label={n.judul}>
                      {PILIHAN.map((p) => (
                        <button
                          key={p.v}
                          type="button"
                          role="radio"
                          aria-checked={v === p.v}
                          disabled={!bolehUbah || sibuk}
                          onClick={() => pilihNilai(n.indikatorId, p.v, n.statusLalu, n.judul)}
                          title={LABEL_NILAI[p.v]}
                          className={`min-w-11 cursor-pointer rounded-xl px-3 py-2 text-xs font-bold transition-colors disabled:cursor-default ${
                            v === p.v ? p.aktif : "bg-lilac-soft text-muted hover:bg-lilac"
                          } ${!bolehUbah && v !== p.v ? "opacity-40" : ""}`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>

          <label className="block text-xs font-bold text-ink">
            Catatan guru untuk orang tua
            <textarea
              className={`${inputIsi} min-h-24`}
              maxLength={1000}
              value={catatan}
              disabled={!bolehUbah}
              onChange={(e) => setCatatan(e.target.value)}
              placeholder="Contoh: Ananda sudah lancar membaca 2 suku kata. Di rumah bisa dilatih membaca buku cerita pendek."
            />
            <span className="mt-1 block text-right font-medium text-muted">{catatan.length}/1000</span>
          </label>

          {tarik !== null && (
            <div className="space-y-2 rounded-2xl bg-pink/50 p-3">
              <label className="block text-xs font-bold text-ink">
                Alasan menarik rapot (wajib, tercatat di log)
                <input className={inputIsi} value={tarik} maxLength={200} onChange={(e) => setTarik(e.target.value)} placeholder="Contoh: salah memasukkan nilai anak lain" autoFocus />
              </label>
              <div className="flex gap-2">
                <button type="button" disabled={sibuk} className={`${tombolKecil} !bg-pink`} onClick={() => void kirimTarik()}>
                  Tarik kembali
                </button>
                <button type="button" className={`${tombolKecil} !bg-white`} onClick={() => setTarik(null)}>
                  Batal
                </button>
              </div>
            </div>
          )}

          {(galat || info) && (
            <div>
              {galat && (
                <p className={pesanGalat} role="alert">
                  {galat}
                  {kodeGalat === 409 && (
                    <button type="button" className="ml-2 underline" onClick={() => void muat()}>
                      Muat ulang
                    </button>
                  )}
                  {kodeGalat === 422 && galat.includes("Profil Saya") && (
                    <button type="button" className="ml-2 underline" onClick={onBukaProfil}>
                      Buka Profil Saya
                    </button>
                  )}
                </p>
              )}
              {info && <p className={pesanOk} role="status">{info}</p>}
            </div>
          )}

          {/* Tombol aksi menempel di bawah panel */}
          <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center justify-between gap-2 border-t border-lilac/70 bg-white px-5 py-3">
            <div className="flex flex-wrap gap-1.5">
              {rapot.status === "draf" && bolehUbah && (
                <button type="button" disabled={sibuk} className={`${tombolKecil} !bg-lilac-soft`} onClick={() => void aksi("lewati")}>
                  Lewati periode ini
                </button>
              )}
              {rapot.status === "dilewati" && rapot.alasanTerkunci && !rapot.periode.ditutup && (
                <button type="button" disabled={sibuk} className={`${tombolKecil} !bg-lilac-soft`} onClick={() => void aksi("batal_lewati")}>
                  Batalkan Lewati
                </button>
              )}
              {rapot.status === "terbit" && bolehUbah && tarik === null && (
                <button type="button" disabled={sibuk} className={`${tombolKecil} !bg-lilac-soft hover:!bg-pink`} onClick={() => setTarik("")}>
                  Tarik kembali
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {bolehUbah && (rapot.status !== "terbit" || berubah) && (
                <button type="button" disabled={sibuk || !berubah} className={`${tombolKecil} !bg-lilac-soft`} onClick={() => void simpan()}>
                  {rapot.status === "terbit" ? "Simpan perubahan" : berubah ? "Simpan draf" : "Tersimpan"}
                </button>
              )}
              {rapot.status === "draf" && bolehUbah && (
                <button type="button" disabled={sibuk} className={tombolUtamaKecil} onClick={() => void terbitkan()}>
                  Terbitkan
                </button>
              )}
              {berikut && (
                <button type="button" disabled={sibuk} className={`${tombolKecil} !bg-violet !text-white`} onClick={() => void lanjut()}>
                  {berubah ? "Simpan & siswa berikutnya ›" : "Siswa berikutnya ›"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </ModalAdmin>
  );
}
