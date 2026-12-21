import { NextResponse } from "next/server";
import { KAPASITAS_MAKS } from "@/lib/hari";
import { hitungSiswaPerSesi } from "@/lib/siswaStore";
import { PERAN_ADMIN, PERAN_STAF, wajibStaf } from "@/lib/auth";
import { addNotifikasi } from "@/lib/notifStore";
import {
  gantiNamaPengajar,
  getJadwalConfig,
  hapusPengajar,
  hapusSesi,
  type InputSesi,
  tambahPengajar,
  tambahSesi,
  ubahSesi,
} from "@/lib/slotStore";

// Jam diterima sebagai "8.00", "08:00", atau "08.00" lalu disimpan sebagai "08.00".
function normalJam(nilai: unknown): string | null {
  if (typeof nilai !== "string") return null;
  const m = nilai.trim().match(/^(\d{1,2})[.:](\d{2})$/);
  if (!m) return null;
  const jam = Number(m[1]);
  const menit = Number(m[2]);
  if (jam > 23 || menit > 59) return null;
  return `${String(jam).padStart(2, "0")}.${m[2]}`;
}

function teks(nilai: unknown, min: number, maks: number): string | null {
  if (typeof nilai !== "string") return null;
  const t = nilai.replace(/\s+/g, " ").trim();
  return t.length >= min && t.length <= maks ? t : null;
}

type Cek = { ok: true; data: InputSesi } | { ok: false; error: string };

function cekSesi(r: Record<string, unknown>, pengajarAda: string[]): Cek {
  const pengajar = typeof r.pengajar === "string" ? r.pengajar : "";
  const mulai = normalJam(r.mulai);
  const selesai = normalJam(r.selesai);
  const kelas = teks(r.kelas, 2, 60);
  const usia = teks(r.usia, 2, 30);
  const kapasitas = Number(r.kapasitas);
  const tutup = r.tutup === true;

  if (!pengajar || !pengajarAda.includes(pengajar)) return { ok: false, error: "Pengajar tidak valid." };
  if (!mulai || !selesai) return { ok: false, error: "Jam mulai dan selesai harus berformat jam, mis. 08.00." };
  if (selesai <= mulai) return { ok: false, error: "Jam selesai harus setelah jam mulai." };
  if (!kelas) return { ok: false, error: "Nama sesi/kelas 2–60 karakter." };
  if (!usia) return { ok: false, error: "Keterangan usia 2–30 karakter." };
  if (!Number.isInteger(kapasitas) || kapasitas < 1 || kapasitas > KAPASITAS_MAKS) {
    return { ok: false, error: `Kapasitas 1–${KAPASITAS_MAKS} murid.` };
  }
  // `terisi` tidak lagi diterima dari admin (UC-U04): angka slot dihitung dari Data Siswa. Disimpan 0 untuk dokumen lama.
  return { ok: true, data: { pengajar, mulai, selesai, kelas, usia, kapasitas, terisi: 0, tutup } };
}

export async function GET() {
  const cek = await wajibStaf(PERAN_STAF);
  if (!cek.ok) return cek.res;
  return NextResponse.json({ config: await getJadwalConfig() });
}

// Satu pintu untuk semua perubahan jadwal:
// { aksi: "tambah_pengajar" | "ganti_nama_pengajar" | "hapus_pengajar" | "tambah_sesi" | "ubah_sesi" | "hapus_sesi", ... }
export async function POST(request: Request) {
  const cek = await wajibStaf(PERAN_ADMIN);
  if (!cek.ok) return cek.res;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Format data tidak valid." }, { status: 400 });
  }
  const r = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;

  try {
    const sekarang = await getJadwalConfig();

    switch (r.aksi) {
      case "tambah_pengajar": {
        const pengajar = typeof r.pengajar === "string" ? r.pengajar : "";
        const salinDari = typeof r.salinDari === "string" ? r.salinDari : undefined;
        const config = await tambahPengajar(pengajar, salinDari);
        await addNotifikasi({
          jenis: "status",
          judul: `Pengajar ditambahkan: ${pengajar.trim()}`,
          pesan: "Jadwal pengajar & slot sesi diperbarui.",
        });
        return NextResponse.json({ config });
      }
      case "ganti_nama_pengajar": {
        const lama = typeof r.pengajar === "string" ? r.pengajar : "";
        const baru = typeof r.namaBaru === "string" ? r.namaBaru : "";
        const config = await gantiNamaPengajar(lama, baru);
        await addNotifikasi({
          jenis: "status",
          judul: `Nama pengajar diganti: ${lama} → ${baru.replace(/\s+/g, " ").trim()}`,
          pesan: "Sesi, akun guru, dan konsultasi ikut memakai nama baru.",
        });
        return NextResponse.json({ config });
      }
      case "hapus_pengajar": {
        const pengajar = typeof r.pengajar === "string" ? r.pengajar : "";
        const perSesi = await hitungSiswaPerSesi().catch(() => ({}) as Record<string, number>);
        const anak = sekarang.sesi.filter((s) => s.pengajar === pengajar).reduce((n, s) => n + (perSesi[s.id] ?? 0), 0);
        if (anak > 0) {
          return NextResponse.json(
            { error: `${pengajar} masih punya ${anak} anak di Data Siswa. Pindahkan atau hapus anaknya dulu.` },
            { status: 409 },
          );
        }
        const config = await hapusPengajar(pengajar);
        await addNotifikasi({
          jenis: "dihapus",
          judul: `Pengajar dihapus dari jadwal: ${pengajar}`,
          pesan: "Semua sesi pengajar tersebut ikut dihapus.",
        });
        return NextResponse.json({ config });
      }
      case "tambah_sesi": {
        const cek = cekSesi(r, sekarang.pengajar);
        if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: 400 });
        return NextResponse.json({ config: await tambahSesi(cek.data) }, { status: 201 });
      }
      case "ubah_sesi": {
        const id = typeof r.id === "string" ? r.id : "";
        const cek = cekSesi(r, sekarang.pengajar);
        if (!id) return NextResponse.json({ error: "ID sesi wajib diisi." }, { status: 400 });
        if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: 400 });
        const anak = (await hitungSiswaPerSesi().catch(() => ({}) as Record<string, number>))[id] ?? 0;
        if (cek.data.kapasitas < anak) {
          return NextResponse.json(
            { error: `Sesi ini berisi ${anak} anak. Kapasitas tidak bisa lebih kecil dari itu.` },
            { status: 409 },
          );
        }
        return NextResponse.json({ config: await ubahSesi(id, cek.data) });
      }
      case "hapus_sesi": {
        const id = typeof r.id === "string" ? r.id : "";
        if (!id) return NextResponse.json({ error: "ID sesi wajib diisi." }, { status: 400 });
        const anak = (await hitungSiswaPerSesi().catch(() => ({}) as Record<string, number>))[id] ?? 0;
        if (anak > 0) {
          return NextResponse.json(
            { error: `Sesi ini masih berisi ${anak} anak di Data Siswa. Pindahkan atau hapus anaknya dulu.` },
            { status: 409 },
          );
        }
        return NextResponse.json({ config: await hapusSesi(id) });
      }
      default:
        return NextResponse.json({ error: "Aksi tidak dikenal." }, { status: 400 });
    }
  } catch (e) {
    const pesan = e instanceof Error ? e.message : "Gagal menyimpan jadwal.";
    return NextResponse.json({ error: pesan }, { status: 400 });
  }
}
