# Deploy Kelas Pintar ke Cloudflare Workers (gratis)

Halaman web (`web/`) disajikan sebagai **static assets** Cloudflare Workers. Backend tetap **Google Apps Script + Google Sheet**.

```
HP siswa/guru ──► Cloudflare Workers  (web/: HTML, CSS, JS — server terdekat, mis. Jakarta)
                      └─ /js/config.js dibuat Worker dari variabel KP_API_URL
                  fetch ──► Google Apps Script ──► Google Sheet + Google Drive
```

**Kuota gratis:** permintaan file statis tidak dibatasi dan tidak dihitung. Hanya `/js/config.js` yang lewat Worker (batas gratis 100.000 request/hari). Untuk 150 pengguna, kuota ini jauh dari habis.

File yang terlibat:

| File | Fungsi |
|------|--------|
| `wrangler.jsonc` | Konfigurasi Worker (nama `kelas-pintar`, folder aset `web/`) |
| `worker/index.js` | Menjawab `/js/config.js` dari variabel `KP_API_URL`; sisanya diteruskan ke aset |
| `web/_headers` | Header keamanan + `no-cache` untuk JS/CSS/service worker |
| `.github/workflows/deploy-cloudflare.yml` | Deploy manual lewat GitHub Actions (opsional) |

---

## Cara A — Hubungkan repo GitHub dari dasbor (paling mudah, disarankan)

1. Daftar/masuk di **dash.cloudflare.com** (gratis).
2. Buka **Workers & Pages → Create → Import a repository**, lalu sambungkan akun GitHub dan pilih repo `kelas-pintar-v3`.
3. Isi pengaturan build:
   - **Project name:** `kelas-pintar` (harus sama dengan `name` di `wrangler.jsonc`)
   - **Build command:** *(kosongkan)*
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/`
4. Klik **Deploy**. Situs akan tayang di `https://kelas-pintar.<subdomain-anda>.workers.dev`.
5. Sambungkan backend: **Workers & Pages → kelas-pintar → Settings → Variables and Secrets → Add**
   - Type: **Text**, Name: `KP_API_URL`, Value: URL Web App Apps Script (berakhiran `/exec`).
   - Simpan. Perubahan langsung berlaku tanpa deploy ulang.
   - Tombol **Demo** di halaman login otomatis hilang setelah `KP_API_URL` diisi. Untuk memaksa, tambahkan variabel `KP_DEMO` = `false` (sembunyi) atau `true` (tampil).

Setiap *push* ke `main` akan otomatis men-deploy ulang.

## Cara B — Deploy dari komputer (PowerShell)

Butuh Node.js 18+.

```powershell
cd D:\OUTPUT\kelas-pintar-v3
npx wrangler login
npx wrangler deploy
```

Lalu isi `KP_API_URL` seperti langkah 5 di Cara A, atau lewat perintah berikut (URL ditempel saat diminta):

```powershell
npx wrangler secret put KP_API_URL
```

## Cara C — GitHub Actions (manual)

1. Buat API token di Cloudflare: **My Profile → API Tokens → Create Token → template "Edit Cloudflare Workers"**.
2. Di GitHub: **Settings → Secrets and variables → Actions**
   - Secrets: `CLOUDFLARE_API_TOKEN` (token tadi) dan `CLOUDFLARE_ACCOUNT_ID` (terlihat di sisi kanan halaman Workers & Pages).
   - Variables: `KP_API_URL` (opsional; sama dengan yang dipakai GitHub Pages).
3. Buka **Actions → Deploy Kelas Pintar to Cloudflare Workers → Run workflow**.

---

## Uji di komputer sebelum deploy

```powershell
npx wrangler dev --var KP_API_URL:https://script.google.com/macros/s/ID_ANDA/exec
```

Buka `http://localhost:8787`. Tanpa `--var`, aplikasi berjalan dalam Mode Demo.

## Domain sendiri (opsional)

Jika sekolah punya domain yang DNS-nya dikelola di Cloudflare: **kelas-pintar → Settings → Domains & Routes → Add → Custom domain**, misalnya `kelas.sekolahanda.sch.id`.

## Catatan

- GitHub Pages dan Cloudflare bisa berjalan bersamaan dari repo yang sama. Keduanya memakai backend Apps Script yang sama.
- Cloudflare otomatis mengalihkan `/index.html` ke `/`. Service worker (`sw.js` cache `kp3-static-v3`) sudah disesuaikan agar mode offline tetap berfungsi.
- `wrangler.jsonc` memakai `keep_vars: true`, sehingga deploy berikutnya tidak menghapus `KP_API_URL` yang diisi lewat dasbor.
