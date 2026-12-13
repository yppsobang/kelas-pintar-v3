'use strict';
/* KELAS PINTAR v3 - Frontend PWA (Netlify / Static). Backend: Google Apps Script atau Mode Demo Lokal */
const RAW_API = (window.KP_CONFIG || {}).API || '';
const HAS_API = !!(RAW_API && !/GANTI/.test(RAW_API));
// Tombol Demo: tampil otomatis selama backend belum diisi. Paksa dengan KP_CONFIG.DEMO = true / false.
const DEMO_CFG = (window.KP_CONFIG || {}).DEMO;
const SHOW_DEMO = DEMO_CFG === true || (DEMO_CFG !== false && !HAS_API);
const $ = s => document.querySelector(s);
const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ST = {
  get() { try { return localStorage.getItem('kp3_tok') || ''; } catch (e) { return ''; } },
  set(v) { try { v ? localStorage.setItem('kp3_tok', v) : localStorage.removeItem('kp3_tok'); } catch (e) {} },
  demo() { return ST.get().startsWith('demo_'); }
};

const READ = new Set([
  'feed', 'stat', 'postList', 'qaList', 'rekap', 'mapelList', 'kelasList', 'kelasInfo',
  'users', 'guruList', 'buku', 'bukuFresh', 'cfgGet', 'me', 'subs', 'subsHtml', 'htmlGet',
  'absenList', 'forumList', 'analytics'
]);
const QUEUEABLE = new Set(['submit', 'absenCheckin', 'tanya', 'forumAdd', 'forumReply']);
const NL = ['kuis', 'tugas', 'lkpd'];
const COL = ['#0D6E6E', '#1D4ED8', '#7C3AED', '#C2410C', '#BE123C', '#4D7C0F', '#0E7490'];
const VEXT = /\.(mp4|webm|mov|m4v|mkv|avi|3gp|ogv)$/i;

let S = { tok: ST.get(), me: null, m: null };
let D = {}, V = 'home', MT = 'post', LT = 1, SO = [], W = null, AT = 'kelas', NT = 'materi', FM = {}, RT = 0, nreq = 0;
let deferredInstall = null, quizTimer = null;

const sk = n => '<div class="sk"></div>'.repeat(n || 3);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const dl = id => id && !/^demo/.test(id) ? 'https://drive.google.com/file/d/' + id + '/view' : '#';
const fmtDT = s => s ? String(s).replace('T', ' ') : '';

/* ---------- Tema Gelap / Terang ---------- */
(function initTheme() {
  let t = '';
  try { t = localStorage.getItem('kp3_theme') || ''; } catch (e) {}
  if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
})();
function toggleTheme() {
  const isDark = document.documentElement.classList.toggle('dark');
  try { localStorage.setItem('kp3_theme', isDark ? 'dark' : 'light'); } catch (e) {}
  const btn = document.getElementById('thmBtn');
  if (btn) btn.textContent = isDark ? '☀️' : '🌙';
}

/* ---------- PWA & Offline Queue ---------- */
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  deferredInstall = e;
  const b = document.getElementById('pwaBtn');
  if (b) b.hidden = false;
});
async function installPWA() {
  if (!deferredInstall) return toast('Aplikasi sudah terpasang atau browser tidak mendukung instalasi otomatis.');
  deferredInstall.prompt();
  const res = await deferredInstall.userChoice;
  if (res && res.outcome === 'accepted') toast('Aplikasi berhasil dipasang!');
  deferredInstall = null;
  const b = document.getElementById('pwaBtn');
  if (b) b.hidden = true;
}

const QK = 'kp3_offline_queue';
function getQueue() { try { return JSON.parse(localStorage.getItem(QK) || '[]'); } catch (e) { return []; } }
function setQueue(arr) { try { localStorage.setItem(QK, JSON.stringify(arr)); } catch (e) {} renderNetBar(); }
function enqueue(act, p, label) {
  const q = getQueue();
  q.push({ id: Date.now() + '_' + Math.random().toString(36).slice(2, 6), act, p, label, waktu: new Date().toLocaleTimeString('id-ID') });
  setQueue(q);
}
async function flushQueue() {
  if (!navigator.onLine) return toast('Masih offline. Sambungkan internet untuk sinkronisasi.', 1);
  const q = getQueue();
  if (!q.length) return;
  const rem = [];
  let ok = 0;
  for (const item of q) {
    try {
      await rawCall(item.act, item.p);
      ok++;
    } catch (e) {
      rem.push(item);
    }
  }
  setQueue(rem);
  if (ok) { toast(ok + ' data offline berhasil disinkronkan!'); if (S.me) main(); }
  if (rem.length) toast(rem.length + ' item masih menunggu koneksi stabil.', 1);
}
function renderNetBar() {
  const el = $('#netbar');
  if (!el) return;
  const off = !navigator.onLine;
  const q = getQueue();
  if (!off && !q.length) { el.hidden = true; return; }
  el.hidden = false;
  el.className = off ? 'offline' : '';
  el.innerHTML = (off ? '<span>📡 Mode Offline — menampilkan data tersimpan</span>' : '<span>📶 Koneksi kembali online</span>') +
    (q.length ? `<span>· ${q.length} kiriman tertunda</span>` + (!off ? `<button class="btn sm pri" onclick="flushQueue()">Sinkronkan Sekarang</button>` : '') : '');
}
window.addEventListener('online', () => { renderNetBar(); flushQueue(); });
window.addEventListener('offline', renderNetBar);

/* ---------- util UI ---------- */
function toast(m, err) {
  const d = document.createElement('div');
  d.textContent = m;
  if (err) d.className = 'err';
  $('#toast').appendChild(d);
  setTimeout(() => d.remove(), err ? 8000 : 3200);
}
window.addEventListener('unhandledrejection', e => toast('Error: ' + ((e.reason && e.reason.message) || e.reason), 1));
window.addEventListener('error', e => toast('Error: ' + e.message, 1));
async function run(f) { try { return await f(); } catch (e) { toast(e.message || String(e), 1); } }
function busy(m) { if (m) { $('#bm').textContent = m; $('#busy').classList.add('on'); } else if (!nreq) $('#busy').classList.remove('on'); }
function modal(h) {
  closeM();
  const o = document.createElement('div');
  o.className = 'ov'; o.id = 'md';
  o.innerHTML = `<div class="sheet">${h}</div>`;
  o.addEventListener('mousedown', e => { if (e.target === o && !o.dataset.lock) closeM(); });
  document.body.appendChild(o);
  return o;
}
function closeM() {
  secureOff();
  if (quizTimer) { clearInterval(quizTimer); quizTimer = null; }
  const o = $('#md'); if (o) o.remove();
}
function sure(msg, label) {
  return new Promise(res => {
    const o = document.createElement('div');
    o.className = 'ov'; o.id = 'cf'; o.style.zIndex = 90;
    o.innerHTML = `<div class="sheet"><h3 style="margin-top:0">Konfirmasi</h3><p>${E(msg)}</p><div class="row"><button class="btn" id="cn">Batal</button><button class="btn pri" id="cy">${E(label || 'Ya')}</button></div></div>`;
    document.body.appendChild(o);
    const done = v => { o.remove(); res(v); };
    $('#cn').onclick = () => done(false);
    $('#cy').onclick = () => done(true);
  });
}
const head = t => `<div class="hd"><h3 style="margin:0">${t}</h3><button class="x" onclick="closeM()" aria-label="Tutup">✕</button></div>`;
const av = n => `<div class="av" style="background:${COL[[...String(n)].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length]}">${E(String(n).trim().charAt(0).toUpperCase())}</div>`;

const TI = { materi: '📘', tugas: '📝', kuis: '🧠', lkpd: '🧩', pengumuman: '📢' };
const tIcon = t => `<div class="ti ti-${E(t)}">${TI[t] || '📄'}</div>`;
const empty = (ic, msg) => `<div class="empty"><span class="ei">${ic}</span>${msg}</div>`;
function fab(label, fn) {
  const old = document.getElementById('fab'); if (old) old.remove();
  if (!label) return;
  const b = document.createElement('button');
  b.id = 'fab'; b.className = 'fab'; b.innerHTML = label; b.onclick = fn;
  $('#app').appendChild(b);
}
function nick(n) { const w = String(n || '').split(',')[0].trim().split(/\s+/); return /^(pak|bu|ibu|bapak|bpk)\.?$/i.test(w[0]) && w[1] ? w[0] + ' ' + w[1] : w[0]; }
function greet() { const h = new Date().getHours(); return h < 11 ? 'Selamat pagi' : h < 15 ? 'Selamat siang' : h < 18 ? 'Selamat sore' : 'Selamat malam'; }
function quickNew() {
  run(async () => {
    const l = await loadM();
    if (l.length === 1) return openM(l[0].id, 'new');
    go('mapel'); toast(l.length ? 'Pilih mata pelajaran, lalu tekan ＋ Buat' : 'Belum ada mapel. Tambahkan mapel dulu.');
  });
}
function goAdmin(t) { AT = t; go('admin'); }

/* ---------- API client + Offline Cache ---------- */
function cacheKey(a, p) {
  const uid = (S.me && S.me.id) || 'anon';
  return 'kp3_c_' + uid + '_' + a + '_' + (p && p.mapel ? p.mapel : '');
}
async function rawCall(a, p) {
  if (ST.demo() || (a === 'login' && p && p.demoRole) || (!HAS_API && a === 'login')) {
    if (!SHOW_DEMO) throw new Error(HAS_API ? 'Mode Demo dinonaktifkan.' : 'Alamat backend belum diisi. Hubungi admin sekolah.');
    return window.KP_DEMO.call(a, S.tok, p);
  }
  if (!HAS_API) throw new Error('Alamat backend belum diisi. Gunakan Mode Demo atau isi web/js/config.js.');
  const isRead = READ.has(a);
  let r = null, busyTry = 0;
  for (let n = 0, max = isRead ? 3 : 1; n < max; n++) {
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 70000);
    try {
      const res = await fetch(RAW_API, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ act: a, tok: S.tok, p: p || {} }),
        signal: ctl.signal
      });
      r = await res.json();
      if (r && !r.ok && /^Server sedang sibuk/.test(r.e) && busyTry < 4) {
        busyTry++; r = null; busy('Server sedang ramai, mencoba lagi…');
        await sleep(1200 + Math.random() * 2500);
        n--; continue;
      }
      break;
    } catch (e) {
      if (n === max - 1) throw new Error(e.name === 'AbortError' ? 'Server terlalu lama merespons.' : 'NETWORK_ERR');
      await sleep(700 * (n + 1));
    } finally { clearTimeout(to); }
  }
  if (r.ok) return r.d;
  if (r.e === 'AUTH') { ST.set(''); S.tok = ''; S.me = null; render(); throw new Error('Sesi habis, silakan login ulang'); }
  throw new Error(r.e);
}

async function call(a, p, msg) {
  const rt = RT, isRead = READ.has(a);
  nreq++; $('#bar').style.width = '70%'; if (msg) busy(msg);
  try {
    try {
      const d = await rawCall(a, p);
      if (isRead && !(p && p.fresh) && rt !== RT) return new Promise(() => {});
      if (isRead && a !== 'htmlGet') {
        try { localStorage.setItem(cacheKey(a, p), JSON.stringify(d)); } catch (e) {}
      }
      return d;
    } catch (e) {
      const isNet = e.message === 'NETWORK_ERR' || !navigator.onLine;
      if (isNet && isRead) {
        try {
          const cachedStr = localStorage.getItem(cacheKey(a, p));
          if (cachedStr) {
            toast('Menampilkan data tersimpan (offline)');
            return JSON.parse(cachedStr);
          }
        } catch (ce) {}
      }
      if (isNet && QUEUEABLE.has(a) && !(p && p.file) && !(p && p.html)) {
        enqueue(a, p, a);
        toast('Sedang offline. Kiriman disimpan ke antrean dan akan otomatis terkirim saat online.');
        return { queued: true };
      }
      if (e.message === 'NETWORK_ERR') throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet Anda.');
      throw e;
    }
  } finally {
    nreq--;
    if (!nreq) {
      $('#bar').style.width = '100%';
      setTimeout(() => { if (!nreq) $('#bar').style.width = '0'; }, 250);
      $('#busy').classList.remove('on');
    }
  }
}

const CC = {};
async function cached(k, ttl, f) { const c = CC[k]; if (c && Date.now() - c.t < ttl) return c.v; const v = await f(); CC[k] = { t: Date.now(), v }; return v; }
const bust = (...ks) => ks.forEach(k => delete CC[k]);
const loadK = async () => (D.kl = await cached('kl', 60000, () => call('kelasList')));
const loadM = async () => (D.ml = await cached('ml', 30000, () => call('mapelList')));

/* ---------- file helpers ---------- */
function fileB64(f) { return new Promise((ok, no) => { const r = new FileReader(); r.onerror = () => no(new Error('File tidak bisa dibaca')); r.onload = () => ok(String(r.result).split(',')[1]); r.readAsDataURL(f); }); }
async function prep(f) {
  if (/^image\/(jpeg|png|webp)$/.test(f.type) && f.size > 3e5) {
    try {
      const bm = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), c = document.createElement('canvas');
      c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82));
      if (b && b.size < f.size) return { name: f.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', b64: await fileB64(b) };
    } catch (e) {}
  }
  const b64 = await fileB64(f);
  if (b64.length * .75 > 8e6) throw new Error('File terlalu besar (maks 8 MB)');
  return { name: f.name, mime: f.type || 'application/octet-stream', b64 };
}
function loadXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
    s.onload = ok;
    s.onerror = () => no(new Error('Gagal memuat pustaka Excel. Periksa koneksi.'));
    document.head.appendChild(s);
  });
}

