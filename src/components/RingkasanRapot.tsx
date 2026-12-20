"use client";

import type { ReactNode } from "react";
import type { RingkasanRapot } from "@/lib/ringkasanStore";

type Tujuan = "siswa" | "penilaian" | "kelulusan";

function tglPendek(t: string) {
  const [y, m, d] = t.split("-").map(Number);
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

// Kartu angka seragam untuk Ringkasan: putih, titik warna penanda, angka besar, keterangan kecil. Bisa diklik.
export function KartuAngka({
  label,
  nilai,
  tambahan,
  ket,
  sorot = false,
  onClick,
}: {
  label: string;
  nilai: ReactNode;
  tambahan?: ReactNode;
  ket?: ReactNode;
  sorot?: boolean; // ungu muda: ada yang perlu ditindaklanjuti
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`lapis flex h-full min-w-0 cursor-pointer flex-col rounded-card p-4 text-left transition-colors sm:p-5 ${
        sorot ? "bg-sorot hover:bg-lemon" : "bg-white hover:bg-lilac-soft"
      }`}
    >
      <span className={`text-xs font-medium leading-snug sm:text-[13px] ${sorot ? "text-violet" : "text-muted"}`}>{label}</span>
      <span className="mt-2 font-display text-2xl font-semibold leading-none text-ink sm:text-3xl">
        {nilai}
        {tambahan && <span className="text-base font-semibold text-muted sm:text-lg">{tambahan}</span>}
      </span>
      {ket && <span className="mt-2 text-xs leading-snug text-muted">{ket}</span>}
    </button>
  );
}

// Bagian Ringkasan untuk siswa, rapot periode berjalan, dan kelulusan.
export default function RingkasanRapotPanel({ data, onBuka }: { data: RingkasanRapot | null; onBuka: (m: Tujuan) => void }) {
  if (!data) {
    return <div className="lapis h-44 animate-pulse rounded-card bg-white/70" aria-label="Memuat ringkasan rapot" />;
  }
  const p = data.periode;
  const total = p ? p.belumDimulai + p.draf + p.terbit + p.dilewati : 0;
  const persen = p && total > 0 ? Math.round(((p.terbit + p.dilewati) / total) * 100) : 0;

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <button
        type="button"
        onClick={() => onBuka("penilaian")}
        className="lapis col-span-2 row-span-2 flex cursor-pointer flex-col rounded-card bg-white p-4 text-left transition-colors hover:bg-lilac-soft sm:p-5"
      >
        <span className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-muted sm:text-[13px]">
            Rapot {p ? p.nama : ""}
          </span>
          {p && (
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${p.ditutup ? "bg-lilac text-muted" : "bg-mint text-ok"}`}>
              {p.ditutup ? "Ditutup" : "Berjalan"}
            </span>
          )}
        </span>
        {!p ? (
          <span className="mt-3 text-sm text-muted">Belum ada periode rapot. Buat dulu di Pengaturan › Rapot.</span>
        ) : (
          <>
            <span className="mt-3 font-display text-3xl font-semibold leading-none text-ink">
              {p.terbit}
              <span className="text-base font-medium text-muted"> dari {total} rapot terbit</span>
            </span>
            <span className="mt-3 block h-2 overflow-hidden rounded-full bg-lilac" role="progressbar" aria-valuenow={persen} aria-valuemin={0} aria-valuemax={100} aria-label="Rapot selesai">
              <span className="block h-full rounded-full bg-violet" style={{ width: `${persen}%` }} />
            </span>
            <span className="mt-3 grid grid-cols-3 gap-2">
              {[
                { l: "Belum dimulai", v: p.belumDimulai },
                { l: "Masih draf", v: p.draf },
                { l: "Dilewati", v: p.dilewati },
              ].map((x) => (
                <span key={x.l} className="rounded-panel border border-garis px-2 py-2 text-center">
                  <span className="block text-[11px] font-semibold text-muted">{x.l}</span>
                  <span className="block font-display text-lg font-semibold text-ink">{x.v}</span>
                </span>
              ))}
            </span>
            <span className="mt-auto pt-3 text-xs leading-snug text-muted">
              {p.ditutup
                ? "Periode sudah ditutup."
                : p.sisaHari >= 0
                  ? `Berakhir ${tglPendek(p.selesai)} (${p.sisaHari === 0 ? "hari ini" : `${p.sisaHari} hari lagi`}).`
                  : `Sudah lewat ${tglPendek(p.selesai)}, belum ditutup.`}
              {p.terbit > 0 && ` ${p.sudahDilihat} dari ${p.terbit} rapot terbit sudah dibuka orang tua.`}
            </span>
          </>
        )}
      </button>

      <KartuAngka
        label="Siswa aktif"
        nilai={data.siswa.aktif}
        ket={`${data.siswa.nonaktif} nonaktif · ${data.siswa.alumni} alumni · ${data.siswa.keluar} keluar`}
        onClick={() => onBuka("siswa")}
      />
      <KartuAngka
        label="Rapot terbit belum dikabari WA"
        nilai={p ? p.belumDikabari : 0}
        sorot={Boolean(p && p.belumDikabari > 0)}
        ket={p && p.belumDikabari > 0 ? "Kirim kartu rapot dari menu Penilaian." : "Semua sudah dikabari."}
        onClick={() => onBuka("penilaian")}
      />
      <KartuAngka
        label="Alumni belum dapat sertifikat"
        nilai={data.kelulusan.tanpaSertifikat}
        ket={data.kelulusan.aksesHampirHabis > 0 ? `${data.kelulusan.aksesHampirHabis} akses alumni habis ≤30 hari.` : "Buka menu Kelulusan."}
        onClick={() => onBuka("kelulusan")}
      />
      <KartuAngka
        label="Akun orang tua belum pernah masuk"
        nilai={data.akunOrtu.belumMasuk}
        tambahan={` / ${data.akunOrtu.total}`}
        ket="Ingatkan lewat WhatsApp supaya bisa melihat rapot."
        onClick={() => onBuka("siswa")}
      />
    </div>
  );
}
