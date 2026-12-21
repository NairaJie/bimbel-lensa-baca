# PRD — Sistem Pendaftaran dan Rapot Digital Lensa Baca

> Ditulis ulang 10 Desember 2026 setelah revisi dosen. Versi lama (dengan pre-test, FR-01..35) ada di riwayat git.
> Judul baru: **Pengembangan Sistem Pendaftaran dan Rapot Digital** (scope tetap Bimbel Lensa Baca).
> Detail use case: `USE_CASES.md`. Detail teknis: `RAPOT_SPEC.md`. Bab II laporan akan disesuaikan dengan dokumen ini.

## 1. Ringkasan

Lensa Baca adalah bimbel calistung milik Miss Rina (berdiri 1 Agustus 2023), sekitar 90 siswa, 3 pengajar termasuk Miss Rina,
Senin–Jumat 08.00–17.30, SPP Rp250.000, biaya pendaftaran Rp50.000. Sebelumnya belum ada website, pendaftaran datang langsung,
dan perkembangan anak belum dilaporkan secara terstruktur dan digital ke orang tua.

Produk: website dengan
1. **Company profile** yang isinya dikelola admin.
2. **Pendaftaran online** tanpa akun (jalur tambahan; datang langsung tetap ada), slot sesi, daftar tunggu.
3. **Dashboard staf** untuk admin dan guru dengan hak akses berbeda.
4. **Rapot digital**: penilaian per 3 bulan berdasarkan indikator calistung, diterbitkan ke **akun orang tua**, bisa diunduh PDF.
5. **Monitoring orang tua**: riwayat rapot, grafik perkembangan, catatan guru.
6. **Kelulusan**: sertifikat dan ringkasan belajar.

## 2. Masalah

| ID | Masalah |
|---|---|
| P1 | Informasi lembaga belum bisa diakses mandiri secara daring |
| P2 | Pendaftaran hanya bisa datang langsung, pencatatan di kertas |
| P3 | Perkembangan kemampuan anak belum tercatat terstruktur per periode |
| P4 | Orang tua tidak punya akses mandiri untuk memantau perkembangan anak |
| P5 | Bukti kelulusan dan riwayat belajar anak belum terdokumentasi |

## 3. Pengguna dan peran

| Peran | Akses |
|---|---|
| Pengunjung | Company profile, daftar online, cek status pakai kode. Tanpa akun |
| Orang tua | Login username (dibuat sistem). Hanya data anak sendiri: rapot terbit, grafik, catatan, PDF, sertifikat. Satu akun per anak (kakak-adik akun terpisah) |
| Guru | Pendaftaran (tanpa hapus/ekspor), data siswa, penilaian, rapot, kelulusan. Tidak bisa konten website, akun, indikator, periode |
| Admin (Miss Rina) | Semua akses guru + konten website, akun, indikator, periode, log |

## 4. Ruang lingkup

**Termasuk:** semua fitur di bagian 5. Tampilan utama desktop (untuk laporan), tetap responsif di HP.
**Tidak termasuk (Saran Bab VI):** pre-test online, pembayaran online lewat payment gateway (SPP hanya dicatat statusnya, lihat 5.9), OTP/SMS, aplikasi mobile native,
notifikasi WA otomatis lewat API berbayar, email, penempatan kelas otomatis dari nilai.

## 5. Kebutuhan fungsional

Prioritas: **M** wajib, **S** sebaiknya, **C** bila waktu cukup. Status: ✅ sudah ada, ⬜ baru.

### 5.1 Company profile (CP)
| ID | Kebutuhan | P | Status |
|---|---|---|---|
| CP-01 | Profil, program, biaya, fasilitas, alur daftar, kontak, peta | M | ✅ |
| CP-02 | Admin mengubah konten (biaya, fasilitas, bonus, galeri, profil guru, berita, testimoni berizin) | M | ✅ |
| CP-03 | Papan slot per sesi (angka diatur admin) | M | ✅ |
| CP-04 | Tombol "Masuk Orang Tua" dan penjelasan singkat rapot digital | M | ⬜ |