/* ---------- login ---------- */
async function init() {
  renderNetBar();
  if (HAS_API) fetch(RAW_API, { mode: 'no-cors' }).catch(() => {});
  if (S.tok && ST.demo() && !SHOW_DEMO) { ST.set(''); S.tok = ''; }
  if (S.tok) {
    try { S.me = await call('me'); }
    catch (e) { S.me = null; S.tok = ''; ST.set(''); setTimeout(() => toast('Sesi tidak bisa dimuat: ' + (e.message || e), 1), 100); }
  }
  render();
}
function render() { S.me ? main() : loginView(); }
function loginView() {
  LT = 1;
  const isDark = document.documentElement.classList.contains('dark');
  $('#app').innerHTML = `<div class="auth">
    <div class="auth-hero">
      <button id="thmBtn" class="iconbtn" onclick="toggleTheme()" title="Ganti tema" aria-label="Ganti tema">${isDark ? '☀️' : '🌙'}</button>
      <div class="mark">🎓</div>
      <h1>Kelas Pintar</h1>
      <p>Belajar, tugas, kuis & absensi dalam satu genggaman</p>
    </div>
    <div class="login"><div class="card">
      <div class="tog" role="tablist"><button id="t1" class="on" onclick="lt(1)">🧑‍🎓 Siswa</button><button id="t2" onclick="lt(2)">👩‍🏫 Guru / Admin</button></div>
      <div id="f1"><label class="f">NISN</label><input id="nisn" inputmode="numeric" autocomplete="off" placeholder="Contoh: 0011223344"><label class="f">Tanggal lahir</label><input id="lhr" type="date"></div>
      <div id="f2" hidden><label class="f">Username</label><input id="usr" autocapitalize="none" autocomplete="username" placeholder="Username guru/admin"><label class="f">Password</label><input id="pw" type="password" autocomplete="current-password" placeholder="••••••"></div>
      <button class="btn pri blk" style="min-height:50px;font-size:15px" onclick="doLogin()">Masuk →</button>
      ${SHOW_DEMO ? `<div class="demo-box">
        <small style="display:block;margin-bottom:10px;text-align:center">${HAS_API ? 'Ingin mencoba tanpa akun sekolah?' : 'Backend belum diset — coba Mode Demo lokal:'}</small>
        <div class="demo-grid">
          <button onclick="demoLogin('siswa')"><i>🧑‍🎓</i>Demo Siswa</button>
          <button onclick="demoLogin('guru')"><i>👩‍🏫</i>Demo Guru</button>
          <button onclick="demoLogin('admin')"><i>🛠️</i>Demo Admin</button>
        </div>
      </div>` : (HAS_API ? '' : '<div class="note" style="margin:14px 0 0">⚠ Alamat backend belum diisi. Hubungi admin sekolah.</div>')}
    </div></div>
    <div class="feat"><span>📝 Kuis CBT</span><span>📋 Absensi</span><span>💬 Diskusi</span><span>📈 Analitik</span><span>📶 Bisa offline</span></div>
  </div>`;
  document.onkeydown = e => { if (e.key === 'Enter' && !S.me && $('#f1')) doLogin(); };
}
function lt(n) { LT = n; $('#f1').hidden = n !== 1; $('#f2').hidden = n !== 2; $('#t1').className = n == 1 ? 'on' : ''; $('#t2').className = n == 2 ? 'on' : ''; }
function doLogin() {
  run(async () => {
    const p = LT == 1 ? { siswa: 1, nisn: $('#nisn').value, lahir: $('#lhr').value } : { username: $('#usr').value, pass: $('#pw').value };
    const r = await call('login', p, 'Masuk…');
    S.tok = r.token; ST.set(r.token); S.me = r.user; V = 'home'; render();
  });
}
function demoLogin(role) {
  run(async () => {
    const r = await rawCall('login', { demoRole: role });
    S.tok = r.token; ST.set(r.token); S.me = r.user; V = 'home'; render();
    toast('Masuk sebagai ' + r.user.nama + ' (Mode Demo)');
  });
}
function out() { ST.set(''); S.tok = ''; S.me = null; Object.keys(CC).forEach(k => delete CC[k]); render(); }

/* ---------- kerangka ---------- */
function main() {
  RT++;
  const m = S.me;
  const t = [
    ['home', '🏠', 'Beranda'],
    ['mapel', '📚', 'Mapel'],
    ['analitik', '📈', m.role === 'siswa' ? 'Nilai' : 'Analitik'],
    ['buku', '📖', 'Buku']
  ];
  if (m.role === 'admin') t.push(['admin', '⚙️', 'Admin']);
  t.push(['akun', '👤', 'Akun']);
  const rl = { admin: 'Admin', guru: 'Guru', siswa: 'Siswa' }[m.role];
  const isDark = document.documentElement.classList.contains('dark');

  $('#app').innerHTML = `<div class="top">
    <div class="brand"><div class="mark">🎓</div><div>Kelas Pintar${m.sekolah ? `<small>${E(m.sekolah)}</small>` : ''}</div></div>
    <div class="sp"></div>
    <button id="pwaBtn" class="iconbtn" onclick="installPWA()" title="Pasang aplikasi" aria-label="Pasang aplikasi" ${deferredInstall ? '' : 'hidden'}>📲</button>
    <button id="thmBtn" class="iconbtn" onclick="toggleTheme()" title="Ganti tema">${isDark ? '☀️' : '🌙'}</button>
    <div class="who"><b>${E(m.nama)}</b><small>${rl}${m.kelas ? ' · ' + E(m.kelas) : ''}</small></div>
    <button class="me-btn" onclick="go('akun')" title="Akun" aria-label="Akun">${av(m.nama)}</button>
  </div>
  <div class="shell">
    <nav aria-label="Menu utama">${t.map(x => `<button class="${V == x[0] || (V == 'm' && x[0] == 'mapel') ? 'on' : ''}" onclick="go('${x[0]}')" ${V == x[0] ? 'aria-current="page"' : ''}><i>${x[1]}</i><span>${x[2]}</span>${x[0] === 'home' && D.todoCount > 0 ? `<span class="nbadge">${D.todoCount}</span>` : ''}</button>`).join('')}</nav>
    <main id="v"></main>
  </div>`;
  ({ home: vHome, mapel: vMapel, analitik: vAnalitik, buku: vBuku, admin: vAdmin, akun: vAkun, m: vM })[V]();
  window.scrollTo(0, 0);
}
function go(v) { V = v; main(); }
async function openM(id, tab) {
  await run(async () => {
    await loadM();
    S.m = D.ml.find(x => x.id === id);
    if (!S.m) { bust('ml'); await loadM(); S.m = D.ml.find(x => x.id === id); }
    if (!S.m) throw new Error('Mapel tidak ditemukan');
    MT = tab || 'post'; go('m');
  });
}

/* ---------- notifikasi browser ---------- */
function reqNotif() {
  if (!('Notification' in window)) return toast('Browser tidak mendukung notifikasi.', 1);
  Notification.requestPermission().then(p => {
    toast(p === 'granted' ? 'Notifikasi diaktifkan!' : 'Izin notifikasi ditolak.', p !== 'granted');
    if (V === 'akun') vAkun();
  });
}
function notifyBrowser(title, body) {
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: 'icons/icon-192.png' }); } catch (e) {}
  }
}

/* ---------- beranda ---------- */
function deadlineBadge(dlStr, done) {
  if (!dlStr) return '';
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const diffMs = new Date(dlStr.replace(' ', 'T')) - Date.now();
  const d = new Date(dlStr.replace(' ', 'T'));
  const pretty = isNaN(d) ? dlStr : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) + ' ' + String(dlStr).slice(11, 16);
  if (done) return `<span class="tag ok">✔ Tuntas</span>`;
  if (diffMs < 0) return `<span class="tag err" title="${E(dlStr)}">⏰ Lewat ${E(pretty)}</span>`;
  if (diffMs < 86400000) return `<span class="tag warn" title="${E(dlStr)}">⚡ Segera · ${E(pretty)}</span>`;
  return `<span class="tag" title="${E(dlStr)}">📅 ${E(pretty)}</span>`;
}

function feedCard(x) {
  return `<div class="card cl fi" onclick="openM('${x.mapel}')">${tIcon(x.tipe)}<div>
    <b>${E(x.judul)}</b><small>${E(x.mn)} · ${E(x.dibuat)}</small>
    <div class="meta"><span class="tag">${E(x.tipe)}</span>${x.durasi ? `<span class="tag">⏱ ${x.durasi} mnt</span>` : ''}${deadlineBadge(x.deadline, x.done)}</div>
  </div></div>`;
}
function vHome() {
  $('#v').innerHTML = sk(4);
  run(async () => {
    const [st, f] = await Promise.all([call('stat'), call('feed')]), r = S.me.role;
    if (r === 'siswa') {
      const prev = D.todoCount;
      D.todoCount = st.todo || 0;
      if (st.absenBuka > 0) notifyBrowser('Absensi Dibuka', `Ada ${st.absenBuka} sesi absensi yang sedang dibuka.`);
      if (prev !== D.todoCount && V === 'home') { const nb = document.querySelector('nav button'); if (nb) { const o = nb.querySelector('.nbadge'); if (o) o.remove(); if (D.todoCount > 0) nb.insertAdjacentHTML('beforeend', `<span class="nbadge">${D.todoCount}</span>`); } }
    }
    const c = r === 'siswa'
      ? [['📚', 'Mapel', st.mapel], ['📝', 'Tugas belum dikerjakan', st.todo, st.todo > 0], ['⭐', 'Rata-rata nilai', st.avg], ['📋', 'Absensi dibuka', st.absenBuka || 0, st.absenBuka > 0]]
      : r === 'guru'
        ? [['📚', 'Mapel', st.mapel], ['🗂️', 'Postingan', st.post], ['✅', 'Perlu dinilai', st.nilai, st.nilai > 0], ['❓', 'Pertanyaan baru', st.tanya, st.tanya > 0]]
        : [['🧑‍🎓', 'Siswa', st.siswa], ['👩‍🏫', 'Guru', st.guru], ['🏫', 'Kelas', st.kelas], ['📚', 'Mapel', st.mapel]];
    const qa = r === 'siswa'
      ? [['📚', 'Mapel', "go('mapel')"], ['📈', 'Nilai', "go('analitik')"], ['📖', 'Buku', "go('buku')"], ['👤', 'Akun', "go('akun')"]]
      : r === 'guru'
        ? [['➕', 'Buat', 'quickNew()'], ['📚', 'Mapel', "go('mapel')"], ['📈', 'Analitik', "go('analitik')"], ['📖', 'Buku', "go('buku')"]]
        : [['🏫', 'Kelas', "goAdmin('kelas')"], ['👥', 'Pengguna', "goAdmin('user')"], ['📚', 'Mapel', "goAdmin('mapel')"], ['⚙️', 'Atur', "goAdmin('cfg')"]];
    const tgl = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
    const todo = r === 'siswa' ? f.filter(x => NL.includes(x.tipe) && !x.done)
      .sort((a, b) => (a.deadline || '9999') < (b.deadline || '9999') ? -1 : 1) : [];
    const rl = { admin: 'Admin', guru: 'Guru', siswa: 'Siswa' }[r];

    $('#v').innerHTML = `<section class="hero">
        <div class="hi">${greet()} 👋</div>
        <h2>${E(nick(S.me.nama))}</h2>
        <p>${E(tgl)}</p>
        <div class="chipline"><span>${rl}${S.me.kelas ? ' · Kelas ' + E(S.me.kelas) : ''}</span>${ST.demo() ? '<span>Mode Demo</span>' : ''}</div>
        <div class="qa-grid">${qa.map(q => `<button class="qa" onclick="${q[2]}"><i>${q[0]}</i>${q[1]}</button>`).join('')}</div>
      </section>
      <div class="stats">${c.map(x => `<div class="stat ${x[3] ? 'hot' : ''}"><div class="si">${x[0]}</div><b>${E(x[2])}</b><span>${x[1]}</span></div>`).join('')}</div>
      ${r === 'siswa' && st.absenBuka > 0 ? `<div class="note cl" onclick="go('mapel')">📋 Ada <b>${st.absenBuka} sesi absensi</b> dibuka. Buka mapel → tab <b>Absensi</b> untuk check-in.</div>` : ''}
      ${r === 'guru' && st.nilai > 0 ? `<div class="note cl" onclick="go('mapel')">✅ <b>${st.nilai} pengumpulan</b> menunggu dinilai.</div>` : ''}
      ${todo.length ? `<div class="sec"><h3>Perlu dikerjakan</h3><span class="cnt">${todo.length}</span></div><div class="hscroll">${todo.map(feedCard).join('')}</div>` : ''}
      <div class="sec"><h3>Terbaru</h3>${f.length ? `<span class="cnt">${f.length}</span>` : ''}</div>` +
      (f.length ? f.map(feedCard).join('') : empty('🗒️', 'Belum ada postingan terbaru.'));
  });
}

