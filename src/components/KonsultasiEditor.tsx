"use client";

import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import PilihTopikKonsultasi from "@/components/PilihTopikKonsultasi";
import PilihWaktuKonsultasi, { type Waktu } from "@/components/PilihWaktuKonsultasi";
import TabPil from "@/components/TabPil";
import { CentangGambar } from "@/components/CentangGambar";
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

// Di HP tiap baris jadi grid ringkas (anak | jadwal, lalu topik, lalu status | aksi). Di layar lebar jadi tabel biasa.
const sel = "min-w-0 @2xl:table-cell @2xl:px-2.5 @2xl:py-3.5";
const barisHp =
  "grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 px-3 py-3 align-top @2xl:table-row @2xl:border-b @2xl:border-garis @2xl:p-0";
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
      <div
        role="status"
        aria-live="polite"
        className="lapis flex h-44 flex-col items-center justify-center gap-3 rounded-card bg-white text-sm font-semibold text-muted"
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-lilac border-t-violet" aria-hidden />
        <span>Memuat konsultasi...</span>
      </div>
    );
  }

  if (data.belumTerhubung) {
    return (
      <p className="rounded-panel bg-lemon px-4 py-3 text-sm font-semibold text-ink">
        Akunmu belum dihubungkan ke jadwal pengajar, jadi konsultasi belum bisa ditampilkan. Minta Master mengaturnya di Pengaturan › Akun Staf.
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

      <section className={`${kartu} space-y-3`}>
        {/* Masa pengajuan orang tua: satu baris info di dalam kartu, status cukup teks berwarna (bukan label melayang). */}
        <div className="flex items-center gap-2 rounded-panel border border-garis px-3 py-2 text-[13px] leading-snug text-ink sm:text-sm">
          <p className="min-w-0 flex-1">
            <b className={j?.terbuka ? "text-ok" : "text-muted"}>{j?.terbuka ? "Pengajuan dibuka" : "Pengajuan belum dibuka"}</b>
            <span className="text-muted">
              {!j ? (
                <> · tanggal pembagian rapot belum diatur{admin ? "." : ". Minta Master mengaturnya."}</>
              ) : j.terbuka ? (
                <>
                  {" "}· sampai {tglKonsultasi(j.selesai)} ({sisa > 0 ? `${sisa} hari lagi` : "hari terakhir"})
                </>
              ) : (
                <> · mulai {tglKonsultasi(j.mulai)}</>
              )}
            </span>
          </p>
          {admin && (
            <TombolIkon label={j ? "Ubah tanggal pembagian rapot" : "Atur tanggal pembagian rapot"} warna="lembut" onClick={onAturPembagian}>
              <IkonUbah />
            </TombolIkon>
          )}
        </div>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between">
          <TabPil
            label="Saring konsultasi"
            nilai={tabAktif.id}
            onPilih={setTab}
            opsi={TAB.map((t) => ({ id: t.id, label: t.label, jumlah: jumlah(t) }))}
          />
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
            <table className="block w-full text-left text-sm @2xl:table">
              <thead className="hidden @2xl:table-header-group">
                <tr className="bg-lilac text-xs font-semibold text-ink">
                  <th className="rounded-l-xl px-2.5 py-2.5">Anak</th>
                  <th className="px-2.5 py-2.5">Jadwal</th>
                  <th className="px-2.5 py-2.5">Hal yang dibahas</th>
                  <th className="px-2.5 py-2.5">Status</th>
                  <th className="rounded-r-xl px-2.5 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="block divide-y divide-garis overflow-hidden rounded-panel border border-garis @2xl:table-row-group @2xl:divide-y-0 @2xl:rounded-none @2xl:border-0">
                {daftar.map((k) => {
                  const berjalan = BERJALAN.includes(k.status);
                  return (
                    <tr
                      key={k.id}
                      className={`${barisHp} ${k.status === "menunggu_guru" ? "bg-sorot/60" : ""}`}
                    >
                      <td className={`${sel} col-span-2 col-start-1 row-start-1 @2xl:w-[17%]`}>
                        <p className="break-words text-sm font-semibold leading-snug text-ink">{k.namaAnak}</p>
                        <p className="text-[11px] text-muted @2xl:text-xs">
                          {k.pengajar}
                          <span className="@2xl:hidden"> · dari {k.pengaju === "ortu" ? "orang tua" : "guru"}</span>
                        </p>
                      </td>
                      <td className={`${sel} col-start-3 row-start-1 text-right text-[13px] @2xl:w-[17%] @2xl:text-left @2xl:text-sm`}>
                        <p className="whitespace-nowrap font-semibold text-ink">
                          {tglKonsultasi(k.tanggal, true).replace(/ \d{4}$/, "")}
                          <span className="hidden @2xl:inline"> {k.tanggal.slice(0, 4)}</span>
                        </p>
                        <p className="whitespace-nowrap font-semibold text-violet-dark">
                          {k.jam}–{jamSelesai(k.jam)}
                        </p>
                        {k.status === "menunggu_guru" && (k.lewat || k.bentrok) && (
                          <p className="mt-1 whitespace-normal text-[11px] font-semibold text-[#b4235a] @2xl:text-xs">
                            {k.lewat ? "Jam ini sudah lewat." : "Jam ini sudah terisi."} Usulkan jam lain.
                          </p>
                        )}
                      </td>
                      <td className={`${sel} col-span-3 row-start-2 text-[13px] @2xl:text-sm`}>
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
                      <td className={`${sel} col-start-1 row-start-3 self-center`}>
                        <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold @2xl:px-2.5 @2xl:py-1 @2xl:text-xs ${STATUS[k.status].warna}`}>
                          {(k.status === "disetujui" || k.status === "selesai") && <CentangGambar className="h-3.5 w-3.5" tebal={2.6} />}
                          {STATUS[k.status].label}
                        </span>
                        <p className="mt-1 hidden text-xs text-ink @2xl:block">
                          Dari {k.pengaju === "ortu" ? "orang tua" : "guru"}
                        </p>
                      </td>
                      <td className={`${sel} col-span-2 col-start-2 row-start-3 self-center @max-2xl:[&_button]:py-1.5`}>
                        <div className="flex items-center justify-end gap-1.5">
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
            <label className="block text-xs font-semibold text-ink">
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
              <button type="button" onClick={() => setForm(null)} className={`${tombolKecil}`}>Batal</button>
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
              <label className="block text-xs font-semibold text-ink">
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
              <button type="button" onClick={() => setAksi(null)} className={`${tombolKecil}`}>Kembali</button>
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
