"use client";

import { useId, useState } from "react";
import type { TitikGrafik } from "@/lib/perkembangan";

const SINGKAT_BULAN: Record<string, string> = {
  januari: "Jan",
  februari: "Feb",
  maret: "Mar",
  april: "Apr",
  mei: "Mei",
  juni: "Jun",
  juli: "Jul",
  agustus: "Agu",
  september: "Sep",
  oktober: "Okt",
  november: "Nov",
  desember: "Des",
};

function labelPeriodeSingkat(nama: string): string {
  const disingkat = nama.replace(
    /\b(Januari|Februari|Maret|April|Mei|Juni|Juli|Agustus|September|Oktober|November|Desember)\b/gi,
    (m) => SINGKAT_BULAN[m.toLowerCase()] ?? m,
  );
  return disingkat.replace(/\s+\d{4}$/, "");
}

function buatJalurHalus(titikSvg: { x: number; y: number }[]): string {
  if (titikSvg.length === 0) return "";
  if (titikSvg.length === 1) return `M${titikSvg[0].x},${titikSvg[0].y}`;
  return titikSvg
    .map((pt, i) => {
      if (i === 0) return `M${pt.x},${pt.y}`;
      const prev = titikSvg[i - 1];
      const dx = (pt.x - prev.x) * 0.42;
      return `C${prev.x + dx},${prev.y} ${pt.x - dx},${pt.y} ${pt.x},${pt.y}`;
    })
    .join(" ");
}

type OpsiPlot = {
  W: number;
  H: number;
  kiri: number;
  kanan: number;
  atas: number;
  bawah: number;
  padX: number;
  fontNilai: number;
  fontSumbu: number;
  tebalGaris: number;
  radiusTitik: number;
  ringkasLabel: boolean;
  batasLabel: number;
};

