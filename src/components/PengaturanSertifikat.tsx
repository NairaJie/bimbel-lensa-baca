"use client";

import { useEffect, useRef, useState } from "react";
import { ContohSertifikat } from "@/components/PratinjauSertifikat";
import { inputIsi, kartu, pesanGalat, pesanOk, tombolUtamaKecil } from "@/components/gayaAdmin";

// Pengaturan › Sertifikat (UC-U01, UC-L02): kalimat kelulusan yang tampil setelah nama anak di sertifikat.
export default function PengaturanSertifikat({ onTidakSah: onTidakSahProp }: { onTidakSah: () => void }) {
  const tidakSahRef = useRef(onTidakSahProp);
  useEffect(() => {
    tidakSahRef.current = onTidakSahProp;
  });
  const [tersimpan, setTersimpan] = useState<string | null>(null);
  const [teks, setTeks] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [hariIni] = useState(() => new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date()));

  useEffect(() => {
    let batal = false;
    fetch("/api/admin/kelulusan", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) return tidakSahRef.current();
        const data = (await res.json().catch(() => ({}))) as { teks?: string; error?: string };
        if (!res.ok) throw new Error(data.error || "Gagal memuat kalimat kelulusan.");
        if (batal) return;
        setTersimpan(data.teks ?? "");
        setTeks(data.teks ?? "");
      })
      .catch((e: unknown) => {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat kalimat kelulusan.");
      });
    return () => {
      batal = true;
    };
  }, []);

  async function simpan() {
    setSibuk(true);
    setGalat("");
    setInfo("");
    try {
      const res = await fetch("/api/admin/kelulusan", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
      });
      if (res.status === 401) return tidakSahRef.current();
      const data = (await res.json().catch(() => ({}))) as { teks?: string; error?: string };
      if (!res.ok || !data.teks) return setGalat(data.error || "Gagal menyimpan.");
      setTersimpan(data.teks);
      setTeks(data.teks);
      setInfo("Kalimat kelulusan disimpan. Berlaku untuk sertifikat yang terbit setelah ini.");
    } catch {
      setGalat("Gagal terhubung ke server.");
    } finally {
      setSibuk(false);
    }
  }

  if (tersimpan === null) {
    return galat ? (
      <p className={pesanGalat} role="alert">{galat}</p>
    ) : (
      <div
        role="status"
        aria-live="polite"
        className="lapis flex h-40 flex-col items-center justify-center gap-3 rounded-card bg-white text-sm font-semibold text-muted"
      >
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-lilac border-t-violet" aria-hidden />
        <span>Memuat pengaturan sertifikat...</span>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section className={`${kartu} space-y-3`}>
        <h2 className="font-display text-xl font-semibold text-ink">Kalimat kelulusan</h2>
        <label className="block text-xs font-semibold text-ink">
          Tampil di sertifikat setelah nama anak
          <textarea value={teks} onChange={(e) => setTeks(e.target.value)} maxLength={300} rows={3} className={inputIsi} />
        </label>
        <p className="text-xs text-muted">Sertifikat yang sudah terbit tidak berubah.</p>
        {info && <p className={pesanOk}>{info}</p>}
        {galat && <p className={pesanGalat} role="alert">{galat}</p>}
        <div className="flex justify-end">
          <button
            type="button"
            className={tombolUtamaKecil}
            disabled={sibuk || teks.trim() === tersimpan.trim()}
            onClick={() => void simpan()}
          >
            {sibuk ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </section>
      <section className={`${kartu} space-y-3`}>
        <h2 className="font-display text-xl font-semibold text-ink">Pratinjau</h2>
        <ContohSertifikat nama="Nama Anak" teks={teks} tanggalLulus={hariIni} />
      </section>
    </div>
  );
}
