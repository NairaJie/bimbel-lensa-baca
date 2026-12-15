"use client";

import { useCallback, useEffect, useState } from "react";
import TabPil from "@/components/TabPil";
import { kartu, labelPeran, pesanGalat, tombolKecil } from "@/components/gayaAdmin";
import { formatRupiah } from "@/lib/konten";
import { labelStatus, type StatusPendaftar } from "@/lib/statusPendaftar";
import type { EntriLog } from "@/lib/logStore";

const LABEL_AKSI: Record<string, string> = {
  "akun.login": "Masuk",
  "akun.buat": "Buat akun",
  "akun.reset": "Reset kata sandi",
  "akun.profil": "Ubah profil sendiri",
  "akun.ubah": "Ubah akun",
  "akun.aktifkan": "Aktifkan akun",
  "akun.ganti_sandi": "Ganti kata sandi sendiri",
  "akun.atur_sandi": "Atur kata sandi",
  "rapot.terbit": "Terbitkan rapot",
  "rapot.terbit_massal": "Terbitkan rapot massal",
  "rapot.ubah_terbit": "Ubah rapot terbit",
  "rapot.tarik": "Tarik rapot",
  "rapot.lewati": "Lewati rapot",
  "rapot.wa": "Kirim rapot lewat WA",
  "siswa.lulus": "Luluskan siswa",
  "sertifikat.terbit": "Terbitkan sertifikat",
  "pengaturan.sertifikat": "Ubah teks kelulusan",
  "rapot.batal_lewati": "Batalkan lewati rapot",
  "indikator.buat": "Tambah indikator",
  "indikator.ubah": "Ubah indikator",
  "indikator.hapus": "Hapus indikator",
  "periode.buat": "Buat periode",
  "periode.ubah": "Ubah periode",
  "periode.tutup": "Tutup periode",
  "periode.buka": "Buka lagi periode",
  "periode.hapus": "Hapus periode",
  "konsultasi.undang": "Ajukan konsultasi",
  "konsultasi.setuju": "Setujui konsultasi",
  "konsultasi.tolak": "Tolak konsultasi",
  "konsultasi.usul": "Usulkan jam konsultasi lain",
  "konsultasi.batal": "Batalkan konsultasi",
  "konsultasi.selesai": "Selesaikan konsultasi",
  "spp.pengaturan": "Ubah pengaturan SPP",
  "spp.lunas": "Catat SPP lunas",
  "spp.catat": "Catat pembayaran SPP",
  "spp.hapus": "Hapus catatan SPP",
  "spp.tolak": "Tolak bukti SPP",
  "spp.batal": "Batalkan status SPP",
  "spp.bebas": "Bebaskan SPP",
  "spp.nominal": "Ubah nominal SPP",
  "spp.ingatkan": "Ingatkan SPP lewat WA",
  "ttd.ubah": "Ubah tanda tangan",
  "ttd.hapus": "Hapus tanda tangan",
  "siswa.keluar": "Tandai keluar",
  "siswa.nonaktif": "Nonaktifkan siswa",
  "siswa.impor": "Impor data siswa",
  "siswa.ekspor": "Ekspor data siswa",
  "siswa.aktifkan": "Aktifkan siswa lagi",
  "siswa.ubah": "Ubah data siswa",
  "siswa.hapus": "Hapus siswa",
  "absensi.simpan": "Simpan absensi",
  "pendaftar.status": "Ubah status pendaftar",
  "pendaftar.hapus": "Hapus pendaftar",
};

const FILTER = [
  { v: "", l: "Semua" },
  { v: "akun", l: "Akun" },
  { v: "ttd", l: "Tanda tangan" },
  { v: "siswa", l: "Siswa" },
  { v: "pendaftar", l: "Pendaftaran" },
  { v: "konsultasi", l: "Konsultasi" },
  { v: "spp", l: "SPP" },
];

