"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { tombolUtama } from "@/components/BrandMark";
import InputSandi from "@/components/InputSandi";
import { inputLembut } from "@/components/gayaAdmin";

// Ganti kata sandi. `wajib`: tampil sebagai layar penuh saat login pertama/setelah reset.
// Staf memakai /api/admin/profil, orang tua /api/masuk/ganti-sandi.
export default function GantiSandiForm({
  untuk,
  wajib,
  onSelesai,
}: {
  untuk: "staf" | "ortu";
  wajib: boolean;
  onSelesai?: () => void;
}) {
  const router = useRouter();
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [ulang, setUlang] = useState("");
  const [galat, setGalat] = useState("");
  const [berhasil, setBerhasil] = useState(false);
  const [sibuk, setSibuk] = useState(false);

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    setGalat("");
    setBerhasil(false);
    if (baru.length < 8) return setGalat("Kata sandi baru minimal 8 karakter.");
    if (baru !== ulang) return setGalat("Ulangi kata sandi baru dengan tepat.");
    setSibuk(true);
    try {
      const res = await fetch(untuk === "ortu" ? "/api/masuk/ganti-sandi" : "/api/admin/profil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lama, baru }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status === 401) {
        router.refresh();
        return;
      }
      if (!res.ok) {
        setGalat(data.error || "Gagal mengganti kata sandi.");
        return;
      }
      setLama("");
      setBaru("");
      setUlang("");
      setBerhasil(true);
      onSelesai?.();
      if (wajib) {
        if (untuk === "ortu") router.replace("/ortu");
        router.refresh();
      }
    } catch {
      setGalat("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }

  const isi = (
    <form onSubmit={kirim} className={wajib ? "lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8" : "space-y-0"}>
      {wajib && (
        <>
          <h1 className="font-display text-3xl font-bold leading-tight text-ink">Buat kata sandi baru</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted">
            Kata sandi dari admin hanya sementara. Buat kata sandi baru (minimal 8 karakter) yang mudah Anda ingat tapi sulit
            ditebak orang lain.
          </p>
        </>
      )}
      <div className={`${wajib ? "mt-6" : ""} space-y-4`}>
        {[
          { id: "sandi-lama", label: wajib ? "Kata sandi sementara" : "Kata sandi sekarang", v: lama, set: setLama, ac: "current-password" },
          { id: "sandi-baru", label: "Kata sandi baru", v: baru, set: setBaru, ac: "new-password" },
          { id: "sandi-ulang", label: "Ulangi kata sandi baru", v: ulang, set: setUlang, ac: "new-password" },
        ].map((f) => (
          <div key={f.id}>
            <label htmlFor={f.id} className="block text-sm font-bold text-ink">
              {f.label}
            </label>
            <InputSandi
              id={f.id}
              autoComplete={f.ac}
              value={f.v}
              onChange={(e) => f.set(e.target.value)}
              className={inputLembut}
              required
            />
          </div>
        ))}
      </div>
      {galat && (
        <p className="mt-4 rounded-panel bg-pink/60 px-3.5 py-2.5 text-sm font-medium text-[#b4235a]" role="alert">
          {galat}
        </p>
      )}
      {berhasil && !wajib && (
        <p className="mt-4 rounded-panel bg-mint px-3.5 py-2.5 text-sm font-bold text-ok" role="status">
          Kata sandi berhasil diganti.
        </p>
      )}
      <button type="submit" disabled={sibuk} className={`${tombolUtama} mt-6 w-full cursor-pointer disabled:opacity-60`}>
        {sibuk ? "Menyimpan..." : "Simpan kata sandi baru"}
      </button>
    </form>
  );

  return wajib ? <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center">{isi}</div> : isi;
}
