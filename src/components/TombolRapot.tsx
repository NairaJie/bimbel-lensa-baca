"use client";

import { useState } from "react";
import { keNomorWa } from "@/lib/formatPendaftar";
import { unduhBlob } from "@/lib/pdfGambar";
import { linkWa, pesanRapotTerbit } from "@/lib/pesanWa";
import { kartuWa, muatGambar, pdfRapot, pdfRapotMassal, pdfSertifikat, siapkanFont, type DataSertifikat, type SnapshotRapot } from "@/lib/rapotGambar";

// Tombol Unduh PDF rapot (staf dan orang tua) dan Kirim WA (staf). Semua dibuat di browser.

function namaBerkas(s: SnapshotRapot, akhiran: string) {
  const bersih = (t: string) => t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `rapot-${bersih(s.siswa.nama)}-${bersih(s.periode.nama)}.${akhiran}`;
}

export function TombolUnduhRapot({ snapshot, ttdUrl, className }: { snapshot: SnapshotRapot; ttdUrl: string; className: string }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  async function unduh() {
    setSibuk(true);
    setGalat("");
    try {
      const [font, ttd] = await Promise.all([siapkanFont(), muatGambar(ttdUrl)]);
      unduhBlob(pdfRapot(snapshot, ttd, font), namaBerkas(snapshot, "pdf"));
    } catch {
      setGalat("Gagal membuat PDF. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }
  return (
    <>
      <button type="button" disabled={sibuk} className={className} onClick={() => void unduh()}>
        {sibuk ? "Menyiapkan PDF..." : "Unduh PDF"}
      </button>
      {galat && <span className="text-xs font-semibold text-[#b4235a]">{galat}</span>}
    </>
  );
}

// Kirim kartu rapot + teks + tautan ke WhatsApp orang tua (UC-N01).
// HP: fitur bagikan (gambar ikut terkirim). Laptop: gambar terunduh, WhatsApp terbuka dengan teks; admin menempel gambarnya.
export function TombolKirimWa({
  rapotId,
  snapshot,
  namaOrtu,
  noHp,
  baruTercapai,
  className,
  onTerkirim,
}: {
  rapotId: string;
  snapshot: SnapshotRapot;
  namaOrtu: string;
  noHp: string;
  baruTercapai: string[];
  className: string;
  onTerkirim: () => void;
}) {
  const [sibuk, setSibuk] = useState(false);
  const [info, setInfo] = useState("");
  async function kirim() {
    setSibuk(true);
    setInfo("");
    try {
      const font = await siapkanFont();
      const namaDepan = snapshot.siswa.nama.trim().split(/\s+/)[0] ?? snapshot.siswa.nama;
      const png = await kartuWa(
        {
          namaDepan,
          periode: snapshot.periode.nama,
          tercapai: snapshot.ringkas.tercapai,
          total: snapshot.ringkas.total,
          baruTercapai,
          situs: window.location.host,
        },
        font,
      );
      const teks = pesanRapotTerbit({
        namaOrtu,
        namaAnak: snapshot.siswa.nama,
        periode: snapshot.periode.nama,
        tercapai: snapshot.ringkas.tercapai,
        total: snapshot.ringkas.total,
        url: `${window.location.origin}/ortu/rapot/${rapotId}`,
      });
      const berkas = new File([png], namaBerkas(snapshot, "png"), { type: "image/png" });
      const hp = /Android|iPhone|iPad/i.test(navigator.userAgent);
      if (hp && navigator.canShare?.({ files: [berkas] })) {
        try {
          await navigator.share({ files: [berkas], text: teks });
        } catch (e) {
          if (e instanceof DOMException && e.name === "AbortError") return; // dibatalkan, jangan dicatat
          throw e;
        }
      } else {
        unduhBlob(png, berkas.name);
        const nomor = noHp ? keNomorWa(noHp) : "";
        window.open(nomor ? linkWa(nomor, teks) : `https://wa.me/?text=${encodeURIComponent(teks)}`, "_blank", "noopener");
        setInfo("Gambar kartu rapot sudah terunduh. Tempelkan di chat WhatsApp yang terbuka.");
      }
      await fetch(`/api/admin/rapot/${rapotId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ aksi: "wa" }),
      });
      onTerkirim();
    } catch {
      setInfo("Gagal menyiapkan pesan WhatsApp. Coba lagi.");
    } finally {
      setSibuk(false);
    }
  }
  return (
    <>
      <button type="button" disabled={sibuk} className={className} onClick={() => void kirim()}>
        {sibuk ? "Menyiapkan..." : "Kirim ke orang tua via WhatsApp"}
      </button>
      {info && <span className="basis-full text-xs font-medium text-muted">{info}</span>}
    </>
  );
}

// Unduh sertifikat (A4 landscape, 2 halaman). `dataUrl` mengembalikan { sertifikat }, `ttdUrl` PNG tanda tangan.
export function TombolUnduhSertifikat({ dataUrl, ttdUrl, className, label = "Unduh sertifikat (PDF)" }: { dataUrl: string; ttdUrl: string; className: string; label?: string }) {
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState("");
  async function unduh() {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch(dataUrl, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { sertifikat?: DataSertifikat; error?: string };
      if (!res.ok || !data.sertifikat) throw new Error(data.error || "Gagal memuat sertifikat.");
      const [font, ttd] = await Promise.all([siapkanFont(), muatGambar(ttdUrl)]);
      const s = data.sertifikat;
      const bersih = s.nama.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      unduhBlob(pdfSertifikat(s, ttd, font, `${window.location.origin}/sertifikat/cek/${s.kodeVerifikasi}`), `sertifikat-${bersih}.pdf`);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat PDF.");
    } finally {
      setSibuk(false);
    }
  }
  return (
    <>
      <button type="button" disabled={sibuk} className={className} onClick={() => void unduh()}>
        {sibuk ? "Menyiapkan PDF..." : label}
      </button>
      {galat && <span className="text-xs font-semibold text-[#b4235a]">{galat}</span>}
    </>
  );
}

// Unduh semua rapot terbit satu sesi dalam satu PDF (cetak massal).
export function TombolCetakSesi({ periodeId, sesiId, namaBerkas, className }: { periodeId: string; sesiId: string; namaBerkas: string; className: string }) {
  const [sibuk, setSibuk] = useState("");
  const [galat, setGalat] = useState("");
  async function unduh() {
    setGalat("");
    setSibuk("Menyiapkan...");
    try {
      const res = await fetch(`/api/admin/rapot/cetak?periode=${periodeId}&sesi=${encodeURIComponent(sesiId)}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { items?: { id: string; snapshot: SnapshotRapot }[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat rapot.");
      if (data.items.length === 0) throw new Error("Belum ada rapot terbit di sesi ini.");
      const font = await siapkanFont();
      const daftar: { snapshot: SnapshotRapot; ttd: HTMLImageElement | null }[] = [];
      for (const [i, r] of data.items.entries()) {
        setSibuk(`Menyiapkan ${i + 1}/${data.items.length}...`);
        daftar.push({ snapshot: r.snapshot, ttd: await muatGambar(`/api/admin/rapot/${r.id}/ttd`) });
      }
      unduhBlob(pdfRapotMassal(daftar, font), namaBerkas);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membuat PDF.");
    } finally {
      setSibuk("");
    }
  }
  return (
    <>
      <button type="button" disabled={Boolean(sibuk)} className={className} onClick={() => void unduh()}>
        {sibuk || "Unduh rapot terbit sesi ini (PDF)"}
      </button>
      {galat && <span className="text-xs font-semibold text-[#b4235a]">{galat}</span>}
    </>
  );
}
