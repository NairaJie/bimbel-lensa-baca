"use client";

import TombolIkon, { IkonAktif, IkonKunci, IkonNonaktif, IkonTtd, IkonUbah } from "@/components/TombolIkon";
import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import KotakAkunOrtu, { type InfoAkunOrtu } from "@/components/KotakAkunOrtu";
import ModalAdmin from "@/components/ModalAdmin";
import TandaTanganPad from "@/components/TandaTanganPad";
import { inputIsi, kartu, labelPeran, pesanGalat, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { Akun } from "@/lib/akunStore";

type Props = { akunSaya: string; daftarPengajar: string[]; onTidakSah: () => void };
type FormStaf = { nama: string; username: string; peran: "guru" | "admin"; namaPengajar: string };
type FormUbah = { id: string; nama: string; username: string; namaPengajar: string };
type FormSandi = { id: string; mode: "atur" | "sementara"; sandi: string; ulang: string; wajibGanti: boolean; lihat: boolean };
type HasilStaf = { nama: string; username: string; sandi: string; sementara: boolean };


function waktu(iso: string | null) {
  if (!iso) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

function usernameDariNama(nama: string): string {
  const dasar = nama
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/^(miss|mr|mrs|ms|bu|ibu|pak|bapak|kak)\s+/, "")
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.+|\.+$/g, "");
  return dasar ? `${dasar}.guru`.slice(0, 30) : "";
}

