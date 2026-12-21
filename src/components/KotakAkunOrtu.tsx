"use client";

import { useState } from "react";
import { tombolKecil, tombolUtamaKecil } from "@/components/gayaAdmin";
import { keNomorWa } from "@/lib/formatPendaftar";
import { linkWa, pesanAkunOrtu } from "@/lib/pesanWa";
import type { Hubungan } from "@/lib/statusPendaftar";

export type InfoAkunOrtu = {
  namaAnak: string;
  namaOrtu: string;
  hubungan?: Hubungan; // dari data pendaftaran bila ada, untuk sapaan Bunda/Ayah
  noHp: string;
  username: string;
  sandiSementara?: string; // hanya ada saat akun baru dibuat atau sandi direset (tampil sekali)
  status: "dibuat" | "diaktifkan" | "sudah_ada" | "reset";
  perluCekUsername?: boolean;
};

// Kotak "Akun orang tua siap" (UC-A01) dan hasil reset sandi (UC-A04): username, kata sandi sementara (sekali), tombol WA.
export default function KotakAkunOrtu({ info, onTutup }: { info: InfoAkunOrtu; onTutup: () => void }) {
  const [disalin, setDisalin] = useState(false);
  const urlMasuk = typeof window !== "undefined" ? `${window.location.origin}/masuk` : "/masuk";
  const pesan = info.sandiSementara
    ? pesanAkunOrtu({
        namaOrtu: info.namaOrtu,
        hubungan: info.hubungan,
        namaAnak: info.namaAnak,
        username: info.username,
        sandiSementara: info.sandiSementara,
        urlMasuk,
        baru: info.status === "dibuat",
      })
    : "";

  const judul =
    info.status === "reset"
      ? "Kata sandi direset"
      : info.status === "dibuat"
        ? "Akun orang tua siap"
        : info.status === "diaktifkan"
          ? "Akun orang tua aktif lagi"
          : "Akun orang tua sudah ada";

  async function salin() {
    try {
      await navigator.clipboard.writeText(pesan || `Username: ${info.username}`);
      setDisalin(true);
    } catch {
      setDisalin(false);
    }
  }

  return (
    <div className="lapis rounded-card bg-white p-4 md:p-5" role="status" aria-live="polite">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-lg font-semibold text-ink">{judul}</p>
          <p className="text-xs text-muted">Akun untuk orang tua {info.namaAnak}.</p>
        </div>
        <button type="button" onClick={onTutup} className={tombolKecil} aria-label="Tutup kotak akun">
          Tutup
        </button>
      </div>
      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-panel bg-white px-3 py-2">
          <dt className="text-xs font-semibold text-muted">Username</dt>
          <dd className="font-mono text-base font-semibold text-ink">{info.username}</dd>
        </div>
        {info.sandiSementara && (
          <div className="rounded-panel bg-white px-3 py-2">
            <dt className="text-xs font-semibold text-muted">Kata sandi sementara</dt>
            <dd className="font-mono text-base font-semibold text-ink">{info.sandiSementara}</dd>
          </div>
        )}
      </dl>
      {info.sandiSementara && (
        <p className="mt-2 text-xs text-ink">
          <strong>Kata sandi ini hanya tampil sekali.</strong> Kirim sekarang lewat WhatsApp. Kalau terlewat, pakai Reset kata
          sandi di Data Siswa.
        </p>
      )}
      {info.perluCekUsername && (
        <p className="mt-2 rounded-panel bg-lemon px-3 py-2 text-xs font-semibold text-ink">
          Tanggal lahir anak belum tercatat, jadi username memakai angka acak. Isi tanggal lahir di Data Siswa, lalu admin bisa
          mengganti username di Pengaturan › Akun Staf bila perlu.
        </p>
      )}
      {info.status === "sudah_ada" && (
        <p className="mt-2 text-xs text-muted">Kata sandi tidak ditampilkan lagi. Pakai Reset kata sandi bila orang tua lupa.</p>
      )}
      {pesan && (
        <div className="mt-3 flex flex-wrap gap-2">
          {info.noHp ? (
            <a
              href={linkWa(keNomorWa(info.noHp), pesan)}
              target="_blank"
              rel="noopener noreferrer"
              className={tombolUtamaKecil}
            >
              Kirim via WhatsApp
            </a>
          ) : (
            <span className="text-xs font-semibold text-[#b4235a]">Nomor WA belum ada. Isi nomor di Data Siswa dulu.</span>
          )}
          <button type="button" onClick={() => void salin()} className={tombolKecil}>
            {disalin ? "Tersalin" : "Salin pesan"}
          </button>
        </div>
      )}
    </div>
  );
}
