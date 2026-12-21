"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { pesanGalat, pesanOk, tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";

// Tanda tangan digital: gambar di kanvas atau unggah gambar, disimpan sebagai PNG transparan (maks. 300 KB).
// `url`: /api/admin/profil/tanda-tangan (milik sendiri) atau /api/admin/akun/<id>/tanda-tangan (admin).
const LEBAR = 600;
const TINGGI = 220;

// Membuang latar putih/terang dari gambar unggahan dan memangkas tepi kosong supaya hasilnya rapi di rapot.
function keKanvasTransparan(sumber: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const skala = Math.min(1, LEBAR / w, TINGGI / h);
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * skala));
  c.height = Math.max(1, Math.round(h * skala));
  const ctx = c.getContext("2d")!;
  ctx.drawImage(sumber, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    const terang = (p[i] + p[i + 1] + p[i + 2]) / 3;
    if (terang > 200) p[i + 3] = 0;
  }
  ctx.putImageData(data, 0, 0);
  return pangkas(c);
}

function pangkas(c: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = c.getContext("2d")!;
  const { data } = ctx.getImageData(0, 0, c.width, c.height);
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 10) {
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return c;
  const pad = 8;
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(c.width - 1, x1 + pad);
  y1 = Math.min(c.height - 1, y1 + pad);
  const w = Math.max(60, x1 - x0 + 1);
  const h = Math.max(30, y1 - y0 + 1);
  const hasil = document.createElement("canvas");
  hasil.width = w;
  hasil.height = h;
  hasil.getContext("2d")!.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, x1 - x0 + 1, y1 - y0 + 1);
  return hasil;
}

function kanvasKeBlob(c: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((r) => c.toBlob(r, "image/png"));
}

