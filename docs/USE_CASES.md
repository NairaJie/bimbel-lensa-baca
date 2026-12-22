# Use Case — Sistem Pendaftaran dan Rapot Digital Lensa Baca

> Dibuat 10 Desember 2026, setelah revisi dosen (judul baru: **Pengembangan Sistem Pendaftaran dan Rapot Digital**).
> Dokumen ini daftar semua use case, termasuk kasus khusus yang perlu ditangani sebelum development.
> Pasangan dokumen: `PRD.md` (kebutuhan), `RAPOT_SPEC.md` (spesifikasi teknis), `DEVELOPMENT_PLAN.md` (sprint).
> Penanda: **[KEPUTUSAN]** sudah diputuskan user. **[DEFAULT]** usulan default, dipakai kalau user tidak mengubah.
> **[TANYA]** perlu jawaban user/Miss Rina sebelum fitur itu dikerjakan.

---

## 1. Aktor

| Aktor | Siapa | Login | Catatan |
|---|---|---|---|
| Pengunjung | Calon orang tua, masyarakat | Tidak | Lihat company profile, daftar online, cek status pakai kode |
| Orang tua | Orang tua/wali siswa yang **sudah mulai belajar** | Ya, **username + kata sandi** (username dibuat sistem) | Hanya melihat data anaknya sendiri. **Satu akun = satu anak** (kakak-adik punya akun masing-masing) |
| Guru | 3 pengajar (termasuk Miss Rina) | Ya, username + kata sandi | Akses: pendaftaran, data siswa, penilaian, rapot, kelulusan. **Tidak** bisa ubah konten website, akun, indikator, periode |
| Admin | Miss Rina (owner) | Ya, username + kata sandi | Semua akses guru + konten website, akun, indikator, periode |
| Sistem | Proses otomatis | – | Membuat akun orang tua, menyalin nilai, membatasi akses alumni |

Prinsip: pengecekan hak akses selalu di server, bukan hanya menyembunyikan menu.

---

## 2. Peta use case

```mermaid
flowchart LR
  P([Pengunjung]) --- UP1[Lihat company profile]
  P --- UP2[Daftar online tanpa akun]
  P --- UP3[Cek status pendaftaran]
  O([Orang tua]) --- UO1[Login & ganti sandi]
  O --- UO2[Lihat rapot & riwayat]
  O --- UO3[Lihat grafik & catatan guru]
  O --- UO4[Unduh PDF rapot & sertifikat]
  O --- UO5[Lihat tagihan SPP & kirim bukti bayar]
  G([Guru]) --- UG1[Kelola pendaftaran]
  G --- UG2[Isi nilai & catatan]
  G --- UG3[Terbitkan rapot & kirim WA]
  G --- UG4[Luluskan siswa & sertifikat]
  A([Admin]) --- UA1[Semua fitur guru]
  A --- UA2[Kelola akun guru & orang tua]
  A --- UA3[Kelola indikator & periode]
  A --- UA4[Kelola konten website]
  A --- UA5[Kelola data master anak]
  A --- UA6[Kelola pembayaran SPP]
```

---

## 3. Akun dan akses (UC-A)

### UC-A01 Akun orang tua dibuat otomatis saat anak mulai belajar — Must
- **Pemicu:** guru/admin mengubah status pendaftar menjadi **Mulai belajar** (status yang sudah ada = "siswa aktif"). [KEPUTUSAN]
- **Alur:** anak masuk Isi Kelas (sudah ada) → sistem membuat **satu akun orang tua untuk anak itu**:
  - **Username otomatis = nama depan anak + 2 angka tanggal lahir** (hari), huruf kecil, contoh Raka lahir 7 Maret → `raka07`. [KEPUTUSAN 10 Des]
  - Bentrok (sudah ada `raka07`) → tambah 2 angka bulan lahir: `raka0703`; masih bentrok → tambah angka urut `raka0703-2`.
  - Siswa tanpa tanggal lahir (misal ditambah manual tanpa tanggal lahir) → admin diminta mengisi tanggal lahir dulu, atau sistem memakai 2 angka acak dan memberi tanda.
  - Kata sandi sementara 8 karakter (tanpa 0/O/1/I/L), wajib diganti saat login pertama. Karena username mudah ditebak, keamanan bergantung pada kata sandi + batas percobaan login.
- **Hasil di layar admin:** kotak "Akun orang tua siap" berisi username, kata sandi sementara (tampil **sekali**), tombol **Kirim via WhatsApp** ke nomor orang tua (teks berisi alamat login, username, kata sandi sementara).
- **Kasus khusus:**
  - Nomor WA di pendaftaran salah ketik → admin ubah nomor di data siswa sebelum kirim (UC-A06).
  - Status dikembalikan dari Mulai belajar ke status lain sebelum ada rapot → akun tetap ada tapi anak dilepas dari akun; akun tanpa anak aktif tidak bisa login. [DEFAULT]
  - Siswa yang ditambah manual di Data Siswa (tanpa pendaftaran) → akun dibuat dengan tombol **Buat akun orang tua** per siswa.

### UC-A02 Kakak-adik dan dua orang tua — Must
- **Kakak-adik = akun berbeda**, satu akun per anak. [KEPUTUSAN 10 Des] Orang tua dengan dua anak menerima dua username (misal `raka07` dan `alya15`).
- Ayah dan ibu melihat anak yang sama dengan **akun yang sama** (username dan sandi dibagi di keluarga).
- Tidak ada pencocokan nomor WA dan tidak ada fitur menautkan anak. Nomor WA hanya dipakai untuk mengirim pesan.
- Status pendaftar dikembalikan dari Mulai belajar sebelum ada rapot → akun anak itu dinonaktifkan. [DEFAULT]

