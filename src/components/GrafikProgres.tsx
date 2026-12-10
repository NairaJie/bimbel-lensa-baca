"use client";

import { useState } from "react";
import type { TitikGrafik } from "@/lib/perkembangan";

// Grafik garis "kemampuan tercapai per periode" (UC-M03). Titik bisa disentuh untuk melihat angka.
// Tabel tersembunyi disediakan untuk pembaca layar.
export default function GrafikProgres({ titik }: { titik: TitikGrafik[] }) {
  const [pilih, setPilih] = useState<number>(titik.length - 1);
  if (titik.length === 0) return null;
  const W = 480;
  const H = 240;
  const kiri = 36;
  const kanan = 20;
  const atas = 20;
  const bawah = 44;
  const maks = Math.max(1, ...titik.map((t) => t.total));
  const x = (i: number) => (titik.length === 1 ? (kiri + W - kanan) / 2 : kiri + (i * (W - kiri - kanan)) / (titik.length - 1));
  const y = (v: number) => atas + (H - atas - bawah) * (1 - v / maks);
  const garis = titik.map((t, i) => `${i ? "L" : "M"}${x(i)},${y(t.tercapai)}`).join(" ");
  const area = `${garis} L${x(titik.length - 1)},${y(0)} L${x(0)},${y(0)} Z`;
  const langkah = maks <= 6 ? 1 : Math.ceil(maks / 4);
  const sumbu: number[] = [];
  for (let v = 0; v <= maks; v += langkah) sumbu.push(v);
  if (sumbu[sumbu.length - 1] !== maks) sumbu.push(maks);
  const t = titik[pilih] ?? titik[titik.length - 1];
  const batasLabel = titik.length <= 2 ? 24 : titik.length <= 4 ? 14 : 8;

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-xl" role="img" aria-label="Grafik jumlah kemampuan tercapai per periode">
        {sumbu.map((v) => (
          <g key={v}>
            <line x1={kiri} x2={W - kanan} y1={y(v)} y2={y(v)} stroke="#ece6fd" strokeWidth={1.5} />
            <text x={kiri - 8} y={y(v) + 4} textAnchor="end" fontSize={15} fill="#6f6890">
              {v}
            </text>
          </g>
        ))}
        <path d={area} fill="#6a4be0" opacity={0.1} />
        <path d={garis} fill="none" stroke="#6a4be0" strokeWidth={3.5} strokeLinejoin="round" strokeLinecap="round" />
        {titik.map((p, i) => (
          <g key={p.periode} className="cursor-pointer" onClick={() => setPilih(i)} onMouseEnter={() => setPilih(i)}>
            <circle cx={x(i)} cy={y(p.tercapai)} r={18} fill="transparent" />
            <circle cx={x(i)} cy={y(p.tercapai)} r={i === pilih ? 8 : 6} fill={i === pilih ? "#6a4be0" : "#fff"} stroke="#6a4be0" strokeWidth={3} />
            <text x={x(i)} y={H - bawah + 22} textAnchor="middle" fontSize={15} fontWeight={i === pilih ? 700 : 400} fill="#2b2350">
              {p.periode.length > batasLabel ? `${p.periode.slice(0, batasLabel - 1)}…` : p.periode}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="mt-1 text-center text-sm text-ink" aria-live="polite">
        <b>{t.periode}</b>: {t.tercapai} dari {t.total} kemampuan tercapai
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
