"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TombolKeluarOrtu() {
  const router = useRouter();
  const [sibuk, setSibuk] = useState(false);
  return (
    <button
      type="button"
      disabled={sibuk}
      onClick={async () => {
        setSibuk(true);
        await fetch("/api/masuk/keluar", { method: "POST" }).catch(() => undefined);
        router.replace("/masuk");
        router.refresh();
      }}
      className="cursor-pointer rounded-full bg-pink px-4 py-2 text-sm font-bold text-ink hover:bg-lemon disabled:opacity-60"
    >
      {sibuk ? "Keluar..." : "Keluar"}
    </button>
  );
}
