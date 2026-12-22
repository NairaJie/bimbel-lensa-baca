# Development Progress — Website Bimbel Lensa Baca

> Log kemajuan pengerjaan kode. Isi setiap selesai sesi kerja (paling baru di atas).
> Status fitur: ⬜ belum · 🟨 dikerjakan · ✅ selesai · ⏸️ tertahan (menunggu data/keputusan)
> Terakhir diperbarui: 22 Desember 2026.
> Catatan: entri log lama di bawah (gaya visual, palet, "semua border dihapus") sudah digantikan. Kondisi terkini ada di entri paling atas, 20 November 2026 (versi final sesi ini).

## REVISI 10 Desember 2026 — fase baru: rapot digital

Dosen merevisi judul menjadi **Pengembangan Sistem Pendaftaran dan Rapot Digital**. Sprint lama (0–4) diganti sprint R1–R4 di
`DEVELOPMENT_PLAN.md`. Tabel status di bawah ini adalah fase lama (sebagian besar sudah selesai); status fase baru:

| Sprint | Status |
|---|---|
| R1 — Akun dan peran | 🟨 kode selesai; skema sudah di Supabase produksi (10 Des); deploy Vercel belum |
| R2 — Indikator, periode, penilaian | 🟨 kode selesai dan diuji lokal; skema produksi menunggu cadangan |
| R3 — PDF, WA, grafik, kelulusan | 🟨 kode selesai dan diuji lokal; tabel `sertifikat` sudah di Supabase produksi (10 Des); deploy Vercel belum |
| R4 — Impor, uji, rilis | ⬜ |

### Log 22 Desember 2026 — Chiko bicara di landing page, tulisan "Prototipe" dihapus
- Maskot punya nama: **Chiko**. Ia mengenalkan isi landing page lewat balon obrolan dan menyebut dirinya "Chiko", bukan "aku" (permintaan user). Komponennya
  `src/components/Chiko.tsx` (`ChikoBicara`, `Balon`, `Maskot`). Di berita, testimoni, galeri, dan pengajar, balon menggantikan kalimat pengantar lama.
  Bagian Kontak sengaja tanpa Chiko.
- Lima pose baru di `public/maskot`: `tulis`, `pamer`, `ajak`, `sambut`, `malu`.
- Tulisan "Prototipe: sebagian besar isi masih data contoh." dihapus dari kedua footer. Menurut user, jawaban Miss Rina untuk isi website sudah oke,
  jadi penanda DUMMY dan TODO konfirmasi di `lembaga.ts` dihapus. Hari buka tetap tidak ditampilkan karena isinya belum disebutkan.

### Log 22 Desember 2026 — Landing page: maskot di tiap bagian, ungu dikurangi
- Sempat dicoba rombak total (latar polos, lembar menebalkan huruf, tangga belajar). User memilih kembali ke desain awal, jadi rombakan itu tidak
  dipakai. Kodenya disimpan di `git stash` lokal, tidak ikut ter-push.
