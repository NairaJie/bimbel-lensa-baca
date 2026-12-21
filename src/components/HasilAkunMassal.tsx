"use client";

import { useState } from "react";
import ModalAdmin from "@/components/ModalAdmin";
import { konfirmasi } from "@/components/DialogKonfirmasi";
import TombolIkon, { IkonSalin, IkonWa } from "@/components/TombolIkon";
import { tombolKecil } from "@/components/gayaAdmin";
import { keNomorWa } from "@/lib/formatPendaftar";
import type { HasilMassalOrtu } from "@/lib/akunStore";
import { linkWa, pesanAkunOrtu } from "@/lib/pesanWa";

// Hasil "Buatkan akun" sekaligus: username + kata sandi sementara (tampil sekali) dan tombol WA per anak.
export default function HasilAkunMassal({ items, onTutup }: { items: HasilMassalOrtu[]; onTutup: () => void }) {
  const [terkirim, setTerkirim] = useState<Set<string>>(new Set());
  const [tersalin, setTersalin] = useState("");
  const urlMasuk = typeof window !== "undefined" ? `${window.location.origin}/masuk` : "/masuk";

  const pesan = (x: HasilMassalOrtu) =>
    pesanAkunOrtu({ namaOrtu: x.namaOrtu, namaAnak: x.namaAnak, username: x.username, sandiSementara: x.sandiSementara, urlMasuk, baru: true });

  async function salin(x: HasilMassalOrtu) {
    try {
      await navigator.clipboard.writeText(pesan(x));
      setTersalin(x.siswaId);
    } catch {
      setTersalin("");
    }
  }

  async function tutup() {
    const sisa = items.length - terkirim.size;
    if (
      sisa > 0 &&
      !(await konfirmasi({
        judul: "Tutup daftar akun?",
        pesan: `${sisa} akun belum dikirim lewat WhatsApp. Kata sandinya tidak bisa dilihat lagi (bisa direset nanti).`,
        labelOk: "Tetap tutup",
        bahaya: true,
      }))
    )
      return;
    onTutup();
  }

  return (
    <ModalAdmin
      judul={items.length ? `${items.length} akun orang tua dibuat` : "Tidak ada akun baru"}
      subjudul="Kata sandi sementara hanya tampil sekali. Kirim ke tiap orang tua sekarang."
      lebar="max-w-2xl"
      onTutup={tutup}
    >
      {items.length === 0 ? (
        <p className="text-sm text-muted">Semua anak aktif sudah punya akun orang tua.</p>
      ) : (
        <ul className="max-h-[60vh] divide-y divide-lilac/70 overflow-y-auto" data-lenis-prevent>
          {items.map((x) => (
            <li key={x.siswaId} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">{x.namaAnak}</p>
                <p className="text-xs text-muted">
                  <span className="font-mono font-semibold text-ink">{x.username}</span> · sandi{" "}
                  <span className="font-mono font-semibold text-ink">{x.sandiSementara}</span>
                  {x.perluCekUsername && <span className="ml-1 rounded-full bg-lemon px-1.5 font-semibold text-ink">cek username</span>}
                </p>
              </div>
              {terkirim.has(x.siswaId) && <span className="text-[11px] font-semibold text-ok">Dibuka</span>}
              <TombolIkon label={tersalin === x.siswaId ? "Tersalin" : "Salin pesan"} onClick={() => void salin(x)}>
                <IkonSalin />
              </TombolIkon>
              {x.noHp ? (
                <a
                  href={linkWa(keNomorWa(x.noHp), pesan(x))}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Kirim ke orang tua ${x.namaAnak} via WhatsApp`}
                  title="Kirim via WhatsApp"
                  onClick={() => setTerkirim((t) => new Set(t).add(x.siswaId))}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25d366] text-white hover:opacity-90"
                >
                  <IkonWa />
                </a>
              ) : (
                <span className="w-8 text-center text-[10px] font-semibold leading-tight text-[#b4235a]" title="Nomor WA belum ada">
                  no WA
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-3 flex justify-end">
        <button type="button" className={tombolKecil} onClick={tutup}>
          Selesai
        </button>
      </div>
    </ModalAdmin>
  );
}
