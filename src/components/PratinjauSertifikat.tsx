"use client";

import { useEffect, useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { pesanGalat } from "@/components/gayaAdmin";
import { gambarContohSertifikat, gambarSertifikat, muatGambar, siapkanFont, type DataSertifikat, type Font } from "@/lib/rapotGambar";

// Pratinjau sertifikat di admin (UC-L02). Digambar oleh kode yang sama dengan PDF, jadi tampilannya sama.

function Lembar({ src, alt }: { src: string; alt: string }) {
  // eslint-disable-next-line @next/next/no-img-element -- data URL dari kanvas, tidak perlu dioptimalkan
  return <img src={src} alt={alt} width={1754} height={1240} className="h-auto w-full rounded-lg border border-garis" />;
}

const Memuat = () => (
  <div
    role="status"
    aria-live="polite"
    className="flex aspect-[1754/1240] w-full flex-col items-center justify-center gap-3 rounded-lg bg-lilac-soft text-sm font-semibold text-muted"
  >
    <span className="h-7 w-7 animate-spin rounded-full border-2 border-white border-t-violet" aria-hidden />
    <span>Menyiapkan pratinjau sertifikat...</span>
  </div>
);

// Sebelum terbit: halaman sertifikat bercap CONTOH, dengan nama dan tanda tangan akun yang sedang masuk (calon penerbit).
export function ContohSertifikat({ nama, teks, tanggalLulus }: { nama: string; teks: string; tanggalLulus: string }) {
  const [bahan, setBahan] = useState<{ font: Font; ttd: HTMLImageElement | null; guru: string } | null>(null);
  const [src, setSrc] = useState("");
  const [galat, setGalat] = useState(false);

  useEffect(() => {
    let batal = false;
    const profil = fetch("/api/admin/profil", { cache: "no-store" }).then(async (r) => {
      if (!r.ok) throw new Error("profil");
      return (await r.json()) as { akun: { nama: string } };
    });
    Promise.all([siapkanFont(), muatGambar("/api/admin/profil/tanda-tangan"), profil])
      .then(([font, ttd, p]) => {
        if (!batal) setBahan({ font, ttd, guru: p.akun.nama });
      })
      .catch(() => {
        if (!batal) setGalat(true);
      });
    return () => {
      batal = true;
    };
  }, []);

  // Jeda singkat supaya tidak menggambar ulang di tiap ketikan.
  useEffect(() => {
    if (!bahan || !/^\d{4}-\d{2}-\d{2}$/.test(tanggalLulus)) return;
    const t = setTimeout(() => {
      try {
        const isi = { nama, teks: teks.replace(/\s+/g, " ").trim(), tanggalLulus, nomor: `LB/${tanggalLulus.slice(0, 4)}/–`, guru: bahan.guru };
        setSrc(gambarContohSertifikat(isi, bahan.ttd, bahan.font, window.location.origin));
      } catch {
        setGalat(true);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [bahan, nama, teks, tanggalLulus]);

  if (galat) return <p className={pesanGalat} role="alert">Pratinjau gagal dimuat. Muat ulang halaman untuk mencoba lagi.</p>;
  return (
    <div className="space-y-1.5">
      {src ? <Lembar src={src} alt={`Contoh sertifikat untuk ${nama}`} /> : <Memuat />}
      {bahan && !bahan.ttd && <p className="text-xs font-semibold text-[#b4235a]">Tanda tangan Anda belum ada. Simpan dulu di Profil Saya sebelum menerbitkan.</p>}
    </div>
  );
}

// Setelah terbit: kedua halaman sertifikat asli milik anak, tampil langsung di halaman (dipakai orang tua).
export function PratinjauSertifikatLangsung({
  siswaId,
  dataUrl,
  ttdUrl,
  nama,
  onTidakSah,
}: {
  siswaId?: string;
  dataUrl?: string;
  ttdUrl?: string;
  nama: string;
  onTidakSah: () => void;
}) {
  const [halaman, setHalaman] = useState<string[] | null>(null);
  const [galat, setGalat] = useState("");
  const urlData = dataUrl ?? `/api/admin/sertifikat/${siswaId}`;
  const urlTtd = ttdUrl ?? `${urlData}/ttd`;

  useEffect(() => {
    let batal = false;
    async function muat() {
      try {
        const res = await fetch(urlData, { cache: "no-store" });
        if (res.status === 401) return onTidakSah();
        const data = (await res.json().catch(() => ({}))) as { sertifikat?: DataSertifikat; error?: string };
        if (!res.ok || !data.sertifikat) throw new Error(data.error || "Gagal memuat sertifikat.");
        const [font, ttd] = await Promise.all([siapkanFont(), muatGambar(urlTtd)]);
        if (batal) return;
        setHalaman(gambarSertifikat(data.sertifikat, ttd, font, `${window.location.origin}/sertifikat/cek/${data.sertifikat.kodeVerifikasi}`));
      } catch (e) {
        if (!batal) setGalat(e instanceof Error ? e.message : "Gagal memuat sertifikat.");
      }
    }
    void muat();
    return () => {
      batal = true;
    };
  }, [urlData, urlTtd, onTidakSah]);

  if (galat) return <p className={pesanGalat} role="alert">{galat}</p>;
  if (!halaman) return <Memuat />;
  return (
    <div className="space-y-4">
      <Lembar src={halaman[0]} alt={`Sertifikat kelulusan ${nama}`} />
      <Lembar src={halaman[1]} alt={`Ringkasan belajar ${nama}`} />
    </div>
  );
}

// Setelah terbit: kedua halaman sertifikat asli milik anak di dalam modal (dipakai admin).
export function ModalSertifikat({
  siswaId,
  dataUrl,
  ttdUrl,
  nama,
  onTutup,
  onTidakSah,
}: {
  siswaId?: string;
  dataUrl?: string;
  ttdUrl?: string;
  nama: string;
  onTutup: () => void;
  onTidakSah: () => void;
}) {
  return (
    <ModalAdmin judul={`Sertifikat ${nama}`} subjudul="Sama dengan isi PDF" lebar="max-w-3xl" onTutup={onTutup}>
      <PratinjauSertifikatLangsung siswaId={siswaId} dataUrl={dataUrl} ttdUrl={ttdUrl} nama={nama} onTidakSah={onTidakSah} />
    </ModalAdmin>
  );
}
