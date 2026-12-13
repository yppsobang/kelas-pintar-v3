# Saran Pengembangan Kelas Pintar v3

Catatan hasil telaah kode (Desember 2026). Urutan = prioritas.

## A. Perbaikan penting (sebelum dipakai 150 pengguna)

| # | Masalah | Dampak | Saran |
|---|---------|--------|-------|
| 1 | Semua aksi tulis (submit, absen, forum, dll.) memakai **satu kunci global** `LockService.getScriptLock()` (`Code.gs` → `locked_`). | Saat 1 kelas (±30 siswa) menekan "Kirim kuis" bersamaan, permintaan antre satu per satu; sebagian kena "Server sedang sibuk". | Untuk `submit`, `absenCheckin`, `forumReply` cukup `appendRow` tanpa kunci global (baris baru tidak bentrok). Kunci hanya untuk operasi ubah/hapus baris. |
| 2 | **Timer kuis hanya dicek di browser.** Server tidak menolak kiriman yang lewat durasi. | Siswa bisa mematikan JS / mengubah jam lalu mengerjakan tanpa batas. | Catat `mulai` di server (aksi `quizStart`), tolak/tandai `telat` jika `submit` > mulai + durasi + toleransi 1 menit. |
| 3 | Login siswa = **NISN + tanggal lahir**. | Dua data ini mudah diketahui teman sekelas → bisa login & mengerjakan kuis atas nama orang lain. | Tambah PIN 6 digit per siswa (dibagikan guru, bisa diganti siswa), atau wajibkan ganti tanggal lahir → PIN saat login pertama. |
| 4 | `all_()` membaca **seluruh sheet** setiap permintaan (Subs, Absensi, Forum terus membesar). | Makin lama makin lambat, mendekati batas waktu eksekusi. | Arsipkan data per semester ke file Sheet lain; cache baca (`CacheService`) untuk Posts per mapel. |
| 5 | Handler `window.onerror` menampilkan **semua** error (termasuk dari ekstensi browser) sebagai toast merah. | Siswa bingung, mengira aplikasi rusak. | Tampilkan hanya error dari `app.js`; kirim sisanya ke log. |
| 6 | `app.js` satu file 100 KB. | Sulit dirawat. | Pecah per modul (auth, kuis, absen, forum, admin) dengan ES modules — tetap tanpa build tool. |

Sudah diperbaiki di versi ini:
- `manifest.json`: `start_url`/`scope` kini relatif (`./`) → PWA bisa dipasang dari GitHub Pages yang berada di subfolder `/kelas-pintar-v3/`.
- `sw.js`: file JS/CSS sekarang *network-first* → pembaruan aplikasi langsung terpakai, tetap jalan offline. Nama cache dinaikkan ke `kp3-static-v2`.

## B. Fitur baru yang disarankan

**Untuk siswa**
1. **Absensi QR dinamis** — guru menampilkan QR yang berganti tiap 20 detik, siswa memindai dengan kamera. Lebih sulit "titip absen" dibanding PIN.
2. **Kalender & pengingat tenggat** — tampilan mingguan semua tugas/kuis; notifikasi H-1 dan 1 jam sebelum tenggat (Web Push).
3. **Poin & lencana** — poin untuk tugas tepat waktu, streak kehadiran; papan peringkat per kelas (bisa dimatikan guru).
4. **Mode hemat kuota** — video tidak dimuat otomatis, gambar dikompres; penting untuk siswa dengan paket data terbatas.
5. **Catatan pribadi per materi** dan penanda "sudah dibaca".

**Untuk guru**
1. **Bank soal** — simpan soal per bab, pakai ulang di kelas/tahun berikutnya; impor soal dari Excel/Word.
2. **Analisis butir soal** — tingkat kesukaran & daya beda tiap soal PG, opsi pengecoh yang paling banyak dipilih.
3. **Remedial/pengayaan otomatis** — siswa dengan nilai < KKM otomatis mendapat tugas remedial.
4. **Penilaian cepat dengan rubrik** dan komentar suara (rekam audio singkat).
5. **Jadwal terbit** — posting materi/kuis terbuka otomatis pada jam tertentu.
6. **Ekspor ke format e-Rapor** (Kurikulum Merdeka) langsung dari Rekap Nilai.

**Untuk sekolah/admin**
1. **Akun orang tua** — melihat nilai, kehadiran, dan tugas yang belum dikumpulkan anak.
2. **Pengumuman sekolah** (global, semua kelas) + banner di Beranda.
3. **Kenaikan kelas massal** di akhir tahun ajaran.
4. **Log aktivitas** (siapa mengubah/menghapus apa).

## C. Hosting gratis untuk ±150 pengguna

Aplikasi ini punya dua bagian. Bagian yang menentukan kapasitas adalah **backend**, bukan halaman web.

### Frontend (halaman web statis) — semua opsi di bawah cukup untuk 150 pengguna

| Layanan | Kuota gratis | Catatan |
|---------|--------------|---------|
| **GitHub Pages** (sudah disiapkan) | ±100 GB bandwidth/bulan (batas lunak) | Repo harus **publik** untuk akun gratis. Cocok untuk sekarang. |
| **Cloudflare Pages** (disarankan jangka panjang) | Bandwidth & request tidak dibatasi | Server di Jakarta → cepat untuk siswa. Bisa sambung langsung ke repo GitHub. |
| Netlify (konfigurasi `netlify.toml` sudah ada) | 100 GB/bulan | Sama baiknya; build otomatis dari `build.sh`. |

### Backend

**Opsi 1 — Tetap Google Apps Script + Sheet (paling mudah, sekarang).**
- Gunakan **akun Google Workspace for Education** milik sekolah (gratis untuk sekolah), bukan akun Gmail pribadi: kuota harian lebih besar.
- Batas utamanya: Apps Script hanya menjalankan **sekitar 30 eksekusi bersamaan** per akun pemilik deploy. 150 siswa yang membuka aplikasi di jam berbeda → aman. 150 siswa mengirim kuis di detik yang sama → akan ada antrean/"server sibuk" (aplikasi sudah otomatis mencoba ulang).
- Jalankan perbaikan A1 (hapus kunci global untuk submit) agar kapasitas ini terpakai penuh.
- Praktik aman: jadwalkan kuis per kelas (bukan 5 kelas serentak).

**Opsi 2 — Pindah ke Supabase (gratis, jangka panjang).**
- PostgreSQL 500 MB, 1 GB penyimpanan file, 50.000 pengguna aktif/bulan, tanpa batas eksekusi bersamaan seperti Apps Script.
- Kekurangan: proyek gratis "tidur" bila 7 hari tanpa aktivitas (misal libur semester) — cukup dibangunkan dari dasbor.
- Perlu menulis ulang `Code.gs` menjadi tabel + Row Level Security; frontend tinggal mengganti fungsi `rawCall`.

**Opsi 3 — Cloudflare Pages + Workers + D1 (gratis, tidak pernah tidur).**
- 100.000 request/hari dan basis data D1 (5 juta baca/hari) — jauh di atas kebutuhan 150 pengguna.
- Satu platform untuk web + API + database. Upaya migrasi mirip Opsi 2.

**Rekomendasi:** sekarang pakai **GitHub Pages + Apps Script (akun Workspace sekolah)** dengan perbaikan A1–A2. Jika pengguna bertambah atau sering "server sibuk", pindah ke **Cloudflare Pages + Supabase**.
