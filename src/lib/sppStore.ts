import { randomUUID } from "node:crypto";
import type { SesiStaf } from "@/lib/auth";
import { bacaDokumen, sql, ubahDokumen } from "@/lib/db";
import { sekarangWib } from "@/lib/konsultasi";
import { getKontenConfig } from "@/lib/kontenStore";
import { catatLog } from "@/lib/logStore";
import { cariSesiDiJadwal, bangunJadwal } from "@/lib/slotHelper";
import { getJadwalConfig } from "@/lib/slotStore";
import {
  bulanBerjalan,
  bulanOtomatis,
  bulanWajar,
  deretBulan,
  MAKS_BULAN_REKAP,
  MAKS_BULAN_SEKALIGUS,
  geserBulan,
  jatuhTempoBulan,
  LABEL_METODE,
  METODE,
  type MetodeBayar,
  namaBulan,
  type PengaturanSpp,
  pengaturanBawaan,
  pilihanMulai,
  rentangBulan,
  type Rekening,
  selisihHari,
  type StatusTagihan,
  type Tagihan,
} from "@/lib/spp";
import { jenisGambar, type EkstensiGambar } from "@/lib/uploadGambar";

// Pembayaran SPP (UC-B): hanya pencatatan status, uang tidak lewat sistem.
// - Tagihan dibuat otomatis mulai H-7 sebelum jatuh tempo, saat data SPP pertama kali dibuka (tanpa cron).
// - Orang tua mengirim bukti transfer/QRIS, Master mengecek. Cash dicatat langsung oleh Master.
// - siswaId orang tua selalu dari sesi. Guru tidak punya akses ke data SPP.

export class SppError extends Error {
  status: number;
  constructor(pesan: string, status = 400) {
    super(pesan);
    this.status = status;
  }
}

type Tx = Parameters<Parameters<ReturnType<typeof sql>["begin"]>[1]>[0];
const POLA_UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const KUNCI = "spp";
const KUNCI_QRIS = "spp_qris";

// ---------------------------------------------------------------------------------------------------------------
// Pengaturan
// ---------------------------------------------------------------------------------------------------------------

async function bacaPengaturan(): Promise<PengaturanSpp> {
  return { ...pengaturanBawaan(), ...(await bacaDokumen<PengaturanSpp>(KUNCI)) };
}

function teks(nilai: unknown, maks: number, nama: string, min = 0): string {
  const t = typeof nilai === "string" ? nilai.replace(/\s+/g, " ").trim() : "";
  if (t.length < min) throw new SppError(min === 1 ? `${nama} wajib diisi.` : `${nama} minimal ${min} karakter.`);
  if (t.length > maks) throw new SppError(`${nama} maksimal ${maks} karakter.`);
  return t;
}

function periksaRekening(nilai: unknown): Rekening | null {
  const r = (nilai ?? {}) as Record<string, unknown>;
  const bank = teks(r.bank, 40, "Nama bank");
  const nomor = teks(r.nomor, 30, "Nomor rekening");
  const atasNama = teks(r.atasNama, 60, "Atas nama");
  if (!bank && !nomor && !atasNama) return null;
  if (!bank || !nomor || !atasNama) throw new SppError("Lengkapi nama bank, nomor rekening, dan atas nama, atau kosongkan ketiganya.");
  if (!/^[0-9][0-9 .-]{4,}$/.test(nomor)) throw new SppError("Nomor rekening hanya boleh berisi angka.");
  return { bank, nomor, atasNama };
}

// { tanggal, mulai, rekening }. Tanggal baru hanya berlaku untuk tagihan yang belum dibuat.
export async function simpanPengaturan(sesi: SesiStaf, input: Record<string, unknown>): Promise<void> {
  const tanggal = input.tanggal;
  if (typeof tanggal !== "number" || !Number.isInteger(tanggal) || tanggal < 1 || tanggal > 28) {
    throw new SppError("Tanggal jatuh tempo harus antara 1 dan 28.");
  }
  const rekening = periksaRekening(input.rekening);
  let lama = pengaturanBawaan();
  const baru = await ubahDokumen<PengaturanSpp>(KUNCI, pengaturanBawaan, (p) => {
    lama = { ...pengaturanBawaan(), ...p };
    let mulai = lama.mulai;
    if (!lama.terbitTerakhir && input.mulai !== lama.mulai) {
      if (typeof input.mulai !== "string" || !pilihanMulai(tanggal).includes(input.mulai)) {
        throw new SppError("Pilih bulan pertama yang ditagih.");
      }
      mulai = input.mulai;
    }
    if (!mulai) throw new SppError("Pilih bulan pertama yang ditagih.");
    if (!lama.terbitTerakhir && jatuhTempoBulan(mulai, tanggal) < sekarangWib().tanggal) {
      throw new SppError("Jatuh tempo bulan pertama sudah lewat. Pilih bulan berikutnya.");
    }
    return { ...lama, tanggal, mulai, rekening };
  });
  await catatLog(sesi.akunId, "spp.pengaturan", {
    detail: {
      ...(lama.tanggal !== tanggal || !lama.mulai ? { jatuhTempo: [lama.mulai ? lama.tanggal : null, tanggal] } : {}),
      ...(lama.mulai !== baru.mulai ? { mulaiTagihan: baru.mulai ? namaBulan(baru.mulai) : null } : {}),
      ...(JSON.stringify(lama.rekening) !== JSON.stringify(rekening) ? { rekening: "diubah" } : {}),
    },
  });
}

