"use client";

import { useEffect, useId, useRef, useState } from "react";

export const RASIO_KARTU_GURU = 10 / 9;
export const LEBAR_EKSPOR_GURU = 800;
export const TINGGI_EKSPOR_GURU = 720; // tepat rasio 10:9

export type SpecCrop = {
  lebar: number;
  tinggi: number;
  labelRasio?: string;
};

export const SPEC_CROP_GURU: SpecCrop = {
  lebar: LEBAR_EKSPOR_GURU,
  tinggi: TINGGI_EKSPOR_GURU,
  labelRasio: "10:9",
};

export const SPEC_CROP_BERITA: SpecCrop = {
  lebar: 900,
  tinggi: 600,
  labelRasio: "3:2",
};

export type NilaiCrop = {
  zoom: number;
  cx: number; // pergeseran horizontal pusat gambar dalam kelipatan lebar kotak
  cy: number; // pergeseran vertikal pusat gambar dalam kelipatan tinggi kotak
  natW: number;
  natH: number;
};

function pecahanDasar(natW: number, natH: number, rasioTarget = RASIO_KARTU_GURU) {
  const rasioGambar = natW / Math.max(1, natH);
  const wFrac1 = rasioGambar > rasioTarget ? rasioGambar / rasioTarget : 1;
  const hFrac1 = rasioGambar > rasioTarget ? 1 : rasioTarget / rasioGambar;
  return { wFrac1, hFrac1, rasioGambar };
}

export function buatCropAwal(natW: number, natH: number, spec: SpecCrop = SPEC_CROP_GURU): NilaiCrop {
  const rasioTarget = spec.lebar / Math.max(1, spec.tinggi);
  const { hFrac1, rasioGambar } = pecahanDasar(natW, natH, rasioTarget);
  // Untuk foto potret tinggi di frame lebar, posisikan agak ke atas agar kepala tidak terpotong.
  const cy = rasioGambar < rasioTarget ? (hFrac1 - 1) * 0.18 : 0;
  return { zoom: 1, cx: 0, cy, natW, natH };
}

function muatGambar(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Gagal memuat file gambar. Pastikan formatnya didukung browser."));
    img.src = src;
  });
}

// Mengekspor area terlihat pada kotak sesuai spec dimensi web menjadi file WebP/JPEG.
export async function eksporCropGambar(
  src: string,
  crop: NilaiCrop,
  namaDasar = "foto-guru",
  spec: SpecCrop = SPEC_CROP_GURU,
): Promise<File> {
  const img = await muatGambar(src);
  const natW = img.naturalWidth || crop.natW;
  const natH = img.naturalHeight || crop.natH;
  const rasioTarget = spec.lebar / Math.max(1, spec.tinggi);
  const { wFrac1, hFrac1 } = pecahanDasar(natW, natH, rasioTarget);

  const bw = spec.lebar;
  const bh = spec.tinggi;
  const drawW = bw * wFrac1 * crop.zoom;
  const drawH = bh * hFrac1 * crop.zoom;
  const x = bw * (0.5 + crop.cx) - drawW / 2;
  const y = bh * (0.5 + crop.cy) - drawH / 2;

  const canvas = document.createElement("canvas");
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Browser tidak mendukung pemrosesan kanvas gambar.");

  ctx.fillStyle = "#f7f7fb";
  ctx.fillRect(0, 0, bw, bh);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, x, y, drawW, drawH);

  const keBlob = (tipe: string, kualitas: number) =>
    new Promise<Blob | null>((res) => canvas.toBlob((b) => res(b), tipe, kualitas));

  let blob = await keBlob("image/webp", 0.9);
  let ext = "webp";
  let tipe = "image/webp";
  if (!blob || blob.type !== "image/webp") {
    blob = await keBlob("image/jpeg", 0.92);
    ext = "jpg";
    tipe = "image/jpeg";
  }
  if (!blob) throw new Error("Gagal mengekspor hasil crop gambar.");

  const bersihNama = namaDasar.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-") || "foto-guru";
  return new File([blob], `${bersihNama}.${ext}`, { type: tipe });
}

