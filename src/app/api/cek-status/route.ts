import { NextResponse } from "next/server";
import { getPendaftarByKode } from "@/lib/pendaftarStore";
import { batasiLaju, kunciKlien } from "@/lib/rateLimit";

const BATAS_UKURAN_BODY = 512;
const MAKS_CEK_PER_10_MENIT = 15;
const POLA_KODE = /^[A-Z0-9]{8}$/;

// Hanya menampilkan huruf awal tiap kata supaya privasi anak tetap terjaga.
function samarkanNama(nama: string): string {
  return nama
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((kata) => `${kata.slice(0, 1)}${"*".repeat(Math.max(2, Math.min(5, kata.length - 1)))}`)
    .join(" ");
}

export async function POST(request: Request) {
  const teks = await request.text().catch(() => "");
  if (teks.length === 0 || teks.length > BATAS_UKURAN_BODY) {
    return NextResponse.json({ error: "Permintaan cek status tidak valid." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(teks);
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  if (typeof body !== "object" || body === null) {
    return NextResponse.json({ error: "Permintaan cek status tidak valid." }, { status: 400 });
  }

  const klien = kunciKlien(request);
  const limit = await batasiLaju("cek-status", klien, MAKS_CEK_PER_10_MENIT, 10 * 60);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan cek status. Coba lagi beberapa menit lagi." },
      { status: 429, headers: { "Retry-After": String(limit.tungguDetik) } },
    );
  }

  const rawKode = (body as Record<string, unknown>).kode;
  const kode = typeof rawKode === "string" ? rawKode.trim().toUpperCase().replace(/[^A-Z0-9]/g, "") : "";
  if (!POLA_KODE.test(kode)) {
    return NextResponse.json(
      { error: "Kode pendaftaran harus terdiri dari 8 huruf atau angka (contoh: K7M3P9X2)." },
      { status: 400 },
    );
  }

  try {
    const data = await getPendaftarByKode(kode);
    if (!data) {
      return NextResponse.json(
        { error: "Kode pendaftaran tidak ditemukan. Periksa kembali kode 8 karakter yang Anda terima saat mendaftar." },
        { status: 404 },
      );
    }

    // Jangan mengembalikan data pribadi anak (alamat, no HP, tanggal lahir, nama orang tua).
    return NextResponse.json({
      kode: data.kode,
      namaSamaran: samarkanNama(data.namaAnak),
      status: data.status,
      sesiLabel: data.sesiLabel,
      pesanOrtu: data.pesanOrtu ?? null, // catatanAdmin bersifat internal, jangan dikirim
      dibuatPada: data.dibuatPada,
      diubahPada: data.diubahPada ?? null,
    });
  } catch (e) {
    console.error("Gagal mengecek status pendaftaran:", e instanceof Error ? e.message : "galat tidak dikenal");
    return NextResponse.json(
      { error: "Layanan cek status sedang bermasalah. Mohon coba lagi sebentar lagi." },
      { status: 503 },
    );
  }
}