### UC-A03 Login orang tua — Must
- Masuk di `/masuk` dengan **username** + kata sandi (username tidak peka huruf besar/kecil).
- Login pertama atau setelah reset → wajib ganti kata sandi (min. 8 karakter, tidak sama dengan sementara).
- Gagal login dibatasi (maks. 10 per 10 menit per IP dan per username), pesan galat tidak membocorkan apakah username terdaftar.
- Lupa username → sama dengan lupa kata sandi (UC-A04); admin bisa melihat username di data akun.
- Akun nonaktif / alumni kedaluwarsa → pesan ramah + tombol WhatsApp admin.

### UC-A04 Lupa kata sandi — Must
- Tidak ada OTP/SMS (butuh biaya). Halaman login punya tautan **Lupa kata sandi?** → tombol WhatsApp ke admin dengan teks siap kirim. [DEFAULT]
- Admin/guru membuka akun → **Reset kata sandi** → kata sandi sementara baru tampil sekali + tombol kirim WA. Sesi lama orang tua otomatis tidak berlaku.

### UC-A05 Kelola akun guru — Must (admin saja)
- Tambah guru (nama, username, kata sandi sementara), nonaktifkan, reset sandi. Opsional ditautkan ke nama pengajar di jadwal (untuk saringan "Siswa saya").
- Guru yang nonaktif: tidak bisa login, tapi namanya tetap tercatat di nilai dan rapot lama.
- Miss Rina = admin; peran admin mencakup semua kemampuan guru.
- Admin tidak bisa menonaktifkan dirinya sendiri dan harus selalu ada minimal 1 admin aktif.

### UC-A06 Ubah nomor WA orang tua — Must
- Orang tua ganti nomor → staf ubah nomor WA di data siswa. Login tidak terpengaruh (pakai username).
- Admin bisa mengubah username (tetap harus unik), misalnya bila nama panggilan anak berbeda dari nama di data.

### UC-A07 Akses guru dibatasi — Must
- Menu yang tampil untuk guru: Ringkasan, Pendaftaran, Isi Kelas, Data Siswa, Penilaian/Rapot, Kelulusan.
- Disembunyikan **dan ditolak di server (403)**: Konten Website, Profil Guru, Berita, Testimoni, Galeri, QR, Jadwal & Slot, Akun, Indikator, Periode.
- Di pendaftaran guru boleh: lihat, cari, ubah status, catatan, WhatsApp, input manual. Tidak boleh: hapus pendaftar dan ekspor CSV (data pribadi). [DEFAULT]

### UC-A08 Log aktivitas — Should
- Dicatat: login staf, buat/reset akun, ubah nilai, terbit/tarik rapot, luluskan, sertifikat, ubah indikator. Dilihat admin. Berguna untuk Bab IV (keamanan) dan menjawab "siapa yang ubah nilai ini?".

---

## 4. Data siswa (UC-S)

### UC-S01 Data siswa lengkap — Must
- Tabel `siswa` (Isi Kelas) diperluas: tanggal lahir, tanggal masuk, status (**aktif / lulus / keluar**), tanggal selesai.
- Data dari pendaftaran ikut terbawa (nama, tanggal lahir, orang tua, nomor WA, sesi).
- Halaman **Data Siswa**: cari, saring (status, sesi, pengajar), buka profil siswa → ringkasan rapot, akun orang tua tertaut, riwayat.

### UC-S02 Siswa keluar (bukan lulus) — Must
- Guru/admin klik **Tandai keluar** + alasan singkat. Siswa keluar dari Isi Kelas (kursi terbuka seperti sekarang), data dan rapot tetap disimpan.
- **Penting:** siswa yang sudah punya rapot **tidak boleh dihapus permanen** dari tombol biasa (sekarang mengubah status pendaftar menghapus baris `siswa`; ini harus diubah, lihat RAPOT_SPEC bagian 9).
- Akses orang tua siswa keluar: sama dengan alumni, 2 tahun. [DEFAULT]

### UC-S03 Impor/ekspor data siswa — DIPINDAH ke Data Siswa [KEPUTUSAN 11 Des]
- Impor dan ekspor CSV kembali, tapi **di menu Data Siswa** (bukan Isi Kelas), hanya Master. Ekspor mengikuti saringan status.
  Impor: unduh templat → pilih file → pratinjau (akan ditambah / sudah ada dan dilewati / perlu diperbaiki) → simpan semua atau
  tidak sama sekali. Anak dengan nama + nomor HP yang sudah tercatat dilewati. Kapasitas sesi dicek. Akun orang tua tidak dibuat
  otomatis untuk anak hasil impor (buat per anak di detail).

### UC-S03 (lama) Impor data siswa lama (Excel) — DIHAPUS [KEPUTUSAN 10 Des]
- Dihapus atas permintaan user. **Data Siswa menjadi data master anak**: anak ditambah dan diubah di Data Siswa (atau otomatis
  dari pendaftaran). Menu **Isi Kelas** hanya menampilkan anak per pengajar dan sesi dari data master, bisa pindah sesi, dan
  mengunduh **jadwal kelas PDF** (sesi + nama anak, tanpa nomor HP). Impor dan ekspor CSV Isi Kelas dihapus.