function PlotSvg({
  titik,
  idxAktif,
  onPilih,
  gradId,
  opsi,
}: {
  titik: TitikGrafik[];
  idxAktif: number;
  onPilih: (i: number) => void;
  gradId: string;
  opsi: OpsiPlot;
}) {
  const { W, H, kiri, kanan, atas, bawah, padX, fontNilai, fontSumbu, tebalGaris, radiusTitik, ringkasLabel, batasLabel } = opsi;
  const lebarPlot = W - kiri - kanan - padX * 2;
  const maks = Math.max(1, ...titik.map((p) => p.total));

  const x = (i: number) =>
    titik.length === 1 ? (kiri + W - kanan) / 2 : kiri + padX + (i * lebarPlot) / (titik.length - 1);
  const y = (v: number) => atas + (H - atas - bawah) * (1 - v / maks);

  const koordinat = titik.map((p, i) => ({ x: x(i), y: y(p.tercapai) }));
  const garis = buatJalurHalus(koordinat);
  const area =
    titik.length > 1
      ? `${garis} L${koordinat[koordinat.length - 1].x},${y(0)} L${koordinat[0].x},${y(0)} Z`
      : "";

  const langkah = maks <= 6 ? 1 : Math.ceil(maks / 4);
  const sumbu: number[] = [];
  for (let v = 0; v <= maks; v += langkah) sumbu.push(v);
  if (sumbu[sumbu.length - 1] !== maks) sumbu.push(maks);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="w-full"
      role="img"
      aria-label="Grafik jumlah kemampuan tercapai per periode"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6a4be0" stopOpacity={0.34} />
          <stop offset="100%" stopColor="#6a4be0" stopOpacity={0.03} />
        </linearGradient>
      </defs>

      {sumbu.map((v) => (
        <g key={v}>
          <line
            x1={kiri}
            x2={W - kanan}
            y1={y(v)}
            y2={y(v)}
            stroke={v === 0 ? "#d4c4fb" : "#ece6fd"}
            strokeWidth={1.5}
            strokeDasharray={v === 0 ? undefined : "4 4"}
          />
          <text x={kiri - 8} y={y(v) + 4} textAnchor="end" fontSize={fontSumbu} fontWeight={600} fill="#6f6890">
            {v}
          </text>
        </g>
      ))}

      {titik.length > 1 && (
        <>
          <path d={area} fill={`url(#${gradId})`} />
          <path
            d={garis}
            fill="none"
            stroke="#6a4be0"
            strokeWidth={tebalGaris}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        </>
      )}

      <line
        x1={koordinat[idxAktif].x}
        x2={koordinat[idxAktif].x}
        y1={koordinat[idxAktif].y}
        y2={y(0)}
        stroke="#6a4be0"
        strokeOpacity={0.35}
        strokeWidth={1.5}
        strokeDasharray="4 4"
      />

      {titik.map((p, i) => {
        const cx = koordinat[i].x;
        const cy = koordinat[i].y;
        const aktif = i === idxAktif;
        const teks = ringkasLabel ? labelPeriodeSingkat(p.periode) : p.periode;
        const teksTampil = teks.length > batasLabel ? `${teks.slice(0, batasLabel - 1)}…` : teks;
        return (
          <g
            key={p.periode}
            className="cursor-pointer"
            onClick={() => onPilih(i)}
            onMouseEnter={() => onPilih(i)}
          >
            <circle cx={cx} cy={cy} r={20} fill="transparent" />
            {aktif && <circle cx={cx} cy={cy} r={radiusTitik + 7} fill="#6a4be0" opacity={0.18} />}
            <circle
              cx={cx}
              cy={cy}
              r={aktif ? radiusTitik + 1.5 : radiusTitik}
              fill={aktif ? "#6a4be0" : "#ffffff"}
              stroke="#6a4be0"
              strokeWidth={3}
            />
            <text
              x={cx}
              y={cy - (radiusTitik + 9)}
              textAnchor="middle"
              fontSize={aktif ? fontNilai + 1 : fontNilai}
              fontWeight={700}
              fill={aktif ? "#4b32b5" : "#4a4470"}
            >
              {p.tercapai}/{p.total}
            </text>
            <text
              x={cx}
              y={H - bawah + 24}
              textAnchor="middle"
              fontSize={fontSumbu}
              fontWeight={aktif ? 700 : 500}
              fill={aktif ? "#2b2350" : "#6f6890"}
            >
              {teksTampil}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

// Grafik garis perkembangan kemampuan tercapai per periode (UC-M03).
// Di mobile grafik diletakkan paling atas dengan rasio lebih tinggi agar langsung menonjol dan mudah terbaca.
export default function GrafikProgres({ titik }: { titik: TitikGrafik[] }) {
  const gradMobile = useId();
  const gradDesktop = useId();
  const [pilih, setPilih] = useState<number>(Math.max(0, titik.length - 1));
  if (titik.length === 0) return null;

  const idxAktif = Math.min(Math.max(0, pilih), titik.length - 1);
  const t = titik[idxAktif];
  const persenAktif = t.total > 0 ? Math.round((t.tercapai / t.total) * 100) : 0;
  const awal = titik[0];
  const akhir = titik[titik.length - 1];
  const naikTotal = akhir.tercapai - awal.tercapai;
  const deltaSebelumnya = idxAktif > 0 ? t.tercapai - titik[idxAktif - 1].tercapai : null;

  const batasDesktop = titik.length <= 3 ? 22 : titik.length <= 5 ? 16 : 10;
  const batasMobile = titik.length <= 2 ? 18 : titik.length <= 4 ? 10 : 7;

  return (
    <figure className="flex flex-col gap-3.5 sm:gap-4">
      <div className="order-2 grid grid-cols-2 gap-2 sm:order-1 sm:grid-cols-3 sm:gap-2.5">
        <div className="rounded-card bg-lilac-soft/75 px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-muted sm:text-[11px]">{t.periode}</p>
          <p className="mt-0.5 font-display text-base font-semibold text-violet sm:mt-1 sm:text-lg">
            {t.tercapai} / {t.total} <span className="text-xs font-semibold text-ink sm:text-sm">({persenAktif}%)</span>
          </p>
        </div>

        <div className="rounded-panel border border-garis px-3 py-2.5 sm:px-4 sm:py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-ok sm:text-[11px]">
            {titik.length >= 2 ? "Perkembangan" : "Ketuntasan"}
          </p>
          <p className="mt-0.5 font-display text-base font-semibold text-ok sm:mt-1 sm:text-lg">
            {titik.length >= 2
              ? `${naikTotal >= 0 ? "+" : ""}${naikTotal} kemampuan`
              : `${persenAktif}% tercapai`}
          </p>
          {titik.length >= 2 && (
            <p className="hidden text-[11px] text-ok/85 sm:block">
              Dari {awal.tercapai} ke {akhir.tercapai} kemampuan
            </p>
          )}
        </div>

        <div className="col-span-2 rounded-panel border border-garis px-3 py-2.5 sm:col-span-1 sm:px-4 sm:py-3">
          <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-ink/75 sm:text-[11px]">
            {deltaSebelumnya !== null ? `Vs ${titik[idxAktif - 1].periode}` : "Catatan Awal"}
          </p>
          <p className="mt-0.5 font-display text-base font-semibold text-ink sm:mt-1 sm:text-lg">
            {deltaSebelumnya !== null
              ? `${deltaSebelumnya >= 0 ? "+" : ""}${deltaSebelumnya} kemampuan`
              : `${titik.length} periode terbit`}
          </p>
        </div>
      </div>

      <div className="order-1 rounded-card border-2 border-violet/25 bg-gradient-to-b from-lilac-soft/45 to-white p-2.5 sm:order-2 sm:border sm:border-lilac/80 sm:bg-lilac-soft/20 sm:p-4">
        <div className="sm:hidden">
          <PlotSvg
            titik={titik}
            idxAktif={idxAktif}
            onPilih={setPilih}
            gradId={gradMobile}
            opsi={{
              W: 360,
              H: 235,
              kiri: 30,
              kanan: 14,
              atas: 32,
              bawah: 40,
              padX: titik.length <= 1 ? 0 : 28,
              fontNilai: 12,
              fontSumbu: 11,
              tebalGaris: 4,
              radiusTitik: 6.5,
              ringkasLabel: true,
              batasLabel: batasMobile,
            }}
          />
        </div>
        <div className="hidden sm:block">
          <PlotSvg
            titik={titik}
            idxAktif={idxAktif}
            onPilih={setPilih}
            gradId={gradDesktop}
            opsi={{
              W: 680,
              H: 256,
              kiri: 42,
              kanan: 28,
              atas: 34,
              bawah: 44,
              padX: titik.length <= 1 ? 0 : 28,
              fontNilai: 12,
              fontSumbu: 12,
              tebalGaris: 3.5,
              radiusTitik: 5.5,
              ringkasLabel: false,
              batasLabel: batasDesktop,
            }}
          />
        </div>
      </div>

      <div className="order-3 grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4">
        {titik.map((p, i) => {
          const aktif = i === idxAktif;
          const pct = p.total > 0 ? Math.round((p.tercapai / p.total) * 100) : 0;
          return (
            <button
              key={p.periode}
              type="button"
              onClick={() => setPilih(i)}
              className={`cursor-pointer rounded-card border px-3 py-2 text-left transition-colors sm:px-3.5 sm:py-2.5 ${
                aktif
                  ? "border-violet bg-lilac-soft/75"
                  : "border-lilac bg-white hover:border-violet/45 hover:bg-lilac-soft/30"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="truncate text-[11px] font-semibold text-ink sm:text-xs">{p.periode}</span>
                <span className="shrink-0 rounded-full bg-lilac px-1.5 py-0.5 text-[10px] font-semibold text-violet sm:px-2 sm:text-[11px]">
                  {pct}%
                </span>
              </div>
              <p className="mt-1 text-[11px] text-muted sm:text-xs">
                <b className="text-ink">{p.tercapai}</b>/{p.total} <span className="hidden sm:inline">kemampuan</span>
              </p>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-lilac sm:mt-2">
                <div className="h-full rounded-full bg-violet transition-all" style={{ width: `${pct}%` }} />
              </div>
            </button>
          );
        })}
      </div>

      <figcaption className="sr-only" aria-live="polite">
        {t.periode}: {t.tercapai} dari {t.total} kemampuan tercapai ({persenAktif}%)
      </figcaption>
      <table className="sr-only">
        <caption>Kemampuan tercapai per periode</caption>
        <thead>
          <tr>
            <th>Periode</th>
            <th>Tercapai</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {titik.map((p) => (
            <tr key={p.periode}>
              <td>{p.periode}</td>
              <td>{p.tercapai}</td>
              <td>{p.total}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
