"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, tombolUtama } from "@/components/BrandMark";
import InputSandi from "@/components/InputSandi";
import { inputLembut } from "@/components/gayaAdmin";
import { linkWaLembaga, pesanKeAdmin } from "@/lib/pesanWa";

// Form masuk untuk staf (/admin) dan orang tua (/masuk). Keduanya memakai username + kata sandi.
export default function AdminLoginForm({ untuk = "staf" }: { untuk?: "staf" | "ortu" }) {
  const ortu = untuk === "ortu";
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [kodeGalat, setKodeGalat] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Masukkan username dan kata sandi terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");
    setKodeGalat("");
    try {
      const res = await fetch(ortu ? "/api/masuk" : "/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; kode?: string; wajibGantiSandi?: boolean };
      if (!res.ok) {
        setError(data.error || "Username atau kata sandi salah.");
        setKodeGalat(data.kode ?? "");
        return;
      }
      if (ortu) {
        router.replace(data.wajibGantiSandi ? "/masuk/ganti-sandi" : "/ortu");
        router.refresh();
      } else {
        router.refresh();
      }
    } catch {
      setError("Gagal terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center">
      <form onSubmit={handleSubmit} className="lapis rounded-card bg-white p-6 [--edge:#bba8f2] sm:p-8">
        <div className="flex items-center gap-2.5 text-violet">
          <Logo className="h-8 w-8" />
          <span className="font-display text-xl font-bold">Lensa Baca · {ortu ? "Orang Tua" : "Staf"}</span>
        </div>

        <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-ink">
          {ortu ? "Masuk Rapot Digital" : "Masuk Dashboard"}
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          {ortu
            ? "Pantau perkembangan belajar Ananda. Username dan kata sandi dikirim admin lewat WhatsApp."
            : "Area khusus admin dan guru Lensa Baca."}
        </p>

        {ortu && (
          <div role="note" className="mt-4 rounded-panel bg-lemon/60 p-3.5 text-sm leading-relaxed text-ink">
            <p className="font-bold">Khusus orang tua siswa Lensa Baca</p>
            <p className="mt-0.5 text-xs text-ink/80">
              Akun dibuat oleh admin saat Ananda mulai belajar, jadi tidak bisa daftar akun sendiri di sini. Belum jadi siswa?{" "}
              <Link href="/daftar" className="font-bold text-violet underline">
                Daftar dulu
              </Link>{" "}
              atau{" "}
              <Link href="/cek-status" className="font-bold text-violet underline">
                cek status pendaftaran
              </Link>
              .
            </p>
          </div>
        )}

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-sm font-bold text-ink">
              Username
            </label>
            <input
              id="login-username"
              name="username"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={ortu ? "Contoh: raka07" : "Masukkan username..."}
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError("");
              }}
              className={inputLembut}
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-bold text-ink">
              Kata sandi
            </label>
            <InputSandi
              id="login-password"
              name="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi..."
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              className={inputLembut}
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-panel bg-pink/60 px-3.5 py-2.5 text-sm font-medium text-[#b4235a]" role="alert">
            <p>{error}</p>
            {ortu && (kodeGalat === "nonaktif" || kodeGalat === "akses_berakhir") && (
              <a
                href={linkWaLembaga(kodeGalat === "akses_berakhir" ? pesanKeAdmin.aksesBerakhir : pesanKeAdmin.lupaSandi)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-block font-bold text-violet underline"
              >
                Hubungi admin lewat WhatsApp
              </a>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`${tombolUtama} mt-6 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {loading ? "Memeriksa..." : "Masuk"}
        </button>

        {ortu && (
          <p className="mt-4 text-center text-sm">
            <a
              href={linkWaLembaga(pesanKeAdmin.lupaSandi)}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-violet underline"
            >
              Lupa username atau kata sandi?
            </a>
          </p>
        )}
      </form>
    </div>
  );
}
