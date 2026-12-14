/* ALLEN HSU 研究站 · 前端互動 */
(function () {
  'use strict';
  var MU = 398600.4418, RE = 6371, C = 299792.458, WE = 7.2921159e-5;
  var D2R = Math.PI / 180, TAU = Math.PI * 2;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(n, d) { return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function setupCanvas(c, h) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = c.clientWidth, hh = h || c.clientHeight;
    c.width = Math.round(w * dpr); c.height = Math.round(hh * dpr);
    var ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx: ctx, w: w, h: hh };
  }

  /* ---------- 選單 ---------- */
  var btn = $('#menu-btn');
  if (btn) {
    btn.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    $$('#nav a').forEach(function (a) { a.addEventListener('click', function () { document.body.classList.remove('menu-open'); }); });
  }

  /* ---------- 台灣時間時鐘（UTC+8） ---------- */
  var utc = $('#utc');
  function tickClock() {
    if (!utc) return;
    var d = new Date(Date.now() + 8 * 3600000);
    utc.textContent = '台灣 ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds());
  }
  tickClock(); setInterval(tickClock, 1000);

  /* ---------- 捲動淡入 ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    $$('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    $$('.reveal').forEach(function (el) { el.classList.add('on'); });
  }

  /* ---------- 首頁地球與星系動畫 ---------- */
  var globe = $('#globe');
  if (globe) (function () {
    var g, cx, cy, R, mobile;
    var TILT = 0.42, ct = Math.cos(TILT), st = Math.sin(TILT);
    var planes = [
      { inc: 53, raan: 0, alt: 0.17, n: 8, col: '94,230,255' },
      { inc: 53, raan: 60, alt: 0.17, n: 8, col: '94,230,255' },
      { inc: 53, raan: 120, alt: 0.17, n: 8, col: '94,230,255' },
      { inc: 97.6, raan: 30, alt: 0.25, n: 6, col: '255,181,71' },
      { inc: 70, raan: 155, alt: 0.21, n: 6, col: '178,140,255' }
    ];
    var stations = [
      { lat: 24.75, lon: 121.75, name: 'YILAN GS' },
      { lat: 35.7, lon: 139.7 }, { lat: 1.35, lon: 103.8 }, { lat: 37.4, lon: -122.1 },
      { lat: 52.5, lon: 13.4 }, { lat: -33.9, lon: 151.2 }, { lat: 19.4, lon: -99.1 }
    ];
    var dots = [];
    for (var k = 0; k < 340; k++) {
      var z = Math.random() * 2 - 1, th = Math.random() * TAU;
      dots.push({ lat: Math.asin(z), lon: th });
    }
    var rot0 = (-90 - 121.75) * D2R;
    function size() {
      g = setupCanvas(globe);
      mobile = g.w < 760;
      if (mobile) { R = g.w * 0.36; cx = g.w * 0.68; cy = g.h * 0.27; }
      else { R = Math.min(g.w * 0.25, g.h * 0.33); cx = g.w * 0.7; cy = g.h * 0.5; }
    }
    function P(X, Y, Z) {
      var up = Z * ct - Y * st, d = Y * ct + Z * st;
      return { x: cx + X * R, y: cy - up * R, d: d, hid: d > 0 && X * X + up * up < 1 };
    }
    function surf(lat, lon, rot) {
      var cl = Math.cos(lat);
      return P(cl * Math.cos(lon + rot), cl * Math.sin(lon + rot), Math.sin(lat));
    }
    function orb(p, u) {
      var r = 1 + p.alt, i = p.inc * D2R, O = p.raan * D2R;
      var x = Math.cos(u) * r, y = Math.sin(u) * r;
      var y1 = y * Math.cos(i), z1 = y * Math.sin(i);
      return { X: x * Math.cos(O) - y1 * Math.sin(O), Y: x * Math.sin(O) + y1 * Math.cos(O), Z: z1 };
    }
    var t0 = performance.now();
    function frame(now) {
      var t = reduce ? 0 : (now - t0) / 1000;
      var ctx = g.ctx, rot = rot0 + t * 0.035;
      ctx.clearRect(0, 0, g.w, g.h);
      if (mobile) ctx.globalAlpha = 0.75;
      // halo
      var halo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.7);
      halo.addColorStop(0, 'rgba(94,230,255,0.16)'); halo.addColorStop(1, 'rgba(94,230,255,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.7, 0, TAU); ctx.fill();
      // earth
      var eg = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      eg.addColorStop(0, '#12304a'); eg.addColorStop(0.7, '#08182a'); eg.addColorStop(1, '#050d18');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(94,230,255,0.45)'; ctx.lineWidth = 1.2; ctx.stroke();
      // graticule
      ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(94,230,255,0.10)';
      var a, b, q, prev;
      for (a = 0; a < 360; a += 30) {
        ctx.beginPath(); prev = null;
        for (b = -90; b <= 90; b += 6) {
          q = surf(b * D2R, a * D2R, rot);
          if (q.d < 0) { if (prev) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); prev = q; } else prev = null;
        }
        ctx.stroke();
      }
      for (b = -60; b <= 60; b += 30) {
        ctx.beginPath(); prev = null;
        for (a = 0; a <= 360; a += 6) {
          q = surf(b * D2R, a * D2R, rot);
          if (q.d < 0) { if (prev) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y); prev = q; } else prev = null;
        }
        ctx.stroke();
      }
      // data dots
      ctx.fillStyle = 'rgba(150,220,255,0.35)';
      dots.forEach(function (d) { var s = surf(d.lat, d.lon, rot); if (s.d < -0.05) ctx.fillRect(s.x, s.y, 1.2, 1.2); });
      // orbits + satellites
      var sats = [];
      planes.forEach(function (p) {
        ctx.lineWidth = 1;
        var last = null;
        for (var s = 0; s <= 160; s++) {
          var o = orb(p, s / 160 * TAU), pp = P(o.X, o.Y, o.Z);
          if (last && !pp.hid && !last.hid) {
            ctx.strokeStyle = 'rgba(' + p.col + ',' + (pp.d < 0 ? 0.32 : 0.1) + ')';
            ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(pp.x, pp.y); ctx.stroke();
          }
          last = pp;
        }
        var w = 0.22 / Math.pow(1 + p.alt, 1.5);
        for (var n = 0; n < p.n; n++) {
          var o2 = orb(p, n / p.n * TAU + t * w + p.raan * 0.02), sp = P(o2.X, o2.Y, o2.Z);
          if (!sp.hid) sats.push({ p: sp, o: o2, col: p.col });
        }
      });
      // stations + links
      stations.forEach(function (s, si) {
        var lat = s.lat * D2R, lon = s.lon * D2R, cl = Math.cos(lat);
        var rp = rot + lon;
        var SX = cl * Math.cos(rp), SY = cl * Math.sin(rp), SZ = Math.sin(lat);
        var sp = P(SX, SY, SZ);
        if (sp.d >= 0) return;
        var best = null, bd = 0.5;
        sats.forEach(function (st2) {
          var dx = st2.o.X - SX, dy = st2.o.Y - SY, dz = st2.o.Z - SZ, dd = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dd < bd) { bd = dd; best = st2; }
        });
        if (best) {
          ctx.strokeStyle = si === 0 ? 'rgba(255,181,71,0.85)' : 'rgba(255,181,71,0.35)';
          ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(best.p.x, best.p.y); ctx.stroke(); ctx.setLineDash([]);
        }
        ctx.fillStyle = si === 0 ? '#ffb547' : 'rgba(255,181,71,0.7)';
        ctx.beginPath(); ctx.arc(sp.x, sp.y, si === 0 ? 3 : 2, 0, TAU); ctx.fill();
        if (si === 0) {
          var pr = (t * 0.8) % 1;
          ctx.strokeStyle = 'rgba(255,181,71,' + (1 - pr) * 0.8 + ')';
          ctx.beginPath(); ctx.arc(sp.x, sp.y, 3 + pr * 16, 0, TAU); ctx.stroke();
          ctx.font = '600 10px "JetBrains Mono", monospace'; ctx.fillStyle = 'rgba(255,181,71,0.95)';
          ctx.fillText('YILAN GS', sp.x + 10, sp.y - 8);
        }
      });
      sats.forEach(function (s) {
        var front = s.p.d < 0;
        ctx.fillStyle = 'rgba(' + s.col + ',' + (front ? 1 : 0.4) + ')';
        if (front) { ctx.shadowColor = 'rgba(' + s.col + ',0.9)'; ctx.shadowBlur = 8; }
        ctx.fillRect(s.p.x - (front ? 1.8 : 1.2), s.p.y - (front ? 1.8 : 1.2), front ? 3.6 : 2.4, front ? 3.6 : 2.4);
        ctx.shadowBlur = 0;
      });
      ctx.globalAlpha = 1;
      if (!reduce) requestAnimationFrame(frame);
    }
    size(); window.addEventListener('resize', function () { size(); if (reduce) frame(0); });
    requestAnimationFrame(frame);
  })();

  /* ---------- SIM-1 遙測與星下點軌跡 ---------- */
  var tele = $('#telemetry');
  if (tele) (function () {
    var alt = 550, inc = 53 * D2R, a = RE + alt;
    var n = Math.sqrt(MU / (a * a * a)), T = TAU / n, v = Math.sqrt(MU / a);
    var epoch = Date.UTC(2026, 0, 1) / 1000;
    $('#t-vel').textContent = fmt(v, 2) + ' km/s';
    $('#t-per').textContent = fmt(T / 60, 1) + ' min';
    var track = $('#track'), tg;
    function ground(ts) {
      var dt = ts - epoch, u = (n * dt) % TAU;
      var lat = Math.asin(Math.sin(inc) * Math.sin(u));
      var lon = Math.atan2(Math.cos(inc) * Math.sin(u), Math.cos(u)) - WE * dt + 1.2;
      lon = ((lon + Math.PI) % TAU + TAU) % TAU - Math.PI;
      return { lat: lat / D2R, lon: lon / D2R, rev: Math.floor(dt / T) };
    }
    function drawTrack(now) {
      if (!tg) return;
      var ctx = tg.ctx, w = tg.w, h = tg.h;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(140,170,220,0.10)'; ctx.lineWidth = 1;
      for (var gx = 0; gx <= 12; gx++) { ctx.beginPath(); ctx.moveTo(gx / 12 * w, 0); ctx.lineTo(gx / 12 * w, h); ctx.stroke(); }
      for (var gy = 0; gy <= 6; gy++) { ctx.beginPath(); ctx.moveTo(0, gy / 6 * h); ctx.lineTo(w, gy / 6 * h); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(140,170,220,0.25)'; ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
      function xy(p) { return [(p.lon + 180) / 360 * w, (90 - p.lat) / 180 * h]; }
      var ys = xy({ lat: 24.75, lon: 121.75 });
      ctx.fillStyle = '#ffb547'; ctx.beginPath(); ctx.arc(ys[0], ys[1], 3, 0, TAU); ctx.fill();
      ctx.font = '600 9px "JetBrains Mono", monospace'; ctx.fillText('YILAN', ys[0] + 6, ys[1] + 3);
      var span = T * 1.6, step = 40, last = null;
      for (var s = -span; s <= 0; s += step) {
        var p = xy(ground(now + s));
        if (last && Math.abs(p[0] - last[0]) < w / 2) {
          ctx.strokeStyle = 'rgba(94,230,255,' + (0.15 + 0.75 * (1 + s / span)) + ')';
          ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.lineTo(p[0], p[1]); ctx.stroke();
        }
        last = p;
      }
      var cur = xy(ground(now));
      ctx.fillStyle = '#5ee6ff'; ctx.shadowColor = '#5ee6ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(cur[0], cur[1], 3.5, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
    }
    function tick() {
      var now = Date.now() / 1000, gp = ground(now);
      $('#t-lat').textContent = fmt(Math.abs(gp.lat), 2) + '° ' + (gp.lat >= 0 ? 'N' : 'S');
      $('#t-lon').textContent = fmt(Math.abs(gp.lon), 2) + '° ' + (gp.lon >= 0 ? 'E' : 'W');
      $('#t-rev').textContent = 'REV ' + gp.rev;
      drawTrack(now);
    }
    function sizeT() { tg = setupCanvas(track, 150); }
    sizeT(); window.addEventListener('resize', sizeT);
    tick(); setInterval(tick, 1000);
  })();

  /* ---------- 文章分類篩選 ---------- */
  var filters = $('#filters');
  if (filters) {
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', filters).forEach(function (x) { x.classList.toggle('on', x === b); });
      var c = b.getAttribute('data-cat');
      $$('.post-card').forEach(function (p) { p.classList.toggle('hide', c !== '*' && p.getAttribute('data-cat') !== c); });
    });
  }

  /* ---------- 軌道計算器 ---------- */
  var calc = $('#calc');
  if (calc) (function () {
    var alt = $('#c-alt'), el = $('#c-el'), fq = $('#c-f'), cv = $('#c-canvas'), cg;
    function out(id, s) { $('#' + id).textContent = s; }
    function draw(h, eps, lam) {
      if (!cg) return;
      var ctx = cg.ctx, w = cg.w, H = cg.h;
      ctx.clearRect(0, 0, w, H);
      var scale = (H * 0.9) / (2 * (RE + 2000)) * 1.55;
      var ox = w / 2, oy = H * 0.5 + RE * scale * 0.62;
      var r = RE * scale, ra = (RE + h) * scale;
      // earth
      var eg = ctx.createRadialGradient(ox, oy - r * 0.3, r * 0.2, ox, oy, r);
      eg.addColorStop(0, '#12304a'); eg.addColorStop(1, '#050d18');
      ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(ox, oy, r, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(94,230,255,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
      // LEO band
      ctx.strokeStyle = 'rgba(140,170,220,0.12)'; ctx.setLineDash([2, 5]);
      ctx.beginPath(); ctx.arc(ox, oy, (RE + 2000) * scale, 0, TAU); ctx.stroke();
      ctx.beginPath(); ctx.arc(ox, oy, (RE + 160) * scale, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // orbit
      ctx.strokeStyle = 'rgba(94,230,255,0.55)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(ox, oy, ra, 0, TAU); ctx.stroke();
      // coverage
      var sx = ox, sy = oy - ra;
      var a1 = -Math.PI / 2 - lam, a2 = -Math.PI / 2 + lam;
      var e1x = ox + r * Math.cos(a1), e1y = oy + r * Math.sin(a1), e2x = ox + r * Math.cos(a2), e2y = oy + r * Math.sin(a2);
      ctx.fillStyle = 'rgba(255,181,71,0.12)';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e1x, e1y); ctx.arc(ox, oy, r, a1, a2); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,181,71,0.75)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(e1x, e1y); ctx.lineTo(sx, sy); ctx.lineTo(e2x, e2y); ctx.stroke();
      ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(ox, oy, r, a1, a2); ctx.stroke();
      // satellite
      ctx.fillStyle = '#5ee6ff'; ctx.shadowColor = '#5ee6ff'; ctx.shadowBlur = 14;
      ctx.fillRect(sx - 4, sy - 4, 8, 8); ctx.shadowBlur = 0;
      ctx.font = '600 11px "JetBrains Mono", monospace'; ctx.fillStyle = '#e6edf7';
      ctx.fillText(Math.round(h) + ' km', sx + 10, sy - 8);
      ctx.fillStyle = '#ffb547'; ctx.fillText('ε ' + eps + '°', e2x + 8, e2y + 4);
      ctx.fillStyle = 'rgba(140,170,220,0.6)'; ctx.fillText('LEO 160–2,000 km', 12, 18);
    }
    function update() {
      var h = +alt.value, eps = +el.value, f = +fq.value * 1e9;
      var a = RE + h, T = TAU * Math.sqrt(a * a * a / MU), v = Math.sqrt(MU / a);
      var e = eps * D2R, lam = Math.acos(RE * Math.cos(e) / a) - e;
      var slant = Math.sqrt(a * a - Math.pow(RE * Math.cos(e), 2)) - RE * Math.sin(e);
      var pass = (2 * lam / TAU) * T;
      var vr = v * (RE / a) * Math.cos(e), dop = f * vr / C;
      out('c-alt-v', fmt(h, 0) + ' km'); out('c-el-v', eps + '°');
      out('o-per', fmt(T / 60, 1) + ' 分鐘');
      out('o-vel', fmt(v, 2) + ' km/s');
      out('o-rev', fmt(86400 / T, 2) + ' 圈');
      out('o-lat', fmt(h / C * 1000, 2) + ' ms');
      out('o-slant', fmt(slant, 0) + ' km');
      out('o-foot', fmt(lam * RE, 0) + ' km');
      out('o-pass', fmt(pass / 60, 1) + ' 分鐘');
      out('o-dop', dop >= 1e6 ? '± ' + fmt(dop / 1e6, 2) + ' MHz' : '± ' + fmt(dop / 1e3, 0) + ' kHz');
      draw(h, eps, lam);
    }
    function sizeC() { cg = setupCanvas(cv, 320); update(); }
    [alt, el, fq].forEach(function (x) { x.addEventListener('input', update); });
    $$('.presets button').forEach(function (b) { b.addEventListener('click', function () { alt.value = b.getAttribute('data-alt'); update(); }); });
    window.addEventListener('resize', sizeC);
    sizeC();
  })();

  /* ---------- 發布文章 ---------- */
  var writer = $('#writer');
  if (writer && window.MD) (function () {
    var REPO = writer.getAttribute('data-repo'), BR = writer.getAttribute('data-branch');
    var f = { title: $('#w-title'), cat: $('#w-cat'), date: $('#w-date'), sum: $('#w-sum'), slug: $('#w-slug'), body: $('#w-body') };
    var status = $('#w-status'), KEY = 'ahs-draft-v1';
    function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function say(msg, cls) { status.textContent = msg; status.className = 'w-status mono ' + (cls || ''); }
    function clean(s) { return String(s || '').replace(/[\r\n]+/g, ' ').trim(); }
    var currentSlug = '', autoSlug = '';
    function slug() {
      var s = clean(f.slug.value).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      if (s) return s;
      if (!autoSlug) { var d = new Date(); autoSlug = 'post-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()); }
      return autoSlug;
    }
    function fileName() { return (f.date.value || today()) + '-' + currentSlug + '.md'; }
    function markdown() {
      return '---\n' +
        'title: ' + clean(f.title.value || '未命名文章') + '\n' +
        'date: ' + (f.date.value || today()) + '\n' +
        'category: ' + clean(f.cat.value || '研究筆記') + '\n' +
        'summary: ' + clean(f.sum.value) + '\n' +
        '---\n\n' + f.body.value.replace(/\s+$/, '') + '\n';
    }
    function render() {
      currentSlug = slug();
      $('#p-title').textContent = f.title.value || '文章標題';
      $('#p-cat').textContent = f.cat.value || '研究筆記';
      $('#p-date').textContent = (f.date.value || today()).replace(/-/g, '.');
      $('#p-sum').textContent = f.sum.value;
      $('#w-preview').innerHTML = window.MD(f.body.value) || '<p class="dim">內文預覽會出現在這裡。</p>';
      $('#w-file').textContent = 'posts/' + fileName();
    }
    function save() {
      try { localStorage.setItem(KEY, JSON.stringify({ t: f.title.value, c: f.cat.value, d: f.date.value, s: f.sum.value, g: f.slug.value, b: f.body.value })); } catch (e) {}
    }
    function load() {
      try {
        var x = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (x) { f.title.value = x.t || ''; f.cat.value = x.c || ''; f.date.value = x.d || ''; f.sum.value = x.s || ''; f.slug.value = x.g || ''; f.body.value = x.b || ''; }
      } catch (e) {}
      if (!f.date.value) f.date.value = today();
    }
    var timer;
    Object.keys(f).forEach(function (k) {
      f[k].addEventListener('input', function () { render(); clearTimeout(timer); timer = setTimeout(function () { save(); say('草稿已自動儲存在這台電腦的瀏覽器裡。'); }, 400); });
    });

    var SNIP = {
      h2: ['\n\n## ', '小標題', ''], h3: ['\n\n### ', '小節標題', ''], bold: ['**', '粗體文字', '**'], italic: ['*', '斜體文字', '*'],
      ul: ['\n\n- ', '項目一\n- 項目二', ''], ol: ['\n\n1. ', '第一步\n2. 第二步', ''], quote: ['\n\n> ', '引用的文字', ''],
      link: ['[', '連結文字', '](https://)'], img: ['![', '圖片說明', '](https://圖片網址.jpg)'], hr: ['\n\n---\n', '', ''],
      table: ['\n\n| 項目 | 數值 |\n| --- | --- |\n| ', '軌道高度', ' | 550 km |\n']
    };
    $('#w-tools').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      e.preventDefault();
      var sn = SNIP[b.getAttribute('data-md')], ta = f.body;
      var s = ta.selectionStart, en = ta.selectionEnd, sel = ta.value.slice(s, en) || sn[1];
      ta.setRangeText(sn[0] + sel + sn[2], s, en, 'end');
      ta.focus(); ta.dispatchEvent(new Event('input'));
    });

    $('#w-publish').addEventListener('click', function () {
      if (!f.title.value.trim()) { say('請先填寫標題。', 'warn'); f.title.focus(); return; }
      if (!f.body.value.trim()) { say('內文是空的，先寫點東西吧。', 'warn'); f.body.focus(); return; }
      var content = markdown(), path = 'posts/' + fileName();
      var base = 'https://github.com/' + REPO + '/new/' + BR + '?filename=' + encodeURIComponent(path);
      var url = base + '&value=' + encodeURIComponent(content);
      if (url.length > 7000) {
        copy(content, function (ok) {
          window.open(base, '_blank', 'noopener');
          say(ok ? '文章較長，已複製到剪貼簿：請在 GitHub 編輯區貼上（Ctrl/⌘+V），再按 Commit changes。' : '文章較長：請按「複製 Markdown」後貼到 GitHub 編輯區，再按 Commit changes。', 'warn');
        });
      } else {
        window.open(url, '_blank', 'noopener');
        say('已在新分頁開啟 GitHub：確認內容後按綠色的 Commit changes，約一分鐘後文章就會上線。', 'ok');
      }
    });
    function copy(text, cb) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { cb(true); }, function () { cb(false); });
      } else cb(false);
    }
    $('#w-copy').addEventListener('click', function () {
      copy(markdown(), function (ok) { say(ok ? '已複製 Markdown 到剪貼簿。' : '無法自動複製，請手動選取內文。', ok ? 'ok' : 'warn'); });
    });
    $('#w-dl').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([markdown()], { type: 'text/markdown;charset=utf-8' }));
      a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
      say('已下載 ' + fileName() + '，可上傳到 GitHub 的 posts 資料夾。', 'ok');
    });
    var armed = false, clearBtn = $('#w-clear');
    clearBtn.addEventListener('click', function () {
      if (!armed) { armed = true; clearBtn.textContent = '再按一次確認清除'; setTimeout(function () { armed = false; clearBtn.textContent = '清除草稿'; }, 3000); return; }
      armed = false; clearBtn.textContent = '清除草稿';
      ['title', 'cat', 'sum', 'slug', 'body'].forEach(function (k) { f[k].value = ''; });
      f.date.value = today(); autoSlug = '';
      try { localStorage.removeItem(KEY); } catch (e) {}
      render(); say('草稿已清除。');
    });
    load(); render();
  })();
})();
