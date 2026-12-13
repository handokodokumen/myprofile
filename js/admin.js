/* MyProfile — admin.js: SPA admin. Semua navigasi di sisi klien (tanpa reload, tanpa menunggu server);
   penyimpanan bersifat optimistis lewat antrean berurutan; data awal dari cache lokal lalu disegarkan di latar. */
(function () {
  'use strict';
  var $ = MP.$, $$ = MP.$$, esc = MP.esc, ic = MP.icon;

  var S = { token: MP.ls.get('mp_adm_t') || '', data: null, sig: '', pending: 0, rev: 0, drawer: false, stale: false, W: null, range: 30, route: 'dashboard', timers: {}, imp: null };

  var ROUTES = [
    { id: 'dashboard', t: 'Dashboard', i: 'grid' }, { id: 'profile', t: 'Profil', i: 'user' },
    { id: 'experience', t: 'Pengalaman', i: 'briefcase', ent: 'Pengalaman' }, { id: 'education', t: 'Pendidikan', i: 'book', ent: 'Pendidikan' },
    { id: 'skills', t: 'Keahlian', i: 'zap', ent: 'Keahlian' }, { id: 'projects', t: 'Proyek', i: 'folder', ent: 'Proyek' },
    { id: 'certifications', t: 'Sertifikat', i: 'award', ent: 'Sertifikat' }, { id: 'gallery', t: 'Galeri', i: 'image', ent: 'Galeri' }, { id: 'theme', t: 'Tema', i: 'droplet' },
    { id: 'statistics', t: 'Statistik', i: 'chart' }, { id: 'settings', t: 'Pengaturan', i: 'sliders' }
  ];
  var KEYS = { Pengalaman: 'pengalaman', Pendidikan: 'pendidikan', Keahlian: 'keahlian', Proyek: 'proyek', Sertifikat: 'sertifikat', Galeri: 'galeri' };
  var LVL = ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  function bln(m) { var p = String(m || '').split('-'); return p.length === 2 ? MON[+p[1] - 1] + ' ' + p[0] : ''; }

  /* ---------- spesifikasi form ---------- */
  var ENT = {
    Pengalaman: { noun: 'pengalaman', fields: [
      { k: 'perusahaan', l: 'Perusahaan', req: 1, max: 100 }, { k: 'posisi', l: 'Posisi', req: 1, max: 100 },
      { k: 'mulai', l: 'Mulai', type: 'month', req: 1 }, { k: 'selesai', l: 'Selesai', type: 'month', hint: 'Kosongkan jika masih berjalan.' },
      { k: 'deskripsi', l: 'Deskripsi / tugas utama', type: 'textarea', max: 2000, rows: 8, hint: 'Satu poin per baris (awali dengan - atau •). Baris pertama tanpa tanda dipakai sebagai kalimat pembuka, mis. "Penempatan: …".' }],
      title: function (r) { return r.posisi; }, sub: function (r) { return r.perusahaan; }, meta: function (r) { return bln(r.mulai) + ' – ' + (r.selesai ? bln(r.selesai) : 'Sekarang'); } },
    Pendidikan: { noun: 'pendidikan', fields: [
      { k: 'institusi', l: 'Institusi', req: 1, max: 120 }, { k: 'jurusan', l: 'Jurusan / Gelar', max: 160 },
      { k: 'tahun', l: 'Tahun', req: 1, max: 30, hint: 'Contoh: 2017 – 2021' }, { k: 'ipk', l: 'IPK / Nilai (opsional)', max: 30, hint: 'Contoh: 3.70 / 4.00' },
      { k: 'foto', l: 'Foto kampus (opsional)', type: 'image', w: 1200, hint: 'Foto gedung/gerbang kampus. Tampil sebagai sampul kartu pendidikan.' }],
      title: function (r) { return r.institusi; }, sub: function (r) { return r.jurusan; }, meta: function (r) { return r.tahun + (r.ipk ? ' · ' + r.ipk : ''); } },
    Keahlian: { noun: 'keahlian', fields: [
      { k: 'nama', l: 'Nama keahlian', req: 1, max: 40 }, { k: 'ikon', l: 'Ikon', type: 'icon' }, { k: 'level', l: 'Tingkat kemahiran', type: 'level' },
      { k: 'kelompok', l: 'Kelompok / bidang (opsional)', max: 40, hint: 'Contoh: Keselamatan Pertambangan, Alat Kerja. Keahlian dengan kelompok sama ditampilkan bersama.' },
      { k: 'keterangan', l: 'Keterangan singkat (opsional)', max: 90, hint: 'Contoh: 8 tahun, lead auditor' }],
      title: function (r) { return r.nama; }, sub: function (r) { return lvlHtml(r.level) + ' ' + LVL[(+r.level || 3) - 1] + (r.kelompok ? ' · ' + esc(r.kelompok) : ''); }, meta: function () { return ''; }, subHtml: true },
    Proyek: { noun: 'proyek', fields: [
      { k: 'judul', l: 'Judul proyek', req: 1, max: 100 }, { k: 'deskripsi', l: 'Deskripsi singkat', type: 'textarea', max: 600 },
      { k: 'gambar', l: 'Gambar sampul', type: 'image', w: 1200 }, { k: 'demo', l: 'Tautan demo', type: 'url', hint: 'Kosongkan jika tidak ada — tombol Live Demo disembunyikan.' },
      { k: 'kode', l: 'Tautan kode', type: 'url' }, { k: 'tahun', l: 'Tahun', type: 'year' }, { k: 'tag', l: 'Teknologi (pisahkan koma)', max: 160, hint: 'Contoh: React, TypeScript, Tailwind' },
      { k: 'kategori', l: 'Kategori (opsional)', max: 30, hint: 'Contoh: Perusahaan, Sosial, Pribadi.' },
      { k: 'peran', l: 'Peran saya (opsional)', max: 100, hint: 'Contoh: Inisiator dan pengembang utama.' },
      { k: 'dampak', l: 'Dampak / hasil (opsional)', type: 'textarea', max: 220, rows: 3, hint: 'Hasil nyata dalam 1–2 kalimat. Contoh: GAP administrasi K3 berkurang dan temuan lapangan lebih cepat ditindaklanjuti.' },
      { k: 'unggulan', l: 'Tandai sebagai proyek unggulan (tampil besar di atas)', type: 'check' }],
      title: function (r) { return r.judul + (r.unggulan === 'ya' ? '<span class="pill">Unggulan</span>' : ''); }, titleHtml: true, sub: function (r) { return r.tag || r.deskripsi; }, meta: function (r) { return r.tahun; } },
    Sertifikat: { noun: 'sertifikat', fields: [
      { k: 'nama', l: 'Nama sertifikat', req: 1, max: 120 }, { k: 'penerbit', l: 'Penerbit', max: 120 }, { k: 'tahun', l: 'Tahun', type: 'year' }, { k: 'tautan', l: 'Tautan kredensial', type: 'url' }],
      title: function (r) { return r.nama; }, sub: function (r) { return r.penerbit; }, meta: function (r) { return r.tahun; } }
  };
  ENT.Galeri = { noun: 'foto', fields: [
    { k: 'gambar', l: 'Foto', type: 'image', w: 1400, req: 1 }, { k: 'keterangan', l: 'Keterangan (opsional)', max: 120 }],
    title: function (r) { return r.keterangan || 'Foto tanpa keterangan'; }, sub: function () { return ''; }, meta: function () { return ''; } };
  var PROFIL = [
    { k: 'kata_ketik', l: 'Kata berganti di bawah nama (opsional)', type: 'textarea', max: 300, rows: 3, full: 1, hint: 'Satu per baris, maksimal 5. Contoh: Safety Leader / Inovator Digital K3 / Auditor SMKP. Jabatan di atas selalu muncul pertama.' },
    { k: 'exp_gaya', l: 'Gaya tampilan Pengalaman', type: 'select', opts: [['kartu', 'Kartu per perusahaan (kenaikan jabatan terlihat)'], ['interaktif', 'Interaktif (klik posisi di kiri, detail di kanan)'], ['akordeon', 'Daftar lipat (ringkas, klik untuk membuka)']], full: 1 },
    { k: 'cv_template', l: 'Model CV saat diunduh', type: 'select', opts: [['modern', 'Modern 2 kolom (sidebar berwarna, foto)'], ['klasik', 'Klasik 1 kolom (ringkas, ramah sistem ATS/HRD)'], ['kreatif', 'Kreatif (pita judul, angka sorotan, bar keahlian)']], full: 1 },
    { k: 'foto_url', l: 'Foto profil', type: 'image', w: 900, full: 1 }, { k: 'foto_bentuk', l: 'Bentuk bingkai foto', type: 'select', opts: [['persegi', 'Persegi'], ['potret', 'Potret (lebih tinggi, kepala tidak terpotong)']] },
    { k: 'foto_x', l: 'Geser foto: kiri ↔ kanan', type: 'range', def: 50 }, { k: 'foto_y', l: 'Geser foto: atas ↔ bawah', type: 'range', def: 20 }, { k: 'fprev', l: '', type: 'fprev', full: 1 },
    { k: 'bg_url', l: 'Foto latar bagian atas (opsional)', type: 'image', w: 1600, full: 1, hint: 'Tampil samar di belakang judul. Kosongkan untuk memakai latar polos.' }, { k: 'nama', l: 'Nama lengkap', req: 1, max: 80 }, { k: 'jabatan', l: 'Jabatan target', req: 1, max: 120 },
    { k: 'ringkasan', l: 'Ringkasan singkat (hero)', type: 'textarea', max: 400, rows: 3, full: 1 }, { k: 'tentang', l: 'Tentang saya', type: 'textarea', max: 2000, rows: 6, full: 1, hint: 'Pisahkan paragraf dengan satu baris kosong.' },
    { k: 'lokasi', l: 'Lokasi', max: 80 }, { k: 'email', l: 'Email', type: 'email', req: 1, max: 120 }, { k: 'telepon', l: 'Telepon', max: 30 },
    { k: 'linkedin', l: 'Tautan LinkedIn', type: 'url' }, { k: 'github', l: 'Tautan GitHub', type: 'url' },
    { k: 'stat_angka', l: 'Statistik: angka', max: 12, hint: 'Contoh: 4+' }, { k: 'stat_teks', l: 'Statistik: keterangan', max: 40, hint: 'Contoh: Tahun Pengalaman' },
    { k: 'tersedia', l: 'Tampilkan lencana "Terbuka untuk Peluang"', type: 'check', full: 1 }
  ];
  var KONF = [
    { k: 'app_name', l: 'Nama aplikasi', max: 60 }, { k: 'logo_inisial', l: 'Inisial logo (maks 3 huruf)', max: 3 },
    { k: 'page_title', l: 'Judul halaman (tab browser & Google)', max: 90, full: 1 }, { k: 'meta_desc', l: 'Deskripsi halaman (untuk pencarian)', type: 'textarea', rows: 3, max: 200, full: 1 },
    { k: 'bahasa', l: 'Bahasa halaman publik', type: 'select', opts: [['id', 'Bahasa Indonesia'], ['en', 'English']] },
    { k: 'privacy_text', l: 'Teks kebijakan privasi', type: 'textarea', rows: 5, max: 1500, full: 1 }
  ];

  /* ---------- util ---------- */
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function lvlHtml(n) { n = +n || 3; var s = '<span class="lvl" aria-hidden="true">'; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'f' : '') + '"></i>'; return s + '</span>'; }
  function jkt(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(d || new Date()); }
  var tmo;
  function toast(msg, type, ms) {
    var d = document.createElement('div'); d.className = 'ts ' + (type || ''); d.setAttribute('role', type === 'er' ? 'alert' : 'status');
    d.innerHTML = ic(type === 'er' ? 'alert' : type === 'ok' ? 'checkc' : 'eye', 18) + '<span>' + esc(msg) + '</span>';
    $('#toasts').appendChild(d); setTimeout(function () { d.remove(); }, ms || (type === 'er' ? 6000 : 3000));
  }
  function setSync(state) {
    var e = $('#sync'); if (!e) return;
    if (S.pending > 0 || Object.keys(S.timers).length) { e.className = 'sync sv'; e.innerHTML = '<span class="spin"></span> Menyimpan…'; return; }
    if (state === 'er') { e.className = 'sync er'; e.innerHTML = ic('alert', 16) + ' Gagal menyimpan'; return; }
    if (state === 'ok') { e.className = 'sync ok'; e.innerHTML = ic('check', 16) + ' Tersimpan'; clearTimeout(tmo); tmo = setTimeout(function () { setSync(); }, 2500); return; }
    e.className = 'sync'; e.innerHTML = '';
  }
  var persistT;
  function persist() { clearTimeout(persistT); persistT = setTimeout(function () { MP.ls.set('mp_adm_boot', { sig: S.sig, data: S.data }); }, 300); }

  function norm(d) { if (d && !Array.isArray(d.galeri)) d.galeri = []; return d; }     // cache/server lama belum punya galeri

  /* ---------- API + antrean tulis berurutan ---------- */
  var chain = Promise.resolve();
  function call(action, data, tries) {
    return MP.post(action, data, S.token).then(function (res) {
      if (!res.success && res.code === 'AUTH') { logout('Sesi berakhir. Silakan masuk lagi.'); throw new Error('AUTH'); }
      if (!res.success && res.code === 'BUSY' && (tries || 0) < 3) return sleep(900).then(function () { return call(action, data, (tries || 0) + 1); });
      return res;
    });
  }
  /** Semua tulis antre berurutan (tak saling balap), UI tidak menunggu. */
  function send(action, data) {
    S.pending++; setSync();
    var p = chain.then(function () { return call(action, data); });
    chain = p.catch(function () { });
    return p.then(function (r) { S.pending--; setSync(r.success ? 'ok' : 'er'); return r; }, function (e) { S.pending--; setSync('er'); throw e; });
  }
  function write(action, data) {
    return send(action, data).then(function (res) {
      if (!res.success) { toast(res.message || 'Gagal menyimpan.', 'er'); resync(); }
      return res;
    }).catch(function (e) { if (e.message !== 'AUTH') { toast('Gagal menyimpan: ' + e.message + '. Memuat ulang data dari server.', 'er'); resync(); } });
  }
  function resync() { return bootFetch(true); }
  function bootFetch(force) {
    var rev0 = S.rev;
    return call('adminBoot', {}).then(function (res) {
      if (!res.success) throw new Error(res.message);
      if (!force && (S.rev !== rev0 || S.pending > 0)) return res;           // ada perubahan lokal lebih baru: jangan timpa
      if (!force && S.data && S.sig === res.sig) return res;
      S.data = norm(res.data); S.sig = res.sig; persist();
      if (S.drawer) S.stale = true; else renderRoute(true);
      return res;
    });
  }

  /* ---------- sesi ---------- */
  function showLogin(msg) {
    $('#shell').hidden = true; $('#login').hidden = false;
    var e = $('#lgE'); e.textContent = msg || ''; $('#lgF').classList.toggle('bad', !!msg);
    if (!MP.configured) { e.textContent = 'Konfigurasi belum lengkap: isi GAS_URL di js/config.js.'; $('#lgF').classList.add('bad'); }
    setTimeout(function () { $('#lgPw').focus(); }, 50);
  }
  function showShell() { $('#login').hidden = true; $('#shell').hidden = false; }
  function logout(msg) {
    S.token = ''; S.data = null; MP.ls.del('mp_adm_t'); MP.ls.del('mp_adm_boot'); closeDrawer(true); $('#mdl').innerHTML = '';
    showLogin(msg || '');
  }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var pw = $('#lgPw').value, btn = $('#lgBtn');
    if (!pw) { $('#lgE').textContent = 'Kata sandi wajib diisi.'; $('#lgF').classList.add('bad'); return; }
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Memeriksa…'; $('#lgF').classList.remove('bad');
    MP.post('login', { password: pw, boot: 1 }).then(function (res) {
      if (!res.success) { $('#lgE').textContent = res.message; $('#lgF').classList.add('bad'); return; }
      S.token = res.data.token; MP.ls.set('mp_adm_t', S.token); MP.ls.set('mp_owner', 1);
      $('#lgPw').value = ''; showShell(); S.data = null; renderRoute();
      if (res.boot && res.boot.success) {                                  // login + data dalam 1 panggilan
        S.data = norm(res.boot.data); S.sig = res.boot.sig; persist(); renderRoute(true);
        if (res.boot.data.wajibGanti) forcePassword();
      } else bootFetch(true).then(function () { if (S.data && S.data.wajibGanti) forcePassword(); }).catch(function (e) { toast(e.message, 'er'); });
    }).catch(function (err) { $('#lgE').textContent = err.message; $('#lgF').classList.add('bad'); })
      .then(function () { btn.disabled = false; btn.textContent = 'Masuk'; });
  });

  /* ---------- form: pembangun & pengumpul ---------- */
  function fld(f, v) {
    v = v == null ? '' : v;
    var cid = 'f_' + f.k, t = f.type || 'text', req = f.req ? ' <span class="req" aria-hidden="true">*</span>' : '', hint = f.hint ? '<small class="h">' + esc(f.hint) + '</small>' : '', inner, lab = '<label for="' + cid + '">' + esc(f.l) + req + '</label>';
    switch (t) {
      case 'textarea': inner = '<textarea id="' + cid + '" data-k="' + f.k + '" maxlength="' + (f.max || 2000) + '" rows="' + (f.rows || 4) + '">' + esc(v) + '</textarea>'; break;
      case 'month': inner = '<input id="' + cid + '" data-k="' + f.k + '" type="month" value="' + esc(v) + '">'; break;
      case 'year': inner = '<input id="' + cid + '" data-k="' + f.k + '" inputmode="numeric" maxlength="4" placeholder="2025" value="' + esc(v) + '">'; break;
      case 'url': inner = '<input id="' + cid + '" data-k="' + f.k + '" type="url" inputmode="url" placeholder="https://" value="' + esc(v) + '" autocomplete="off">'; break;
      case 'email': inner = '<input id="' + cid + '" data-k="' + f.k + '" type="email" value="' + esc(v) + '" autocomplete="off">'; break;
      case 'level': inner = '<select id="' + cid + '" data-k="' + f.k + '">' + LVL.map(function (n, i) { return '<option value="' + (i + 1) + '"' + (String(v || 3) === String(i + 1) ? ' selected' : '') + '>' + (i + 1) + ' — ' + n + '</option>'; }).join('') + '</select>'; break;
      case 'select': inner = '<select id="' + cid + '" data-k="' + f.k + '">' + f.opts.map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; break;
      case 'range': return '<div class="fld" data-f="' + f.k + '"><label for="' + cid + '">' + esc(f.l) + ' <b class="rv">' + esc(v === '' ? f.def : v) + '%</b></label><input id="' + cid + '" data-k="' + f.k + '" type="range" min="0" max="100" step="1" value="' + esc(v === '' ? f.def : v) + '"></div>';
      case 'fprev': return '<div class="fld" data-f="fprev" style="grid-column:1/-1"><span class="lbl">Pratinjau bingkai di CV</span><div id="fprev" style="width:150px;border:2px solid #F5B800;border-radius:14px;overflow:hidden;background:#eee;aspect-ratio:1"><img alt="" style="width:100%;height:100%;object-fit:cover;display:block"></div></div>';
      case 'check': return '<div class="fld" data-f="' + f.k + '"><label class="sw"><input type="checkbox" data-k="' + f.k + '"' + (v === 'ya' ? ' checked' : '') + '><span class="tr"></span><span>' + esc(f.l) + '</span></label></div>';
      case 'icon': return '<div class="fld" data-f="' + f.k + '"><span class="lbl">' + esc(f.l) + '</span><div class="icons" role="radiogroup" aria-label="' + esc(f.l) + '">' + MP.ICONS.map(function (n) { return '<label title="' + n + '"><input type="radio" name="ikon" data-k="' + f.k + '" value="' + n + '"' + ((v || 'code') === n ? ' checked' : '') + '><span>' + ic(n, 20) + '</span></label>'; }).join('') + '</div></div>';
      case 'image': return '<div class="fld" data-f="' + f.k + '"' + (f.full ? ' style="grid-column:1/-1"' : '') + '><span class="lbl">' + esc(f.l) + req + '</span>' + dropzone(f.k, v, f.w) + hint + (f.k !== 'foto_url' && f.k !== 'bg_url' ? '<small class="e" role="alert"></small>' : '') + '</div>';
      default: inner = '<input id="' + cid + '" data-k="' + f.k + '" maxlength="' + (f.max || 200) + '" value="' + esc(v) + '" autocomplete="off">';
    }
    return '<div class="fld" data-f="' + f.k + '"' + (f.full ? ' style="grid-column:1/-1"' : '') + '>' + lab + inner + hint + '<small class="e" role="alert"></small></div>';
  }
  function dropzone(k, v, w) {
    var u = MP.img(v, 200);
    return '<div class="drop" data-act="pick" data-w="' + (w || 1200) + '" tabindex="0" role="button" aria-label="Pilih gambar"><div class="pvw"' + (u ? ' style="background-image:url(\'' + esc(u) + '\')"' : '') + '>' + (u ? '' : ic('image', 28)) + '</div>' +
      '<div class="tx"><b>' + (v ? 'Ganti gambar' : 'Pilih gambar') + '</b><small>JPG, PNG, atau WebP — dikecilkan otomatis (maks 2 MB)</small></div></div>' +
      '<input type="file" accept="image/jpeg,image/png,image/webp" hidden data-file="' + k + '"><input type="hidden" data-k="' + k + '" value="' + esc(v) + '">';
  }
  function collect(root, fields) {
    var o = {};
    fields.forEach(function (f) {
      var t = f.type || 'text';
      if (t === 'fprev') return;
      if (t === 'check') { var c = $('input[data-k="' + f.k + '"]', root); o[f.k] = c && c.checked ? 'ya' : 'tidak'; }
      else if (t === 'icon') { var r = $('input[data-k="' + f.k + '"]:checked', root); o[f.k] = r ? r.value : 'code'; }
      else { var e = $('[data-k="' + f.k + '"]', root); o[f.k] = e ? String(e.value).trim() : ''; }
    });
    return o;
  }
  function validate(fields, o) {
    var er = {};
    fields.forEach(function (f) {
      var v = String(o[f.k] || '').trim(), t = f.type || 'text';
      if (f.req && !v) { er[f.k] = f.l.replace(/ \(.*$/, '') + ' wajib diisi.'; return; }
      if (!v) return;
      if (t === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) er[f.k] = 'Format email tidak valid.';
      else if (t === 'url' && !/^https?:\/\/\S+$/i.test(v)) er[f.k] = 'Harus berupa tautan yang diawali http:// atau https://';
      else if (t === 'year' && !/^\d{4}$/.test(v)) er[f.k] = 'Harus 4 digit angka, mis. 2025.';
      else if (t === 'month' && !/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) er[f.k] = 'Pilih bulan dan tahun yang valid.';
      else if (f.max && v.length > f.max) er[f.k] = 'Maksimal ' + f.max + ' karakter.';
    });
    if (o.mulai && o.selesai && o.selesai < o.mulai) er.selesai = 'Periode selesai tidak boleh lebih awal dari periode mulai.';
    return er;
  }
  function showErrs(root, er) {
    $$('.fld[data-f]', root).forEach(function (el) { var k = el.getAttribute('data-f'), m = er[k], s = $('small.e', el); el.classList.toggle('bad', !!m); if (s) s.textContent = m || ''; });
    var first = Object.keys(er)[0]; if (first) { var el = $('[data-k="' + first + '"]', root); if (el && el.focus) el.focus(); }
  }

  /* ---------- unggah gambar / PDF ---------- */
  function doUpload(drop, file) {
    var root = drop.closest('.fld'), k = root.getAttribute('data-f'), hid = $('input[data-k="' + k + '"]', root), old = hid.value, w = +drop.getAttribute('data-w') || 1200;
    var tx = $('.tx b', drop), pvw = $('.pvw', drop);
    tx.innerHTML = '<span class="spin"></span> Mengunggah…';
    MP.compressImage(file, w, 0.85).then(function (im) {
      pvw.style.backgroundImage = 'url(' + im.preview + ')'; pvw.innerHTML = '';
      return send('upload', { mime: im.mime, nama: im.nama, base64: im.base64, hapus: old }).then(function (res) {
        if (!res.success) throw new Error(res.message);
        hid.value = res.data.url; hid.dispatchEvent(new Event('input', { bubbles: true })); tx.textContent = 'Ganti gambar'; toast('Gambar terunggah.', 'ok');
      });
    }).catch(function (e) { tx.textContent = 'Pilih gambar'; if (e.message !== 'AUTH') toast(e.message, 'er'); });
  }

  /* ---------- drawer & modal ---------- */
  var lastFocus = null, D = null;
  function openDrawer(html) {
    lastFocus = document.activeElement; $('#drw').innerHTML = html; $('#drw').classList.add('on'); $('#ov').classList.add('on'); S.drawer = true;
    setTimeout(function () { var f = $('#drw input:not([type=hidden]):not([type=file]), #drw textarea, #drw select'); if (f) f.focus(); }, 260);
  }
  function closeDrawer(force) {
    if (!S.drawer) return;
    if (!force && D && D.dirty() && !confirm('Perubahan belum disimpan. Tutup tanpa menyimpan?')) return;
    $('#drw').classList.remove('on'); $('#ov').classList.remove('on'); S.drawer = false; D = null;
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    if (S.stale) { S.stale = false; renderRoute(true); }
  }
  function modal(html, onMount) {
    var m = $('#mdl'); m.innerHTML = '<div class="mdl" role="dialog" aria-modal="true"><div class="bx">' + html + '</div></div>';
    var f = $('#mdl input, #mdl button.btn-p, #mdl button.btn-d'); if (f) setTimeout(function () { f.focus(); }, 30);
    if (onMount) onMount(m);
  }
  function closeModal() { $('#mdl').innerHTML = ''; }
  function confirmBox(title, text, okLabel, danger) {
    return new Promise(function (res) {
      modal('<h2>' + esc(title) + '</h2><p class="mu">' + esc(text) + '</p><div class="fo"><button class="btn btn-o" data-m="no">Batal</button><button class="btn ' + (danger ? 'btn-d' : 'btn-p') + '" data-m="yes">' + esc(okLabel) + '</button></div>',
        function (m) { m.onclick = function (e) { var b = e.target.closest('[data-m]'); if (!b) return; closeModal(); res(b.getAttribute('data-m') === 'yes'); }; });
    });
  }

  /* ---------- tampilan ---------- */
  function skeleton() { return '<div class="kpis"><div class="card sk-b" style="height:120px"></div><div class="card sk-b" style="height:120px"></div><div class="card sk-b" style="height:120px"></div></div><div class="card sk-b" style="height:260px"></div>'; }

  function vDashboard() {
    var d = S.data, st = d.statistik, days = lastDays(30), v = 0, dl = 0, last14 = lastDays(14);
    days.forEach(function (x) { v += x.kunjungan; dl += x.unduhan; });
    var spark = sparkline(last14.map(function (x) { return x.kunjungan; }));
    var act = d.aktivitas.slice(0, 8), ICN = { ubah: 'edit', hapus: 'trash', tema: 'droplet', unggah: 'upload', keamanan: 'lock', impor: 'database' };
    var baru = d.profil.nama === 'Nama Anda';
    return (baru ? '<div class="cta"><div><b>Mulai dengan melengkapi profil Anda</b><div class="mu">Data di CV masih berupa contoh. Ganti nama, foto, dan pengalaman Anda.</div></div><a class="btn btn-p" href="#/profile">Lengkapi Profil</a></div>' : '') +
      '<div class="kpis"><div class="card kpi"><div class="hd"><div><h3>Total Kunjungan</h3><small>30 hari terakhir</small></div><span class="ico">' + ic('eye', 18) + '</span></div><div class="nm"><span>' + v.toLocaleString('id-ID') + '</span>' + spark + '</div></div>' +
      '<div class="card kpi"><div class="hd"><div><h3>Unduhan CV</h3><small>30 hari terakhir</small></div><span class="ico">' + ic('download', 18) + '</span></div><div class="nm"><span>' + dl.toLocaleString('id-ID') + '</span></div></div>' +
      '<div class="card kpi"><div class="hd"><div><h3>Terakhir Diperbarui</h3><small>Sinkron Google Sheets</small></div><span class="ico">' + ic('refresh', 18) + '</span></div><div class="nm sm"><span>' + (act[0] ? esc(MP.ago(act[0].waktu)) : '—') + '</span><span class="live">Live</span></div></div></div>' +
      '<div class="card"><div class="pgh" style="margin:0 0 4px"><h2>Aktivitas Terbaru</h2><a class="btn btn-g btn-s" href="#/statistics">Lihat Statistik</a></div>' +
      (act.length ? '<ul class="act">' + act.map(function (a) { return '<li><span class="ico">' + ic(ICN[a.tipe] || 'edit', 18) + '</span><div><b>' + esc(a.judul) + '</b><small>' + esc(a.detail) + '</small></div><time>' + esc(MP.ago(a.waktu)) + '</time></li>'; }).join('') + '</ul>'
        : '<div class="empty"><div class="ill">' + ic('layers', 30) + '</div><b>Belum ada aktivitas</b><span class="mu">Perubahan yang Anda buat akan muncul di sini.</span></div>') + '</div>';
  }
  function sparkline(vals) {
    var w = 90, h = 32, m = Math.max.apply(null, vals.concat([1])), pts = vals.map(function (v, i) { return (i * (w / (vals.length - 1))).toFixed(1) + ',' + (h - 3 - (v / m) * (h - 6)).toFixed(1); }).join(' ');
    return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"><polyline points="' + pts + '" fill="none" stroke="#F5B800" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function lastDays(n) {
    var map = {}; S.data.statistik.forEach(function (x) { map[x.tanggal] = x; });
    var out = [], now = Date.now();
    for (var i = n - 1; i >= 0; i--) { var k = jkt(new Date(now - i * 864e5)); out.push(map[k] ? { tanggal: k, kunjungan: map[k].kunjungan, unduhan: map[k].unduhan } : { tanggal: k, kunjungan: 0, unduhan: 0 }); }
    return out;
  }

  function vProfile() {
    var p = S.data.profil;
    return '<form id="pf" novalidate><div class="card"><h2>Profil</h2><p class="s">Informasi ini tampil di bagian atas dan "Tentang" pada CV publik.</p><div class="grid2">' + PROFIL.map(function (f) { return fld(f, p[f.k]).replace('class="fld" data-f="' + f.k + '"', 'class="fld" data-f="' + f.k + '"' + (f.full && !/style=/.test(fld(f, p[f.k]).slice(0, 80)) ? ' style="grid-column:1/-1"' : '')); }).join('') +
      '</div><div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn btn-p" id="pfSave" type="submit" disabled>Simpan Profil</button></div></div></form>';
  }

  function vList(route) {
    var r = ROUTES.filter(function (x) { return x.id === route; })[0], E = ENT[r.ent], rows = S.data[KEYS[r.ent]];
    return '<div class="pgh"><div><h2>' + esc(r.t) + '</h2><p>' + rows.length + ' ' + E.noun + ' · urutan di sini = urutan di CV publik.</p></div><div class="row">' + (r.ent === 'Galeri' ? '<button class="btn btn-o" data-act="gmulti">' + ic('upload', 18) + ' Unggah Banyak Foto</button><input type="file" id="gmIn" accept="image/jpeg,image/png,image/webp" multiple hidden>' : '') + '<button class="btn btn-p" data-act="add" data-ent="' + r.ent + '">' + ic('plus', 18) + ' Tambah Baru</button></div></div>' +
      (rows.length ? '<div class="list">' + rows.map(function (x, i) {
        var th = (r.ent === 'Proyek' || r.ent === 'Galeri') ? '<div class="th"' + (x.gambar ? ' style="background-image:url(\'' + esc(MP.img(x.gambar, 160)) + '\')"' : '') + '>' + (x.gambar ? '' : ic('layers', 22)) + '</div>' : '';
        return '<div class="it" data-id="' + esc(x.id) + '"><div class="ac" style="flex-direction:column;gap:2px"><button class="ib" style="width:26px;height:20px;border-radius:5px" data-act="mv" data-d="-1" data-ent="' + r.ent + '" data-id="' + esc(x.id) + '" aria-label="Naikkan"' + (i === 0 ? ' disabled' : '') + '>' + ic('up', 12) + '</button><button class="ib" style="width:26px;height:20px;border-radius:5px" data-act="mv" data-d="1" data-ent="' + r.ent + '" data-id="' + esc(x.id) + '" aria-label="Turunkan"' + (i === rows.length - 1 ? ' disabled' : '') + '>' + ic('down', 12) + '</button></div>' + th +
          '<div class="tt"><b>' + (E.titleHtml ? E.title(x).replace(/^(.*?)(<span.*)?$/, function (m, a, b) { return esc(a) + (b || ''); }) : esc(E.title(x))) + '</b><small>' + (E.subHtml ? E.sub(x) : esc(E.sub(x))) + '</small></div><span class="mt">' + esc(E.meta(x)) + '</span>' +
          '<div class="ac"><button class="ib" data-act="edit" data-ent="' + r.ent + '" data-id="' + esc(x.id) + '" aria-label="Ubah ' + esc(E.title(x).replace(/<[^>]+>/g, '')) + '">' + ic('edit', 16) + '</button><button class="ib dg" data-act="del" data-ent="' + r.ent + '" data-id="' + esc(x.id) + '" aria-label="Hapus">' + ic('trash', 16) + '</button></div></div>';
      }).join('') + '</div>' : '<div class="card empty"><div class="ill">' + ic(r.i, 30) + '</div><b>Belum ada ' + E.noun + '</b><span class="mu">Tambahkan yang pertama agar tampil di CV publik.</span><button class="btn btn-p" data-act="add" data-ent="' + r.ent + '">' + ic('plus', 18) + ' Tambah Baru</button></div>');
  }

  /* ---- tema ---- */
  var DEF_THEME = { preset: 'Kuning Emas', primary: '#F5B800', bg: '#FFFFFF', surface: '#F7F7F5', text: '#1E1E1E' };
  function themeFromData() { var k = S.data.konfigurasi; return { preset: k.theme_preset || 'Kustom', primary: k.theme_primary, bg: k.theme_bg, surface: k.theme_surface, text: k.theme_text }; }
  function vTheme() {
    if (!S.W) S.W = themeFromData();
    var W = S.W;
    return '<div class="thm-g"><div><div class="card"><h2>Tema Bawaan</h2><p class="s">Pilih palet siap pakai, lalu sesuaikan warnanya bila perlu.</p><div class="presets" id="presets">' + presetCards() + '</div></div>' +
      '<div class="card"><h2>Warna Kustom</h2><div class="cols">' + [['primary', 'Utama / Aksen'], ['bg', 'Latar'], ['surface', 'Permukaan'], ['text', 'Teks']].map(function (c) {
        return '<div class="col"><label class="lbl" for="hx_' + c[0] + '">' + c[1] + '</label><div class="r"><input type="color" data-c="' + c[0] + '" value="' + W[c[0]] + '" aria-label="Pilih warna ' + c[1] + '"><input class="in" type="text" id="hx_' + c[0] + '" data-h="' + c[0] + '" value="' + W[c[0]] + '" maxlength="7" spellcheck="false" autocomplete="off"></div></div>';
      }).join('') + '</div><div class="bn ok" id="wcag" style="margin-top:16px" role="status"></div>' +
      '<div class="row" style="margin-top:16px;justify-content:space-between"><div class="row"><button class="btn btn-o" data-act="treset">Setel Ulang</button><button class="btn btn-o" data-act="tpreset">Simpan sebagai Tema</button></div><button class="btn btn-p" data-act="tsave" id="tSave">Simpan Tema</button></div></div></div>' +
      '<div class="card" style="position:sticky;top:80px"><div class="pgh" style="margin-bottom:12px"><h2>Pratinjau Langsung</h2><div class="seg" role="group" aria-label="Perangkat"><button class="on" data-act="dev" data-dev="d">' + ic('monitor', 16) + ' Desktop</button><button data-act="dev" data-dev="m">' + ic('phoneS', 16) + ' Mobile</button></div></div><div class="stage"><div class="pv" id="pv">' + pvHtml() + '</div></div></div></div>';
  }
  function presetCards() {
    var W = S.W;
    return S.data.preset.map(function (p) {
      var on = W.preset === p.nama && W.primary.toUpperCase() === p.primary.toUpperCase() && W.bg.toUpperCase() === p.bg.toUpperCase() && W.surface.toUpperCase() === p.surface.toUpperCase() && W.text.toUpperCase() === p.text.toUpperCase();
      return '<div style="position:relative"><button class="pst' + (on ? ' on' : '') + '" style="width:100%" data-act="preset" data-id="' + esc(p.id) + '" aria-pressed="' + on + '"><b>' + esc(p.nama) + '</b><span class="dots">' + [p.primary, p.bg, p.surface, p.text].map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span><span class="ck">' + ic('checkc', 18) + '</span></button>' +
        (p.bawaan === 'ya' ? '' : '<button class="rm" style="position:absolute;bottom:8px;right:8px;width:26px;height:26px;border:0;border-radius:6px;background:transparent;display:grid;place-items:center" data-act="delpreset" data-id="' + esc(p.id) + '" aria-label="Hapus tema ' + esc(p.nama) + '">' + ic('trash', 14) + '</button>') + '</div>';
    }).join('');
  }
  function pvHtml() {
    var p = S.data.profil, k = S.data.konfigurasi, pr = S.data.proyek[0], sk = S.data.keahlian.slice(0, 3);
    var ini = (k.logo_inisial || p.nama.split(/\s+/).slice(0, 2).map(function (w) { return w[0]; }).join('')).toUpperCase();
    return '<div class="n"><span class="lg2"><span class="lo">' + esc(ini) + '</span>' + esc(k.app_name || 'MyProfile') + '</span><span class="pb">Unduh CV</span></div>' +
      '<div class="h"><div><span class="bdg"><i></i>Terbuka untuk Peluang</span><h3>Halo, saya <span>' + esc(p.nama) + '</span></h3><p class="r">' + esc(p.jabatan) + '</p><div class="bt"><span class="b1">Lihat Proyek</span><span class="b2">Hubungi Saya</span></div></div><div class="av">' + esc(ini) + '</div></div>' +
      '<div class="sc"><h4>Proyek <span>Unggulan</span></h4><div class="cd"><div class="tp"><span>' + esc(pr ? pr.judul : 'Judul Proyek') + '</span><span class="ft2">Unggulan</span></div><span style="color:var(--muted)">' + esc(pr ? (pr.deskripsi || '').slice(0, 90) : 'Deskripsi singkat proyek.') + '</span><div class="bars">' + (sk.length ? sk : [{ level: 4 }, { level: 3 }, { level: 5 }]).map(function (s) { return '<div><i style="width:' + ((+s.level || 3) * 20) + '%"></i></div>'; }).join('') + '</div></div></div>' +
      '<div class="ct"><b>Mari Bekerja Bersama</b><div class="bt" style="justify-content:center"><span class="b1">Kirim Email</span><span class="b2">LinkedIn</span></div></div><footer>© ' + new Date().getFullYear() + ' ' + esc(p.nama) + '</footer>';
  }
  function updateThemeUI(skipInputs) {
    var W = S.W, pv = $('#pv'); if (!pv) return;
    MP.theme.apply(W, pv);
    if (!skipInputs) ['primary', 'bg', 'surface', 'text'].forEach(function (c) { var a = $('[data-c="' + c + '"]'), b = $('[data-h="' + c + '"]'); if (a) a.value = W[c]; if (b) b.value = W[c]; });
    var chk = MP.theme.check(W), b = $('#wcag');
    b.className = 'bn ' + (chk.ok ? 'ok' : 'wa');
    b.innerHTML = ic(chk.ok ? 'checkc' : 'alert', 18) + '<span>' + (chk.ok ? 'Lolos WCAG AA (' + chk.ratio.toFixed(1) + ':1)' : 'Kontras rendah (' + chk.ratio.toFixed(1) + ':1) — teks mungkin sulit dibaca. Standar minimal 4,5:1.') + '</span>';
    $('#presets').innerHTML = presetCards();
    $('#sbTheme').textContent = W.preset; $('#sbDot').style.background = W.primary;
  }

  /* ---- statistik ---- */
  function series(range) {
    if (range <= 31) return lastDays(range).map(function (x) { return { l: x.tanggal.slice(8) + '/' + x.tanggal.slice(5, 7), v: x.kunjungan, d: x.unduhan, full: x.tanggal }; });
    var out = [], now = new Date();
    for (var i = 11; i >= 0; i--) {
      var dt = new Date(now.getFullYear(), now.getMonth() - i, 1), key = dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0'), v = 0, d = 0;
      S.data.statistik.forEach(function (x) { if (x.tanggal.slice(0, 7) === key) { v += x.kunjungan; d += x.unduhan; } });
      out.push({ l: MON[dt.getMonth()], v: v, d: d, full: key });
    }
    return out;
  }
  function chart(ser) {
    var W = 720, H = 270, L = 42, R = 14, T = 14, B = 30, max = Math.max.apply(null, ser.map(function (s) { return Math.max(s.v, s.d); }).concat([1]));
    var p10 = Math.pow(10, Math.floor(Math.log10(max))), nice = [1, 2, 5, 10].map(function (m) { return m * p10; }).filter(function (m) { return m >= max; })[0] || max;
    var X = function (i) { return L + i * ((W - L - R) / Math.max(ser.length - 1, 1)); }, Y = function (v) { return T + (H - T - B) * (1 - v / nice); };
    var grid = [0, 1, 2, 3, 4].map(function (i) { var v = nice * i / 4, y = Y(v); return '<line class="g" x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + Math.round(v) + '</text>'; }).join('');
    var step = Math.ceil(ser.length / 8), xl = ser.map(function (s, i) { return i % step === 0 || i === ser.length - 1 ? '<text x="' + X(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + s.l + '</text>' : ''; }).join('');
    function line(key, col) {
      var pts = ser.map(function (s, i) { return X(i).toFixed(1) + ',' + Y(s[key]).toFixed(1); }).join(' ');
      var dots = ser.length <= 31 ? ser.map(function (s, i) { return '<circle cx="' + X(i).toFixed(1) + '" cy="' + Y(s[key]).toFixed(1) + '" r="3.5" fill="' + col + '"><title>' + s.full + ': ' + s[key] + (key === 'v' ? ' kunjungan' : ' unduhan') + '</title></circle>'; }).join('') : '';
      return '<polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' + dots;
    }
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Grafik kunjungan dan unduhan">' + grid + xl + line('v', '#E0A800') + line('d', '#1E1E1E') + '</svg>';
  }
  function vStats() {
    var ser = series(S.range), rows = S.data.statistik.slice().reverse().slice(0, 60);
    return '<div class="card"><div class="pgh" style="margin-bottom:8px"><div><h2>Kunjungan & Unduhan</h2><p>Dihitung anonim — tanpa alamat IP atau identitas pengunjung.</p></div>' +
      '<div class="row"><div class="seg" role="group" aria-label="Rentang">' + [[7, '7 hari'], [30, '30 hari'], [365, '12 bulan']].map(function (r) { return '<button class="' + (S.range === r[0] ? 'on' : '') + '" data-act="range" data-r="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div><button class="btn btn-o btn-s" data-act="stref">' + ic('refresh', 14) + ' Segarkan</button></div></div>' +
      '<div class="lgd"><span><i style="background:#E0A800"></i>Kunjungan</span><span><i style="background:#1E1E1E"></i>Unduhan CV</span></div>' + chart(ser) + '</div>' +
      '<div class="card"><h2 style="margin-bottom:12px">Rincian Harian</h2>' + (rows.length ? '<div class="tw"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kunjungan</th><th>Unduhan</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + esc(r.tanggal) + '</td><td>' + r.kunjungan + '</td><td>' + r.unduhan + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="empty"><div class="ill">' + ic('chart', 30) + '</div><b>Belum ada data</b><span class="mu">Statistik muncul setelah ada pengunjung membuka CV Anda.</span></div>') + '</div>';
  }

  /* ---- pengaturan ---- */
  var TBL = [['Profil', 'Profil'], ['Konfigurasi', 'Pengaturan & tema'], ['Pengalaman', 'Pengalaman'], ['Pendidikan', 'Pendidikan'], ['Keahlian', 'Keahlian'], ['Proyek', 'Proyek'], ['Sertifikat', 'Sertifikat'], ['Galeri', 'Galeri foto'], ['Preset_Tema', 'Tema tersimpan'], ['Statistik', 'Statistik']];
  function vSettings() {
    var k = S.data.konfigurasi, pdf = k.pdf_url;
    return '<form id="cf" novalidate class="card"><h2>Identitas Situs</h2><p class="s">Nama, judul, dan bahasa halaman CV publik.</p><div class="grid2">' + KONF.map(function (f) { return fld(f, k[f.k]); }).join('') + '</div><div class="row" style="margin-top:20px;justify-content:flex-end"><button class="btn btn-p" id="cfSave" type="submit" disabled>Simpan Pengaturan</button></div></form>' +
      '<div class="card"><h2>Berkas CV (PDF)</h2><p class="s">Opsional. Jika kosong, tombol <b>Unduh CV</b> membuka dialog cetak browser (pilih "Simpan sebagai PDF"). Maks 4 MB.</p>' +
      '<div class="row"><span class="mono">' + (pdf ? esc((k.pdf_nama || 'CV') + '.pdf') + ' · terunggah' : 'Belum ada PDF') + '</span><button class="btn btn-o btn-s" data-act="pdfpick">' + ic('upload', 14) + ' ' + (pdf ? 'Ganti PDF' : 'Unggah PDF') + '</button>' + (pdf ? '<button class="btn btn-o btn-s" data-act="pdfdel">Hapus PDF</button><a class="btn btn-g btn-s" href="' + esc(pdf) + '" target="_blank" rel="noopener">Buka</a>' : '') + '<input type="file" id="pdfIn" accept="application/pdf" hidden></div></div>' +
      '<div class="card"><h2>Impor Data</h2><p class="s">Salin data dari spreadsheet MyProfile lain (upgrade versi, pindah akun, atau pulihkan cadangan). Sumber hanya dibaca dan aman diulang.</p>' +
      '<div class="fld"><label for="impSrc">Tautan atau ID spreadsheet sumber</label><input id="impSrc" placeholder="https://docs.google.com/spreadsheets/d/…" autocomplete="off"><small class="h">Akun Google Anda harus punya akses ke spreadsheet tersebut.</small></div>' +
      '<div class="chk" style="margin:14px 0" id="impT">' + TBL.map(function (t) { return '<label><input type="checkbox" value="' + t[0] + '" checked> ' + esc(t[1]) + '</label>'; }).join('') + '</div>' +
      '<label class="sw" style="margin-bottom:14px"><input type="checkbox" id="impOv"><span class="tr"></span><span>Timpa data yang sudah ada (default: hanya tambah yang baru)</span></label>' +
      '<div class="row"><button class="btn btn-o" data-act="impscan">Pindai (tanpa menulis)</button><button class="btn btn-p" data-act="imprun">Jalankan Impor</button></div><div id="impOut"></div></div>' +
      '<div class="card danger"><h2>Keamanan</h2><p class="s">Ganti kata sandi admin. Semua perangkat lain akan keluar otomatis.</p><form id="pwf" novalidate><div class="grid2">' +
      '<div class="fld" data-f="lama"><label for="pwOld">Kata sandi saat ini</label><input id="pwOld" type="password" autocomplete="current-password"><small class="e" role="alert"></small></div><div></div>' +
      '<div class="fld" data-f="baru"><label for="pwNew">Kata sandi baru</label><input id="pwNew" type="password" autocomplete="new-password"><small class="h">Minimal 10 karakter, mengandung huruf dan angka.</small><small class="e" role="alert"></small></div>' +
      '<div class="fld" data-f="ulang"><label for="pwRep">Ulangi kata sandi baru</label><input id="pwRep" type="password" autocomplete="new-password"><small class="e" role="alert"></small></div></div>' +
      '<div class="row" style="margin-top:16px"><button class="btn btn-p" type="submit">Ganti Kata Sandi</button><button class="btn btn-o" type="button" data-act="revoke">Keluar dari Semua Perangkat</button></div></form></div>';
  }

  /* ---------- router (100% sisi klien) ---------- */
  function routeFromHash() { var h = (location.hash || '').replace(/^#\/?/, ''); return ROUTES.some(function (r) { return r.id === h; }) ? h : 'dashboard'; }
  function renderNav() {
    var d = S.data;
    $('#nav').innerHTML = ROUTES.map(function (r) {
      var n = r.ent && d ? d[KEYS[r.ent]].length : ''; return '<a href="#/' + r.id + '" class="' + (r.id === S.route ? 'on' : '') + '"' + (r.id === S.route ? ' aria-current="page"' : '') + '>' + ic(r.i, 20) + r.t + (n !== '' ? '<span class="ct">' + n + '</span>' : '') + '</a>';
    }).join('');
    if (d) { var k = d.konfigurasi; $('#sbTheme').textContent = k.theme_preset || 'Kustom'; $('#sbDot').style.background = k.theme_primary; $('#sbLogo').textContent = (k.logo_inisial || 'MP').slice(0, 3); }
  }
  /* transisi pindah menu: konten sudah ada seketika, hanya meluncur halus (transform/opacity, ±220 ms) */
  function pageIn(view) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    view.classList.remove('pgin'); void view.offsetWidth; view.classList.add('pgin');
    var i = 0; Array.prototype.forEach.call(view.querySelectorAll('.card, .list .it, .pgh'), function (n) { if (i < 14) n.style.setProperty('--d', (i++ * 28) + 'ms'); });
  }
  function renderRoute(keepScroll) {
    S.route = routeFromHash();
    var r = ROUTES.filter(function (x) { return x.id === S.route; })[0], view = $('#view'), y = window.scrollY;
    renderNav(); $('#ttl').textContent = r.t; document.title = r.t + ' — Admin MyProfile';
    if (!S.data) { view.innerHTML = skeleton(); return; }
    var html;
    switch (S.route) {
      case 'dashboard': html = vDashboard(); break; case 'profile': html = vProfile(); break; case 'theme': if (!keepScroll || !$('#pv')) S.W = themeFromData(); html = vTheme(); break;
      case 'statistics': html = vStats(); break; case 'settings': html = vSettings(); break; default: html = vList(S.route);
    }
    view.innerHTML = html;
    if (!keepScroll) pageIn(view);
    if (S.route === 'theme') updateThemeUI(true);
    if (S.route === 'profile') { bindFprev($('#pf')); }
    if (S.route === 'profile') bindDirty($('#pf'), PROFIL, S.data.profil, $('#pfSave'));
    if (S.route === 'settings') bindDirty($('#cf'), KONF, S.data.konfigurasi, $('#cfSave'));
    if (keepScroll) window.scrollTo(0, y); else { window.scrollTo(0, 0); view.focus({ preventScroll: true }); }
    $('#side').classList.remove('open'); $('#scrim').classList.remove('on');
  }
  window.addEventListener('hashchange', function () { if (!S.token) return; if (S.drawer) closeDrawer(true); renderRoute(); });

  /* ---------- form inline (profil / pengaturan) ---------- */
  function bindDirty(form, fields, orig, btn) {
    var base = JSON.stringify(collect(form, fields));
    var chk = function () { btn.disabled = JSON.stringify(collect(form, fields)) === base; };
    form.addEventListener('input', chk); form.addEventListener('change', chk);
  }
  /** Pratinjau bingkai foto profil: ikut bergeser saat slider/bentuk/foto diubah. */
  function bindFprev(form) {
    var box = $('#fprev', form), img = box && $('img', box);
    var upd = function () {
      var v = function (k) { var e = $('[data-k="' + k + '"]', form); return e ? e.value : ''; };
      var src = MP.img(v('foto_url'), 400); if (src) img.src = src; img.style.visibility = src ? 'visible' : 'hidden';
      img.style.objectPosition = (v('foto_x') || 50) + '% ' + (v('foto_y') || 20) + '%';
      box.style.aspectRatio = v('foto_bentuk') === 'potret' ? '4 / 5' : '1';
      $$('.rv', form).forEach(function (b) { var r = b.closest('.fld').querySelector('input[type=range]'); b.textContent = r.value + '%'; });
    };
    form.addEventListener('input', upd); form.addEventListener('change', upd); upd();
  }
  function applyKv(sheet, fields, form) {
    var vals = collect(form, fields), er = validate(fields, vals);
    showErrs(form, er); if (Object.keys(er).length) { toast('Periksa isian yang bertanda merah.', 'er'); return; }
    var key = sheet === 'Profil' ? 'profil' : 'konfigurasi';
    Object.keys(vals).forEach(function (k) { S.data[key][k] = vals[k]; });
    S.rev++; persist(); $('button[type=submit]', form).disabled = true;
    if (sheet === 'Profil') { MP.ls.del('mp_pub'); }
    renderNav(); toast('Perubahan disimpan.', 'ok', 1800);
    write('kv.save', { sheet: sheet, values: vals });
    bindDirty(form, fields, S.data[key], $('button[type=submit]', form));
  }

  /* ---------- aksi entitas ---------- */
  function openEntity(ent, id) {
    var E = ENT[ent], rows = S.data[KEYS[ent]], row = id ? rows.filter(function (r) { return r.id === id; })[0] : null, isNew = !row;
    var base = row || {};
    if (ent === 'Pengalaman' && base.deskripsi) base = Object.assign({}, base, { deskripsi: String(base.deskripsi).replace(/\s*•\s*/g, '\n• ').replace(/^\n/, '') });   // data lama satu paragraf → satu poin per baris
    if (isNew && ent === 'Keahlian') base = { level: '3', ikon: 'code' };
    openDrawer('<form id="ef" novalidate style="display:contents"><header><h2 id="drwT">' + (isNew ? 'Tambah ' : 'Ubah ') + E.noun + '</h2><button type="button" class="ib" data-act="dclose" aria-label="Tutup">' + ic('x', 18) + '</button></header>' +
      '<div class="bd">' + E.fields.map(function (f) { return fld(f, base[f.k]); }).join('') + '</div><footer><button type="button" class="btn btn-o" data-act="dclose">Batal</button><button type="submit" class="btn btn-p">Simpan</button></footer></form>');
    var form = $('#ef'), orig = JSON.stringify(collect(form, E.fields));
    D = { ent: ent, row: row, dirty: function () { return JSON.stringify(collect(form, E.fields)) !== orig; } };
  }
  function saveEntity() {
    var form = $('#ef'), E = ENT[D.ent], vals = collect(form, E.fields), er = validate(E.fields, vals);
    showErrs(form, er); if (Object.keys(er).length) return;
    var list = S.data[KEYS[D.ent]], row;
    if (D.row) { row = Object.assign({}, D.row, vals); list[list.indexOf(D.row)] = row; }
    else { row = Object.assign({ id: MP.uid(), urutan: String(list.reduce(function (m, r) { return Math.max(m, +r.urutan || 0); }, 0) + 1) }, vals); list.push(row); }
    S.rev++; persist(); closeDrawer(true); renderRoute(true); toast('Tersimpan.', 'ok', 1500);
    write('row.save', { sheet: ent(), row: row });
    function ent() { return D ? D.ent : lastEnt; }
  }
  var lastEnt = '';
  function flushReorder(ent) {
    clearTimeout(S.timers[ent]); delete S.timers[ent];
    write('row.reorder', { sheet: ent, ids: S.data[KEYS[ent]].map(function (r) { return r.id; }) }).then(function () { setSync('ok'); });
  }

  /* ---------- sandi ---------- */
  function forcePassword() {
    modal('<h2>Ganti kata sandi awal</h2><p class="mu">Demi keamanan, kata sandi awal dari log setup wajib diganti sebelum Anda melanjutkan.</p><form id="fpf" novalidate style="display:grid;gap:12px">' +
      '<div class="fld" data-f="lama"><label for="fpO">Kata sandi awal</label><input id="fpO" type="password" autocomplete="current-password"><small class="e" role="alert"></small></div>' +
      '<div class="fld" data-f="baru"><label for="fpN">Kata sandi baru</label><input id="fpN" type="password" autocomplete="new-password"><small class="h">Minimal 10 karakter, huruf dan angka.</small><small class="e" role="alert"></small></div>' +
      '<div class="fld" data-f="ulang"><label for="fpR">Ulangi kata sandi baru</label><input id="fpR" type="password" autocomplete="new-password"><small class="e" role="alert"></small></div>' +
      '<div class="fo"><button class="btn btn-p" type="submit">Simpan Kata Sandi</button></div></form>');
    $('#fpf').addEventListener('submit', function (e) { e.preventDefault(); changePassword($('#fpf'), $('#fpO').value, $('#fpN').value, $('#fpR').value, true); });
  }
  function changePassword(form, lama, baru, ulang, forced) {
    var er = {};
    if (!lama) er.lama = 'Wajib diisi.';
    if (baru.length < 10 || !/[A-Za-z]/.test(baru) || !/\d/.test(baru)) er.baru = 'Minimal 10 karakter, mengandung huruf dan angka.';
    if (baru !== ulang) er.ulang = 'Kata sandi tidak sama.';
    showErrs(form, er); if (Object.keys(er).length) return;
    var btn = $('button[type=submit]', form); btn.disabled = true;
    call('password.change', { lama: lama, baru: baru }).then(function (res) {
      if (!res.success) { var f = /lama/i.test(res.message) ? 'lama' : 'baru'; var o = {}; o[f] = res.message; showErrs(form, o); return; }
      S.token = res.data.token; MP.ls.set('mp_adm_t', S.token); form.reset(); if (forced) closeModal(); toast('Kata sandi diganti.', 'ok'); S.rev++;
    }).catch(function (e) { if (e.message !== 'AUTH') toast(e.message, 'er'); }).then(function () { btn.disabled = false; });
  }

  /* ---------- delegasi klik ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), ent = b.getAttribute('data-ent'), id = b.getAttribute('data-id');
    switch (a) {
      case 'menu': $('#side').classList.add('open'); $('#scrim').classList.add('on'); break;
      case 'logout': logout(''); break;
      case 'showpw': var i = $('#lgPw'); i.type = i.type === 'password' ? 'text' : 'password'; break;
      case 'add': lastEnt = ent; openEntity(ent); break;
      case 'edit': lastEnt = ent; openEntity(ent, id); break;
      case 'dclose': closeDrawer(); break;
      case 'del': {
        var row = S.data[KEYS[ent]].filter(function (r) { return r.id === id; })[0], nm = row ? (row.judul || row.nama || row.posisi || row.institusi || row.keterangan || 'foto ini') : '';
        confirmBox('Hapus ' + ENT[ent].noun + '?', '"' + nm + '" akan dihapus dari CV Anda dan tidak dapat dikembalikan.', 'Hapus', true).then(function (y) {
          if (!y) return; S.data[KEYS[ent]] = S.data[KEYS[ent]].filter(function (r) { return r.id !== id; }); S.rev++; persist(); renderRoute(true); toast('Dihapus.', 'ok', 1500); write('row.delete', { sheet: ent, id: id });
        }); break;
      }
      case 'mv': {                                                      // geser urutan: tampil seketika, kirim 1× setelah jeda
        var list = S.data[KEYS[ent]], ix = list.findIndex(function (r) { return r.id === id; }), j = ix + (+b.getAttribute('data-d'));
        if (ix < 0 || j < 0 || j >= list.length) break;
        var t = list[ix]; list[ix] = list[j]; list[j] = t; list.forEach(function (r, n) { r.urutan = String(n + 1); });
        S.rev++; persist(); renderRoute(true); clearTimeout(S.timers[ent]); S.timers[ent] = setTimeout(function () { flushReorder(ent); }, 700); setSync();
        var nb = $('[data-act="mv"][data-id="' + id + '"][data-d="' + b.getAttribute('data-d') + '"]'); if (nb && !nb.disabled) nb.focus(); break;
      }
      case 'pick': $('input[type=file]', b.closest('.fld')).click(); break;
      case 'preset': { var p = S.data.preset.filter(function (x) { return x.id === id; })[0]; if (p) { S.W = { preset: p.nama, primary: p.primary, bg: p.bg, surface: p.surface, text: p.text }; updateThemeUI(); } break; }
      case 'delpreset': {
        var pp = S.data.preset.filter(function (x) { return x.id === id; })[0];
        confirmBox('Hapus tema "' + (pp ? pp.nama : '') + '"?', 'Tema bawaan tidak terpengaruh.', 'Hapus', true).then(function (y) { if (!y) return; S.data.preset = S.data.preset.filter(function (x) { return x.id !== id; }); S.rev++; persist(); updateThemeUI(true); write('preset.delete', { id: id }); });
        break;
      }
      case 'treset': S.W = Object.assign({}, DEF_THEME); updateThemeUI(); break;
      case 'tsave': saveTheme(); break;
      case 'tpreset': {
        modal('<h2>Simpan sebagai tema</h2><div class="fld" data-f="n"><label for="pnm">Nama tema</label><input id="pnm" maxlength="30" autocomplete="off"><small class="e" role="alert"></small></div><div class="fo"><button class="btn btn-o" data-m="no">Batal</button><button class="btn btn-p" data-m="ok">Simpan</button></div>', function (m) {
          var go = function () { var n = $('#pnm').value.trim(); if (!n) { showErrs(m, { n: 'Nama wajib diisi.' }); return; } closeModal();
            send('preset.save', { nama: n, primary: S.W.primary, bg: S.W.bg, surface: S.W.surface, text: S.W.text }).then(function (res) { if (!res.success) return toast(res.message, 'er'); S.data.preset.push(res.data); S.W.preset = n; S.rev++; persist(); updateThemeUI(true); toast('Tema "' + n + '" disimpan.', 'ok'); }).catch(function (x) { if (x.message !== 'AUTH') toast(x.message, 'er'); }); };
          m.onclick = function (ev) { var x = ev.target.closest('[data-m]'); if (!x) return; if (x.getAttribute('data-m') === 'no') closeModal(); else go(); };
          $('#pnm').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); go(); } });
        }); break;
      }
      case 'dev': $$('[data-act="dev"]').forEach(function (x) { x.classList.toggle('on', x === b); }); $('#pv').classList.toggle('m', b.getAttribute('data-dev') === 'm'); break;
      case 'range': S.range = +b.getAttribute('data-r'); renderRoute(true); break;
      case 'stref': b.disabled = true; call('stats.get', {}).then(function (r) { if (r.success) { S.data.statistik = r.data.statistik; renderRoute(true); toast('Statistik diperbarui.', 'ok', 1500); } }).catch(function (x) { if (x.message !== 'AUTH') toast(x.message, 'er'); }).then(function () { b.disabled = false; }); break;
      case 'gmulti': $('#gmIn').click(); break;
      case 'pdfpick': $('#pdfIn').click(); break;
      case 'pdfdel': confirmBox('Hapus PDF CV?', 'Tombol Unduh CV akan kembali memakai dialog cetak browser.', 'Hapus', true).then(function (y) { if (!y) return; S.data.konfigurasi.pdf_url = ''; S.rev++; persist(); renderRoute(true); write('kv.save', { sheet: 'Konfigurasi', values: { pdf_url: '' } }); }); break;
      case 'impscan': case 'imprun': runImport(a === 'impscan', b); break;
      case 'revoke': confirmBox('Keluar dari semua perangkat?', 'Anda juga akan keluar dan perlu masuk lagi.', 'Keluar Semua', true).then(function (y) { if (y) call('session.revoke', {}).then(function () { logout('Semua sesi dicabut. Silakan masuk lagi.'); }); }); break;
    }
  });
  $('#scrim').addEventListener('click', function () { $('#side').classList.remove('open'); $('#scrim').classList.remove('on'); });
  $('#ov').addEventListener('click', function () { closeDrawer(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('#mdl').firstChild) closeModal(); else if (S.drawer) closeDrawer(); }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.drop')) { e.preventDefault(); $('input[type=file]', e.target.closest('.fld')).click(); }
  });
  document.addEventListener('submit', function (e) {
    var id = e.target.id;
    if (id === 'ef') { e.preventDefault(); saveEntity(); }
    else if (id === 'pf') { e.preventDefault(); applyKv('Profil', PROFIL, e.target); }
    else if (id === 'cf') { e.preventDefault(); applyKv('Konfigurasi', KONF, e.target); }
    else if (id === 'pwf') { e.preventDefault(); changePassword(e.target, $('#pwOld').value, $('#pwNew').value, $('#pwRep').value, false); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.matches('input[type=file][data-file]') && t.files[0]) { doUpload($('.drop', t.closest('.fld')), t.files[0]); t.value = ''; }
    if (t.id === 'gmIn' && t.files.length) { var fs = Array.prototype.slice.call(t.files, 0, 12); t.value = ''; uploadMany(fs); }
    if (t.id === 'pdfIn' && t.files[0]) {
      var f = t.files[0]; t.value = '';
      if (f.type !== 'application/pdf') return toast('Pilih berkas PDF.', 'er');
      if (f.size > 4 * 1024 * 1024) return toast('PDF maksimal 4 MB.', 'er');
      toast('Mengunggah PDF…', '', 1500);
      MP.readFileB64(f).then(function (b64) { return send('upload', { mime: 'application/pdf', nama: f.name, base64: b64, hapus: S.data.konfigurasi.pdf_url }); }).then(function (res) {
        if (!res.success) return toast(res.message, 'er');
        S.data.konfigurasi.pdf_url = res.data.url; S.rev++; persist(); renderRoute(true); toast('PDF terunggah.', 'ok'); write('kv.save', { sheet: 'Konfigurasi', values: { pdf_url: res.data.url } });
      }).catch(function (x) { if (x.message !== 'AUTH') toast(x.message, 'er'); });
    }
    if (t.matches('[data-c]')) { S.W[t.getAttribute('data-c')] = t.value.toUpperCase(); S.W.preset = 'Kustom'; updateThemeUI(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.matches('[data-c]')) { S.W[t.getAttribute('data-c')] = t.value.toUpperCase(); S.W.preset = 'Kustom'; updateThemeUI(); }   // pratinjau langsung saat menggeser
    else if (t.matches('[data-h]')) {
      var v = t.value.trim(); if (v && v[0] !== '#') v = '#' + v;
      if (MP.theme.HEX.test(v)) { S.W[t.getAttribute('data-h')] = v.toUpperCase(); S.W.preset = 'Kustom'; var c = $('[data-c="' + t.getAttribute('data-h') + '"]'); c.value = v; updateThemeUI(true); $('#hx_' + t.getAttribute('data-h')).classList.remove('bad'); }
    }
  });
  ['dragover', 'dragleave', 'drop'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var d = e.target.closest && e.target.closest('.drop'); if (!d) return; e.preventDefault();
      d.classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files[0]) doUpload(d, e.dataTransfer.files[0]);
    });
  });

  /** Unggah beberapa foto galeri sekaligus: dikecilkan di perangkat, diunggah berurutan, tiap foto langsung tampil. */
  function uploadMany(files) {
    var n = 0, gagal = 0;
    toast('Mengunggah ' + files.length + ' foto…', '', 2000);
    files.reduce(function (p, f) {
      return p.then(function () {
        return MP.compressImage(f, 1400, 0.85).then(function (im) { return send('upload', { mime: im.mime, nama: im.nama, base64: im.base64, hapus: '' }); }).then(function (res) {
          if (!res.success) throw new Error(res.message);
          var list = S.data.galeri, row = { id: MP.uid(), urutan: String(list.reduce(function (m, r) { return Math.max(m, +r.urutan || 0); }, 0) + 1), gambar: res.data.url, keterangan: '' };
          list.push(row); S.rev++; persist(); n++; if (S.route === 'gallery') renderRoute(true);
          return send('row.save', { sheet: 'Galeri', row: row });
        });
      }).catch(function (e) { gagal++; if (e.message !== 'AUTH') toast(e.message, 'er'); });
    }, Promise.resolve()).then(function () { toast(n + ' foto ditambahkan' + (gagal ? ', ' + gagal + ' gagal' : '') + '.', gagal ? 'er' : 'ok'); });
  }
  function saveTheme() {
    var W = S.W, chk = MP.theme.check(W);
    function go() {
      var k = S.data.konfigurasi; k.theme_preset = W.preset; k.theme_primary = W.primary; k.theme_bg = W.bg; k.theme_surface = W.surface; k.theme_text = W.text;
      S.rev++; persist(); MP.ls.del('mp_pub'); renderNav(); toast('Tema disimpan & dipublikasikan ke CV publik.', 'ok');
      write('theme.save', { preset: W.preset, primary: W.primary, bg: W.bg, surface: W.surface, text: W.text });
    }
    if (!chk.ok) confirmBox('Kontras rendah', 'Rasio kontras teks ' + chk.ratio.toFixed(1) + ':1 di bawah standar WCAG AA (4,5:1). Teks bisa sulit dibaca. Tetap simpan?', 'Tetap Simpan').then(function (y) { if (y) go(); });
    else go();
  }

  /* ---------- impor ---------- */
  function runImport(dry, btn) {
    var src = $('#impSrc').value.trim(); if (!src) { toast('Tempel tautan spreadsheet sumber dulu.', 'er'); $('#impSrc').focus(); return; }
    var tables = $$('#impT input:checked').map(function (x) { return x.value; }), ov = $('#impOv').checked;
    function go() {
      btn.disabled = true; var o = btn.innerHTML; btn.innerHTML = '<span class="spin"></span> Memproses…';
      send(dry ? 'import.scan' : 'import.run', { source: src, tables: tables, overwrite: ov }).then(function (res) {
        if (!res.success) { $('#impOut').innerHTML = '<div class="warns" role="alert">' + esc(res.message) + '</div>'; return; }
        var r = res.data, rows = Object.keys(r.laporan).map(function (n) { var l = r.laporan[n]; return '<tr><td>' + esc(n) + '</td><td>' + l.sumber + '</td><td>' + l.ditambah + '</td><td>' + l.diperbarui + '</td><td>' + l.dilewati + '</td></tr>'; }).join('');
        $('#impOut').innerHTML = '<div class="tw" style="margin-top:14px"><table class="tbl imp"><thead><tr><th>Data</th><th>Di sumber</th><th>Ditambah</th><th>Diperbarui</th><th>Dilewati</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="mu" style="margin-top:8px">' + (dry ? 'Pindai selesai — belum ada yang ditulis.' : 'Impor selesai.') + ' Sumber: ' + esc(r.sumber) + '</p>' + (r.peringatan.length ? '<div class="warns"><ul>' + r.peringatan.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('') + '</ul></div>' : '');
        if (!dry) { MP.ls.del('mp_pub'); resync(); }
      }).catch(function (e) { if (e.message !== 'AUTH') toast(e.message, 'er'); }).then(function () { btn.disabled = false; btn.innerHTML = o; });
    }
    if (dry) go(); else confirmBox('Jalankan impor?', ov ? 'Data yang sudah ada akan DITIMPA dengan data dari sumber.' : 'Hanya data baru yang ditambahkan; data yang ada tidak diubah.', 'Jalankan Impor').then(function (y) { if (y) go(); });
  }

  window.addEventListener('beforeunload', function (e) { if (S.pending > 0 || Object.keys(S.timers).length) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- mulai ---------- */
  function init() {
    if (!S.token) { showLogin(); return; }
    showShell();
    var c = MP.ls.get('mp_adm_boot'); if (c && c.data) { S.data = norm(c.data); S.sig = c.sig; }       // tampil seketika dari cache lokal
    renderRoute();
    bootFetch().then(function (res) { if (res && res.data && res.data.wajibGanti) forcePassword(); }).catch(function (e) { if (e.message !== 'AUTH') toast('Tidak dapat memuat data terbaru: ' + e.message, 'er'); });
  }
  init();
})();
