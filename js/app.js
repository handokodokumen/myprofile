/* MyProfile — app.js: halaman CV publik. Render dari cache lokal seketika, validasi ke server di latar. */
(function () {
  'use strict';
  var esc = MP.esc, ic = MP.icon, $ = MP.$;
  var cur = null;                                   // data yang sedang tampil

  /* ---------- teks antarmuka (id / en) ---------- */
  var T = {
    id: {
      nav: { about: 'Tentang', gallery: 'Galeri', experience: 'Pengalaman', skills: 'Keahlian', projects: 'Proyek', education: 'Pendidikan', certifications: 'Sertifikat', contact: 'Kontak' },
      h: { gallery: ['Galeri ', 'Foto'], about: ['Kenali ', 'saya'], experience: ['Pengalaman ', 'Kerja'], skills: ['Keahlian ', 'Teknis'], projects: ['Proyek ', 'Unggulan'], education: ['Pendidikan ', 'Saya'], certifications: ['Sertifi', 'kat'], contact: ['Mari Bekerja ', 'Bersama'] },
      sub: { skills: 'Alat, kerangka kerja, dan keahlian yang saya pakai sehari-hari.', projects: 'Pilihan karya yang pernah saya bangun.' },
      hi: 'Halo, saya ', avail: 'Terbuka untuk Peluang', viewProj: 'Lihat Proyek', contactMe: 'Hubungi Saya', dl: 'Unduh CV', moreAbout: 'Lihat Pengalaman', xmore: 'Lihat {n} poin lagi', lvl: ['Pemula', 'Dasar', 'Menengah', 'Mahir', 'Ahli'], readMore: 'Baca selengkapnya', readLess: 'Tampilkan lebih sedikit', glance: 'Informasi Singkat', pr: { co: 'Perusahaan', yr: 'th', mo: 'bln', cur: 'Saat ini', yrs: 'Tahun Pengalaman', pos: 'Posisi', crt: 'Sertifikasi', prj: 'Proyek', contact: 'Kontak', sum: 'Ringkasan Profil', exp: 'Pengalaman Kerja', edu: 'Pendidikan', skills: 'Keahlian', cert: 'Sertifikasi', proj: 'Proyek', now: 'Sekarang', gpa: 'IPK' },
      info: { nama: 'Nama', email: 'Email', lokasi: 'Lokasi', telepon: 'Telepon', pendidikan: 'Pendidikan', ipk: 'IPK / Nilai' },
      demo: 'Live Demo', code: 'Lihat Kode', feat: 'Unggulan', pj: { detail: 'Lihat Detail', impact: 'Dampak', role: 'Peran Saya', tech: 'Teknologi', about: 'Tentang Proyek', close: 'Tutup', prev: 'Sebelumnya', next: 'Berikutnya', zoom: 'Klik gambar untuk perbesar', fit: 'Klik untuk kecilkan' }, now: 'Sekarang', cred: 'Lihat Kredensial',
      cta: 'Sedang mencari kolaborasi, proyek, atau peluang baru? Mari berdiskusi.', sendMail: 'Kirim Email', li: 'Hubungi via LinkedIn',
      rights: 'Hak cipta dilindungi.', privacy: 'Kebijakan Privasi', top: 'Kembali ke atas', close: 'Tutup', mode: 'Ubah mode tampilan', menu: 'Buka menu',
      dlOk: 'Mengunduh CV…', print: 'Membuka dialog cetak — pilih "Simpan sebagai PDF"', errT: 'CV belum dapat ditampilkan', retry: 'Coba lagi',
      cfg: 'Konfigurasi belum lengkap. Isi GAS_URL di berkas js/config.js dengan alamat Web App (berakhiran /exec).',
      mon: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    },
    en: {
      nav: { about: 'About', gallery: 'Gallery', experience: 'Experience', skills: 'Skills', projects: 'Projects', education: 'Education', certifications: 'Certifications', contact: 'Contact' },
      h: { gallery: ['Photo ', 'Gallery'], about: ['Get to know ', 'me'], experience: ['Work ', 'Experience'], skills: ['Technical ', 'Skills'], projects: ['Featured ', 'Projects'], education: ['My ', 'Education'], certifications: ['Certifi', 'cations'], contact: ["Let's Work ", 'Together'] },
      sub: { skills: 'Core tools, frameworks, and craft I use every day.', projects: 'Selected work I have built.' },
      hi: "Hi, I'm ", avail: 'Available for Opportunities', viewProj: 'View My Projects', contactMe: 'Contact Me', dl: 'Download CV', moreAbout: 'My Experience', xmore: 'Show {n} more points', lvl: ['Beginner', 'Basic', 'Intermediate', 'Advanced', 'Expert'], readMore: 'Read more', readLess: 'Show less', glance: 'At a Glance', pr: { co: 'Companies', yr: 'yr', mo: 'mo', cur: 'Current', yrs: 'Years Experience', pos: 'Roles', crt: 'Certifications', prj: 'Projects', contact: 'Contact', sum: 'Profile Summary', exp: 'Work Experience', edu: 'Education', skills: 'Skills', cert: 'Certifications', proj: 'Projects', now: 'Present', gpa: 'GPA' },
      info: { nama: 'Name', email: 'Email', lokasi: 'Location', telepon: 'Phone', pendidikan: 'Education', ipk: 'GPA / Score' },
      demo: 'Live Demo', code: 'View Code', feat: 'Featured', pj: { detail: 'View Details', impact: 'Impact', role: 'My Role', tech: 'Tech', about: 'About the Project', close: 'Close', prev: 'Previous', next: 'Next', zoom: 'Click image to zoom', fit: 'Click to shrink' }, now: 'Present', cred: 'View Credential',
      cta: "Looking for collaboration, a project, or a new opportunity? Let's talk.", sendMail: 'Send Email', li: 'Connect on LinkedIn',
      rights: 'All rights reserved.', privacy: 'Privacy Policy', top: 'Back to top', close: 'Close', mode: 'Toggle display mode', menu: 'Open menu',
      dlOk: 'Downloading CV…', print: 'Opening print dialog — choose "Save as PDF"', errT: 'CV cannot be displayed yet', retry: 'Try again',
      cfg: 'Configuration incomplete. Set GAS_URL in js/config.js to your Web App address (ending in /exec).',
      mon: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    }
  };
  var lang = 'id';
  function t() { return T[lang] || T.id; }

  /* ---------- helper tampilan ---------- */
  function bln(m) { var p = String(m || '').split('-'); return p.length === 2 ? t().mon[Number(p[1]) - 1] + ' ' + p[0] : ''; }
  function periode(a, b) { return (bln(a) || '') + ' – ' + (b ? bln(b) : t().now); }
  function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (w) { return w.charAt(0); }).join('').toUpperCase(); }
  function paras(s) { return String(s || '').split(/\n\s*\n/).map(function (x) { return x.trim(); }).filter(Boolean).map(function (x) { return '<p>' + esc(x) + '</p>'; }).join(''); }
  /** Deskripsi → paragraf pembuka + daftar poin. Menerima poin bertanda "•", "-" atau satu poin per baris. */
  function rich(s) {
    s = String(s || '').trim(); if (!s) return '';
    var segs = s.split(/\r?\n|\s*•\s*/).map(function (x) { return x.replace(/^\s*[-*–]\s+/, '').trim(); }).filter(Boolean);
    var poin = /•/.test(s) || /(^|\n)\s*[-*–]\s+/.test(s), buka = /^\s*(•|[-*–]\s)/.test(s);
    if (segs.length < 2) return '<p>' + esc(s.replace(/^\s*[•\-*–]\s*/, '')) + '</p>';
    if (!poin) return segs.map(function (x) { return '<p>' + esc(x) + '</p>'; }).join('');
    var intro = buka ? '' : '<p>' + esc(segs.shift()) + '</p>';
    return intro + '<ul class="pts">' + segs.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
  }
  function heading(key, withSub, center) {
    var h = t().h[key], sub = withSub && t().sub[key];
    return '<div class="sh' + (center ? ' c' : '') + '"><h2>' + esc(h[0]) + '<span class="hl">' + esc(h[1]) + '</span></h2>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>';
  }
  function infoCard(icon, label, val) {
    return '<div class="card info"><span class="ico-c">' + ic(icon, 20) + '</span><div style="min-width:0"><small>' + esc(label) + '</small><span>' + esc(val || '—') + '</span></div></div>';
  }

  /* ---------- bagian-bagian halaman ---------- */
  function sHero(d) {
    var p = d.profil, k = d.konfigurasi, x = t(), foto = MP.img(p.foto_url, 800), links = '';
    if (MP.safeUrl(p.linkedin)) links += '<a href="' + esc(MP.safeUrl(p.linkedin)) + '" target="_blank" rel="noopener" aria-label="LinkedIn">' + ic('linkedin', 16) + '</a>';
    if (MP.safeUrl(p.github)) links += '<a href="' + esc(MP.safeUrl(p.github)) + '" target="_blank" rel="noopener" aria-label="GitHub">' + ic('github', 16) + '</a>';
    if (p.email) links += '<a href="mailto:' + esc(p.email) + '" aria-label="Email">' + ic('mail', 16) + '</a>';
    var bg = MP.img(p.bg_url, 1600);
    var px = Math.min(100, Math.max(0, parseInt(p.foto_x, 10))), py = Math.min(100, Math.max(0, parseInt(p.foto_y, 10)));
    if (isNaN(px)) px = 50; if (isNaN(py)) py = 20;                                  // bawaan: condong ke atas agar kepala tidak terpotong
    var potret = p.foto_bentuk === 'potret';
    return '<section id="hero"' + (bg ? ' class="has-bg" style="--hero-bg:url(\'' + esc(bg) + '\')"' : '') + '><div class="wrap hero"><div class="hero-t">' +
      (p.tersedia === 'ya' ? '<span class="badge" role="status"><i></i>' + esc(x.avail) + '</span>' : '') +
      '<div><h1>' + esc(x.hi) + '<span class="hl">' + esc(p.nama) + '</span></h1><p class="role" data-words="' + esc([p.jabatan].concat(String(p.kata_ketik || '').split(/\r?\n/).map(function (w) { return w.trim(); }).filter(Boolean).slice(0, 5)).join('|')) + '"><span class="ty" aria-hidden="true"></span><i class="caret" aria-hidden="true"></i><span class="sr">' + esc(p.jabatan) + '</span></p></div>' +
      (p.ringkasan ? '<p class="sum">' + esc(p.ringkasan) + '</p>' : '') +
      '<div class="row no-print"><a class="btn btn-p" href="#projects">' + esc(x.viewProj) + '</a><a class="btn btn-s" href="#contact">' + esc(x.contactMe) + '</a></div>' +
      (links ? '<div class="soc no-print">' + links + '</div>' : '') +
      '<div class="print-contact">' + esc([p.email, p.telepon, p.lokasi].filter(Boolean).join('  ·  ')) + '</div>' +
      '</div><div class="photo-w"><div class="photo' + (potret ? ' potret' : '') + '"><div class="pf">' +
      (foto ? '<img src="' + esc(foto) + '" alt="' + esc(p.nama) + '" width="640" height="' + (potret ? 800 : 640) + '" style="object-position:' + px + '% ' + py + '%" fetchpriority="high" decoding="async">' : '<div class="initials">' + esc(initials(p.nama)) + '</div>') + '</div>' +
      (p.stat_angka ? '<div class="stat"><span class="ico">' + ic('award', 20) + '</span><div><b>' + esc(p.stat_angka) + '</b><small>' + esc(p.stat_teks) + '</small></div></div>' : '') +
      '</div></div></div></section>';
  }
  function infoRow(icon, label, val, href) {
    if (!val) return '';
    var v = href ? '<a href="' + esc(href) + '">' + esc(val) + '</a>' : '<span>' + esc(val) + '</span>';
    return '<li><span class="ico-c">' + ic(icon, 20) + '</span><div><small>' + esc(label) + '</small>' + v + '</div></li>';
  }
  function sAbout(d, cls) {
    var p = d.profil, ed = d.pendidikan[0], x = t(), c = String(p.tentang || '').split(/\n\s*\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    var lead = c[0] || '', rest = c.slice(1), tampil = rest.slice(0, 1), sisa = rest.slice(1);
    var tel = String(p.telepon || '').replace(/[^\d+]/g, '');
    var rows = infoRow('user', x.info.nama, p.nama) + infoRow('mail', x.info.email, p.email, p.email ? 'mailto:' + p.email : '') + infoRow('phone', x.info.telepon, p.telepon, tel ? 'tel:' + tel : '') +
      infoRow('pin', x.info.lokasi, p.lokasi) + infoRow('book', x.info.pendidikan, ed ? [ed.jurusan, ed.institusi].filter(Boolean).join(', ') : '') + infoRow('star', x.info.ipk, ed && ed.ipk);
    return '<section id="about" class="s ' + cls + '"><div class="wrap about"><div class="col">' + heading('about') +
      '<div class="story">' + (lead ? '<p class="lead">' + esc(lead) + '</p>' : '') + tampil.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') +
      (sisa.length ? '<div class="more" id="aboutMore" hidden>' + sisa.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('') + '</div>' +
        '<button class="rm no-print" type="button" data-act="aboutmore" aria-expanded="false" aria-controls="aboutMore">' + esc(x.readMore) + ic('down', 16) + '</button>' : '') + '</div></div>' +
      '<aside class="pcard" aria-label="' + esc(x.glance) + '"><h3>' + esc(x.glance) + '</h3><ul>' + rows + '</ul>' +
      '<div class="acts no-print"><a class="btn btn-p" href="#contact">' + esc(x.contactMe) + '</a>' + (d.pengalaman.length ? '<a class="btn btn-s" href="#experience">' + esc(x.moreAbout) + '</a>' : '') + '</div></aside></div></section>';
  }
  /* ---- Pengalaman: kelompok per perusahaan (kenaikan jabatan terlihat jelas), durasi, poin dilipat ---- */
  function ym(v) { var m = /^(\d{4})-(\d{1,2})/.exec(String(v || '')); return m ? (+m[1]) * 12 + (+m[2]) - 1 : null; }
  function nowYm() { var n = new Date(); return n.getFullYear() * 12 + n.getMonth(); }
  function durasi(mo) {
    if (mo === null || mo < 1) return '';
    var y = Math.floor(mo / 12), m = mo % 12, x = t().pr, o = [];
    if (y) o.push(y + ' ' + x.yr); if (m) o.push(m + ' ' + x.mo);
    return o.join(' ');
  }
  function span(a, b) { var s = ym(a), e = b ? ym(b) : nowYm(); return s === null || e === null ? null : Math.max(1, e - s + 1); }
  function richX(desc) {
    var h = rich(desc), m = h.match(/<ul class="pts">([\s\S]*)<\/ul>/); if (!m) return h;
    var lis = m[1].split('</li>').filter(Boolean).map(function (x) { return x + '</li>'; }); if (lis.length <= 4) return h;
    var rest = lis.length - 3, nm = t().xmore.replace('{n}', rest);
    return h.replace(m[0], '<ul class="pts">' + lis.slice(0, 3).join('') + lis.slice(3).map(function (x) { return x.replace('<li>', '<li class="xm" hidden>'); }).join('') + '</ul>' +
      '<button class="xmb no-print" type="button" data-act="xmore" aria-expanded="false" data-n="' + rest + '">' + esc(nm) + ic('down', 15) + '</button>');
  }
  function grupExp(list) {
    var g = [];
    list.forEach(function (e) {
      var k = String(e.perusahaan || '').trim().toLowerCase(), last = g[g.length - 1];
      if (last && last.k === k) last.items.push(e); else g.push({ k: k, n: e.perusahaan, items: [e] });
    });
    return g;
  }
  /* ---- gaya alternatif: Interaktif (daftar posisi + panel detail) dan Akordeon (daftar lipat) ---- */
  function expItems(d) {
    return d.pengalaman.map(function (e) {
      var du = durasi(span(e.mulai, e.selesai));
      return { e: e, on: !e.selesai, du: du, per: periode(e.mulai, e.selesai) };
    });
  }
  function expBody(it) {
    var e = it.e;
    return '<div class="xmeta"><span class="xp">' + esc(it.per) + '</span>' + (it.du ? '<span class="xdu">' + esc(it.du) + '</span>' : '') + (it.on ? '<span class="xnow">' + esc(t().pr.cur) + '</span>' : '') + '</div><div class="xb bx">' + rich(e.deskripsi) + '</div>';
  }
  function sExpInteraktif(d, cls, sum) {
    var its = expItems(d), act = Math.max(0, its.map(function (i) { return i.on; }).indexOf(true));
    return '<section id="experience" class="s ' + cls + '"><div class="wrap">' + heading('experience') + sum + '<div class="xi" data-act-i="' + act + '">' +
      '<div class="xtabs" role="tablist" aria-orientation="vertical">' + its.map(function (it, i) {
        return '<button class="xtab' + (i === act ? ' on' : '') + (it.on ? ' cur' : '') + '" role="tab" type="button" data-act="xtab" data-i="' + i + '" aria-selected="' + (i === act) + '"><span class="xtd"></span><span class="xtt"><b>' + esc(it.e.posisi) + '</b><small>' + esc(it.e.perusahaan) + ' · ' + esc(it.per) + '</small></span></button>';
      }).join('') + '</div><div class="xpanels">' + its.map(function (it, i) {
        return '<article class="xpan' + (i === act ? ' on' : '') + '" role="tabpanel"><header class="xgh"><span class="xlogo" aria-hidden="true">' + esc(initials(it.e.perusahaan)) + '</span><div class="xgt"><h3>' + esc(it.e.posisi) + '</h3><small>' + esc(it.e.perusahaan) + '</small></div></header>' + expBody(it) + '</article>';
      }).join('') + '</div></div></div></section>';
  }
  function sExpAkordeon(d, cls, sum) {
    var its = expItems(d), act = Math.max(0, its.map(function (i) { return i.on; }).indexOf(true));
    return '<section id="experience" class="s ' + cls + '"><div class="wrap">' + heading('experience') + sum + '<div class="xa">' + its.map(function (it, i) {
      var open = i === act;
      return '<div class="xai' + (open ? ' open' : '') + (it.on ? ' cur' : '') + '"><button class="xah" type="button" data-act="xacc" aria-expanded="' + open + '"><span class="xlogo" aria-hidden="true">' + esc(initials(it.e.perusahaan)) + '</span><span class="xtt"><b>' + esc(it.e.posisi) + '</b><small>' + esc(it.e.perusahaan) + ' · ' + esc(it.per) + (it.du ? ' · ' + esc(it.du) : '') + '</small></span>' + (it.on ? '<span class="xnow">' + esc(t().pr.cur) + '</span>' : '') + '<span class="xchev">' + ic('down', 18) + '</span></button>' +
        '<div class="xab"><div class="xabi">' + expBody(it) + '</div></div></div>';
    }).join('') + '</div></div></section>';
  }
  function sExp(d, cls) {
    var gaya = String((d.profil || {}).exp_gaya || '').toLowerCase();
    if (gaya === 'interaktif' || gaya === 'akordeon') {
      var x0 = t().pr, st = d.pengalaman.map(function (e) { return ym(e.mulai); }).filter(function (n) { return n !== null; }), n0 = grupExp(d.pengalaman).length;
      var tot0 = st.length ? Math.floor((nowYm() - Math.min.apply(null, st)) / 12) : 0, sx = function (n, l) { return '<div><b>' + esc(n) + '</b><span>' + esc(l) + '</span></div>'; };
      var sum0 = '<div class="xsum">' + (tot0 ? sx(tot0 + '+', x0.yrs) : '') + sx(n0, x0.co) + sx(d.pengalaman.length, x0.pos) + '</div>';
      return gaya === 'interaktif' ? sExpInteraktif(d, cls, sum0) : sExpAkordeon(d, cls, sum0);
    }
    return sExpKartu(d, cls);
  }
  function sExpKartu(d, cls) {
    var x = t().pr, g = grupExp(d.pengalaman), starts = d.pengalaman.map(function (e) { return ym(e.mulai); }).filter(function (n) { return n !== null; });
    var tot = starts.length ? Math.floor((nowYm() - Math.min.apply(null, starts)) / 12) : 0;
    var stat = function (n, l) { return '<div><b>' + esc(n) + '</b><span>' + esc(l) + '</span></div>'; };
    var sum = '<div class="xsum">' + (tot ? stat(tot + '+', x.yrs) : '') + stat(g.length, x.co) + stat(d.pengalaman.length, x.pos) + '</div>';
    return '<section id="experience" class="s ' + cls + '"><div class="wrap">' + heading('experience') + sum + '<div class="xl">' +
      g.map(function (c) {
        var a = c.items[c.items.length - 1], z = c.items[0];                       // urutan data: terlama → terbaru atau sebaliknya
        var starts2 = c.items.map(function (e) { return ym(e.mulai); }).filter(function (n) { return n !== null; }), minS = starts2.length ? Math.min.apply(null, starts2) : null;
        var cur = c.items.some(function (e) { return !e.selesai; }), ends = c.items.map(function (e) { return e.selesai ? ym(e.selesai) : nowYm(); }).filter(function (n) { return n !== null; });
        var tt = minS !== null && ends.length ? Math.max.apply(null, ends) - minS + 1 : null;
        var mulaiG = c.items.reduce(function (p, e) { return !p || (e.mulai && e.mulai < p) ? e.mulai : p; }, ''), selG = cur ? '' : c.items.reduce(function (p, e) { return e.selesai && e.selesai > p ? e.selesai : p; }, '');
        return '<article class="xg"><header class="xgh"><span class="xlogo" aria-hidden="true">' + esc(initials(c.n)) + '</span><div class="xgt"><h3>' + esc(c.n) + '</h3><small>' + esc(periode(mulaiG, selG)) + (tt ? ' · ' + esc(durasi(tt)) : '') + '</small></div>' +
          (c.items.length > 1 ? '<span class="xcnt">' + c.items.length + ' ' + esc(x.pos) + '</span>' : '') + '</header>' +
          '<ol class="xr' + (c.items.length > 1 ? ' multi' : '') + '">' + c.items.map(function (e) {
            var on = !e.selesai, du = durasi(span(e.mulai, e.selesai));
            return '<li class="xrole print-avoid' + (on ? ' cur' : '') + '"><span class="xdot" aria-hidden="true"></span><div class="xrh"><h4>' + esc(e.posisi) + '</h4>' + (on ? '<span class="xnow">' + esc(x.cur) + '</span>' : '') + '</div>' +
              '<div class="xmeta"><span class="xp">' + esc(periode(e.mulai, e.selesai)) + '</span>' + (du ? '<span class="xdu">' + esc(du) + '</span>' : '') + '</div><div class="xb bx">' + richX(e.deskripsi) + '</div></li>';
          }).join('') + '</ol></article>';
      }).join('') + '</div></div></section>';
  }
  /* kelompokkan keahlian per bidang; bila tidak ada yang punya kelompok, tampil datar tanpa judul */
  function grupSkill(list) {
    var g = [], idx = {};
    list.forEach(function (k) {
      var n = String(k.kelompok || '').trim(), key = n.toLowerCase();
      if (idx[key] === undefined) { idx[key] = g.length; g.push({ n: n, items: [] }); }
      g[idx[key]].items.push(k);
    });
    return g;
  }
  function skCard(k, i) {
    var lv = Math.min(5, Math.max(1, parseInt(k.level, 10) || 3)), L = t().lvl, dots = '';
    for (var n = 1; n <= 5; n++) dots += '<i class="' + (n <= lv ? 'f' : '') + '" style="--i:' + n + '"></i>';
    return '<div class="sk2 print-avoid"><div class="ico">' + ic(k.ikon || 'code', 22) + '</div><div class="inf"><b>' + esc(k.nama) + '</b>' +
      (k.keterangan ? '<p>' + esc(k.keterangan) + '</p>' : '') +
      '<div class="lv" role="img" aria-label="' + esc(k.nama) + ': ' + esc(L[lv - 1]) + '"><span class="dots">' + dots + '</span><em>' + esc(L[lv - 1]) + '</em></div></div></div>';
  }
  function sSkills(d, cls) {
    var g = grupSkill(d.keahlian);
    return '<section id="skills" class="s ' + cls + '"><div class="wrap">' + heading('skills', true, true) + '<div class="skg pre">' +
      g.map(function (x) {
        return '<div class="skgrp">' + (x.n ? '<h3 class="skh"><span>' + esc(x.n) + '</span></h3>' : '') + '<div class="sklist">' + x.items.map(skCard).join('') + '</div></div>';
      }).join('') + '</div></div></section>';
  }
  /* ---------- gerak halus: muncul saat digulir, bar kemajuan, sorotan saat menu diklik, riak tombol ---------- */
  var animDone = false, rvIO = null;
  var RV = '.sh, .xsum, .xg, .xi, .xa, .about .story, .pcard, .pc, .cc, .edu, .ti, .sk2, .skh, .gal, .stat, .cta, .card.info';
  function initMotion() {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, els = MP.$$(RV);
    if (rvIO) rvIO.disconnect();
    if (reduce || animDone || !('IntersectionObserver' in window)) { animDone = true; return; }     // render ulang (data segar) tidak mengulang animasi
    document.documentElement.classList.add('mo');
    rvIO = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); rvIO.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
    var last = null, n = 0;
    els.forEach(function (el) {
      var p = el.parentNode; if (p !== last) { last = p; n = 0; }
      el.classList.add('rv'); el.style.setProperty('--d', Math.min(n++, 5) * 70 + 'ms'); rvIO.observe(el);
    });
    setTimeout(function () { animDone = true; }, 1200);
    setTimeout(function () { MP.$$('.rv:not(.in)').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight) el.classList.add('in'); }); }, 1500);   // jaring pengaman
  }
  function initProgress() {
    var bar = document.getElementById('sprog'); if (!bar) { bar = document.createElement('div'); bar.id = 'sprog'; bar.setAttribute('aria-hidden', 'true'); document.body.appendChild(bar); }
    var tick = false;
    function upd() { tick = false; var h = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, scrollY / h) : 0) + ')'; }
    addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true }); upd();
  }
  function initClickFx() {
    document.addEventListener('pointerdown', function (e) {        // riak di tombol
      var b = e.target.closest && e.target.closest('.btn'); if (!b || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var r = b.getBoundingClientRect(), s = document.createElement('span'), m = Math.max(r.width, r.height) * 1.6;
      s.className = 'rip'; s.style.cssText = 'width:' + m + 'px;height:' + m + 'px;left:' + (e.clientX - r.left - m / 2) + 'px;top:' + (e.clientY - r.top - m / 2) + 'px';
      b.appendChild(s); setTimeout(function () { s.remove(); }, 650);
    }, { passive: true });
    document.addEventListener('click', function (e) {              // menu diklik: bagian tujuan "menyapa"
      var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
      var id = (a.getAttribute('href') || '').slice(1), sec = id && document.getElementById(id); if (!sec) return;
      sec.classList.remove('arrive'); void sec.offsetWidth; sec.classList.add('arrive'); setTimeout(function () { sec.classList.remove('arrive'); }, 1500);
    });
  }
  /* ---------- hero hidup: teks diketik berganti-ganti + foto miring mengikuti kursor ---------- */
  var tyTimer = null;
  function initTyping() {
    clearTimeout(tyTimer);
    var r = $('#hero .role'), el = r && $('.ty', r); if (!el) return;
    var words = String(r.getAttribute('data-words') || '').split('|').filter(Boolean); if (!words.length) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = words[0]; r.classList.add('still'); return; }
    var wi = 0, ci = 0, del = false;
    (function tick() {
      if (document.hidden) { tyTimer = setTimeout(tick, 600); return; }
      var w = words[wi];
      if (!del) { ci++; el.textContent = w.slice(0, ci); if (ci >= w.length) { if (words.length < 2) { r.classList.add('still'); return; } del = true; tyTimer = setTimeout(tick, 2200); return; } tyTimer = setTimeout(tick, 65 + Math.random() * 40); }
      else { ci--; el.textContent = w.slice(0, ci); if (ci <= 0) { del = false; wi = (wi + 1) % words.length; tyTimer = setTimeout(tick, 350); return; } tyTimer = setTimeout(tick, 28); }
    })();
  }
  function initTilt() {
    var w = $('.photo-w'); if (!w || !matchMedia('(hover: hover) and (min-width: 1024px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var f = $('.photo .pf', w), raf = 0;
    w.addEventListener('pointermove', function (e) {
      var b = w.getBoundingClientRect(), nx = (e.clientX - b.left) / b.width - .5, ny = (e.clientY - b.top) / b.height - .5;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { f.style.transform = 'rotateY(' + (nx * 12).toFixed(2) + 'deg) rotateX(' + (-ny * 10).toFixed(2) + 'deg)'; });
    });
    w.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); f.style.transform = ''; });
  }
  function initSk() {
    var el = document.querySelector('.skg.pre'); if (!el) return;
    var go = function () { el.classList.remove('pre'); };
    if (!('IntersectionObserver' in window)) return go();
    var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { go(); io.disconnect(); } }, { threshold: .15 });
    io.observe(el);
  }
  /* ---- Proyek: satu unggulan besar + kartu ringkas, gambar dalam bingkai perangkat, jendela detail ---- */
  var projList = [];
  function pjTags(p) { return String(p.tag || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); }
  function pjShot(p, w, alt) {
    var im = MP.img(p.gambar, w);
    return '<div class="dev"><div class="dbar" aria-hidden="true"><i></i><i></i><i></i></div><div class="dsc">' +
      (im ? '<img src="' + esc(im) + '" alt="' + esc(alt || p.judul) + '" loading="lazy" decoding="async">' : '<span class="dph">' + ic('layers', 44) + '</span>') + '</div></div>';
  }
  function pjCard(p, i, big) {
    var x = t(), tags = pjTags(p), demo = MP.safeUrl(p.demo), kode = MP.safeUrl(p.kode);
    return '<article class="pc' + (big ? ' big' : '') + '" tabindex="0" role="button" data-act="projopen" data-i="' + i + '" aria-label="' + esc(p.judul) + ' — ' + esc(x.pj.detail) + '">' +
      '<div class="im">' + pjShot(p, big ? 1400 : 900) + '</div><div class="bd"><div class="chips">' +
      (p.kategori ? '<span class="cat">' + esc(p.kategori) + '</span>' : '') + (p.unggulan === 'ya' ? '<span class="feat">' + esc(x.feat) + '</span>' : '') + (p.tahun ? '<span class="yr2">' + esc(p.tahun) + '</span>' : '') + '</div>' +
      '<h3>' + esc(p.judul) + '</h3>' + (p.deskripsi ? '<p class="ds">' + esc(String(p.deskripsi).split(/\r?\n/)[0].replace(/^\s*[-•]\s*/, '')) + '</p>' : '') +
      (p.dampak ? '<div class="imp"><span class="ico">' + ic('target', 16) + '</span><div><small>' + esc(x.pj.impact) + '</small><b>' + esc(p.dampak) + '</b></div></div>' : '') +
      (tags.length ? '<div class="tags">' + tags.slice(0, big ? 8 : 4).map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') + (!big && tags.length > 4 ? '<span class="tag">+' + (tags.length - 4) + '</span>' : '') + '</div>' : '') +
      '<footer><span class="more">' + esc(x.pj.detail) + ic('right', 16) + '</span>' +
      ((demo || kode) ? '<span class="lk no-print">' + (demo ? '<a href="' + esc(demo) + '" target="_blank" rel="noopener" aria-label="' + esc(x.demo) + '" title="' + esc(x.demo) + '">' + ic('link', 16) + '</a>' : '') + (kode ? '<a href="' + esc(kode) + '" target="_blank" rel="noopener" aria-label="' + esc(x.code) + '" title="' + esc(x.code) + '">' + ic('code', 16) + '</a>' : '') + '</span>' : '') + '</footer></div></article>';
  }
  function sProj(d, cls) {
    var all = d.proyek, fi = -1;
    all.forEach(function (p, i) { if (fi < 0 && p.unggulan === 'ya') fi = i; });
    if (fi < 0 && all.length > 2) fi = 0;                                           // tanpa penanda: proyek pertama jadi besar
    projList = all.slice(); var order = [];
    if (fi >= 0) order.push(fi); all.forEach(function (p, i) { if (i !== fi) order.push(i); });
    var rest = all.length - (fi >= 0 ? 1 : 0), cols = (rest % 3 === 0 || rest === 5) ? 3 : 2;
    return '<section id="projects" class="s ' + cls + '"><div class="wrap">' + heading('projects', true) + '<div class="proj c' + cols + '">' +
      order.map(function (i, n) { return pjCard(all[i], i, fi >= 0 && n === 0); }).join('') + '</div></div></section>';
  }
  var pjOpen = -1, pjLast = null;
  function pjModalHtml(i) {
    var p = projList[i], x = t(), tags = pjTags(p), demo = MP.safeUrl(p.demo), kode = MP.safeUrl(p.kode), im = MP.img(p.gambar, 1800);
    return '<div class="pjw" role="dialog" aria-modal="true" aria-label="' + esc(p.judul) + '"><div class="pjb" data-act="projclose"></div><div class="pjd">' +
      '<button class="pjx" type="button" data-act="projclose" aria-label="' + esc(x.pj.close) + '">' + ic('x', 20) + '</button>' +
      (projList.length > 1 ? '<button class="pjn pjp" type="button" data-act="projprev" aria-label="' + esc(x.pj.prev) + '">' + ic('left', 20) + '</button><button class="pjn pjq" type="button" data-act="projnext" aria-label="' + esc(x.pj.next) + '">' + ic('right', 20) + '</button>' : '') +
      '<div class="pjm">' + (im ? '<div class="pjz" data-act="projzoom" title="' + esc(x.pj.zoom) + '"><img src="' + esc(im) + '" alt="' + esc(p.judul) + '"></div><p class="pjh">' + esc(x.pj.zoom) + '</p>' : pjShot(p, 900)) + '</div>' +
      '<div class="pjt"><div class="chips">' + (p.kategori ? '<span class="cat">' + esc(p.kategori) + '</span>' : '') + (p.unggulan === 'ya' ? '<span class="feat">' + esc(x.feat) + '</span>' : '') + (p.tahun ? '<span class="yr2">' + esc(p.tahun) + '</span>' : '') + '</div>' +
      '<h3>' + esc(p.judul) + '</h3>' +
      (p.peran ? '<div class="pjr"><small>' + esc(x.pj.role) + '</small><b>' + esc(p.peran) + '</b></div>' : '') +
      (p.dampak ? '<div class="imp"><span class="ico">' + ic('target', 18) + '</span><div><small>' + esc(x.pj.impact) + '</small><b>' + esc(p.dampak) + '</b></div></div>' : '') +
      (p.deskripsi ? '<h4>' + esc(x.pj.about) + '</h4><div class="bx">' + rich(p.deskripsi) + '</div>' : '') +
      (tags.length ? '<h4>' + esc(x.pj.tech) + '</h4><div class="tags">' + tags.map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') + '</div>' : '') +
      ((demo || kode) ? '<div class="row pjl">' + (demo ? '<a class="btn btn-p btn-sm" href="' + esc(demo) + '" target="_blank" rel="noopener">' + ic('link', 16) + esc(x.demo) + '</a>' : '') + (kode ? '<a class="btn btn-s btn-sm" href="' + esc(kode) + '" target="_blank" rel="noopener">' + ic('code', 16) + esc(x.code) + '</a>' : '') + '</div>' : '') +
      '</div></div></div>';
  }
  function pjShow(i) {
    var n = projList.length; if (!n) return; i = ((i % n) + n) % n;
    var old = document.querySelector('.pjw'); if (old) old.remove();
    pjLast = pjLast || document.activeElement; pjOpen = i;
    document.body.insertAdjacentHTML('beforeend', pjModalHtml(i));
    document.documentElement.classList.add('pj-lock');
    var w = document.querySelector('.pjw'); requestAnimationFrame(function () { w.classList.add('in'); var c = w.querySelector('.pjx'); if (c) c.focus({ preventScroll: true }); });
  }
  function pjClose() {
    var w = document.querySelector('.pjw'); if (!w) return; pjOpen = -1;
    document.documentElement.classList.remove('pj-lock'); w.classList.remove('in');
    setTimeout(function () { w.remove(); }, 220);
    if (pjLast && pjLast.focus) pjLast.focus({ preventScroll: true }); pjLast = null;
  }
  document.addEventListener('keydown', function (e) {
    if (pjOpen < 0) return;
    if (e.key === 'Escape') pjClose(); else if (e.key === 'ArrowRight') pjShow(pjOpen + 1); else if (e.key === 'ArrowLeft') pjShow(pjOpen - 1);
    else if (e.key === 'Tab') { var w = document.querySelector('.pjw'), f = w && w.querySelectorAll('button, a[href]'); if (f && f.length) { var a0 = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a0) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a0.focus(); } } }
  });
  document.addEventListener('keydown', function (e) {                    // kartu bisa dibuka dengan Enter / Spasi
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('pc') && e.target.getAttribute('data-act') === 'projopen') { e.preventDefault(); pjShow(+e.target.getAttribute('data-i')); }
  });
  function sGallery(d, cls) {
    var g = d.galeri || [], x = t(), many = g.length > 1;
    return '<section id="gallery" class="s ' + cls + ' no-print-sec"><div class="wrap">' + heading('gallery') + '<div class="gal' + (many ? '' : ' one') + '" role="region" aria-roledescription="carousel" aria-label="' + esc(x.nav.gallery) + '">' +
      '<div class="gstage" tabindex="0">' + g.map(function (f, i) {
        var u = MP.img(f.gambar, 1000);
        return '<figure class="gs" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + g.length + '"><img src="' + esc(u) + '" alt="' + esc(f.keterangan || (x.nav.gallery + ' ' + (i + 1))) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" draggable="false">' +
          (f.keterangan ? '<figcaption>' + esc(f.keterangan) + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>' +
      (many ? '<button class="gnav gp" data-act="gprev" aria-label="Sebelumnya">' + ic('left', 20) + '</button><button class="gnav gn" data-act="gnext" aria-label="Berikutnya">' + ic('right', 20) + '</button>' +
        '<div class="gdots" role="tablist">' + g.map(function (f, i) { return '<button role="tab" data-act="gdot" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>'; }).join('') + '</div>' : '') +
      '</div></div></section>';
  }
  function sEdu(d, cls) {
    var one = d.pendidikan.length === 1;
    return '<section id="education" class="s ' + cls + '"><div class="wrap">' + heading('education') + '<div class="edus' + (one ? ' one' : '') + '">' +
      d.pendidikan.map(function (e) {
        var f = MP.img(e.foto, 1000);
        return '<article class="edu print-avoid"><div class="em' + (f ? '' : ' no') + '">' + (f ? '<img src="' + esc(f) + '" alt="' + esc(e.institusi) + '" loading="lazy" decoding="async">' : '<span class="cap">' + ic('cap', 56) + '</span>') +
          '<span class="yrb">' + esc(e.tahun) + '</span></div>' +
          '<div class="eb"><span class="ei">' + ic('cap', 18) + '</span><h3>' + esc(e.institusi) + '</h3>' + (e.jurusan ? '<p>' + esc(e.jurusan) + '</p>' : '') +
          (e.ipk ? '<div class="gpa"><small>' + esc(t().pr.gpa) + '</small><b>' + esc(e.ipk) + '</b></div>' : '') + '</div></article>';
      }).join('') + '</div></div></section>';
  }
  function sCert(d, cls) {
    return '<section id="certifications" class="s ' + cls + '"><div class="wrap">' + heading('certifications') + '<div class="certs">' +
      d.sertifikat.map(function (c) {
        var u = MP.safeUrl(c.tautan);
        return '<article class="cc"><div><div class="tp"><span class="ico-c">' + ic('award', 20) + '</span>' + (c.tahun ? '<span class="chip">' + esc(c.tahun) + '</span>' : '') + '</div><h3>' + esc(c.nama) + '</h3>' + (c.penerbit ? '<p>' + esc(c.penerbit) + '</p>' : '') + '</div>' +
          (u ? '<a class="cr" href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(t().cred) + ic('right', 16) + '</a>' : '') + '</article>';
      }).join('') + '</div></div></section>';
  }
  function sContact(d) {
    var p = d.profil, x = t(), li = MP.safeUrl(p.linkedin);
    return '<section id="contact" class="s"><div class="wrap"><div class="in">' + heading('contact') + '<p>' + esc(x.cta) + '</p><div class="row no-print" style="justify-content:center">' +
      (p.email ? '<a class="btn btn-p" href="mailto:' + esc(p.email) + '">' + ic('mail', 18) + esc(x.sendMail) + '</a>' : '') +
      (li ? '<a class="btn btn-s" href="' + esc(li) + '" target="_blank" rel="noopener">' + ic('link', 18) + esc(x.li) + '</a>' : '') + '</div>' + (p.email ? '<div class="em">' + esc(p.email) + '</div>' : '') + '</div></div></section>';
  }

  /* ---------- render utama ---------- */
  function render(d) {
    cur = d;
    var k = d.konfigurasi || {}, p = d.profil || {}, x;
    lang = k.bahasa === 'en' ? 'en' : 'id'; x = t();
    document.documentElement.lang = lang;
    var base = MP.theme.fromKonfigurasi(k);
    if (MP.theme.isValid(base)) { MP.ls.set('mp_theme', base); MP.theme.apply(MP.theme.variant(base, MP.ls.get('mp_variant'))); }

    var order = [['about', sAbout, true], ['gallery', sGallery, (d.galeri || []).length], ['experience', sExp, d.pengalaman.length], ['skills', sSkills, d.keahlian.length], ['projects', sProj, d.proyek.length], ['education', sEdu, d.pendidikan.length], ['certifications', sCert, d.sertifikat.length]];
    var present = order.filter(function (o) { return o[2]; });
    var body = sHero(d) + present.map(function (o, i) { return o[1](d, i % 2 === 0 ? 'alt' : ''); }).join('') + sContact(d);
    var navKeys = present.map(function (o) { return o[0]; }).concat(['contact']);
    var logo = k.logo_inisial || initials(p.nama), dark = MP.theme.isDark(MP.theme.variant(base || {}, MP.ls.get('mp_variant')) || {});
    var nav = '<header class="nav"><div class="wrap"><a class="brand" href="#hero" aria-label="' + esc(k.app_name || 'MyProfile') + '"><span class="logo">' + esc(logo) + '</span><span>' + esc(k.app_name || 'MyProfile') + '</span></a>' +
      '<nav class="links" aria-label="Menu utama">' + navKeys.map(function (n) { return '<a href="#' + n + '" data-n="' + n + '">' + esc(x.nav[n]) + '</a>'; }).join('') + '</nav>' +
      '<div class="nav-r"><button class="icon-btn" data-act="mode" aria-label="' + esc(x.mode) + '" title="' + esc(x.mode) + '">' + ic(dark ? 'sun' : 'moon', 18) + '</button>' +
      '<button class="btn btn-p btn-sm pill dl" data-act="dl">' + ic('download', 18) + esc(x.dl) + '</button>' +
      '<button class="icon-btn" id="menuBtn" aria-label="' + esc(x.menu) + '" aria-expanded="false" aria-controls="mm">' + ic('menu', 22) + '</button></div></div>' +
      '<div class="mm" id="mm">' + navKeys.map(function (n) { return '<a href="#' + n + '">' + esc(x.nav[n]) + '</a>'; }).join('') + '<button class="btn btn-p btn-full pill" data-act="dl">' + ic('download', 18) + esc(x.dl) + '</button></div></header>';
    var foot = '<footer class="ft"><div class="wrap"><div><b>' + esc(p.nama) + '</b><small>© ' + new Date().getFullYear() + ' ' + esc(k.app_name || 'MyProfile') + '. ' + esc(x.rights) + '</small></div>' +
      '<nav aria-label="Footer">' + navKeys.slice(0, 5).map(function (n) { return '<a href="#' + n + '">' + esc(x.nav[n]) + '</a>'; }).join('') + '</nav>' +
      '<div class="rt"><button class="lnk" data-act="privacy">' + esc(x.privacy) + '</button><a class="up" href="#hero" aria-label="' + esc(x.top) + '">' + ic('arrowup', 20) + '</a></div></div></footer>' +
      '<dialog class="dlg" id="pv" aria-labelledby="pvT"><h2 id="pvT">' + esc(x.privacy) + '</h2><p>' + esc(k.privacy_text || '') + '</p><button class="btn btn-p" data-act="closepv">' + esc(x.close) + '</button></dialog>';
    var app = $('#app'); app.innerHTML = nav + '<main id="main">' + body + '</main>' + foot; app.removeAttribute('aria-busy');
    meta(d); spy(); initGal(); initSk(); initMotion(); initTyping(); initTilt(); mountPrint(d);
  }

  function meta(d) {
    var k = d.konfigurasi, p = d.profil, title = k.page_title || (p.nama + ' — ' + p.jabatan), desc = k.meta_desc || p.ringkasan || '';
    document.title = title;
    [['meta[name=description]', desc], ['meta[property="og:title"]', title], ['meta[property="og:description"]', desc]].forEach(function (a) { var e = $(a[0]); if (e) e.setAttribute('content', a[1]); });
    var old = $('#ld'); if (old) old.remove();
    var s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'ld';
    s.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Person', name: p.nama, jobTitle: p.jabatan, description: desc, email: p.email ? 'mailto:' + p.email : undefined, address: p.lokasi || undefined,
      sameAs: [MP.safeUrl(p.linkedin), MP.safeUrl(p.github)].filter(Boolean) }).replace(/</g, '\\u003c');
    document.head.appendChild(s);
  }

  /* ---------- galeri: geser otomatis, jeda saat disentuh/diarahkan/tab tersembunyi/di luar layar ---------- */
  var galTimer = null, galIO = null, galCur = 0;
  /* Galeri 3D berputar: slide tengah menghadap depan, tetangganya miring ke belakang seperti kincir (coverflow) */
  function galSet(st, i) {
    var sl = st.children, n = sl.length; if (!n) return;
    galCur = ((i % n) + n) % n;
    Array.prototype.forEach.call(sl, function (el, k) {
      var o = k - galCur; if (o > n / 2) o -= n; else if (o < -n / 2) o += n;
      var a = Math.abs(o);
      el.style.setProperty('--o', o); el.style.setProperty('--a', Math.min(a, 3));
      el.style.zIndex = 10 - Math.min(a, 9); el.classList.toggle('act', o === 0); el.classList.toggle('hid', a > 2);
      el.setAttribute('aria-hidden', o === 0 ? 'false' : 'true');
    });
    MP.$$('.gdots button', st.parentNode).forEach(function (b, k) { b.classList.toggle('on', k === galCur); b.setAttribute('aria-selected', k === galCur); });
  }
  function galStep(st, dir) { if (st && st.children.length > 1) galSet(st, galCur + dir); }
  function initGal() {
    clearInterval(galTimer); if (galIO) galIO.disconnect();
    var st = $('.gstage'); if (!st) return;
    var pause = false, visible = true, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, host = st.parentNode;
    if (getComputedStyle(st).perspective === 'none') {                 // CSS lama masih tersimpan di browser: tampil sebagai baris geser, bukan tumpukan
      st.style.cssText = 'display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory';
      Array.prototype.forEach.call(st.children, function (el) { el.style.cssText = 'flex:0 0 85%;scroll-snap-align:start;margin:0'; var im = el.querySelector('img'); if (im) im.style.cssText = 'width:100%;border-radius:12px;display:block'; });
      return;
    }
    galSet(st, 0);
    ['mouseenter', 'focusin'].forEach(function (ev) { host.addEventListener(ev, function () { pause = true; }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { host.addEventListener(ev, function () { pause = false; }); });
    st.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); galStep(st, 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); galStep(st, -1); } });
    st.addEventListener('click', function (e) {                        // klik foto samping = putar ke foto itu
      var f = e.target.closest && e.target.closest('.gs'); if (!f || f.classList.contains('act') || f.classList.contains('hid')) return;
      galSet(st, Array.prototype.indexOf.call(st.children, f));
    });
    var x0 = null;                                                     // geser jari / mouse
    st.addEventListener('pointerdown', function (e) { x0 = e.clientX; pause = true; });
    st.addEventListener('pointerup', function (e) { if (x0 !== null && Math.abs(e.clientX - x0) > 40) galStep(st, e.clientX < x0 ? 1 : -1); x0 = null; setTimeout(function () { pause = false; }, 3500); });
    st.addEventListener('pointercancel', function () { x0 = null; });
    if ('IntersectionObserver' in window) { galIO = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: .25 }); galIO.observe(st); }
    if (!reduce && st.children.length > 1) galTimer = setInterval(function () { if (!pause && visible && !document.hidden) galStep(st, 1); }, 4200);
  }

  var io = null;
  function spy() {
    if (io) io.disconnect();
    if (!('IntersectionObserver' in window)) return;
    io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) MP.$$('.links a').forEach(function (a) { a.classList.toggle('on', a.getAttribute('data-n') === e.target.id); }); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    MP.$$('main section').forEach(function (s) { io.observe(s); });
  }

  /* ---------- interaksi (delegasi: satu pendengar, tetap berlaku setelah render ulang) ---------- */
  var tt;
  function toast(m) { var e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(function () { e.classList.remove('on'); }, 2400); }
  /* ---------- CV cetak: tata letak A4 khusus (hanya tampil saat dicetak / disimpan sebagai PDF) ---------- */
  function cvModern(d) {
    var p = d.profil, x = t().pr;
    var px = Math.min(100, Math.max(0, parseInt(p.foto_x, 10))), py = Math.min(100, Math.max(0, parseInt(p.foto_y, 10)));
    if (isNaN(px)) px = 50; if (isNaN(py)) py = 20;
    var foto = MP.img(p.foto_url, 500);
    var bersih = function (u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); };
    var kon = [['@', p.email], ['☎', p.telepon], ['⌖', p.lokasi], ['in', bersih(p.linkedin)], ['</>', bersih(p.github)]].filter(function (k) { return k[1]; })
      .map(function (k) { return '<li><i>' + esc(k[0]) + '</i><span>' + esc(k[1]) + '</span></li>'; }).join('');
    var ring = p.ringkasan || String(p.tentang || '').split(/\n\s*\n/)[0] || '';
    var side = function (h, body) { return body ? '<section class="cvb"><h2>' + esc(h) + '</h2>' + body + '</section>' : ''; };
    var main = function (h, body) { return body ? '<section class="cvs"><h2>' + esc(h) + '</h2>' + body + '</section>' : ''; };
    var exp = d.pengalaman.map(function (e) {
      return '<article class="cve"><div class="cvh"><b>' + esc(e.posisi) + '</b><time>' + esc(periode(e.mulai, e.selesai)) + '</time></div><div class="cvo">' + esc(e.perusahaan) + '</div>' + rich(e.deskripsi) + '</article>';
    }).join('');
    var pj = d.proyek.map(function (r) {
      return '<article class="cve"><div class="cvh"><b>' + esc(r.judul) + '</b><time>' + esc(r.tahun) + '</time></div>' + (r.tag ? '<div class="cvo">' + esc(r.tag) + '</div>' : '') + (r.deskripsi ? '<p>' + esc(r.deskripsi) + '</p>' : '') + '</article>';
    }).join('');
    var edu = d.pendidikan.map(function (e) {
      return '<div class="cvq"><b>' + esc(e.institusi) + '</b>' + (e.jurusan ? '<span>' + esc(e.jurusan) + '</span>' : '') + '<small>' + esc(e.tahun) + (e.ipk ? ' · ' + esc(x.gpa) + ' ' + esc(e.ipk) : '') + '</small></div>';
    }).join('');
    var sk = d.keahlian.length ? '<ul class="cvsk">' + d.keahlian.map(function (k) { return '<li>' + esc(k.nama) + '</li>'; }).join('') + '</ul>' : '';
    var ce = d.sertifikat.map(function (c) {
      return '<div class="cvq"><b>' + esc(c.nama) + '</b>' + (c.penerbit ? '<span>' + esc(c.penerbit) + '</span>' : '') + (c.tahun ? '<small>' + esc(c.tahun) + '</small>' : '') + '</div>';
    }).join('');
    var sp = '<tr><td><div class="cvsp"></div></td></tr>';
    return '<div id="cvprint" class="t-modern" aria-hidden="true"><div class="cvbg"></div><table class="cvt"><thead>' + sp + '</thead><tfoot>' + sp + '</tfoot><tbody><tr><td><div class="cvx">' +
      '<aside class="cvside">' + (foto ? '<img class="cvph" src="' + esc(foto) + '" alt="" style="object-position:' + px + '% ' + py + '%">' : '') +
      side(x.contact, kon ? '<ul class="cvk">' + kon + '</ul>' : '') + side(x.skills, sk) + side(x.edu, edu) + side(x.cert, ce) + '</aside>' +
      '<div class="cvmain"><header class="cvhd"><h1>' + esc(p.nama) + '</h1><p class="cvjob">' + esc(p.jabatan) + '</p></header>' +
      main(x.sum, ring ? '<p class="cvsum">' + esc(ring) + '</p>' : '') + main(x.exp, exp) + main(x.proj, pj) + '</div>' +
      '</div></td></tr></tbody></table></div>';
  }
  /* data bersama untuk model Klasik & Kreatif */
  function cvBase(d) {
    var p = d.profil, x = t().pr;
    var bersih = function (u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); };
    var ring = p.ringkasan || String(p.tentang || '').split(/\n\s*\n/)[0] || '';
    var kontak = [p.email, p.telepon, p.lokasi, bersih(p.linkedin), bersih(p.github)].filter(Boolean);
    var px = Math.min(100, Math.max(0, parseInt(p.foto_x, 10))), py = Math.min(100, Math.max(0, parseInt(p.foto_y, 10)));
    if (isNaN(px)) px = 50; if (isNaN(py)) py = 20;
    var thn = d.pengalaman.map(function (e) { return parseInt(String(e.mulai || '').slice(0, 4), 10); }).filter(function (n) { return n > 1950; });
    var yrs = thn.length ? Math.max(1, new Date().getFullYear() - Math.min.apply(null, thn)) : 0;
    return { p: p, x: x, ring: ring, kontak: kontak, foto: MP.img(p.foto_url, 500), pos: px + '% ' + py + '%', yrs: yrs };
  }
  var cvSp = '<tr><td><div class="cvsp"></div></td></tr>';
  function cvWrap(cls, inner) { return '<div id="cvprint" class="' + cls + '" aria-hidden="true"><table class="cvt"><thead>' + cvSp + '</thead><tfoot>' + cvSp + '</tfoot><tbody><tr><td>' + inner + '</td></tr></tbody></table></div>'; }

  /* Model KLASIK: satu kolom, tanpa hiasan, mudah dibaca HRD dan sistem ATS */
  function cvKlasik(d) {
    var b = cvBase(d), p = b.p, x = b.x;
    var sec = function (h, body) { return body ? '<section class="kls"><h2>' + esc(h) + '</h2>' + body + '</section>' : ''; };
    var exp = d.pengalaman.map(function (e) {
      return '<article class="kle"><div class="klh"><span><b>' + esc(e.posisi) + '</b>, ' + esc(e.perusahaan) + '</span><time>' + esc(periode(e.mulai, e.selesai)) + '</time></div>' + rich(e.deskripsi) + '</article>';
    }).join('');
    var edu = d.pendidikan.map(function (e) {
      return '<article class="kle"><div class="klh"><span><b>' + esc(e.institusi) + '</b>' + (e.jurusan ? ', ' + esc(e.jurusan) : '') + (e.ipk ? ' — ' + esc(x.gpa) + ' ' + esc(e.ipk) : '') + '</span><time>' + esc(e.tahun) + '</time></div></article>';
    }).join('');
    var sk = grupSkill(d.keahlian).map(function (g) { return '<p class="klsk">' + (g.n ? '<b>' + esc(g.n) + ': </b>' : '') + g.items.map(function (k) { return esc(k.nama); }).join('  •  ') + '</p>'; }).join('');
    var ce = d.sertifikat.map(function (c) { return '<li><b>' + esc(c.nama) + '</b>' + (c.penerbit ? ', ' + esc(c.penerbit) : '') + (c.tahun ? ' (' + esc(c.tahun) + ')' : '') + '</li>'; }).join('');
    var pj = d.proyek.map(function (r) { return '<article class="kle"><div class="klh"><span><b>' + esc(r.judul) + '</b>' + (r.tag ? ' — ' + esc(r.tag) : '') + '</span><time>' + esc(r.tahun) + '</time></div>' + (r.deskripsi ? '<p>' + esc(r.deskripsi) + '</p>' : '') + '</article>'; }).join('');
    return cvWrap('t-klasik', '<div class="klx"><header class="klhd"><h1>' + esc(p.nama) + '</h1><p class="kljob">' + esc(p.jabatan) + '</p><p class="klct">' + b.kontak.map(esc).join('  |  ') + '</p></header>' +
      sec(x.sum, b.ring ? '<p class="klsum">' + esc(b.ring) + '</p>' : '') + sec(x.exp, exp) + sec(x.edu, edu) + sec(x.skills, sk) + sec(x.cert, ce ? '<ul class="klce">' + ce + '</ul>' : '') + sec(x.proj, pj) + '</div>');
  }

  /* Model KREATIF: pita judul penuh, foto bulat, angka sorotan, bar keahlian, garis waktu */
  function cvKreatif(d) {
    var b = cvBase(d), p = b.p, x = b.x;
    var sec = function (h, body) { return body ? '<section class="krs"><h2><i></i>' + esc(h) + '</h2>' + body + '</section>' : ''; };
    var stat = function (n, l) { return '<div><b>' + esc(n) + '</b><span>' + esc(l) + '</span></div>'; };
    var stats = '<div class="krst">' + (b.yrs ? stat(b.yrs + '+', x.yrs) : '') + stat(d.pengalaman.length, x.pos) + (d.proyek.length ? stat(d.proyek.length, x.prj) : '') + (d.sertifikat.length ? stat(d.sertifikat.length, x.crt) : '') + '</div>';
    var exp = d.pengalaman.map(function (e) {
      return '<article class="kre"><div class="krh"><b>' + esc(e.posisi) + '</b><time>' + esc(periode(e.mulai, e.selesai)) + '</time></div><div class="kro">' + esc(e.perusahaan) + '</div>' + rich(e.deskripsi) + '</article>';
    }).join('');
    var sk = d.keahlian.length ? '<ul class="krsk">' + d.keahlian.map(function (k) {
      var lv = Math.min(5, Math.max(0, parseInt(k.level, 10) || 3)), dots = '';
      for (var i = 1; i <= 5; i++) dots += '<u class="' + (i <= lv ? 'on' : '') + '"></u>';
      return '<li><span>' + esc(k.nama) + '</span><em>' + dots + '</em></li>';
    }).join('') + '</ul>' : '';
    var edu = d.pendidikan.map(function (e) { return '<div class="krq"><b>' + esc(e.institusi) + '</b>' + (e.jurusan ? '<span>' + esc(e.jurusan) + '</span>' : '') + '<small>' + esc(e.tahun) + (e.ipk ? ' · ' + esc(x.gpa) + ' ' + esc(e.ipk) : '') + '</small></div>'; }).join('');
    var ce = d.sertifikat.map(function (c) { return '<div class="krq"><b>' + esc(c.nama) + '</b><span>' + esc(c.penerbit || '') + (c.tahun ? (c.penerbit ? ' · ' : '') + esc(c.tahun) : '') + '</span></div>'; }).join('');
    var pj = d.proyek.map(function (r) { return '<div class="krq"><b>' + esc(r.judul) + (r.tahun ? ' <small>' + esc(r.tahun) + '</small>' : '') + '</b>' + (r.tag ? '<span class="krtag">' + esc(r.tag) + '</span>' : '') + (r.deskripsi ? '<span>' + esc(r.deskripsi) + '</span>' : '') + '</div>'; }).join('');
    var ini = String(p.nama || '?').trim().charAt(0).toUpperCase();
    return cvWrap('t-kreatif', '<header class="krhd"><div class="krid"><h1>' + esc(p.nama) + '</h1><p class="krjob">' + esc(p.jabatan) + '</p><ul class="krct">' + b.kontak.map(function (k) { return '<li>' + esc(k) + '</li>'; }).join('') + '</ul></div>' +
      (b.foto ? '<img class="krph" src="' + esc(b.foto) + '" alt="" style="object-position:' + b.pos + '">' : '<div class="krph krin">' + esc(ini) + '</div>') + '</header>' +
      '<div class="krbd">' + stats + sec(x.sum, b.ring ? '<p class="krsum">' + esc(b.ring) + '</p>' : '') + sec(x.exp, exp) +
      '<div class="krgrid"><div>' + sec(x.skills, sk) + sec(x.edu, edu) + '</div><div>' + sec(x.cert, ce) + sec(x.proj, pj) + '</div></div></div>');
  }
  function cvPrint(d) {
    var m = String((d.profil || {}).cv_template || '').toLowerCase();
    return m === 'klasik' ? cvKlasik(d) : m === 'kreatif' ? cvKreatif(d) : cvModern(d);
  }
  function mountPrint(d) { var o = document.getElementById('cvprint'); if (o) o.remove(); document.body.insertAdjacentHTML('beforeend', cvPrint(d)); }
  var judulAsli = document.title;
  window.addEventListener('beforeprint', function () { judulAsli = document.title; if (cur) document.title = 'CV - ' + cur.profil.nama; });   // nama berkas PDF yang disarankan browser
  window.addEventListener('afterprint', function () { document.title = judulAsli; });
  function download() {
    var u = MP.safeUrl(cur && cur.konfigurasi.pdf_url);
    MP.track('download');
    if (u) {
      var a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.download = (cur.konfigurasi.pdf_nama || 'CV') + '.pdf';
      document.body.appendChild(a); a.click(); a.remove(); toast(t().dlOk);
    } else { toast(t().print); setTimeout(function () { window.print(); }, 350); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'), mb = e.target.closest('#menuBtn'), a = e.target.closest('.mm a');
    if (mb) { var m = $('#mm'), o = m.classList.toggle('open'); mb.setAttribute('aria-expanded', o); return; }
    if (a) { $('#mm').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded', 'false'); }
    if (!b) return;
    var act = b.getAttribute('data-act');
    if (act === 'dl') download();
    else if (act === 'projopen') { if (e.target.closest && e.target.closest('.lk a')) return; pjLast = document.activeElement; pjShow(+b.getAttribute('data-i')); }
    else if (act === 'projclose') pjClose();
    else if (act === 'projprev') pjShow(pjOpen - 1);
    else if (act === 'projnext') pjShow(pjOpen + 1);
    else if (act === 'projzoom') { b.classList.toggle('full'); var hh = document.querySelector('.pjh'); if (hh) hh.textContent = b.classList.contains('full') ? t().pj.fit : t().pj.zoom; }
    else if (act === 'xtab') {
      var box = b.closest('.xi'), ix = +b.getAttribute('data-i');
      MP.$$('.xtab', box).forEach(function (el, k) { el.classList.toggle('on', k === ix); el.setAttribute('aria-selected', k === ix); });
      MP.$$('.xpan', box).forEach(function (el, k) { el.classList.toggle('on', k === ix); });
      if (matchMedia('(max-width: 859px)').matches) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    }
    else if (act === 'xacc') {
      var it = b.closest('.xai'), was = it.classList.contains('open');
      MP.$$('.xai.open', it.parentNode).forEach(function (o) { o.classList.remove('open'); MP.$('.xah', o).setAttribute('aria-expanded', 'false'); });
      if (!was) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    }
    else if (act === 'xmore') {
      var rl = b.closest('.xrole'), open2 = b.getAttribute('aria-expanded') !== 'true';
      MP.$$('.xm', rl).forEach(function (li) { li.hidden = !open2; });
      b.setAttribute('aria-expanded', open2); b.classList.toggle('open', open2);
      b.innerHTML = esc(open2 ? t().readLess : t().xmore.replace('{n}', b.getAttribute('data-n'))) + ic(open2 ? 'up' : 'down', 15);
    }
    else if (act === 'aboutmore') {
      var mo = $('#aboutMore'), open = mo.hidden; mo.hidden = !open; b.setAttribute('aria-expanded', open);
      b.innerHTML = esc(open ? t().readLess : t().readMore) + ic(open ? 'up' : 'down', 16);
    }
    else if (act === 'gprev' || act === 'gnext') galStep($('.gstage'), act === 'gnext' ? 1 : -1);
    else if (act === 'gdot') galSet($('.gstage'), +b.getAttribute('data-i'));
    else if (act === 'privacy') { var d = $('#pv'); d.showModal ? d.showModal() : d.setAttribute('open', ''); }
    else if (act === 'closepv') $('#pv').close();
    else if (act === 'mode') {
      var base = MP.theme.fromKonfigurasi(cur.konfigurasi), now = MP.theme.variant(base, MP.ls.get('mp_variant'));
      MP.ls.set('mp_variant', MP.theme.isDark(now) ? 'light' : 'dark'); render(cur);
    }
  });

  /* ---------- statistik: 1 kunjungan per sesi tab; pemilik tidak dihitung ---------- */
  function hitung() {
    try { if (sessionStorage.getItem('mp_v') || localStorage.getItem('mp_owner') || /[?&]preview/.test(location.search)) return; sessionStorage.setItem('mp_v', '1'); } catch (e) { }
    MP.track('visit');
  }

  /* ---------- boot: cache dulu (0 ms), lalu validasi ke server ---------- */
  function showErr(msg) {
    $('#app').innerHTML = '<div class="err"><h1>' + esc(t().errT) + '</h1><p>' + esc(msg) + '</p><button class="btn btn-p" onclick="location.reload()">' + esc(t().retry) + '</button></div>'; $('#app').removeAttribute('aria-busy');
  }
  function boot() {
    var c = MP.ls.get('mp_pub');
    if (c && c.data) { try { render(c.data); } catch (e) { MP.ls.del('mp_pub'); c = null; } }
    if (!MP.configured) { if (!c) showErr(T.id.cfg); return; }
    (window.__pub || MP.get({ action: 'getPublic', v: c ? c.sig : '' })).then(function (r) {
      if (!r.success) throw new Error(r.message);
      if (!r.notModified && r.data) { MP.ls.set('mp_pub', { sig: r.sig, data: r.data }); render(r.data); }
      else if (!cur && c) render(c.data);
      hitung();
    }).catch(function (e) { if (!cur) showErr(e.message); });
  }
  initProgress(); initClickFx();
  boot();
})();