/* ---------- analitik belajar ---------- */
function svgTrendChart(trend) {
  if (!trend || !trend.length) return '<div class="empty">Belum ada nilai yang masuk untuk digrafikkan.</div>';
  const W = 580, H = 190, padL = 34, padR = 20, padT = 18, padB = 34;
  const cw = W - padL - padR, ch = H - padT - padB;
  const pts = trend.map((t, i) => {
    const x = padL + (trend.length === 1 ? cw / 2 : (i / (trend.length - 1)) * cw);
    const y = padT + (1 - Math.max(0, Math.min(100, t.nilai)) / 100) * ch;
    return { x, y, ...t };
  });
  const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const grid = [0, 50, 75, 100].map(v => {
    const y = padT + (1 - v / 100) * ch;
    return `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 3"/><text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--muted)">${v}</text>`;
  }).join('');
  return `<div class="chart-box"><svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:620px;height:auto;display:block">
    ${grid}
    ${pts.length > 1 ? `<polyline fill="none" stroke="var(--acc)" stroke-width="2.5" points="${poly}" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${pts.map(p => `<circle cx="${p.x}" cy="${p.y}" r="4.5" fill="var(--card)" stroke="var(--acc)" stroke-width="2.5"><title>${E(p.judul)}: ${p.nilai}</title></circle>
      <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--acc2)">${p.nilai}</text>
      <text x="${p.x}" y="${H - 10}" text-anchor="middle" font-size="9.5" fill="var(--muted)">${E(p.judul.slice(0, 10))}${p.judul.length > 10 ? '…' : ''}</text>`).join('')}
  </svg></div>`;
}

function vAnalitik() {
  $('#v').innerHTML = sk(3);
  run(async () => {
    const a = await call('analytics');
    if (a.role === 'siswa') {
      $('#v').innerHTML = `<h2>Analitik Belajar</h2><p class="lead">Pantau progres ketuntasan tugas, nilai, dan kehadiran Anda</p>
        <div class="card"><h3>Tren Nilai Terbaru</h3>${svgTrendChart(a.trend)}</div>
        <div class="card"><h3>Progres per Mata Pelajaran</h3>
        ${a.perMapel.length ? a.perMapel.map(m => {
          const pct = m.total ? Math.round(m.done / m.total * 100) : 100;
          return `<div style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div class="row" style="margin:0 0 6px"><b>${E(m.nama)}</b><div class="sp"></div><span class="mono">Nilai rata-rata: <b>${m.avg === '' ? '-' : m.avg}</b></span> · <span class="mono">Hadir: <b>${m.absPct}%</b></span></div>
            <div class="bar-row"><small>Tugas selesai (${m.done}/${m.total})</small><div class="bar-track"><i class="bar-fill" style="display:block;width:${pct}%"></i></div><b class="mono">${pct}%</b></div>
          </div>`;
        }).join('') : '<div class="empty">Belum ada mapel.</div>'}
        </div>`;
    } else {
      const d = a.dist || { a: 0, b: 0, c: 0, d: 0 };
      const mx = Math.max(1, d.a, d.b, d.c, d.d);
      const bars = [
        ['Sangat Baik (90–100)', d.a, 'var(--ok)'],
        ['Baik (75–89)', d.b, 'var(--acc)'],
        ['Cukup (60–74)', d.c, 'var(--warn)'],
        ['Perlu Bimbingan (<60)', d.d, 'var(--err)']
      ];
      $('#v').innerHTML = `<h2>Analitik Mengajar</h2><p class="lead">Evaluasi distribusi nilai, tingkat pengumpulan, dan kehadiran siswa</p>
        <div class="card"><h3>Distribusi Nilai Siswa</h3>
        ${bars.map(b => `<div class="bar-row"><span>${b[0]}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.round(b[1] / mx * 100)}%;background:${b[2]}"></div></div><b class="mono">${b[1]}</b></div>`).join('')}
        </div>
        <div class="card"><h3>Ringkasan per Mata Pelajaran</h3>
        ${a.perMapel.length ? `<div class="scroll"><table><tr><th>Mapel</th><th>Kelas</th><th>Rata-rata Nilai</th><th>Pengumpulan Tugas</th><th>Kehadiran</th></tr>
          ${a.perMapel.map(m => `<tr><td><b>${E(m.nama)}</b></td><td>${E(m.kelas)}</td><td class="mono">${m.avg === '' ? '-' : m.avg}</td><td class="mono">${m.submitPct}%</td><td class="mono">${m.absPct}%</td></tr>`).join('')}
        </table></div>` : '<div class="empty">Belum ada mapel.</div>'}
        </div>`;
    }
  });
}

/* ---------- mapel ---------- */
function vMapel() {
  $('#v').innerHTML = sk(3);
  run(async () => {
    const l = await loadM(), g = S.me.role !== 'siswa';
    $('#v').innerHTML = `<div class="row"><div><h2>Mata Pelajaran</h2></div><div class="sp"></div>${g ? '<button class="btn pri" onclick="mapelForm()">＋ Mapel</button>' : ''}</div>` +
      (l.length ? `<div class="grid">${l.map(x => `<div class="card cl mrow" onclick="openM('${x.id}')">${av(x.nama)}<div style="flex:1"><b>${E(x.nama)}</b><br><small>Kelas ${E(x.kelas)} · ${E(x.gn)}</small></div><span class="mu" aria-hidden="true">›</span></div>`).join('')}</div>` : empty('📚', 'Belum ada mapel.'));
  });
}
function mapelForm() {
  run(async () => {
    const k = await loadK(), ad = S.me.role === 'admin', gl = ad ? await call('guruList') : [];
    if (!k.length) return modal(head('Tambah Mapel') + `<div class="note">Belum ada kelas. ${ad ? 'Buat dulu di menu Admin → Kelas.' : 'Minta admin membuat kelas terlebih dahulu.'}</div>`);
    modal(head('Tambah Mapel') + `<label class="f">Nama mapel</label><input id="mn" placeholder="mis. IPA">` + (ad ? `<label class="f">Guru pengampu</label><select id="mg">${gl.map(x => `<option value="${x.id}">${E(x.nama)}</option>`).join('')}</select>` : '') + `<label class="f">Kelas (pilih satu atau lebih)</label><div class="chips">${k.map(x => `<label class="chip"><input type="checkbox" value="${E(x)}"><span>${E(x)}</span></label>`).join('')}</div><button class="btn pri blk" onclick="addMapel()">Simpan</button>`);
  });
}
function addMapel() {
  run(async () => {
    const kelas = [...document.querySelectorAll('#md .chip input:checked')].map(x => x.value);
    await call('mapelAdd', { nama: $('#mn').value, kelas, guru: $('#mg') ? $('#mg').value : '' }, 'Menyimpan…');
    bust('ml'); closeM(); toast('Mapel disimpan');
    V == 'admin' ? vAdmin() : vMapel();
  });
}
function vM() {
  RT++;
  const m = S.m, g = S.me.role !== 'siswa';
  const T = [['post', '📚 Materi & Tugas'], ['absen', '📋 Absensi'], ['forum', '💬 Diskusi'], ['qa', '❓ Tanya Guru']].concat(g ? [['new', '➕ Buat'], ['nilai', '📊 Rekap Nilai']] : []);
  const mc = COL[[...String(m.nama)].reduce((a, c) => a + c.charCodeAt(0), 0) % COL.length];
  $('#v').innerHTML = `<button class="btn sm ghost" onclick="go('mapel')">‹ Semua mapel</button>
    <div class="mhead" style="--mc:${mc}">${av(m.nama)}<div><h2>${E(m.nama)}</h2><small>Kelas ${E(String(m.kelas).split(',').join(', '))} · ${E(m.gn)}</small></div></div>
    <div class="seg stick" role="tablist">${T.map(t => `<button class="${MT == t[0] ? 'on' : ''}" onclick="MT='${t[0]}';vM();this.scrollIntoView({inline:'center',block:'nearest'})">${t[1]}</button>`).join('')}</div>
    <div id="mc">${sk(2)}</div>`;
  fab(g && MT !== 'new' ? '<i>＋</i> Buat' : '', () => { MT = 'new'; vM(); });
  const on = document.querySelector('.seg.stick .on'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'center', block: 'nearest' });
  ({ post: tPost, absen: tAbsen, forum: tForum, qa: tQA, new: tNew, nilai: tNilai })[MT]();
}

/* ---------- pemutar video ---------- */
function vurl(u) {
  u = String(u || ''); let m;
  if (m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/)) return { k: 'yt', id: m[1] };
  if (m = u.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || u.match(/drive\.google\.com\/(?:open|uc)\?(?:[^#]*&)?id=([\w-]+)/)) return { k: 'dr', id: m[1] };
  if (/\.(mp4|webm|ogv|m4v)(\?|#|$)/i.test(u)) return { k: 'mp', u };
  return null;
}
function player(v) {
  if (!v) return '';
  if (v.k === 'yt') return `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${E(v.id)}" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  if (v.k === 'dr') return `<div class="vid"><iframe src="https://drive.google.com/file/d/${E(v.id)}/preview" allow="autoplay; fullscreen" allowfullscreen loading="lazy"></iframe></div>`;
  return `<div class="vid"><video controls preload="metadata" src="${E(v.u)}"></video></div>`;
}
function putFile(url, f, mime) {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest(); x.open('PUT', url); x.setRequestHeader('Content-Type', mime);
    x.upload.onprogress = e => { if (e.lengthComputable) $('#bm').textContent = 'Mengunggah video… ' + Math.round(e.loaded / e.total * 100) + '%'; };
    x.onload = () => x.status >= 200 && x.status < 300 ? ok() : no(new Error('Unggah video gagal (kode ' + x.status + ')'));
    x.onerror = () => no(new Error('Unggah video terputus. Coba lagi, atau pakai tautan YouTube/Drive.'));
    x.send(f);
  });
}

/* ---------- postingan ---------- */
function tPost() {
  run(async () => {
    const l = D.posts = await call('postList', { mapel: S.m.id });
    $('#mc').innerHTML = l.length ? l.map(postCard).join('') : empty('🗂️', 'Belum ada postingan di mapel ini.');
  });
}
function postCard(p) {
  const g = S.me.role !== 'siswa';
  let h = `<div class="card">
    <div class="fi">${tIcon(p.tipe)}<div>
      <b>${E(p.judul)}</b>
      <small>${E(p.dibuat)}${p.kelas ? ' · Kelas ' + E(p.kelas.split(',').join(', ')) : ''}${p.soal.length ? ' · ' + p.soal.length + ' soal' : ''}</small>
      <div class="meta">
        <span class="tag">${E(p.tipe)}${p.mode ? ' · ' + E(p.mode) : ''}</span>
        ${p.durasi ? `<span class="tag">⏱ ${p.durasi} mnt</span>` : ''}
        ${p.acak === '1' ? `<span class="tag">🔀 Acak</span>` : ''}
        ${deadlineBadge(p.deadline, !!p.mine)}
      </div>
    </div></div>
    ${p.isi ? `<div class="tx">${E(p.isi)}</div>` : ''}`;
  if (p.link) { h += player(vurl(p.link)); h += `<p><a href="${E(p.link)}" target="_blank" rel="noopener">🔗 Buka tautan</a></p>`; }
  if (p.fmt === 'html') h += htmlBox(p, g);
  else if (p.file) { const a = p.file.split('|'); if (VEXT.test(a[1] || '')) h += player({ k: 'dr', id: a[0] }); h += `<p><a href="${dl(E(a[0]))}" target="_blank" rel="noopener">📎 ${E(a[1])}</a></p>`; }
  if (g) {
    h += '<div class="acts">' +
      (p.soal.length ? `<button class="btn sm" onclick="cetak('${p.id}',0)">🖨 Soal</button><button class="btn sm" onclick="cetak('${p.id}',1)">🔑 Kunci</button>` : '') +
      (NL.includes(p.tipe) ? `<button class="btn sm" onclick="hasil('${p.id}')">${p.fmt === 'html' ? '📊 Nilai' : '📊 Hasil'}</button>` : '') +
      `<button class="btn sm" onclick="editPost('${p.id}')">✏️ Ubah</button><button class="btn sm dg" onclick="delPost('${p.id}')">Hapus</button></div><div id="h${p.id}"></div>`;
  } else if (NL.includes(p.tipe)) {
    if (p.mine) {
      h += `<p class="ok">✔ Sudah dikirim${p.mine.nilai ? ' · Nilai <b class="mono">' + E(p.mine.nilai) + '</b>' : ' · menunggu penilaian guru'}</p>` +
        (p.mine.catatan ? `<div class="ans"><b>Catatan guru</b><div class="tx">${E(p.mine.catatan)}</div></div>` : '');
    }
    if (p.fmt !== 'html' && !(p.mine && p.tipe === 'kuis')) {
      h += `<button class="btn pri blk" style="margin-top:10px" onclick="mulai('${p.id}')">${p.mine ? 'Kirim ulang' : p.tipe === 'kuis' ? '▶ Mulai kuis' : '✏️ Kerjakan'}</button>`;
    }
  }
  return h + '</div>';
}
async function delPost(id) { if (await sure('Hapus postingan ini beserta pengumpulan dan filenya di Drive?', 'Hapus')) run(async () => { await call('postDel', { id }, 'Menghapus…'); tPost(); }); }
function editPost(id) {
  const p = D.posts.find(x => x.id === id);
  const dlVal = p.deadline ? p.deadline.replace(' ', 'T').slice(0, 16) : '';
  modal(head('Ubah postingan') +
    `<label class="f">Judul</label><input id="ej" value="${E(p.judul)}">` +
    `<label class="f">Deskripsi / isi teks</label><textarea id="ei" rows="5">${E(p.isi)}</textarea>` +
    `<label class="f">Tautan</label><input id="el" type="url" value="${E(p.link)}">` +
    (NL.includes(p.tipe) ? `<label class="f">Tenggat Waktu (opsional)</label><input id="edl" type="datetime-local" value="${E(dlVal)}">` : '') +
    (p.tipe === 'kuis' ? `<div class="row"><div class="f"><label class="f">Durasi kuis (menit, 0 = bebas)</label><input id="edu" type="number" min="0" max="300" value="${Number(p.durasi || 0)}"></div><div class="f"><label class="f">Opsi</label><label class="chip"><input id="eak" type="checkbox" ${p.acak === '1' ? 'checked' : ''}><span>🔀 Acak soal & opsi</span></label></div></div>` : '') +
    (mapelKelas().length > 1 ? `<label class="f">Untuk kelas</label>${kelasChips(mapelKelas(), p.kelas ? p.kelas.split(',') : mapelKelas(), 0)}` : '') +
    (p.fmt === 'html' ? `<label class="f">Ganti file HTML (opsional, maks 8 MB)</label><input id="eh" type="file" accept=".html,.htm,text/html">` : '') +
    `<button class="btn pri blk" onclick="saveEdit('${id}')">Simpan</button>`);
}
function saveEdit(id) {
  run(async () => {
    const hf = $('#eh') && $('#eh').files[0] ? chkHtml($('#eh').files[0]) : null;
    const html = hf ? { name: hf.name, mime: 'text/html', b64: await fileB64(hf) } : undefined;
    await call('postEdit', {
      id, judul: $('#ej').value, isi: $('#ei').value, link: $('#el').value.trim(), html,
      deadline: $('#edl') ? $('#edl').value : undefined,
      durasi: $('#edu') ? $('#edu').value : undefined,
      acak: $('#eak') ? $('#eak').checked : undefined,
      kelas: mapelKelas().length > 1 ? [...document.querySelectorAll('#md .chip input:checked')].map(x => x.value) : undefined
    }, 'Menyimpan…');
    bust('h_' + id); closeM(); toast('Postingan diperbarui'); tPost();
  });
}
function hasil(id) {
  const po0 = (D.posts || []).find(x => x.id === id); if (po0 && po0.fmt === 'html') return gradeHtml(id);
  run(async () => {
    const l = await call('subs', { post: id }), po = D.posts.find(x => x.id === id);
    $('#h' + id).innerHTML = l.length ? l.map(s => {
      const j = JSON.parse(s.jawab || '{}'), f = s.file ? s.file.split('|') : null;
      return `<div class="q">
        <div class="row" style="margin:0 0 4px">
          <b>${E(s.nama)}</b> <small>${E(s.kelas)} · ${E(s.waktu)}</small>
          ${j.telat ? '<span class="tag err">Terlambat</span>' : ''}
          ${j.auto ? '<span class="tag warn">Auto-submit</span>' : ''}
          ${s.pelanggaran ? `<span class="tag err">⚠ ${s.pelanggaran}x keluar layar</span>` : ''}
        </div>
        ${j.anggota ? `<div>Kelompok: ${E(j.anggota)}</div>` : ''}
        ${j.teks ? `<div class="tx">${E(j.teks)}</div>` : ''}
        ${f ? `<p><a href="${dl(E(f[0]))}" target="_blank" rel="noopener">📎 ${E(f[1])}</a></p>` : ''}
        ${(j.ans || []).map((a, i) => { const q = po.soal[i]; return `<div class="tx">${i + 1}. ${E(q && q.t === 'pg' ? ('ABCD'[a] || '-') + (String(q.k) === String(a) ? ' ✔' : ' ✘') : a)}</div>`; }).join('')}
        <div class="row"><input id="n${s.id}" type="number" min="0" max="100" value="${E(s.nilai)}" placeholder="Nilai 0-100" style="max-width:140px;margin:0"><input id="c${s.id}" value="${E(s.catatan || '')}" placeholder="Catatan guru" style="flex:1;min-width:160px;margin:0"><button class="btn sm pri" onclick="setN('${s.id}')">Simpan nilai</button></div>
      </div>`;
    }).join('') : '<p class="mu">Belum ada pengumpulan.</p>';
  });
}
function setN(id) { run(async () => { await call('nilaiSub', { id, nilai: $('#n' + id).value, catatan: $('#c' + id) ? $('#c' + id).value : '' }); toast('Nilai tersimpan'); }); }

