"use client";

import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import ImporSiswa from "@/components/ImporSiswa";
import HasilAkunMassal from "@/components/HasilAkunMassal";
import TabPil from "@/components/TabPil";
import TombolIkon, { IkonAkun, IkonBuka, IkonUnduh, IkonUnggah } from "@/components/TombolIkon";
import type { HasilMassalOrtu } from "@/lib/akunStore";
import KotakAkunOrtu, { type InfoAkunOrtu } from "@/components/KotakAkunOrtu";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import { inputIsi, kartu, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { SiswaLengkap, StatusSiswa } from "@/lib/siswaStore";
import type { JadwalConfig } from "@/lib/slotHelper";

// pilihAwal: id anak yang langsung dibuka, atau "baru" untuk langsung membuka form tambah anak (dari menu Isi Kelas).
type Props = { config: JadwalConfig; admin: boolean; pilihAwal?: string | null; onBerubah: () => void; onTidakSah: () => void };

const LABEL_STATUS: Record<StatusSiswa, string> = { aktif: "Aktif", nonaktif: "Nonaktif", lulus: "Lulus", keluar: "Keluar" };
const WARNA_STATUS: Record<StatusSiswa, string> = {
  aktif: "bg-mint text-ok",
  nonaktif: "bg-pink text-[#b4235a]",
  lulus: "bg-lemon text-ink",
  keluar: "bg-lilac text-muted",
};

function tgl(iso: string | null): string {
  if (!iso) return "-";
  const [y, m, d] = iso.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

type FormData = {
  namaAnak: string;
  namaOrtu: string;
  noHp: string;
  sesiId: string;
  catatan: string;
  tanggalLahir: string;
  tanggalMasuk: string;
  aksesSampai: string;
};

function formKosong(sesiId: string, hariIni: string): FormData {
  return { namaAnak: "", namaOrtu: "", noHp: "", sesiId, catatan: "", tanggalLahir: "", tanggalMasuk: hariIni, aksesSampai: "" };
}

function hariIniWibKlien(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

// Data Siswa = data master anak (UC-S01, S02, S05, A06): tambah dan ubah data anak, sesi, akun orang tua, tandai keluar,
// aktifkan lagi. Menu Isi Kelas dan Penilaian membaca data dari sini.
// Akun orang tua aktif yang belum pernah dipakai masuk, untuk anak yang masih aktif.
const belumMasuk = (s: SiswaLengkap) => s.status === "aktif" && Boolean(s.akun?.aktif) && !s.akun?.loginTerakhir;

export default function SiswaEditor({ config, admin, pilihAwal, onBerubah, onTidakSah }: Props) {
  const [items, setItems] = useState<SiswaLengkap[] | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [filterStatus, setFilterStatus] = useState<StatusSiswa | "">("aktif");
  const [filterPengajar, setFilterPengajar] = useState("");
  const [cari, setCari] = useState("");
  const [pilihId, setPilihId] = useState<string | null>(pilihAwal && pilihAwal !== "baru" ? pilihAwal : null);
  const [baru, setBaru] = useState<FormData | null>(pilihAwal === "baru" ? formKosong("", hariIniWibKlien()) : null);
  const [form, setForm] = useState<FormData | null>(null);
  const [alasanKeluar, setAlasanKeluar] = useState<string | null>(null);
  const [jenisUbah, setJenisUbah] = useState<"keluar" | "nonaktif">("keluar");
  const [sesiAktifkan, setSesiAktifkan] = useState("");
  const [kotak, setKotak] = useState<InfoAkunOrtu | null>(null);
  const [bukaImpor, setBukaImpor] = useState(false);
  // Saringan akun orang tua: anak tanpa akun, atau akun aktif yang belum pernah dipakai masuk.
  const [saringAkun, setSaringAkun] = useState<"" | "tanpa" | "belumMasuk">("");
  const [hasilMassal, setHasilMassal] = useState<HasilMassalOrtu[] | null>(null);
  const [sibukMassal, setSibukMassal] = useState(false);

  const sesiPerId = useMemo(() => new Map(config.sesi.map((s) => [s.id, s] as const)), [config]);
  const labelSesi = (id: string) => {
    const s = sesiPerId.get(id);
    return s ? `${s.pengajar} · ${s.kelas} (${s.mulai}–${s.selesai})` : "Sesi tidak ada lagi di jadwal";
  };

  const opsiSesi = (sekarang: string) =>
    config.sesi.map((s) => {
      const n = config.anakPerSesi?.[s.id] ?? 0;
      const penuh = n >= s.kapasitas && s.id !== sekarang;
      return (
        <option key={s.id} value={s.id} disabled={penuh}>
          {labelSesi(s.id)} · {n}/{s.kapasitas}
          {penuh ? " penuh" : ""}
        </option>
      );
    });

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/siswa?data=1", { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { items?: SiswaLengkap[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat data siswa.");
      setItems(data.items);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat data siswa.");
    }
  }, [onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (items ?? []).filter((s) => {
      if (filterStatus && s.status !== filterStatus) return false;
      if (saringAkun === "tanpa" && (s.akun || (s.status !== "aktif" && s.status !== "nonaktif"))) return false;
      if (saringAkun === "belumMasuk" && !belumMasuk(s)) return false;
      if (filterPengajar && sesiPerId.get(s.sesiId)?.pengajar !== filterPengajar) return false;
      if (!q) return true;
      return (
        s.namaAnak.toLowerCase().includes(q) ||
        s.namaOrtu.toLowerCase().includes(q) ||
        s.noHp.includes(q) ||
        (s.akun?.username ?? "").includes(q)
      );
    });
  }, [items, filterStatus, filterPengajar, cari, sesiPerId, saringAkun]);

  // Anak aktif/nonaktif tanpa akun orang tua (data lama, impor, tambah manual).
  const jumlahBelumMasuk = useMemo(() => (items ?? []).filter(belumMasuk).length, [items]);
  const tanpaAkun = useMemo(() => (items ?? []).filter((s) => !s.akun && (s.status === "aktif" || s.status === "nonaktif")).length, [items]);

  async function buatMassal() {
    if (
      !(await konfirmasi({
        judul: "Buat akun massal?",
        pesan: `Buatkan akun orang tua untuk ${tanpaAkun} anak? Username dibuat dari nama + tanggal lahir anak, kata sandi sementara tampil sekali.`,
        labelOk: "Buat akun",
        bahaya: false,
      }))
    )
      return;
    setSibukMassal(true);
    setGalat("");
    try {
      const res = await fetch("/api/admin/akun", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "buat_ortu_massal" }),
      });
      if (res.status === 401) return onTidakSah();
      const d = (await res.json().catch(() => ({}))) as { items?: HasilMassalOrtu[]; error?: string };
      if (!res.ok || !d.items) throw new Error(d.error || "Gagal membuat akun.");
      setHasilMassal(d.items);
      setSaringAkun("");
      void muat();
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat akun.");
    } finally {
      setSibukMassal(false);
    }
  }

  const hitung = useMemo(() => {
    const h = { aktif: 0, nonaktif: 0, lulus: 0, keluar: 0 } as Record<StatusSiswa, number>;
    for (const s of items ?? []) h[s.status] += 1;
    return h;
  }, [items]);

  const pilih = items?.find((s) => s.id === pilihId) ?? null;

  function bukaDetail(s: SiswaLengkap) {
    setPilihId(s.id);
    setForm(null);
    setAlasanKeluar(null);
    setSesiAktifkan(s.sesiId);
    setKotak(null);
    setGalat("");
  }

  async function panggil(url: string, metode: "PATCH" | "POST" | "DELETE", badan: object): Promise<Record<string, unknown> | null> {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch(url, { method: metode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string };
      if (!res.ok) {
        setGalat(data.error || "Gagal menyimpan.");
        return null;
      }
      await muat();
      return data;
    } catch {
      setGalat("Gagal terhubung ke server.");
      return null;
    } finally {
      setSibuk(false);
    }
  }

  async function simpanData(e: FormEvent) {
    e.preventDefault();
    if (!pilih || !form) return;
    const dasarBerubah =
      form.namaAnak !== pilih.namaAnak ||
      form.namaOrtu !== pilih.namaOrtu ||
      form.noHp !== pilih.noHp ||
      form.sesiId !== pilih.sesiId ||
      form.catatan !== pilih.catatan;
    if (dasarBerubah) {
      const ok = await panggil("/api/admin/siswa", "PATCH", {
        id: pilih.id,
        namaAnak: form.namaAnak,
        namaOrtu: form.namaOrtu,
        noHp: form.noHp,
        sesiId: form.sesiId,
        catatan: form.catatan,
      });
      if (!ok) return;
    }
    const tambahan: Record<string, unknown> = { aksi: "ubah", tanggalLahir: form.tanggalLahir || null };
    if (form.tanggalMasuk) tambahan.tanggalMasuk = form.tanggalMasuk;
    if (admin && (pilih.status === "lulus" || pilih.status === "keluar")) tambahan.aksesSampai = form.aksesSampai || null;
    if (await panggil(`/api/admin/siswa/${pilih.id}`, "PATCH", tambahan)) {
      setForm(null);
      onBerubah();
    }
  }

  async function simpanBaru(e: FormEvent) {
    e.preventDefault();
    if (!baru) return;
    const data = await panggil("/api/admin/siswa", "POST", {
      namaAnak: baru.namaAnak,
      namaOrtu: baru.namaOrtu,
      noHp: baru.noHp,
      sesiId: baru.sesiId,
      catatan: baru.catatan,
    });
    const id = (data?.item as { id?: string } | undefined)?.id;
    if (!id) return;
    if (baru.tanggalLahir || baru.tanggalMasuk) {
      const tambahan: Record<string, unknown> = { aksi: "ubah", tanggalLahir: baru.tanggalLahir || null };
      if (baru.tanggalMasuk) tambahan.tanggalMasuk = baru.tanggalMasuk;
      await panggil(`/api/admin/siswa/${id}`, "PATCH", tambahan);
    }
    setBaru(null);
    setFilterStatus("aktif");
    setPilihId(id);
    onBerubah();
  }

  async function hapusData() {
    if (!pilih) return;
    const pesan = pilih.pendaftarId
      ? `Hapus data ${pilih.namaAnak}? Anak ini berasal dari pendaftaran, jadi status pendaftarannya ikut menjadi Dibatalkan. Pakai ini hanya untuk data yang salah input; anak yang berhenti belajar cukup ditandai keluar.`
      : `Hapus data ${pilih.namaAnak} secara permanen? Pakai ini hanya untuk data yang salah input; anak yang berhenti belajar cukup ditandai keluar.`;
    if (
      !(await konfirmasi({
        judul: `Hapus data ${pilih.namaAnak}?`,
        pesan,
        labelOk: "Hapus data",
        bahaya: true,
      }))
    )
      return;
    if (await panggil("/api/admin/siswa", "DELETE", { id: pilih.id, batalkanPendaftar: Boolean(pilih.pendaftarId) })) {
      setPilihId(null);
      onBerubah();
    }
  }

  async function keluar() {
    if (!pilih || alasanKeluar === null) return;
    if (!alasanKeluar.trim()) return setGalat(jenisUbah === "nonaktif" ? "Isi alasan singkat anak dinonaktifkan." : "Isi alasan singkat anak keluar.");
    if (await panggil(`/api/admin/siswa/${pilih.id}`, "PATCH", { aksi: jenisUbah, alasan: alasanKeluar })) {
      setAlasanKeluar(null);
      onBerubah();
    }
  }

  async function aktifkan() {
    if (!pilih) return;
    if (
      !(await konfirmasi({
        judul: `Aktifkan lagi ${pilih.namaAnak}?`,
        pesan: `Aktifkan lagi ${pilih.namaAnak}? Anak masuk lagi ke kelas di sesi yang dipilih dan akun orang tuanya aktif.`,
        labelOk: "Aktifkan",
        bahaya: false,
      }))
    )
      return;
    if (await panggil(`/api/admin/siswa/${pilih.id}`, "PATCH", { aksi: "aktifkan", sesiId: sesiAktifkan })) onBerubah();
  }

  async function buatAkun() {
    if (pilih) await buatAkunUntuk(pilih);
  }

  async function buatAkunUntuk(pilih: SiswaLengkap) {
    const data = await panggil(`/api/admin/siswa/${pilih.id}`, "PATCH", { aksi: "buat_akun" });
    const a = data?.akunOrtu as
      | { status: InfoAkunOrtu["status"]; username: string; sandiSementara?: string; perluCekUsername?: boolean }
      | undefined;
    if (a) {
      setKotak({
        namaAnak: pilih.namaAnak,
        namaOrtu: pilih.namaOrtu,
        noHp: pilih.noHp,
        username: a.username,
        sandiSementara: a.sandiSementara,
        status: a.status,
        perluCekUsername: a.perluCekUsername,
      });
    }
  }

  // Akun orang tua dikelola dari detail anak (UC-U01), bukan dari Akun Staf. Ubah username dan aktif/nonaktif: Master saja.
  const [ubahUsername, setUbahUsername] = useState<{ akunId: string; teks: string } | null>(null);
  const usernameBaru = ubahUsername && ubahUsername.akunId === pilih?.akun?.id ? ubahUsername.teks : null;
  const setUsernameBaru = (teks: string | null) =>
    setUbahUsername(teks === null || !pilih?.akun ? null : { akunId: pilih.akun.id, teks });

  async function simpanUsername(e: FormEvent) {
    e.preventDefault();
    if (!pilih?.akun || usernameBaru === null) return;
    const username = usernameBaru.trim().toLowerCase();
    if (username === pilih.akun.username) return setUsernameBaru(null);
    if (await panggil("/api/admin/akun", "PATCH", { id: pilih.akun.id, aksi: "ubah", username })) setUsernameBaru(null);
  }

  async function aturAktifAkun() {
    if (!pilih?.akun) return;
    const a = pilih.akun;
    const pesan = a.aktif
      ? `Nonaktifkan akun ${a.username}? Orang tua tidak bisa masuk sampai diaktifkan lagi.`
      : `Aktifkan lagi akun ${a.username}?`;
    if (
      !(await konfirmasi({
        judul: a.aktif ? "Nonaktifkan akun orang tua?" : "Aktifkan akun orang tua?",
        pesan,
        labelOk: a.aktif ? "Nonaktifkan" : "Aktifkan",
        bahaya: a.aktif,
      }))
    )
      return;
    await panggil("/api/admin/akun", "PATCH", { id: a.id, aksi: "ubah", aktif: !a.aktif });
  }

  async function resetSandi() {
    if (!pilih?.akun) return;
    if (
      !(await konfirmasi({
        judul: "Reset kata sandi?",
        pesan: `Reset kata sandi akun ${pilih.akun.username}? Orang tua perlu masuk lagi dengan kata sandi sementara baru.`,
        labelOk: "Reset sandi",
        bahaya: true,
      }))
    )
      return;
    const data = await panggil("/api/admin/akun", "PATCH", { id: pilih.akun.id, aksi: "reset" });
    if (data) {
      setKotak({
        namaAnak: pilih.namaAnak,
        namaOrtu: pilih.namaOrtu,
        noHp: pilih.noHp,
        username: pilih.akun.username,
        sandiSementara: String(data.sandiSementara ?? ""),
        status: "reset",
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className={`${kartu} space-y-3`}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <TabPil
            label="Status anak"
            nilai={filterStatus}
            onPilih={setFilterStatus}
            opsi={(["", "aktif", "nonaktif", "keluar", "lulus"] as const).map((s) => ({
              id: s,
              label: s ? LABEL_STATUS[s] : "Semua",
              jumlah: s ? hitung[s] : (items?.length ?? 0),
            }))}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {admin && (
              <>
                <TombolIkon label="Impor dari CSV" warna="lembut" onClick={() => setBukaImpor(true)}>
                  <IkonUnggah />
                </TombolIkon>
                <TombolIkon
                  label={`Ekspor CSV (${filterStatus ? LABEL_STATUS[filterStatus] : "semua"})`}
                  warna="lembut"
                  href={`/api/admin/siswa/ekspor${filterStatus ? `?status=${filterStatus}` : ""}`}
                  unduh
                >
                  <IkonUnduh />
                </TombolIkon>
              </>
            )}
            <button
              type="button"
              className={tombolUtamaKecil}
              onClick={() => {
                setGalat("");
                setBaru(formKosong("", hariIniWibKlien()));
              }}
            >
              + Tambah anak
            </button>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_14rem]">
          <input
            type="search"
            placeholder="Cari nama anak, orang tua, nomor WA, atau username"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${inputIsi} !mt-0`}
          />
          <select value={filterPengajar} onChange={(e) => setFilterPengajar(e.target.value)} className={`${inputIsi} !mt-0`}>
            <option value="">Semua pengajar</option>
            {config.pengajar.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>
      {bukaImpor && (
        <ImporSiswa
          onTutup={() => setBukaImpor(false)}
          onTidakSah={onTidakSah}
          onTersimpan={() => {
            void muat();
            onBerubah();
          }}
        />
      )}

      {hasilMassal && <HasilAkunMassal items={hasilMassal} onTutup={() => setHasilMassal(null)} />}

      {tanpaAkun > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-panel bg-sorot px-4 py-2.5 text-sm text-ink" role="note">
          <span className="min-w-0 basis-full sm:flex-1">
            <b>{tanpaAkun} anak belum punya akun orang tua</b>
            <span className="text-muted"> · orang tuanya belum bisa melihat rapot.</span>
          </span>
          <button
            type="button"
            className="cursor-pointer text-xs font-semibold text-violet underline-offset-2 hover:underline"
            onClick={() => setSaringAkun((v) => (v === "tanpa" ? "" : "tanpa"))}
          >
            {saringAkun === "tanpa" ? "Tampilkan semua" : "Lihat daftarnya"}
          </button>
          {admin && (
            <button type="button" disabled={sibukMassal} className={tombolUtamaKecil} onClick={() => void buatMassal()}>
              {sibukMassal ? "Membuat..." : "Buatkan semua akun"}
            </button>
          )}
        </div>
      )}

      {jumlahBelumMasuk > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-panel border border-garis bg-white px-4 py-2.5 text-sm text-ink" role="note">
          <span className="min-w-0 basis-full sm:flex-1">
            <b>{jumlahBelumMasuk} akun orang tua belum pernah masuk</b>
            <span className="text-muted"> · ingatkan lewat WhatsApp supaya bisa melihat rapot.</span>
          </span>
          <button
            type="button"
            className="cursor-pointer text-xs font-semibold text-violet underline-offset-2 hover:underline"
            onClick={() => setSaringAkun((v) => (v === "belumMasuk" ? "" : "belumMasuk"))}
          >
            {saringAkun === "belumMasuk" ? "Tampilkan semua" : "Lihat daftarnya"}
          </button>
        </div>
      )}

      {galat && <p className={pesanGalat} role="alert">{galat}</p>}

      <div className={`${kartu} overflow-x-auto`}>
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Anak</th>
                <th className="px-3 py-2">Sesi</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Akun orang tua</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {items === null ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
              ) : tersaring.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">Tidak ada siswa yang cocok.</td></tr>
              ) : (
                tersaring.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => bukaDetail(s)}
                    className={`cursor-pointer border-t border-lilac/60 hover:bg-lilac-soft ${pilihId === s.id ? "bg-lilac-soft" : ""}`}
                  >
                    <td className="px-3 py-2.5">
                      <button type="button" className="text-left font-semibold text-ink" onClick={() => bukaDetail(s)}>
                        {s.namaAnak}
                      </button>
                      <p className="text-xs text-muted">{s.namaOrtu || "-"}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">{labelSesi(s.sesiId)}</td>
                    <td className="px-3 py-2.5">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${WARNA_STATUS[s.status]}`}>{LABEL_STATUS[s.status]}</span>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {s.akun ? (
                        <span className={`font-mono font-semibold ${s.akun.aktif ? "text-ink" : "text-muted line-through"}`}>{s.akun.username}</span>
                      ) : (
                        <span className="rounded-full bg-lemon px-2 py-0.5 font-semibold text-ink">Belum ada</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                        {admin && !s.akun && (s.status === "aktif" || s.status === "nonaktif") && (
                          <TombolIkon
                            label="Buat akun orang tua"
                            warna="lembut"
                            onClick={() => {
                              bukaDetail(s);
                              void buatAkunUntuk(s);
                            }}
                          >
                            <IkonAkun />
                          </TombolIkon>
                        )}
                        <TombolIkon label="Lihat detail" onClick={() => bukaDetail(s)}>
                          <IkonBuka />
                        </TombolIkon>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
      </div>

      {pilih && (
        <ModalAdmin
          posisi="kanan"
          lebar="max-w-md"
          onTutup={() => setPilihId(null)}
          judul={pilih.namaAnak}
          subjudul={<span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${WARNA_STATUS[pilih.status]}`}>{LABEL_STATUS[pilih.status]}</span>}
        >
          <div className="space-y-4">
            {galat && <p className={pesanGalat} role="alert">{galat}</p>}
            {kotak && <KotakAkunOrtu info={kotak} onTutup={() => setKotak(null)} />}

            {form ? (
              <form onSubmit={simpanData} className="space-y-2">
                <label className="block text-xs font-semibold text-ink">
                  Nama anak
                  <input className={inputIsi} required maxLength={100} value={form.namaAnak} onChange={(e) => setForm({ ...form, namaAnak: e.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Nama orang tua/wali
                  <input className={inputIsi} value={form.namaOrtu} onChange={(e) => setForm({ ...form, namaOrtu: e.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Nomor WhatsApp orang tua
                  <input className={inputIsi} inputMode="tel" value={form.noHp} onChange={(e) => setForm({ ...form, noHp: e.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Tanggal lahir
                  <input type="date" className={inputIsi} value={form.tanggalLahir} onChange={(e) => setForm({ ...form, tanggalLahir: e.target.value })} />
                </label>
                <label className="block text-xs font-semibold text-ink">
                  Tanggal masuk
                  <input type="date" className={inputIsi} value={form.tanggalMasuk} onChange={(e) => setForm({ ...form, tanggalMasuk: e.target.value })} required />
                </label>
                {admin && (pilih.status === "lulus" || pilih.status === "keluar") && (
                  <label className="block text-xs font-semibold text-ink">
                    Akses orang tua sampai
                    <input type="date" className={inputIsi} value={form.aksesSampai} onChange={(e) => setForm({ ...form, aksesSampai: e.target.value })} />
                  </label>
                )}
                {pilih.status === "aktif" && (
                  <label className="block text-xs font-semibold text-ink">
                    Sesi
                    <select className={inputIsi} value={form.sesiId} onChange={(e) => setForm({ ...form, sesiId: e.target.value })}>
                      {!sesiPerId.has(form.sesiId) && <option value={form.sesiId}>Sesi tidak ada lagi di jadwal</option>}
                      {opsiSesi(pilih.sesiId)}
                    </select>
                  </label>
                )}
                <label className="block text-xs font-semibold text-ink">
                  Catatan (opsional)
                  <input className={inputIsi} maxLength={200} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
                </label>
                <div className="flex gap-2">
                  <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>Simpan</button>
                  <button type="button" onClick={() => setForm(null)} className={`${tombolKecil}`}>Batal</button>
                </div>
              </form>
            ) : (
              <div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-sm">
                  <dt className="text-muted">Orang tua</dt>
                  <dd className="font-medium text-ink">{pilih.namaOrtu || "-"}</dd>
                  <dt className="text-muted">Nomor WA</dt>
                  <dd className="font-medium text-ink">{pilih.noHp || "-"}</dd>
                  <dt className="text-muted">Tanggal lahir</dt>
                  <dd className="font-medium text-ink">{tgl(pilih.tanggalLahir)}</dd>
                  <dt className="text-muted">Sesi</dt>
                  <dd className="font-medium text-ink">{labelSesi(pilih.sesiId)}</dd>
                  {pilih.catatan && (
                    <>
                      <dt className="text-muted">Catatan</dt>
                      <dd className="font-medium text-ink">{pilih.catatan}</dd>
                    </>
                  )}
                  <dt className="text-muted">Masuk</dt>
                  <dd className="font-medium text-ink">{tgl(pilih.tanggalMasuk)}</dd>
                  {pilih.status !== "aktif" && (
                    <>
                      <dt className="text-muted">Selesai</dt>
                      <dd className="font-medium text-ink">{tgl(pilih.tanggalSelesai)}</dd>
                      {pilih.alasanKeluar && (
                        <>
                          <dt className="text-muted">Alasan</dt>
                          <dd className="font-medium text-ink">{pilih.alasanKeluar}</dd>
                        </>
                      )}
                      <dt className="text-muted">Akses ortu</dt>
                      <dd className="font-medium text-ink">sampai {tgl(pilih.aksesSampai)}</dd>
                    </>
                  )}
                </dl>
                <button
                  type="button"
                  className={`${tombolKecil} mt-3`}
                  onClick={() =>
                    setForm({
                      namaAnak: pilih.namaAnak,
                      sesiId: pilih.sesiId,
                      catatan: pilih.catatan,
                      namaOrtu: pilih.namaOrtu,
                      noHp: pilih.noHp,
                      tanggalLahir: pilih.tanggalLahir ?? "",
                      tanggalMasuk: pilih.tanggalMasuk,
                      aksesSampai: pilih.aksesSampai ?? "",
                    })
                  }
                >
                  Ubah data
                </button>
              </div>
            )}

            <div className="border-t border-lilac pt-3">
              <p className="font-display text-base font-semibold text-ink">Akun orang tua</p>
              {pilih.akun ? (
                <div className="mt-1 text-sm">
                  <p>
                    <span className="font-mono font-semibold text-ink">{pilih.akun.username}</span>{" "}
                    <span className={`ml-1 rounded-full px-2 py-0.5 text-xs font-semibold ${pilih.akun.aktif ? "bg-mint text-ok" : "bg-pink text-[#b4235a]"}`}>
                      {pilih.akun.aktif ? "Aktif" : "Nonaktif"}
                    </span>
                  </p>
                  <p className="text-xs text-muted">
                    Masuk terakhir:{" "}
                    {pilih.akun.loginTerakhir
                      ? new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(pilih.akun.loginTerakhir))
                      : "belum pernah"}
                  </p>
                  {usernameBaru !== null ? (
                    <form onSubmit={simpanUsername} className="mt-2 flex flex-wrap items-end gap-2">
                      <label className="block min-w-0 flex-1 text-xs font-semibold text-ink">
                        Username baru
                        <input
                          className={`${inputIsi} font-mono`}
                          value={usernameBaru}
                          autoCapitalize="none"
                          autoFocus
                          onChange={(e) => setUsernameBaru(e.target.value.toLowerCase())}
                        />
                      </label>
                      <button type="button" className={`${tombolKecil}`} onClick={() => setUsernameBaru(null)}>
                        Batal
                      </button>
                      <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>
                        Simpan
                      </button>
                    </form>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button type="button" disabled={sibuk} className={`${tombolKecil}`} onClick={() => void resetSandi()}>
                        Reset kata sandi & kirim ulang
                      </button>
                      {admin && (
                        <>
                          <button type="button" disabled={sibuk} className={`${tombolKecil}`} onClick={() => setUsernameBaru(pilih.akun?.username ?? "")}>
                            Ubah username
                          </button>
                          <button
                            type="button"
                            disabled={sibuk}
                            className={`${tombolKecil} ${pilih.akun.aktif ? "text-[#b4235a]" : ""}`}
                            onClick={() => void aturAktifAkun()}
                          >
                            {pilih.akun.aktif ? "Nonaktifkan akun" : "Aktifkan akun"}
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-1 text-sm text-muted">
                  <p>Belum ada akun, jadi orang tua belum bisa melihat rapot. Username dibuat otomatis dari nama + tanggal lahir anak.</p>
                  {!admin && <p className="mt-1 text-xs">Minta Master membuatkan akun.</p>}
                  {admin && (pilih.status === "aktif" || pilih.status === "nonaktif") && (
                    <button type="button" disabled={sibuk} className={`${tombolUtamaKecil} mt-2`} onClick={() => void buatAkun()}>
                      Buat akun orang tua
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-lilac pt-3">
              <p className="font-display text-base font-semibold text-ink">Rapot</p>
              <p className="mt-1 text-xs text-muted">Nilai dan rapot diisi di menu Penilaian.</p>
            </div>

            <div className="border-t border-lilac pt-3">
              {alasanKeluar !== null ? (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-ink">{jenisUbah === "nonaktif" ? `Nonaktifkan ${pilih.namaAnak}?` : `Tandai ${pilih.namaAnak} keluar?`}</p>
                  <label className="block text-xs font-semibold text-ink">
                    Alasan (singkat)
                    <input
                      className={inputIsi}
                      maxLength={200}
                      value={alasanKeluar}
                      onChange={(e) => setAlasanKeluar(e.target.value)}
                      placeholder={jenisUbah === "nonaktif" ? "Contoh: cuti sakit, libur panjang" : "Contoh: pindah rumah"}
                    />
                  </label>
                  <p className="text-xs text-muted">
                    {jenisUbah === "nonaktif"
                      ? "Anak keluar dari kelas untuk sementara (kursinya terbuka). Data, rapot, dan akun orang tua tetap aktif. Bisa diaktifkan lagi kapan saja."
                      : "Anak berhenti belajar dan keluar dari kelas (kursinya terbuka). Data dan rapot tetap tersimpan, orang tua masih bisa masuk selama 2 tahun."}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" disabled={sibuk} className={`${tombolKecil} !text-[#b4235a] hover:!bg-pink`} onClick={() => void keluar()}>
                      {jenisUbah === "nonaktif" ? "Ya, nonaktifkan" : "Ya, tandai keluar"}
                    </button>
                    <button type="button" className={`${tombolKecil}`} onClick={() => setAlasanKeluar(null)}>
                      Batal
                    </button>
                  </div>
                </div>
              ) : pilih.status === "aktif" ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={`${tombolKecil}`} onClick={() => { setJenisUbah("nonaktif"); setAlasanKeluar(""); }}>
                    Nonaktifkan sementara
                  </button>
                  <button type="button" className={`${tombolKecil} !text-[#b4235a] hover:!bg-pink`} onClick={() => { setJenisUbah("keluar"); setAlasanKeluar(""); }}>
                    Tandai keluar
                  </button>
                </div>
              ) : admin || pilih.status === "nonaktif" ? (
                <div className="space-y-2">
                  {pilih.status === "nonaktif" && (
                    <p className="text-xs text-muted">
                      Nonaktif sejak {tgl(pilih.tanggalSelesai)}{pilih.alasanKeluar ? ` · ${pilih.alasanKeluar}` : ""}.
                    </p>
                  )}
                  <label className="block text-xs font-semibold text-ink">
                    Masuk lagi ke sesi
                    <select className={inputIsi} value={sesiAktifkan} onChange={(e) => setSesiAktifkan(e.target.value)}>
                      {!sesiPerId.has(sesiAktifkan) && <option value="">Pilih sesi</option>}
                      {config.sesi.map((s) => (
                        <option key={s.id} value={s.id}>
                          {labelSesi(s.id)} · {config.anakPerSesi?.[s.id] ?? 0}/{s.kapasitas}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" disabled={sibuk || !sesiAktifkan} className={tombolUtamaKecil} onClick={() => void aktifkan()}>
                      Aktifkan lagi
                    </button>
                    {pilih.status === "nonaktif" && (
                      <button type="button" className={`${tombolKecil} !text-[#b4235a] hover:!bg-pink`} onClick={() => { setJenisUbah("keluar"); setAlasanKeluar(""); }}>
                        Tandai keluar
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted">Hanya Master yang bisa mengaktifkan lagi siswa ini.</p>
              )}
            </div>

            {admin && (
              <div className="border-t border-lilac pt-3">
                <button type="button" disabled={sibuk} className="cursor-pointer text-xs font-semibold text-[#b4235a] underline disabled:opacity-50" onClick={() => void hapusData()}>
                  Hapus data anak (salah input)
                </button>
                <p className="mt-0.5 text-[11px] text-muted">Anak yang sudah punya akun orang tua atau rapot tidak bisa dihapus.</p>
              </div>
            )}
          </div>
        </ModalAdmin>
      )}

      {baru && (
        <ModalAdmin judul="Tambah anak" subjudul="Anak langsung masuk ke kelas di sesi yang dipilih." onTutup={() => setBaru(null)}>
          <form onSubmit={simpanBaru} className="space-y-2.5">
            <label className="block text-xs font-semibold text-ink">
              Nama anak
              <input className={inputIsi} required autoFocus maxLength={100} value={baru.namaAnak} onChange={(e) => setBaru({ ...baru, namaAnak: e.target.value })} />
            </label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-ink">
                Nama orang tua/wali
                <input className={inputIsi} maxLength={100} value={baru.namaOrtu} onChange={(e) => setBaru({ ...baru, namaOrtu: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Nomor WhatsApp orang tua
                <input className={inputIsi} inputMode="tel" maxLength={30} value={baru.noHp} onChange={(e) => setBaru({ ...baru, noHp: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Tanggal lahir
                <input type="date" className={inputIsi} value={baru.tanggalLahir} onChange={(e) => setBaru({ ...baru, tanggalLahir: e.target.value })} />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Tanggal masuk
                <input type="date" className={inputIsi} value={baru.tanggalMasuk} onChange={(e) => setBaru({ ...baru, tanggalMasuk: e.target.value })} />
              </label>
            </div>
            <label className="block text-xs font-semibold text-ink">
              Sesi
              <select className={inputIsi} required value={baru.sesiId} onChange={(e) => setBaru({ ...baru, sesiId: e.target.value })}>
                <option value="">Pilih sesi</option>
                {opsiSesi("")}
              </select>
            </label>
            <label className="block text-xs font-semibold text-ink">
              Catatan (opsional)
              <input className={inputIsi} maxLength={200} value={baru.catatan} onChange={(e) => setBaru({ ...baru, catatan: e.target.value })} />
            </label>
            <p className="text-[11px] text-muted">
              Tanggal lahir dipakai untuk username akun orang tua. Akun orang tua dibuat Master dari detail anak setelah disimpan.
            </p>
            {galat && <p className={pesanGalat} role="alert">{galat}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setBaru(null)} className={`${tombolKecil}`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}
    </div>
  );
}
