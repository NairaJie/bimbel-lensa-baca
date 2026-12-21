"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import { TombolUnduhSertifikat } from "@/components/TombolRapot";
import TabPil from "@/components/TabPil";
import { inputIsi, kartu, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { keNomorWa } from "@/lib/formatPendaftar";
import { linkWa, pesanPengingatAlumni } from "@/lib/pesanWa";
import type { BarisKelulusan } from "@/lib/sertifikatStore";
import { bangunJadwal, cariSesiDiJadwal, formatLabelSesi, type JadwalConfig } from "@/lib/slotHelper";

// Menu Kelulusan (UC-L01..L04, N04): luluskan anak, terbitkan sertifikat, daftar alumni dan batas akses.
type Props = { config: JadwalConfig; admin: boolean; onTidakSah: () => void; onBukaProfil: () => void; onBerubah: () => void };
type Tab = "aktif" | "alumni";

function tgl(t: string | null) {
  if (!t) return "-";
  const [y, m, d] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
function tglPanjang(t: string) {
  const [y, m, d] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}
const hariIni = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());

export default function KelulusanEditor({ config, admin, onTidakSah: onTidakSahProp, onBukaProfil, onBerubah: onBerubahProp }: Props) {
  const tidakSahRef = useRef(onTidakSahProp);
  const berubahRef = useRef(onBerubahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
    berubahRef.current = onBerubahProp;
  });
  const onTidakSah = useCallback(() => tidakSahRef.current(), []);

  const [daftar, setDaftar] = useState<BarisKelulusan[] | null>(null);
  const [teks, setTeks] = useState("");
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [tab, setTab] = useState<Tab>("aktif");
  const [cari, setCari] = useState("");
  const [lulusId, setLulusId] = useState<string | null>(null);
  const [terbitId, setTerbitId] = useState<string | null>(null);
  const [ubahTeks, setUbahTeks] = useState(false);

  const jadwal = useMemo(() => bangunJadwal(config).jadwal, [config]);
  const labelSesi = useCallback(
    (id: string) => {
      const s = cariSesiDiJadwal(jadwal, id);
      return s ? formatLabelSesi(s) : "Sesi tidak ada di jadwal";
    },
    [jadwal],
  );

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/kelulusan", { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { daftar?: BarisKelulusan[]; teks?: string; error?: string };
      if (!res.ok || !data.daftar) throw new Error(data.error || "Gagal memuat data.");
      setDaftar(data.daftar);
      setTeks(data.teks ?? "");
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat data.");
    }
  }, [onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data awal
    void muat();
  }, [muat]);

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (daftar ?? []).filter(
      (b) => (tab === "aktif" ? b.status === "aktif" : b.status !== "aktif") && (!q || `${b.namaAnak} ${b.namaOrtu}`.toLowerCase().includes(q)),
    );
  }, [daftar, tab, cari]);
  const jumlahAlumni = (daftar ?? []).filter((b) => b.status !== "aktif").length;
  const pilihLulus = daftar?.find((b) => b.siswaId === lulusId) ?? null;
  const pilihTerbit = daftar?.find((b) => b.siswaId === terbitId) ?? null;

  function selesai(pesan: string) {
    setLulusId(null);
    setTerbitId(null);
    setInfo(pesan);
    void muat();
    berubahRef.current();
  }

  return (
    <div className="space-y-4">
      <div className={`${kartu} space-y-3`}>
        <div className="flex flex-wrap items-center gap-2">
          <TabPil
            label="Kelompok anak"
            nilai={tab}
            onPilih={setTab}
            opsi={[
              { id: "aktif", label: "Anak aktif" },
              { id: "alumni", label: "Alumni", jumlah: jumlahAlumni },
            ]}
          />
          <input
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama anak atau orang tua"
            className={`${inputIsi} !mt-0 min-w-0 flex-1 sm:max-w-xs`}
          />
        </div>
        <div className="rounded-xl bg-lilac-soft px-3 py-2 text-xs text-ink">
          <span className="font-bold text-muted">Kalimat kelulusan di sertifikat: </span>
          &ldquo;… {teks} &rdquo;
          {admin && (
            <button type="button" className="ml-2 font-bold text-violet underline" onClick={() => setUbahTeks(true)}>
              Ubah
            </button>
          )}
        </div>
        {info && <p className={pesanOk}>{info}</p>}
        {galat && <p className={pesanGalat}>{galat}</p>}
      </div>

      <div className={`${kartu} !p-0 overflow-x-auto`}>
        {!daftar ? (
          <p className="p-6 text-center text-sm text-muted">Memuat...</p>
        ) : tampil.length === 0 ? (
          <p className="p-6 text-center text-sm text-muted">{tab === "aktif" ? "Tidak ada anak aktif." : "Belum ada alumni."}</p>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-wide text-muted">
              <tr>
                <th className="px-3 py-2">Anak</th>
                <th className="px-3 py-2">{tab === "aktif" ? "Sesi" : "Status"}</th>
                <th className="px-3 py-2">Rapot terakhir</th>
                <th className="px-3 py-2">{tab === "aktif" ? "" : "Akses orang tua"}</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {tampil.map((b) => {
                const hampirHabis = b.sisaHariAkses !== null && b.sisaHariAkses <= 30;
                return (
                  <tr key={b.siswaId} className="border-t border-lilac/60 align-top">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">{b.namaAnak}</p>
                      <p className="text-xs text-muted">Masuk {tgl(b.tanggalMasuk)}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {tab === "aktif" ? (
                        labelSesi(b.sesiId)
                      ) : (
                        <>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${b.status === "lulus" ? "bg-mint text-ok" : "bg-lilac text-muted"}`}>
                            {b.status === "lulus" ? "Lulus" : "Keluar"}
                          </span>
                          <span className="mt-1 block text-muted">{tgl(b.tanggalSelesai)}</span>
                        </>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-ink">
                      {b.rapotTerakhir ? (
                        <>
                          <b>{b.rapotTerakhir.tercapai}</b>/{b.rapotTerakhir.total} tercapai
                          <span className="block text-muted">{b.rapotTerakhir.periode}</span>
                        </>
                      ) : (
                        <span className="text-muted">Belum ada rapot terbit</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      {tab === "alumni" &&
                        (b.aksesSampai ? (
                          <>
                            <span className={hampirHabis ? "font-bold text-[#b4235a]" : "text-ink"}>
                              {b.sisaHariAkses !== null && b.sisaHariAkses < 0 ? "Berakhir" : "Sampai"} {tgl(b.aksesSampai)}
                            </span>
                            {hampirHabis && b.sisaHariAkses! >= 0 && b.punyaAkun && b.noHp && (
                              <a
                                href={linkWa(
                                  keNomorWa(b.noHp),
                                  pesanPengingatAlumni({
                                    namaOrtu: b.namaOrtu,
                                    namaAnak: b.namaAnak,
                                    aksesSampai: tglPanjang(b.aksesSampai),
                                    url: `${window.location.origin}/masuk`,
                                  }),
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="mt-1 block font-bold text-[#1f9d55] underline"
                              >
                                Kirim pengingat WA
                              </a>
                            )}
                          </>
                        ) : (
                          <span className="text-muted">-</span>
                        ))}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex flex-col items-end gap-1.5">
                        {b.status === "aktif" && (
                          <button type="button" className={tombolUtamaKecil} onClick={() => setLulusId(b.siswaId)}>
                            Luluskan
                          </button>
                        )}
                        {b.sertifikat ? (
                          <>
                            <span className="text-[11px] font-bold text-ok">Sertifikat {b.sertifikat.nomor}</span>
                            <TombolUnduhSertifikat
                              dataUrl={`/api/admin/sertifikat/${b.siswaId}`}
                              ttdUrl={`/api/admin/sertifikat/${b.siswaId}/ttd`}
                              className={`${tombolKecil} !bg-lilac-soft`}
                              label="Unduh PDF"
                            />
                          </>
                        ) : (
                          b.status === "lulus" && (
                            <button type="button" className={tombolUtamaKecil} onClick={() => setTerbitId(b.siswaId)}>
                              Terbitkan sertifikat
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {pilihLulus && (
        <FormLulus
          anak={pilihLulus}
          mode="luluskan"
          onTutup={() => setLulusId(null)}
          onTidakSah={onTidakSah}
          onBukaProfil={onBukaProfil}
          onSelesai={(nomor) =>
            selesai(nomor ? `${pilihLulus.namaAnak} lulus. Sertifikat ${nomor} sudah terbit.` : `${pilihLulus.namaAnak} sudah ditandai lulus.`)
          }
        />
      )}
      {pilihTerbit && (
        <FormLulus
          anak={pilihTerbit}
          mode="terbitkan"
          onTutup={() => setTerbitId(null)}
          onTidakSah={onTidakSah}
          onBukaProfil={onBukaProfil}
          onSelesai={(nomor) => selesai(`Sertifikat ${nomor ?? ""} untuk ${pilihTerbit.namaAnak} sudah terbit.`)}
        />
      )}
      {ubahTeks && (
        <FormTeks
          awal={teks}
          onTutup={() => setUbahTeks(false)}
          onSimpan={(t) => {
            setTeks(t);
            setUbahTeks(false);
            setInfo("Kalimat kelulusan disimpan. Berlaku untuk sertifikat yang terbit setelah ini.");
          }}
        />
      )}
    </div>
  );
}

function FormLulus({
  anak,
  mode,
  onTutup,
  onTidakSah,
  onBukaProfil,
  onSelesai,
}: {
  anak: BarisKelulusan;
  mode: "luluskan" | "terbitkan";
  onTutup: () => void;
  onTidakSah: () => void;
  onBukaProfil: () => void;
  onSelesai: (nomor: string | null) => void;
}) {
  const [tanggal, setTanggal] = useState(hariIni());
  const [catatan, setCatatan] = useState("");
  const [terbitkan, setTerbitkan] = useState(true);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [tanpaTtd, setTanpaTtd] = useState(false);
  const belum = anak.rapotTerakhir?.belumTercapai ?? 0;

  async function kirim() {
    if (
      mode === "luluskan" &&
      !(await konfirmasi({
        judul: `Luluskan ${anak.namaAnak}?`,
        pesan: `${anak.namaAnak} akan keluar dari Isi Kelas dan kursinya terbuka.`,
        labelOk: "Luluskan",
        bahaya: false,
      }))
    )
      return;
    setSibuk(true);
    setGalat("");
    setTanpaTtd(false);
    try {
      const res = await fetch(`/api/admin/sertifikat/${anak.siswaId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          mode === "luluskan"
            ? { aksi: "luluskan", tanggalLulus: tanggal, catatanPenutup: catatan, terbitkan }
            : { aksi: "terbitkan", catatanPenutup: catatan },
        ),
      });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { nomor?: string | null; error?: string };
      if (!res.ok) {
        setGalat(data.error || "Gagal menyimpan.");
        setTanpaTtd(res.status === 422);
        return;
      }
      onSelesai(data.nomor ?? null);
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <ModalAdmin
      judul={mode === "luluskan" ? `Luluskan ${anak.namaAnak}` : `Sertifikat ${anak.namaAnak}`}
      subjudul={mode === "luluskan" ? "Keputusan lulus diambil guru, tidak otomatis dari nilai." : `Lulus ${tgl(anak.tanggalSelesai)}`}
      onTutup={onTutup}
    >
      <div className="space-y-3">
        {mode === "luluskan" && belum > 0 && (
          <p className="rounded-xl bg-lemon px-3 py-2 text-xs font-bold text-ink" role="alert">
            Masih ada {belum} kemampuan Belum Tercapai di rapot terakhir ({anak.rapotTerakhir?.periode}). Tetap bisa diluluskan bila
            menurut guru sudah siap.
          </p>
        )}
        {mode === "luluskan" && !anak.rapotTerakhir && (
          <p className="rounded-xl bg-lemon px-3 py-2 text-xs font-bold text-ink">Anak ini belum punya rapot terbit. Linimasa di ringkasan belajar akan kosong.</p>
        )}
        {mode === "luluskan" && (
          <label className="block text-xs font-bold text-muted">
            Tanggal lulus
            <input type="date" value={tanggal} max={hariIni()} min={anak.tanggalMasuk} onChange={(e) => setTanggal(e.target.value)} className={inputIsi} />
          </label>
        )}
        {mode === "luluskan" && (
          <label className="flex items-start gap-2 text-sm text-ink">
            <input type="checkbox" checked={terbitkan} onChange={(e) => setTerbitkan(e.target.checked)} className="mt-1" />
            <span>
              Terbitkan sertifikat sekarang
              <span className="block text-xs text-muted">Memakai tanda tangan digital Anda. Bisa juga diterbitkan nanti dari tab Alumni.</span>
            </span>
          </label>
        )}
        {(mode === "terbitkan" || terbitkan) && (
          <label className="block text-xs font-bold text-muted">
            Catatan penutup guru (ikut di halaman ringkasan belajar)
            <textarea
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              maxLength={1000}
              rows={4}
              className={inputIsi}
              placeholder={`Pesan singkat untuk ${anak.namaAnak.split(" ")[0]} dan orang tua`}
            />
            <span className="mt-0.5 block text-right font-medium">{catatan.length}/1000</span>
          </label>
        )}
        {galat && (
          <p className={pesanGalat}>
            {galat}
            {tanpaTtd && (
              <button type="button" className="ml-1 underline" onClick={onBukaProfil}>
                Buka Profil Saya
              </button>
            )}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className={`${tombolKecil} !bg-lilac-soft`} onClick={onTutup} disabled={sibuk}>
            Batal
          </button>
          <button type="button" className={tombolUtamaKecil} onClick={() => void kirim()} disabled={sibuk}>
            {sibuk ? "Menyimpan..." : mode === "luluskan" ? (terbitkan ? "Luluskan dan terbitkan" : "Luluskan") : "Terbitkan sertifikat"}
          </button>
        </div>
      </div>
    </ModalAdmin>
  );
}

function FormTeks({ awal, onTutup, onSimpan }: { awal: string; onTutup: () => void; onSimpan: (t: string) => void }) {
  const [teks, setTeks] = useState(awal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  async function simpan() {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch("/api/admin/kelulusan", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ teks }) });
      const data = (await res.json().catch(() => ({}))) as { teks?: string; error?: string };
      if (!res.ok || !data.teks) return setGalat(data.error || "Gagal menyimpan.");
      onSimpan(data.teks);
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }
  return (
    <ModalAdmin judul="Kalimat kelulusan" subjudul="Tampil di sertifikat setelah nama anak." onTutup={onTutup}>
      <div className="space-y-3">
        <textarea value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={300} rows={3} className={inputIsi} />
        <p className="text-xs text-muted">Sertifikat yang sudah terbit tidak berubah.</p>
        {galat && <p className={pesanGalat}>{galat}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className={`${tombolKecil} !bg-lilac-soft`} onClick={onTutup}>
            Batal
          </button>
          <button type="button" className={tombolUtamaKecil} disabled={sibuk} onClick={() => void simpan()}>
            Simpan
          </button>
        </div>
      </div>
    </ModalAdmin>
  );
}
