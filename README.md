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
2. Buka **`web/js/config.js`**, lalu masukkan URL Web App Apps Script Anda:
   ```javascript
   window.KP_CONFIG = { API: 'https://script.google.com/macros/s/...' };
   ```
   Commit dan *push* perubahan tersebut ke GitHub.
3. Di repositori GitHub Anda, buka **Settings > Pages**:
   - **Build and deployment > Source**: Pilih **GitHub Actions**.
4. GitHub Actions akan otomatis membangun dan men-deploy situs Anda. Tautan akses GitHub Pages akan muncul di tab Settings > Pages dalam 1-2 menit.