function waktu(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

const LABEL_KUNCI: Record<string, string> = {
  alasan: "Alasan",
  peran: "Peran",
  username: "Username",
  nama: "Nama",
  aktif: "Status akun",
  namaPengajar: "Pengajar",
  aksesSampai: "Akses orang tua sampai",
  tanggalLahir: "Tanggal lahir",
  tanggalMasuk: "Tanggal masuk",
  kode: "Kode",
  wajibGanti: "Wajib ganti saat masuk",
  periode: "Periode",
  nilai: "Nilai",
  catatan: "Catatan guru",
  terbit: "Terbit",
  kosong: "Draf kosong",
  sesi: "Sesi",
  judul: "Indikator",
  rincian: "Rincian",
  kelompok: "Kelompok",
  mulai: "Mulai",
  selesai: "Selesai",
  tanggalPembagian: "Pembagian rapot",
  tanggal: "Tanggal",
  jam: "Jam",
  bulan: "Bulan",
  nominal: "Nominal",
  metode: "Cara bayar",
  seterusnya: "Berlaku seterusnya",
  jatuhTempo: "Tanggal jatuh tempo",
  mulaiTagihan: "Mulai ditagih",
  rekening: "Rekening",
  qris: "QRIS",
};

function nilai(k: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "-";
  if (k === "peran") return labelPeran(String(v));
  if (k === "aktif") return v ? "aktif" : "nonaktif";
  if (k === "nominal" && typeof v === "number") return formatRupiah(v);
  if (typeof v === "boolean") return v ? "ya" : "tidak";
  if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
    const [y, m, d] = v.split("-").map(Number);
    return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
  }
  return String(v);
}

// Rincian dibuat mudah dibaca: status pendaftar "Menunggu → Mulai belajar", nama kolom diterjemahkan.
function ringkasDetail(aksi: string, d: Record<string, unknown> | null): string {
  if (!d) return "";
  if (aksi === "pendaftar.status" && typeof d.dari === "string" && typeof d.ke === "string") {
    return `${labelStatus[d.dari as StatusPendaftar] ?? d.dari} → ${labelStatus[d.ke as StatusPendaftar] ?? d.ke}`;
  }
  if (aksi.startsWith("ttd.")) return "";
  return Object.entries(d)
    .filter(([k]) => !(aksi === "pendaftar.hapus" && k === "nama") && k !== "sendiri")
    .map(([k, v]) => {
      const label = LABEL_KUNCI[k] ?? k;
      return Array.isArray(v) ? `${label}: ${nilai(k, v[0])} → ${nilai(k, v[1])}` : `${label}: ${nilai(k, v)}`;
    })
    .join(" · ");
}

// Log aktivitas (UC-A08), admin saja.
export default function LogView() {
  const [items, setItems] = useState<EntriLog[] | null>(null);
  const [aksi, setAksi] = useState("");
  const [habis, setHabis] = useState(false);
  const [galat, setGalat] = useState("");

  const muat = useCallback(async (sebelum?: number) => {
    setGalat("");
    try {
      const q = new URLSearchParams();
      if (aksi) q.set("aksi", aksi);
      if (sebelum) q.set("sebelum", String(sebelum));
      const res = await fetch(`/api/admin/log?${q}`, { cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { items?: EntriLog[]; error?: string };
      if (!res.ok || !data.items) throw new Error(data.error || "Gagal memuat log.");
      setItems((lama) => (sebelum && lama ? [...lama, ...data.items!] : data.items!));
      setHabis(data.items.length < 100);
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal memuat log.");
    }
  }, [aksi]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void muat();
  }, [muat]);

  return (
    <div className={kartu}>
      <TabPil label="Jenis aktivitas" nilai={aksi} onPilih={setAksi} opsi={FILTER.map((f) => ({ id: f.v, label: f.l }))} />
      {galat && <p className={`mt-3 ${pesanGalat}`}>{galat}</p>}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-[11px] uppercase tracking-wide text-muted">
            <tr>
              <th className="px-3 py-2">Waktu</th>
              <th className="px-3 py-2">Oleh</th>
              <th className="px-3 py-2">Aksi</th>
              <th className="px-3 py-2">Untuk</th>
              <th className="px-3 py-2">Rincian</th>
            </tr>
          </thead>
          <tbody>
            {items === null ? (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">Memuat...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={5} className="px-3 py-6 text-center text-muted">Belum ada catatan.</td></tr>
            ) : (
              items.map((l) => (
                <tr key={l.id} className="border-t border-lilac/60 align-top">
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-muted">{waktu(l.dibuatPada)}</td>
                  <td className="px-3 py-2 font-bold text-ink">{l.namaAkun ?? <span className="text-muted">Sistem</span>}</td>
                  <td className="px-3 py-2 text-ink">{LABEL_AKSI[l.aksi] ?? l.aksi}</td>
                  <td className="px-3 py-2 text-ink">
                    {l.namaObjek ?? (typeof l.detail?.nama === "string" && l.aksi === "pendaftar.hapus" ? l.detail.nama : null) ?? (
                      <span className="text-muted">{l.aksi === "akun.login" ? "-" : "(data sudah dihapus)"}</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted">{ringkasDetail(l.aksi, l.detail)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {items && items.length > 0 && !habis && (
        <button type="button" className={`${tombolKecil} mt-3 !bg-lilac-soft`} onClick={() => void muat(items[items.length - 1].id)}>
          Muat lebih banyak
        </button>
      )}
    </div>
  );
}