/* ---------- siswa mengerjakan + CBT Timer & Acak Soal & Draft ---------- */
function shuffleIdx(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function draftKey(pid) { return 'kp3_draft_' + (S.me ? S.me.id : 'x') + '_' + pid; }
function saveDraft() {
  if (!W) return;
  try { localStorage.setItem(draftKey(W.p.id), JSON.stringify({ a: W.a, teks: W.teks, ang: W.ang, endAt: W.endAt, qMap: W.qMap, oMap: W.oMap, pel: W.pelanggaran })); } catch (e) {}
}
function clearDraft(pid) { try { localStorage.removeItem(draftKey(pid)); } catch (e) {} }

function mulai(id) {
  const p = D.posts.find(x => x.id === id);
  const n = p.soal.length;
  let qMap = Array.from({ length: n }, (_, i) => i);
  let oMap = p.soal.map(q => q.t === 'pg' ? Array.from({ length: q.o.length }, (_, j) => j) : null);
  let a = p.soal.map(() => ''), teks = '', ang = '', pelanggaran = 0;
  let endAt = p.durasi > 0 ? Date.now() + p.durasi * 60000 : 0;

  let loaded = false;
  try {
    const raw = localStorage.getItem(draftKey(id));
    if (raw) {
      const dr = JSON.parse(raw);
      if (dr && Array.isArray(dr.a) && dr.a.length === n) {
        a = dr.a; teks = dr.teks || ''; ang = dr.ang || '';
        if (dr.qMap && dr.qMap.length === n) qMap = dr.qMap;
        if (dr.oMap && dr.oMap.length === n) oMap = dr.oMap;
        if (dr.endAt && p.durasi > 0) endAt = dr.endAt;
        pelanggaran = dr.pel || 0;
        loaded = true;
      }
    }
  } catch (e) {}

  if (!loaded && p.acak === '1' && n > 0) {
    qMap = shuffleIdx(n);
    oMap = p.soal.map(q => q.t === 'pg' ? shuffleIdx(q.o.length) : null);
  }
  W = { p, i: 0, a, teks, ang, file: null, qMap, oMap, endAt, pelanggaran };
  saveDraft();
  drawW(true);
  if (loaded) toast('Melanjutkan jawaban tersimpan sebelumnya.');
}

function startQuizTimer() {
  if (quizTimer) clearInterval(quizTimer);
  if (!W || !W.endAt) return;
  const tick = () => {
    const el = document.getElementById('qtimer');
    if (!W || !W.endAt) { clearInterval(quizTimer); return; }
    const left = Math.max(0, Math.floor((W.endAt - Date.now()) / 1000));
    const mm = String(Math.floor(left / 60)).padStart(2, '0');
    const ss = String(left % 60).padStart(2, '0');
    if (el) {
      el.textContent = `⏱ ${mm}:${ss}`;
      el.classList.toggle('hot', left <= 60);
    }
    if (left <= 0) {
      clearInterval(quizTimer);
      quizTimer = null;
      toast('Waktu habis! Jawaban dikirim otomatis.', 1);
      sendW(true);
    }
  };
  tick();
  quizTimer = setInterval(tick, 1000);
}

function drawW(first) {
  const { p, i, qMap, oMap } = W, n = p.soal.length;
  let timerHtml = W.endAt ? `<span id="qtimer" class="timer-pill">⏱ --:--</span>` : '';
  let h = `<div class="hd"><h3 style="margin:0">${E(p.judul)}</h3><div class="sp"></div>${timerHtml}<button class="x" onclick="closeM()">✕</button></div>`;
  const fin = i >= n;
  if (!fin) {
    const origIdx = qMap[i];
    const q = p.soal[origIdx];
    const opts = q.t === 'pg' ? oMap[origIdx] : [];
    h += `<div class="prog"><i style="width:${(i + 1) / n * 100}%"></i></div>
      <div class="row" style="margin:0 0 6px"><small>Soal ${i + 1} dari ${n}</small><div class="sp"></div>${W.pelanggaran ? `<small class="er">⚠ ${W.pelanggaran}x keluar layar</small>` : ''}</div>
      <h3 style="margin-top:4px">${E(q.q)}</h3>` +
      (q.t === 'pg'
        ? opts.map((origOptIdx, dispIdx) => `<button class="opt ${W.a[origIdx] === String(origOptIdx) ? 'sel' : ''}" onclick="pick(${origIdx}, ${origOptIdx})"><b>${'ABCD'[dispIdx]}</b><span>${E(q.o[origOptIdx])}</span></button>`).join('')
        : `<textarea rows="5" placeholder="Tulis jawabanmu…" oninput="W.a[${origIdx}]=this.value;saveDraft()">${E(W.a[origIdx])}</textarea>`);
  } else {
    const k = W.a.filter(x => x !== '').length;
    h += `<h3 style="margin-top:0">${n ? 'Periksa & kirim' : 'Kerjakan'}</h3>` +
      (n ? `<p>Terjawab <b>${k}</b> dari ${n} soal.${k < n ? ' <span class="er">Masih ada yang kosong.</span>' : ''}</p>` : '') +
      (p.tipe !== 'kuis' || !n ? `<label class="f">Jawaban / catatan</label><textarea rows="5" oninput="W.teks=this.value;saveDraft()">${E(W.teks)}</textarea>` : '') +
      (p.tipe !== 'kuis' ? `<label class="f">Lampirkan foto/berkas pekerjaan (opsional, maks 8 MB)</label><input type="file" accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt" onchange="W.file=this.files[0]||null">` : '') +
      (p.mode === 'kelompok' ? `<label class="f">Nama anggota kelompok</label><input value="${E(W.ang)}" oninput="W.ang=this.value;saveDraft()">` : '');
  }
  if (n) h += `<div class="dots">${qMap.map((origIdx, dispIdx) => `<span class="${dispIdx == i ? 'cur' : ''} ${W.a[origIdx] !== '' ? 'fill' : ''}" onclick="W.i=${dispIdx};drawW()"></span>`).join('')}</div>`;
  h += `<div class="row qnav">${i > 0 ? '<button class="btn" onclick="W.i--;drawW()">← Kembali</button>' : ''}<div class="sp"></div>${fin ? '<button class="btn pri" onclick="sendW(false)">Kirim jawaban</button>' : '<button class="btn pri" onclick="W.i++;drawW()">' + (i == n - 1 ? 'Selesai →' : 'Lanjut →') + '</button>'}</div>`;
  if (first) {
    modal(h);
    $('#md').dataset.lock = 1;
    if (p.tipe === 'kuis') secureOn();
    if (W.endAt) startQuizTimer();
  } else {
    $('#md .sheet').innerHTML = h;
    if (W.endAt) {
      const left = Math.max(0, Math.floor((W.endAt - Date.now()) / 1000));
      const el = document.getElementById('qtimer');
      if (el) { el.textContent = `⏱ ${String(Math.floor(left / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('hot', left <= 60); }
    }
  }
}

/* ---------- pengaman kuis CBT ---------- */
const SEC = { h: [] };
function secureOff() { SEC.h.forEach(x => x[0].removeEventListener(x[1], x[2], x[3])); SEC.h = []; }
function secureOn() {
  secureOff(); const o = $('#md'); if (!o) return; o.classList.add('secure');
  const t = (S.me.nama + ' · ' + (S.me.kelas || '') + ' · ' + new Date().toLocaleString('id-ID')).replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="170"><text x="10" y="95" transform="rotate(-22 240 85)" font-size="13" font-family="sans-serif" fill="#808080" fill-opacity=".28">${t}</text></svg>`;
  const wm = document.createElement('div'); wm.className = 'wm'; wm.style.backgroundImage = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'; o.appendChild(wm);
  const field = e => e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName);
  const stop = e => { if (e.type === 'selectstart' && field(e)) return; e.preventDefault(); };
  const key = e => {
    const k = String(e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && 'cxpsu'.indexOf(k) >= 0 && k.length === 1) e.preventDefault();
    if (k === 'printscreen') { try { navigator.clipboard.writeText(''); } catch (x) {} o.classList.add('hide'); setTimeout(() => o.classList.remove('hide'), 1500); }
  };
  let lastBlur = 0;
  const hide = () => {
    if (!o.classList.contains('hide') && Date.now() - lastBlur > 1200 && W) {
      lastBlur = Date.now();
      W.pelanggaran++;
      saveDraft();
    }
    o.classList.add('hide');
  };
  const show = () => o.classList.remove('hide');
  const wblur = e => { if (e.target === window) hide(); }, wfocus = e => { if (e.target === window) show(); };
  [[o, 'contextmenu', stop, true], [o, 'selectstart', stop, true], [o, 'dragstart', stop, true], [document, 'copy', stop, true], [document, 'cut', stop, true], [document, 'keydown', key, true], [document, 'keyup', key, true],
   [document, 'visibilitychange', () => document.hidden ? hide() : show(), false], [window, 'blur', wblur, false], [window, 'focus', wfocus, false],
   [o, 'pointerdown', () => { if (document.hasFocus() && !document.hidden) show(); }, false]]
    .forEach(x => { x[0].addEventListener(x[1], x[2], x[3]); SEC.h.push(x); });
}
function pick(origIdx, origOptIdx) { W.a[origIdx] = String(origOptIdx); saveDraft(); drawW(); }
async function sendW(isAuto) {
  if (!isAuto) {
    const k = W.a.filter(x => x === '').length;
    if (k && !await sure(k + ' soal belum dijawab. Tetap kirim?', 'Kirim')) return;
    if (W.p.tipe === 'kuis' && !await sure('Kuis hanya bisa dikirim sekali. Lanjut kirim?', 'Kirim')) return;
  }
  run(async () => {
    let file = null;
    if (W.file) { busy('Menyiapkan lampiran…'); try { file = await prep(W.file); } finally { busy(0); } }
    const r = await call('submit', { post: W.p.id, ans: W.a, teks: W.teks, anggota: W.ang, file, pelanggaran: W.pelanggaran, auto: !!isAuto }, 'Mengirim…');
    clearDraft(W.p.id);
    if (r.queued) { closeM(); return; }
    modal((r.nilai ? `<p class="mu" style="text-align:center">Nilai kamu</p><div class="score">${E(r.nilai)}</div>` : '<div class="score">✔</div><p style="text-align:center">Jawaban terkirim. Nilai akan diberikan guru.</p>') +
      (r.telat ? '<p class="wn" style="text-align:center">Dikirim melewati tenggat waktu.</p>' : '') +
      '<button class="btn pri blk" onclick="closeM()">Tutup</button>');
    tPost();
  });
}

/* ---------- absensi siswa ---------- */
function tAbsen() {
  run(async () => {
    const r = await call('absenList', { mapel: S.m.id }), g = S.me.role !== 'siswa';
    D.absen = r;
    if (!g) {
      let h = `<div class="card"><div class="row" style="margin:0"><div><b>Persentase Kehadiran Anda</b><br><small>${r.hadir} hadir dari ${r.total} pertemuan</small></div><div class="sp"></div><div class="ring" style="--p:${Number(r.pct) || 0}"><b>${r.pct}%</b></div></div></div>`;
      h += r.items.length ? r.items.map(a => `<div class="card">
        <div class="row" style="margin:0">
          <div style="flex:1"><b>${E(a.judul)}</b><br><small>${E(a.tanggal)}${a.buka ? ' · <span class="ok">Sesi Dibuka</span>' : ' · Ditutup'}</small></div>
          ${a.mine ? `<span class="tag ok">${{ H: 'Hadir', I: 'Izin', S: 'Sakit', A: 'Alpa' }[a.mine.s] || a.mine.s} (${E(a.mine.t)})</span>`
            : a.buka ? `<div class="row" style="margin:0">${a.needPin ? `<input id="pin_${a.id}" placeholder="PIN" style="width:90px;margin:0">` : ''}<button class="btn pri sm" onclick="checkin('${a.id}',${a.needPin ? 1 : 0})">✔ Hadir</button></div>` : '<span class="tag err">Belum Hadir</span>'}
        </div>
      </div>`).join('') : '<div class="empty">Belum ada sesi absensi.</div>';
      $('#mc').innerHTML = h;
      return;
    }
    let h = `<div class="card"><b>Buat Sesi Absensi</b>
      <div class="row"><div class="f"><label class="f">Judul / Pertemuan</label><input id="ab_j" placeholder="mis. Pertemuan 5"></div><div class="f"><label class="f">Tanggal</label><input id="ab_t" type="date" value="${new Date().toISOString().slice(0, 10)}"></div><div class="f"><label class="f">PIN (opsional)</label><input id="ab_p" placeholder="Kosong = tanpa PIN"></div></div>
      <button class="btn pri" onclick="addAbsen()">＋ Buka Sesi Absensi</button></div>`;
    h += r.items.length ? r.items.map(a => {
      const cnt = { H: 0, I: 0, S: 0, A: 0 };
      Object.values(a.data || {}).forEach(v => { if (cnt[v.s] != null) cnt[v.s]++; });
      return `<div class="card">
        <div class="row" style="margin:0 0 8px">
          <div style="flex:1"><b>${E(a.judul)}</b> <span class="tag ${a.buka ? 'ok' : ''}">${a.buka ? 'Dibuka' : 'Ditutup'}</span><br><small>${E(a.tanggal)}${a.pin ? ' · PIN: ' + E(a.pin) : ''} · Hadir: ${cnt.H}, Izin: ${cnt.I}, Sakit: ${cnt.S}, Alpa: ${cnt.A}</small></div>
          <button class="btn sm" onclick="togAbsen('${a.id}')">${a.buka ? 'Tutup Sesi' : 'Buka Sesi'}</button>
          <button class="btn sm" onclick="openAbsenDetail('${a.id}')">📋 Kelola</button>
          <button class="btn sm dg" onclick="delAbsen('${a.id}')">Hapus</button>
        </div>
        <div id="ab_${a.id}"></div>
      </div>`;
    }).join('') : '<div class="empty">Belum ada sesi absensi.</div>';
    if (r.items.length && r.siswa.length) h += `<button class="btn" onclick="csvAbsen()">⬇ Unduh Rekap Absensi CSV</button>`;
    $('#mc').innerHTML = h;
  });
}
function addAbsen() { run(async () => { await call('absenAdd', { mapel: S.m.id, judul: $('#ab_j').value, tanggal: $('#ab_t').value, pin: $('#ab_p').value }, 'Membuat sesi…'); toast('Sesi absensi dibuka'); tAbsen(); }); }
function togAbsen(id) { run(async () => { await call('absenToggle', { id }, 'Mengubah status…'); tAbsen(); }); }
async function delAbsen(id) { if (await sure('Hapus sesi absensi ini?', 'Hapus')) run(async () => { await call('absenDel', { id }, 'Menghapus…'); tAbsen(); }); }
function checkin(id, needPin) { run(async () => { const pin = needPin ? ($('#pin_' + id).value || '').trim() : ''; await call('absenCheckin', { id, pin }, 'Mencatat kehadiran…'); toast('Kehadiran tercatat!'); tAbsen(); }); }
function openAbsenDetail(id) {
  const a = D.absen.items.find(x => x.id === id);
  const el = document.getElementById('ab_' + id);
  if (!el || !a) return;
  if (el.innerHTML) { el.innerHTML = ''; return; }
  el.innerHTML = D.absen.siswa.map(s => {
    const cur = (a.data[s.id] || {}).s || '';
    return `<div class="row" style="border-top:1px dashed var(--line);padding:6px 0;margin:0">
      <div style="flex:1"><b>${E(s.nama)}</b> <small>${E(s.kelas)}</small></div>
      <div class="abs-pill">${['H', 'I', 'S', 'A'].map(st => `<button class="${cur === st ? 'on-' + st : ''}" onclick="setAbsen('${id}','${s.id}','${cur === st ? '' : st}')">${st}</button>`).join('')}</div>
    </div>`;
  }).join('') || '<small>Belum ada siswa di kelas ini.</small>';
}
function setAbsen(id, sid, st) {
  run(async () => {
    await call('absenSet', { id, items: { [sid]: st } });
    const a = D.absen.items.find(x => x.id === id);
    if (a) { if (st) a.data[sid] = { s: st, t: new Date().toTimeString().slice(0, 5) }; else delete a.data[sid]; }
    const el = document.getElementById('ab_' + id);
    if (el) { el.innerHTML = ''; openAbsenDetail(id); }
  });
}
function csvAbsen() {
  const r = D.absen, q = x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
  const hdr = ['Nama', 'Kelas'].concat(r.items.map(a => a.tanggal + ' ' + a.judul));
  const rows = [hdr].concat(r.siswa.map(s => [s.nama, s.kelas].concat(r.items.map(a => (a.data[s.id] || {}).s || '-'))));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(x => x.map(q).join(',')).join('\n')], { type: 'text/csv' }));
  a.download = 'absensi_' + S.m.nama + '.csv'; a.click();
}

