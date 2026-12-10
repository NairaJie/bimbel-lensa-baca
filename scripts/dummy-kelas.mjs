// Mengisi daftar anak per kelas dengan nama DUMMY (untuk prototipe) atau menghapusnya lagi.
//   npm run db:dummy-kelas          isi tiap sesi sampai sama dengan angka "terisi" di jadwal, tandai catatan = DUMMY
//   npm run db:dummy-kelas -- --hapus   hapus semua anak bertanda DUMMY
// Anak dummy tidak mengubah angka slot di website (angka itu manual di menu Jadwal & Slot). Hapus sebelum data asli diimpor.
import { bukaDb } from "./_db.mjs";

const hapus = process.argv.includes("--hapus");
const depan = ["Aisyah", "Bima", "Citra", "Dafa", "Elsa", "Fikri", "Gita", "Hafiz", "Intan", "Jihan", "Kenzo", "Laila", "Mikail", "Nadine", "Omar", "Putri", "Qayla", "Rafa", "Salsa", "Tegar", "Ulfa", "Vino", "Wafa", "Xena", "Yusuf", "Zahra"];
const belakang = ["Pratama", "Ramadhani", "Putri", "Saputra", "Azzahra", "Maulana", "Kirana", "Wijaya", "Nugroho", "Lestari", "Hidayat", "Anggraini"];
const ortu = ["Ibu Sari", "Bapak Andi", "Ibu Dewi", "Bapak Rudi", "Ibu Nia", "Bapak Eko", "Ibu Rina", "Bapak Budi", "Ibu Lina", "Bapak Joko"];

const sql = bukaDb();
try {
  if (hapus) {
    // Ikut hapus akun orang tua (bila sempat dibuat dari Data Siswa) dan rapot/nilai anak dummy (RAPOT_SPEC 9.7).
    const r = await sql.begin(async (tx) => {
      const dummy = tx`select id from siswa where catatan = ${"DUMMY"} and pendaftar_id is null`;
      const [t] = await tx`select to_regclass('public.rapot') is not null as ada`;
      if (t.ada) await tx`delete from rapot where siswa_id in (${dummy})`; // nilai ikut terhapus (on delete cascade)
      await tx`delete from akun where siswa_id in (${dummy})`;
      return tx`delete from siswa where catatan = ${"DUMMY"} and pendaftar_id is null returning id`;
    });
    const [sisa] = await sql`select count(*)::int n from siswa`;
    console.log(`${r.length} anak dummy dihapus. Sisa anak: ${sisa.n}.`);
  } else {
    const [dok] = await sql`select value from app_settings where key = ${"jadwal"}`;
    if (!dok) throw new Error("Jadwal belum ada di database. Jalankan npm run db:setup lalu buka dashboard admin sekali.");
    const sesi = [...dok.value.sesi].sort((a, b) => dok.value.pengajar.indexOf(a.pengajar) - dok.value.pengajar.indexOf(b.pengajar) || a.mulai.localeCompare(b.mulai));
    const [ada] = await sql`select count(*)::int n from siswa`;
    if (ada.n > 0) throw new Error(`Daftar anak sudah berisi ${ada.n} anak. Kosongkan dulu (atau pakai --hapus untuk dummy) sebelum mengisi dummy.`);
    let nomor = 0;
    let total = 0;
    for (const s of sesi) {
      const target = Math.max(0, Math.min(s.kapasitas, s.terisi));
      for (let i = 0; i < target; i++) {
        const n = nomor++;
        const nama = `${depan[n % depan.length]} ${belakang[Math.floor(n / depan.length) % belakang.length]}`;
        const hp = `0811-0000-${String(1000 + n)}`;
        await sql`
          insert into siswa (nama_anak, nama_ortu, no_hp, no_hp_norm, sesi_id, catatan)
          values (${nama}, ${ortu[n % ortu.length]}, ${hp}, ${hp.replace(/\D/g, "")}, ${s.id}, ${"DUMMY"})`;
        total++;
      }
    }
    console.log(`${total} anak dummy ditambahkan ke ${sesi.length} sesi.`);
  }
} catch (e) {
  console.error("Gagal:", e.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