// Menu Akun Pengguna (Master saja): akun Master/guru dan akun orang tua. UC-A04, A05, A06 + tanda tangan guru mana pun.
// Akun guru tidak ditanam di kode: Master membuatnya di sini, boleh ditautkan ke nama pengajar di Jadwal & Slot.
export default function AkunEditor({ akunSaya, daftarPengajar, onTidakSah }: Props) {
  const [items, setItems] = useState<Akun[] | null>(null);
  const [galat, setGalat] = useState("");
  const [galatModal, setGalatModal] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [formStaf, setFormStaf] = useState<FormStaf | null>(null);
  const [formUbah, setFormUbah] = useState<FormUbah | null>(null);
  const [formSandi, setFormSandi] = useState<FormSandi | null>(null);
  const [ttdId, setTtdId] = useState<string | null>(null);
  const [hasilOrtu, setHasilOrtu] = useState<InfoAkunOrtu | null>(null);
  const [hasilStaf, setHasilStaf] = useState<HasilStaf | null>(null);
  const [disalin, setDisalin] = useState(false);
  const [cari, setCari] = useState("");

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/akun", { cache: "no-store" });
      if (res.status === 401) return onTidakSah();
      const data = (await res.json().catch(() => ({}))) as { items?: Akun[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat akun.");
      setItems(data.items);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat akun.");
    }
  }, [onTidakSah]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  // Galat dari form di dalam jendela ditampilkan di jendela itu; galat lain di atas halaman.
  async function panggil(metode: "POST" | "PATCH", badan: object, diModal = false): Promise<Record<string, unknown> | null> {
    setSibuk(true);
    setGalat("");
    setGalatModal("");
    const tulis = diModal ? setGalatModal : setGalat;
    try {
      const res = await fetch("/api/admin/akun", {
        method: metode,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(badan),
      });
      if (res.status === 401) {
        onTidakSah();
        return null;
      }
      const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string };
      if (!res.ok) {
        tulis(data.error || "Gagal menyimpan.");
        return null;
      }
      await muat();
      return data;
    } catch {
      tulis("Gagal terhubung ke server.");
      return null;
    } finally {
      setSibuk(false);
    }
  }

  const staf = useMemo(
    () => (items ?? []).filter((a) => a.peran !== "ortu").sort((a, b) => (a.peran === b.peran ? a.nama.localeCompare(b.nama) : a.peran === "admin" ? -1 : 1)),
    [items],
  );
  const ortu = useMemo(() => {
    const q = cari.trim().toLowerCase();
    return (items ?? []).filter(
      (a) => a.peran === "ortu" && (!q || a.username.includes(q) || (a.namaAnak ?? "").toLowerCase().includes(q)),
    );
  }, [items, cari]);
  const jumlahGuru = staf.filter((a) => a.peran === "guru").length;
  // Pengajar di Jadwal & Slot yang belum punya akun: tampil sebagai pintasan "Buat akun".
  const pengajarTanpaAkun = useMemo(
    () => (items === null ? [] : daftarPengajar.filter((p) => !staf.some((a) => a.namaPengajar === p))),
    [items, daftarPengajar, staf],
  );

  function bukaTambah(namaPengajar = "") {
    setGalatModal("");
    setFormStaf({ nama: namaPengajar, username: usernameDariNama(namaPengajar), peran: "guru", namaPengajar });
  }

  async function simpanStaf(e: FormEvent) {
    e.preventDefault();
    if (!formStaf) return;
    const data = await panggil("POST", { aksi: "buat_staf", ...formStaf }, true);
    if (data) {
      const akun = data.akun as Akun;
      setFormStaf(null);
      setDisalin(false);
      setHasilStaf({ nama: akun.nama, username: akun.username, sandi: String(data.sandiSementara ?? ""), sementara: true });
    }
  }

  async function simpanUbah(e: FormEvent) {
    e.preventDefault();
    if (!formUbah) return;
    const { id, ...isi } = formUbah;
    const a = items?.find((x) => x.id === id);
    const badan: Record<string, unknown> = { id, aksi: "ubah", nama: isi.nama, username: isi.username };
    if (a?.peran !== "ortu") badan.namaPengajar = isi.namaPengajar;
    if (await panggil("PATCH", badan, true)) setFormUbah(null);
  }

  async function simpanSandi(e: FormEvent) {
    e.preventDefault();
    if (!formSandi) return;
    const a = items?.find((x) => x.id === formSandi.id);
    if (!a) return;
    if (formSandi.mode === "atur") {
      if (formSandi.sandi !== formSandi.ulang) return setGalatModal("Kedua kata sandi belum sama.");
      const data = await panggil("PATCH", { id: a.id, aksi: "atur_sandi", sandi: formSandi.sandi, wajibGanti: formSandi.wajibGanti }, true);
      if (!data) return;
      setFormSandi(null);
      if (a.peran === "ortu") {
        setHasilOrtu({ namaAnak: a.namaAnak ?? a.nama, namaOrtu: a.namaOrtu ?? "", noHp: a.noHp ?? "", username: a.username, status: "reset" });
      } else {
        setDisalin(false);
        setHasilStaf({ nama: a.nama, username: a.username, sandi: formSandi.sandi, sementara: formSandi.wajibGanti });
      }
      return;
    }
    const data = await panggil("PATCH", { id: a.id, aksi: "reset" }, true);
    if (!data) return;
    setFormSandi(null);
    const sandi = String(data.sandiSementara ?? "");
    if (a.peran === "ortu") {
      setHasilOrtu({
        namaAnak: a.namaAnak ?? a.nama,
        namaOrtu: a.namaOrtu ?? "",
        noHp: a.noHp ?? "",
        username: a.username,
        sandiSementara: sandi,
        status: "reset",
      });
    } else {
      setDisalin(false);
      setHasilStaf({ nama: a.nama, username: a.username, sandi, sementara: true });
    }
  }

  async function aturAktif(a: Akun) {
    const kata = a.aktif ? "Nonaktifkan" : "Aktifkan";
    const akibat = a.aktif ? " Akun ini tidak bisa masuk sampai diaktifkan lagi." : "";
    if (!window.confirm(`${kata} akun ${a.username}?${akibat}`)) return;
    await panggil("PATCH", { id: a.id, aksi: "ubah", aktif: !a.aktif });
  }

  async function salin(teks: string) {
    try {
      await navigator.clipboard.writeText(teks);
      setDisalin(true);
    } catch {
      setDisalin(false);
    }
  }

  function tombolBaris(a: Akun) {
    const sendiri = a.id === akunSaya;
    return (
      <div className="flex justify-end gap-1">
        <TombolIkon
          label="Ubah nama/username"
          onClick={() => {
            setGalatModal("");
            setFormUbah({ id: a.id, nama: a.nama, username: a.username, namaPengajar: a.namaPengajar ?? "" });
          }}
        >
          <IkonUbah />
        </TombolIkon>
        {!sendiri && (
          <TombolIkon
            label="Kata sandi"
            onClick={() => {
              setGalatModal("");
              setFormSandi({ id: a.id, mode: "atur", sandi: "", ulang: "", wajibGanti: a.peran === "ortu", lihat: false });
            }}
          >
            <IkonKunci />
          </TombolIkon>
        )}
        {a.peran !== "ortu" && (
          <TombolIkon label="Tanda tangan" onClick={() => setTtdId(a.id)}>
            <IkonTtd />
          </TombolIkon>
        )}
        {!sendiri && (
          <TombolIkon
            label={a.aktif ? "Nonaktifkan akun" : "Aktifkan akun"}
            warna={a.aktif ? "bahaya" : "lembut"}
            disabled={sibuk}
            onClick={() => void aturAktif(a)}
          >
            {a.aktif ? <IkonNonaktif /> : <IkonAktif />}
          </TombolIkon>
        )}
      </div>
    );
  }

  function selStatus(a: Akun) {
    return (
      <div className="flex flex-wrap items-center gap-1">
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${a.aktif ? "bg-mint text-ok" : "bg-pink text-[#b4235a]"}`}>
          {a.aktif ? "Aktif" : "Nonaktif"}
        </span>
        {a.wajibGantiSandi && <span className="rounded-full bg-lemon px-2 py-0.5 text-[11px] font-bold text-ink">Belum ganti sandi</span>}
      </div>
    );
  }

  const akunUbah = formUbah ? items?.find((a) => a.id === formUbah.id) : null;
  const akunSandi = formSandi ? items?.find((a) => a.id === formSandi.id) : null;
  const akunTtd = ttdId ? items?.find((a) => a.id === ttdId) : null;
  const kepala = "px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-muted";

  return (
    <div className="space-y-5">
      {galat && <p className={pesanGalat} role="alert">{galat}</p>}

      {/* MASTER DAN GURU */}
      <section className={kartu}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-ink">Master dan guru</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-muted">
              Master memegang semua menu. Guru membuka Pendaftaran, Isi Kelas, Data Siswa, dan (nanti) Penilaian. Saat ini{" "}
              <b className="text-ink">{jumlahGuru} akun guru</b>.
            </p>
          </div>
          <button type="button" className={tombolUtamaKecil} onClick={() => bukaTambah()}>
            + Tambah guru
          </button>
        </div>

        {pengajarTanpaAkun.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-lemon/40 px-3 py-2 text-xs text-ink">
            <span className="font-bold">Pengajar di jadwal yang belum punya akun:</span>
            {pengajarTanpaAkun.map((p) => (
              <button key={p} type="button" className={`${tombolKecil} !py-1`} onClick={() => bukaTambah(p)}>
                + {p}
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr>
                <th className={kepala}>Nama</th>
                <th className={kepala}>Peran</th>
                <th className={kepala}>Status</th>
                <th className={kepala}>Tanda tangan</th>
                <th className={kepala}>Masuk terakhir</th>
                <th className={kepala} />
              </tr>
            </thead>
            <tbody>
              {items === null ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
              ) : staf.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-muted">Belum ada akun.</td></tr>
              ) : (
                staf.map((a) => (
                  <tr key={a.id} className="border-t border-lilac/60 align-middle">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">
                        {a.nama}
                        {a.id === akunSaya && <span className="ml-1.5 text-[11px] font-medium text-muted">(Anda)</span>}
                      </p>
                      <p className="font-mono text-xs text-muted">{a.username}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs">
                      <span className={`rounded-full px-2 py-0.5 font-bold ${a.peran === "admin" ? "bg-violet text-white" : "bg-lilac text-violet"}`}>
                        {labelPeran(a.peran)}
                      </span>
                      {a.namaPengajar && <span className="mt-1 block text-muted">Jadwal: {a.namaPengajar}</span>}
                    </td>
                    <td className="px-3 py-2.5">{selStatus(a)}</td>
                    <td className="px-3 py-2.5 text-xs">
                      {a.punyaTandaTangan ? <span className="font-bold text-ok">Sudah ada</span> : <span className="text-muted">Belum ada</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted">{waktu(a.loginTerakhir)}</td>
                    <td className="px-3 py-2.5">{tombolBaris(a)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ORANG TUA */}
      <section className={kartu}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-ink">Akun orang tua</h2>
            <p className="mt-0.5 text-xs text-muted">Satu akun per anak, dibuat otomatis saat status pendaftar menjadi Mulai belajar. Anak dari data lama atau impor: buatkan akunnya di Data Siswa.</p>
          </div>
          <input
            type="search"
            placeholder="Cari nama anak atau username"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={`${inputIsi} !mt-0 sm:max-w-xs`}
          />
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr>
                <th className={kepala}>Anak</th>
                <th className={kepala}>Username</th>
                <th className={kepala}>Status</th>
                <th className={kepala}>Masuk terakhir</th>
                <th className={kepala} />
              </tr>
            </thead>
            <tbody>
              {items === null ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
              ) : ortu.length === 0 ? (
                <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">{cari ? "Tidak ada yang cocok." : "Belum ada akun orang tua."}</td></tr>
              ) : (
                ortu.map((a) => (
                  <tr key={a.id} className="border-t border-lilac/60 align-middle">
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">{a.namaAnak}</p>
                      <p className="text-xs text-muted">
                        {a.namaOrtu || "-"}
                        {a.statusSiswa && a.statusSiswa !== "aktif" && <> · anak {a.statusSiswa}</>}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs font-bold text-ink">{a.username}</td>
                    <td className="px-3 py-2.5">{selStatus(a)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted">{waktu(a.loginTerakhir)}</td>
                    <td className="px-3 py-2.5">{tombolBaris(a)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* JENDELA: TAMBAH GURU */}
      {formStaf && (
        <ModalAdmin judul="Tambah akun guru" subjudul="Kata sandi sementara dibuat otomatis dan wajib diganti saat masuk pertama." onTutup={() => setFormStaf(null)}>
          <form onSubmit={simpanStaf} className="space-y-3">
            <label className="block text-xs font-bold text-ink">
              Nama lengkap
              <input className={inputIsi} value={formStaf.nama} onChange={(e) => setFormStaf({ ...formStaf, nama: e.target.value })} required autoFocus />
            </label>
            <label className="block text-xs font-bold text-ink">
              Username untuk masuk
              <input
                className={`${inputIsi} font-mono`}
                value={formStaf.username}
                autoCapitalize="none"
                onChange={(e) => setFormStaf({ ...formStaf, username: e.target.value.toLowerCase() })}
                required
              />
              <span className="mt-1 block font-medium text-muted">4–30 karakter: huruf kecil, angka, titik, garis bawah, atau minus.</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-ink">
                Peran
                <select className={inputIsi} value={formStaf.peran} onChange={(e) => setFormStaf({ ...formStaf, peran: e.target.value as "guru" | "admin" })}>
                  <option value="guru">Guru</option>
                  <option value="admin">Master (semua akses)</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-ink">
                Pengajar di jadwal
                <select className={inputIsi} value={formStaf.namaPengajar} onChange={(e) => setFormStaf({ ...formStaf, namaPengajar: e.target.value })}>
                  <option value="">Tidak ditautkan</option>
                  {daftarPengajar.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
            </div>
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setFormStaf(null)} className={`${tombolKecil} !bg-lilac-soft`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Buat akun"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {/* JENDELA: UBAH AKUN */}
      {formUbah && akunUbah && (
        <ModalAdmin judul={`Ubah akun ${akunUbah.username}`} subjudul={labelPeran(akunUbah.peran)} onTutup={() => setFormUbah(null)}>
          <form onSubmit={simpanUbah} className="space-y-3">
            <label className="block text-xs font-bold text-ink">
              {akunUbah.peran === "ortu" ? "Nama orang tua (tampilan)" : "Nama tampilan"}
              <input className={inputIsi} value={formUbah.nama} onChange={(e) => setFormUbah({ ...formUbah, nama: e.target.value })} required />
            </label>
            <label className="block text-xs font-bold text-ink">
              Username
              <input
                className={`${inputIsi} font-mono`}
                value={formUbah.username}
                autoCapitalize="none"
                onChange={(e) => setFormUbah({ ...formUbah, username: e.target.value.toLowerCase() })}
                required
              />
              <span className="mt-1 block font-medium text-muted">
                {akunUbah.id === akunSaya
                  ? "Ini akun Anda sendiri. Setelah username diganti, masuk berikutnya pakai username baru."
                  : "Kalau username diganti, kabari pemilik akun username barunya."}
              </span>
            </label>
            {akunUbah.peran !== "ortu" && (
              <label className="block text-xs font-bold text-ink">
                Pengajar di jadwal
                <select className={inputIsi} value={formUbah.namaPengajar} onChange={(e) => setFormUbah({ ...formUbah, namaPengajar: e.target.value })}>
                  <option value="">Tidak ditautkan</option>
                  {daftarPengajar.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </label>
            )}
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setFormUbah(null)} className={`${tombolKecil} !bg-lilac-soft`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>{sibuk ? "Menyimpan..." : "Simpan"}</button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {/* JENDELA: KATA SANDI */}
      {formSandi && akunSandi && (
        <ModalAdmin judul={`Kata sandi ${akunSandi.username}`} subjudul={`${labelPeran(akunSandi.peran)} · ${akunSandi.peran === "ortu" ? akunSandi.namaAnak : akunSandi.nama}`} onTutup={() => setFormSandi(null)}>
          <form onSubmit={simpanSandi} className="space-y-3">
            <div className="grid grid-cols-2 gap-1 rounded-full bg-lilac-soft p-1 text-xs font-bold">
              {(["atur", "sementara"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFormSandi({ ...formSandi, mode: m })}
                  className={`cursor-pointer rounded-full px-3 py-1.5 ${formSandi.mode === m ? "bg-violet text-white" : "text-muted hover:text-ink"}`}
                >
                  {m === "atur" ? "Tentukan sendiri" : "Buat sandi sementara"}
                </button>
              ))}
            </div>

            {formSandi.mode === "atur" ? (
              <>
                <label className="block text-xs font-bold text-ink">
                  Kata sandi baru (minimal 8 karakter)
                  <input
                    type={formSandi.lihat ? "text" : "password"}
                    className={inputIsi}
                    value={formSandi.sandi}
                    autoComplete="new-password"
                    onChange={(e) => setFormSandi({ ...formSandi, sandi: e.target.value })}
                    required
                    minLength={8}
                  />
                </label>
                <label className="block text-xs font-bold text-ink">
                  Ulangi kata sandi baru
                  <input
                    type={formSandi.lihat ? "text" : "password"}
                    className={inputIsi}
                    value={formSandi.ulang}
                    autoComplete="new-password"
                    onChange={(e) => setFormSandi({ ...formSandi, ulang: e.target.value })}
                    required
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  <input type="checkbox" checked={formSandi.lihat} onChange={(e) => setFormSandi({ ...formSandi, lihat: e.target.checked })} />
                  Tampilkan kata sandi
                </label>
                <label className="flex items-start gap-2 text-xs font-medium text-ink">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={formSandi.wajibGanti}
                    onChange={(e) => setFormSandi({ ...formSandi, wajibGanti: e.target.checked })}
                  />
                  Wajib diganti pemilik akun saat masuk berikutnya (disarankan bila sandi dikirim lewat chat)
                </label>
              </>
            ) : (
              <p className="rounded-xl bg-lilac-soft p-3 text-xs text-ink">
                Sistem membuat kata sandi acak 8 huruf yang hanya tampil sekali. Pemilik akun wajib menggantinya saat masuk.
                {akunSandi.peran === "ortu" && " Setelah itu ada tombol untuk mengirimnya lewat WhatsApp."}
              </p>
            )}
            <p className="text-[11px] text-muted">Kata sandi lama langsung tidak berlaku dan perangkat yang sedang masuk akan keluar.</p>
            {galatModal && <p className={pesanGalat} role="alert">{galatModal}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setFormSandi(null)} className={`${tombolKecil} !bg-lilac-soft`}>Batal</button>
              <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>
                {sibuk ? "Menyimpan..." : formSandi.mode === "atur" ? "Simpan kata sandi" : "Buat sandi sementara"}
              </button>
            </div>
          </form>
        </ModalAdmin>
      )}

      {/* JENDELA: TANDA TANGAN */}
      {akunTtd && (
        <ModalAdmin
          judul={`Tanda tangan ${akunTtd.nama}`}
          subjudul="Dipakai di rapot dan sertifikat yang diterbitkan akun ini."
          onTutup={() => {
            setTtdId(null);
            void muat();
          }}
        >
          <TandaTanganPad key={akunTtd.id} url={`/api/admin/akun/${akunTtd.id}/tanda-tangan`} judul="" />
        </ModalAdmin>
      )}

      {/* JENDELA: HASIL KATA SANDI */}
      {hasilOrtu && (
        <ModalAdmin judul="Akun orang tua" onTutup={() => setHasilOrtu(null)}>
          <KotakAkunOrtu info={hasilOrtu} onTutup={() => setHasilOrtu(null)} />
        </ModalAdmin>
      )}
      {hasilStaf && (
        <ModalAdmin judul={hasilStaf.sementara ? "Kata sandi sementara siap" : "Kata sandi tersimpan"} subjudul={hasilStaf.nama} onTutup={() => setHasilStaf(null)}>
          <div className="space-y-3">
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-lilac-soft p-3">
                <dt className="text-[11px] font-bold text-muted">Username</dt>
                <dd className="font-mono text-base font-bold text-ink">{hasilStaf.username}</dd>
              </div>
              <div className="rounded-xl bg-lilac-soft p-3">
                <dt className="text-[11px] font-bold text-muted">Kata sandi</dt>
                <dd className="break-all font-mono text-base font-bold text-ink">{hasilStaf.sandi}</dd>
              </div>
            </dl>
            <p className="text-xs text-muted">
              <b className="text-ink">Hanya tampil sekali.</b> Berikan langsung ke pemilik akun.
              {hasilStaf.sementara && " Saat masuk pertama, ia akan diminta membuat kata sandi baru."} Masuk lewat halaman{" "}
              <span className="font-mono">/admin</span>.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                className={`${tombolKecil} !bg-lilac-soft`}
                onClick={() => void salin(`Username: ${hasilStaf.username}\nKata sandi: ${hasilStaf.sandi}`)}
              >
                {disalin ? "Tersalin" : "Salin"}
              </button>
              <button type="button" className={tombolUtamaKecil} onClick={() => setHasilStaf(null)}>Selesai</button>
            </div>
          </div>
        </ModalAdmin>
      )}
    </div>
  );
}
