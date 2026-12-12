/* MyProfile — core.js: API (fetch), cache lokal, tema, ikon, util. Dipakai halaman publik & admin. */
(function (g) {
  'use strict';
  var MP = g.MP = {};
  var CFG = g.APP_CONFIG || {};

  /* ---------- Util ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  MP.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); };
  MP.$ = function (s, r) { return (r || document).querySelector(s); };
  MP.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  MP.uid = function () { return (g.crypto && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, '').slice(0, 8); };
  MP.safeUrl = function (u) { u = String(u || '').trim(); return /^https?:\/\//i.test(u) ? u : ''; };
  MP.ls = {
    get: function (k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  /** Perkecil URL gambar Drive/lh3 sesuai lebar yang dibutuhkan. */
  MP.img = function (u, w) {
    u = MP.safeUrl(u); if (!u) return '';
    return /lh3\.googleusercontent\.com\/d\//.test(u) ? u.replace(/=w\d+.*$/, '') + '=w' + (w || 800) : u;
  };

  /* ---------- API: fetch ke GAS (REST JSON) ---------- */
  var URL_OK = /^https:\/\/script\.google\.com\/(a\/[^\/]+\/)?macros\/s\/[\w-]+\/exec$/;
  MP.configured = URL_OK.test(CFG.GAS_URL || '') && !/GANTI|XXXX/.test(CFG.GAS_URL);
  var inflight = {};
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function timed(url, opt, ms) {
    var ac = g.AbortController ? new AbortController() : null, t = ac && setTimeout(function () { ac.abort(); }, ms || 25000);
    if (ac) opt.signal = ac.signal;
    return fetch(url, opt).finally(function () { if (t) clearTimeout(t); });
  }
  function parse(res) {
    return res.text().then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan pengaturan akses "Siapa saja".'); } });
  }
  /** GET dengan deduplikasi request kembar + 1× ulang bila jaringan putus. */
  MP.get = function (params) {
    if (!MP.configured) return Promise.reject(new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js.'));
    var qs = Object.keys(params).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(params[k]); }).join('&');
    var url = CFG.GAS_URL + '?' + qs;
    if (inflight[url]) return inflight[url];
    var p = timed(url, { method: 'GET' }).catch(function () { return sleep(600).then(function () { return timed(url, { method: 'GET' }); }); })
      .then(parse);
    inflight[url] = p;
    var done = function () { delete inflight[url]; };
    p.then(done, done);
    return p;
  };
  var IDEMPOTEN = { 'kv.save': 1, 'row.save': 1, 'row.delete': 1, 'row.reorder': 1, 'theme.save': 1, 'stats.get': 1, 'adminBoot': 1, 'import.scan': 1 };
  /** POST: 'text/plain' wajib agar tidak memicu preflight CORS yang ditolak GAS. */
  MP.post = function (action, data, token) {
    if (!MP.configured) return Promise.reject(new Error('Konfigurasi belum lengkap: isi GAS_URL di js/config.js.'));
    var body = JSON.stringify({ action: action, token: token || '', data: data || {} }), tries = IDEMPOTEN[action] ? 3 : 1, n = 0;
    function once() {
      return timed(CFG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }, 40000).then(parse).catch(function (e) {
        if (++n < tries && !(e && /tidak valid/.test(e.message))) return sleep(700 * n).then(once);
        throw e;
      });
    }
    return once();
  };
  /** Hitung kunjungan/unduhan: "tembak dan lupakan", tidak pernah memblokir UI. */
  MP.track = function (type) {
    if (!MP.configured) return;
    try { fetch(CFG.GAS_URL, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'track', data: { type: type } }) }).catch(function () { }); } catch (e) { }
  };
  /** Pemanasan koneksi: DNS+TLS ke script.google.com sebelum fetch pertama. */
  MP.preconnect = function () {
    ['https://script.google.com', 'https://script.googleusercontent.com'].forEach(function (h) { var l = document.createElement('link'); l.rel = 'preconnect'; l.href = h; document.head.appendChild(l); });
  };

  /* ---------- Tema: 4 warna → seluruh palet (kontras dijaga otomatis) ---------- */
  function h2r(h) { h = String(h).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function r2h(r) { return '#' + r.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); }
  function mix(a, b, t) { var x = h2r(a), y = h2r(b); return r2h([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]); }
  function lum(h) { return h2r(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
  function contrast(a, b) { var l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); }
  function ensure(fg, bg, min) {                      // geser fg menjauhi bg sampai kontras ≥ min
    var target = lum(bg) > 0.5 ? '#000000' : '#FFFFFF', c = fg;
    for (var i = 0; i <= 20 && contrast(c, bg) < min; i++) c = mix(fg, target, i * 0.05);
    return c;
  }
  var HEX = /^#[0-9A-Fa-f]{6}$/;
  MP.theme = {
    HEX: HEX, contrast: contrast, mix: mix,
    isValid: function (t) { return t && HEX.test(t.primary) && HEX.test(t.bg) && HEX.test(t.surface) && HEX.test(t.text); },
    /** Skor kontras teks utama terhadap kedua latar (terendah). */
    check: function (t) { var r = Math.min(contrast(t.text, t.bg), contrast(t.text, t.surface)); return { ratio: r, ok: r >= 4.5 }; },
    derive: function (t) {
      var dark = lum(t.bg) < 0.25, alt = t.surface;
      var onP = contrast(t.primary, '#1E1E1E') >= contrast(t.primary, '#FFFFFF') ? '#1E1E1E' : '#FFFFFF';
      return {
        '--primary': t.primary, '--on-primary': onP, '--primary-hover': mix(t.primary, dark ? '#FFFFFF' : '#000000', 0.12),
        '--primary-soft': mix(t.bg, t.primary, dark ? 0.2 : 0.14), '--primary-text': ensure(t.primary, t.bg, 4.5),
        '--bg': t.bg, '--alt': alt, '--text': t.text,
        '--muted': ensure(mix(t.text, t.bg, 0.4), alt, 4.5), '--outline': mix(t.bg, t.text, dark ? 0.16 : 0.1),
        '--footer-bg': dark ? alt : t.text, '--footer-fg': dark ? t.text : t.bg,
        '--shadow': dark ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.06)', '--shadow-h': dark ? 'rgba(0,0,0,.6)' : 'rgba(0,0,0,.1)'
      };
    },
    apply: function (t, el) {
      if (!MP.theme.isValid(t)) return;
      el = el || document.documentElement;
      var v = MP.theme.derive(t); for (var k in v) el.style.setProperty(k, v[k]);
      if (el === document.documentElement) {
        var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = t.bg;
        el.style.colorScheme = lum(t.bg) < 0.25 ? 'dark' : 'light';
      }
    },
    fromKonfigurasi: function (k) { return k ? { primary: k.theme_primary, bg: k.theme_bg, surface: k.theme_surface, text: k.theme_text } : null; },
    /** Panggil di <head>: tema tersimpan dipasang sebelum cat pertama → tanpa kedipan warna. */
    /** Mode gelap/terang pilihan pengunjung (tidak mengubah tema pemilik). */
    variant: function (t, v) {
      if (v === 'dark') return { primary: t.primary, bg: '#121316', surface: '#1C1E24', text: '#F3F4F6' };
      if (v === 'light') return { primary: t.primary, bg: '#FFFFFF', surface: '#F7F7F5', text: '#1E1E1E' };
      return t;
    },
    isDark: function (t) { return lum(t.bg) < 0.25; },
    applyStored: function () { var t = MP.ls.get('mp_theme'); if (t && MP.theme.isValid(t)) MP.theme.apply(MP.theme.variant(t, MP.ls.get('mp_variant'))); }
  };

  /* ---------- Ikon (SVG garis, gaya Feather) ---------- */
  var P = {
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    award: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
    star: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
    up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>',
    down: '<line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>',
    left: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
    right: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
    menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/><line x1="22" y1="10" x2="22" y2="16"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    helmet: '<path d="M4 16v-2a8 8 0 0 1 16 0v2"/><path d="M2 16h20v3H2z"/><path d="M12 6v6"/>',
    clipboard: '<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/>',
    filetext: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
    checksq: '<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
    tool: '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    checkc: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
    chart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
    droplet: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>',
    phoneS: '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
    github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
    linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
    globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
    layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
    terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
    server: '<rect x="2" y="2" width="20" height="8" rx="2" ry="2"/><rect x="2" y="14" width="20" height="8" rx="2" ry="2"/><line x1="6" y1="6" x2="6.01" y2="6"/><line x1="6" y1="18" x2="6.01" y2="18"/>',
    cloud: '<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/>',
    trend: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
    refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    arrowup: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>'
  };
  MP.ICONS = ['code', 'droplet', 'monitor', 'phoneS', 'table', 'database', 'server', 'cloud', 'terminal', 'layers', 'globe', 'user', 'chart', 'trend', 'image', 'zap', 'star', 'briefcase', 'award', 'cap', 'shield', 'helmet', 'clipboard', 'filetext', 'checksq', 'tool', 'users', 'target', 'flag', 'lock', 'github', 'mail'];
  MP.icon = function (n, s, cls) {
    return '<svg class="ic' + (cls ? ' ' + cls : '') + '" width="' + (s || 20) + '" height="' + (s || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[n] || P.star) + '</svg>';
  };

  /* ---------- Kompres gambar di browser sebelum diunggah (hemat kuota & waktu) ---------- */
  MP.compressImage = function (file, maxW, q) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return rej(new Error('Pilih berkas JPG, PNG, atau WebP.'));
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var sc = Math.min(1, (maxW || 1200) / Math.max(img.width, img.height)), w = Math.round(img.width * sc), h = Math.round(img.height * sc);
        var c = document.createElement('canvas'); c.width = w; c.height = h;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        c.toBlob(function (b) {
          if (!b) return rej(new Error('Gagal memproses gambar.'));
          var fr = new FileReader();
          fr.onload = function () { res({ base64: String(fr.result).split(',')[1], mime: 'image/jpeg', nama: file.name.replace(/\.\w+$/, '') + '.jpg', bytes: b.size, preview: String(fr.result) }); };
          fr.readAsDataURL(b);
        }, 'image/jpeg', q || 0.85);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Gambar tidak dapat dibaca.')); };
      img.src = url;
    });
  };
  MP.readFileB64 = function (file) {
    return new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(String(fr.result).split(',')[1]); }; fr.onerror = function () { rej(new Error('Gagal membaca berkas.')); }; fr.readAsDataURL(file); });
  };

  MP.fmtDate = function (iso) { try { return new Date(iso).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return iso; } };
  MP.ago = function (iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000; if (isNaN(s)) return '';
    if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' menit lalu'; if (s < 86400) return Math.floor(s / 3600) + ' jam lalu';
    if (s < 172800) return 'kemarin'; return Math.floor(s / 86400) + ' hari lalu';
  };
})(window);
