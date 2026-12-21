"use client";

import { useState } from "react";
import { inputIsi } from "@/components/gayaAdmin";
import { TOPIK_KONSULTASI } from "@/lib/konsultasi";

const LAINNYA = "Lainnya";

// Pilih hal yang ingin dibahas dari daftar; "Lainnya" membuka isian bebas. Yang disimpan tetap teks topiknya.
export default function PilihTopikKonsultasi({ label, nilai, onUbah }: { label: string; nilai: string; onUbah: (topik: string) => void }) {
  const [lainnya, setLainnya] = useState(false);
  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-ink">
        {label}
        <select
          className={inputIsi}
          value={lainnya ? LAINNYA : nilai}
          required
          onChange={(e) => {
            const bebas = e.target.value === LAINNYA;
            setLainnya(bebas);
            onUbah(bebas ? "" : e.target.value);
          }}
        >
          <option value="">Pilih topik</option>
          {TOPIK_KONSULTASI.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
          <option value={LAINNYA}>Lainnya (tulis sendiri)</option>
        </select>
      </label>
      {lainnya && (
        <textarea
          className={`${inputIsi} min-h-20`}
          aria-label="Tulis hal yang ingin dibahas"
          placeholder="Tulis hal yang ingin dibahas"
          value={nilai}
          autoFocus
          required
          minLength={5}
          maxLength={300}
          onChange={(e) => onUbah(e.target.value)}
        />
      )}
    </div>
  );
}