export default function TandaTanganPad({ url, judul = "Tanda tangan digital" }: { url: string; judul?: string }) {
  const kanvas = useRef<HTMLCanvasElement>(null);
  const menggambar = useRef(false);
  const titikAkhir = useRef<{ x: number; y: number } | null>(null);
  const [adaGoresan, setAdaGoresan] = useState(false);
  const [versi, setVersi] = useState(0); // untuk memuat ulang pratinjau
  const [ada, setAda] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"lihat" | "gambar">("lihat");
  const [galat, setGalat] = useState("");
  const [ok, setOk] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const cekAda = useCallback(async () => {
    try {
      const res = await fetch(url, { method: "GET", cache: "no-store" });
      setAda(res.ok);
    } catch {
      setAda(false);
    }
  }, [url]);

  useEffect(() => {
    // Dimuat sekali saat dibuka (dan setiap kali tersimpan) untuk menampilkan tanda tangan yang tersimpan.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cekAda();
  }, [cekAda, versi]);

  function bersihkanKanvas() {
    const c = kanvas.current;
    if (!c) return;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    setAdaGoresan(false);
  }

  function posisi(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = e.currentTarget;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  }

  function mulai(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    menggambar.current = true;
    titikAkhir.current = posisi(e);
  }

  function gerak(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!menggambar.current || !titikAkhir.current) return;
    const ctx = e.currentTarget.getContext("2d")!;
    const p = posisi(e);
    ctx.strokeStyle = "#1f1a3d";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(titikAkhir.current.x, titikAkhir.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    titikAkhir.current = p;
    if (!adaGoresan) setAdaGoresan(true);
  }

  function selesai() {
    menggambar.current = false;
    titikAkhir.current = null;
  }

  async function unggahBlob(blob: Blob) {
    setSibuk(true);
    setGalat("");
    setOk("");
    try {
      if (blob.size > 300 * 1024) throw new Error("Ukuran tanda tangan maksimal 300 KB. Coba gambar yang lebih kecil.");
      const res = await fetch(url, { method: "PUT", headers: { "Content-Type": "image/png" }, body: blob });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan tanda tangan.");
      setOk("Tanda tangan tersimpan.");
      setMode("lihat");
      bersihkanKanvas();
      setVersi((v) => v + 1);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menyimpan tanda tangan.");
    } finally {
      setSibuk(false);
    }
  }

  async function simpanGambar() {
    const c = kanvas.current;
    if (!c || !adaGoresan) return setGalat("Gambar tanda tangan dulu di kotak.");
    const blob = await kanvasKeBlob(pangkas(c));
    if (blob) await unggahBlob(blob);
  }

  async function pilihFile(file: File | undefined) {
    if (!file) return;
    setGalat("");
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) return setGalat("Pilih gambar PNG, JPG, atau WEBP.");
    if (file.size > 5 * 1024 * 1024) return setGalat("File terlalu besar (maks. 5 MB sebelum diperkecil).");
    try {
      const bmp = await createImageBitmap(file);
      const hasil = keKanvasTransparan(bmp, bmp.width, bmp.height);
      const blob = await kanvasKeBlob(hasil);
      if (blob) await unggahBlob(blob);
    } catch {
      setGalat("Gambar tidak bisa dibaca. Coba file lain.");
    }
  }

  async function hapus() {
    if (
      !(await konfirmasi({
        judul: "Hapus tanda tangan?",
        pesan: "Rapot yang sudah terbit tidak berubah.",
        labelOk: "Hapus",
        bahaya: true,
      }))
    )
      return;
    setSibuk(true);
    setGalat("");
    setOk("");
    try {
      const res = await fetch(url, { method: "DELETE" });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || "Gagal menghapus.");
      setOk("Tanda tangan dihapus.");
      setVersi((v) => v + 1);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal menghapus.");
    } finally {
      setSibuk(false);
    }
  }

  return (
    <div>
      {judul && <p className="font-display text-lg font-semibold text-ink">{judul}</p>}
      <p className="mt-0.5 text-xs text-muted">
        Dipakai di rapot dan sertifikat yang diterbitkan. Tanpa tanda tangan, rapot tidak bisa diterbitkan. Mengganti tanda
        tangan tidak mengubah rapot yang sudah terbit.
      </p>

      {mode === "lihat" && (
        <div className="mt-3">
          <div className="flex min-h-28 items-center justify-center rounded-panel border-2 border-dashed border-lilac bg-white p-3">
            {ada === null ? (
              <span className="text-xs text-muted">Memuat...</span>
            ) : ada ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`${url}?v=${versi}`} alt="Tanda tangan tersimpan" className="max-h-28 max-w-full" />
            ) : (
              <span className="text-xs font-semibold text-muted">Belum ada tanda tangan.</span>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => setMode("gambar")} className={tombolUtamaKecil} disabled={sibuk}>
              {ada ? "Gambar ulang" : "Gambar tanda tangan"}
            </button>
            <label className={`${tombolKecil} !bg-lilac`}>
              Unggah gambar
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={sibuk}
                onChange={(e) => {
                  void pilihFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {ada && (
              <button type="button" onClick={() => void hapus()} className={`${tombolKecil} !text-[#b4235a] hover:!bg-pink`} disabled={sibuk}>
                Hapus
              </button>
            )}
          </div>
        </div>
      )}

      {mode === "gambar" && (
        <div className="mt-3">
          <canvas
            ref={kanvas}
            width={LEBAR}
            height={TINGGI}
            onPointerDown={mulai}
            onPointerMove={gerak}
            onPointerUp={selesai}
            onPointerCancel={selesai}
            className="w-full touch-none rounded-panel border-2 border-dashed border-violet bg-white"
            style={{ aspectRatio: `${LEBAR} / ${TINGGI}` }}
            aria-label="Kotak untuk menggambar tanda tangan dengan jari atau mouse"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={() => void simpanGambar()} className={tombolUtamaKecil} disabled={sibuk || !adaGoresan}>
              {sibuk ? "Menyimpan..." : "Simpan tanda tangan"}
            </button>
            <button type="button" onClick={bersihkanKanvas} className={`${tombolKecil} !bg-lilac`} disabled={sibuk}>
              Ulangi
            </button>
            <button
              type="button"
              onClick={() => {
                bersihkanKanvas();
                setMode("lihat");
              }}
              className={`${tombolKecil} !bg-lilac`}
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {galat && <p className={`mt-3 ${pesanGalat}`} role="alert">{galat}</p>}
      {ok && <p className={`mt-3 ${pesanOk}`} role="status">{ok}</p>}
    </div>
  );
}
