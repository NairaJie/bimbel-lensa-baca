import { cacheTag } from "next/cache";
import type { Konten } from "@/lib/konten";
import { getKontenConfig } from "@/lib/kontenStore";

// Isi website untuk halaman publik. Di-cache supaya halaman tetap statis dan cepat,
// dan dibuang (tag "konten") begitu admin menyimpan perubahan.
export async function getKonten(): Promise<Konten> {
  "use cache";
  cacheTag("konten");
  return getKontenConfig();
}
