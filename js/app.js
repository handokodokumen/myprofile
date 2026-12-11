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
      hi: 'Halo, saya ', avail: 'Terbuka untuk Peluang', viewProj: 'Lihat Proyek', contactMe: 'Hubungi Saya', dl: 'Unduh CV', moreAbout: 'Lihat Pengalaman', readMore: 'Baca selengkapnya', readLess: 'Tampilkan lebih sedikit', glance: 'Informasi Singkat',
      info: { nama: 'Nama', email: 'Email', lokasi: 'Lokasi', telepon: 'Telepon', pendidikan: 'Pendidikan', ipk: 'IPK / Nilai' },
      demo: 'Live Demo', code: 'Lihat Kode', feat: 'Unggulan', now: 'Sekarang', cred: 'Lihat Kredensial',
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
      hi: "Hi, I'm ", avail: 'Available for Opportunities', viewProj: 'View My Projects', contactMe: 'Contact Me', dl: 'Download CV', moreAbout: 'My Experience', readMore: 'Read more', readLess: 'Show less', glance: 'At a Glance',
      info: { nama: 'Name', email: 'Email', lokasi: 'Location', telepon: 'Phone', pendidikan: 'Education', ipk: 'GPA / Score' },
      demo: 'Live Demo', code: 'View Code', feat: 'Featured', now: 'Present', cred: 'View Credential',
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
      '<div><h1>' + esc(x.hi) + '<span class="hl">' + esc(p.nama) + '</span></h1><p class="role">' + esc(p.jabatan) + '</p></div>' +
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
  function sExp(d, cls) {
    return '<section id="experience" class="s ' + cls + '"><div class="wrap">' + heading('experience') + '<div class="tl">' +
      d.pengalaman.map(function (e) { return '<div class="ti print-avoid"><div class="yr">' + esc(periode(e.mulai, e.selesai)) + '</div><div class="bx"><h3>' + esc(e.posisi) + '</h3><p style="color:var(--text);font-weight:500">' + esc(e.perusahaan) + '</p>' + rich(e.deskripsi) + '</div></div>'; }).join('') + '</div></div></section>';
  }
  function sSkills(d, cls) {
    return '<section id="skills" class="s ' + cls + '"><div class="wrap">' + heading('skills', true, true) + '<div class="skills">' +
      d.keahlian.map(function (k) { return '<div class="sk"><div class="t">' + ic(k.ikon || 'code', 28) + '</div><span>' + esc(k.nama) + '</span><div class="bar" role="img" aria-label="' + esc(k.nama) + ' ' + (Number(k.level) || 3) + '/5"><i style="width:' + (Math.min(5, Math.max(1, Number(k.level) || 3)) * 20) + '%"></i></div></div>'; }).join('') + '</div></div></section>';
  }
  function sProj(d, cls) {
    var x = t();
    return '<section id="projects" class="s ' + cls + '"><div class="wrap">' + heading('projects', true) + '<div class="proj">' +
      d.proyek.map(function (p) {
        var im = MP.img(p.gambar, 800), demo = MP.safeUrl(p.demo), kode = MP.safeUrl(p.kode), tags = String(p.tag || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
        return '<article class="pc"><div class="im">' + (im ? '<img src="' + esc(im) + '" alt="' + esc(p.judul) + '" width="800" height="450" loading="lazy" decoding="async">' : ic('layers', 44)) + '</div><div class="bd"><header><h3>' + esc(p.judul) + '</h3>' +
          (p.unggulan === 'ya' ? '<span class="feat">' + esc(x.feat) + '</span>' : '') + '</header>' + (p.deskripsi ? '<p>' + esc(p.deskripsi) + '</p>' : '') +
          (tags.length ? '<div class="tags">' + tags.map(function (g) { return '<span class="tag">' + esc(g) + '</span>'; }).join('') + '</div>' : '') +
          ((demo || kode) ? '<footer>' + (demo ? '<a class="btn btn-p btn-sm" href="' + esc(demo) + '" target="_blank" rel="noopener">' + ic('link', 16) + esc(x.demo) + '</a>' : '') + (kode ? '<a class="btn btn-s btn-sm" href="' + esc(kode) + '" target="_blank" rel="noopener">' + ic('code', 16) + esc(x.code) + '</a>' : '') + '</footer>' : '') +
          '</div></article>';
      }).join('') + '</div></div></section>';
  }
  function sGallery(d, cls) {
    var g = d.galeri || [], x = t(), many = g.length > 1;
    return '<section id="gallery" class="s ' + cls + ' no-print-sec"><div class="wrap">' + heading('gallery') + '<div class="gal" role="region" aria-roledescription="carousel" aria-label="' + esc(x.nav.gallery) + '">' +
      '<div class="gtrack" tabindex="0">' + g.map(function (f, i) {
        var u = MP.img(f.gambar, 1000);
        return '<figure class="gs" role="group" aria-roledescription="slide" aria-label="' + (i + 1) + ' / ' + g.length + '"><img src="' + esc(u) + '" alt="' + esc(f.keterangan || (x.nav.gallery + ' ' + (i + 1))) + '" loading="' + (i < 2 ? 'eager' : 'lazy') + '" decoding="async" draggable="false">' +
          (f.keterangan ? '<figcaption>' + esc(f.keterangan) + '</figcaption>' : '') + '</figure>';
      }).join('') + '</div>' +
      (many ? '<button class="gnav gp" data-act="gprev" aria-label="Sebelumnya">' + ic('left', 20) + '</button><button class="gnav gn" data-act="gnext" aria-label="Berikutnya">' + ic('right', 20) + '</button>' +
        '<div class="gdots" role="tablist">' + g.map(function (f, i) { return '<button role="tab" data-act="gdot" data-i="' + i + '" aria-label="' + (i + 1) + '"></button>'; }).join('') + '</div>' : '') +
      '</div></div></section>';
  }
  function sEdu(d, cls) {
    return '<section id="education" class="s ' + cls + '"><div class="wrap">' + heading('education') + '<div class="tl">' +
      d.pendidikan.map(function (e) { return '<div class="ti"><div class="yr">' + esc(e.tahun) + '</div><div class="bx"><div class="cd"><div><h3>' + esc(e.institusi) + '</h3>' + (e.jurusan ? '<p>' + esc(e.jurusan) + '</p>' : '') + '</div>' + (e.ipk ? '<span class="chip">' + esc(e.ipk) + '</span>' : '') + '</div></div></div>'; }).join('') + '</div></div></section>';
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
    meta(d); spy(); initGal();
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
  var galTimer = null, galIO = null;
  function galStep(tr, dir) {
    var sl = tr.children, n = sl.length; if (n < 2) return;
    var w = sl[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(tr).columnGap) || 0), cur = Math.round(tr.scrollLeft / w), nx = cur + dir;
    var max = Math.round((tr.scrollWidth - tr.clientWidth) / w);
    if (nx > max) nx = 0; else if (nx < 0) nx = max;
    tr.scrollTo({ left: nx * w, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function galDots(tr) {
    var dots = MP.$$('.gdots button', tr.parentNode), sl = tr.children; if (!dots.length) return;
    var w = sl[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(tr).columnGap) || 0), i = Math.min(Math.round(tr.scrollLeft / w), dots.length - 1);
    dots.forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
  }
  function initGal() {
    clearInterval(galTimer); if (galIO) galIO.disconnect();
    var tr = $('.gtrack'); if (!tr) return;
    var pause = false, visible = true, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    tr.addEventListener('scroll', function () { galDots(tr); }, { passive: true });
    ['mouseenter', 'focusin', 'touchstart'].forEach(function (ev) { tr.parentNode.addEventListener(ev, function () { pause = true; }, { passive: true }); });
    ['mouseleave', 'focusout'].forEach(function (ev) { tr.parentNode.addEventListener(ev, function () { pause = false; }); });
    tr.parentNode.addEventListener('touchend', function () { setTimeout(function () { pause = false; }, 4000); }, { passive: true });
    tr.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); galStep(tr, 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); galStep(tr, -1); } });
    if ('IntersectionObserver' in window) { galIO = new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: .25 }); galIO.observe(tr); }
    var cek = function () { tr.parentNode.classList.toggle('static', tr.scrollWidth <= tr.clientWidth + 2); };
    cek(); addEventListener('resize', cek); galDots(tr);
    if (!reduce && tr.children.length > 1) galTimer = setInterval(function () { if (!pause && visible && !document.hidden) galStep(tr, 1); }, 4500);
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
    else if (act === 'aboutmore') {
      var mo = $('#aboutMore'), open = mo.hidden; mo.hidden = !open; b.setAttribute('aria-expanded', open);
      b.innerHTML = esc(open ? t().readLess : t().readMore) + ic(open ? 'up' : 'down', 16);
    }
    else if (act === 'gprev' || act === 'gnext') galStep($('.gtrack'), act === 'gnext' ? 1 : -1);
    else if (act === 'gdot') { var tr = $('.gtrack'), w = tr.children[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(tr).columnGap) || 0); tr.scrollTo({ left: (+b.getAttribute('data-i')) * w, behavior: 'smooth' }); }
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
  boot();
})();
