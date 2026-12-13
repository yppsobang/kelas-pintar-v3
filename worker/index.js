/**
 * Worker Kelas Pintar v3.
 * Aset statis (folder web/) disajikan langsung oleh Cloudflare.
 * Worker ini hanya menjawab /js/config.js agar alamat backend Apps Script
 * bisa diatur dari variabel KP_API_URL tanpa mengedit kode.
 */
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const api = String(env.KP_API_URL || '').trim();

    if (url.pathname === '/js/config.js' && /^https:\/\/script\.google\.com\/(?:a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/.test(api)) {
      return new Response(`window.KP_CONFIG = { API: ${JSON.stringify(api)} };\n`, {
        headers: {
          'content-type': 'application/javascript; charset=utf-8',
          'cache-control': 'no-cache',
          'x-content-type-options': 'nosniff'
        }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