- Catatan lama (tidak berlaku lagi):
- Memperluas impor yang sudah ada (CSV dari Excel): kolom tambahan tanggal lahir, tanggal masuk, nomor WA orang tua.
- Setelah impor: opsi **Buat akun orang tua untuk semua siswa yang belum punya** → daftar kata sandi sementara bisa diunduh (CSV) atau dikirim satu per satu lewat WA.
- Kasus: baris duplikat, nomor WA kosong (siswa tetap masuk, akun tidak dibuat), tanggal format Indonesia (dd/mm/yyyy), sesi penuh.
- Mode "ganti semua" tidak boleh menghapus siswa yang sudah punya rapot atau akun.
- Nilai rapot periode lalu tidak diimpor (mulai dari periode pertama di sistem). [DEFAULT]

### UC-S06 Siswa nonaktif sementara [KEPUTUSAN 11 Des]
- Status baru **nonaktif** (terpisah dari keluar): untuk cuti/berhenti sebentar. Bisa dari Data Siswa atau tombol ikon di Isi Kelas,
  wajib alasan singkat + konfirmasi. Anak keluar dari Isi Kelas (kursi terbuka), data dan rapot tetap, **akun orang tua tetap aktif
  tanpa batas akses**. Tidak muncul di Kelulusan; tidak bisa dibuatkan rapot baru. Bisa diaktifkan lagi (guru/Master) atau ditandai keluar.
- Isi Kelas tidak punya tombol hapus; "hapus" dari kelas = nonaktifkan.

### UC-S04 Pindah sesi / pengajar — Must (sudah ada)
- Tidak memengaruhi rapot. Rapot milik siswa, bukan kelas.

### UC-S05 Siswa kembali belajar setelah keluar — Could
- Admin klik **Aktifkan lagi** → status aktif, rapot lama tetap tersambung, akun orang tua aktif lagi.

---

## 5. Indikator dan periode (UC-I)

### UC-I01 Kelola indikator — Must (admin)
- Tambah, ubah teks, ubah urutan, **nonaktifkan** (tidak dihapus bila sudah pernah dinilai).
- Data awal = 12 indikator dari Miss Rina (lihat RAPOT_SPEC bagian 4). Teks akan disempurnakan, jadi harus mudah diedit.
- Rapot yang **sudah terbit** menyimpan salinan (snapshot) indikator, sehingga perubahan tidak mengubah rapot lama.
- Rapot **draf** selalu memakai daftar indikator aktif terbaru.
- Kelompok indikator (Membaca, Menulis, Berhitung, Persiapan SD) untuk grafik per aspek. [KEPUTUSAN 10 Des] Pembagian awal di RAPOT_SPEC bagian 4, bisa diubah admin.

### UC-I02 Kelola periode — Must (admin)
- Periode tetap per 3 bulan, tapi tanggal diatur admin (nama, tanggal mulai, tanggal selesai). [KEPUTUSAN]
- Tombol **Buat periode berikutnya** mengisi otomatis 3 bulan setelah periode terakhir (bisa diubah).
- Aturan: periode tidak boleh tumpang tindih; satu siswa satu rapot per periode.
- Periode bisa **ditutup**: setelah ditutup, draf tidak bisa diisi lagi, rapot terbit masih bisa dikoreksi oleh admin. [DEFAULT]
- Titik mulai periode belum diketahui, jadi dibuat fleksibel. [KEPUTUSAN 10 Des] Usulan bawaan saat admin membuat periode pertama: kuartal kalender (Jan–Mar, Apr–Jun, Jul–Sep, Okt–Des), tetapi nama dan tanggal bebas diubah.

---

## 6. Penilaian dan rapot (UC-R)

### UC-R01 Isi nilai per siswa — Must
- Guru pilih periode → pilih siswa → tiap indikator pilih **Tercapai / Belum Tercapai / –** (Belum dinilai) → tulis catatan guru → **Simpan draf**.
- Tampilan: satu layar per siswa, tombol tiga pilihan besar, tersimpan tanpa pindah halaman, tombol **Siswa berikutnya**.

### UC-R02 Isi nilai cepat satu kelas (grid) — Should
- Untuk 90 siswa × 12 indikator, isi satu-satu lambat. Tampilan tabel: baris siswa (satu sesi/pengajar), kolom indikator, klik sel untuk berganti status (– → Tercapai → Belum → –).
- Tombol **Tandai semua siswa sesi ini Tercapai** untuk satu indikator (dengan konfirmasi).

### UC-R03 Nilai periode lalu dibawa ke periode baru — Must
- Saat draf periode baru dibuat, indikator yang sudah **Tercapai** di rapot terbit terakhir otomatis terisi Tercapai (kemampuan yang sudah tercapai tidak hilang). Sisanya mulai dari "–". [DEFAULT]
- Guru tetap bisa mengubahnya. Jika guru menurunkan Tercapai → Belum Tercapai, sistem meminta konfirmasi.

### UC-R04 Siswa masuk di tengah periode — Must
- Tetap mendapat rapot di periode itu; indikator yang belum diukur bertanda "–". Guru bisa memilih **Lewati periode ini** untuk siswa yang baru masuk beberapa hari. [DEFAULT]

### UC-R05 Dua guru mengubah rapot yang sama bersamaan — Must
- Pakai nomor versi. Simpan kedua ditolak dengan pesan "Rapot ini baru diubah oleh Miss X. Muat ulang untuk melihat perubahan." Tidak ada perubahan yang hilang diam-diam.