### 5.2 Pendaftaran (PD)
| ID | Kebutuhan | P | Status |
|---|---|---|---|
| PD-01 | Formulir tanpa akun + validasi + persetujuan data anak (UU 27/2022) + anti-spam | M | ✅ |
| PD-02 | Kode pendaftaran + halaman konfirmasi + cek status | M | ✅ |
| PD-03 | Sesi penuh → daftar tunggu, nomor antrean, tawaran kursi, pindah sesi | S | ✅ |
| PD-04 | Staf mengelola pendaftar: cari, saring, status, catatan, WA, input manual | M | ✅ |
| PD-05 | Ekspor CSV, hapus pendaftar (admin saja) | S | ✅ (perlu batas peran) |
| PD-06 | Status Mulai belajar memasukkan anak ke Isi Kelas dan menyiapkan akun orang tua | M | ✅ / ⬜ akun |

### 5.3 Akun dan akses (AK)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| AK-01 | Login semua peran dengan username + kata sandi (username orang tua dibuat otomatis), logout, kata sandi ter-hash | M | A03 |
| AK-02 | Akun orang tua dibuat otomatis per anak saat Mulai belajar; username = nama anak + 2 angka tanggal lahir | M | A01, A02 |
| AK-03 | Wajib ganti kata sandi sementara; reset oleh staf; sesi lama gugur | M | A03, A04 |
| AK-04 | Admin mengelola akun guru; ubah username dan nomor WA orang tua | M | A05, A06 |
| AK-05 | Hak akses per peran dicek di server (guru tidak bisa konten/akun/indikator/periode) | M | A07 |
| AK-06 | Log aktivitas | S | A08 |

### 5.4 Data siswa (DS)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| DS-01 | Data siswa: identitas, orang tua, sesi, tanggal masuk, status aktif/lulus/keluar | M | S01 |
| DS-02 | Tandai keluar tanpa menghapus data dan rapot; aktifkan lagi | M | S02, S05 |
| DS-03 | ~~Impor siswa dari Excel (CSV)~~ dihapus 10 Des; Data Siswa = data master anak, Isi Kelas unduh jadwal PDF | – | S03 |

### 5.5 Rapot digital (RP)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| RP-01 | Admin mengelola indikator (tambah, ubah, urutan, nonaktif) | M | I01 |
| RP-02 | Admin mengelola periode 3 bulanan (tanggal fleksibel, tidak tumpang tindih, bisa ditutup) | M | I02 |
| RP-03 | Guru mengisi status tiap indikator: Tercapai / Belum Tercapai / – (belum dinilai) + catatan guru | M | R01 |
| RP-04 | Draf periode baru membawa indikator Tercapai dari rapot terakhir | M | R03 |
| RP-05 | Penyimpanan aman dari dua guru mengubah bersamaan | M | R05 |
| RP-06 | Terbitkan (per siswa dan massal); hanya rapot terbit yang terlihat orang tua; snapshot | M | R06 |
| RP-07 | Ubah setelah terbit (label Diperbarui + log), tarik kembali, lewati periode | M | R07, R08, R04 |
| RP-08 | Progres penilaian per periode | S | R09 |
| RP-09 | Isi nilai cepat per sesi (grid) | S | R02 |
| RP-10 | Unduh rapot PDF oleh guru dan orang tua; rapot wajib bertanda tangan digital guru | M | R06, R10, M04 |

### 5.6 Notifikasi dan monitoring (MN)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| MN-01 | Kirim pemberitahuan rapot via WhatsApp berisi gambar kartu rapot + tautan | M | N01 |
| MN-02 | Tanda Baru dan catatan kapan orang tua membuka rapot | M | N02 |
| MN-03 | Beranda orang tua, riwayat rapot | M | M01, M02 |
| MN-04 | Grafik perkembangan dan linimasa kemampuan | S | M03 |
| MN-05 | Email | Tidak dibuat (cukup WA) | N03 |

### 5.7 Kelulusan (KL)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| KL-01 | Guru/admin meluluskan siswa (keputusan manual) | M | L01 |
| KL-02 | Sertifikat kelulusan digital (PDF) bernomor dengan tanda tangan digital guru | S | L02 |
| KL-03 | Ringkasan belajar selama di Lensa Baca | S | L03 |
| KL-04 | Akses orang tua alumni 2 tahun, lalu otomatis berakhir; pengingat | S | L04, N04 |

### 5.8 Konsultasi (KS)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| KS-01 | Admin mengatur tanggal pembagian rapot per periode | M | K01 |
| KS-02 | Orang tua mengajukan konsultasi maks. 7 hari setelah pembagian rapot, dengan persetujuan guru | M | K02 |
| KS-03 | Guru mengajukan konsultasi ke orang tua kapan saja; orang tua mengonfirmasi atau meminta jam lain | M | K03 |
| KS-04 | Jam konsultasi tidak dobel dan tidak bentrok dengan sesi mengajar | M | K04 |
| KS-05 | Status, kabar lewat WA (dua arah, orang tua ke Miss Rina), dan catatan hasil konsultasi | M | K05 |