- Versi hijau/pink/kuning sebagai pengganti ungu juga dicoba, lalu dibatalkan user karena penempatan warnanya terasa aneh. **Ungu tetap warna
  utama**, porsinya saja yang dikurangi: latar halaman dan navbar putih, latar bagian ungu sangat muda (latar pink #ffeef9 dicoba, dibatalkan user), pita berjalan kuning, panel rapot digital
  ungu muda. Judul hero, papan slot (latar gelap), biaya, bonus, dan cara mendaftar tetap seperti desain awal.
- Lingkaran kaca pembesar di kartu berita diganti wajah maskot (user tidak suka ikon itu).
- Maskot dipasang di tujuh bagian selain hero: kemampuan (`papan`), alur belajar (`lompat`), manfaat (`baca`), rapot digital (`catat`),
  cara mendaftar (`jalan`), tanya jawab (`gemas`), ajakan penutup (`sorak`). Yang di manfaat dan ajakan penutup hanya tampil di layar lebar.

### Log 22 Desember 2026 — Desain sertifikat dirombak (UC-L02, UC-L03)
- Mengikuti referensi user: latar ungu muda, awan putih bergaris kuning, judul huruf warna-warni, medali, balok ABC, pelangi, maskot besar di kiri.
  Hiasan digambar sendiri di `src/lib/hiasSertifikat.ts` (warna logo). Halaman ringkasan memakai bingkai senada. Isi sertifikat tidak berubah.
- Awan dan semua isi berpusat di tengah kertas; QR dan tanda tangan berjarak sama dari medali.
- Nama panjang dan kalimat kelulusan sampai 300 huruf mengecil otomatis; baris kalimat diratakan. QR terbaca pemindai (biasa dan bercap CONTOH).

### Log 22 Desember 2026 — Maskot di sertifikat, rapot, dan poster QR
- 7 dari 25 pose maskot dari user dikecilkan ke WebP di `public/maskot/`, daftarnya (dengan nomor file asli) di `src/lib/maskot.ts`.
- Sertifikat: `wisuda` di halaman 1, `rayakan` mengintip di halaman ringkasan. PDF rapot: `gemas` mengintip di kotak identitas,
  `catat` di samping catatan guru (dilewati bila catatan lebih dari 6 baris supaya tidak menambah halaman). Halaman rapot: `catat`. Kartu WA: `sorak`.
- Poster QR: `sapa` di panel kontak dan di samping QR besar, `baca` di poster tanpa foto. QR poster kartu tetap terbaca pemindai.
- Dicek dengan data tiruan; lint dan build lolos. Berikutnya: maskot di landing page.

### Log 22 Desember 2026 — Logo resmi "lensa baca" dan pratinjau sertifikat di admin (UC-L02)
- Logo dari user (SVG berisi PNG 544×363 + bayangan halus) dirender ke `public/logo/lensa-baca.png` (945×545), ukurannya di `src/lib/logo.ts`.
  Dipakai lewat `LogoTulisan` di navbar, footer, login, sidebar admin dan orang tua, halaman rapot, cek sertifikat, dan kartu berita tanpa foto;
  juga di PDF rapot, kartu WA, PDF sertifikat, poster QR, dan gambar pratinjau tautan (`og/gambarRapot.tsx`).
- Ikon tab (`src/app/icon.png`) dan ikon layar utama (`apple-icon.png`) memakai tulisan penuh sesuai permintaan user. Bulatan kecil di kartu
  berita memakai huruf "a" kaca pembesar dari logo (`public/logo/ikon.png`). Ikon lama (`Logo`, `LogoIcon`) dihapus.
- Pratinjau sertifikat (`PratinjauSertifikat.tsx`), digambar oleh kode yang sama dengan PDF: di Pengaturan › Sertifikat (ikut berubah saat
  kalimat diketik), di form Luluskan/Terbitkan (bercap CONTOH, halaman 1 saja), dan tombol mata di tab Alumni untuk sertifikat terbit (2 halaman).
- Dicek dengan data tiruan di 1280px dan 375px; belum dicek di dashboard admin dengan login sungguhan. Lint dan build lolos.

### Log 21 Desember 2026 — Landing page di HP: Berita digeser, Guru lebih kecil, titik penanda geser
- Komponen baru `GeserSamping.tsx` (`useTitikGeser`, `TitikGeser`): titik di bawah daftar yang bisa digeser menyamping, hanya
  muncul bila isinya memang lebih lebar dari layar. Dipasang di Kemampuan, Galeri, Testimoni, Berita, dan deret pengajar di papan Slot.
  Guru sudah punya titik sendiri.
- Berita di beranda: di HP jadi kartu ringkas yang digeser (lebar 70%, foto 16:10, judul dan ringkasan 2 baris). Halaman `/berita`
  dan berita lain di halaman detail memakai 2 kolom di HP. Footer kartu menyesuaikan lebar (sempit: tanggal + →).
- Kartu Guru di HP lebih kecil (lebar 74%, foto persegi, teks lebih kecil) sehingga kartu berikutnya terlihat mengintip.
- Dicek di 375px dan 1280px (tanpa scroll horizontal halaman; desktop tidak berubah). Lint dan build lolos.

### Log 21 Desember 2026 — Skenario uji RAPOT_SPEC bagian 10 dijalankan ulang
- Skrip baru `scripts/uji-skenario.mjs` (pengganti harness lama yang tidak tersimpan di repo). Jalan lewat API ke build `next start`
  dengan Postgres lokal sementara; akun dan anak sintetis dengan sandi acak. Skrip menolak jalan bila database atau server bukan localhost.
  Cara pakai ada di komentar atas skrip. Konfigurasi (pengajar, indikator, periode, jadwal, konten) disalin dari produksi secara baca saja.
- Hasil: **77/77 lulus**. Akun 14 (username nama+tanggal lahir, duplikat, kakak-adik, huruf besar, wajib ganti sandi, reset menggugurkan
  sesi, nonaktif, blokir 11x salah), Akses 11 (guru ke konten/SPP/akun 403, tanpa login 401, IDOR rapot dan tanda tangan 404, draf
  tidak terlihat, beranda tanpa catatan admin, nomor HP, anak lain), Rapot 19 (422 tanpa tanda tangan, PNG tidak sah ditolak, snapshot,
  409 simpan bersamaan, ubah indikator tidak mengubah rapot terbit, label Diperbarui, tarik, terbit ulang, periode tumpang tindih,
  periode ditutup, Tercapai terbawa), Konsultasi 15, SPP 11 (guru 403, IDOR bukti 404, bukan gambar 400, >2 MB 413, terima bersamaan
  409, tagihan tidak dobel, mulai bulan setelah masuk, aksi `bebas` sudah tidak ada), Kelulusan 4 (nomor sertifikat unik, akses alumni
  berakhir), Siswa 2.
- Tidak ada perbaikan kode. Ekspektasi skrip yang disesuaikan dengan keputusan yang ada:
  - Guru boleh membuka rapot anak kelas lain: rapot tingkat lembaga, hanya absensi dan konsultasi yang dibatasi kelas (USE_CASES baris 415).
  - Pengajuan konsultasi "menunggu guru" belum mengunci jam. Yang mengunci adalah yang disetujui atau menunggu orang tua. Dua pengajuan di jam
    sama boleh menunggu; dua persetujuan bersamaan → satu 409, dan yang kalah ditandai bentrok untuk guru.
  - Orang tua tidak bisa memilih tanggal hari ini, jadi "jam lewat" tertolak sebagai tanggal di luar pilihan (400).
- Belum tercakup skrip: isi PDF (tanda tangan di PDF dibuat di browser), kirim WA, anak nonaktif tidak ditagih.
- Jawaban user: pencatatan SPP bukan tambahan di luar scope (USE_CASES bagian 11, [KEPUTUSAN 21 Des]).

### Log 21 Desember 2026 — Grafik perkembangan orang tua dipecah tiga (UC-M03)
- `ringkasTerbaru()` di `lib/perkembangan.ts`: capaian per kelompok dan jumlah status dari snapshot rapot terbit terakhir; ikut
  dikirim di data `/ortu` (`terbaru`). Tanpa perubahan skema.
- Komponen baru `GrafikAspek.tsx` (bar per aspek + donat status). `GrafikProgres` (garis) hanya tampil bila ≥2 periode; kotak angka di atasnya dihapus.
- Hitungan dicek dengan data asli (rapot Okt–Des 2026: Menulis 2/2, Membaca 6/6, Berhitung 2/2, Persiapan SD 2/2). Lint, tsc, build lolos.
  Dicek di browser (login orang tua Aisyah) 1280px dan 360px. Grafik garis ≥2 periode belum bisa dilihat dengan data asli (baru 1 periode terbit).

### Log 21 Desember 2026 — Tahap 5e tampilan HP SPP dan Konsultasi, Dibebaskan dihapus
- SPP dan Konsultasi di HP: baris kartu bertumpuk diganti daftar ringkas bergaris (grid 3 kolom: anak | nominal/jadwal, lalu status | aksi),
  teks 11–13px, tombol lebih pendek, tahun disembunyikan di tanggal konsultasi. Desktop tetap tabel.
- Konsultasi: label "Dibuka" yang melayang di atas kartu diganti satu baris info di dalam kartu ("Pengajuan dibuka · sampai …") dengan
  tombol ikon ubah tanggal pembagian rapot (Master). "dari orang tua/guru" di HP pindah ke samping nama pengajar.
- **Status SPP Dibebaskan dihapus** (keputusan user): aksi `bebas` di server, pilihan "Bebaskan", tab, tanda di rekap tahunan, dan label di
  dashboard orang tua. Data produksi dicek dulu: 0 tagihan `bebas`, 0 anak `spp_khusus = 0`. Nilai `bebas` masih diizinkan check constraint
  lama di `tagihan_spp` (tanpa migrasi); `spp_khusus = 0` lama dianggap ikut SPP biasa.
- Lint, tsc, build lolos; dicek di browser 360px dan 1280px.

### Log 21 Desember 2026 — Tahap 5d Beranda disusun ulang (UC-U01)
- Beranda staf jadi komponen sendiri `src/components/BerandaAdmin.tsx`: kartu angka (Siswa, SPP, Rapot, Pendaftaran) paling atas,
  lalu **Perlu tindakan**, lalu **Absensi hari ini** dan **Konsultasi 7 hari ke depan**. Rincian di USE_CASES UC-U01 [KEPUTUSAN 21 Des].
- API `/api/admin/ringkasan` ditambah `absensi` (`absensiHariIni` di absensiStore), `konsultasi` (`konsultasiTerjadwal` di
  konsultasiStore), dan `spp` (`ringkasSppBulanIni` di sppStore, hanya Master; guru null). Cakupan guru dicek di server. Tanpa perubahan skema.
- Panel lama `RingkasanRapotPanel` dihapus (KartuAngka tetap dipakai dashboard orang tua).
- Data Siswa: catatan baru "N akun orang tua belum pernah masuk" dengan saringan, menggantikan kartu di Beranda.
- Tampilan HP dirapatkan: teks kartu dan daftar lebih kecil, judul kartu terpotong rapi, angka SPP ringkas ("Rp 250 rb"), jam absensi di baris sendiri.
- Dicek di browser (Master) 1280px dan 360px; klik tugas membuka menu yang benar. Belum diuji sebagai guru. Lint, tsc, build lolos.
- Catatan: `/api/admin/ringkasan` di dev sekitar 3 detik karena ikut memanggil `dataSppStaf`; pantau setelah deploy.

### Log 21 Desember 2026 — Tahap 5c rombak UI admin: rapikan halaman
- Hanya komponen khusus admin dan orang tua yang diubah (43 file); komponen yang dipakai landing page, /daftar, /cek-status,
  dan /masuk tidak disentuh (`inputLembut` di `gayaAdmin.ts` tetap).
- **Gaya dasar**: kelas `chunky` dan `[--edge]` dihapus, `font-bold` jadi `font-semibold`, sudut besar memakai `rounded-card`.
  Konstanta `gayaAdmin.ts` (tombol kecil, tombol utama, kartu, isian) datar dengan garis tipis. `TombolIkon` bergaris tipis,
  ditambah `IkonQr`. Override warna `!bg-lilac-soft`/`!bg-lemon` pada tombol kecil dihapus; tombol bahaya jadi teks merah.
- **Beranda**: kartu angka tanpa titik warna (yang perlu tindakan berlatar ungu muda), daftar bergaris tipis, avatar satu warna,
  judul bagian kecil huruf kapital.
- **Pendaftaran**: toolbar bisa turun baris (kotak cari tidak tertutup lagi), Ekspor CSV dan QR jadi tombol ikon, WhatsApp di
  tiap baris jadi ikon, label sumber abu, panel detail tanpa kotak berwarna.
- **Absensi, Penilaian, SPP**: tab mode dan saringan memakai gaya segmen; bilah progres ungu; tombol nilai tanpa bayangan 3D.
- **Dashboard orang tua**: sidebar dan header disamakan dengan admin (5b); badge ungu hanya untuk yang perlu tindakan
  (rapot baru, konsultasi perlu dijawab, SPP telat).
- **Sapuan**: baris jadwal sesi putih bergaris (abu bila penuh), kotak warna hijau/kuning dekoratif jadi bergaris tipis,
  isian putih tanpa garis diberi garis tipis. Pesan galat/berhasil dan label status tetap berwarna (semantik).
- Dicek di browser (Master): Beranda, Pendaftaran (dengan panel detail), Data Siswa (detail anak), Absensi, Penilaian, SPP,
  Konsultasi, Pengaturan › Pengajar & Jadwal di 1280px; Pendaftaran di HP 360px tanpa geser ke samping.
  Dashboard orang tua belum dilihat langsung (perlu login orang tua). Lint, tsc, build lolos.

### Log 21 Desember 2026 — Tahap 5b rombak UI admin: kerangka (sidebar, header, tab)
- **Sidebar**: putih dengan garis kanan tipis; menu aktif latar ungu sangat muda + teks ungu (tanpa tepi 3D); label grup kecil;
  logo dan tombol tutup datar; kartu profil bergaris tipis, tombol keluar netral (merah saat hover).
- **Badge menu**: ungu hanya untuk yang perlu tindakan (pendaftar menunggu, konsultasi menunggu, bukti SPP menunggu); jumlah biasa abu.
- **Header**: lebih tipis dengan garis bawah, judul 18–24px semibold; tombol notifikasi/muat ulang kotak bergaris tipis, titik notifikasi ungu.
- **TabPil** jadi segmen: wadah abu, pilihan aktif putih dengan teks ungu (varian `latar="putih"`: aktif ungu muda).
- Token baru `sorot` (ungu sangat muda) dan `garis` (garis tepi) di `globals.css`, bisa dipakai sebagai kelas `bg-sorot`, `border-garis`.
- Catatan dev: dev server di lingkungan ini tidak memuat ulang `globals.css` otomatis; setelah mengubah CSS global, restart dev
  server (hapus `.next/dev/cache`) agar perubahan terlihat. Build produksi tidak terpengaruh.
- Dicek di browser (Master): Pengaturan › Pengajar & Jadwal di 1280px, Data Siswa dan sidebar terbuka di HP 360px tanpa geser ke samping.

### Log 21 Desember 2026 — Tahap 5a rombak UI admin: tema baru (Geist, palet netral, ungu satu warna utama)
- Arah desain disetujui user dari 5 referensi (Jira-like, minimalis, ungu sebagai warna utama, tidak banyak warna).
  Dashboard orang tua (`/ortu`) ikut gaya admin (keputusan user 21 Des). Landing page tidak berubah.
- Font **Geist** (`next/font/google`, `src/app/fontAdmin.ts`) dengan angka sejajar (tabular), dipasang lewat layout baru
  `src/app/admin/layout.tsx` dan `src/app/ortu/layout.tsx` yang membungkus halaman dengan kelas `.tema-admin`.
- `.tema-admin` di `globals.css` memetakan ulang variabel warna lama: lilac/lilac-soft/paper jadi abu netral, lemon jadi ungu
  sangat muda, mint/pink tinggal untuk status. Sudut lebih kecil (10/14px), bayangan tipis, tombol 3D (`chunky`) dan kartu
  berlapis (`lapis`) jadi datar bergaris tipis, cincin fokus ungu. Radius dan bayangan di `@theme` kini lewat variabel agar bisa ditimpa.
- Dicek di browser (Master): Beranda dan Absensi di 1280px, Beranda di HP 360px tanpa geser ke samping. Dashboard orang tua
  belum dilihat langsung (perlu login orang tua).
- Berikutnya: 5b kerangka (sidebar, header, tab Pengaturan), lalu 5c rapikan per halaman.

### Log 20 Desember 2026 — Tahap 4 rapikan admin: pengajar sebagai data sendiri (UC-U03, T12)
- **Skema** (migrasi aman diulang di akhir `supabase/schema.sql`, disetujui user): tabel `pengajar` (nama unik tanpa beda huruf besar-kecil,
  urutan), `akun.pengajar_id` (unik, `on delete set null`), `konsultasi.pengajar_id` + indeks kunci jam per pengajar_id.
  Sesi di dokumen jadwal menyimpan `pengajarId`; nama pengajar tetap ditulis di dokumen selama masa peralihan agar versi live lama tetap jalan.
- **Kode**: jadwal membaca nama dan urutan pengajar dari tabel (`slotStore`); login guru dan Akun Staf membaca nama lewat `pengajar_id`;
  konsultasi menentukan guru berwenang dan jam terkunci lewat nama terbaru dari `pengajar_id`. API slot punya aksi baru
  `ganti_nama_pengajar`; UI ikon pensil di Pengaturan › Pengajar & Jadwal. Satu pengajar ditautkan ke dua akun ditolak dengan pesan jelas.
- **Migrasi produksi** dijalankan 20 Des setelah uji coba dalam transaksi yang di-rollback: 3 pengajar, 15 sesi dapat id,
  akun guru tertaut ke Miss Julia, 4 konsultasi dapat pengajar_id.
- **Diuji di browser (Master)**: ganti nama Miss Rina → "Miss Rina Uji" (tab, website, dan 4 konsultasi ikut berubah) lalu dikembalikan;
  nama dobel ditolak; Akun Staf menampilkan pengajar dari tabel. Tanpa galat konsol. Belum diuji: login sebagai guru.
- **Catatan deploy**: website live masih versi lama. Setelah deploy, jalankan `npm run db:setup` sekali lagi (lihat SUPABASE_SETUP).
  Kolom `akun.nama_pengajar` dan indeks lama `konsultasi_slot_idx` (berbasis nama) dihapus nanti setelah stabil.

### Log 20 Desember 2026 — Tahap 3 rapikan admin: slot terisi otomatis (UC-U04, T11)
- Angka slot di website dihitung server dari anak aktif di Data Siswa dan pendaftar daftar tunggu per sesi
  (`hitungKursi` di `slotHelper.ts`, `hitungTungguPerSesi` di `slotStore.ts`). Tidak ada perubahan skema.
- Pengaturan › Pengajar & Jadwal: tombol +/− Terisi dihapus; tiap sesi menampilkan titik kursi (ungu = anak, lila = daftar tunggu),
  "N anak di kelas", sisa slot di website, dan centang "Tutup pendaftaran sesi ini" (field baru `tutup` di dokumen jadwal).
  Konfirmasi "tetap buka slot" dihapus karena angka tidak bisa lagi berbeda dari kelas.
- API `/api/admin/slots` tidak lagi menerima `terisi` (disimpan 0) dan menerima `tutup`.
- Panel "Kursi yang bisa ditawarkan" di daftar tunggu memakai kursi longgar di kelas (kapasitas − anak aktif).
- Dicek dengan data asli: angka `/api/slots` cocok dengan rumus di ke-15 sesi (sisa 4 dari 90). Dibanding angka manual lama,
  3 sesi berubah: Miss Rina Sesi 3 (2 → 1 kosong), Miss Julia Sesi 5 (1 → 0), Miss Niki Sesi 1 (tetap 0, kini karena 1 daftar tunggu).
- Belum diuji: menyimpan sesi dengan centang tutup (tidak disimpan, data asli).
- [KEPUTUSAN 20 Des] daftar tunggu ikut mengurangi slot website (dikonfirmasi user). [TANYA] apakah status Menunggu konfirmasi test ikut dihitung: lihat UC-U04.

### Log 20 Desember 2026 — Tahap 2 rapikan admin: Data Siswa satu menu, akun orang tua di detail anak, QR jadi tombol
- **Isi Kelas digabung ke Data Siswa**: satu menu dengan tab "Semua anak" (`/admin/siswa`) dan "Per kelas" (`/admin/siswa/kelas`); sidebar Siswa jadi
  Data Siswa, Absensi, Kelulusan.
- **Akun orang tua dikelola di detail anak**: selain buat akun dan reset sandi (sudah ada), Master kini bisa ubah username dan nonaktifkan/aktifkan
  akun dari detail anak. Bagian "Akun orang tua" dihapus dari Pengaturan › Akun Staf (isinya tinggal Master dan guru).
  Atur sandi manual untuk akun orang tua tidak dipindah; cukup reset sandi sementara.
- **QR Pendaftaran jadi tombol** di toolbar Pendaftaran (Master), halamannya tetap `/admin/pendaftaran/qr` dengan tautan kembali.
- Sidebar menyorot menu induk untuk halaman turunan (Per kelas → Data Siswa, QR → Pendaftaran).
- Teks yang menyebut "Isi Kelas" diganti ("kelas" atau "Data Siswa"), termasuk pesan galat API slot.
- Diuji di browser sebagai Master: tab Data Siswa, form ubah username (dibatalkan, tidak disimpan), tombol QR dan kembali, Akun Staf. Tanpa galat konsol.

### Log 20 Desember 2026 — Tahap 1 rapikan admin: menu baru, URL per menu, satu menu Pengaturan
- Rute admin jadi `src/app/admin/[[...menu]]/page.tsx`; peta menu dan alamatnya di `src/lib/menuAdmin.ts` (alamat tak dikenal = 404).
  Pindah menu memakai `history.pushState`, jadi refresh dan tombol Back tetap di menu yang sama; item sidebar berupa tautan (bisa dibuka di tab baru).
- Sidebar: Beranda · Pendaftaran (Pendaftaran, QR) · Siswa (Data Siswa, Isi Kelas, Absensi, Kelulusan) · Rapot (Penilaian, Konsultasi) ·
  Pembayaran SPP · Website (Halaman, Profil Guru, Berita, Testimoni) · Pengaturan. Profil Saya lewat kartu nama di bawah sidebar.
- **Pengaturan** (Master) dengan tab: Lembaga & Biaya (kartu Biaya dari Konten Website), Pengajar & Jadwal (Jadwal & Slot), Pembayaran SPP
  (form pengaturan SPP, dulu jendela di menu SPP), Rapot (Indikator & Periode), Sertifikat (kalimat kelulusan, dulu jendela di Kelulusan), Akun Staf, Log.
- Menu kerja tidak lagi memuat form pengaturan: SPP, Kelulusan, dan Konsultasi cukup tautan ⚙ ke bagian Pengaturan.
- Subjudul penjelas di bawah judul halaman dihapus (keputusan user).
- Teks petunjuk yang menyebut menu lama (Jadwal & Slot, Indikator & Periode, Akun Pengguna) diganti ke Pengaturan › bagian barunya.
- Diuji di browser sebagai Master: 7 tab Pengaturan, 13 menu kerja, refresh, tombol Back, dan semua tautan ⚙ berjalan tanpa error. Tampilan guru belum diuji (tidak ada akun guru di sesi uji).
- Belum: Isi Kelas digabung ke Data Siswa, akun orang tua di detail anak, QR jadi tombol (tahap 2); slot otomatis (tahap 3); pengajar jadi data sendiri (tahap 4).

### Log 20 Desember 2026 — Rencana rapikan alur admin (UC-U)
- Navbar desktop: tombol "Cek slot" diganti **Masuk** (`/masuk`) dan **Daftar** (`/daftar`); di HP tetap "Cek slot".
- Audit admin: pengaturan tersebar di menu kerja (nominal SPP di Konten Website, pengaturan SPP di Pembayaran SPP, teks sertifikat di Kelulusan,
  tanggal pembagian dari Konsultasi), data guru di 3 tempat yang ditautkan lewat ketik nama, Isi Kelas tumpang tindih dengan Data Siswa,
  angka slot terisi diisi manual.
- Keputusan user dicatat di `USE_CASES.md` bagian 9d (UC-U01–U05) dan `RAPOT_SPEC.md` T11–T13: satu menu Pengaturan, pengajar + akun jadi satu data
  (profil website tetap terpisah), slot terisi otomatis, akun orang tua di detail anak, tanda tangan tetap milik penerbit, sistem harus jalan dengan satu akun Master.
- Urutan kerja: **alur dulu, UI belakangan.**
  1. Kerangka menu baru + URL per menu; pindahkan form pengaturan yang sudah ada ke Pengaturan (tanpa ubah skema).
  2. Gabung Isi Kelas ke Data Siswa (tampilan Per kelas), akun orang tua ke detail anak, QR jadi tombol di Pendaftaran, Profil Saya ke menu avatar.
  3. Slot terisi otomatis (T11).
  4. Pengajar jadi data sendiri (T12) — perubahan skema, usulan migrasi diajukan dulu.
  5. Baru revisi UI admin ("admin tenang").

### Log 15 Desember 2026 — Gabung branch `satria`: absensi dan dashboard orang tua
- Dari Satria: absensi (`AbsensiEditor`, `absensiStore`, UC-H), dashboard orang tua (`OrtuDashboard`), `SiteHeader` di beranda, isian sandi, dan perbaikan baca jadwal di dalam transaksi.
- Penyesuaian saat digabung: Konsultasi dan SPP jadi menu di dashboard orang tua; tagihan dan ajakan konsultasi masuk ke lonceng; "Muat ulang" memperbarui semuanya; `TombolKeluarOrtu` dihapus karena tidak dipakai lagi.
- **Skema**: tabel `absensi` sudah dibuat di Supabase (cadangan di `data/cadangan/`).
- Uji lokal: 209 skenario API lulus (konsultasi 53, SPP 143, absensi 13), terbit rapot dan sertifikat, tampilan desktop dan HP.

### Log 15 Desember 2026 — Pembayaran SPP (UC-B)
- **Aturan**: status saja, tanpa payment gateway. Cash, QRIS, transfer; satu tanggal jatuh tempo; pengingat H-7 dan peringatan telat di akun orang tua; hanya Master yang mengonfirmasi.
- **Penagihan belum berjalan** sampai Master menyimpan Pengaturan SPP (jatuh tempo, rekening, QRIS). Tidak memakai data rekening contoh.
- **Skema**: tabel `tagihan_spp` dan kolom `siswa.spp_khusus`, sudah dijalankan di Supabase (hanya blok SPP); cadangan ada di `data/cadangan/`. Pengaturan dan QRIS di `app_settings`.
- **Tampilan**: menu Pembayaran SPP (`SppEditor`, `PengaturanSpp`), angka bukti yang perlu dicek di menu dan Ringkasan, bagian SPP dan banner di `/ortu` (`SppOrtu`). Foto dikecilkan di browser sebelum diunggah (`kecilkanGambar`).
- **Revisi user**: bulan sebelum penagihan otomatis bisa dibuka dan diisi manual, satu atau banyak anak sekaligus (UC-B07). Riwayat di akun orang tua langsung terbuka bila tidak ada tagihan berjalan.
- **Revisi user 2**: dropdown bulan diganti kalender bulan dan tahun (`PilihBulan`), dan satu pembayaran bisa untuk beberapa bulan termasuk di muka (UC-B08, kolom `tagihan_spp.kelompok`, sudah di Supabase).
- Catatan: bila dev server memuat ulang terus-menerus setelah `next build`, hapus `.next/dev` lalu jalankan lagi.
- **Revisi user 3**: tab Tahunan (`RekapSpp`, UC-B09) dan kotak cari pindah ke kanan, sejajar tab status.
- Uji lokal (Postgres sementara): 143 skenario API SPP dan 53 konsultasi lulus; alur dicoba di browser, desktop dan HP; lint, tsc, build lolos.

### Log 15 Desember 2026 — Maskot gajah di hero
- Ilustrasi kaca pembesar di hero diganti maskot gajah (`public/maskot/gajah-belajar.webp`, gambar dari user), sekarang tampil juga di HP. Kartu slot terdekat dibuat mendatar dan menutup kaki meja.

### Log 15 Desember 2026 — Tab dashboard diseragamkan
- Semua tab/saringan di dashboard memakai satu komponen `src/components/TabPil.tsx` (gaya Data Siswa): Pendaftaran, Jadwal & Slot, QR Pendaftaran, Isi Kelas, Data Siswa, Kelulusan, Penilaian, Konsultasi, Akun Pengguna (jendela kata sandi), Log Aktivitas. Tab baru wajib memakai komponen ini.
- Saringan status selalu diawali "Semua". Di HP tab digeser ke samping, tidak turun baris.
- Pemberitahuan "belum punya akun" di Data Siswa tidak lagi tergencet di HP.
- Penilaian: kotak cari pindah dari kanan ke kiri, tepat di atas kolom Anak.

### Log 15 Desember 2026 — Konsultasi orang tua dan guru (UC-K)

- **Aturan**: orang tua mengajukan maks. 7 hari sejak pembagian rapot (rapot harus sudah terbit) dan disetujui guru; guru boleh mengundang
  kapan saja dan orang tua mengonfirmasi. Jam 11.30, 12.00, 17.30, 18.00 (30 menit). Rancangan awal 11.00–13.00 bentrok dengan Sesi 2 dan 3.
- **Skema**: kolom `periode.tanggal_pembagian` dan tabel `konsultasi` (dua indeks unik: slot per pengajar, satu konsultasi berjalan per anak).
  Sudah dijalankan di Supabase (hanya blok konsultasi dari `schema.sql`); cadangan sebelum perubahan ada di `data/cadangan/` (tidak ikut Git).
- **Tampilan**: menu Konsultasi, pengingat di Ringkasan, tanggal pembagian di form periode, bagian Konsultasi di `/ortu`.
- **Revisi user**: istilah "Undang orang tua" jadi "Ajukan konsultasi", topik jadi dropdown, hari jadi kalender, tombol WA ke Miss Rina setelah orang tua
  mengajukan. Daftar topik di `TOPIK_KONSULTASI` (`src/lib/konsultasi.ts`) masih usulan, perlu dicek Miss Rina.
- **Revisi user 2**: daftar konsultasi staf jadi tabel dengan status berwarna (kartu di HP), tab Semua jadi tab awal.
- **Perbaikan build**: `bacaSesi` membaca cookie sebelum query database. Sebelumnya `next build` gagal acak di `/api/ortu/beranda`.
- Uji lokal (Postgres sementara): 53 skenario API lulus, termasuk IDOR, guru lain, dan permintaan bersamaan; lint, tsc, build lolos.
- **Temuan lama, belum diperbaiki**: orang tua dari anak berstatus nonaktif tidak bisa masuk (401), padahal UC-S06 menyebut akunnya tetap aktif.

### Log 11 Desember 2026 — Revisi minor batch 2 (profil, akun orang tua, grid, ikon)

- **Profil Saya**: ubah nama tampilan (tercetak di rapot/sertifikat berikutnya) dan username (wajib kata sandi saat ini),
  info peran, terakhir masuk, tanggal dibuat. `PATCH /api/admin/profil` (staf, dibatasi laju). Kartu akun di bawah sidebar
  membuka Profil Saya.
- **Akun orang tua untuk data lama**: Data Siswa menampilkan "N anak belum punya akun orang tua" + filter + tombol
  **Buatkan semua akun** (Master; `POST /api/admin/akun {aksi:"buat_ortu_massal"}`), hasilnya daftar username + sandi sementara
  (sekali) dengan tombol WA/salin per anak. Ikon "buat akun" per baris; anak nonaktif juga bisa dibuatkan akun.
- **Penilaian**: tab Grid satu sesi kini punya pemilih sesi langsung (kartu sesi berisi anak + jumlah belum terbit) dan chip
  "Ganti sesi"; sebelumnya hanya teks yang menyuruh memilih di saringan atas.
- **Tombol ikon seragam** (TombolIkon + tooltip) untuk aksi baris: Akun, Indikator, Periode, Testimoni, Berita, Konten (↑↓ hapus),
  Penilaian, antrean Ringkasan/Pendaftaran, Data Siswa. Panel detail tetap memakai tombol teks.
- Uji lokal: ubah nama 200 (admin & guru), username tanpa/salah sandi 400, bentrok 409, nama pendek 400, ortu/anonim 401;
  buat massal guru 403, ortu 401, admin membuat 2 akun dan notifikasi hilang. Lint, tsc, build lolos.

### Log 11 Desember 2026 — Revisi minor batch 1 (dasbor, status, navbar, siswa, slot, ikon)

- **Ringkasan**: urutan Pendaftaran (4 kartu angka seragam + Perlu ditindaklanjuti + Mulai belajar) lalu **Siswa & rapot**
  (progres rapot periode berjalan, siswa aktif/nonaktif/alumni/keluar, rapot terbit belum dikabari WA, alumni tanpa sertifikat,
  akun orang tua belum pernah masuk). API `GET /api/admin/ringkasan` (staf). Baris antrean diperbaiki (tombol tidak turun baris).
- **Konfirmasi dua langkah** ubah status pendaftar ke Mulai belajar / Ditolak / Dibatalkan atau keluar dari Mulai belajar:
  kotak akibat + centang "sudah memeriksa" + tombol Ya.
- **Navbar**: CTA jadi **Masuk** + **Daftar** (menggantikan Cek slot); menu penuh mulai 1024 px; /masuk punya peringatan
  "khusus orang tua siswa" + tautan Daftar / Cek status.
- **Data Siswa**: impor CSV (pratinjau, lewati yang sudah ada) dan ekspor CSV per status, Master saja; status baru **nonaktif**
  (skema: constraint `siswa_status_check` ditambah 'nonaktif' — **perlu db:setup di produksi setelah backup**).
- **Isi Kelas**: tombol ikon Pindah dan Nonaktifkan (alasan wajib + konfirmasi), tanpa hapus.
- **Jadwal & Slot**: membuka slot melebihi kursi nyata di Isi Kelas minta konfirmasi; angka slot tetap manual (Isi Kelas tidak
  mengubah slot otomatis).
- **Tombol ikon** (`TombolIkon` + tooltip) untuk aksi sekunder: Isi Kelas, impor/ekspor Data Siswa, hapus sesi.
- Uji lokal: ringkasan 401 untuk ortu/anonim; nonaktif tanpa alasan 400, dua kali 409, tidak muncul di Isi Kelas/Kelulusan/grid,
  aktifkan lagi, nonaktif → keluar (akses 2 tahun); impor galat tanggal/pengajar ditolak, simpan saat galat ditolak, impor ulang
  dilewati, guru 403; ekspor guru 403; konfirmasi slot muncul. Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — Fitur Could: verifikasi sertifikat QR, cetak massal rapot

- **Verifikasi sertifikat**: PDF sertifikat memuat kode QR + alamat `/sertifikat/cek/<kode>` (kode acak 10 karakter yang sudah
  dibuat saat terbit). Halaman publik menampilkan "Sertifikat sah", nomor, nama disamarkan (`D*** S***`), dan tanggal lulus;
  kode salah → "Sertifikat tidak ditemukan"; `noindex`. Nama lengkap tidak pernah dikirim ke halaman ini.
- **Cetak massal**: di Penilaian, saat satu sesi dipilih dan ada rapot terbit, tombol **Unduh rapot terbit sesi ini (PDF)** →
  satu PDF, tiap anak mulai di halaman baru, tanda tangan dari salinan masing-masing rapot. API `GET /api/admin/rapot/cetak`.
- Uji lokal: QR di PDF dipindai `BarcodeDetector` → alamat verifikasi yang benar; halaman sah/tidak ditemukan; cetak tanpa sesi
  400, cookie ortu 401; PDF massal 2 halaman (2 anak) dicek visual. Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — Grid penilaian satu sesi (UC-R02)

- Menu Penilaian punya dua tampilan: **Per anak** (seperti sebelumnya) dan **Grid satu sesi** (pilih sesi dulu). Baris anak aktif
  di sesi, kolom kemampuan aktif; klik sel berganti – → Tercapai → Belum → –; klik judul kolom = tandai Tercapai untuk semua anak
  (dengan konfirmasi); menurunkan Tercapai dari periode lalu minta konfirmasi; perubahan bergaris ungu sampai **Simpan**, ada
  Batalkan dan peringatan saat meninggalkan halaman. Rapot terbit/dilewati dan periode ditutup (guru) terkunci di grid; catatan
  guru dan terbit tetap lewat panel per anak (klik nama).
- API `GET/POST /api/admin/rapot/grid` (`gridSesi`, `simpanGrid` di `rapotStore.ts`). Simpan per anak memakai `simpanRapot`
  (cek versi), draf dibuat otomatis untuk anak yang belum dimulai (Tercapai periode lalu terbawa). Satu anak gagal tidak
  menggagalkan anak lain; yang gagal dilaporkan dan perubahannya tetap di layar.
- Uji lokal: tanpa sesi 400, tanpa login 401, simpan 2 anak baru → draf; versi lama → gagal dengan nama pengubah; anak dari sesi
  lain ditolak; status tidak valid ditolak sebelum draf dibuat; klik sel, tandai satu kolom, dan simpan di browser.
  Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — Sprint R3 (PDF, WA, grafik, kelulusan)

- **Skema**: tabel `sertifikat` (nomor unik `LB/<tahun>/<urut>`, tanggal lulus, `ringkasan` jsonb dibekukan saat terbit,
  `teks_kelulusan`, catatan penutup, kode verifikasi, `ttd_terbit` salinan tanda tangan, penerbit). Disetujui user: memakai kolom
  `ttd_terbit` (sama seperti rapot), bukan tabel `tanda_tangan_arsip` di spesifikasi. Teks kelulusan di `app_settings` key `sertifikat`.
- **Rapot PDF A4** (`lib/rapotGambar.ts`): kop, identitas, tabel kemampuan + status, legenda, catatan guru dan tanda tangan
  berdampingan, kaki halaman "Diterbitkan/Diperbarui" + nomor halaman; otomatis lebih dari satu halaman. Tombol di panel Penilaian
  dan halaman rapot orang tua. Teks di PDF berupa gambar (tanpa pustaka baru).
- **Kirim WA** (`TombolRapot.tsx`): kartu PNG 1080×1350 (nama depan, lingkaran progres, maks. 3 kemampuan baru tercapai), HP →
  Web Share (gambar + teks), laptop → gambar terunduh + `wa.me` dengan teks dan tautan. `POST /api/admin/rapot/[id]` aksi `wa`
  mencatat `wa_dikirim_pada` (+ log `rapot.wa`); daftar Penilaian menampilkan "WA 10 Des" / "Belum dikabari".
- **Beranda orang tua**: kartu sertifikat (bila lulus), grafik garis SVG tercapai per periode (titik bisa disentuh, tabel untuk
  pembaca layar), linimasa "Tercapai sejak …" (`lib/perkembangan.ts`).
- **Menu Kelulusan** (guru dan Master, grup Siswa & Kelas): tab Anak aktif / Alumni, **Luluskan** (peringatan bila ada Belum
  Tercapai, tidak memblokir; opsi langsung terbitkan sertifikat; satu transaksi sehingga gagal tanda tangan → status lulus ikut
  batal), **Terbitkan sertifikat** untuk alumni yang belum punya, unduh sertifikat PDF (A4 mendatar + halaman ringkasan belajar),
  batas akses alumni + tombol **Kirim pengingat WA** bila ≤ 30 hari, Master bisa mengubah kalimat kelulusan.
  API: `/api/admin/kelulusan`, `/api/admin/sertifikat/[siswaId]` (+ `/ttd`), `/api/ortu/sertifikat` (+ `/ttd`, siswa dari sesi).
- **Website publik**: "Masuk orang tua" di header (desktop dan menu seluler) dan footer, bagian "Rapot digital" di beranda,
  cek status Mulai belajar menyebut akun orang tua, gambar pratinjau tautan umum untuk `/masuk` dan `/ortu/*` tanpa data anak.
- **Uji lokal (DB tiruan)**: WA dicatat untuk rapot terbit, rapot dilewati 409, cookie ortu ke API staf 401; guru ubah kalimat
  kelulusan 403; guru tanpa tanda tangan → 422 dan status anak tetap aktif (rollback); tanggal lulus sebelum tanggal masuk 400;
  luluskan dua kali 409, terbitkan dua kali 409; nomor berurutan LB/2026/001, 002; akses alumni = lulus + 2 tahun; ortu hanya bisa
  membaca sertifikat anaknya (tanpa sertifikat → 404, tanpa login 401). PDF rapot (1 halaman, 12 indikator), sertifikat (2 halaman),
  kartu WA, dan gambar pratinjau dicek visual. Tampilan 375 px tanpa geser samping. Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — Data Siswa jadi data master, jadwal kelas PDF

Permintaan user setelah R2 (keputusan lewat pertanyaan pilihan):
- **Data Siswa = data master anak**: tombol **+ Tambah anak** (nama, ortu, WA, tanggal lahir, tanggal masuk, sesi, catatan);
  **Ubah data** sekarang termasuk nama anak, sesi, dan catatan; **Hapus data anak (salah input)** khusus Master (ditolak bila anak
  sudah punya akun orang tua/rapot; anak dari pendaftaran → pendaftarannya jadi Dibatalkan).
- **Isi Kelas** jadi tampilan per pengajar dan sesi dari data master: kartu per sesi, **Pindah** sesi, klik nama → buka di Data
  Siswa, peringatan anak yang sesinya tidak ada lagi di jadwal.
- **Impor dan ekspor CSV dihapus total** (UI, `api/admin/siswa/impor`, `api/admin/siswa/ekspor`, `lib/csv.ts`, `lib/imporSiswa.ts`,
  `imporSiswa()`); UC-S03 dicoret. Ekspor CSV pendaftar tidak berubah.
- **Unduh jadwal (PDF)**: A4 mendatar, kolom pengajar × baris jam, tiap sel berisi kelas, jam, usia, terisi/kapasitas dan nama anak
  bernomor (tanpa nomor HP; hari belajar tidak dicetak karena belum terkonfirmasi). Dibuat di browser tanpa dependensi baru:
  `lib/jadwalPdf.ts` + `lib/pdfGambar.ts` (pembuat PDF multi-halaman dari JPEG; `pdfA5` poster QR sekarang memakainya).
- Diuji di DB lokal: PDF terbentuk dan isinya dicek, pindah sesi, tambah/ubah/hapus anak, endpoint impor/ekspor tidak ada lagi.
  Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — Sprint R2 (indikator, periode, penilaian, rapot orang tua)

- **Skema** (`supabase/schema.sql`): tabel `indikator`, `periode`, `rapot`, `nilai`, semua RLS tanpa kebijakan. Kolom tambahan
  `rapot.ttd_terbit` (disetujui user): salinan tanda tangan penerbit saat terbit, supaya rapot lama tidak berubah bila guru mengganti
  tanda tangan. Seed `npm run db:seed-indikator` (12 indikator + kelompok Membaca/Menulis/Berhitung/Persiapan SD).
- **Store**: `indikatorStore.ts`, `periodeStore.ts` (usulan periode 3 bulan berikutnya, cek tanggal bertabrakan), `rapotStore.ts`
  (draf otomatis + bawa Tercapai dari rapot terbit terakhir, simpan dengan nomor versi → 409 bila bentrok, terbit dengan snapshot +
  tanda tangan → 422 bila belum punya tanda tangan, terbit massal melewati draf kosong, ubah setelah terbit → label Diperbarui + log
  selisih, tarik kembali dengan alasan, lewati/batal lewati, periode ditutup hanya bisa dikoreksi Master).
- **API**: `/api/admin/indikator`, `/api/admin/periode`, `/api/admin/rapot`, `/api/admin/rapot/[id]` (+ `/ttd`),
  `/api/ortu/rapot/[id]` (+ `/ttd`). Endpoint orang tua tidak menerima id siswa dari klien; rapot dicari dengan id + siswa sesi.
- **UI**: grup sidebar baru **Rapot**: menu **Penilaian** (guru dan Master: filter periode/pengajar/sesi, progres, 3 tombol status,
  catatan, Simpan, Siswa berikutnya, konfirmasi saat menurunkan Tercapai, peringatan terbit kosong, pratinjau seperti orang tua,
  status dilihat orang tua) dan **Indikator & Periode** (Master). Halaman orang tua: rapot terbaru + riwayat + label Baru di
  `/ortu`, rapot lengkap dengan tanda tangan di `/ortu/rapot/[id]` (`RapotView.tsx`, dipakai juga untuk pratinjau staf).
- **Uji lokal (DB tiruan)**: periode bertabrakan 409; guru ke API indikator/buat periode 403; simpan versi lama 409 dengan nama
  pengubah; guru tanpa tanda tangan 422; Tercapai terbawa ke periode berikutnya; ortu lain buka rapot/tanda tangan → 404 (IDOR);
  draf dan id ngawur → 404; tanpa login 401; cookie ortu ke API staf 401; ubah judul indikator tidak mengubah rapot terbit; hapus
  indikator/periode yang terpakai 409; tarik → hilang dari ortu; periode ditutup: guru 403, Master bisa; terbit massal melewati draf
  kosong. Klik di browser: isi nilai, catatan, terbit, pratinjau, beranda dan rapot ortu (desktop dan 375 px).
- Bug yang ditemukan saat uji klik dan sudah diperbaiki: panel penilaian ter-reset (isian hilang) tiap dashboard sinkron data,
  karena fungsi `onTidakSah` dari dashboard berganti identitas tiap render. Sekarang disimpan di ref.
- Belum: grid penilaian satu sesi (Should, UC-R02). Lint, tsc, build lolos.

### Log 10 Desember 2026 (lanjutan) — revisi tampilan dashboard sebelum R2

Permintaan user setelah mencoba R1:
- Peran admin **ditampilkan sebagai "Master"** di semua UI (nilai di database tetap `admin`, jadi skema dan RAPOT_SPEC tidak berubah).
- Akun guru tetap dibuat Master dari menu **Akun Pengguna** (tidak ditanam di kode). Pengajar di Jadwal & Slot yang belum punya akun
  muncul sebagai pintasan "+ Nama" yang mengisi form otomatis.
- Master bisa **mengatur kata sandi** akun lain secara langsung (pilihan "Tentukan sendiri", opsional wajib ganti saat masuk) selain
  "Buat sandi sementara". API `PATCH /api/admin/akun` aksi `atur_sandi`, khusus Master, dicatat di log (`akun.atur_sandi`).
- Sidebar: grup menu bisa dilipat (tersimpan di browser), lebih ramping (15rem), dan **scroll mouse/trackpad berfungsi**: dashboard
  diberi `data-lenis-prevent` karena smooth-scroll Lenis website membajak roda mouse.
- Data Siswa: tabel lebar penuh, detail anak jadi panel samping. Akun Pengguna: form tambah/ubah/kata sandi/tanda tangan dalam jendela
  pop-up. Log Aktivitas: kolom "Untuk" (nama anak/akun) dan rincian yang bisa dibaca ("Menunggu konfirmasi test → Mulai belajar").
- Kotak isian di kartu putih kini terlihat (gaya `inputIsi`).

### Log 10 Desember 2026 — Sprint R1 (akun dan peran)

**Keputusan baru**
- Status pendaftar dikembalikan dari Mulai belajar (setelah akun ortu dibuat) → siswa **ditandai keluar** dan **akun ortu
  dinonaktifkan** (opsi 1, disetujui user). Bila dikembalikan lagi ke Mulai belajar, siswa dan akun aktif lagi. Siswa tanpa
  akun/rapot tetap dihapus seperti dulu.
- Migrasi `admin_users` → `akun` ditaruh di `schema.sql` (bukan `db-setup.mjs`) supaya sama hasilnya bila dijalankan dari SQL Editor.
- Login admin lewat variabel `ADMIN_USERNAME`/`ADMIN_PASSWORD*` dihapus (semua akun di tabel `akun`); `ADMIN_SESSION_SECRET` tetap cadangan rahasia sesi.
- Ekspor CSV Isi Kelas ikut admin saja (data pribadi, sama dengan ekspor pendaftaran). Guru boleh "Keluarkan & batalkan
  pendaftaran" di Isi Kelas (setara mengubah status), tapi hapus permanen anak hasil impor hanya admin.

**Yang dibuat**
- Skema: tabel `akun`, `log_aktivitas`; kolom `siswa.tanggal_lahir/tanggal_masuk/status/tanggal_selesai/alasan_keluar/akses_sampai`;
  indeks unik siswa jadi parsial (aktif saja). `npm run admin:set` menulis ke `akun`.
- `src/lib/auth.ts` (sesi staf 12 jam dan ortu 30 hari, `versi_sandi`, `wajibStaf`/`wajibOrtu`, cek akses alumni), `akunStore`,
  `logStore`, `ortuStore`, `loginBersama` (rate limit 10 gagal/10 menit per IP dan per username).
- Semua `/api/admin/*` dan `/api/pendaftar*` memakai daftar peran sesuai RAPOT_SPEC bagian 3; menu dashboard per peran.
- Akun ortu otomatis saat Mulai belajar (manual atau ubah status) + kotak "Akun orang tua siap" + pesan WA (sapaan Bunda/Ayah).
- Menu baru: **Data Siswa** (filter, profil, ubah WA/tanggal, tandai keluar, aktifkan lagi, reset sandi ortu, buat akun ortu),
  **Profil Saya** (ganti sandi, tanda tangan: gambar di kanvas atau unggah, latar putih dibuang otomatis), **Akun** (tambah guru,
  ubah, nonaktif, reset, tanda tangan guru mana pun), **Log Aktivitas**.
- Halaman `/masuk`, `/masuk/ganti-sandi`, `/ortu` (beranda sederhana, rapot menyusul R2), API `/api/masuk*`, `/api/ortu/beranda`.
- RAPOT_SPEC bagian 9 poin 1–7: siswa berakun/berapot tidak terhapus (status pendaftar, Isi Kelas, impor "ganti", hapus), Isi Kelas
  dan kapasitas hanya siswa aktif, `dummy-kelas --hapus` ikut menghapus akun/rapot dummy.

**Diuji (Postgres 17 lokal, skema lama → baru dua kali)**: migrasi admin; username `raka07` → `raka0703` → `raka0703-2`; kakak-adik
nomor sama dapat dua akun; tanpa tanggal lahir → angka acak + tanda; username tidak peka huruf besar; wajib ganti sandi (staf dan
ortu); reset menggugurkan sesi lama; 11× salah → 429; guru ke API konten/akun/log/ekspor → 403; tanpa login → 401; cookie ortu
tidak berlaku di API staf dan sebaliknya; status dikembalikan → keluar + akun nonaktif → login ditolak; alumni lewat `akses_sampai`
ditolak; impor "ganti" tidak menghapus siswa berakun. Lint, `tsc`, dan build lolos.

**Produksi**: setelah user membuat cadangan, `npm run db:setup` dijalankan ke Supabase (10 Des): 1 admin pindah ke `akun`, 86 siswa
berstatus aktif (85 tanpa akun ortu: hasil impor/dummy, akun dibuat dari Data Siswa atau impor R4), RLS aktif di tabel baru.

**Belum**: deploy Vercel (situs live masih kode lama; tetap jalan karena `admin_users` tidak dihapus). Pratinjau impor mode "ganti" masih
menganggap semua anak non-pendaftaran terhapus (penyimpanan sudah benar).

## Ringkasan status (fase lama)

| Sprint | Status | Catatan |
|---|---|---|
| Sprint 0 — Fondasi | 🟨 | Next.js di-setup; prototipe statis live di Vercel (deploy manual). Database, auth, hosting produksi belum diputuskan |
| Sprint 1 — Company profile + form | 🟨 | Landing page lengkap jadi (data asli dari spanduk + dummy), papan slot sesi jadi (data dummy); formulir belum |
| Sprint 2 — Admin | ⬜ | |
| Sprint 3 — Pre-test | ⏸️ | Menunggu soal & kunci dari lembaga (Q-G) |
| Sprint 4 — Uji & UAT | ⬜ | |

## Status per kebutuhan

| ID | Fitur | Status |
|---|---|---|
| FR-01 | Profil lembaga | 🟨 struktur jadi; sejarah & visi-misi menunggu W1, W2 |
| FR-02 | Program | 🟨 tampil; kapasitas 6 dan kelas pra sekolah dari spanduk, nama/usia/biaya lain DUMMY (W3, W4, W8) |
| FR-03 | Info pendaftaran | 🟨 alur 4 langkah mulai dari "Pilih sesi"; langkah 4 menunggu W27 dan arti "test class" (PRD T6) |
| FR-04 | Kontak | 🟨 alamat, dua WhatsApp (Rina, Nini), Google Maps tersemat dari spanduk; jam buka masih DUMMY (W7) |
| FR-05 | Galeri | 🟨 tile placeholder; menunggu foto dan izin (W30) |
| FR-06–10 | Formulir & konfirmasi | ⬜ |
| FR-11 | Cek status | ⬜ (keputusan tim) |
| FR-12–18 | Pre-test | ⏸️ (hanya bagian penjelasan di landing page) |
| FR-19–22 | Admin inti | ⬜ |
| FR-23–25 | Admin tambahan | ⬜ |
| FR-26 (usulan) | Papan slot per sesi | 🟨 tampilan jadi (data dummy); data dari database menunggu keputusan DB |
| FR-27 (usulan) | Daftar hanya untuk sesi yang punya slot | 🟨 tombol hanya aktif di sesi kosong (ke WhatsApp); cek di server menunggu formulir + DB |
| FR-28 (usulan) | Admin tandai lulus/keluar, slot terbuka | ⬜ |
| FR-29 (usulan) | Admin kelola sesi dan kapasitas | ⬜ |
| FR-30–35 (usulan) | Daftar tunggu, nomor antrean, tawaran kursi, masuk Isi Kelas, pindah sesi | ✅ diimplementasikan; belum di Bab II |

## Hal yang perlu dibereskan

- [x] Program karangan ("Literasi SD", "Persiapan SMP") sudah diganti placeholder `[ISI-W3]`.
- [x] `lang="id"` di `layout.tsx`.
- [ ] Isi placeholder `[ISI-Wn]` di `src/content/lembaga.ts` dari hasil wawancara 10 Nov.
- [x] `kontak.whatsapp` dan `kontak.mapsUrl` terisi dari spanduk (nomor Rina; Maps dari pencarian alamat). Ganti Maps dengan embed pin resmi bila ada.
- [x] Semua perubahan sampai 20 November sudah di-commit dan di-push, dan prototipe sudah di-deploy ke Vercel.
- [ ] Ganti semua data bertanda `DUMMY` di `src/content/lembaga.ts` dengan data lembaga (jam sesi, nama/usia kelas, biaya, jam buka, sejarah).
- [ ] Tanyakan ke lembaga: arti "test class", izin memakai foto spanduk, aturan slot (satu anak lebih dari satu sesi, daftar tunggu).
- [ ] Hubungkan repo ke Vercel (`vercel git connect`) bila ingin deploy otomatis tiap push. Sekarang deploy manual.
- [ ] Menu HP tetap terbuka setelah satu tautan diketuk (perlu handler kecil di sisi klien).
- [ ] Putuskan tech stack (lihat `SYSTEM_ARCHITECTURE.md` bagian 8).

## Keputusan baru: pendaftaran berbasis slot sesi (permintaan user, 20 November 2026)

- Tiap hari ada beberapa sesi (contoh: 5 sesi mulai pukul 10.00 sampai sore). Tiap sesi punya kapasitas tetap.
- Pendaftaran hanya dibuka untuk sesi yang masih punya slot kosong. Slot kosong baru muncul saat siswa lulus atau keluar.
- Landing page sekarang menampilkan papan slot per hari (`src/components/SlotBoard.tsx`). Datanya DUMMY di `src/content/lembaga.ts`.
- Sudah ditulis sebagai USULAN di `PRD.md` (FR-26..29, NFR-11, KB-10, T4–T6) dan `SYSTEM_ARCHITECTURE.md` (entitas `SESI_BELAJAR`, bagian 5a). **Belum ada di Bab II**: perlu persetujuan tim, lalu samakan.
- Perlu dikonfirmasi ke lembaga: jam sesi, kapasitas tiap sesi, kelas per sesi, apakah satu anak mengambil lebih dari satu sesi per minggu.

## Log sesi

### 10 Desember 2026 (dokumen fase rapot digital)
- Revisi dosen: judul baru dan sistem lebih kompleks (rapot digital, akun orang tua, peran guru). Fokus sistem dulu, laporan menyusul.
- Dokumen baru: `docs/USE_CASES.md` (use case + kasus khusus + default), `docs/RAPOT_SPEC.md` (skema, hak akses, API, aturan, uji).
- Ditulis ulang: `docs/PRD.md`, `docs/DEVELOPMENT_PLAN.md` (sprint R1–R4), bagian ruang lingkup `CLAUDE.md`. `SYSTEM_ARCHITECTURE.md` diberi catatan revisi.
- Keputusan user hari ini: akun ortu dibuat otomatis saat Mulai belajar, login nomor WA (diganti username, lihat di bawah), satu akun banyak anak (dikenali dari nomor WA),
  periode tetap tapi fleksibel, rapot lewat tombol Terbitkan, semua guru boleh isi/ubah nilai, grafik + catatan guru (tanpa kehadiran),
  status "Belum Tercapai", indikator bisa diedit, PDF untuk guru dan ortu, notifikasi WA dengan gambar + tautan, sertifikat + ringkasan
  oleh guru atau admin, lulus diputuskan manual, ubah setelah terbit cukup label Diperbarui, akses alumni 2 tahun, impor Excel.
- Jawaban lanjutan user (10 Des): kelompok indikator dipakai; periode fleksibel (bawaan kuartal kalender); tanpa email, cukup WA;
  **login orang tua pakai username** (bukan nomor WA); sertifikat digital dengan tanda tangan digital yang diinput guru.
- Revisi berikutnya (10 Des): **satu akun per anak** (kakak-adik akun terpisah, tanpa pencocokan nomor), username = nama depan anak + 2 angka
  tanggal lahir, **rapot juga wajib bertanda tangan** digital guru.
- Belum ada perubahan kode. Langkah pertama: Sprint R1 (lihat RAPOT_SPEC bagian 9 untuk perilaku lama yang harus diubah dulu).

### 7 Desember 2026 (FR baru daftar tunggu dan tawaran kursi)
- `PRD.md` ditambah bagian 5.6: FR-30 s.d. FR-34 (daftar ke sesi penuh → daftar tunggu, nomor antrean, kursi yang bisa ditawarkan, tawarkan kursi + `ditawari_pada`, Mulai belajar → Isi Kelas), KB-11, dan T5 diperbarui menjadi "ada daftar tunggu". Ditulis mengikuti fitur yang sudah ada di kode (commit `4b8d3c4`).
- Ditambah FR-35 (admin memindahkan pendaftar ke sesi lain). Prinsip dari user: daftar ke sesi penuh tidak masalah, admin yang berkoordinasi dengan orang tua (tunggu kursi, tawarkan sesi lain, atau solusi lain).
- Masih usulan: perlu disetujui tim dan dimasukkan ke Bab II. KB-10 ("sesi penuh tidak bisa didaftar") perlu disesuaikan dengan FR-30.

### 3 Desember 2026 (deploy Isi Kelas, daftar tunggu, WhatsApp, testimoni)
- Commit `0c44867` dan `4b8d3c4` di-push ke `main` lalu di-deploy ke produksi Vercel (https://bimbel-lensa-baca.vercel.app). Database yang sama dengan lokal (tabel `siswa`, kolom `pendaftar_id`, `pesan_ortu`, `ditawari_pada` sudah ada).
- Dicek di live: beranda, daftar, cek status, berita, admin, dan API slot 200; cek status kode palsu 404 (query jalan); API admin siswa dan ekspor 401 tanpa login; `/api/slots` tidak memuat data anak. Login admin dan klik fitur baru di live belum diuji.

### 3 Desember 2026 (daftar tunggu, teks WhatsApp, testimoni)
- **Daftar tunggu:** nomor antrean per sesi (urut waktu daftar) di daftar dan detail pendaftar; di tab Daftar tunggu ada kotak "Kursi yang bisa ditawarkan" (kursi longgar di Isi Kelas / angka website, jumlah yang menunggu) dengan tombol "Tawarkan ke {nama}" yang membuka WhatsApp berisi tawaran kursi dan mencatat waktu ditawari (kolom baru `pendaftar.ditawari_pada`; jalankan `npm run db:setup`) + notifikasi. Tidak mengubah angka slot website; setelah orang tua setuju, status diubah ke Mulai belajar (otomatis masuk Isi Kelas).
- **Teks WhatsApp** dirapikan di `src/lib/pesanWa.ts`: sapaan menurut hubungan (Bunda/Ayah/Kak/Bapak-Ibu), nada hangat, dan beda untuk tiap status (menunggu, daftar tunggu + urutan antrean, tawaran kursi, mulai belajar, ditolak, dibatalkan). Pesan dari orang tua ke admin (tombol di website, setelah daftar, cek status) juga ramah. Tombol WhatsApp di admin berlabel sesuai status. Tidak ada data pribadi anak selain nama panggilan di pesan ke orang tua.
- **Testimoni:** bagian "Kata orang tua" di beranda (hanya tampil bila ada yang tayang dan berizin) dan menu admin **Testimoni** (kelompok Konten Website) untuk tambah/ubah/hapus/tayangkan. Tayang hanya bila kotak "orang tua sudah mengizinkan" dicentang (dicek juga di server). Data di dokumen konten (tanpa tabel baru) dan sengaja dimulai KOSONG: isinya harus kutipan nyata dari orang tua.

### 3 Desember 2026 (menu Isi Kelas)
- Fitur bantu admin (permintaan user, bukan bagian Bab II): menu **Isi Kelas** untuk melihat dan mengatur anak per pengajar dan sesi (maks. 6 anak per sesi), impor dari Excel (disimpan sebagai CSV), ekspor daftar (bisa diimpor lagi), ekspor jadwal (tabel sesi x pengajar), dan templat.
- Keputusan user: data di tabel baru `siswa` (hanya nama anak, nama ortu, no HP, sesi, catatan; tanpa alamat/tanggal lahir); angka terisi di website otomatis dari daftar ini (jika daftar masih kosong, angka manual lama tetap dipakai); format CSV saja, tanpa pustaka baru.
- Kode: `supabase/schema.sql` (tabel `siswa`, jalankan `npm run db:setup`), `src/lib/siswaStore.ts`, `csv.ts`, `imporSiswa.ts`, API `/api/admin/siswa` (+ `/impor`, `/ekspor`), `KelasEditor.tsx`. Menghapus sesi/pengajar atau mengecilkan kapasitas ditolak bila masih ada anak di dalamnya.
- Diuji dengan data sementara (sudah dihapus): impor titik koma dan koma, kolom salah, duplikat, sesi penuh, 3 penambahan bersamaan ke sesi yang tersisa 1 kursi (hanya 1 lolos), angka terisi otomatis. Tampilan dicek dengan data contoh; alur login dan unduh file belum diuji.
- Tampilan Isi Kelas berupa tabel per tab pengajar (permintaan user). Menu sidebar admin dikelompokkan: Ringkasan | Pendaftaran & Operasional (Pendaftaran, Jadwal & Slot, Isi Kelas, QR Pendaftaran) | Konten Website (Konten Website, Profil Guru, Berita & Update).
- Isi Kelas tersambung ke pendaftaran: status **Mulai belajar** memasukkan anak ke sesinya (kolom baru `siswa.pendaftar_id`; jalankan `npm run db:setup`), status lain mengeluarkannya, menghapus pendaftar juga mengeluarkannya, dan input manual berstatus Mulai belajar ikut masuk. Bila sesi penuh atau sesinya sudah tidak ada di jadwal, perubahan status ditolak dengan pesan. Memindahkan anak dari pendaftaran di Isi Kelas ikut mengubah sesi pendaftarnya. Dua pendaftar uji lama masih memakai id sesi hari lama (`Senin-08.00`, `Selasa-09.30`) sehingga tidak bisa masuk kelas sampai sesinya diganti.
- Menghapus anak yang berasal dari pendaftaran di Isi Kelas harus disetujui admin ("Hapus & batalkan pendaftaran?") dan mengubah status pendaftarnya menjadi Dibatalkan (+ notifikasi), supaya status tidak tertinggal Mulai belajar (keputusan user, 3 Des 2026). Menyimpan perubahan lain pada pendaftar berstatus Mulai belajar tidak lagi memasukkan ulang anak ke kelas; itu hanya terjadi saat status baru menjadi Mulai belajar atau sesinya berubah.
- KEPUTUSAN user (3 Des 2026): angka slot di website/Jadwal & Slot TIDAK otomatis dari Isi Kelas. Alasan: kursi yang kosong di kelas belum tentu langsung dibuka untuk pendaftar baru (daftar tunggu didahulukan), jadi admin yang membuka slot secara manual. Sinkronisasi otomatis dan saklarnya dihapus; Jadwal & Slot hanya menampilkan petunjuk "Isi Kelas: N anak" per sesi (kuning bila kelas lebih longgar dari angka Terisi). Kapasitas 6 per sesi tetap dijaga di Isi Kelas.
- Isi Kelas dan Jadwal & Slot saling tertaut ("Atur sesi", "Lihat isi kelas"), tab pengajar ikut terbawa.
- Data DUMMY: `npm run db:dummy-kelas` mengisi tiap sesi sesuai angka terisi di jadwal (catatan = DUMMY, 85 anak); `npm run db:dummy-kelas -- --hapus` menghapusnya. Anak dummy tidak mengubah angka slot website, tapi hapus sebelum mengimpor data asli.

### 1 Desember 2026 (push dan deploy)
- Commit `96efd01` di-push ke `main`, lalu di-deploy ke produksi Vercel (https://bimbel-lensa-baca.vercel.app) dari salinan bersih commit tersebut.
- Dicek di live: halaman utama, daftar, cek status, berita, admin, dan API slot merespons 200; cek status dengan kode palsu menjawab 404 (query database jalan). Login admin dan unduh poster di live belum diuji.
- Belum diatur di Vercel: `UPSTASH_REDIS_*`, jadi batas percobaan cek status hanya per instance server.

### 30 November 2026 (gabung branch `satria`)
- Commit `595bda4` digabung ke `main` lokal (merge `75e0466`), belum di-push dan belum di-deploy.
- Isi menurut pesan commit: profil pengajar, berita, cek status (`/cek-status`, FR-11), QR pendaftaran, slot per pengajar, smooth scroll (dependensi baru `lenis`).
- `npm install`, lint, dan build lolos. Tampilan dan alur fitur baru belum diuji di browser.
- Catatan dipisah (disetujui user): `catatan_admin` kini internal saja; kolom baru `pesan_ortu` tampil di Cek Status dan ikut di pesan WhatsApp (status mulai belajar/ditolak). CSV memuat keduanya.
- Kolom `pesan_ortu` sudah ditambahkan ke database yang dipakai `.env.local`. Database lain perlu `npm run db:setup` sebelum kode ini dijalankan.
- Teruji di lokal dengan data uji (sudah dihapus): Cek Status menampilkan pesan, tidak mengirim catatan internal. Form di dashboard admin belum diuji di browser.
- Beranda: banner ajakan penutup dipindah ke bawah section Berita (permintaan user).
- Cek Status: hasil dan isian lama dikosongkan saat kode diketik ulang atau halaman ditinggalkan (penting karena `cacheComponents` menyimpan state antar halaman). Diuji di browser dengan respons tiruan.
- Detail berita: latar ungu header ditarik sampai atas layar di belakang navbar. Klik kartu berita (foto/teks) diuji sudah membuka detail, tidak ada perubahan kode.
- Admin > QR: jadi poster A5 (`src/lib/posterQr.ts`, canvas 1748x2480) dengan info lembaga; tombol Download PDF, Download PNG, Cetak. QR terbaca di ketiga varian (poster, poster + foto, kartu). Cetak ke printer dan unduhan lewat dashboard login belum diuji.
- Poster A5 ditata ulang (referensi user): area aman 8,5 mm, foto di bawah judul (bawaan menyala, bisa dimatikan; izin cetak foto tetap harus dikonfirmasi), alur pendaftaran 4 langkah, hanya info penting. Usia ditulis "mulai 4 tahun"; brosur contoh buatan AI menulis 4-7 tahun, perlu dikonfirmasi.
- Poster dirombak lagi (revisi user): kepala ringkas, kolase 3 foto, kotak Keunggulan, Syarat, Gratis, Manfaat, biaya, alur, dan QR. Keunggulan dan Gratis mengikuti menu Konten. Perlu konfirmasi Miss Rina sebelum cetak: CCTV, area bermain, buku dan perlengkapan tulis gratis, daftar syarat pendaftaran (disusun dari isian formulir), izin foto.
- Catatan kenaikan SPP dihapus dari poster dan website (permintaan user): data `konten.biaya.sppCatatan` di database dikosongkan, bawaan di kode juga. Angkanya sempat berbeda (database Rp 25.000, bawaan wawancara Rp 50.000); konfirmasi ke Miss Rina kalau mau ditampilkan lagi.
- Pertanyaan terbuka untuk poster: hari buka, buku/perlengkapan tulis gratis, CCTV (belum dikonfirmasi, tidak dicantumkan); izin cetak foto anak.

### 22 November 2026 (tampilan mobile dirancang ulang)
- Di bawah lebar 768 px, landing page memakai tata letak khusus (komponen dan data sama dengan desktop, jadi isi yang diedit admin tetap sinkron; gaya visual tidak berubah, hanya susunannya). Panjang halaman turun dari sekitar 17 layar ke sekitar 12-13 layar.
- Layar pertama: judul singkat, kartu "slot kosong terdekat", lalu tombol; ilustrasi besar disembunyikan di HP.
- Menu bawah (`BottomNav`): Slot, Kelas, Daftar (menonjol), Tanya, Kontak. Header HP hanya logo dan tombol Daftar.
- Papan slot: chip hari yang bisa digeser, baris sesi satu tampilan dengan tombol di kanan. Kemampuan dan galeri berupa kartu yang bisa digeser. Langkah belajar dan cara mendaftar berupa daftar rapat. Footer diringkas.
- Formulir `/daftar` di HP dibagi 3 langkah (Data anak, Data wali, Pilih sesi) dengan validasi per langkah; di tablet/desktop tetap satu halaman penuh.
- Catatan uji: emulator panel browser memotong elemen `fixed` di bawah layar, jadi menu bawah hanya terverifikasi lewat DOM dan satu tangkapan dengan posisi disesuaikan; perlu dicek di HP sungguhan.

### 22 November 2026 (pindah ke Supabase/PostgreSQL)
- Penyimpanan JSON lokal diganti PostgreSQL (Supabase) lewat `DATABASE_URL` dan driver `postgres` (dependensi baru). Tabel: `pendaftar`, `notifikasi`, `admin_users`, `app_settings` (dokumen jadwal, konten, rahasia sesi), `galeri_foto` (foto sebagai bytea). Skema di `supabase/schema.sql`; semua tabel RLS aktif tanpa kebijakan sehingga kunci publik Supabase tidak bisa mengaksesnya.
- Akun admin sekarang di database (hash scrypt), dibuat dengan `npm run admin:set`; sesi divalidasi terhadap database (cache 10 detik). Variabel `ADMIN_*` tinggal sebagai cadangan.
- Perubahan jadwal dan konten memakai transaksi dengan kunci baris (`for update`), kode pendaftaran dijamin unik oleh batasan UNIQUE.
- Halaman publik tetap tampil dengan data bawaan jika database tidak terjangkau; formulir menjawab 503 yang ramah.
- Skrip: `db:setup` (tabel), `admin:set` (akun), `db:import-json` (pindahkan data lama dari `data/`).
- Klien database memakai `max_pipeline: 1` (wajib untuk pooler Supabase: tanpa itu query bersamaan bisa macet tanpa pesan galat) dan `serverExternalPackages: ["postgres"]` di `next.config.ts` (tanpa itu server dev sangat lambat). Perubahan jadwal/konten diantrekan per proses di `ubahDokumen`.
- Diuji terhadap PostgreSQL 18 (PGlite) lokal: seluruh skenario API lama lulus, ditambah injeksi SQL, 8 perubahan jadwal paralel, 12 pendaftaran paralel (kode unik), dan DB mati. Sudah diuji terhadap proyek Supabase sungguhan (22 Nov 2026) dengan akun admin sementara yang dihapus setelahnya.

### 22 November 2026 (konten website bisa diedit admin)
- Menu admin baru **Konten Website**: SPP dan biaya pendaftaran (angka + catatan SPP), daftar Fasilitas, daftar Bonus gratis (tambah, hapus, urutkan; maks. 12 baris), dan foto galeri (unggah JPG/PNG/WebP maks. 4 MB, **maks. 8 foto**, edit keterangan, geser urutan, hapus).
- Penyimpanan sementara di `data/konten.json` dan `data/galeri/` (foto unggahan disajikan lewat `/api/galeri/<uuid>`; jenis file dicek dari isinya). Landing dan `/daftar` membaca lewat `getKonten()` (`use cache` + tag `konten`), dan cache dibuang saat admin menyimpan, jadi perubahan langsung tampil tanpa deploy.
- Landing: bagian "Suasana belajar" dibuat bergaya foto polaroid dengan selotip, rata tengah untuk 1-8 foto.
- Upload memakai badan mentah (bukan multipart) karena Next memperlakukan POST multipart sebagai Server Action dan membatasi 1 MB.
- Dicatat: menjalankan `npm run build` saat `npm run dev` hidup dapat merusak cache `.next` dev (rute baru 404). Restart `npm run dev` bila terjadi.

### 22 November 2026 (input manual oleh admin)
- Pendaftar sekarang punya `sumber`: `form` (formulir online) atau `manual` (diinput admin). Data lama otomatis bersumber `form`.
- Admin: tombol "+ Tambah manual" di menu Pendaftaran membuka formulir dengan kolom yang sama seperti formulir online, ditambah status awal dan catatan admin, serta konfirmasi persetujuan data dari orang tua. API: `POST /api/admin/pendaftar` (wajib login). Validasi dibagi dengan formulir publik lewat `src/lib/validasiPendaftar.ts`.
- Tabel pendaftar menampilkan lencana sumber dan ada saringan sumber; ekspor CSV punya kolom Sumber.

### 22 November 2026 (bagian belakang: keamanan, status, jadwal, kode, CSV)
- **Keamanan admin:** kata sandi dan secret bawaan dihapus dari `adminAuth.ts`. Akun admin disimpan sebagai hash di `data/admin.json` (di-ignore git), dibuat dengan `npm run admin:set -- <username> "<kata-sandi>"`; cadangan lewat env (`.env.example`) untuk hosting serverless. Kata sandi bisa berupa hash scrypt (`npm run admin:hash -- "kata-sandi"` ke `ADMIN_PASSWORD_HASH`). Tanpa env, login mengembalikan 503. Hanya percobaan login yang gagal dihitung: maks. 10 per 10 menit per IP.
- **Anti-spam:** honeypot (ditolak diam-diam), Cloudflare Turnstile diverifikasi di server (`NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`; di produksi tanpa kunci pendaftaran ditolak), batas 5 pengajuan per jam per IP, token waktu pengisian, validasi server (panjang teks, nomor HP, usia 3-12 tahun), deteksi duplikat 30 hari. Rate limit memakai Upstash Redis lewat REST jika `UPSTASH_REDIS_REST_URL/TOKEN` diisi (tahan di server serverless); tanpa itu memakai memori proses (cukup untuk lokal saja).
- **Formulir:** tambah kolom hubungan (ibu/ayah/saudara); sesi penuh boleh dipilih dan masuk Daftar tunggu; setelah kirim tampil kode pendaftaran acak 8 karakter (tanpa 0/O/1/I/L) dan teks konfirmasi. Data anak tidak lagi dikirim lewat tautan WhatsApp atau URL; respons publik hanya berisi kode dan status.
- **Status:** Menunggu konfirmasi, Daftar tunggu, Diterima, Mulai belajar, Ditolak, Dibatalkan. Data lama (`dikonfirmasi`) dimigrasi otomatis.
- **Jadwal dan slot:** angka terisi diubah admin secara manual (tidak otomatis dari pendaftar). Admin bisa menambah/menghapus hari (4, 5, 6, atau 7 hari), menambah/mengubah/menghapus sesi, kapasitas maks. 6. Website (papan slot, kartu hero, kartu kelas, tanggal "Diperbarui") dan formulir membaca data yang sama dari `/api/slots`.
- **Admin:** dashboard ditulis ulang di `AdminDashboard.tsx` dan `JadwalEditor.tsx`: cari, saring status dan sesi, ubah status, catatan admin, tombol WhatsApp dengan pesan sesuai status, ekspor CSV (`/api/admin/pendaftar/export`, sel diawali rumus dinetralkan).
- **Pengujian:** skrip uji API (akses tanpa login 401, login, validasi, honeypot, duplikat, daftar tunggu, status, CSV, tambah/hapus hari, rate limit, logout) lulus di server lokal; lint dan build lolos.
- **Belum:** penyimpanan masih file JSON di `data/` (tidak jalan di Vercel; menunggu keputusan database); Turnstile baru diuji dengan kunci uji Cloudflare; Upstash belum diuji dengan akun sungguhan.

### 22 November 2026 (gabung branch `satria`: /daftar dan /admin)
- Digabung ke branch `merge-satria` (belum ke `main`): halaman `/daftar`, `/admin`, API, dan `src/lib` dari satria. Landing page tetap versi main; `page.tsx`, `SlotBoard.tsx`, `lembaga.ts` memakai versi main, dengan perubahan kecil: tombol daftar mengarah ke `/daftar?sesi=...`, slot diambil dari `/api/slots`.
- Dibersihkan: lingkaran di `PastelBackdrop`, menu "Tentang", klaim "gratis biaya pendaftaran", nomor WA uji coba (`whatsappPendaftaran`), angka terisi awal dikembalikan ke data contoh.
- Lint dan build lolos; `/api/pendaftar`, `/api/admin/*` mengembalikan 401 tanpa login.
- **Belum sesuai spesifikasi revisi (perlu dikerjakan):** kata sandi dan secret bawaan di `adminAuth.ts` harus dihapus; penyimpanan masih JSON lokal (tidak jalan di Vercel); Turnstile belum ada; rate limit masih di memori; status hanya `menunggu`/`dikonfirmasi`; sesi penuh belum bisa masuk daftar tunggu; kode pendaftaran acak dan ekspor CSV belum ada; slot terisi masih otomatis dari pendaftar dikonfirmasi (keputusan: diubah admin).

### 21 November 2026 (revisi Fase 1: koreksi konten)
- Berdasarkan spesifikasi revisi dan wawancara lanjutan Miss Rina. Keputusan user: pre-test dihapus total, harga per kelas disembunyikan (tampil SPP Rp 250.000 dan biaya daftar Rp 50.000), nomor WhatsApp tetap nomor Rina, **Fase 2 (formulir online) ditunda**, fokus landing page dan admin dulu.
- `lembaga.ts` dan `page.tsx`: hapus bagian pre-test, Kelas Privat, klaim gratis biaya pendaftaran, nomor WA kedua, "2019"; pasang berdiri 1 Agustus 2023, jam 08.00–17.30, Instagram @bimbelensabaca, usia mulai 4 tahun, sertifikat dan video perpisahan, materi persiapan SD; alur daftar 4 langkah baru; papan slot diberi catatan "perkiraan" dan "Diperbarui" (tanggal masih DUMMY); sesi penuh menawarkan "Tanya daftar tunggu".
- Dokumen `PRD`, `SYSTEM_ARCHITECTURE`, `DEVELOPMENT_PLAN` diberi catatan revisi di atas; belum ditulis ulang. Lint dan build lolos.
- **Menunggu keputusan:** stack backend untuk halaman admin (database + login); TODO konfirmasi Miss Rina ada sebagai komentar `TODO(konfirmasi Miss Rina)` di `lembaga.ts`.

### 20 November 2026 (versi final sesi ini)
- **Slot sesi**: `src/components/SlotBoard.tsx` (tab Senin–Sabtu, kotak terisi/kosong, tombol "Daftar sesi ini" ke WhatsApp, sesi penuh "Ditutup sementara"); data `jadwal`/`ringkasSlot` di `lembaga.ts`. Kartu "slot kosong terdekat" di hero memakai data yang sama.
- **Data spanduk** masuk (`SPANDUK`): alamat, kontak Rina dan Nini, maks. 6 murid per sesi, fasilitas, bonus gratis, kelas pra sekolah. Bagian baru "Fasilitas dan bonus", pita berjalan berisi fasilitas/bonus, Google Maps tersemat (iframe).
- **UI**: tetap palet "Permen" (violet/pink/mint/lemon, Baloo 2 + DM Sans), ditambah kedalaman: tombol 3D tebal (`.chunky`), kartu berlapis (`.lapis`), bagian slot latar gelap, hero latar buku tulis bergaris (`.kertas`) dengan bentuk melayang, footer 4 kolom. Wave pembatas dicoba lalu dihapus (permintaan user).
- **FAQ** jadi tab per topik (Slot, Pendaftaran, Belajar) lewat `src/components/FaqTabs.tsx`, tanpa tombol chat. Tombol WhatsApp dikurangi jadi satu per bagian.
- **Review agen UI/UX** diterapkan: warna tepi tombol (bug urutan CSS), tilt kartu kembali saat hover, tombol sentuh 44px, pita berhenti saat disorot/difokus, kontras tab.
- **Hosting prototipe**: https://bimbel-lensa-baca.vercel.app (Vercel, akun nairajie, deploy manual). Tulisan "Prototipe" di footer sudah dihapus dari kode 22 Des 2026 (yang live masih versi lama sampai di-deploy ulang).
- **Berikutnya:** isi data DUMMY dari lembaga; putuskan database dan auth; formulir pendaftaran yang memilih sesi (cek kapasitas di server); dashboard admin dengan tandai lulus/keluar.

### 20 November 2026 (data dari foto spanduk lembaga)
- Data asli dari spanduk masuk ke `src/content/lembaga.ts` (bertanda `SPANDUK`): alamat Ruko Tiban Global Blok E No. 5 (Sekupang, Batam),
  dua kontak WhatsApp (Rina, Nini), maks. 6 murid per sesi, 5 fasilitas, 4 bonus gratis (biaya pendaftaran, test class, buku belajar, perlengkapan tulis), kelas pra sekolah.
- Kapasitas semua sesi jadi 6 (sebelumnya Lanjutan 8, itu dummy). Bagian baru "Fasilitas dan bonus", dua tombol WhatsApp, tombol Google Maps dari alamat.
- Perlu dicek ke lembaga: apa itu "test class" dan apa bedanya dengan tes langsung; nama dan usia kelas selain pra sekolah; jam buka; foto spanduk dipakai untuk publik atau tidak.
- Landing page: ditambah bagian "Slot kosong per sesi" (tab hari, kotak kursi terisi/kosong, tombol daftar per sesi, sesi penuh ditutup).
- Hero diperkaya (ilustrasi balok huruf + kartu slot kosong terdekat), footer dibuat 4 kolom seimbang, bagian kontak diberi peta ilustrasi contoh.
- Gaya visual tetap ungu/pastel (Baloo 2 + DM Sans) sesuai pilihan user. Sempat dicoba gaya lain, dibatalkan.
- Data dummy kelas diubah: jadwal tidak lagi per hari, tapi per sesi (lihat `jadwal` di `lembaga.ts`).

### 20 November 2026 (hero dibersihkan, halaman dipanjangkan)
- Bubble dekoratif di hero dihapus (permintaan user).
- Tiga bagian baru di `page.tsx`: "Begini anak belajar di sini" (`alurBelajar`), "Pre-test singkat" (`preTest`, label "Segera hadir", sesuai D9: dua jalur, ringkasan per aspek, bukan penentu), "Suasana belajar" (`galeri`, tile placeholder `[ISI-FOTO]`), plus ajakan penutup sebelum Kontak. Data baru ada di `src/content/lembaga.ts`.
- `alurBelajar` masih DUMMY (cocokkan dengan cara mengajar Miss Rina); soal pre-test tetap menunggu lembaga (Q-G); foto galeri menunggu dokumentasi lembaga.

### 20 November 2026 (revisi palet dan font)
- **Palet dan font diganti ke arah "Permen"** (dipilih user): violet `#6a4be0`, pink `#ffd1e3`, mint `#cdf3e5`, lemon `#ffe66d`, latar `#fbf8ff`/`#ece6fd`, teks `#2b2350`; font Baloo 2 (judul) + DM Sans (isi). Menggantikan palet hijau/oranye dan Fraunces/Plus Jakarta Sans.
- **Semua border dan garis dihapus** (permintaan user): kartu, header, FAQ, tombol dipisahkan oleh warna isi dan bayangan lembut (`shadow-card`, `shadow-pop`). Garis buku di kartu kemampuan juga dihapus.
- File berubah: `globals.css`, `layout.tsx`, `page.tsx`. Isi dan data lembaga tidak diubah. Lint dan build lolos.
- Catatan kontras: teks di panel violet memakai putih penuh (bukan transparan); `violet` di atas `pink`/`lilac` hanya untuk teks besar atau tebal.

### 20 November 2026 (versi awal playful, sudah digantikan)
- **Gaya visual landing page dibuat lebih playful** (mengikuti design system "Design System Lensa Baca" di claude.ai): tombol, navigasi, stiker dan harga berbentuk pil; kartu bersudut besar dengan border 2px dan bayangan tebal; tint pastel baru `blush`, `mint`, `butter` (Membaca, Menulis, Berhitung); judul Fraunces dengan sumbu SOFT/WONK dan kata kunci bergaris gelombang; header pil melayang; gerak pegas pada tombol dan kartu (mati bila reduced-motion).
- File berubah: `globals.css`, `layout.tsx` (axes font), `page.tsx`. Isi dan data lembaga tidak diubah. Usia kelas dipindah dari daftar detail ke stiker di atas nama kelas.
- Lint dan `npm run build` lolos.

### 19 November 2026
- **Landing page satu halaman** (`src/app/page.tsx`): header + navigasi, hero, Tentang, Program, Cara Mendaftar, Kontak, footer. Responsif, warna amber.
- Semua data lembaga dipindah ke `src/content/lembaga.ts`. Data yang belum ada ditampilkan sebagai kotak merah `[ISI-Wn]`.
- Mode gelap otomatis dihapus supaya tampilan konsisten; font memakai Geist.
- Lint dan TypeScript lolos. `npm run build` belum dicek di Mac.
- Database & hosting ditunda (keputusan user).
- Proyek Next.js 16 + React 19 + TypeScript + Tailwind 4 sudah dibuat (`create-next-app`, 1 commit awal).
- Draf landing page awal di `page.tsx` (hero, 3 kartu program, bagian pendaftaran) dan judul/deskripsi di `layout.tsx`.
- Dibuat `CLAUDE.md` (konteks untuk Claude Code) dan dokumen di `docs/`: PRD, SYSTEM_ARCHITECTURE, DEVELOPMENT_PLAN, DEVELOPMENT_PROGRESS.
- **Berikutnya:** isi data lembaga dari wawancara, cek tampilan di HP, lalu formulir pendaftaran (UI dulu, simpan data setelah database dipilih).
