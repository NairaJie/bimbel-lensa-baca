"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import PilihTopikKonsultasi from "@/components/PilihTopikKonsultasi";
import PilihWaktuKonsultasi, { type Waktu } from "@/components/PilihWaktuKonsultasi";
import TombolIkon, { IkonPindah, IkonSilang, IkonUbah, IkonWa } from "@/components/TombolIkon";
import { inputIsi, kartu, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { keNomorWa } from "@/lib/formatPendaftar";
import { jamSelesai, sekarangWib, type StatusKonsultasi, tglKonsultasi } from "@/lib/konsultasi";
import type { DataKonsultasiStaf, KonsultasiStaf } from "@/lib/konsultasiStore";
import { linkWa, pesanKonsultasi } from "@/lib/pesanWa";

// Menu Konsultasi (guru dan Master, UC-K). Guru hanya menerima data anak di jadwalnya dari server.
type Props = { admin: boolean; onTidakSah: () => void; onBerubah: () => void; onAturPembagian: () => void };
type Tab = "semua" | "jawab" | "ortu" | "terjadwal" | "riwayat";
type Aksi = "usul" | "tolak" | "batal" | "selesai";

const TAB: { id: Tab; label: string; status: StatusKonsultasi[]; kosong: string }[] = [
  {
    id: "semua",
    label: "Semua",
    status: ["menunggu_guru", "menunggu_ortu", "disetujui", "selesai", "ditolak", "dibatalkan"],
    kosong: "Belum ada konsultasi.",
  },
  { id: "jawab", label: "Perlu dijawab", status: ["menunggu_guru"], kosong: "Tidak ada pengajuan yang perlu dijawab." },
  { id: "ortu", label: "Menunggu orang tua", status: ["menunggu_ortu"], kosong: "Tidak ada pengajuan yang menunggu jawaban orang tua." },
  { id: "terjadwal", label: "Terjadwal", status: ["disetujui"], kosong: "Belum ada konsultasi terjadwal." },
  { id: "riwayat", label: "Riwayat", status: ["selesai", "ditolak", "dibatalkan"], kosong: "Belum ada riwayat konsultasi." },
];

const STATUS: Record<StatusKonsultasi, { label: string; warna: string }> = {
  menunggu_guru: { label: "Perlu dijawab", warna: "bg-lemon text-ink" },
  menunggu_ortu: { label: "Menunggu orang tua", warna: "bg-lilac text-violet-dark" },
  disetujui: { label: "Terjadwal", warna: "bg-mint text-ok" },
  selesai: { label: "Selesai", warna: "bg-ok text-white" },
  ditolak: { label: "Ditolak", warna: "bg-pink text-[#b4235a]" },
  dibatalkan: { label: "Dibatalkan", warna: "bg-pink text-[#b4235a]" },
};
const BERJALAN: StatusKonsultasi[] = ["menunggu_guru", "menunggu_ortu", "disetujui"];

const JUDUL_AKSI: Record<Aksi, string> = {
  usul: "Usulkan jam lain",
  tolak: "Tolak pengajuan",
  batal: "Batalkan konsultasi",
  selesai: "Tandai selesai",
};

const sel = "block py-1 @2xl:table-cell @2xl:px-2.5 @2xl:py-3.5";
const waktuTeks = (k: { tanggal: string; jam: string }) => `${tglKonsultasi(k.tanggal)}, ${k.jam}–${jamSelesai(k.jam)}`;

export default function KonsultasiEditor({ admin, onTidakSah: onTidakSahProp, onBerubah, onAturPembagian }: Props) {
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const [data, setData] = useState<DataKonsultasiStaf | null>(null);
  const [tab, setTab] = useState<Tab | null>(null);
  const [galat, setGalat] = useState("");
  const [galatModal, setGalatModal] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [form, setForm] = useState<{ siswaId: string; topik: string; waktu: Waktu } | null>(null);
  const [aksi, setAksi] = useState<{ jenis: Aksi; k: KonsultasiStaf; teks: string; waktu: Waktu } | null>(null);

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/konsultasi", { cache: "no-store" });
      if (res.status === 401) return tidakSahRef.current();
      const d = (await res.json()) as DataKonsultasiStaf & { error?: string };
      if (!res.ok) throw new Error(d.error || "Gagal memuat konsultasi.");
      setData(d);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat konsultasi.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  async function kirim(url: string, metode: "POST" | "PATCH", badan: object, diModal: boolean): Promise<boolean> {
    setSibuk(true);
    setGalat("");
    setGalatModal("");
    const tulis = diModal ? setGalatModal : setGalat;
    try {
      const res = await fetch(url, { method: metode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (res.status === 401) {
        tidakSahRef.current();
        return false;
      }
      const d = (await res.json().catch(() => ({}))) as DataKonsultasiStaf & { error?: string };
      if (!res.ok) {
        tulis(d.error || "Gagal menyimpan.");
        if (res.status === 409) void muat();
        return false;
      }
      setData(d);
      onBerubah();
      return true;
    } catch {
      tulis("Gagal terhubung ke server.");
      return false;
    } finally {
      setSibuk(false);
    }
  }

  const bukaAksi = (jenis: Aksi, k: KonsultasiStaf) => {
    setGalatModal("");
    setAksi({ jenis, k, teks: jenis === "selesai" ? (k.catatanHasil ?? "") : "", waktu: { tanggal: "", jam: "" } });
  };

  async function simpanPengajuan(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (!form.waktu.jam) return setGalatModal("Pilih hari dan jam dulu.");
    const ok = await kirim("/api/admin/konsultasi", "POST", { siswaId: form.siswaId, topik: form.topik, ...form.waktu }, true);
    if (ok) {
      setForm(null);
      setTab("ortu");
    }
  }

  async function simpanAksi(e: FormEvent) {
    e.preventDefault();
    if (!aksi) return;
    const { jenis, k, teks, waktu } = aksi;
    if (jenis === "usul" && !waktu.jam) return setGalatModal("Pilih hari dan jam dulu.");
    const isi = jenis === "usul" ? waktu : jenis === "selesai" ? { catatan: teks } : { alasan: teks };
    if (await kirim(`/api/admin/konsultasi/${k.id}`, "PATCH", { aksi: jenis, versi: k.versi, ...isi }, true)) setAksi(null);
  }

  function bukaWa(k: KonsultasiStaf) {
    const teks = pesanKonsultasi({
      namaOrtu: k.namaOrtu ?? "",
      namaAnak: k.namaAnak,
      pengajar: k.pengajar,
      status: k.status,
      waktu: waktuTeks(k),
      url: `${window.location.origin}/ortu#konsultasi`,
    });
    window.open(linkWa(keNomorWa(k.noHp ?? ""), teks), "_blank", "noopener,noreferrer");
  }

  if (!data) {
    return galat ? (
      <p className={pesanGalat} role="alert">{galat}</p>
    ) : (
      <div className="lapis h-44 animate-pulse rounded-card bg-white/70 [--edge:#d9ccff]" aria-label="Memuat konsultasi" />
    );
  }

  if (data.belumTerhubung) {
    return (
      <p className="rounded-panel bg-lemon px-4 py-3 text-sm font-bold text-ink">
        Akunmu belum dihubungkan ke jadwal pengajar, jadi konsultasi belum bisa ditampilkan. Minta Master mengaturnya di menu Akun Pengguna.
      </p>
    );
  }

  const jumlah = (t: (typeof TAB)[number]) => data.items.filter((k) => t.status.includes(k.status)).length;
  const tabAktif = TAB.find((t) => t.id === tab) ?? TAB[0];
  // Yang perlu ditindaklanjuti paling atas. Yang berjalan urut dari jadwal terdekat, riwayat tetap dari yang terbaru (urutan server).
  const urutan = (k: KonsultasiStaf) => (BERJALAN.includes(k.status) ? BERJALAN.indexOf(k.status) : BERJALAN.length);
  const daftar = data.items
    .filter((k) => tabAktif.status.includes(k.status))
    .sort(
      (a, b) =>
        urutan(a) - urutan(b) || (BERJALAN.includes(a.status) ? `${a.tanggal} ${a.jam}`.localeCompare(`${b.tanggal} ${b.jam}`) : 0),
    );
  const j = data.jendela;
  const sisa = j ? Math.round((Date.parse(j.selesai) - Date.parse(sekarangWib().tanggal)) / 864e5) : 0;
  const anakDipilih = form ? data.anak.find((a) => a.id === form.siswaId) : undefined;
  const terisi = (pengajar: string, kecuali?: string) =>
    data.terisi.filter((t) => t.pengajar === pengajar && t.konsultasiId !== kecuali);

  return (
    <div className="space-y-4">
      {galat && <p className={pesanGalat} role="alert">{galat}</p>}

      {/* Info masa pengajuan cukup satu baris: pelengkap, bukan isi utama halaman. */}
      <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-1 text-sm text-ink">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${j?.terbuka ? "bg-ok text-white" : "bg-lemon text-ink"}`}>
          {j?.terbuka ? "Dibuka" : "Belum dibuka"}
        </span>
        <span>
          {!j ? (
            "Orang tua belum bisa mengajukan karena tanggal pembagian rapot belum diatur."
          ) : j.terbuka ? (
            <>
              Orang tua bisa mengajukan sampai <b>{tglKonsultasi(j.selesai)}</b> ({sisa > 0 ? `${sisa} hari lagi` : "hari terakhir"})
            </>
          ) : (
            <>
              Orang tua bisa mengajukan mulai <b>{tglKonsultasi(j.mulai)}</b>
            </>
          )}
        </span>
        {admin ? (
          <button type="button" onClick={onAturPembagian} className="cursor-pointer font-bold text-violet-dark underline underline-offset-2 hover:text-ink">
            {j ? "Ubah tanggal" : "Atur tanggal"}
          </button>
        ) : (
          !j && "Minta Master mengaturnya."
        )}
      </p>

      <section className={kartu}>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Saring konsultasi">
            {TAB.map((t) => {
              const n = jumlah(t);
              const aktif = t.id === tabAktif.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-bold ${aktif ? "bg-violet text-white" : "bg-lilac-soft text-ink hover:bg-lemon"}`}
                >
                  {t.label}
                  {n > 0 && (
                    <span
                      className={`min-w-5 rounded-full px-1.5 text-center text-xs ${
                        t.id === "jawab" ? "bg-lemon text-ink" : aktif ? "bg-white text-violet-dark" : "bg-white text-ink"
                      }`}
                    >
                      {n}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={`${tombolUtamaKecil} shrink-0 self-start`}
            onClick={() => {
              setGalatModal("");
              setForm({ siswaId: "", topik: "", waktu: { tanggal: "", jam: "" } });
            }}
          >
            + Ajukan konsultasi
          </button>
        </div>

        {daftar.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">{tabAktif.kosong}</p>
        ) : (
          // Bila cukup lebar berupa tabel; di HP tiap baris jadi kartu supaya tidak perlu digeser ke samping.
          <div className="@container">
            <table className="mt-4 block w-full text-left text-sm @2xl:table">
              <thead className="hidden @2xl:table-header-group">
                <tr className="bg-lilac text-xs font-bold text-ink">
                  <th className="rounded-l-xl px-2.5 py-2.5">Anak</th>
                  <th className="px-2.5 py-2.5">Jadwal</th>
                  <th className="px-2.5 py-2.5">Hal yang dibahas</th>
                  <th className="px-2.5 py-2.5">Status</th>
                  <th className="rounded-r-xl px-2.5 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="block space-y-3 @2xl:table-row-group">
                {daftar.map((k) => {
                  const berjalan = BERJALAN.includes(k.status);
                  return (
                    <tr
                      key={k.id}
                      className={`block rounded-panel border border-lilac p-3 align-top @2xl:table-row @2xl:rounded-none @2xl:border-0 @2xl:border-b @2xl:p-0 ${
                        k.status === "menunggu_guru" ? "bg-lemon/20" : ""
                      }`}
                    >
                      <td className={`${sel} @2xl:w-[17%]`}>
                        <p className="text-base font-bold leading-snug text-ink @2xl:text-sm">{k.namaAnak}</p>
                        <p className="text-xs text-muted">{k.pengajar}</p>
                      </td>
                      <td className={`${sel} @2xl:w-[17%]`}>
                        <p className="whitespace-nowrap font-bold text-ink">{tglKonsultasi(k.tanggal, true)}</p>
                        <p className="font-bold text-violet-dark">
                          {k.jam}–{jamSelesai(k.jam)}
                        </p>
                        {k.status === "menunggu_guru" && (k.lewat || k.bentrok) && (
                          <p className="mt-1 text-xs font-bold text-[#b4235a]">
                            {k.lewat ? "Jam ini sudah lewat." : "Jam ini sudah terisi."} Usulkan jam lain.
                          </p>
                        )}
                      </td>
                      <td className={sel}>
                        <p className="whitespace-pre-line break-words text-ink">{k.topik}</p>
                        {k.alasan && (
                          <p className="mt-1.5 break-words text-ink">
                            <b>Alasan{k.dibatalkanOleh === "ortu" ? " orang tua" : ""}:</b> {k.alasan}
                          </p>
                        )}
                        {k.catatanHasil && (
                          <p className="mt-1.5 whitespace-pre-line break-words rounded-xl bg-lilac-soft px-3 py-2 text-ink">
                            <b className="block text-xs">Catatan hasil</b>
                            {k.catatanHasil}
                          </p>
                        )}
                      </td>
                      <td className={sel}>
                        <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${STATUS[k.status].warna}`}>
                          {STATUS[k.status].label}
                        </span>
                        <p className="mt-1 text-xs text-ink">Dari {k.pengaju === "ortu" ? "orang tua" : "guru"}</p>
                      </td>
                      <td className={sel}>
                        <div className="flex items-center gap-1.5 @2xl:justify-end">
                          {k.status === "menunggu_guru" && !k.lewat && !k.bentrok && (
                            <button
                              type="button"
                              disabled={sibuk}
                              className={tombolUtamaKecil}
                              onClick={() => void kirim(`/api/admin/konsultasi/${k.id}`, "PATCH", { aksi: "setuju", versi: k.versi }, false)}
                            >
                              Setujui
                            </button>
                          )}
                          {k.status === "disetujui" && k.lewat && (
                            <button type="button" disabled={sibuk} className={`${tombolUtamaKecil} whitespace-nowrap`} onClick={() => bukaAksi("selesai", k)}>
                              Tandai selesai
                            </button>
                          )}
                          {k.status === "selesai" && (
                            <TombolIkon label="Ubah catatan hasil" warna="lembut" onClick={() => bukaAksi("selesai", k)}>
                              <IkonUbah />
                            </TombolIkon>
                          )}
                          {berjalan && (
                            <TombolIkon label="Usulkan jam lain" warna="lembut" onClick={() => bukaAksi("usul", k)}>
                              <IkonPindah />
                            </TombolIkon>
                          )}
                          {k.noHp && (
                            <TombolIkon label="Kabari lewat WhatsApp" warna="lembut" onClick={() => bukaWa(k)}>
                              <IkonWa />
                            </TombolIkon>
                          )}
                          {berjalan && (
                            <TombolIkon
                              label={k.status === "menunggu_guru" ? "Tolak pengajuan" : "Batalkan konsultasi"}
                              warna="bahaya"
                              onClick={() => bukaAksi(k.status === "menunggu_guru" ? "tolak" : "batal", k)}
                            >
                              <IkonSilang />
                            </TombolIkon>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {form && (
        <ModalAdmin judul="Ajukan konsultasi" subjudul="Orang tua mengonfirmasi atau meminta jam lain dari akunnya." onTutup={() => setForm(null)}>
          <form onSubmit={simpanPengajuan} className="space-y-3">
            <label className="block text-xs font-bold text-ink">
              Anak
              <select
                className={inputIsi}
                value={form.siswaId}
                required
                onChange={(e) => setForm({ ...form, siswaId: e.target.value, waktu: { tanggal: "", jam: "" } })}
              >
                <option value="">Pilih anak</option>
                {data.anak.map((a) => (
                  <option key={a.id} value={a.id} disabled={!a.punyaAkun || a.berjalan}>
                    {a.nama} · {admin ? `${a.pengajar}, ` : ""}
                    {a.sesi}
                    {!a.punyaAkun ? " (belum punya akun orang tua)" : a.berjalan ? " (ada konsultasi berjalan)" : ""}
                  </option>
                ))}
              </select>
            </label>
            <PilihTopikKonsultasi label="Hal yang ingin dibahas" nilai={form.topik} onUbah={(topik) => setForm({ ...form, topik })} />
            {anakDipilih && (
              <PilihWaktuKonsultasi
                tanggal={data.tanggal}
                jam={data.jam[anakDipilih.pengajar] ?? []}
                terisi={terisi(anakDipilih.pengajar)}
                nilai={form.waktu}
                onUbah={(waktu) => setForm({ ...form, waktu })}
              />
            )}
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setForm(null)} className={`${tombolKecil} !bg-lilac-soft`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Mengirim..." : "Kirim pengajuan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {aksi && (
        <ModalAdmin judul={JUDUL_AKSI[aksi.jenis]} subjudul={`${aksi.k.namaAnak} · ${waktuTeks(aksi.k)}`} onTutup={() => setAksi(null)}>
          <form onSubmit={simpanAksi} className="space-y-3">
            {aksi.jenis === "usul" ? (
              <PilihWaktuKonsultasi
                tanggal={data.tanggal}
                jam={data.jam[aksi.k.pengajar] ?? []}
                terisi={terisi(aksi.k.pengajar)}
                nilai={aksi.waktu}
                onUbah={(waktu) => setAksi({ ...aksi, waktu })}
              />
            ) : (
              <label className="block text-xs font-bold text-ink">
                {aksi.jenis === "selesai" ? "Catatan hasil (opsional, terlihat orang tua)" : "Alasan (terlihat orang tua)"}
                <textarea
                  className={`${inputIsi} min-h-24`}
                  value={aksi.teks}
                  autoFocus
                  required={aksi.jenis !== "selesai"}
                  minLength={aksi.jenis === "selesai" ? undefined : 5}
                  maxLength={aksi.jenis === "selesai" ? 1000 : 300}
                  onChange={(e) => setAksi({ ...aksi, teks: e.target.value })}
                />
              </label>
            )}
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setAksi(null)} className={`${tombolKecil} !bg-lilac-soft`}>Kembali</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>
                {sibuk ? "Menyimpan..." : aksi.jenis === "usul" ? "Kirim usulan" : aksi.jenis === "selesai" ? "Simpan" : JUDUL_AKSI[aksi.jenis]}
              </button>
            </div>
          </form>
        </ModalAdmin>
      )}
    </div>
  );
}