### UC-R06 Terbitkan rapot — Must
- Tombol **Terbitkan** per siswa dan **Terbitkan semua yang siap** per sesi/periode. [KEPUTUSAN]
- Sebelum terbit, sistem memperingatkan bila semua indikator masih "–" atau catatan guru kosong (tidak memblokir).
- **Rapot wajib bertanda tangan** [KEPUTUSAN 10 Des]: guru/admin yang belum menyimpan tanda tangan digital tidak bisa menerbitkan, diarahkan ke **Profil Saya**. Rapot memakai tanda tangan guru yang menerbitkan.
- Setelah terbit: snapshot dibuat, rapot terlihat orang tua, muncul tombol kirim WA (UC-N01).

### UC-R07 Ubah nilai setelah terbit — Must
- Guru/admin boleh mengubah (keputusan D23). Rapot menampilkan "Diperbarui 12 Jan 2027". Tidak ada notifikasi ulang otomatis. [KEPUTUSAN]
- Semua perubahan tercatat di log (siapa, kapan, dari apa ke apa).

### UC-R08 Tarik kembali rapot — Should
- Untuk kesalahan berat (misal rapot salah siswa). Rapot kembali jadi draf dan hilang dari akun orang tua. Wajib isi alasan, dicatat di log. Guru dan admin. [DEFAULT]

### UC-R09 Pantau progres penilaian — Should
- Di halaman Penilaian: "Periode Jan–Mar 2027: 54 terbit, 20 draf, 16 belum dimulai" + saringan per pengajar/sesi. Membantu Miss Rina tahu siapa yang belum dinilai.

### UC-R10 Unduh rapot PDF (guru) — Must
- Dari halaman rapot, guru/admin bisa unduh PDF A4 (logo, identitas siswa, periode, tabel indikator + status, catatan guru, legenda status, tempat dan tanggal terbit, **nama dan tanda tangan digital guru**). Rapot di akun orang tua juga menampilkan tanda tangan.
- **Cetak massal:** unduh rapot satu sesi sekaligus (satu PDF banyak halaman). Could.

---

## 7. Notifikasi (UC-N)

### UC-N01 Kirim pemberitahuan rapot lewat WhatsApp — Must
- Setelah terbit, tombol **Kirim ke orang tua via WhatsApp**.
- **Di HP:** sistem membuat **gambar kartu rapot** (PNG) lalu memakai fitur bagikan HP (Web Share) sehingga gambar + teks + tautan langsung terkirim ke WA. [KEPUTUSAN: notif ada gambar dan tautan]
- **Di laptop:** gambar diunduh otomatis lalu WhatsApp terbuka dengan teks + tautan; admin tinggal menempel gambar.
- Tautan mengarah ke halaman rapot di akun orang tua (harus login). Pratinjau tautan di WA memakai gambar umum Lensa Baca **tanpa data anak**.
- Dicatat waktu dikirim, jadi admin tahu siapa yang belum dikabari.

### UC-N02 Pemberitahuan di dalam akun orang tua — Must
- Label **Baru** pada rapot yang belum dibuka. Sistem mencatat **kapan orang tua pertama kali membuka** rapot; guru melihat "Dilihat orang tua 12 Jan" atau "Belum dilihat".

### UC-N03 Notifikasi email — TIDAK DIBUAT
- [KEPUTUSAN 10 Des] Notifikasi cukup lewat WhatsApp. Email masuk Saran Bab VI.

### UC-N04 Pengingat akses alumni hampir habis — Should
- 30 hari sebelum akses habis, akun orang tua menampilkan banner "Akses berakhir 1 Mar 2029, unduh rapot dan sertifikat sekarang". Admin bisa kirim WA pengingat dari daftar alumni.

---

## 8. Monitoring orang tua (UC-M)

### UC-M01 Beranda orang tua — Must
- [KEPUTUSAN 15 Des] Berbentuk dashboard bermenu: Ringkasan, Absensi, Rapot, Perkembangan, Sertifikat, Konsultasi, Pembayaran SPP, Akun & Sandi. Tautan `/ortu#spp` dan `/ortu#konsultasi` langsung membuka menunya.
- Kartu ringkas anak: rapot terbaru (periode, jumlah tercapai dari total), tombol Lihat rapot, grafik singkat, catatan guru terbaru.

### UC-M02 Lihat rapot dan riwayat — Must
- Daftar rapot per periode (yang terbit saja). Rapot menampilkan semua indikator dengan status dan legenda: Tercapai, Belum Tercapai, – (belum diukur/dinilai).

### UC-M03 Grafik perkembangan — Should
- Garis/batang "jumlah indikator tercapai per periode". Plus **linimasa kemampuan**: "Mengenal huruf kecil a–z, tercapai sejak Apr–Jun 2027". Mudah dibaca orang tua awam.
- [KEPUTUSAN 21 Des] Grafik dibuat tiga (pilihan user A+B+C) karena satu grafik garis membingungkan:
  A. **Capaian per aspek** (bar mendatar per kelompok indikator, rapot terbaru; tanpa kelompok = "Lainnya").
  B. **Donat status** semua kemampuan di rapot terbaru: Tercapai, Belum tercapai, Belum dinilai, dengan persen di tengah.
  C. **Garis antarperiode** tetap, tapi baru tampil bila rapot terbit ≥2 periode; sebelumnya muncul kalimat penjelas. Tiga kotak angka di atas garis dihapus.

