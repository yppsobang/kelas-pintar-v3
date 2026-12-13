/**
 * Worker Kelas Pintar v3.
 * Aset statis (folder web/) disajikan langsung oleh Cloudflare.
 * Worker ini hanya menjawab /js/config.js dari variabel:
 *   KP_API_URL  URL Web App Apps Script (berakhiran /exec)
 *   KP_DEMO     "false" = sembunyikan tombol Demo, "true" = selalu tampil (kosong = otomatis)
 * Jika keduanya kosong, web/js/config.js disajikan apa adanya.
 */
const API_RE = /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/js/config.js') {
      const cfg = {};
      const api = String(env.KP_API_URL || '').trim();
      const demo = String(env.KP_DEMO || '').trim().toLowerCase();
      if (API_RE.test(api)) cfg.API = api;
      if (demo === 'true' || demo === 'false') cfg.DEMO = demo === 'true';
      if (Object.keys(cfg).length) {
        return new Response(`window.KP_CONFIG = ${JSON.stringify(cfg)};\n`, {
          headers: {
            'content-type': 'application/javascript; charset=utf-8',
            'cache-control': 'no-cache',
            'x-content-type-options': 'nosniff'
          }
        });
      }
    }
    return env.ASSETS.fetch(request);
  }
};
