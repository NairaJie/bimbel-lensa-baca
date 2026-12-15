import Link from "next/link";

interface LumaErrorCardProps {
  lencana: string;
  judul: string;
  pesan?: string;
  onCobaLagi?: () => void;
}

export default function LumaErrorCard({ lencana, judul, pesan, onCobaLagi }: LumaErrorCardProps) {
  return (
    <main className="flex min-h-dvh flex-1 items-center justify-center bg-paper px-4 py-12">
      <div className="relative w-full max-w-xl p-4 text-center sm:p-6">
        <p className="text-xs font-bold text-violet sm:text-sm">
          {lencana}
        </p>

        <h1 className="mt-2 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
          {judul}
        </h1>

        {pesan && (
          <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">{pesan}</p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onCobaLagi && (
            <button
              type="button"
              onClick={onCobaLagi}
              className="chunky cursor-pointer rounded-full bg-violet px-6 py-2.5 text-sm font-bold text-white [--edge:#3b2594] hover:bg-violet-dark"
            >
              Coba Lagi
            </button>
          )}
          <Link
            href="/"
            className="chunky rounded-full bg-lemon px-6 py-2.5 text-sm font-bold text-ink [--edge:#cfa91c] hover:bg-pink"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </main>
  );
}