/* ---------- forum diskusi kelas ---------- */
function tForum() {
  run(async () => {
    const l = await call('forumList', { mapel: S.m.id }), g = S.me.role !== 'siswa';
    let h = `<div class="card"><b>Mulai Diskusi Baru</b><input id="fj" placeholder="Judul topik diskusi…"><textarea id="fi" rows="3" placeholder="Tulis pertanyaan atau topik bahasan untuk satu kelas…"></textarea><button class="btn pri" onclick="addForum()">Kirim Topik</button></div>`;
    h += l.length ? l.map(f => `<div class="card">
      <div class="row" style="margin:0 0 6px">
        ${f.pinned ? '<span class="tag ok">📌 Disematkan</span>' : ''}
        <span class="tag">${E(f.role === 'siswa' ? 'Siswa' : 'Guru')}</span>
        <b>${E(f.nama)}</b> <small>· ${E(f.waktu)}</small>
        <div class="sp"></div>
        ${g ? `<button class="btn sm" onclick="pinForum('${f.id}')">${f.pinned ? 'Lepas Pin' : '📌 Pin'}</button>` : ''}
        ${g || f.user === S.me.id ? `<button class="btn sm dg" onclick="delForum('${f.id}')">Hapus</button>` : ''}
      </div>
      <h3 style="margin:4px 0">${E(f.judul)}</h3>
      <div class="tx">${E(f.isi)}</div>
      ${(f.replies || []).map(r => `<div class="reply"><b>${E(r.nama)}</b> <small>${E(r.role)} · ${E(r.waktu)}</small><div class="tx" style="margin:4px 0">${E(r.isi)}</div></div>`).join('')}
      <div class="row" style="margin-top:10px"><input id="fr_${f.id}" placeholder="Tulis balasan…" style="flex:1;margin:0"><button class="btn sm pri" onclick="repForum('${f.id}')">Balas</button></div>
    </div>`).join('') : '<div class="empty">Belum ada topik diskusi. Mulai diskusi pertama di atas!</div>';
    $('#mc').innerHTML = h;
  });
}
function addForum() { run(async () => { await call('forumAdd', { mapel: S.m.id, judul: $('#fj').value, isi: $('#fi').value }, 'Mengirim…'); toast('Topik dikirim'); tForum(); }); }
function repForum(id) { run(async () => { const el = $('#fr_' + id); await call('forumReply', { id, isi: el.value }, 'Mengirim balasan…'); tForum(); }); }
function pinForum(id) { run(async () => { await call('forumPin', { id }); tForum(); }); }
async function delForum(id) { if (await sure('Hapus topik diskusi ini?', 'Hapus')) run(async () => { await call('forumDel', { id }, 'Menghapus…'); tForum(); }); }

/* ---------- tanya jawab & rekap nilai ---------- */
function tQA() {
  run(async () => {
    const l = await call('qaList', { mapel: S.m.id }), g = S.me.role !== 'siswa';
    let h = g ? '' : '<div class="card"><textarea id="qt" rows="3" placeholder="Tulis pertanyaan privat untuk guru…"></textarea><button class="btn pri" onclick="ask()">Kirim pertanyaan</button></div>';
    if (g && l.length) h += `<div class="row"><small class="mu">${l.length} pertanyaan</small><div class="sp"></div><button class="btn sm dg" onclick="clearQA()">🗑 Hapus semua</button></div>`;
    h += l.map(x => `<div class="card"><div class="row" style="margin:0"><small style="flex:1">${E(x.nama)} · ${E(x.waktu)}</small>${g ? `<button class="btn sm dg" onclick="delQA('${x.id}')">Hapus</button>` : ''}</div><div class="tx">${E(x.tanya)}</div>${x.jawab ? `<div class="ans"><b>Jawaban guru</b><div class="tx">${E(x.jawab)}</div></div>` : g ? `<textarea id="j${x.id}" rows="2" placeholder="Tulis jawaban"></textarea><button class="btn pri sm" onclick="jwb('${x.id}')">Kirim jawaban</button>` : '<small>⏳ Menunggu jawaban…</small>'}</div>`).join('');
    $('#mc').innerHTML = h || '<div class="empty">Belum ada pertanyaan.</div>';
  });
}
async function delQA(id) { if (await sure('Hapus pertanyaan ini beserta jawabannya?', 'Hapus')) run(async () => { await call('qaDel', { id }, 'Menghapus…'); toast('Dihapus'); tQA(); }); }
async function clearQA() { if (await sure('Hapus SEMUA tanya jawab di mapel ' + S.m.nama + '?', 'Hapus semua')) run(async () => { const n = await call('qaClear', { mapel: S.m.id }, 'Menghapus…'); toast(n + ' pertanyaan dihapus'); tQA(); }); }
function ask() { run(async () => { await call('tanya', { mapel: S.m.id, t: $('#qt').value }, 'Mengirim…'); toast('Terkirim'); tQA(); }); }
function jwb(id) { run(async () => { await call('jawab', { id, t: $('#j' + id).value }, 'Mengirim…'); tQA(); }); }
function tNilai() {
  run(async () => {
    const r = await call('rekap', { mapel: S.m.id });
    $('#mc').innerHTML = r.baris.length ? `<div class="scroll card"><table><tr><th>Nama</th><th>Kelas</th>${r.kolom.map(k => `<th>${E(k)}</th>`).join('')}<th>Rata-rata</th></tr>${r.baris.map(b => `<tr><td>${E(b.nama)}</td><td>${E(b.kelas)}</td>${b.n.map(x => `<td class="mono">${E(x)}</td>`).join('')}<td class="mono"><b>${E(b.avg)}</b></td></tr>`).join('')}</table></div><button class="btn" onclick="csvRekap()">⬇ Unduh CSV</button>` : '<div class="empty">Belum ada siswa di kelas mapel ini.</div>';
    D.rekap = r;
  });
}
function csvRekap() {
  const r = D.rekap, q = x => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
  const rows = [['Nama', 'Kelas'].concat(r.kolom, ['Rata-rata'])].concat(r.baris.map(b => [b.nama, b.kelas].concat(b.n, [b.avg])));
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + rows.map(x => x.map(q).join(',')).join('\n')], { type: 'text/csv' })); a.download = 'rekap_nilai_' + S.m.nama + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- buat postingan + soal ---------- */
const mapelKelas = () => String(S.m.kelas || '').split(',').map(x => x.trim()).filter(Boolean);
function togK(el) { FM.kc = el.checked ? [...new Set((FM.kc || []).concat(el.value))] : (FM.kc || []).filter(x => x !== el.value); }
function kelasChips(ks, sel, cb) { return `<div class="chips">${ks.map(x => `<label class="chip"><input type="checkbox" value="${E(x)}" ${sel.includes(x) ? 'checked' : ''} ${cb ? 'onchange="togK(this)"' : ''}><span>${E(x)}</span></label>`).join('')}</div>`; }
function tNew(t0, keep) {
  if (!keep) { SO = []; FM = { j: '', i: '', l: '', mo: 'individu', dl: '', dur: '0', acak: false, file: null, video: null, html: null, gt: '', gp: '5', gu: '2', kc: mapelKelas() }; }
  NT = NL.concat(['materi', 'pengumuman']).includes(t0) ? t0 : 'materi';
  const T = [['materi', 'Materi'], ['tugas', 'Tugas'], ['kuis', 'Kuis'], ['lkpd', 'LKPD'], ['pengumuman', 'Pengumuman']];
  $('#mc').innerHTML = `<div class="card"><label class="f">Jenis postingan</label><div class="seg" id="ptt">${T.map(t => `<button data-t="${t[0]}" class="${t[0] === NT ? 'on' : ''}" onclick="setT('${t[0]}')">${t[1]}</button>`).join('')}</div>
    ${mapelKelas().length > 1 ? `<label class="f">Untuk kelas</label>${kelasChips(mapelKelas(), FM.kc || [], 1)}` : ''}
    <div id="pm"><label class="f">LKPD dikerjakan secara</label><select id="pmo" onchange="FM.mo=this.value"><option value="individu">Individu</option><option value="kelompok">Kelompok</option></select></div>
    <label class="f">Judul</label><input id="pj" value="${E(FM.j)}" oninput="FM.j=this.value">
    <label class="f">Deskripsi / isi teks</label><textarea id="pi" rows="4" oninput="FM.i=this.value">${E(FM.i)}</textarea>
    <div id="pdl"><label class="f">Tenggat waktu pengumpulan (opsional)</label><input id="pdl_i" type="datetime-local" value="${E(FM.dl)}" oninput="FM.dl=this.value"></div>
    <div id="pcbt" class="row"><div class="f"><label class="f">Durasi kuis (menit, 0 = bebas)</label><input id="pdur" type="number" min="0" max="300" value="${E(FM.dur)}" oninput="FM.dur=this.value"></div><div class="f"><label class="f">Pengacakan CBT</label><label class="chip"><input id="pacak" type="checkbox" ${FM.acak ? 'checked' : ''} onchange="FM.acak=this.checked"><span>🔀 Acak urutan soal & opsi</span></label></div></div>
    <label class="f">Tautan video / sumber (opsional)</label><input id="pl" type="url" placeholder="https://" value="${E(FM.l)}" oninput="FM.l=this.value">
    <label class="f">Unggah PDF / foto / dokumen (maks 8 MB)</label><input id="pf" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,image/*" onchange="FM.file=this.files[0]||null">
    <div id="pv"><label class="f">Atau unggah video dari perangkat (maks 500 MB)</label><input id="pvf" type="file" accept="video/*" onchange="FM.video=this.files[0]||null"></div>
    <div id="ph"><label class="f">🌐 Atau unggah file HTML interaktif (maks 8 MB)</label><input id="phf" type="file" accept=".html,.htm,text/html" onchange="pickHtml(this)"><div class="row" style="margin-top:0"><button class="btn sm" onclick="prevHtml()">👁 Pratinjau file</button><small id="phn" class="mu"></small></div></div>
  </div>
  <div id="ps"><div class="card"><b>✨ Buat soal dengan AI</b><p class="mu" style="margin:2px 0 8px">Butuh API key Gemini di menu Akun (atau Mode Simulasi di Demo).</p><label class="f">Topik / tujuan pembelajaran</label><input id="gt" value="${E(FM.gt)}" oninput="FM.gt=this.value"><div class="row"><div class="f"><label class="f">Jumlah PG</label><input id="gp" type="number" value="${E(FM.gp)}" min="0" max="20" oninput="FM.gp=this.value"></div><div class="f"><label class="f">Jumlah uraian</label><input id="gu" type="number" value="${E(FM.gu)}" min="0" max="10" oninput="FM.gu=this.value"></div></div><button class="btn pri" onclick="genAI()">Generate soal</button></div>
  <h3>Daftar soal <span id="sc" class="mu"></span></h3><div id="sl"></div><div class="row"><button class="btn" onclick="addQ('pg')">＋ Pilihan ganda</button><button class="btn" onclick="addQ('uraian')">＋ Uraian</button></div></div>
  <div id="pe"></div><button id="pb" class="btn pri blk" onclick="savePost()">Publikasikan</button>`;
  const g = id => document.getElementById(id);
  g('pm').hidden = NT !== 'lkpd';
  g('pdl').hidden = !NL.includes(NT);
  g('pcbt').hidden = NT !== 'kuis';
  g('ps').hidden = !NL.includes(NT);
  g('pv').hidden = !(NT === 'materi' || NT === 'lkpd');
  g('ph').hidden = !['materi', 'tugas', 'lkpd'].includes(NT);
  g('pmo').value = FM.mo;
  rSO(); syncSoal();
}
function setT(t) {
  NT = t; document.querySelectorAll('#ptt button').forEach(x => x.classList.toggle('on', x.dataset.t === t));
  const a = document.getElementById('pm'), b = document.getElementById('ps'); if (!a || !b) { tNew(t, 1); return; }
  a.hidden = t !== 'lkpd';
  b.hidden = !NL.includes(t);
  document.getElementById('pdl').hidden = !NL.includes(t);
  document.getElementById('pcbt').hidden = t !== 'kuis';
  const c = document.getElementById('pv'); if (c) c.hidden = !(t === 'materi' || t === 'lkpd');
  const ph = document.getElementById('ph'); if (ph) ph.hidden = !['materi', 'tugas', 'lkpd'].includes(t);
  syncSoal();
}
function addQ(t) { SO.push(t === 'pg' ? { t: 'pg', q: '', o: ['', '', '', ''], k: 0 } : { t: 'uraian', q: '', k: '' }); rSO(); }
function rSO() {
  $('#sc').textContent = SO.length ? '(' + SO.length + ')' : '';
  $('#sl').innerHTML = SO.length ? SO.map((q, i) => `<div class="q"><div class="row" style="margin:0"><b>${i + 1}. ${q.t === 'pg' ? 'Pilihan ganda' : 'Uraian'}</b><div class="sp"></div><button class="btn sm dg" onclick="SO.splice(${i},1);rSO()">✕</button></div><textarea rows="2" oninput="SO[${i}].q=this.value">${E(q.q)}</textarea>` + (q.t === 'pg' ? q.o.map((o, j) => `<div class="op"><input type="radio" name="k${i}" ${q.k === j ? 'checked' : ''} onchange="SO[${i}].k=${j}"><input value="${E(o)}" placeholder="Opsi ${'ABCD'[j]}" oninput="SO[${i}].o[${j}]=this.value"></div>`).join('') + '<small>Bulatan = kunci jawaban</small>' : `<small>Pedoman / kunci</small><textarea rows="2" oninput="SO[${i}].k=this.value">${E(q.k)}</textarea>`) + '</div>').join('') : '<div class="empty">Belum ada soal. Generate dengan AI atau tambah manual.</div>';
}
function genAI() { run(async () => { const r = await call('gen', { mapel: S.m.nama, kelas: S.m.kelas.split(',')[0], topik: FM.gt, pg: FM.gp, uraian: FM.gu }, 'AI sedang membuat soal…'); SO = SO.concat(r); rSO(); toast(r.length + ' soal ditambahkan.'); }); }
function pubErr(m, el) { const e = document.getElementById('pe'); if (e) e.innerHTML = `<div class="note" style="background:var(--errbg);color:var(--err)">⚠ ${E(m)}</div>`; if (el && el.focus) el.focus(); toast(m, 1); }
async function savePost() {
  const t = NT, fl = FM.file, pe = document.getElementById('pe'); if (pe) pe.innerHTML = '';
  if (!String(FM.j || '').trim()) return pubErr('Judul wajib diisi.', document.getElementById('pj'));
  const hf = ['materi', 'tugas', 'lkpd'].includes(t) ? FM.html : null;
  if (hf) { try { chkHtml(hf); } catch (e) { return pubErr(e.message); } if (fl || FM.video) return pubErr('Pilih salah satu: file HTML, PDF/foto, atau video.'); }
  if (NL.includes(t) && !hf) {
    if (t === 'kuis' && !SO.length) return pubErr('Kuis belum punya soal.');
    const bad = SO.findIndex(q => !q.q.trim() || (q.t === 'pg' && q.o.some(o => !o.trim()))); if (bad >= 0) return pubErr('Soal nomor ' + (bad + 1) + ' masih kosong.');
  }
  if (!(FM.kc || []).length) return pubErr('Pilih minimal satu kelas tujuan postingan.');
  const vf = (t === 'materi' || t === 'lkpd') ? FM.video : null;
  if (fl && fl.size > 3e7) return pubErr('File terlalu besar. Gunakan unggah video.');
  if (vf && fl) return pubErr('Pilih salah satu: PDF/foto atau video.');
  if (vf && vf.size > 5e8) return pubErr('Video terlalu besar (maks 500 MB).');
  const b = document.getElementById('pb'); b.disabled = true;
  try {
    let vfile = null, file = null, html = null;
    if (fl) { busy('Menyiapkan file…'); try { file = await prep(fl); } finally { busy(0); } }
    if (hf) { busy('Menyiapkan file…'); try { html = { name: hf.name, mime: 'text/html', b64: await fileB64(hf) }; } finally { busy(0); } }
    if (vf) {
      const mime = vf.type || 'video/mp4', ini = await call('vidInit', { mapel: S.m.id, name: vf.name, mime, size: vf.size, origin: location.origin }, 'Menyiapkan unggahan…');
      busy('Mengunggah video… 0%'); try { await putFile(ini.url, vf, mime); } finally { busy(0); }
      await call('vidDone', { id: ini.id }, 'Menyelesaikan…'); vfile = { id: ini.id, name: ini.name };
    }
    await call('postAdd', {
      vfile, mapel: S.m.id, tipe: t, judul: FM.j.trim(), isi: FM.i, link: FM.l.trim(),
      mode: t === 'lkpd' ? FM.mo : '', kelas: FM.kc,
      deadline: NL.includes(t) ? FM.dl : '',
      durasi: t === 'kuis' ? FM.dur : 0,
      acak: t === 'kuis' && FM.acak ? '1' : '',
      soal: JSON.stringify(NL.includes(t) && !hf ? SO : []), file, html
    }, 'Menyimpan postingan…');
    toast('✔ Berhasil dipublikasikan'); MT = 'post'; vM();
  } catch (e) { b.disabled = false; pubErr(e.message || String(e)); }
}
function cetak(id, key) {
  const p = D.posts.find(x => x.id === id);
  let h = `<h2>${E(p.judul)}</h2><p>${E(S.m.nama)} — Kelas ${E(S.m.kelas)}</p>` + (key ? '<h3>KUNCI JAWABAN</h3>' : '<p>Nama: ______________ &nbsp; Kelas: ______ &nbsp; Nilai: ______</p>');
  p.soal.forEach((q, i) => { h += `<div class="pq"><b>${i + 1}.</b> ${E(q.q)}`; if (q.t === 'pg') h += q.o.map((o, j) => `<div>&nbsp;&nbsp;${'ABCD'[j]}. ${E(o)}${key && q.k === j ? ' ✔' : ''}</div>`).join(''); if (key && q.t !== 'pg') h += `<div><i>Pedoman: ${E(q.k)}</i></div>`; h += '</div>'; });
  $('#pr').innerHTML = h; window.print();
}