type DokumenQris = { tipe: EkstensiGambar; isi: string } | Record<string, never>;

export async function simpanQris(sesi: SesiStaf, isi: Buffer | null): Promise<void> {
  let dok: DokumenQris = {};
  if (isi) dok = { tipe: periksaGambar(isi), isi: isi.toString("base64") };
  await sql()`
    insert into app_settings (key, value) values (${KUNCI_QRIS}, ${sql().json(dok as never)})
    on conflict (key) do update set value = excluded.value, diubah_pada = now()`;
  await catatLog(sesi.akunId, "spp.pengaturan", { detail: { qris: isi ? "diganti" : "dihapus" } });
}

export async function ambilQris(): Promise<{ tipe: EkstensiGambar; isi: Buffer } | null> {
  const d = await bacaDokumen<DokumenQris>(KUNCI_QRIS);
  return d && "isi" in d && d.isi ? { tipe: d.tipe, isi: Buffer.from(d.isi, "base64") } : null;
}

async function adaQris(): Promise<boolean> {
  const [r] = await sql()<{ ada: boolean }[]>`select value ? 'isi' as ada from app_settings where key = ${KUNCI_QRIS}`;
  return Boolean(r?.ada);
}

function periksaGambar(isi: Buffer): EkstensiGambar {
  if (isi.length === 0) throw new SppError("Pilih gambarnya dulu.");
  const jenis = jenisGambar(isi);
  if (!jenis) throw new SppError("Gambar harus JPG, PNG, atau WebP.");
  return jenis;
}

// ---------------------------------------------------------------------------------------------------------------
// Pembuatan tagihan
// ---------------------------------------------------------------------------------------------------------------

// Anak aktif ditagih mulai bulan setelah bulan masuknya. Tagihan yang sudah ada tidak disentuh.
async function buatTagihan(tx: Tx | ReturnType<typeof sql>, bulan: string, tanggal: number, sppBiasa: number) {
  const awal = `${bulan}-01`;
  await tx`
    insert into tagihan_spp (siswa_id, bulan, nominal, jatuh_tempo, status, alasan)
    select s.id, ${awal}::date, coalesce(s.spp_khusus, ${sppBiasa}::int), ${jatuhTempoBulan(bulan, tanggal)}::date,
      case when s.spp_khusus = 0 then 'bebas' else 'belum' end, case when s.spp_khusus = 0 then 'Bebas SPP' end
    from siswa s
    where s.status = 'aktif' and s.tanggal_masuk < ${awal}::date
      and not exists (select 1 from tagihan_spp t where t.siswa_id = s.id and t.bulan = ${awal}::date)
    on conflict (siswa_id, bulan) do nothing`;
}

// Dipanggil sebelum membaca tagihan. Bulan yang terlewat (tidak ada yang membuka sistem) ikut dibuat.
// Untuk bulan yang sudah berjalan, anak yang baru aktif hanya disusulkan sebelum jatuh tempo supaya tidak langsung telat.
export async function pastikanTagihan(): Promise<PengaturanSpp> {
  const p = await bacaPengaturan();
  if (!p.mulai) return p;
  const akhir = bulanBerjalan(p.tanggal);
  if (akhir < p.mulai) return p;
  const spp = (await getKontenConfig()).biaya.sppRupiah;
  if (!p.terbitTerakhir || p.terbitTerakhir < akhir) {
    return ubahDokumen<PengaturanSpp>(KUNCI, pengaturanBawaan, async (kini, tx) => {
      const batas = bulanBerjalan(kini.tanggal);
      if (!kini.mulai) return kini;
      let b = kini.terbitTerakhir ? geserBulan(kini.terbitTerakhir, 1) : kini.mulai;
      for (; b <= batas; b = geserBulan(b, 1)) {
        await buatTagihan(tx, b, kini.tanggal, spp);
        kini = { ...kini, terbitTerakhir: b };
      }
      return kini;
    });
  }
  // Jatuh tempo bulan itu diambil dari tagihan yang sudah ada, karena pengaturan tanggal bisa berubah sesudahnya.
  const [t] = await sql()<{ jt: string | null }[]>`select max(jatuh_tempo)::text as jt from tagihan_spp where bulan = ${`${p.terbitTerakhir}-01`}::date`;
  const jt = t?.jt ?? jatuhTempoBulan(p.terbitTerakhir, p.tanggal);
  if (sekarangWib().tanggal <= jt) await buatTagihan(sql(), p.terbitTerakhir, Number(jt.slice(8)), spp);
  return p;
}

// ---------------------------------------------------------------------------------------------------------------
// Pembacaan
// ---------------------------------------------------------------------------------------------------------------

type Baris = {
  id: string;
  siswa_id: string;
  bulan: string;
  nominal: number;
  jatuh_tempo: string;
  status: StatusTagihan;
  metode: MetodeBayar | null;
  dibayar_pada: string | null;
  ada_bukti: boolean;
  alasan: string | null;
  kelompok: string | null;
  versi: number;
};

const KOLOM = `t.id, t.siswa_id, to_char(t.bulan, 'YYYY-MM') as bulan, t.nominal, t.jatuh_tempo::text as jatuh_tempo, t.status, t.metode,
  t.dibayar_pada::text as dibayar_pada, t.bukti is not null as ada_bukti, t.alasan, t.kelompok, t.versi`;