### UC-M04 Unduh PDF — Must
- Orang tua unduh rapot PDF tiap periode dan sertifikat (bila lulus).

### UC-M05 Privasi — Must
- Orang tua hanya bisa membuka data anak pemilik akunnya. Mengganti ID di URL ke anak lain harus ditolak (404). Wajib ada skenario uji.

---

## 9. Kelulusan dan alumni (UC-L)

### UC-L01 Luluskan siswa — Must
- Guru/admin klik **Luluskan** pada siswa (keputusan manual, bukan otomatis dari nilai). [KEPUTUSAN]
- Bila masih ada indikator Belum Tercapai, tampil peringatan (tidak memblokir).
- Siswa keluar dari Isi Kelas (kursi terbuka), status lulus, tanggal lulus tercatat.

### UC-L02 Sertifikat kelulusan — Should
- Diterbitkan oleh guru atau admin. [KEPUTUSAN] Sertifikat **digital** (PDF), tidak dicetak khusus.
- Isi: nama anak, nomor sertifikat (misal `LB/2027/001`), tanggal lulus, kalimat kelulusan, nama guru penerbit + **tanda tangan digital guru**.
- **Tanda tangan:** tiap guru/admin menyimpan tanda tangannya sekali di menu Profil Saya, dengan **menggambar di layar** (kanvas) atau **unggah gambar** (PNG/JPG, latar putih dibuat transparan). Dipakai otomatis di sertifikat dan rapot PDF.
- **Admin juga bisa mengatur tanda tangan semua guru** dari menu Akun: lihat, gambar/unggah, ganti, atau hapus tanda tangan guru mana pun (misal guru kesulitan mengunggah sendiri, atau guru sudah tidak aktif). Setiap perubahan dicatat di log. [KEPUTUSAN 10 Des]
- Mengganti tanda tangan tidak mengubah rapot/sertifikat yang sudah terbit: snapshot menyimpan salinan tanda tangan saat terbit. [DEFAULT] Guru yang belum punya tanda tangan tidak bisa menerbitkan sertifikat maupun rapot. [KEPUTUSAN 10 Des]
- Teks kelulusan: bawaan "telah menyelesaikan program Calistung di Bimbingan Belajar Lensa Baca", bisa diubah admin di pengaturan. [DEFAULT]
- PDF A4 landscape, dapat diunduh guru dan orang tua.
- Guru/admin bisa melihat **pratinjau** sebelum terbit (bercap CONTOH) dan melihat sertifikat yang sudah terbit tanpa mengunduh. [KEPUTUSAN 22 Des]
- Opsional: kode QR verifikasi yang membuka halaman publik "Sertifikat sah: R*** A***, lulus 12 Juni 2027" (nama disamarkan). Could.

### UC-L03 Ringkasan belajar — Should
- Dibuat otomatis saat lulus: tanggal masuk–lulus, lama belajar, jumlah periode, linimasa kapan tiap indikator tercapai, catatan penutup guru (diisi guru). Ikut di PDF sertifikat (halaman 2) dan di akun orang tua.

### UC-L04 Akses alumni 2 tahun — Should
- Orang tua alumni masih bisa login dan melihat rapot lama sampai **2 tahun setelah tanggal lulus/keluar**, lalu akun otomatis tidak bisa dipakai (dicek saat login, tanpa jadwal otomatis). [KEPUTUSAN 2 tahun, DEFAULT dihitung dari tanggal lulus]
- Data tidak dihapus otomatis. Admin bisa menghapus permanen data alumni (Could, dengan konfirmasi berlapis).

---

## 9a. Konsultasi (UC-K) [KEPUTUSAN 15 Des]

Tindak lanjut rapot. Pengajuannya online lewat akun, konsultasinya tatap muka di bimbel.

### UC-K01 Tanggal pembagian rapot — Must (admin)
- Diisi per periode di Indikator & Periode (boleh menyusul, maks. 60 hari setelah periode selesai). Tidak mengubah kapan rapot terlihat:
  rapot tetap terlihat orang tua begitu diterbitkan.

### UC-K02 Orang tua mengajukan konsultasi — Must
- Dibuka dari tanggal pembagian sampai 7 hari setelahnya, dan hanya bila rapot anak di periode itu sudah terbit. [KEPUTUSAN]
- Isi: hal yang ingin dibahas (dropdown, ada "Lainnya" untuk tulis sendiri), hari (kalender), jam. Tanggal yang bisa dipilih: besok sampai 14 hari ke depan. [DEFAULT]
- Harus disetujui guru: setujui, tolak dengan alasan, atau usulkan jam lain. [KEPUTUSAN]

### UC-K03 Guru mengajukan konsultasi ke orang tua — Must
- Boleh kapan saja, tidak terikat pembagian rapot. [KEPUTUSAN] Tanggal sampai 30 hari ke depan. [DEFAULT]
- Orang tua mengonfirmasi hadir, meminta jam lain, atau menyatakan tidak bisa. Anak yang orang tuanya belum punya akun tidak bisa diajukan. Di tampilan istilahnya "Ajukan konsultasi", bukan "undang". [KEPUTUSAN 15 Des]

### UC-K04 Jam konsultasi — Must
- Senin–Jumat, 30 menit: 11.30, 12.00, 17.30, 18.00 (di sela Sesi 2–3 dan setelah sesi terakhir). Jam yang bentrok dengan sesi pengajar
  otomatis tidak ditawarkan.