/* ---------- buku paket ---------- */
function vBuku() {
  $('#v').innerHTML = sk(4);
  run(async () => {
    const r = await call('buku', {});
    if (r.need) { $('#v').innerHTML = `<h2>Buku Paket</h2><div class="note">Folder buku paket belum diatur. ${S.me.role === 'admin' ? 'Isi tautan folder Google Drive di Admin → Pengaturan.' : 'Minta admin mengisinya di menu Admin → Pengaturan.'}</div>`; return; }
    D.b = r.list;
    $('#v').innerHTML = '<div class="row"><h2>Buku Paket</h2><div class="sp"></div><button class="btn sm" onclick="refBuku()">↻ Muat ulang</button></div><input id="bq" placeholder="🔍 Cari buku…" oninput="fb()"><div id="bl"></div>'; fb();
  });
}
function fb() {
  const q = ($('#bq').value || '').toLowerCase();
  const h = D.b.map(g => { const a = g.a.filter(f => f.n.toLowerCase().includes(q)); return a.length ? `<h3>${E(g.f)}</h3><div class="grid">${a.map(f => `<a class="card cl mrow" style="text-decoration:none;color:inherit" href="${dl(E(f.id))}" target="_blank" rel="noopener"><div class="av" style="background:#1D4ED8">📖</div><div><b>${E(f.n)}</b></div></a>`).join('')}</div>` : ''; }).join('');
  $('#bl').innerHTML = h || '<div class="empty">Tidak ada buku.</div>';
}
function refBuku() { run(async () => { await call('bukuFresh', { fresh: 1 }, 'Memuat ulang…'); vBuku(); }); }

