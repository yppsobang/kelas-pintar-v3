/* Mode Demo / Simulasi Lokal untuk Kelas Pintar v3 (dipakai bila backend belum diatur atau pengguna memilih Mode Demo) */
window.KP_DEMO = (function () {
  const K = 'kp3_demo_db';
  const now = () => {
    const d = new Date(), p = n => ('0' + n).slice(-2);
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  };
  const today = () => now().slice(0, 10);
  const uid = () => Math.random().toString(36).slice(2, 11);

  function seed() {
    const db = {
      sekolah: 'SMP Negeri 1 Nusantara',
      buku: '',
      kelas: ['7A', '7B', '8A'],
      users: [
        { id: 'u_admin', role: 'admin', username: 'admin', nama: 'Administrator Sekolah', pass: 'admin123', nisn: '', lahir: '', kelas: '' },
        { id: 'u_guru1', role: 'guru', username: 'budi', nama: 'Pak Budi Santoso, S.Pd', pass: 'guru123', nisn: '', lahir: '', kelas: '' },
        { id: 'u_guru2', role: 'guru', username: 'sari', nama: 'Bu Sari Dewi, M.Pd', pass: 'guru123', nisn: '', lahir: '', kelas: '' },
        { id: 'u_s1', role: 'siswa', username: '', nama: 'Andi Pratama', pass: '', nisn: '0011223344', lahir: '2011-05-14', kelas: '7A' },
        { id: 'u_s2', role: 'siswa', username: '', nama: 'Siti Aminah', pass: '', nisn: '0011223345', lahir: '2011-08-21', kelas: '7A' },
        { id: 'u_s3', role: 'siswa', username: '', nama: 'Bima Wijaya', pass: '', nisn: '0011223346', lahir: '2011-02-10', kelas: '7B' }
      ],
      mapel: [
        { id: 'm1', nama: 'Ilmu Pengetahuan Alam (IPA)', guru: 'u_guru1', kelas: '7A,7B' },
        { id: 'm2', nama: 'Matematika', guru: 'u_guru2', kelas: '7A,8A' },
        { id: 'm3', nama: 'Bahasa Indonesia', guru: 'u_guru1', kelas: '7A' }
      ],
      posts: [
        {
          id: 'p1', mapel: 'm1', tipe: 'materi', judul: 'Bab 1: Klasifikasi Makhluk Hidup',
          isi: 'Pelajari ciri-ciri makhluk hidup dan klasifikasi lima kingdom pada materi berikut.',
          link: '', file: '', fmt: '', mode: '', soal: [], dibuat: '2026-12-10 08:00', kelas: '', deadline: '', durasi: 0, acak: ''
        },
        {
          id: 'p2', mapel: 'm1', tipe: 'kuis', judul: 'Kuis CBT: Sistem Tata Surya & Ekosistem',
          isi: 'Kerjakan dengan jujur. Waktu 15 menit, soal dan pilihan diacak otomatis.',
          link: '', file: '', fmt: '', mode: '', dibuat: '2026-12-12 09:00', kelas: '', deadline: '2026-12-20 23:59', durasi: 15, acak: '1',
          soal: [
            { t: 'pg', q: 'Planet terdekat dari Matahari adalah…', o: ['Merkurius', 'Venus', 'Bumi', 'Mars'], k: 0 },
            { t: 'pg', q: 'Proses tumbuhan membuat makanan dengan bantuan cahaya matahari disebut…', o: ['Respirasi', 'Fotosintesis', 'Transpirasi', 'Adaptasi'], k: 1 },
            { t: 'pg', q: 'Komponen abiotik dalam suatu ekosistem adalah…', o: ['Rumput dan semut', 'Air, cahaya, dan tanah', 'Jamur dan bakteri', 'Ikan dan teratai'], k: 1 },
            { t: 'pg', q: 'Satuan SI untuk besaran panjang adalah…', o: ['Kilogram', 'Sekon', 'Meter', 'Kelvin'], k: 2 }
          ]
        },
        {
          id: 'p3', mapel: 'm2', tipe: 'tugas', judul: 'Latihan Soal Bilangan Bulat & Aljabar',
          isi: 'Selesaikan soal di bawah ini atau unggah foto catatan langkah pengerjaanmu.',
          link: '', file: '', fmt: '', mode: '', dibuat: '2026-12-11 10:30', kelas: '', deadline: '2026-12-18 17:00', durasi: 0, acak: '',
          soal: [
            { t: 'uraian', q: 'Hitung nilai x dari persamaan 3x + 5 = 20 beserta langkahnya!', k: '3x = 15 -> x = 5' }
          ]
        },
        {
          id: 'p4', mapel: 'm3', tipe: 'kuis', judul: 'Evaluasi Teks Deskripsi',
          isi: 'Kuis pilihan ganda singkat untuk mengukur pemahaman struktur teks deskripsi.',
          link: '', file: '', fmt: '', mode: '', dibuat: '2026-12-08 07:30', kelas: '', deadline: '2026-12-15 23:59', durasi: 10, acak: '',
          soal: [
            { t: 'pg', q: 'Tujuan utama teks deskripsi adalah…', o: ['Meyakinkan pembaca', 'Menggambarkan objek secara rinci', 'Menceritakan kronologi', 'Mengajak berbuat sesuatu'], k: 1 },
            { t: 'pg', q: 'Bagian awal teks deskripsi yang mengenalkan objek disebut…', o: ['Koda', 'Identifikasi', 'Simpulan', 'Resolusi'], k: 1 }
          ]
        }
      ],
      subs: [
        { id: 's1', post: 'p4', siswa: 'u_s1', jawab: JSON.stringify({ ans: ['1', '1'], teks: '', anggota: '' }), nilai: '100', waktu: '2026-12-08 08:15', file: '', catatan: 'Bagus sekali!', pelanggaran: 0 },
        { id: 's2', post: 'p3', siswa: 'u_s1', jawab: JSON.stringify({ ans: ['3x = 15, jadi x = 5'], teks: 'Sudah dikerjakan', anggota: '' }), nilai: '88', waktu: '2026-12-11 14:20', file: '', catatan: 'Langkah tepat.', pelanggaran: 0 },
        { id: 's3', post: 'p4', siswa: 'u_s2', jawab: JSON.stringify({ ans: ['1', '0'], teks: '', anggota: '' }), nilai: '50', waktu: '2026-12-08 08:30', file: '', catatan: '', pelanggaran: 1 }
      ],
      qa: [
        { id: 'q1', mapel: 'm1', siswa: 'u_s1', tanya: 'Pak, apakah materi kingdom Monera masuk di kuis besok?', jawab: 'Ya, pelajari ciri utama bakteri dan ganggang biru ya.', waktu: '2026-12-11 16:00' }
      ],
      absensi: [
        { id: 'a1', mapel: 'm1', kelas: '', tanggal: today(), judul: 'Pertemuan 4: Tata Surya', pin: '', buka: true, data: { u_s2: { s: 'H', t: '07:45' } }, dibuat: now() },
        { id: 'a2', mapel: 'm1', kelas: '', tanggal: '2026-12-10', judul: 'Pertemuan 3: Ekosistem', pin: '', buka: false, data: { u_s1: { s: 'H', t: '07:32' }, u_s2: { s: 'H', t: '07:35' }, u_s3: { s: 'I', t: '07:40' } }, dibuat: '2026-12-10 07:30' }
      ],
      forum: [
        {
          id: 'f1', mapel: 'm1', user: 'u_guru1', role: 'guru',
          judul: 'Diskusi Persiapan Praktikum Ekosistem',
          isi: 'Silakan tulis alat atau bahan apa saja yang sudah disiapkan oleh masing-masing kelompok.',
          replies: [
            { id: 'r1', user: 'u_s1', nama: 'Andi Pratama', role: 'siswa', isi: 'Kelompok kami sudah membawa termometer air dan lup, Pak.', waktu: '2026-12-11 13:10' }
          ],
          pinned: true, waktu: '2026-12-11 11:00'
        }
      ]
    };
    localStorage.setItem(K, JSON.stringify(db));
    return db;
  }

  function load() {
    try { const s = localStorage.getItem(K); if (s) return JSON.parse(s); } catch (e) {}
    return seed();
  }
  function save(db) { try { localStorage.setItem(K, JSON.stringify(db)); } catch (e) {} }

  function visM(db, me) {
    if (me.role === 'admin') return db.mapel;
    if (me.role === 'guru') return db.mapel.filter(m => m.guru === me.id);
    return db.mapel.filter(m => m.kelas.split(',').includes(me.kelas));
  }
  const canSee = (me, x) => me.role !== 'siswa' || !x.kelas || x.kelas.split(',').includes(me.kelas);
  const avg = a => { const v = a.filter(x => x !== '' && !isNaN(Number(x))).map(Number); return v.length ? Math.round(v.reduce((x, y) => x + y) / v.length) : ''; };

  function call(act, tok, p) {
    p = p || {};
    const db = load();
    if (act === 'login') {
      let u;
      if (p.demoRole) {
        u = db.users.find(x => x.role === p.demoRole);
      } else if (p.siswa) {
        u = db.users.find(x => x.role === 'siswa' && x.nisn === String(p.nisn || '').trim() && x.lahir === String(p.lahir || '').trim());
      } else {
        u = db.users.find(x => x.role !== 'siswa' && x.username === String(p.username || '').trim() && x.pass === String(p.pass || ''));
      }
      if (!u) throw new Error('Data login demo tidak cocok');
      return { token: 'demo_' + u.id, user: { id: u.id, role: u.role, nama: u.nama, kelas: u.kelas, hasKey: false, model: 'gemini-flash-lite-latest', sekolah: db.sekolah + ' (Demo)' } };
    }
    const uid_cur = String(tok || '').replace(/^demo_/, '');
    const me = db.users.find(x => x.id === uid_cur);
    if (!me) throw new Error('AUTH');
    const U = {}; db.users.forEach(u => U[u.id] = u);

    switch (act) {
      case 'me':
        return { id: me.id, role: me.role, nama: me.nama, kelas: me.kelas, hasKey: false, model: 'gemini-flash-lite-latest', sekolah: db.sekolah + ' (Demo)' };
      case 'kelasList':
        return [...db.kelas];
      case 'kelasInfo':
        return db.kelas.map(k => ({ nama: k, n: db.users.filter(u => u.role === 'siswa' && u.kelas === k).length }));
      case 'kelasAdd': {
        const list = String(p.names || '').split(/[,\n;]+/).map(x => x.trim()).filter(Boolean);
        let n = 0; list.forEach(x => { if (!db.kelas.includes(x)) { db.kelas.push(x); n++; } });
        save(db); return n;
      }
      case 'kelasDel':
        db.kelas = db.kelas.filter(k => k !== p.nama); save(db); return 1;
      case 'guruList':
        return db.users.filter(u => u.role !== 'siswa').map(u => ({ id: u.id, nama: u.nama }));
      case 'users': {
        const q = String(p.q || '').toLowerCase(), k = String(p.kelas || '');
        const l = db.users.filter(u => (k === '' || (k === '__staf' ? u.role !== 'siswa' : u.kelas === k)) && (u.nama + ' ' + u.nisn + ' ' + u.username).toLowerCase().includes(q));
        return { total: l.length, list: l };
      }
      case 'userAdd': {
        const id = uid();
        if (p.role === 'siswa') db.users.push({ id, role: 'siswa', nisn: p.nisn, nama: p.nama, kelas: p.kelas, lahir: p.lahir, username: '', pass: '' });
        else db.users.push({ id, role: p.role, username: p.username, nama: p.nama, pass: p.pass, nisn: '', lahir: '', kelas: '' });
        save(db); return 1;
      }
      case 'userBulk': {
        let ok = 0; (p.rows || []).forEach(r => { if (r[0] && r[1] && r[2]) { db.users.push({ id: uid(), role: 'siswa', nisn: String(r[0]), nama: String(r[1]), kelas: String(r[2]), lahir: String(r[3] || '2011-01-01') }); ok++; } });
        save(db); return { ok, err: [] };
      }
      case 'userDel':
        db.users = db.users.filter(u => u.id !== p.id); save(db); return 1;
      case 'mapelList':
        return visM(db, me).map(m => ({ id: m.id, nama: m.nama, kelas: m.kelas, gn: (U[m.guru] || {}).nama || '-', g: m.guru }));
      case 'mapelAdd':
        db.mapel.push({ id: uid(), nama: p.nama, kelas: (p.kelas || []).join(','), guru: p.guru || me.id }); save(db); return 1;
      case 'mapelDel':
        db.mapel = db.mapel.filter(m => m.id !== p.id); save(db); return 1;
      case 'stat': {
        const Mp = visM(db, me), ids = new Set(Mp.map(m => m.id)), P = db.posts.filter(x => ids.has(x.mapel) && canSee(me, x));
        if (me.role === 'siswa') {
          const mine = db.subs.filter(x => x.siswa === me.id), done = new Set(mine.map(x => x.post));
          const absOpen = db.absensi.filter(a => ids.has(a.mapel) && a.buka && (!a.kelas || a.kelas.split(',').includes(me.kelas)) && !(a.data && a.data[me.id])).length;
          return { mapel: Mp.length, todo: P.filter(x => ['kuis', 'tugas', 'lkpd'].includes(x.tipe) && !done.has(x.id)).length, avg: (a => a === '' ? '-' : a)(avg(mine.map(x => x.nilai))), absenBuka: absOpen };
        }
        if (me.role === 'guru') {
          const pid = new Set(P.map(x => x.id));
          return { mapel: Mp.length, post: P.length, nilai: db.subs.filter(x => pid.has(x.post) && x.nilai === '').length, tanya: db.qa.filter(x => ids.has(x.mapel) && !x.jawab).length };
        }
        return { siswa: db.users.filter(x => x.role === 'siswa').length, guru: db.users.filter(x => x.role === 'guru').length, kelas: db.kelas.length, mapel: Mp.length };
      }
      case 'feed': {
        const Mp = {}; visM(db, me).forEach(m => Mp[m.id] = m.nama);
        const done = me.role === 'siswa' ? new Set(db.subs.filter(x => x.siswa === me.id).map(x => x.post)) : new Set();
        return db.posts.filter(x => Mp[x.mapel] && canSee(me, x)).slice().reverse().map(x => ({
          id: x.id, mapel: x.mapel, mn: Mp[x.mapel], tipe: x.tipe, judul: x.judul, dibuat: x.dibuat, deadline: x.deadline || '', durasi: x.durasi || 0, done: done.has(x.id)
        }));
      }
      case 'postList': {
        const S = {}; if (me.role === 'siswa') db.subs.filter(x => x.siswa === me.id).forEach(x => S[x.post] = { nilai: x.nilai, waktu: x.waktu, catatan: x.catatan || '' });
        return db.posts.filter(x => x.mapel === p.mapel && canSee(me, x)).slice().reverse().map(x => {
          const o = Object.assign({}, x);
          if (me.role === 'siswa') { o.soal = (o.soal || []).map(q => ({ t: q.t, q: q.q, o: q.o })); o.mine = S[x.id] || null; }
          return o;
        });
      }
      case 'postAdd': {
        const soal = p.soal ? JSON.parse(p.soal) : [];
        db.posts.push({
          id: uid(), mapel: p.mapel, tipe: p.tipe, judul: p.judul, isi: p.isi || '', link: p.link || '', file: '',
          fmt: p.html ? 'html' : '', soal, mode: p.mode || '', dibuat: now(),
          kelas: Array.isArray(p.kelas) ? p.kelas.join(',') : '',
          deadline: (p.deadline || '').replace('T', ' '), durasi: Number(p.durasi || 0) || 0, acak: p.acak ? '1' : ''
        });
        save(db); return 1;
      }
      case 'postEdit': {
        const x = db.posts.find(y => y.id === p.id); if (!x) throw new Error('Tidak ditemukan');
        x.judul = p.judul; x.isi = p.isi; x.link = p.link || '';
        if ('deadline' in p) x.deadline = (p.deadline || '').replace('T', ' ');
        if ('durasi' in p) x.durasi = Number(p.durasi || 0) || 0;
        if ('acak' in p) x.acak = p.acak ? '1' : '';
        save(db); return 1;
      }
      case 'postDel':
        db.posts = db.posts.filter(x => x.id !== p.id); save(db); return 1;
      case 'submit': {
        const po = db.posts.find(x => x.id === p.post); if (!po) throw new Error('Tidak ditemukan');
        const old = db.subs.find(x => x.post === po.id && x.siswa === me.id);
        let nilai = '';
        if (po.tipe === 'kuis' && po.soal.length && po.soal.every(q => q.t === 'pg')) {
          let b = 0; po.soal.forEach((q, i) => { if (String((p.ans || [])[i]) === String(q.k)) b++; });
          nilai = String(Math.round(b / po.soal.length * 100));
        }
        const waktu = now(), telat = !!(po.deadline && waktu > po.deadline);
        const rec = { id: old ? old.id : uid(), post: po.id, siswa: me.id, jawab: JSON.stringify({ ans: p.ans || [], teks: p.teks || '', anggota: p.anggota || '', telat, auto: !!p.auto }), nilai, waktu, file: '', catatan: '', pelanggaran: Number(p.pelanggaran || 0) };
        if (old) Object.assign(old, rec); else db.subs.push(rec);
        save(db); return { nilai, telat };
      }
      case 'subs':
        return db.subs.filter(x => x.post === p.post).map(x => ({ ...x, nama: (U[x.siswa] || {}).nama || '-', kelas: (U[x.siswa] || {}).kelas || '' }));
      case 'nilaiSub': {
        const s = db.subs.find(x => x.id === p.id); if (!s) throw new Error('Tidak ditemukan');
        s.nilai = p.nilai === '' ? '' : String(Number(p.nilai));
        if ('catatan' in p) s.catatan = p.catatan;
        save(db); return 1;
      }
      case 'rekap': {
        const m = db.mapel.find(x => x.id === p.mapel), K = m.kelas.split(',');
        const P = db.posts.filter(x => x.mapel === m.id && ['kuis', 'tugas', 'lkpd'].includes(x.tipe));
        const idx = {}; db.subs.forEach(b => idx[b.post + '|' + b.siswa] = b.nilai);
        const S = db.users.filter(u => u.role === 'siswa' && K.includes(u.kelas));
        return { kolom: P.map(x => x.judul), baris: S.map(s => { const n = P.map(x => idx[x.id + '|' + s.id] || ''); return { nama: s.nama, kelas: s.kelas, n, avg: avg(n) }; }) };
      }
      case 'absenList': {
        const m = db.mapel.find(x => x.id === p.mapel), K = m.kelas.split(',');
        const list = db.absensi.filter(a => a.mapel === m.id && (me.role !== 'siswa' || !a.kelas || a.kelas.split(',').includes(me.kelas))).slice().reverse();
        if (me.role === 'siswa') {
          let hadir = 0;
          const items = list.map(a => { const mine = (a.data || {})[me.id] || null; if (mine && mine.s === 'H') hadir++; return { id: a.id, tanggal: a.tanggal, judul: a.judul, kelas: a.kelas, buka: !!a.buka, needPin: !!a.pin, mine }; });
          return { items, pct: list.length ? Math.round(hadir / list.length * 100) : 100, hadir, total: list.length };
        }
        const siswa = db.users.filter(u => u.role === 'siswa' && K.includes(u.kelas));
        return { siswa: siswa.map(u => ({ id: u.id, nama: u.nama, kelas: u.kelas })), items: list };
      }
      case 'absenAdd':
        db.absensi.push({ id: uid(), mapel: p.mapel, kelas: Array.isArray(p.kelas) ? p.kelas.join(',') : '', tanggal: p.tanggal || today(), judul: p.judul || ('Pertemuan ' + today()), pin: p.pin || '', buka: p.buka !== '0', data: {}, dibuat: now() });
        save(db); return 1;
      case 'absenToggle': {
        const a = db.absensi.find(x => x.id === p.id); if (!a) throw new Error('Tidak ditemukan');
        a.buka = !a.buka; save(db); return a.buka;
      }
      case 'absenSet': {
        const a = db.absensi.find(x => x.id === p.id); if (!a) throw new Error('Tidak ditemukan');
        a.data = a.data || {};
        Object.keys(p.items || {}).forEach(sid => {
          const st = p.items[sid];
          if (st) a.data[sid] = { s: st, t: (a.data[sid] && a.data[sid].t) || now().slice(11) };
          else delete a.data[sid];
        });
        save(db); return 1;
      }
      case 'absenCheckin': {
        const a = db.absensi.find(x => x.id === p.id); if (!a || !a.buka) throw new Error('Sesi absensi sudah ditutup');
        if (a.pin && String(p.pin || '').trim() !== a.pin) throw new Error('PIN absensi tidak cocok');
        a.data = a.data || {}; a.data[me.id] = { s: 'H', t: now().slice(11) }; save(db); return a.data[me.id];
      }
      case 'absenDel':
        db.absensi = db.absensi.filter(x => x.id !== p.id); save(db); return 1;
      case 'forumList': {
        const L = db.forum.filter(x => x.mapel === p.mapel).slice().reverse().map(x => ({ ...x, nama: (U[x.user] || {}).nama || 'Pengguna' }));
        L.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
        return L;
      }
      case 'forumAdd':
        db.forum.push({ id: uid(), mapel: p.mapel, user: me.id, role: me.role, judul: p.judul, isi: p.isi, replies: [], pinned: false, waktu: now() });
        save(db); return 1;
      case 'forumReply': {
        const f = db.forum.find(x => x.id === p.id); if (!f) throw new Error('Tidak ditemukan');
        f.replies.push({ id: uid(), user: me.id, nama: me.nama, role: me.role, isi: p.isi, waktu: now() });
        save(db); return 1;
      }
      case 'forumPin': {
        const f = db.forum.find(x => x.id === p.id); if (!f) throw new Error('Tidak ditemukan');
        f.pinned = !f.pinned; save(db); return f.pinned;
      }
      case 'forumDel':
        db.forum = db.forum.filter(x => x.id !== p.id); save(db); return 1;
      case 'analytics': {
        const Mp = visM(db, me), mIds = new Set(Mp.map(m => m.id));
        const Posts = db.posts.filter(x => mIds.has(x.mapel) && canSee(me, x));
        if (me.role === 'siswa') {
          const mySubs = {}; db.subs.filter(s => s.siswa === me.id).forEach(s => mySubs[s.post] = s);
          const perMapel = Mp.map(m => {
            const ps = Posts.filter(x => x.mapel === m.id && ['kuis', 'tugas', 'lkpd'].includes(x.tipe));
            const nl = ps.map(x => (mySubs[x.id] || {}).nilai || '').filter(v => v !== '');
            const absM = db.absensi.filter(a => a.mapel === m.id && (!a.kelas || a.kelas.split(',').includes(me.kelas)));
            let h = 0; absM.forEach(a => { if ((a.data[me.id] || {}).s === 'H') h++; });
            return { id: m.id, nama: m.nama, total: ps.length, done: ps.filter(x => !!mySubs[x.id]).length, avg: avg(nl), absPct: absM.length ? Math.round(h / absM.length * 100) : 100 };
          });
          const trend = Posts.filter(x => mySubs[x.id] && mySubs[x.id].nilai !== '').map(x => ({ judul: x.judul, nilai: Number(mySubs[x.id].nilai), waktu: mySubs[x.id].waktu }));
          return { role: 'siswa', perMapel, trend };
        }
        const dist = { a: 0, b: 0, c: 0, d: 0 }, pIds = new Set(Posts.map(x => x.id));
        db.subs.filter(s => pIds.has(s.post) && s.nilai !== '').forEach(s => { const v = Number(s.nilai); if (v >= 90) dist.a++; else if (v >= 75) dist.b++; else if (v >= 60) dist.c++; else dist.d++; });
        const perMapel = Mp.map(m => {
          const ks = m.kelas.split(','), ts = db.users.filter(u => u.role === 'siswa' && ks.includes(u.kelas)).length;
          const ps = Posts.filter(x => x.mapel === m.id && ['kuis', 'tugas', 'lkpd'].includes(x.tipe));
          const pid = new Set(ps.map(x => x.id)), ms = db.subs.filter(s => pid.has(s.post));
          const exp = ps.length * ts;
          const absM = db.absensi.filter(a => a.mapel === m.id);
          let h = 0, t = 0; absM.forEach(a => Object.values(a.data || {}).forEach(v => { t++; if (v.s === 'H') h++; }));
          return { id: m.id, nama: m.nama, kelas: m.kelas, avg: avg(ms.map(s => s.nilai)), submitPct: exp ? Math.min(100, Math.round(ms.length / exp * 100)) : 0, absPct: t ? Math.round(h / t * 100) : 100 };
        });
        return { role: me.role, dist, perMapel };
      }
      case 'qaList':
        return db.qa.filter(x => x.mapel === p.mapel && (me.role !== 'siswa' || x.siswa === me.id)).slice().reverse().map(x => ({ ...x, nama: (U[x.siswa] || {}).nama || 'Siswa' }));
      case 'tanya':
        db.qa.push({ id: uid(), mapel: p.mapel, siswa: me.id, tanya: p.t, jawab: '', waktu: now() }); save(db); return 1;
      case 'jawab': {
        const q = db.qa.find(x => x.id === p.id); if (q) q.jawab = p.t; save(db); return 1;
      }
      case 'qaDel':
        db.qa = db.qa.filter(x => x.id !== p.id); save(db); return 1;
      case 'qaClear':
        db.qa = db.qa.filter(x => x.mapel !== p.mapel); save(db); return 1;
      case 'buku':
      case 'bukuFresh':
        return { need: 0, list: [{ f: 'Buku Paket Kelas 7 (Demo)', a: [{ n: 'IPA Terpadu Kelas VII Kurikulum Merdeka.pdf', id: 'demo1' }, { n: 'Matematika Kelas VII Kurikulum Merdeka.pdf', id: 'demo2' }] }] };
      case 'cfgGet':
        return { sekolah: db.sekolah, buku: db.buku, hasGlobalKey: false, root: '#', up: '#', vid: '#', sub: '#', upId: '', vidId: '', subId: '', akun: 'demo@sekolah.sch.id' };
      case 'cfgSet':
        if ('sekolah' in p) db.sekolah = p.sekolah; if ('buku' in p) db.buku = p.buku; save(db); return 1;
      case 'gen':
        return [
          { t: 'pg', q: '[Simulasi AI] Contoh soal pilihan ganda tentang ' + (p.topik || p.mapel), o: ['Pilihan A (Benar)', 'Pilihan B', 'Pilihan C', 'Pilihan D'], k: 0 },
          { t: 'uraian', q: '[Simulasi AI] Jelaskan secara singkat konsep ' + (p.topik || p.mapel) + '!', k: 'Menyebutkan definisi dan contoh.' }
        ];
      default:
        return 1;
    }
  }
  return { call, reset: seed };
})();