- Satu jam hanya untuk satu anak per pengajar; terkunci sejak guru mengusulkan jam atau menyetujui. Satu konsultasi berjalan per anak.

### UC-K05 Pemberitahuan dan hasil — Must
- Status tampil di beranda orang tua; guru melihat pengingat di Ringkasan dan angka di menu. Guru bisa mengabari lewat WA (topik tidak ditulis di WA).
- Setelah orang tua mengajukan atau meminta jam lain, ada tombol WA ke Miss Rina (nomor di `kontak.whatsapp`) untuk memberi tahu. [KEPUTUSAN 15 Des]
- Setelah jamnya lewat, guru menandai selesai dan boleh menulis catatan hasil (terlihat orang tua).
- Guru hanya melihat anak di jadwalnya (`akun.nama_pengajar`), Master melihat semua.
- Tidak dibuat: pengingat otomatis, sinkron kalender, video call.

---

## 9b. Pembayaran SPP (UC-B) [KEPUTUSAN 15 Des]

Hanya mencatat status. Uang tetap dibayar di luar sistem (cash, QRIS, atau transfer); tidak ada payment gateway.

### UC-B01 Atur pembayaran SPP — Must (admin)
- Satu tanggal jatuh tempo untuk semua anak (1–28), bulan pertama yang ditagih, rekening, dan gambar QRIS. Nominal memakai SPP di Konten Website.
- Penagihan **belum berjalan sampai admin menyimpan pengaturan ini**, supaya data rekening tidak perlu dikarang dan anak lama tidak langsung Telat.
- Bulan pertama hanya bisa dipilih yang jatuh temponya belum lewat, dan terkunci setelah tagihan pertama dibuat.

### UC-B02 Tagihan bulanan otomatis — Must
- Dibuat 7 hari sebelum jatuh tempo untuk semua anak aktif, saat halaman SPP dibuka (tanpa penjadwal). Bulan yang terlewat disusulkan.
- Anak baru ditagih mulai bulan setelah bulan masuknya. Anak nonaktif, keluar, atau lulus tidak ditagih.
- Nominal dan jatuh tempo disalin saat tagihan dibuat; perubahan pengaturan tidak mengubah tagihan lama.

### UC-B03 Lihat tagihan — Must (orang tua)
- Beranda menampilkan nominal, jatuh tempo, status (Belum dibayar, Telat, Sedang dicek, Lunas), cara bayar, dan riwayat. Hanya anak sendiri.

### UC-B04 Bayar dan kirim bukti — Must (orang tua)
- Transfer/QRIS: pilih cara bayar, unggah foto bukti (wajib), status jadi Sedang dicek, lalu ada tombol WA ke Miss Rina. Bukti bisa diganti sebelum dicek.
- Cash: bayar di bimbel, admin yang mencatat lunas.

### UC-B05 Pengingat dan peringatan — Must
- Banner di beranda orang tua mulai H-7, berubah jadi peringatan setelah lewat jatuh tempo. Tidak ada denda dan rapot tetap bisa dibuka.
- Admin bisa mengingatkan lewat WA (klik manual per anak); bulan sebelumnya yang belum dibayar ikut disebut.

### UC-B06 Cek dan catat pembayaran — Must (admin saja, guru tidak punya akses)
- Terima bukti → Lunas; tolak dengan alasan → orang tua bisa kirim ulang. Catat cash/transfer/QRIS langsung jadi Lunas.
- Ubah nominal per anak, bisa diberlakukan untuk bulan berikutnya. Lunas bisa dibatalkan dengan alasan.
- [KEPUTUSAN 21 Des] Status **Dibebaskan dihapus** (belum pernah dipakai). Anak dengan keringanan cukup diubah nominalnya (minimal Rp 1.000).
- Semua perubahan tercatat di log. Anak dengan riwayat pembayaran tidak bisa dihapus.

### UC-B07 Pilih bulan dan catat manual — Must (admin) [KEPUTUSAN 15 Des]
- Bulan dipilih lewat kalender bulan dan tahun (bukan dropdown), ke belakang maupun ke depan. Tiap bulan diberi tanda: perlu dicek, belum bayar, atau lunas.
- Di bulan mana saja, anak aktif yang belum punya catatan bisa dicatat satu atau banyak sekaligus: sudah bayar (cara bayar, tanggal) atau belum bayar;
  nominal boleh berbeda dari SPP sekarang. Daftar tidak disaring dari tanggal masuk.
- Orang tua hanya melihat yang sudah dicatat. Yang belum dicatat tidak dianggap telat.
- Salah catat di luar tagihan otomatis bisa dihapus, kecuali sudah ada bukti dari orang tua. Tagihan otomatis hanya bisa dibatalkan lunasnya.

### UC-B08 Bayar beberapa bulan sekaligus — Must [KEPUTUSAN 15 Des]
- Satu pembayaran untuk 1–12 bulan, termasuk bulan depan (bayar di muka). Admin mencatat bulan berurutan; bila salah satu bulan sudah dicatat, semuanya batal disimpan.
- Orang tua memilih jumlah bulan, melihat totalnya, dan mengirim satu bukti. Bila tidak ada tagihan, ada tombol Bayar SPP lebih awal. Bulan lama yang belum
  dicatat admin tidak ditawarkan.
- Admin cukup sekali menerima atau menolak untuk semua bulan. Bila ditolak, bulan depan yang ikut terkirim dihapus lagi dan tagihan berjalan kembali Belum bayar.
- Bulan yang sudah dibayar di muka tidak ditagih lagi saat tagihan otomatis dibuat.