/* ---------- admin ---------- */
function vAdmin() {
  RT++; const T = [['kelas', 'Kelas'], ['siswa', 'Siswa'], ['user', 'Pengguna'], ['mapel', 'Mapel'], ['cfg', 'Pengaturan']];
  $('#v').innerHTML = `<h2>Admin</h2><div class="seg">${T.map(t => `<button class="${AT == t[0] ? 'on' : ''}" onclick="AT='${t[0]}';vAdmin()">${t[1]}</button>`).join('')}</div><div id="ac">${sk(2)}</div>`;
  ({ kelas: aKelas, siswa: aSiswa, user: aUser, mapel: aMapel, cfg: aCfg })[AT]();
}
function aKelas() {
  run(async () => {
    const k = await call('kelasInfo'); D.kl = k.map(x => x.nama);
    $('#ac').innerHTML = `<div class="card"><b>Tambah kelas</b><p class="mu" style="margin:2px 0 8px">Pisahkan dengan koma, mis. <i>7A, 7B, 8A</i></p><input id="kn" placeholder="Nama kelas"><button class="btn pri" onclick="addK()">Tambah</button></div><h3>Daftar kelas (${k.length})</h3>` + (k.length ? `<div class="chips">${k.map((x, i) => `<span class="kc">${E(x.nama)} <small>${x.n} siswa</small><button onclick="delK(${i})" title="Hapus">✕</button></span>`).join('')}</div>` : '<div class="empty">Belum ada kelas.</div>');
  });
}
function addK() { run(async () => { const n = await call('kelasAdd', { names: $('#kn').value }, 'Menyimpan…'); bust('kl'); toast(n + ' kelas ditambahkan'); aKelas(); }); }
async function delK(i) { const n = D.kl[i]; if (await sure('Hapus kelas ' + n + '?', 'Hapus')) run(async () => { await call('kelasDel', { nama: n }, 'Menghapus…'); bust('kl'); aKelas(); }); }
function aSiswa() {
  run(async () => {
    const k = await loadK(); if (!k.length) { $('#ac').innerHTML = '<div class="note">Buat kelas dulu di tab Kelas.</div>'; return; }
    $('#ac').innerHTML = `<div class="card"><b>Impor siswa (Excel/CSV)</b><p class="mu" style="margin:2px 0 8px">Kolom: NISN, Nama, Kelas, Tanggal Lahir.</p><div class="row"><button class="btn sm" onclick="tpl()">⬇ Unduh templat</button></div><input id="xf" type="file" accept=".xlsx,.xls,.csv"><button class="btn pri" onclick="imp()">Unggah & simpan</button><div id="ir"></div></div>
    <div class="card"><b>Tambah satu siswa</b><label class="f">NISN</label><input id="sn" inputmode="numeric"><label class="f">Nama</label><input id="sm"><label class="f">Kelas</label><select id="sk">${k.map(x => `<option>${E(x)}</option>`).join('')}</select><label class="f">Tanggal lahir</label><input id="sl2" type="date"><button class="btn pri" onclick="addS()">Simpan</button></div>`;
  });
}
function addS() { run(async () => { await call('userAdd', { role: 'siswa', nisn: $('#sn').value, nama: $('#sm').value, kelas: $('#sk').value, lahir: $('#sl2').value }, 'Menyimpan…'); toast('Siswa disimpan'); $('#sn').value = ''; $('#sm').value = ''; }); }
function aUser() {
  run(async () => {
    const k = await loadK();
    $('#ac').innerHTML = `<div class="row"><input id="uq" placeholder="🔍 Cari nama / NISN" oninput="fuDeb()" style="flex:1;margin:0"><select id="uk" onchange="fu()" style="width:auto;margin:0"><option value="">Semua</option><option value="__staf">Guru/Admin</option>${k.map(x => `<option>${E(x)}</option>`).join('')}</select><button class="btn pri" onclick="staffForm()">＋ Guru/Admin</button></div><small id="uc"></small><div id="ul" style="margin-top:8px"></div>`; fu();
  });
}
let _fu; function fuDeb() { clearTimeout(_fu); _fu = setTimeout(fu, 350); }
function fu() {
  run(async () => {
    const r = await call('users', { q: $('#uq').value, kelas: $('#uk').value });
    $('#uc').textContent = r.total + ' pengguna' + (r.total > r.list.length ? ' (menampilkan ' + r.list.length + ')' : '');
    $('#ul').innerHTML = r.list.map(x => `<div class="card mrow">${av(x.nama)}<div style="flex:1"><b>${E(x.nama)}</b><br><small>${E(x.role === 'siswa' ? 'Siswa · NISN ' + x.nisn + ' · ' + x.kelas : x.role + ' · ' + x.username)}</small></div><button class="btn sm dg" onclick="delU('${x.id}')">Hapus</button></div>`).join('') || '<div class="empty">Tidak ada.</div>';
  });
}
function staffForm() { modal(head('Tambah Guru / Admin') + `<label class="f">Peran</label><select id="gr"><option value="guru">Guru</option><option value="admin">Admin</option></select><label class="f">Username</label><input id="gu2" autocapitalize="none"><label class="f">Nama lengkap</label><input id="gm"><label class="f">Password (min. 6)</label><input id="gp2" type="password"><button class="btn pri blk" onclick="addG()">Simpan</button>`); }
function addG() { run(async () => { await call('userAdd', { role: $('#gr').value, username: $('#gu2').value, nama: $('#gm').value, pass: $('#gp2').value }, 'Menyimpan…'); bust('ml'); closeM(); toast('Akun disimpan'); aUser(); }); }
async function delU(id) { if (await sure('Hapus pengguna ini?', 'Hapus')) run(async () => { await call('userDel', { id }, 'Menghapus…'); fu(); }); }
function aMapel() {
  run(async () => {
    const l = await loadM();
    $('#ac').innerHTML = `<div class="row"><div class="sp"></div><button class="btn pri" onclick="mapelForm()">＋ Mapel</button></div>` + (l.length ? l.map(x => `<div class="card mrow">${av(x.nama)}<div style="flex:1"><b>${E(x.nama)}</b><br><small>Kelas ${E(x.kelas)} · ${E(x.gn)}</small></div><button class="btn sm dg" onclick="delM('${x.id}','${E(x.nama).replace(/'/g, '')}')">Hapus</button></div>`).join('') : '<div class="empty">Belum ada mapel.</div>');
  });
}
async function delM(id, n) { if (await sure('Hapus mapel "' + n + '" beserta SEMUA isinya?', 'Hapus semua')) run(async () => { await call('mapelDel', { id }, 'Menghapus mapel…'); bust('ml'); toast('Mapel dihapus'); aMapel(); }); }
function aCfg() {
  run(async () => {
    const c = await call('cfgGet');
    $('#ac').innerHTML = `<div class="card"><b>Identitas sekolah</b><label class="f" style="margin-top:8px">Nama sekolah</label><input id="cs" value="${E(c.sekolah)}"><button class="btn pri" onclick="saveCfg('sekolah')">Simpan</button></div>
    <div class="card"><b>Folder Buku Paket (Google Drive)</b><input id="cb" type="url" placeholder="https://drive.google.com/drive/folders/…" value="${c.buku ? 'https://drive.google.com/drive/folders/' + E(c.buku) : ''}"><button class="btn pri" onclick="saveCfg('buku')">Simpan</button></div>
    <div class="card"><b>API key Gemini bersama</b><p class="mu" style="margin:2px 0 8px">${c.hasGlobalKey ? '<span class="ok">Sudah tersimpan</span>' : 'Belum diisi.'}</p><input id="cg" type="password" autocomplete="off" placeholder="API key"><div class="row"><button class="btn pri" onclick="saveCfg('gkey')">Simpan</button>${c.hasGlobalKey ? '<button class="btn dg" onclick="saveCfg(\'gclear\')">Hapus key</button>' : ''}</div></div>
    <div class="card"><b>Folder penyimpanan file (Google Drive)</b><label class="f">📎 Lampiran materi</label><input id="fu1" value="${E(c.up)}"><label class="f">🎬 Video</label><input id="fu2" value="${E(c.vid)}"><label class="f">📝 Pengumpulan siswa</label><input id="fu3" value="${E(c.sub)}"><button class="btn pri" onclick="saveFolders()">Simpan folder</button></div>`;
    D.cfg = c;
  });
}
function saveFolders() {
  run(async () => {
    const c = D.cfg, p = {}, v = [$('#fu1').value.trim(), $('#fu2').value.trim(), $('#fu3').value.trim()], id = [c.upId, c.vidId, c.subId];
    ['fup', 'fvid', 'fsub'].forEach((k, i) => { if (v[i] && v[i].indexOf(id[i]) < 0) p[k] = v[i]; });
    if (!Object.keys(p).length) return toast('Tidak ada folder yang diubah');
    await call('cfgSet', p, 'Memeriksa akses folder…'); toast('Folder disimpan'); aCfg();
  });
}
function saveCfg(k) {
  run(async () => {
    const p = {}; if (k === 'sekolah') p.sekolah = $('#cs').value; if (k === 'buku') p.buku = $('#cb').value; if (k === 'gkey') { p.gkey = $('#cg').value.trim(); if (!p.gkey) throw new Error('API key kosong'); } if (k === 'gclear') p.gclear = 1;
    await call('cfgSet', p, 'Menyimpan…'); if (k === 'sekolah') S.me = await call('me'); toast('Tersimpan'); k === 'sekolah' ? main() : aCfg();
  });
}
function tpl() { loadXLSX().then(() => { const ws = XLSX.utils.aoa_to_sheet([['NISN', 'Nama', 'Kelas', 'Tanggal Lahir'], ['0012345678', 'Contoh Siswa', (D.kl || ['7A'])[0], '2011-05-20']]), wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Siswa'); XLSX.writeFile(wb, 'templat_siswa.xlsx'); }).catch(e => toast(e.message, 1)); }
function imp() {
  const f = $('#xf').files[0]; if (!f) return toast('Pilih file dulu', 1);
  run(async () => {
    await loadXLSX(); const buf = await f.arrayBuffer();
    const wb = XLSX.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
    const p = n => ('0' + n).slice(-2), ymd = c => { const d = new Date(c.getTime() + 432e5); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
    let rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }).map(x => x.map(c => c instanceof Date ? ymd(c) : c));
    if (rows.length && !/^\d/.test(String(rows[0][0]).trim())) rows.shift(); rows = rows.filter(x => x.some(c => String(c).trim()));
    if (!rows.length) throw new Error('File kosong');
    const o = await call('userBulk', { rows }, 'Menyimpan ' + rows.length + ' siswa…');
    $('#ir').innerHTML = `<p class="ok"><b>${o.ok}</b> siswa tersimpan.</p>` + (o.err.length ? `<div class="note">${o.err.map(E).join('<br>')}</div>` : '');
  });
}

/* ---------- akun ---------- */
function vAkun() {
  const m = S.me, g = m.role !== 'siswa';
  const notifState = 'Notification' in window ? Notification.permission : 'unsupported';
  $('#v').innerHTML = `<h2>Akun</h2>
    <div class="card mrow">${av(m.nama)}<div><b>${E(m.nama)}</b><br><small>${m.role}${m.kelas ? ' · ' + E(m.kelas) : ''}${ST.demo() ? ' · Mode Demo' : ''}</small></div></div>
    <div class="card"><b>Preferensi Aplikasi</b>
      <div class="row" style="margin-top:8px">
        <button class="btn sm" onclick="toggleTheme()">🌓 Ganti Tema Terang/Gelap</button>
        ${notifState !== 'unsupported' ? `<button class="btn sm" onclick="reqNotif()">🔔 Notifikasi (${notifState === 'granted' ? 'Aktif' : 'Nonaktif'})</button>` : ''}
        ${deferredInstall ? `<button class="btn sm pri" onclick="installPWA()">⬇ Pasang di Perangkat</button>` : ''}
        ${ST.demo() ? `<button class="btn sm" onclick="window.KP_DEMO.reset();toast('Data demo direset');main()">↺ Reset Data Demo</button>` : ''}
      </div>
    </div>` +
    (g ? `<div class="card"><b>API key Google Gemini</b><p class="mu" style="margin:2px 0 8px">Buat gratis di aistudio.google.com/apikey. ${m.hasKey ? '<span class="ok">Sudah tersedia</span>' : 'Belum diisi.'}</p><input id="ak" type="password" autocomplete="off" placeholder="API key"><label class="f">Model AI</label><select id="am">${['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].concat(['gemini-flash-lite-latest', 'gemini-flash-latest', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].includes(m.model) ? [] : [m.model]).map(o => `<option value="${E(o)}"${o === m.model ? ' selected' : ''}>${E(o)}</option>`).join('')}</select><button class="btn pri" onclick="saveK()">Simpan</button></div>
    <div class="card"><b>Ganti password</b><input id="op" type="password" placeholder="Password lama" style="margin-top:8px"><input id="np" type="password" placeholder="Password baru (min. 6)"><button class="btn" onclick="chPw()">Ganti password</button></div>` : '') +
    '<button class="btn dg blk" onclick="out()">Keluar</button>';
}
function saveK() { run(async () => { await call('saveKey', { key: $('#ak').value.trim(), model: $('#am').value }, 'Menyimpan…'); S.me = await call('me'); toast('Tersimpan'); vAkun(); }); }
function chPw() { run(async () => { await call('pass', { old: $('#op').value, pass: $('#np').value }, 'Menyimpan…'); $('#op').value = ''; $('#np').value = ''; toast('Password diganti'); }); }

/* ---------- FILE HTML INTERAKTIF (sama dengan v2, terjaga keamanannya) ---------- */
const HSAND = 'allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads';
const CSP_LIVE = "default-src 'none'; script-src 'unsafe-inline' https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com; style-src 'unsafe-inline' https://fonts.googleapis.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; font-src data: https://fonts.gstatic.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; img-src data: blob: https:; media-src data: blob: https:; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://drive.google.com; connect-src 'none'; form-action 'none'";
const CSP_VIEW = "default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src data: blob: https:; media-src data: https:";

function hname(nama, judul) {
  const sl = (s, n) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, n).replace(/_+$/, '');
  return (sl(nama, 40) || 'Siswa') + '_' + (sl(judul, 60) || 'Materi') + '.html';
}
function chkHtml(f) {
  if (!f) throw new Error('Pilih file HTML dulu');
  if (!/\.html?$/i.test(f.name)) throw new Error('File harus berekstensi .html atau .htm');
  if (f.size > 8e6) throw new Error('File HTML terlalu besar (maks 8 MB)');
  return f;
}
function kpStats(d) {
  var o = { q: { t: 0, d: 0, r: 0 }, f: { t: 0, f: 0 }, c: { t: 0, c: 0 } }, i, n, x;
  n = d.querySelectorAll('.mx-quiz');
  for (i = 0; i < n.length; i++) { o.q.t++; if (n[i].getAttribute('data-done')) { o.q.d++; if (!n[i].querySelector('.mx-opts button.no')) o.q.r++; } }
  n = d.querySelectorAll('textarea, input[type=text], input[type=number], input[type=search], input[type=email], input[type=url], input:not([type])');
  for (i = 0; i < n.length; i++) { x = n[i]; if (x.type === 'hidden') continue; o.f.t++; if (String(x.value || '').replace(/\s+/g, '') !== '') o.f.f++; }
  n = d.querySelectorAll('input[type=checkbox]');
  for (i = 0; i < n.length; i++) { o.c.t++; if (n[i].checked) o.c.c++; }
  return o;
}
function kpBridge() {
  var P = window.parent, lt = 0;
  function send(m) { try { P.postMessage(m, '*'); } catch (e) {} }
  function mark() { var n = Date.now(); if (n - lt > 800) { lt = n; send({ kp: 'dirty' }); } }
  function grow(t) { var b = t.parentNode; if (!b) return; var h0 = +b.getAttribute('data-kp-h') || 0; t.style.height = '0px'; var need = t.scrollHeight + 4; t.style.height = ''; b.style.height = Math.max(h0, need) + 'px'; }
  function enhance() {
    var L = document.querySelectorAll('.mx-lines'), i, t;
    if (L.length && !document.getElementById('kp-style')) {
      var st = document.createElement('style'); st.id = 'kp-style';
      st.textContent = '.mx-lines>textarea.kp-ta{position:absolute;left:0;top:0;width:100%;height:100%;box-sizing:border-box;margin:0;padding:0 10px;border:0;outline:0;background:transparent;resize:none;overflow:hidden;font:inherit;font-size:11pt;line-height:8mm;color:#1f2a44;border-radius:12px}.mx-lines>textarea.kp-ta:focus{background:rgba(255,249,227,.5)}';
      (document.head || document.documentElement).appendChild(st);
    }
    for (i = 0; i < L.length; i++) {
      t = L[i].querySelector('textarea.kp-ta');
      if (!t) { L[i].setAttribute('data-kp-h', Math.round(L[i].getBoundingClientRect().height)); t = document.createElement('textarea'); t.className = 'kp-ta'; t.setAttribute('placeholder', 'Ketik jawabanmu di sini…'); L[i].appendChild(t); }
      grow(t);
    }
  }
  function small(img, s) {
    return new Promise(function (ok) {
      var im = new Image();
      im.onload = function () {
        try {
          var k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k));
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
          var o = c.toDataURL('image/jpeg', .8); if (o.length < s.length) img.setAttribute('src', o);
        } catch (e) {} ok();
      };
      im.onerror = function () { ok(); }; im.src = s;
    });
  }
  function snap() {
    var live = document.documentElement, clone = live.cloneNode(true), i, j, a, b;
    var A = live.querySelectorAll('input,textarea,select'), B = clone.querySelectorAll('input,textarea,select');
    for (i = 0; i < A.length; i++) {
      a = A[i]; b = B[i]; if (!b) continue;
      if (a.tagName === 'TEXTAREA') b.textContent = (a.value.charAt(0) === '\n' ? '\n' : '') + a.value;
      else if (a.tagName === 'SELECT') { for (j = 0; j < a.options.length; j++) { if (a.options[j].selected) b.options[j].setAttribute('selected', ''); else b.options[j].removeAttribute('selected'); } }
      else if (a.type === 'checkbox' || a.type === 'radio') { if (a.checked) b.setAttribute('checked', ''); else b.removeAttribute('checked'); }
      else if (a.type !== 'file' && a.type !== 'password') b.setAttribute('value', a.value);
    }
    ['kp-bridge', 'kp-csp', 'kp-base'].forEach(function (id) { var e = clone.querySelector('#' + id); if (e && e.parentNode) e.parentNode.removeChild(e); });
    var jobs = [], imgs = clone.querySelectorAll('img');
    for (i = 0; i < imgs.length; i++) { var s = imgs[i].getAttribute('src') || ''; if (/^data:image\/(png|jpe?g|webp|bmp)/i.test(s) && s.length > 350000) jobs.push(small(imgs[i], s)); }
    return Promise.all(jobs).then(function () { return { html: '<!DOCTYPE html>\n' + clone.outerHTML, stat: kpStats(document) }; });
  }
  document.addEventListener('click', function (e) {
    var t = e.target, a = t && t.closest ? t.closest('a[href^="#"]') : null;
    if (a) { e.preventDefault(); var id = a.getAttribute('href').slice(1), el = null; try { id = decodeURIComponent(id); } catch (x) {} if (id) el = document.getElementById(id) || document.getElementsByName(id)[0]; if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth' }); else if (!id) window.scrollTo(0, 0); }
    if (t && t.closest && t.closest('button,label,summary,[role=button]')) mark();
  }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('kp-ta')) grow(t); mark(); }, true);
  document.addEventListener('change', mark, true);
  window.addEventListener('message', function (e) {
    var d = e.data; if (e.source !== P || !d || d.kp !== 'snap') return;
    snap().then(function (r) { send({ kp: 'snap', id: d.id, html: r.html, stat: r.stat }); }, function (er) { send({ kp: 'snap', id: d.id, err: String((er && er.message) || er) }); });
  });
  function go() { enhance(); send({ kp: 'ready' }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
}
function hvDoc(html, live) {
  let inj = '<meta http-equiv="Content-Security-Policy" id="kp-csp" content="' + (live ? CSP_LIVE : CSP_VIEW) + '">';
  if (live) inj += '<base target="_blank" id="kp-base"><script id="kp-bridge">var kpStats=' + kpStats.toString() + ';(' + kpBridge.toString() + ')();<\/script>';
  html = String(html == null ? '' : html);
  let m = html.match(/<head(?:\s[^>]*)?>/i);
  if (m) return html.slice(0, m.index + m[0].length) + inj + html.slice(m.index + m[0].length);
  m = html.match(/<html(?:\s[^>]*)?>/i);
  if (m) return html.slice(0, m.index + m[0].length) + '<head>' + inj + '</head>' + html.slice(m.index + m[0].length);
  return '<!DOCTYPE html><html><head><meta charset="utf-8">' + inj + '</head><body>' + html + '</body></html>';
}
function dlHtml(name, text) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 8000);
}
function askText(title, label) {
  return new Promise(res => {
    const o = document.createElement('div'); o.className = 'ov'; o.style.zIndex = 90;
    o.innerHTML = `<div class="sheet"><h3 style="margin-top:0">${E(title)}</h3><label class="f">${E(label)}</label><input id="atx" autocomplete="off"><div class="row"><button class="btn" id="acn">Batal</button><button class="btn pri" id="aok">Kirim</button></div></div>`;
    document.body.appendChild(o); const i = o.querySelector('#atx'); i.focus();
    const done = v => { o.remove(); res(v); };
    o.querySelector('#acn').onclick = () => done(null);
    o.querySelector('#aok').onclick = () => { const v = i.value.trim(); if (!v) { toast('Isi dulu', 1); return; } done(v); };
    i.onkeydown = e => { if (e.key === 'Enter') o.querySelector('#aok').click(); };
  });
}

