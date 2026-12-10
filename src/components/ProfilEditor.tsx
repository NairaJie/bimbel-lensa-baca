"use client";

import GantiSandiForm from "@/components/GantiSandiForm";
import TandaTanganPad from "@/components/TandaTanganPad";
import { kartu, labelPeran } from "@/components/gayaAdmin";

// Profil Saya (staf): ganti kata sandi dan tanda tangan digital milik sendiri.
export default function ProfilEditor({ nama, username, peran }: { nama: string; username: string; peran: "admin" | "guru" }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className={kartu}>
        <p className="font-display text-lg font-bold text-ink">{nama}</p>
        <p className="text-xs text-muted">
          Username <span className="font-mono font-bold text-ink">{username}</span> · {labelPeran(peran)}
        </p>
        <div className="mt-4 border-t border-lilac pt-4">
          <p className="mb-3 font-display text-lg font-bold text-ink">Ganti kata sandi</p>
          <GantiSandiForm untuk="staf" wajib={false} />
        </div>
      </div>
      <div className={kartu}>
        <TandaTanganPad url="/api/admin/profil/tanda-tangan" />
      </div>
    </div>
  );
}