### UC-B09 Rekap SPP tahunan — Must (admin) [KEPUTUSAN 15 Des]
- Tab Tahunan: satu baris per anak, satu kolom per bulan. Centang = sudah bayar, silang = belum bayar, jam = perlu dicek, kotak kosong = belum dicatat.
- Jangka waktu satu tahun (Januari–Desember) atau rentang bulan pilihan, paling panjang 24 bulan.
- Di ujung baris ada total yang sudah dibayar dan jumlah bulannya; di bawah ada total per bulan dan total semua. Hanya yang lunas dihitung.
- Tanda silang dan kotak kosong bisa diklik untuk mencatat pembayaran; tanda lain membuka bulan itu di tab Bulanan.
- Berisi semua anak aktif, ditambah anak tidak aktif yang punya catatan di rentang itu.

---

## 9c. Absensi (UC-H) [KEPUTUSAN 15 Des]

### UC-H01 Catat absensi harian — Should (guru, admin)
- Status Hadir, Tidak Hadir, atau Izin (izin boleh diberi catatan, maks. 200 karakter). Satu catatan per anak per tanggal, bisa diubah atau dikosongkan.
- Guru hanya kelas miliknya (akun harus ditautkan ke nama pengajar); Master semua kelas. Dicek di server.
- Tanggal yang akan datang boleh diisi [KEPUTUSAN 15 Des], misalnya izin yang sudah diketahui.

### UC-H02 Rekap absensi — Should (guru, admin)
- Per minggu, bulan, atau rentang tanggal pilihan; jumlah tiap status dan persentase hadir per anak.

### UC-H03 Absensi di akun orang tua — Should
- Orang tua melihat persentase hadir dan riwayat anaknya sendiri.

---

## 9d. Struktur menu admin (UC-U) [KEPUTUSAN 20 Des]

Admin dirapikan karena terlalu banyak menu dan pengaturan tersebar. **Alur dulu, UI belakangan.**

### UC-U01 Menu kerja dan Pengaturan dipisah — Must
- Prinsip: **menu kerja = aksi harian**, **Pengaturan = aturan yang jarang diubah**. Menu kerja tidak memuat form pengaturan; cukup tautan kecil ⚙ ke bagian Pengaturan yang relevan.
- Struktur menu Master:

| Grup | Menu | Isi |
|---|---|---|
| – | Beranda | Pengganti "Ringkasan" |
| – | Pendaftaran | Daftar pendaftar; QR Pendaftaran jadi tombol di sini (bukan menu) |
| Siswa | Data Siswa | Semua anak + tampilan "Per kelas" (menggantikan menu Isi Kelas); akun orang tua ada di detail anak |
| Siswa | Absensi | Tetap |
| Siswa | Kelulusan | Tanpa form teks sertifikat |
| Rapot | Penilaian | Tetap |
| Rapot | Konsultasi | Tanpa form tanggal pembagian (tautan ⚙ saja) |
| – | Pembayaran SPP | Tanpa form pengaturan SPP (tautan ⚙ saja) |
| Website | Halaman, Profil Guru, Berita, Testimoni | Konten yang tampil di website. **Profil guru website tetap terpisah** dari data pengajar |
| Pengaturan | Lembaga & Biaya | Nominal SPP, biaya pendaftaran, nomor WA |
| Pengaturan | Pengajar & Jadwal | Satu data pengajar: nama, sesi, hari, kapasitas, akun login (opsional), tanda tangan |
| Pengaturan | Pembayaran SPP | Jatuh tempo, bulan pertama, rekening, QRIS |
| Pengaturan | Rapot | Indikator, periode, tanggal pembagian rapot |
| Pengaturan | Sertifikat | Teks kelulusan |
| Pengaturan | Akun Staf | Akun Master dan guru saja |
| Pengaturan | Log Aktivitas | Tetap |

- **Profil Saya** pindah ke menu avatar di pojok (ganti nama, sandi, tanda tangan sendiri), bukan item sidebar.
- Guru hanya melihat Beranda, Pendaftaran, Siswa, Rapot, dan Profil Saya. Pengaturan, Website, dan SPP disembunyikan dan ditolak server (403).
- Tiap menu punya URL sendiri (misalnya `/admin/siswa`, `/admin/pengaturan/rapot`) supaya refresh dan tombol Back tidak kembali ke Beranda. [DEFAULT]
- Tidak memakai kalimat penjelas "Di sini kamu bisa…" di bawah judul halaman. [KEPUTUSAN]
- [KEPUTUSAN 21 Des] **Isi Beranda** (staf), dari atas ke bawah:
  1. Empat kartu angka (bisa diklik ke menunya): Siswa aktif + sisa kursi, SPP bulan berjalan (terkumpul dari ditagih, hanya Master),
     Rapot periode berjalan (terbit dari total), Pendaftaran (menunggu test + daftar tunggu). Kartu angka paling atas atas permintaan user.
  2. **Perlu tindakan**: daftar tugas yang angkanya lebih dari nol saja — sesi hari ini yang sudah mulai tapi belum selesai diabsen,
     konsultasi perlu dijawab, bukti SPP perlu dicek (Master), pendaftar menunggu test, sesi yang punya kursi untuk daftar tunggu,
     tagihan SPP telat (Master), rapot belum terbit bila periode berakhir ≤14 hari, rapot terbit belum dikabari WA, alumni tanpa sertifikat.
     Bila kosong: "Semua beres".
  3. **Absensi hari ini** per jam sesi (chip per pengajar: selesai / belum lengkap / belum mulai) dan **Konsultasi 7 hari ke depan** (yang disetujui).
  - Guru: tanpa SPP; absensi dan konsultasi hanya kelasnya sendiri (disaring di server). Angka rapot dan kelulusan masih tingkat lembaga.
  - Daftar "Mulai belajar" dan kartu "Total pengajuan" dihapus dari Beranda. "Akun orang tua belum pernah masuk" pindah ke Data Siswa
    (catatan + saringan "Lihat daftarnya").
  - [DEFAULT] Hari belajar dianggap Senin–Jumat (sama seperti konsultasi); Sabtu/Minggu Beranda menulis "bukan hari belajar".

