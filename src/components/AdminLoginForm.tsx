"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Logo, tombolUtama } from "@/components/BrandMark";

export default function AdminLoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError("Masukkan nama akun dan kata sandi terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setError(data.error || "Nama akun atau kata sandi salah.");
        return;
      }
      router.refresh();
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
          <span className="font-display text-xl font-bold">Lensa Baca · Admin</span>
        </div>

        <h1 className="mt-5 font-display text-3xl font-bold leading-tight text-ink">Masuk Dashboard Admin</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted">
          Area khusus pengelola untuk memantau dan mengonfirmasi pendaftaran murid baru.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-sm font-bold text-ink">
              Nama akun
            </label>
            <input
              id="admin-username"
              name="username"
              type="text"
              autoComplete="username"
              placeholder="Masukkan nama akun..."
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                if (error) setError("");
              }}
              className="mt-1.5 w-full rounded-panel bg-lilac-soft/80 px-4 py-3 text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-sm font-bold text-ink">
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan password..."
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              className="mt-1.5 w-full rounded-panel bg-lilac-soft/80 px-4 py-3 text-ink placeholder:text-muted/65 focus:bg-white focus:outline-none focus:ring-3 focus:ring-violet/35"
            />
          </div>
        </div>

        {error && (
          <p className="mt-4 rounded-panel bg-pink/60 px-3.5 py-2.5 text-sm font-medium text-[#b4235a]">{error}</p>
        )}

        <button
          type="submit"
          disabled={loading}
          className={`${tombolUtama} mt-6 w-full cursor-pointer disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {loading ? "Memeriksa..." : "Masuk"}
        </button>
      </form>
    </div>
  );
}