function dariBaris(r: Baris): Tagihan {
  const sisaHari = selisihHari(sekarangWib().tanggal, r.jatuh_tempo);
  return {
    id: r.id,
    bulan: r.bulan,
    nominal: r.nominal,
    jatuhTempo: r.jatuh_tempo,
    status: r.status,
    telat: r.status === "belum" && sisaHari < 0,
    sisaHari,
    metode: r.metode,
    dibayarPada: r.dibayar_pada,
    adaBukti: r.ada_bukti,
    alasan: r.alasan,
    kelompok: r.kelompok,
    versi: r.versi,
  };
}

async function ambilBukti(id: string, siswaId: string | null): Promise<{ tipe: EkstensiGambar; isi: Buffer } | null> {
  const [r] = await sql()<{ bukti: Buffer | null; bukti_tipe: EkstensiGambar }[]>`
    select bukti, bukti_tipe from tagihan_spp where id = ${id} and (${siswaId}::uuid is null or siswa_id = ${siswaId}::uuid)`;
  return r?.bukti ? { tipe: r.bukti_tipe, isi: r.bukti } : null;
}
export const buktiStaf = (id: string) => ambilBukti(id, null);
export const buktiOrtu = (id: string, siswaId: string) => ambilBukti(id, siswaId);

// ---------------------------------------------------------------------------------------------------------------
// Orang tua
// ---------------------------------------------------------------------------------------------------------------

export type DataSppOrtu = {
  berjalan: boolean; // penagihan sudah dijalankan Master
  items: Tagihan[]; // terbaru dulu
  rekening: Rekening | null;
  adaQris: boolean;
  bisaDibayar: { bulan: string; nominal: number }[]; // urut: tagihan yang belum dibayar, lalu bulan depan yang boleh dibayar di muka
};

// Bulan lama yang belum dicatat Master tidak ditawarkan, karena bisa jadi sebenarnya sudah dibayar.
async function bulanBisaDibayar(siswaId: string, p: PengaturanSpp): Promise<{ bulan: string; nominal: number }[]> {
  const ada = await sql()<{ bulan: string; status: StatusTagihan; nominal: number }[]>`
    select to_char(bulan, 'YYYY-MM') as bulan, status, nominal from tagihan_spp where siswa_id = ${siswaId} order by bulan`;
  const hasil = ada.filter((t) => t.status === "belum").map(({ bulan, nominal }) => ({ bulan, nominal }));
  const [s] = await sql()<{ spp_khusus: number | null }[]>`select spp_khusus from siswa where id = ${siswaId} and status = 'aktif'`;
  const nominal = s?.spp_khusus ?? (await getKontenConfig()).biaya.sppRupiah;
  if (s && p.mulai && nominal > 0) {
    const awal = p.terbitTerakhir ? geserBulan(p.terbitTerakhir, 1) : p.mulai;
    for (const bulan of deretBulan(awal, MAKS_BULAN_SEKALIGUS)) if (!ada.some((t) => t.bulan === bulan)) hasil.push({ bulan, nominal });
  }
  return hasil.sort((a, b) => a.bulan.localeCompare(b.bulan));
}

export async function dataSppOrtu(siswaId: string): Promise<DataSppOrtu> {
  const p = await pastikanTagihan();
  const rows = await sql().unsafe<Baris[]>(`select ${KOLOM} from tagihan_spp t where t.siswa_id = $1 order by t.bulan desc limit 120`, [siswaId]);
  return {
    berjalan: Boolean(p.mulai),
    items: rows.map(dariBaris),
    rekening: p.rekening,
    adaQris: await adaQris(),
    bisaDibayar: await bulanBisaDibayar(siswaId, p),
  };
}