const HV = { el: null, fr: null, o: null, dirty: false, pend: {}, seq: 0, ready: false, last: null };
window.addEventListener('message', e => {
  if (!HV.fr || e.source !== HV.fr.contentWindow) return;
  const d = e.data; if (!d || typeof d !== 'object') return;
  if (d.kp === 'dirty') HV.dirty = true;
  else if (d.kp === 'ready') HV.ready = true;
  else if (d.kp === 'snap' && HV.pend[d.id]) { const f = HV.pend[d.id]; delete HV.pend[d.id]; f(d); }
});
document.addEventListener('fullscreenchange', () => { if (HV.el && !document.fullscreenElement) hvSyncFull(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !document.fullscreenElement && !document.querySelector('.ov')) { if (HV.el) hvClose(); else if (GV.el) gvClose(); } });
function hvOpen(o) {
  hvClose(true);
  const live = o.mode === 'work', el = document.createElement('div'); el.id = 'hv'; el.className = 'hv';
  const b = [];
  if (o.canSave) b.push(`<button class="btn sm" data-a="save">💾 Simpan</button>`);
  if (o.canSend) b.push('<button class="btn sm pri" data-a="send">📤 Kirim ke guru</button>');
  if (o.dlName) b.push('<button class="btn sm" data-a="dl">⬇ Unduh</button>');
  b.push('<button class="btn sm" data-a="full">⛶ Halaman penuh</button><button class="btn sm" data-a="x">✕ Tutup</button>');
  el.innerHTML = `<div class="hvb"><b class="hvt">${E(o.title)}</b>${o.sub ? `<span class="hvm">${E(o.sub)}</span>` : ''}<div class="sp"></div>${b.join('')}</div><div class="hvw"><iframe class="hvfr" title="${E(o.title)}"></iframe><div class="hvl">Memuat…</div></div>`;
  const fr = el.querySelector('iframe');
  fr.setAttribute('sandbox', live ? HSAND : '');
  fr.addEventListener('load', () => { const l = el.querySelector('.hvl'); if (l) l.remove(); });
  fr.srcdoc = hvDoc(o.html, live);
  el.addEventListener('click', ev => {
    const a = ev.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
    if (k === 'x') hvClose(); else if (k === 'full') hvFull(); else if (k === 'save') hvSave(); else if (k === 'send') hvSend(); else if (k === 'dl') dlHtml(o.dlName, o.html);
  });
  document.body.appendChild(el); document.documentElement.classList.add('hvo');
  Object.assign(HV, { el, fr, o, dirty: false, pend: {}, ready: false, last: null });
}
function hvSyncFull(on) { if (!HV.el) return; HV.el.classList.toggle('full', on); const b = HV.el.querySelector('[data-a=full]'); if (b) b.textContent = on ? '⤢ Keluar halaman penuh' : '⛶ Halaman penuh'; }
function hvFull() { const el = HV.el; if (!el) return; const on = !el.classList.contains('full'); hvSyncFull(on); try { if (on && el.requestFullscreen) el.requestFullscreen().catch(() => {}); else if (!on && document.fullscreenElement) document.exitFullscreen(); } catch (e) {} }
async function hvUnfull() { if (document.fullscreenElement) { try { await document.exitFullscreen(); } catch (e) {} await sleep(150); } }
async function hvClose(force) {
  if (!HV.el) return true;
  if (!force && HV.dirty && HV.o && HV.o.canSave) { await hvUnfull(); if (!await sure('Tutup file? Perubahan yang belum dikirim akan hilang.', 'Tutup')) return false; }
  if (document.fullscreenElement) { try { document.exitFullscreen(); } catch (e) {} }
  if (HV.el) HV.el.remove(); HV.el = HV.fr = HV.o = null; document.documentElement.classList.remove('hvo'); return true;
}
function hvSnap() {
  return new Promise((ok, no) => {
    if (!HV.fr) return no(new Error('File sudah ditutup'));
    const id = ++HV.seq, to = setTimeout(() => { delete HV.pend[id]; no(new Error('File tidak merespons.')); }, 20000);
    HV.pend[id] = r => { clearTimeout(to); r.err ? no(new Error(r.err)) : ok(r); };
    HV.fr.contentWindow.postMessage({ kp: 'snap', id }, '*');
  });
}
async function hvTake() { busy('Menyiapkan file…'); let r; try { r = await hvSnap(); } finally { busy(0); } const sz = new Blob([r.html]).size; if (sz > 8e6) throw new Error('Ukuran melebihi batas 8 MB.'); return r; }
async function hvSave() { await hvUnfull(); run(async () => { const r = await hvTake(); dlHtml(HV.o.fname, r.html); HV.dirty = false; toast('Tersimpan: ' + HV.o.fname); }); }
async function hvSend() {
  await hvUnfull();
  run(async () => {
    const o = HV.o, r = await hvTake(); let ang = '';
    if (o.post.mode === 'kelompok') { ang = await askText('Kirim LKPD kelompok', 'Nama anggota kelompok'); if (ang === null) return; }
    else if (!await sure('Kirim pekerjaan ini ke guru?', 'Kirim')) return;
    const b64 = await fileB64(new Blob([r.html], { type: 'text/html' }));
    const res = await call('submit', { post: o.post.id, html: { name: o.fname, mime: 'text/html', b64 }, anggota: ang, stat: r.stat }, 'Mengirim…');
    HV.dirty = false; HV.last = { name: res.name || o.fname, html: r.html };
    modal(`<div class="score">✔</div><p style="text-align:center">Terkirim ke guru sebagai<br><b>${E(HV.last.name)}</b></p><div class="row"><button class="btn blk" onclick="closeM()">Lanjut mengerjakan</button><button class="btn pri blk" onclick="closeM();hvClose(1)">Selesai & tutup</button></div>`);
    tPost();
  });
}
function htmlBox(p, g) {
  const nm = (p.file || '').split('|')[1] || 'file.html'; let b = '';
  if (g) b = `<button class="btn sm pri" onclick="bukaH('${p.id}')">▶ Buka file</button>`;
  else if (p.tipe === 'materi') b = `<button class="btn pri" onclick="bukaH('${p.id}')">▶ Buka materi interaktif</button>`;
  else if (!p.mine) b = `<button class="btn pri" onclick="bukaH('${p.id}')">✏️ Buka & kerjakan</button>`;
  else b = `<button class="btn sm" onclick="bukaH('${p.id}','view')">👁 Lihat pekerjaanku</button><button class="btn sm" onclick="bukaH('${p.id}','mine')">✏️ Lanjutkan</button><button class="btn sm" onclick="bukaH('${p.id}')">↺ Kerjakan ulang</button>`;
  return `<div class="hbox"><span class="tag">🌐 File interaktif</span> <small>${E(nm)}</small><div class="row">${b}</div></div>`;
}
function bukaH(id, how) {
  const p = (D.posts || []).find(x => x.id === id); if (!p) return;
  const g = S.me.role !== 'siswa', fn = hname(S.me.nama, p.judul);
  run(async () => {
    const r = how ? await call('htmlGet', { post: id, mine: 1 }, 'Memuat pekerjaanmu…') : await cached('h_' + id, 600000, () => call('htmlGet', { post: id }, 'Memuat file…'));
    hvOpen({ html: r.html, mode: how === 'view' ? 'view' : 'work', title: p.judul, sub: how === 'view' ? 'Pekerjaanku' : g ? 'Pratinjau guru' : '', fname: fn, post: p, canSave: !g && how !== 'view', canSend: !g && how !== 'view' && NL.includes(p.tipe), dlName: how === 'view' ? fn : g ? (r.name || 'materi.html') : '' });
  });
}

const GV = { el: null, po: null, list: [], belum: [], i: -1, flt: 'all', q: '', cache: {}, tk: 0, cur: null };
function gradeHtml(id) { run(async () => { const r = await call('subsHtml', { post: id }, 'Memuat pengumpulan…'); Object.assign(GV, { po: r.post, list: r.list, belum: r.belum, i: -1, flt: 'all', q: '', cache: {}, cur: null }); gvDraw(); const f = GV.list.findIndex(x => x.nilai === ''); gvPick(f >= 0 ? f : (GV.list.length ? 0 : -1)); }); }
function gvClose() { if (GV.el) GV.el.remove(); GV.el = null; GV.tk++; document.documentElement.classList.remove('hvo'); }
function gvDraw() {
  gvClose(); const el = document.createElement('div'); el.id = 'gv'; el.className = 'hv gv';
  el.innerHTML = `<div class="hvb"><b class="hvt">Penilaian: ${E(GV.po.judul)}</b><span class="hvm" id="gvc"></span><div class="sp"></div><button class="btn sm" onclick="gvClose()">✕ Tutup</button></div>
<div class="gvb"><aside class="gvl"><input id="gvq" placeholder="🔍 Cari nama…" oninput="GV.q=this.value;gvList()"><div class="seg" id="gvf"></div><div id="gvli"></div></aside>
<section class="gvm"><div class="gvt row"><button class="btn sm" onclick="gvTog()">☰ Daftar siswa</button><button class="btn sm" onclick="gvNav(-1)">←</button><button class="btn sm" onclick="gvNav(1)">→</button><b id="gvnm"></b></div><div class="hvw"><iframe class="hvfr" sandbox="" title="Pekerjaan siswa"></iframe><div class="hvl" id="gvl" hidden>Memuat…</div></div><div class="gvp" id="gvp"></div></section></div>`;
  document.body.appendChild(el); document.documentElement.classList.add('hvo'); GV.el = el; gvList();
}
function gvTog() { GV.el.classList.toggle('lst'); }
const gvVis = () => { const q = GV.q.trim().toLowerCase(), a = []; GV.list.forEach((x, k) => { if ((GV.flt === 'todo' && x.nilai !== '') || (GV.flt === 'done' && x.nilai === '') || (q && (x.nama + ' ' + x.kelas).toLowerCase().indexOf(q) < 0)) return; a.push(k); }); return a; };
function gvList() {
  if (!GV.el) return; const n = GV.list.filter(x => x.nilai !== '').length;
  $('#gvc').textContent = `${n}/${GV.list.length} dinilai · ${GV.belum.length} belum`;
  $('#gvf').innerHTML = [['all', 'Semua'], ['todo', 'Belum'], ['done', 'Sudah']].map(t => `<button class="${GV.flt == t[0] ? 'on' : ''}" onclick="GV.flt='${t[0]}';gvList()">${t[1]}</button>`).join('');
  const v = gvVis();
  $('#gvli').innerHTML = (v.length ? v.map(k => { const x = GV.list[k]; return `<button class="gi ${k === GV.i ? 'on' : ''}" onclick="gvPick(${k})"><span><b>${E(x.nama)}</b><small>${E(x.kelas)} · ${E(x.waktu)}</small></span><em class="${x.nilai === '' ? 'nn' : 'nv'}">${x.nilai === '' ? '—' : E(x.nilai)}</em></button>`; }).join('') : '<div class="empty">Tidak ada.</div>') +
    (GV.belum.length ? `<details style="margin-top:8px"><summary>Belum (${GV.belum.length})</summary>${GV.belum.map(x => `<div class="gb">${E(x.nama)} <small>${E(x.kelas)}</small></div>`).join('')}</details>` : '');
}
function gvNav(d) { const v = gvVis(), k = d > 0 ? v.find(x => x > GV.i) : v.filter(x => x < GV.i).pop(); if (k == null) return toast('Sudah di ujung daftar'); gvPick(k); }
async function gvPick(i) {
  if (!GV.el) return; GV.i = i; GV.el.classList.remove('lst'); gvList();
  const x = GV.list[i], fr = GV.el.querySelector('iframe'), tk = ++GV.tk;
  if (!x) { fr.srcdoc = ''; $('#gvp').innerHTML = '<div class="empty">Belum ada pengumpulan.</div>'; $('#gvnm').textContent = ''; return; }
  $('#gvnm').textContent = x.nama; $('#gvl').hidden = false;
  try {
    const r = GV.cache[x.id] || (GV.cache[x.id] = await call('htmlGet', { sub: x.id }));
    if (tk !== GV.tk || !GV.el) return;
    GV.cur = { x, html: r.html, name: r.name }; fr.srcdoc = hvDoc(r.html, false);
    let st = null; try { st = kpStats(new DOMParser().parseFromString(r.html, 'text/html')); } catch (e) {}
    gvPanel(x, st);
  } catch (e) { if (tk === GV.tk && GV.el) $('#gvp').innerHTML = `<div class="note">⚠ ${E(e.message || e)}</div>`; }
  finally { if (tk === GV.tk && GV.el) $('#gvl').hidden = true; }
}
function gvPanel(x, st) {
  let s = ''; if (st) {
    if (st.q.t) s += `<span class="gs">🧩 Kuis: <b>${st.q.r}</b>/${st.q.t}</span>`;
    if (st.f.t) s += `<span class="gs">✍️ Isian: <b>${st.f.f}</b>/${st.f.t}</span>`;
    if (st.c.t) s += `<span class="gs">☑ Ceklis: <b>${st.c.c}</b>/${st.c.t}</span>`;
  }
  let j = {}; try { j = JSON.parse(x.jawab || '{}'); } catch (e) {}
  const sug = st && st.q.t ? Math.round(st.q.r / st.q.t * 100) : null, fn = (x.file || '').split('|')[1] || GV.cur.name || 'pekerjaan.html';
  $('#gvp').innerHTML = `<div class="row" style="margin-top:0"><div style="flex:1;min-width:0"><b>${E(x.nama)}</b> <small>${E(x.kelas)} · ${E(x.waktu)}</small></div><button class="btn sm" onclick="gvDl()">⬇ ${E(fn)}</button></div>
<div>${s || '<small>Nilai berdasarkan tampilan file di atas.</small>'}${sug != null ? `<button class="btn sm" onclick="gvSet(${sug})">Saran ${sug}</button>` : ''}</div>
<div class="row"><input id="gvn" type="number" min="0" max="100" value="${E(x.nilai)}" placeholder="Nilai 0-100" style="max-width:130px;margin:0">${[60, 75, 80, 85, 90, 100].map(v => `<button class="btn sm" onclick="gvSet(${v})">${v}</button>`).join('')}</div>
<input id="gvk" placeholder="Catatan untuk siswa" value="${E(x.catatan)}"><div class="row" style="margin-bottom:0"><button class="btn" onclick="gvNav(-1)">←</button><button class="btn" onclick="gvSave(0)">Simpan</button><button class="btn pri" onclick="gvSave(1)">Simpan & lanjut →</button></div>`;
}
function gvSet(v) { const n = $('#gvn'); if (n) { n.value = v; n.focus(); } }
function gvDl() { if (GV.cur) dlHtml(((GV.cur.x.file || '').split('|')[1]) || GV.cur.name || 'pekerjaan.html', GV.cur.html); }
function gvSave(next) {
  const x = GV.list[GV.i]; if (!x) return; const v = $('#gvn').value.trim(), k = $('#gvk').value.trim();
  run(async () => { await call('nilaiSub', { id: x.id, nilai: v, catatan: k }); x.nilai = v === '' ? '' : String(Number(v)); x.catatan = k; gvList(); toast('Nilai tersimpan'); if (next) gvNav(1); });
}
function pickHtml(inp) {
  try { FM.html = inp.files[0] ? chkHtml(inp.files[0]) : null; } catch (e) { FM.html = null; inp.value = ''; toast(e.message, 1); }
  const n = document.getElementById('phn'); if (n) n.textContent = FM.html ? FM.html.name + ' · ' + (FM.html.size / 1024).toFixed(0) + ' KB' : '';
  syncSoal();
}
function syncSoal() { const s = document.getElementById('ps'); if (s) s.hidden = !NL.includes(NT) || !!(FM.html && NT !== 'kuis'); }
function prevHtml() { const f = FM.html; if (!f) return toast('Pilih file HTML dulu', 1); run(async () => { hvOpen({ html: await f.text(), mode: 'work', title: 'Pratinjau: ' + f.name, sub: 'Pratinjau guru', fname: f.name }); }); }

init();