### 5.9 Pembayaran SPP (SP)
| ID | Kebutuhan | P | UC |
|---|---|---|---|
| SP-01 | Admin mengatur tanggal jatuh tempo, bulan mulai, rekening, dan QRIS | M | B01 |
| SP-02 | Tagihan bulanan dibuat otomatis untuk anak aktif, 7 hari sebelum jatuh tempo | M | B02 |
| SP-03 | Orang tua melihat tagihan, status, dan riwayat SPP anaknya | M | B03 |
| SP-04 | Orang tua mengirim bukti transfer/QRIS; pembayaran cash dicatat admin | M | B04, B06 |
| SP-05 | Pengingat H-7 dan peringatan telat di akun orang tua; pengingat WA manual dari admin | M | B05 |
| SP-06 | Admin menerima/menolak bukti dan mengubah nominal (status Dibebaskan dihapus 21 Des) | M | B06 |
| SP-07 | Admin memilih bulan lewat kalender dan mencatat pembayaran bulan mana saja secara manual, satu atau banyak anak | M | B07 |
| SP-08 | Satu pembayaran untuk beberapa bulan sekaligus, termasuk bulan depan, oleh admin maupun orang tua | M | B08 |
| SP-09 | Rekap SPP per anak per bulan (satu tahun atau rentang pilihan) dengan tanda centang/silang dan total yang sudah dibayar | M | B09 |

### 5.10 Absensi (AB)

| ID | Kebutuhan | Prioritas | UC |
|---|---|---|---|
| AB-01 | Guru mencatat absensi harian (hadir, tidak hadir, izin + catatan) untuk kelasnya; Master untuk semua kelas | S | H01 |
| AB-02 | Rekap absensi per minggu, bulan, atau rentang tanggal | S | H02 |
| AB-03 | Orang tua melihat absensi anaknya sendiri | S | H03 |

## 6. Kebutuhan nonfungsional

| ID | Target |
|---|---|
| NFR-01 Keamanan | Semua area staf/ortu wajib login; hash scrypt; rate limit login; cookie httpOnly; aman dari injeksi/XSS/CSRF |
| NFR-02 Privasi | Orang tua hanya melihat anaknya (uji IDOR); data minimal; persetujuan data anak; log perubahan nilai |
| NFR-03 Integritas | Rapot terbit tidak berubah karena perubahan indikator; tidak ada perubahan nilai yang hilang diam-diam |
| NFR-04 Usability | Bahasa sederhana; guru bisa mengisi rapot satu siswa < 2 menit; orang tua bisa membuka rapot tanpa bantuan |
| NFR-05 Kompatibilitas | Desktop utama (laporan), responsif HP; Chrome, Edge, Safari, Firefox terbaru |
| NFR-06 Ketersediaan | Live di Vercel + Supabase |
| NFR-07 Skala | ± 90 siswa, 3 guru, 4 periode per tahun |

## 7. Alur utama

1. Orang tua daftar online → admin/guru proses (test class, bayar, konfirmasi via WA) → status Mulai belajar.
2. Sistem membuat/menautkan akun orang tua → staf mengirim info login via WA.
3. Tiap periode: guru isi nilai + catatan → terbitkan → kirim kartu rapot via WA → orang tua login, lihat, unduh PDF.
4. Saat anak lancar: guru/admin luluskan → sertifikat + ringkasan → orang tua bisa mengakses selama 2 tahun.

## 8. Kriteria keberhasilan

| ID | Kriteria | Target |
|---|---|---|
| KB-01 | Semua kebutuhan M terimplementasi | 100% |
| KB-02 | Skenario black box (RAPOT_SPEC bagian 10) | 100% valid |
| KB-03 | Uji hak akses dan IDOR | 0 kebocoran |
| KB-04 | UAT admin, guru, ± 10 orang tua | ≥ 70% |
| KB-05 | SUS ± 20 responden | ≥ 68 |

## 9. Keputusan terbuka

Semua sudah dijawab 10 Des 2026 (lihat `USE_CASES.md` bagian 11). Konfirmasi ke Miss Rina: teks kelulusan resmi, tanggal periode pertama.
