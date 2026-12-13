# Kelas Pintar v3

Ruang belajar sekolah terpadu berbasis web (**PWA**) dengan arsitektur terpisah: **Frontend statis (GitHub Pages)** + **Backend serverless (Google Apps Script + Google Sheet + Google Drive)**, dilengkapi **Mode Demo Lokal** untuk pratinjau instan tanpa konfigurasi server.

```
Browser siswa/guru (PWA + Offline Cache + Retry Queue)
        │
        ├── Aset statis ──► GitHub Pages (web/: HTML, CSS, JS, sw.js, manifest.json)
        └── fetch JSON  ──► Google Apps Script (apps-script/Code.gs) ──► Google Sheet (database)
                                                                     └─► Google Drive (file & video)
```

## Langkah 1 - Backend (Google Sheet + Apps Script)

1. Buat **Google Sheet baru** (pakai akun Google sekolah/guru).
2. Menu **Ekstensi > Apps Script**. Hapus isi `Code.gs` bawaan, tempel seluruh isi `apps-script/Code.gs`.
3. Di **Project Settings** centang *Show "appsscript.json" manifest file*, lalu tempel isi `apps-script/appsscript.json`.
4. Pilih fungsi **`setup`** di bar atas, klik **Run**, setujui izin akses.
5. Catat akun admin dari **Execution log**.
6. **Deploy > New deployment > Web app**: *Execute as* **Me**, *Who has access* **Anyone**. Salin URL berakhiran `/exec`.

## Langkah 2 - GitHub & GitHub Pages

1. Buat repositori baru di GitHub (Public), lalu unggah seluruh isi folder proyek ini:
   ```bash
   git init
   git add .
   git commit -m "Kelas Pintar v3"
   git branch -M main
   git remote add origin https://github.com/USERNAME/kelas-pintar.git
   git push -u origin main
   ```
2. Atur alamat backend — pilih **salah satu**:
   - **(Disarankan)** Di GitHub: **Settings > Secrets and variables > Actions > tab Variables > New repository variable**, nama `KP_API_URL`, isi URL Web App `/exec`. Workflow akan menulis `config.js` otomatis saat deploy.
   - Atau edit langsung **`web/js/config.js`**:
     ```javascript
     window.KP_CONFIG = { API: 'https://script.google.com/macros/s/.../exec' };
     ```
   Jika belum diisi, aplikasi tetap bisa dicoba lewat tombol **Demo Siswa / Guru / Admin**.
   Tombol Demo **otomatis hilang** begitu alamat backend diisi. Untuk mengaturnya manual, tambahkan variabel repo `KP_DEMO` = `false` (selalu sembunyi) atau `true` (selalu tampil), atau tulis `DEMO: false` di `config.js`.
3. Di repositori GitHub, buka **Settings > Pages > Build and deployment > Source**: pilih **GitHub Actions**.
4. Setiap *push* ke `main` (atau klik **Actions > Deploy Kelas Pintar to GitHub Pages > Run workflow**) akan men-deploy situs ke:
   `https://USERNAME.github.io/NAMA-REPO/`
5. Buka alamat itu di HP → menu browser → **Tambahkan ke layar utama** untuk memasang sebagai aplikasi (PWA).

> Akun GitHub gratis hanya bisa memakai Pages untuk repositori **publik**. `config.js` hanya berisi URL Web App (bukan rahasia), aman untuk repo publik.

## Alternatif: Cloudflare Workers (gratis, server dekat Indonesia)

Repo ini juga siap dideploy ke Cloudflare Workers (`wrangler.jsonc`, `worker/index.js`). Panduan lengkap ada di [DEPLOY-CLOUDFLARE.md](DEPLOY-CLOUDFLARE.md).

## Saran pengembangan & hosting

Lihat [SARAN-PENGEMBANGAN.md](SARAN-PENGEMBANGAN.md) untuk daftar perbaikan, ide fitur, dan perbandingan hosting gratis untuk ±150 pengguna.