// id null = bayar di muka, belum ada tagihan yang dibuka.
// Bukti pembayaran transfer/QRIS. Boleh dikirim ulang selama belum dicek Master.
// bulan: semua bulan yang dibayar dengan bukti ini, termasuk bulan tagihan `id`. Diabaikan saat mengganti bukti.
export async function kirimBukti(
  sesi: { akunId: string; siswaId: string },
  id: string | null,
  input: { metode: unknown; versi: unknown; bulan: string[]; bukti: Buffer },
): Promise<void> {
  const t = id === null ? null : await cariTagihan(id, sesi.siswaId);
  if (t && t.status !== "belum" && t.status !== "menunggu") throw new SppError("Tagihan ini sudah selesai.", 409);
  const { metode } = input;
  if (metode !== "qris" && metode !== "transfer") throw new SppError("Pilih QRIS atau transfer. Pembayaran cash dicatat di bimbel.");
  const p = await pastikanTagihan();
  if (metode === "transfer" ? !p.rekening : !(await adaQris())) throw new SppError("Cara bayar ini belum tersedia. Hubungi Miss Rina ya.", 409);
  const tipe = periksaGambar(input.bukti);
  const hari = sekarangWib().tanggal;
  const bulan = [...new Set(input.bulan.length > 0 ? input.bulan : t ? [t.bulan] : [])].sort();
  let tambahan: { bulan: string; nominal: number }[] = [];
  if (t?.status !== "menunggu") {
    if (bulan.length === 0) throw new SppError("Pilih bulannya dulu.");
    if (bulan.length > MAKS_BULAN_SEKALIGUS) throw new SppError(`Paling banyak ${MAKS_BULAN_SEKALIGUS} bulan sekali bayar.`);
    const boleh = await bulanBisaDibayar(sesi.siswaId, p);
    if ((t && !bulan.includes(t.bulan)) || !bulan.every((b) => boleh.some((x) => x.bulan === b))) {
      throw new SppError("Bulan yang dipilih sudah berubah. Cek lagi ya.", 409);
    }
    tambahan = boleh.filter((x) => x.bulan !== t?.bulan && bulan.includes(x.bulan));
  }
  const kelompok = t?.status === "menunggu" ? t.kelompok : bulan.length > 1 ? randomUUID() : null;
  await sql().begin(async (tx) => {
    if (t) await kunciVersi(tx, t, input.versi);
    for (const x of tambahan) {
      const r = await tx`
        insert into tagihan_spp (siswa_id, bulan, nominal, jatuh_tempo, status, metode, dibayar_pada)
        values (${sesi.siswaId}, ${`${x.bulan}-01`}::date, ${x.nominal}, ${jatuhTempoBulan(x.bulan, p.tanggal)}::date, 'menunggu', ${metode}, ${hari}::date)
        on conflict (siswa_id, bulan) do update set status = 'menunggu', metode = excluded.metode, dibayar_pada = excluded.dibayar_pada
          where tagihan_spp.status = 'belum'`;
      if (r.count === 0) throw new SppError("Bulan yang dipilih sudah berubah. Cek lagi ya.", 409);
    }
    const semua = tambahan.map((x) => `${x.bulan}-01`);
    await tx`
      update tagihan_spp set status = 'menunggu', metode = ${metode}, dibayar_pada = ${hari}::date, alasan = null, bukti = ${input.bukti},
        bukti_tipe = ${tipe}, kelompok = ${kelompok}, versi = versi + 1, diubah_oleh = ${sesi.akunId}, diubah_pada = now()
      where id = ${t?.id ?? null}::uuid or (siswa_id = ${sesi.siswaId} and status = 'menunggu' and (kelompok = ${kelompok} or bulan = any(${semua}::date[])))`;
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Perubahan status
// ---------------------------------------------------------------------------------------------------------------

async function cariTagihan(id: string, siswaId: string | null): Promise<Baris> {
  const [t] = await sql().unsafe<Baris[]>(
    `select ${KOLOM} from tagihan_spp t where t.id = $1 and ($2::uuid is null or t.siswa_id = $2::uuid)`,
    [id, siswaId],
  );
  if (!t) throw new SppError("Tagihan tidak ditemukan.", 404);
  return t;
}

const galatVersi = () => new SppError("Tagihan ini baru saja berubah. Cek lagi datanya.", 409);

// Mengunci baris selama transaksi dan memastikan isinya masih sama dengan yang dilihat pengguna.
async function kunciVersi(tx: Tx, t: Baris, versi: unknown): Promise<void> {
  const [r] = await tx<{ versi: number; status: StatusTagihan }[]>`select versi, status from tagihan_spp where id = ${t.id} for update`;
  if (!r || typeof versi !== "number" || r.versi !== versi || r.status !== t.status) throw galatVersi();
}

type Perubahan = {
  status: StatusTagihan;
  metode?: MetodeBayar | null;
  dibayarPada?: string | null;
  alasan: string | null;
  nominal?: number;
  bukti?: { isi: Buffer; tipe: EkstensiGambar } | "hapus";
  sppKhusus?: { nilai: number | null };
};

// Hanya berhasil bila versinya masih sama dengan yang dilihat pengguna.
async function terapkan(lama: Baris, versi: unknown, akunId: string, p: Perubahan): Promise<void> {
  if (typeof versi !== "number" || versi !== lama.versi) throw galatVersi();
  const bukti = p.bukti && p.bukti !== "hapus" ? p.bukti : null;
  await sql().begin(async (tx) => {
    const r = await tx`
      update tagihan_spp set status = ${p.status}, metode = ${p.metode === undefined ? lama.metode : p.metode},
        dibayar_pada = ${p.dibayarPada === undefined ? lama.dibayar_pada : p.dibayarPada}, alasan = ${p.alasan},
        nominal = ${p.nominal ?? lama.nominal},
        bukti = case when ${p.bukti === undefined} then bukti else ${bukti?.isi ?? null}::bytea end,
        bukti_tipe = case when ${p.bukti === undefined} then bukti_tipe else ${bukti?.tipe ?? null}::text end,
        kelompok = null, versi = versi + 1, diubah_oleh = ${akunId}, diubah_pada = now()
      where id = ${lama.id} and versi = ${lama.versi}`;
    if (r.count === 0) throw galatVersi();
    if (p.sppKhusus) await tx`update siswa set spp_khusus = ${p.sppKhusus.nilai} where id = ${lama.siswa_id}`;
  });
}

function wajibStatus(t: Baris, boleh: StatusTagihan[]) {
  if (!boleh.includes(t.status)) throw new SppError("Aksi ini tidak bisa dilakukan untuk status tagihan sekarang.", 409);
}

function periksaTanggalBayar(nilai: unknown): string {
  const hari = sekarangWib().tanggal;
  if (typeof nilai !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(nilai) || Number.isNaN(Date.parse(nilai)) || new Date(nilai).toISOString().slice(0, 10) !== nilai) {
    throw new SppError("Isi tanggal bayar.");
  }
  if (nilai > hari) throw new SppError("Tanggal bayar tidak boleh setelah hari ini.");
  if (!bulanWajar(nilai.slice(0, 7))) throw new SppError("Tanggal bayar terlalu lama.");
  return nilai;
}

// Catat pembayaran bulan mana saja (UC-B07, B08): bulan lama, bulan ini, atau di muka, untuk satu atau banyak anak.
// { bulan, jumlah, siswaIds, status: "lunas" | "belum", metode, tanggal, nominal }. jumlah = banyaknya bulan berurutan mulai `bulan`.
// nominal per bulan; kosong = nominal tagihan yang sudah ada, atau SPP tiap anak. Semua tersimpan atau tidak sama sekali.
export async function catatManual(sesi: SesiStaf, input: Record<string, unknown>): Promise<string> {
  const p = await pastikanTagihan();
  if (!p.mulai) throw new SppError("Simpan pengaturan SPP dulu.");
  const { bulan, status } = input;
  const jumlah = input.jumlah ?? 1;
  if (typeof jumlah !== "number" || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > MAKS_BULAN_SEKALIGUS) {
    throw new SppError(`Pilih 1 sampai ${MAKS_BULAN_SEKALIGUS} bulan.`);
  }
  if (!bulanWajar(bulan)) throw new SppError("Pilih bulannya dulu.");
  const semua = deretBulan(bulan, jumlah);
  if (!semua.every(bulanWajar)) throw new SppError("Bulannya terlalu jauh.");
  const ids = Array.isArray(input.siswaIds) ? ([...new Set(input.siswaIds)] as string[]) : [];
  if (ids.length === 0 || ids.length > 500 || !ids.every((i) => typeof i === "string" && POLA_UUID.test(i))) throw new SppError("Pilih anaknya dulu.");
  if (status !== "lunas" && status !== "belum") throw new SppError("Pilih sudah bayar atau belum bayar.");
  if (status === "belum" && semua.some((b) => b > sekarangWib().tanggal.slice(0, 7))) {
    throw new SppError("Bulan yang belum berjalan tidak perlu dicatat belum bayar.");
  }
  const metode = status === "lunas" ? METODE.find((m) => m === input.metode) : null;
  if (metode === undefined) throw new SppError("Pilih cara bayar.");
  const dibayarPada = status === "lunas" ? periksaTanggalBayar(input.tanggal) : null;
  const nominal = input.nominal == null ? null : periksaNominal(input.nominal);
  const biasa = (await getKontenConfig()).biaya.sppRupiah;
  const awal = semua.map((b) => `${b}-01`);
  await sql().begin(async (tx) => {
    const anak = await tx<{ id: string; nama_anak: string }[]>`
      select id, nama_anak from siswa where id = any(${ids}::uuid[])
        and (status = 'aktif' or exists (select 1 from tagihan_spp t where t.siswa_id = siswa.id and t.bulan = ${awal[0]}::date and t.status = 'belum'))`;
    if (anak.length !== ids.length) throw new SppError("Ada anak yang sudah tidak aktif. Muat ulang datanya.", 409);
    // Anak yang bebas SPP dicatat Dibebaskan, kecuali nominalnya diisi. Tagihan yang belum dibayar ikut dilunasi.
    const hasil = await tx<{ siswa_id: string; bulan: string }[]>`
      with a as materialized (
        select s.id, coalesce(${nominal}::int, s.spp_khusus, ${biasa}::int) as n,
          case when ${jumlah}::int > 1 and ${status}::text = 'lunas' then gen_random_uuid() end as k
        from siswa s where s.id = any(${ids}::uuid[]))
      insert into tagihan_spp as t (siswa_id, bulan, nominal, jatuh_tempo, status, metode, dibayar_pada, alasan, kelompok, diubah_oleh)
      select a.id, b.awal, a.n, b.awal + ${p.tanggal - 1}::int,
        case when a.n = 0 then 'bebas' else ${status}::text end, case when a.n > 0 then ${metode}::text end,
        case when a.n > 0 then ${dibayarPada}::date end, case when a.n = 0 then 'Bebas SPP' end, case when a.n > 0 then a.k end, ${sesi.akunId}::uuid
      from a cross join unnest(${awal}::date[]) as b(awal)
      order by a.id, b.awal
      on conflict (siswa_id, bulan) do update set status = excluded.status, metode = excluded.metode, dibayar_pada = excluded.dibayar_pada,
        nominal = coalesce(${nominal}::int, t.nominal), alasan = null, kelompok = excluded.kelompok, versi = t.versi + 1,
        diubah_oleh = excluded.diubah_oleh, diubah_pada = now()
        where t.status = 'belum' and excluded.status = 'lunas'
      returning siswa_id, to_char(bulan, 'YYYY-MM') as bulan`;
    for (const a of anak) {
      const b = semua.find((x) => !hasil.some((h) => h.siswa_id === a.id && h.bulan === x));
      if (b) throw new SppError(`SPP ${a.nama_anak} bulan ${namaBulan(b)} sudah dicatat. Pilih bulan atau anak lain.`, 409);
    }
  });
  await catatLog(sesi.akunId, "spp.catat", {
    ...(ids.length === 1 ? { objek: "siswa", objekId: ids[0] } : {}),
    detail: {
      bulan: rentangBulan(semua),
      jumlah: ids.length,
      status: status === "lunas" ? "Lunas" : "Belum bayar",
      ...(metode ? { metode: LABEL_METODE[metode], tanggal: dibayarPada } : {}),
      ...(nominal ? { nominal } : {}),
    },
  });
  return bulan;
}

function periksaNominal(n: unknown): number {
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1_000 || n > 10_000_000) {
    throw new SppError("Nominal harus antara Rp 1.000 dan Rp 10.000.000.");
  }
  return n;
}

// aksi: terima | tolak (alasan) | lunas (metode, tanggal) | batal (alasan) | bebas (alasan, seterusnya) | nominal (nominal, seterusnya) | ingatkan | hapus (hanya catatan manual)
export async function ubahTagihan(sesi: SesiStaf, id: string, input: Record<string, unknown>): Promise<string> {
  const t = await cariTagihan(id, null);
  const log = (aksi: string, detail: Record<string, unknown> = {}) =>
    catatLog(sesi.akunId, `spp.${aksi}`, { objek: "siswa", objekId: t.siswa_id, detail: { bulan: namaBulan(t.bulan), ...detail } });
  switch (input.aksi) {
    // Satu bukti untuk beberapa bulan diterima atau ditolak sekaligus.
    case "terima": {
      wajibStatus(t, ["menunggu"]);
      const r = await sql().begin(async (tx) => {
        await kunciVersi(tx, t, input.versi);
        return tx<{ bulan: string; nominal: number }[]>`
          update tagihan_spp set status = 'lunas', alasan = null, versi = versi + 1, diubah_oleh = ${sesi.akunId}, diubah_pada = now()
          where id = ${t.id} or (kelompok = ${t.kelompok} and status = 'menunggu') returning to_char(bulan, 'YYYY-MM') as bulan, nominal`;
      });
      await log("lunas", { bulan: rentangBulan(r.map((x) => x.bulan)), nominal: r.reduce((n, x) => n + x.nominal, 0), metode: LABEL_METODE[t.metode!] });
      break;
    }
    case "tolak": {
      wajibStatus(t, ["menunggu"]);
      const alasan = teks(input.alasan, 200, "Alasan", 5);
      const p = await bacaPengaturan();
      await sql().begin(async (tx) => {
        await kunciVersi(tx, t, input.versi);
        // Bulan depan yang dibayar di muka belum waktunya ditagih, jadi catatannya dihapus lagi.
        if (t.kelompok) {
          const batas = `${p.terbitTerakhir ?? sekarangWib().tanggal.slice(0, 7)}-01`;
          await tx`delete from tagihan_spp where kelompok = ${t.kelompok} and status = 'menunggu' and bulan > ${batas}::date
            and exists (select 1 from tagihan_spp x where x.kelompok = ${t.kelompok} and x.bulan <= ${batas}::date)`;
        }
        await tx`
          update tagihan_spp set status = 'belum', metode = null, dibayar_pada = null, bukti = null, bukti_tipe = null, kelompok = null,
            alasan = ${alasan}, versi = versi + 1, diubah_oleh = ${sesi.akunId}, diubah_pada = now()
          where id = ${t.id} or (kelompok = ${t.kelompok} and status = 'menunggu')`;
      });
      await log("tolak", { alasan });
      break;
    }
    case "lunas": {
      wajibStatus(t, ["belum"]);
      const metode = METODE.find((m) => m === input.metode);
      if (!metode) throw new SppError("Pilih cara bayar.");
      const dibayarPada = periksaTanggalBayar(input.tanggal);
      await terapkan(t, input.versi, sesi.akunId, { status: "lunas", metode, dibayarPada, alasan: null });
      await log("lunas", { nominal: t.nominal, metode: LABEL_METODE[metode], tanggal: dibayarPada });
      break;
    }
    case "batal": {
      wajibStatus(t, ["lunas", "bebas"]);
      const alasan = teks(input.alasan, 200, "Alasan", 5);
      if (t.nominal === 0) throw new SppError("Anak ini bebas SPP. Atur dulu nominalnya.", 409);
      await terapkan(t, input.versi, sesi.akunId, { status: "belum", metode: null, dibayarPada: null, alasan, bukti: "hapus" });
      await log("batal", { alasan });
      break;
    }
    case "bebas": {
      wajibStatus(t, ["belum"]);
      const alasan = teks(input.alasan, 200, "Alasan", 5);
      const seterusnya = input.seterusnya === true;
      await terapkan(t, input.versi, sesi.akunId, { status: "bebas", alasan, sppKhusus: seterusnya ? { nilai: 0 } : undefined });
      await log("bebas", { alasan, seterusnya });
      break;
    }
    case "nominal": {
      wajibStatus(t, ["belum", "bebas"]);
      const n = periksaNominal(input.nominal);
      const seterusnya = input.seterusnya === true;
      const biasa = (await getKontenConfig()).biaya.sppRupiah;
      await terapkan(t, input.versi, sesi.akunId, {
        status: "belum",
        nominal: n,
        alasan: t.status === "bebas" ? null : t.alasan,
        sppKhusus: seterusnya ? { nilai: n === biasa ? null : n } : undefined,
      });
      await log("nominal", { nominal: [t.nominal, n], seterusnya });
      break;
    }
    case "hapus": {
      // Salah catat di bulan lama: kembali jadi "belum dicatat", tidak jadi tunggakan. Bukti dari orang tua tidak ikut dihapus.
      wajibStatus(t, ["belum", "lunas", "bebas"]);
      if (t.ada_bukti || bulanOtomatis(await bacaPengaturan(), t.bulan)) throw new SppError("Catatan ini tidak bisa dihapus.", 409);
      const h = await sql()`delete from tagihan_spp where id = ${t.id} and versi = ${typeof input.versi === "number" ? input.versi : -1}`;
      if (h.count === 0) throw galatVersi();
      await log("hapus", { nominal: t.nominal });
      break;
    }
    case "ingatkan":
      wajibStatus(t, ["belum"]);
      await sql()`update tagihan_spp set diingatkan_pada = now() where id = ${t.id}`;
      await log("ingatkan");
      break;
    default:
      throw new SppError("Aksi tidak dikenal.");
  }
  return t.bulan;
}

// ---------------------------------------------------------------------------------------------------------------
// Master
// ---------------------------------------------------------------------------------------------------------------

export type TagihanStaf = Tagihan & {
  siswaId: string;
  namaAnak: string;
  namaOrtu: string | null;
  noHp: string | null;
  sesi: string;
  aktif: boolean;
  sppKhusus: number | null;
  sppAnak: number;
  diingatkanPada: string | null;
  tunggakanLain: { bulan: string; nominal: number }[]; // bulan sebelumnya yang belum dibayar
  sekaligus: { bulan: string; nominal: number }[]; // semua bulan dalam pembayaran yang sama, termasuk bulan ini; kosong bila sendiri
};
export type BulanSpp = { bulan: string; belum: number; menunggu: number; tercatat: number }; // tercatat: anak aktif yang punya catatan
// nominal: untuk bulan itu. sppAnak: SPP per bulan anak itu sekarang.
export type BelumDicatat = { siswaId: string; namaAnak: string; sesi: string; nominal: number; sppAnak: number };
export type DataSppStaf = {
  pengaturan: PengaturanSpp;
  adaQris: boolean;
  sppBiasa: number;
  bulan: string | null; // bulan yang ditampilkan
  daftarBulan: BulanSpp[]; // hanya bulan yang ada isinya
  anakAktif: number;
  perluDicek: { bulan: string; jumlah: number }[]; // bukti yang menunggu, dihitung di bulan paling awal tiap pembayaran
  otomatis: boolean; // tagihan bulan ini dibuat sistem
  items: TagihanStaf[];
  belumDicatat: BelumDicatat[]; // anak aktif yang belum punya catatan di bulan ini
};

export async function dataSppStaf(bulanDiminta?: string | null): Promise<DataSppStaf> {
  const pengaturan = await pastikanTagihan();
  const q = sql();
  const daftarBulan = await q<BulanSpp[]>`
    select to_char(t.bulan, 'YYYY-MM') as bulan, count(*) filter (where t.status = 'belum')::int as belum,
      count(*) filter (where t.status = 'menunggu')::int as menunggu, count(*) filter (where s.status = 'aktif')::int as tercatat
    from tagihan_spp t join siswa s on s.id = t.siswa_id group by 1 order by 1`;
  const [{ n: anakAktif }] = await q<{ n: number }[]>`select count(*)::int as n from siswa where status = 'aktif'`;
  const perluDicek = await q<{ bulan: string; jumlah: number }[]>`
    select to_char(b, 'YYYY-MM') as bulan, count(*)::int as jumlah from (
      select min(bulan) as b from tagihan_spp where status = 'menunggu' group by coalesce(kelompok, id)) x group by 1 order by 1`;
  const bulan = !pengaturan.mulai ? null : bulanWajar(bulanDiminta) ? bulanDiminta : (pengaturan.terbitTerakhir ?? sekarangWib().tanggal.slice(0, 7));
  const sppBiasa = (await getKontenConfig()).biaya.sppRupiah;
  let items: TagihanStaf[] = [];
  let belumDicatat: BelumDicatat[] = [];
  if (bulan) {
    const rows = await q.unsafe<
      (Baris & { nama_anak: string; nama_ortu: string | null; no_hp: string | null; sesi_id: string; status_siswa: string; spp_khusus: number | null; diingatkan_pada: Date | null })[]
    >(
      `select ${KOLOM}, s.nama_anak, s.nama_ortu, s.no_hp, s.sesi_id, s.status as status_siswa, s.spp_khusus, t.diingatkan_pada
       from tagihan_spp t join siswa s on s.id = t.siswa_id where t.bulan = $1::date order by lower(s.nama_anak), t.id`,
      [`${bulan}-01`],
    );
    const lain = await q<{ siswa_id: string; bulan: string; nominal: number }[]>`
      select siswa_id, to_char(bulan, 'YYYY-MM') as bulan, nominal from tagihan_spp
      where status = 'belum' and bulan < ${`${bulan}-01`}::date order by bulan`;
    const sekaligus = await q<{ kelompok: string; bulan: string; nominal: number }[]>`
      select kelompok, to_char(bulan, 'YYYY-MM') as bulan, nominal from tagihan_spp
      where kelompok in (select kelompok from tagihan_spp where bulan = ${`${bulan}-01`}::date) order by bulan`;
    const jadwal = bangunJadwal(await getJadwalConfig()).jadwal;
    const namaSesi = (id: string) => {
      const sesi = cariSesiDiJadwal(jadwal, id);
      return sesi ? `${sesi.pengajar} · ${sesi.mulai}` : "";
    };
    const belum = await q<{ id: string; nama_anak: string; sesi_id: string; nominal: number }[]>`
      select s.id, s.nama_anak, s.sesi_id, coalesce(s.spp_khusus, ${sppBiasa}::int) as nominal from siswa s
      where s.status = 'aktif' and not exists (select 1 from tagihan_spp t where t.siswa_id = s.id and t.bulan = ${`${bulan}-01`}::date)
      order by lower(s.nama_anak), s.id`;
    belumDicatat = belum.map((s) => ({ siswaId: s.id, namaAnak: s.nama_anak, sesi: namaSesi(s.sesi_id), nominal: s.nominal, sppAnak: s.nominal }));
    items = rows.map((r) => {
      return {
        ...dariBaris(r),
        siswaId: r.siswa_id,
        namaAnak: r.nama_anak,
        namaOrtu: r.nama_ortu,
        noHp: r.no_hp,
        sesi: namaSesi(r.sesi_id),
        aktif: r.status_siswa === "aktif",
        sppKhusus: r.spp_khusus,
        sppAnak: r.spp_khusus ?? sppBiasa,
        diingatkanPada: r.diingatkan_pada ? new Date(r.diingatkan_pada).toISOString() : null,
        tunggakanLain: lain.filter((l) => l.siswa_id === r.siswa_id).map(({ bulan, nominal }) => ({ bulan, nominal })),
        sekaligus: r.kelompok ? sekaligus.filter((x) => x.kelompok === r.kelompok).map(({ bulan, nominal }) => ({ bulan, nominal })) : [],
      };
    });
  }
  return { pengaturan, adaQris: await adaQris(), sppBiasa, bulan,
    daftarBulan: [...daftarBulan],
    anakAktif,
    perluDicek: [...perluDicek],
    otomatis: bulan !== null && bulanOtomatis(pengaturan, bulan),
    items,
    belumDicatat,
  };
}

// Jumlah bukti yang perlu dicek, untuk angka di menu dan Ringkasan. Guru selalu 0.
export async function hitungSppMenunggu(sesi: SesiStaf): Promise<number> {
  if (sesi.peran !== "admin") return 0;
  const [r] = await sql()<{ n: number }[]>`select count(distinct coalesce(kelompok, id))::int as n from tagihan_spp where status = 'menunggu'`;
  return r.n;
}

// ---------------------------------------------------------------------------------------------------------------
// Rekap (UC-B09)
// ---------------------------------------------------------------------------------------------------------------

export type SelRekap = { status: StatusTagihan; telat: boolean; nominal: number };
export type AnakRekap = { siswaId: string; namaAnak: string; namaOrtu: string | null; sesi: string; aktif: boolean; sppAnak: number; bulan: Record<string, SelRekap> };
export type DataRekapSpp = { dari: string; sampai: string; anak: AnakRekap[] };

// Semua anak aktif, ditambah anak tidak aktif yang punya catatan di rentang ini. Bulan tanpa catatan tidak ada di `bulan`.
export async function rekapSpp(dari: unknown, sampai: unknown): Promise<DataRekapSpp> {
  if (!bulanWajar(dari) || !bulanWajar(sampai) || dari > sampai) throw new SppError("Pilih rentang bulannya dulu.");
  if (geserBulan(dari, MAKS_BULAN_REKAP - 1) < sampai) throw new SppError(`Rentang paling panjang ${MAKS_BULAN_REKAP} bulan.`);
  await pastikanTagihan();
  const biasa = (await getKontenConfig()).biaya.sppRupiah;
  const tagihan = await sql()<{ siswa_id: string; bulan: string; status: StatusTagihan; telat: boolean; nominal: number }[]>`
    select siswa_id, to_char(bulan, 'YYYY-MM') as bulan, status, nominal, status = 'belum' and jatuh_tempo < ${sekarangWib().tanggal}::date as telat
    from tagihan_spp where bulan between ${`${dari}-01`}::date and ${`${sampai}-01`}::date`;
  const perAnak = new Map<string, Record<string, SelRekap>>();
  for (const t of tagihan) {
    const isi = perAnak.get(t.siswa_id) ?? {};
    isi[t.bulan] = { status: t.status, telat: t.telat, nominal: t.nominal };
    perAnak.set(t.siswa_id, isi);
  }
  const siswa = await sql()<{ id: string; nama_anak: string; nama_ortu: string | null; sesi_id: string; status: string; spp: number }[]>`
    select id, nama_anak, nama_ortu, sesi_id, status, coalesce(spp_khusus, ${biasa}::int) as spp from siswa
    where status = 'aktif' or id = any(${[...perAnak.keys()]}::uuid[]) order by lower(nama_anak), id`;
  const jadwal = bangunJadwal(await getJadwalConfig()).jadwal;
  return {
    dari,
    sampai,
    anak: siswa.map((s) => {
      const sesi = cariSesiDiJadwal(jadwal, s.sesi_id);
      return {
        siswaId: s.id,
        namaAnak: s.nama_anak,
        namaOrtu: s.nama_ortu,
        sesi: sesi ? `${sesi.pengajar} · ${sesi.mulai}` : "",
        aktif: s.status === "aktif",
        sppAnak: s.spp,
        bulan: perAnak.get(s.id) ?? {},
      };
    }),
  };
}

export type RingkasSpp = { bulan: string; terkumpul: number; ditagih: number; lunas: number; telat: number; belumDicatat: number } | null;

export async function ringkasSppBulanIni(sesi: SesiStaf): Promise<RingkasSpp> {
  if (sesi.peran !== "admin") return null;
  const d = await dataSppStaf(null);
  if (!d.bulan) return null; // Pengaturan SPP belum disimpan
  const lunas = d.items.filter((t) => t.status === "lunas");
  const ditagih = [...d.items.filter((t) => t.status !== "bebas"), ...(d.otomatis ? [] : d.belumDicatat)];
  const jumlah = (xs: { nominal: number }[]) => xs.reduce((n, x) => n + x.nominal, 0);
  return {
    bulan: d.bulan,
    terkumpul: jumlah(lunas),
    ditagih: jumlah(ditagih),
    lunas: lunas.length,
    telat: d.items.filter((t) => t.telat).length,
    belumDicatat: d.otomatis ? 0 : d.belumDicatat.length,
  };
}
