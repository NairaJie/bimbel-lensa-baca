"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";
import GantiSandiForm from "@/components/GantiSandiForm";
import InputSandi from "@/components/InputSandi";
import TandaTanganPad from "@/components/TandaTanganPad";
import TombolIkon, { IkonUbah } from "@/components/TombolIkon";
import { inputIsi, kartu, labelPeran, pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import type { Akun } from "@/lib/akunStore";

function waktu(iso: string | null) {
  if (!iso) return "Belum pernah";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

function inisial(nama: string) {
  const b = nama.trim().split(/\s+/);
  return ((b[0]?.[0] ?? "") + (b[1]?.[0] ?? "")).toUpperCase() || "?";
}

// Profil Saya (staf): identitas (nama tampilan, username), keamanan (kata sandi), dan tanda tangan digital.
export default function ProfilEditor({ nama, username, peran }: { nama: string; username: string; peran: "admin" | "guru" }) {
  const router = useRouter();
  const [akun, setAkun] = useState<Akun | null>(null);
  const [ubah, setUbah] = useState<null | "nama" | "username">(null);
  const [isi, setIsi] = useState("");
  const [sandi, setSandi] = useState("");
  const [galat, setGalat] = useState("");
  const [ok, setOk] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    let batal = false;
    fetch("/api/admin/profil", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { akun: Akun } | null) => {
        if (!batal && d?.akun) setAkun(d.akun);
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, []);

  const namaKini = akun?.nama ?? nama;
  const usernameKini = akun?.username ?? username;

  function mulai(jenis: "nama" | "username") {
    setUbah(jenis);
    setIsi(jenis === "nama" ? namaKini : usernameKini);
    setSandi("");
    setGalat("");
    setOk("");
  }

  async function simpan(e: FormEvent) {
    e.preventDefault();
    setSibuk(true);
    setGalat("");
    try {
      const body = ubah === "nama" ? { nama: isi } : { username: isi, sandi };
      const res = await fetch("/api/admin/profil", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const d = (await res.json().catch(() => ({}))) as { akun?: Akun; error?: string };
      if (!res.ok || !d.akun) return setGalat(d.error || "Gagal menyimpan.");
      setAkun(d.akun);
      setOk(ubah === "nama" ? "Nama tersimpan." : "Username tersimpan. Pakai username baru saat masuk berikutnya.");
      setUbah(null);
      router.refresh();
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  const baris = (label: string, nilai: React.ReactNode, jenis?: "nama" | "username") => (
    <div className="flex items-center justify-between gap-3 border-b border-lilac/70 py-2.5 last:border-0">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
        <div className="truncate text-sm font-semibold text-ink">{nilai}</div>
      </div>
      {jenis && ubah !== jenis && (
        <TombolIkon label={`Ubah ${label.toLowerCase()}`} warna="lembut" onClick={() => mulai(jenis)}>
          <IkonUbah />
        </TombolIkon>
      )}
    </div>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <section className={kartu} aria-labelledby="profil-identitas">
        <div className="flex items-center gap-3">
          <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-violet font-display text-xl font-semibold text-white" aria-hidden>
            {inisial(namaKini)}
          </span>
          <div className="min-w-0">
            <h2 id="profil-identitas" className="truncate font-display text-xl font-semibold text-ink">{namaKini}</h2>
            <p className="text-xs text-muted">{labelPeran(peran)}{akun?.namaPengajar ? ` · pengajar ${akun.namaPengajar}` : ""}</p>
          </div>
        </div>

        {ok && <p className={`${pesanOk} mt-3`} role="status">{ok}</p>}

        <div className="mt-3">
          {baris("Nama tampilan", namaKini, "nama")}
          {ubah === "nama" && (
            <form onSubmit={simpan} className="space-y-2 rounded-panel bg-lilac-soft/60 p-3">
              <label className="block text-xs font-semibold text-ink">
                Nama tampilan
                <input className={inputIsi} value={isi} maxLength={100} onChange={(e) => setIsi(e.target.value)} required autoFocus />
              </label>
              <p className="text-[11px] text-muted">Tercetak di bawah tanda tangan pada rapot yang diterbitkan setelah ini dan pada sertifikat. Contoh: Miss Rina.</p>
              {galat && <p className={pesanGalat} role="alert">{galat}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>Simpan</button>
                <button type="button" className={`${tombolKecil}`} onClick={() => setUbah(null)}>Batal</button>
              </div>
            </form>
          )}
          {baris("Username", <span className="font-mono">{usernameKini}</span>, "username")}
          {ubah === "username" && (
            <form onSubmit={simpan} className="space-y-2 rounded-panel bg-lilac-soft/60 p-3">
              <label className="block text-xs font-semibold text-ink">
                Username baru
                <input className={`${inputIsi} font-mono`} value={isi} maxLength={30} onChange={(e) => setIsi(e.target.value.toLowerCase())} required autoFocus autoCapitalize="none" />
              </label>
              <label className="block text-xs font-semibold text-ink">
                Kata sandi saat ini
                <InputSandi jarakAtas="mt-1" className={inputIsi} value={sandi} onChange={(e) => setSandi(e.target.value)} required autoComplete="current-password" />
              </label>
              <p className="text-[11px] text-muted">4–30 karakter: huruf kecil, angka, titik, garis bawah, atau minus.</p>
              {galat && <p className={pesanGalat} role="alert">{galat}</p>}
              <div className="flex gap-2">
                <button type="submit" disabled={sibuk} className={tombolUtamaKecil}>Simpan</button>
                <button type="button" className={`${tombolKecil}`} onClick={() => setUbah(null)}>Batal</button>
              </div>
            </form>
          )}
          {baris("Peran", labelPeran(peran))}
          {baris("Terakhir masuk", waktu(akun?.loginTerakhir ?? null))}
          {baris("Akun dibuat", waktu(akun?.dibuatPada ?? null))}
        </div>
        {peran === "guru" && (
          <p className="mt-2 text-[11px] text-muted">Peran dan penautan ke nama pengajar di jadwal diatur oleh Master.</p>
        )}
      </section>

      <div className="space-y-4">
        <section className={kartu}>
          <TandaTanganPad url="/api/admin/profil/tanda-tangan" />
        </section>
        <section className={kartu} aria-labelledby="profil-sandi">
          <h2 id="profil-sandi" className="mb-3 font-display text-lg font-semibold text-ink">Ganti kata sandi</h2>
          <GantiSandiForm untuk="staf" wajib={false} />
        </section>
      </div>
    </div>
  );
}