### UC-U02 Sistem harus jalan dengan satu akun Master — Must
- Lembaga bisa saja hanya memakai **satu akun Master** tanpa akun per guru. Semua alur (penilaian, terbit rapot, sertifikat, absensi, konsultasi)
  wajib bisa dikerjakan penuh dari akun Master. Akun guru tetap didukung tapi opsional.
- Data pengajar tidak bergantung pada adanya akun login: pengajar boleh ada tanpa akun.

### UC-U03 Pengajar dan akun jadi satu data — Must
- Pengajar (nama di jadwal) dan akun login guru disatukan di Pengaturan › Pengajar & Jadwal; tidak lagi ditautkan lewat ketik nama yang sama.
- Pengajar adalah data sendiri (tabel `pengajar`). Sesi, akun guru, dan konsultasi menunjuk lewat id, jadi nama pengajar bisa diganti
  (ikon pensil di Pengaturan › Pengajar & Jadwal) tanpa memutus akses guru atau riwayat konsultasi. Satu pengajar maksimal satu akun.
  Pengajar boleh tanpa akun (cocok dengan aturan satu akun Master, UC-U02). [Selesai 20 Des]
- Profil guru di website (foto, deskripsi) **tetap terpisah** di menu Website. [KEPUTUSAN]

### UC-U04 Slot terisi dihitung otomatis — Must
- Kapasitas tiap sesi diatur di Pengaturan › Pengajar & Jadwal. Angka **terisi = jumlah anak aktif di sesi itu** dari Data Siswa; tidak diisi manual lagi.
- Sisa slot di website = kapasitas − anak aktif − pendaftar di daftar tunggu sesi itu. Kursi lepas disimpan dulu untuk daftar tunggu
  (admin menawarkannya dari Pendaftaran › Daftar tunggu), baru dibuka untuk pendaftar baru bila daftar tunggu kosong. [KEPUTUSAN 20 Des]
- Pindah, nonaktif, keluar, atau lulus di Data Siswa, serta perubahan status daftar tunggu, langsung mengubah angka slot.
- Admin bisa menutup pendaftaran satu sesi secara manual (centang "Tutup pendaftaran sesi ini"); website menampilkannya penuh dan
  pendaftar baru masuk daftar tunggu. [DEFAULT 20 Des]
- Pendaftar berstatus "Menunggu konfirmasi test" belum mengurangi slot (sama seperti sebelumnya). [TANYA: perlu ikut dihitung?]

### UC-U05 Tanda tangan — Must
- Rapot dan sertifikat tetap memakai **tanda tangan penerbit** (akun yang menerbitkan), sesuai keputusan 10 Des. [KEPUTUSAN 20 Des]
  Bila hanya satu akun Master dipakai, semua rapot bertanda tangan Master.
- Master boleh mengatur tanda tangan semua akun (Pengaturan › Pengajar & Jadwal); tiap akun juga bisa mengatur miliknya di Profil Saya.

---

## 10. Modul lama yang terdampak

| Modul | Perubahan |
|---|---|
| Pendaftaran online | Tetap tanpa akun. Status Mulai belajar sekarang juga memicu akun orang tua (UC-A01) |
| Cek status | Tetap pakai kode. Bila status Mulai belajar, tampil ajakan "Akun orang tua sudah disiapkan, hubungi admin bila belum menerima" |
| Isi Kelas | Hanya menghitung siswa **aktif**; lulus/keluar tidak dihapus tapi diganti status |
| Login admin | Jadi login staf (admin + guru) dengan menu sesuai peran |
| Konten website | Admin saja |
| Beranda publik | Tambah tombol **Masuk Orang Tua** di header/footer dan bagian singkat "Rapot digital" |

---

## 11. Pertanyaan terbuka

Semua [TANYA] sudah dijawab user (10 Des 2026): kelompok indikator dipakai; periode fleksibel dengan bawaan kuartal kalender;
notifikasi cukup WA (tanpa email); login orang tua pakai username; sertifikat digital dengan tanda tangan digital guru.
Yang masih bisa dikonfirmasi ke Miss Rina tanpa menahan development: teks kelulusan resmi, tanggal periode pertama.
Semua [DEFAULT] dipakai bila tidak ada keberatan.

[TANYA] Miss Rina untuk SPP (15 Des): tanggal jatuh tempo tiap bulan, nomor rekening dan atas nama, gambar QRIS, bulan pertama yang ditagih.
Pencatatan pembayaran SPP (UC-B) **bukan** tambahan di luar scope; tidak perlu dilaporkan terpisah ke Bu Fara. [KEPUTUSAN 21 Des]
