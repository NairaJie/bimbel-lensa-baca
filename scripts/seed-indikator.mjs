// Mengisi 12 indikator awal dari Miss Rina (RAPOT_SPEC bagian 4). Hanya mengisi bila tabel indikator masih kosong.
// Pakai: npm run db:seed-indikator
import { bukaDb } from "./_db.mjs";

const INDIKATOR = [
  ["Memegang pensil", "Menulis garis tegak, datar, miring, lengkung, zigzag, dan gelombang", "Menulis"],
  ["Mengenal huruf besar", "Mulai dari yang paling mudah: I, L, T, F, E, H, N, A, V, W, M, Y, K, Z, X, D, P, B, R, U, O, Q, J, C, G", "Membaca"],
  ["Mengenal angka 0–10", null, "Berhitung"],
  ["Mampu menghitung penjumlahan dan pengurangan", null, "Berhitung"],
  ["Mengenal huruf kecil a–z", null, "Membaca"],
  ["Mengenal 2 suku kata", "Menulis dan membaca 2 suku kata", "Membaca"],
  ["Mengenal 3 suku kata", "Menulis dan membaca kalimat sederhana, misal \"papa saya polisi\"", "Membaca"],
  ["Mengenal bunyi akhiran", "S, H, R, K, L, M, N, NG, P, T, U, I serta bunyi nga, ngi, ngu, nge, ngo dan nya, nyi, nyu, nye, nyo", "Membaca"],
  ["Menulis nama bilangan", null, "Menulis"],
  ["Menulis dan membaca cerita", null, "Membaca"],
  ["Mengenal materi SD", "Pancasila, rukun iman, rukun Islam, malaikat, nama nabi, mukjizat", "Persiapan SD"],
  ["Latihan menjawab soal-soal yang berhubungan dengan materi SD", null, "Persiapan SD"],
];

const sql = bukaDb();
try {
  const [ada] = await sql`select count(*)::int as n from indikator`;
  if (ada.n > 0) {
    console.log(`Tabel indikator sudah berisi ${ada.n} indikator. Tidak ada yang diubah (ubah lewat menu Indikator & Periode).`);
  } else {
    await sql.begin(async (tx) => {
      for (const [i, [judul, rincian, kelompok]] of INDIKATOR.entries()) {
        await tx`insert into indikator (urutan, judul, rincian, kelompok) values (${i + 1}, ${judul}, ${rincian}, ${kelompok})`;
      }
    });
    console.log(`${INDIKATOR.length} indikator awal diisi.`);
  }
} catch (e) {
  console.error("Gagal mengisi indikator:", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