export default function CropFotoStaff({
  src,
  nilai,
  onChange,
  spec = SPEC_CROP_GURU,
  judul = "Geser foto & zoom agar pas",
}: {
  src: string;
  nilai: NilaiCrop | null;
  onChange: (crop: NilaiCrop) => void;
  spec?: SpecCrop;
  judul?: string;
}) {
  const sliderId = useId();
  const boxRef = useRef<HTMLDivElement>(null);
  const seretRef = useRef<{ startX: number; startY: number; awalCx: number; awalCy: number } | null>(null);
  const [sedangSeret, setSedangSeret] = useState(false);

  const rasioTarget = spec.lebar / Math.max(1, spec.tinggi);
  const labelRasio = spec.labelRasio ?? `${spec.lebar}:${spec.tinggi}`;

  useEffect(() => {
    if (nilai && nilai.natW > 0 && nilai.natH > 0) return;
    let batal = false;
    void muatGambar(src)
      .then((img) => {
        if (!batal) onChange(buatCropAwal(img.naturalWidth, img.naturalHeight, spec));
      })
      .catch(() => {});
    return () => {
      batal = true;
    };
  }, [src, nilai, onChange, spec]);

  const crop = nilai ?? { zoom: 1, cx: 0, cy: 0, natW: spec.lebar, natH: spec.tinggi };
  const { wFrac1, hFrac1 } = pecahanDasar(crop.natW, crop.natH, rasioTarget);

  function mulaiSeret(e: React.PointerEvent<HTMLDivElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    seretRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      awalCx: crop.cx,
      awalCy: crop.cy,
    };
    setSedangSeret(true);
  }

  function gerakSeret(e: React.PointerEvent<HTMLDivElement>) {
    const s = seretRef.current;
    const box = boxRef.current;
    if (!s || !box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dx = (e.clientX - s.startX) / rect.width;
    const dy = (e.clientY - s.startY) / rect.height;
    onChange({
      ...crop,
      cx: Math.max(-1.2, Math.min(1.2, s.awalCx + dx)),
      cy: Math.max(-1.2, Math.min(1.2, s.awalCy + dy)),
    });
  }

  function selesaiSeret(e: React.PointerEvent<HTMLDivElement>) {
    if (seretRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // abaikan
      }
      seretRef.current = null;
      setSedangSeret(false);
    }
  }

  return (
    <div className="space-y-2.5 rounded-panel bg-lilac-soft/65 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-muted">
        <span>
          {judul} (rasio web {labelRasio} · {spec.lebar}×{spec.tinggi} px)
        </span>
        <button
          type="button"
          onClick={() => onChange(buatCropAwal(crop.natW, crop.natH, spec))}
          className="cursor-pointer rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-violet hover:bg-lemon hover:text-ink"
        >
          Reset posisi
        </button>
      </div>

      <div
        ref={boxRef}
        onPointerDown={mulaiSeret}
        onPointerMove={gerakSeret}
        onPointerUp={selesaiSeret}
        onPointerCancel={selesaiSeret}
        style={{ aspectRatio: `${spec.lebar} / ${spec.tinggi}` }}
        className={`relative mx-auto w-full touch-none select-none overflow-hidden rounded-panel border-2 border-violet bg-[#f7f7fb] ${
          spec.lebar < spec.tinggi ? "max-w-[240px]" : "max-w-xs"
        } ${sedangSeret ? "cursor-grabbing" : "cursor-grab"}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- kanvas pratinjau crop interaktif */}
        <img
          src={src}
          alt="Pratinjau penyesuaian foto staff"
          draggable={false}
          style={{
            width: `${wFrac1 * crop.zoom * 100}%`,
            height: `${hFrac1 * crop.zoom * 100}%`,
            left: `${(0.5 + crop.cx) * 100}%`,
            top: `${(0.5 + crop.cy) * 100}%`,
            transform: "translate(-50%, -50%)",
          }}
          className="pointer-events-none absolute max-w-none select-none"
        />

        {/* Garis bantu framing wajah tipis */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 opacity-35" aria-hidden>
          <div className="border-b border-r border-violet/40" />
          <div className="border-b border-r border-violet/40" />
          <div className="border-b border-violet/40" />
          <div className="border-b border-r border-violet/40" />
          <div className="border-b border-r border-violet/40" />
          <div className="border-b border-violet/40" />
          <div className="border-r border-violet/40" />
          <div className="border-r border-violet/40" />
          <div />
        </div>
      </div>

      <div className="flex items-center gap-3 px-1">
        <label htmlFor={sliderId} className="shrink-0 text-[11px] font-semibold text-ink">
          Zoom ({crop.zoom.toFixed(2)}×)
        </label>
        <input
          id={sliderId}
          type="range"
          min={0.75}
          max={3}
          step={0.05}
          value={crop.zoom}
          onChange={(e) => onChange({ ...crop, zoom: Number(e.target.value) })}
          className="h-2 flex-1 cursor-pointer accent-violet"
        />
      </div>
    </div>
  );
}
