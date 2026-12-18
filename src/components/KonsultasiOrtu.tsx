"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import PilihTopikKonsultasi from "@/components/PilihTopikKonsultasi";
import PilihWaktuKonsultasi, { type Waktu } from "@/components/PilihWaktuKonsultasi";
import { IkonWa } from "@/components/TombolIkon";
import { CentangGambar } from "@/components/CentangGambar";
import { inputIsi, pesanGalat } from "@/components/gayaAdmin";
import { jamSelesai, type Konsultasi, type StatusKonsultasi, tglKonsultasi } from "@/lib/konsultasi";
import type { DataKonsultasiOrtu } from "@/lib/konsultasiStore";
import { linkWaLembaga, pesanKabariKonsultasi } from "@/lib/pesanWa";

// Bagian Konsultasi di beranda orang tua (UC-K): ajukan setelah pembagian rapot, jawab pengajuan guru, lihat riwayat.
const LABEL: Record<StatusKonsultasi, { label: string; warna: string }> = {
  menunggu_guru: { label: "Menunggu jawaban guru", warna: "bg-lilac text-violet" },
  menunggu_ortu: { label: "Menunggu jawaban Ayah/Bunda", warna: "bg-lemon text-ink" },
  disetujui: { label: "Terjadwal", warna: "bg-mint text-ok" },
  ditolak: { label: "Belum bisa dipenuhi", warna: "bg-lilac text-muted" },
  dibatalkan: { label: "Dibatalkan", warna: "bg-lilac text-muted" },
  selesai: { label: "Selesai", warna: "bg-mint text-ok" },
};

const utama =
  "chunky inline-flex cursor-pointer rounded-full bg-violet px-5 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark disabled:opacity-60";
const kedua = "cursor-pointer rounded-full bg-lilac-soft px-4 py-2.5 text-sm font-bold text-ink hover:bg-lemon disabled:opacity-60";

type Form = { jenis: "ajukan" | "usul" | "batal"; teks: string; waktu: Waktu };
const KOSONG: Waktu = { tanggal: "", jam: "" };

function Rincian({ k }: { k: Konsultasi }) {
  return (
    <>
      <p className="font-bold text-ink">
        {tglKonsultasi(k.tanggal)}, {k.jam}–{jamSelesai(k.jam)}
      </p>
      <p className="text-xs text-muted">
        bersama {k.pengajar} · {k.pengaju === "guru" ? "diajukan guru" : "diajukan Ayah/Bunda"}
      </p>
      <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-ink">{k.topik}</p>
      {k.alasan && (
        <p className="mt-1 break-words text-sm text-muted">
          Alasan{k.dibatalkanOleh === "ortu" ? "" : " dari guru"}: {k.alasan}
        </p>
      )}
      {k.catatanHasil && (
        <p className="mt-2 whitespace-pre-line break-words rounded-panel bg-lilac-soft px-3 py-2 text-sm text-ink">
          <b className="block text-xs text-muted">Catatan hasil dari guru</b>
          {k.catatanHasil}
        </p>
      )}
    </>
  );
}

