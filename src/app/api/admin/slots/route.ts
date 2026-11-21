import { NextResponse } from "next/server";
import { hariValid, KAPASITAS_MAKS } from "@/lib/hari";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { addNotifikasi } from "@/lib/notifStore";
import { hapusHari, hapusSesi, tambahHari, tambahSesi, ubahSesi, getJadwalConfig, type InputSesi } from "@/lib/slotStore";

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

function cekSesi(r: Record<string, unknown>, hariAda: string[]): Cek {
  const hari = typeof r.hari === "string" ? r.hari : "";
  const mulai = normalJam(r.mulai);
  const selesai = normalJam(r.selesai);
  const kelas = teks(r.kelas, 2, 60);
  const usia = teks(r.usia, 2, 30);
  const kapasitas = Number(r.kapasitas);
  const terisi = Number(r.terisi);

  if (!hariValid(hari) || !hariAda.includes(hari)) return { ok: false, error: "Hari tidak valid." };
  if (!mulai || !selesai) return { ok: false, error: "Jam mulai dan selesai harus berformat jam, mis. 08.00." };
  if (selesai <= mulai) return { ok: false, error: "Jam selesai harus setelah jam mulai." };
  if (!kelas) return { ok: false, error: "Nama sesi/kelas 2–60 karakter." };
  if (!usia) return { ok: false, error: "Keterangan usia 2–30 karakter." };
  if (!Number.isInteger(kapasitas) || kapasitas < 1 || kapasitas > KAPASITAS_MAKS) {
    return { ok: false, error: `Kapasitas 1–${KAPASITAS_MAKS} murid.` };
  }
  if (!Number.isInteger(terisi) || terisi < 0 || terisi > kapasitas) {
    return { ok: false, error: "Jumlah terisi tidak boleh melebihi kapasitas." };
  }
  return { ok: true, data: { hari, mulai, selesai, kelas, usia, kapasitas, terisi } };
}

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }
  return NextResponse.json({ config: await getJadwalConfig() });
}

// Satu pintu untuk semua perubahan jadwal: { aksi: "tambah_hari" | "hapus_hari" | "tambah_sesi" | "ubah_sesi" | "hapus_sesi", ... }
export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Butuh login admin." }, { status: 401 });
  }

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
      case "tambah_hari": {
        const hari = typeof r.hari === "string" ? r.hari : "";
        if (!hariValid(hari)) return NextResponse.json({ error: "Nama hari tidak valid." }, { status: 400 });
        const salinDari = typeof r.salinDari === "string" ? r.salinDari : undefined;
        const config = await tambahHari(hari, salinDari);
        await addNotifikasi({ jenis: "status", judul: `Hari ditambahkan: ${hari}`, pesan: "Jadwal belajar diperbarui." });
        return NextResponse.json({ config });
      }
      case "hapus_hari": {
        const hari = typeof r.hari === "string" ? r.hari : "";
        const config = await hapusHari(hari);
        await addNotifikasi({ jenis: "dihapus", judul: `Hari dihapus: ${hari}`, pesan: "Semua sesi pada hari itu ikut dihapus." });
        return NextResponse.json({ config });
      }
      case "tambah_sesi": {
        const cek = cekSesi(r, sekarang.hari);
        if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: 400 });
        return NextResponse.json({ config: await tambahSesi(cek.data) }, { status: 201 });
      }
      case "ubah_sesi": {
        const id = typeof r.id === "string" ? r.id : "";
        const cek = cekSesi(r, sekarang.hari);
        if (!id) return NextResponse.json({ error: "ID sesi wajib diisi." }, { status: 400 });
        if (!cek.ok) return NextResponse.json({ error: cek.error }, { status: 400 });
        return NextResponse.json({ config: await ubahSesi(id, cek.data) });
      }
      case "hapus_sesi": {
        const id = typeof r.id === "string" ? r.id : "";
        if (!id) return NextResponse.json({ error: "ID sesi wajib diisi." }, { status: 400 });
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
