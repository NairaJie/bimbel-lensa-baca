"use client";

import { type InputHTMLAttributes, useState } from "react";
import { inputLembut } from "@/components/gayaAdmin";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  jarakAtas?: string;
};

// Input kata sandi dengan tombol ikon mata untuk menampilkan/menyembunyikan ketikan.
export default function InputSandi({ className, jarakAtas = "mt-1.5", ...props }: Props) {
  const [lihat, setLihat] = useState(false);
  const gayaDasar = (className ?? inputLembut).replace(/\bmt-\S+\b/, "").trim();

  return (
    <div className={`relative ${jarakAtas}`}>
      <input
        {...props}
        type={lihat ? "text" : "password"}
        className={`${gayaDasar} mt-0 pr-11`}
      />
      <button
        type="button"
        onClick={() => setLihat((v) => !v)}
        aria-label={lihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        aria-pressed={lihat}
        title={lihat ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
        className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-r-panel text-muted transition-colors hover:text-violet focus-visible:outline-offset-[-3px]"
      >
        {lihat ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20C5.48 20 2 12 2 12a18.5 18.5 0 0 1 5.06-6.94" />
            <path d="M9.9 4.24A10.7 10.7 0 0 1 12 4c6.52 0 10 8 10 8a18.6 18.6 0 0 1-2.16 3.19" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <path d="M2 2l20 20" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M2 12s3.5-8 10-8 10 8 10 8-3.5 8-10 8-10-8-10-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