export default function KonsultasiOrtu({
  data,
  onData,
  namaAnak,
  namaPanggilan,
  aktif,
}: {
  data: DataKonsultasiOrtu;
  onData: (d: DataKonsultasiOrtu) => void;
  namaAnak: string;
  namaPanggilan: string;
  aktif: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [galat, setGalat] = useState("");
  const [sibuk, setSibuk] = useState(false);

  const berjalan = data.items.find((k) => k.status === "menunggu_guru" || k.status === "menunggu_ortu" || k.status === "disetujui") ?? null;
  const riwayat = data.items.filter((k) => k !== berjalan);
  const j = data.jendela;

  async function kirim(url: string, metode: "POST" | "PATCH", badan: object) {
    setSibuk(true);
    setGalat("");
    try {
      const res = await fetch(url, { method: metode, headers: { "Content-Type": "application/json" }, body: JSON.stringify(badan) });
      if (res.status === 401) {
        router.replace("/masuk");
        return;
      }
      const d = (await res.json().catch(() => ({}))) as DataKonsultasiOrtu & { error?: string };
      if (!res.ok) {
        setGalat(d.error || "Gagal menyimpan. Coba lagi ya.");
        if (res.status === 409) {
          // Data berubah di sisi guru: tampilkan keadaan terbaru.
          const segar = await fetch("/api/ortu/konsultasi", { cache: "no-store" });
          if (segar.ok) onData((await segar.json()) as DataKonsultasiOrtu);
        }
        return;
      }
      onData(d);
      setForm(null);
    } catch {
      setGalat("Gagal terhubung ke server. Coba lagi ya.");
    } finally {
      setSibuk(false);
    }
  }

  function simpan(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    if (form.jenis !== "batal" && !form.waktu.jam) return setGalat("Pilih hari dan jam dulu ya.");
    if (form.jenis === "ajukan") return void kirim("/api/ortu/konsultasi", "POST", { topik: form.teks, ...form.waktu });
    if (!berjalan) return;
    const isi = form.jenis === "usul" ? form.waktu : { alasan: form.teks };
    void kirim(`/api/ortu/konsultasi/${berjalan.id}`, "PATCH", { aksi: form.jenis, versi: berjalan.versi, ...isi });
  }

  const buka = (jenis: Form["jenis"]) => {
    setGalat("");
    setForm({ jenis, teks: "", waktu: KOSONG });
  };

  return (
    <section id="konsultasi" className="lapis scroll-mt-6 rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
      <h2 className="font-display text-2xl font-bold text-ink">Konsultasi dengan guru</h2>

      {berjalan ? (
        <div className="mt-3">
          <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${LABEL[berjalan.status].warna}`}>
            {(berjalan.status === "disetujui" || berjalan.status === "selesai") && <CentangGambar className="h-3.5 w-3.5" tebal={2.6} />}
            {LABEL[berjalan.status].label}
          </span>
          <div className="mt-3">
            <Rincian k={berjalan} />
          </div>
          {berjalan.status === "menunggu_guru" && !form && (
            <p className="mt-2 text-sm text-muted">Pengajuan sudah terkirim. Kabari Miss Rina lewat WhatsApp supaya cepat dijawab ya.</p>
          )}
          {berjalan.status === "menunggu_ortu" && berjalan.lewat && (
            <p className="mt-2 text-sm font-bold text-[#b4235a]">Jam ini sudah lewat. Silakan minta jam lain ya.</p>
          )}
          {berjalan.status === "disetujui" && !berjalan.lewat && (
            <p className="mt-2 text-sm text-muted">Sampai bertemu di Lensa Baca ya. Kalau berhalangan, kabari lewat tombol di bawah.</p>
          )}
        </div>
      ) : data.bolehMengajukan && j ? (
        <p className="mt-2 text-sm leading-relaxed text-ink">
          Ada yang ingin dibicarakan tentang rapot {namaPanggilan}? Ajukan waktu bertemu {data.pengajar} sampai{" "}
          <b>{tglKonsultasi(j.selesai)}</b>.
        </p>
      ) : (
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {!aktif
            ? "Pengajuan konsultasi hanya untuk anak yang sedang belajar."
            : j && !j.terbuka
              ? `Pengajuan konsultasi dibuka ${tglKonsultasi(j.mulai)} sampai ${tglKonsultasi(j.selesai)}, setelah rapot dibagikan.`
              : j && !data.rapotTerbit
                ? `Konsultasi bisa diajukan setelah rapot ${namaPanggilan} terbit, paling lambat ${tglKonsultasi(j.selesai)}.`
                : "Pengajuan konsultasi dibuka selama 1 minggu setelah pembagian rapot."}
        </p>
      )}

      {galat && <p className={`${pesanGalat} mt-3`} role="alert">{galat}</p>}

      {form ? (
        <form onSubmit={simpan} className="mt-4 space-y-3 rounded-2xl bg-paper p-4">
          {form.jenis === "ajukan" && (
            <PilihTopikKonsultasi label="Hal yang ingin dibahas" nilai={form.teks} onUbah={(teks) => setForm({ ...form, teks })} />
          )}
          {form.jenis === "batal" && (
            <label className="block text-xs font-bold text-ink">
              Alasan (opsional)
              <textarea
                className={`${inputIsi} min-h-20`}
                value={form.teks}
                maxLength={300}
                onChange={(e) => setForm({ ...form, teks: e.target.value })}
              />
            </label>
          )}
          {form.jenis !== "batal" && (
            <PilihWaktuKonsultasi tanggal={data.tanggal} jam={data.jam} terisi={data.terisi} nilai={form.waktu} onUbah={(waktu) => setForm({ ...form, waktu })} />
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="submit" disabled={sibuk} className={utama}>
              {sibuk ? "Mengirim..." : form.jenis === "ajukan" ? "Kirim pengajuan" : form.jenis === "usul" ? "Minta jam ini" : "Ya, batalkan"}
            </button>
            <button type="button" disabled={sibuk} className={kedua} onClick={() => setForm(null)}>
              Kembali
            </button>
          </div>
        </form>
      ) : berjalan ? (
        !(berjalan.status === "disetujui" && berjalan.lewat) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {berjalan.status === "menunggu_guru" && (
              <a
                href={linkWaLembaga(
                  pesanKabariKonsultasi({
                    namaAnak,
                    pengajar: berjalan.pengajar,
                    waktu: `${tglKonsultasi(berjalan.tanggal)}, ${berjalan.jam}–${jamSelesai(berjalan.jam)}`,
                    mintaJamLain: berjalan.pengaju === "guru",
                  }),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className={`${utama} items-center gap-2`}
              >
                <IkonWa />
                Kabari Miss Rina lewat WhatsApp
              </a>
            )}
            {berjalan.status === "menunggu_ortu" && !berjalan.lewat && (
              <button
                type="button"
                disabled={sibuk}
                className={utama}
                onClick={() => void kirim(`/api/ortu/konsultasi/${berjalan.id}`, "PATCH", { aksi: "setuju", versi: berjalan.versi })}
              >
                Saya bisa hadir
              </button>
            )}
            <button type="button" disabled={sibuk} className={kedua} onClick={() => buka("usul")}>
              Minta jam lain
            </button>
            <button type="button" disabled={sibuk} className={kedua} onClick={() => buka("batal")}>
              {berjalan.status === "menunggu_ortu" ? "Tidak bisa hadir" : "Batalkan"}
            </button>
          </div>
        )
      ) : (
        data.bolehMengajukan && (
          <button type="button" className={`${utama} mt-4`} onClick={() => buka("ajukan")}>
            Ajukan konsultasi
          </button>
        )
      )}

      {riwayat.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-sm font-bold text-violet">Riwayat konsultasi ({riwayat.length})</summary>
          <ul className="mt-2 divide-y divide-lilac/70">
            {riwayat.map((k) => (
              <li key={k.id} className="py-3">
                <span className={`mb-1.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${LABEL[k.status].warna}`}>{LABEL[k.status].label}</span>
                <Rincian k={k} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
