/*
 * ALLEN HSU 研究站：靜態網站產生器（不需安裝任何套件）
 * Cloudflare Pages 建置設定 → 建置命令：node build.js　輸出目錄：dist
 * 內容來源：data/site.json（選單、首頁文字）、pages/*.md（頁面）、posts/*.md（文章）
 * 以上內容都可以在 /admin/ 登入後台修改。
 */
var fs = require('fs');
var path = require('path');
var md = require('./assets/md.js');

var ROOT = __dirname;
var OUT = path.join(ROOT, 'dist');
var REPO = 'hsutl-allen/personal-website', BRANCH = 'main';
var RESERVED = ['articles', 'posts', 'orbit', 'admin', 'api', 'assets', 'images', 'write', 'data', 'functions'];
var esc = md.esc;

function mkdir(p) { fs.mkdirSync(p, { recursive: true }); }
function write(rel, html) { var f = path.join(OUT, rel); mkdir(path.dirname(f)); fs.writeFileSync(f, html); }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  mkdir(dst);
  fs.readdirSync(src).forEach(function (n) {
    var s = path.join(src, n), d = path.join(dst, n);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  });
}
function fmtDate(d) { return String(d || '').slice(0, 10).replace(/-/g, '.'); }
function readMin(text) { return Math.max(1, Math.round(text.replace(/\s+/g, '').length / 450)); }
function slugOf(file) { return file.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9\-_]+/g, '-').replace(/^-+|-+$/g, ''); }
function list(x) { return Array.isArray(x) ? x : []; }

/* ---------- 網站設定 ---------- */
var S = {};
try { S = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'site.json'), 'utf8')); } catch (e) { console.warn('讀不到 data/site.json，使用預設值'); }
S.name = S.name || 'ALLEN HSU 研究站';
S.brand = S.brand || 'ALLEN HSU';
S.brand_sub = S.brand_sub || '研究站';
S.author = S.author || '徐子倫';
S.school = S.school || '';
S.description = S.description || S.name;
S.github = S.github || 'https://github.com/hsutl-allen';
S.nav = list(S.nav).filter(function (n) { return n && n.label && n.url; });
if (!S.nav.length) S.nav = [{ label: '首頁', url: '/' }, { label: '文章', url: '/articles/' }];
S.login_label = S.login_label || '登入管理';
S.hero = S.hero || {};

/* 網站上實際存在的路徑，用來自動修正選單網址的大小寫與結尾斜線 */
var ROUTES = ['/', '/articles/', '/orbit/', '/admin/'];
function pageFiles() {
  var dir = path.join(ROOT, 'pages');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (f) { return /\.md$/i.test(f); });
}
pageFiles().forEach(function (f) { var s = slugOf(f); if (s) ROUTES.push('/' + s + '/'); });
function fixUrl(u) {
  u = String(u || '').trim();
  if (!/^\/(?!\/)/.test(u)) return u;
  var hash = '', i = u.indexOf('#');
  if (i >= 0) { hash = u.slice(i); u = u.slice(0, i); }
  var p = u.toLowerCase();
  if (!/\.[a-z0-9]+$/.test(p) && p.slice(-1) !== '/') p += '/';
  return (ROUTES.indexOf(p) >= 0 || p.indexOf('/posts/') === 0 ? p : u) + hash;
}
S.nav.forEach(function (n) { n.url = fixUrl(n.url); });

/* ---------- 版面 ---------- */
function logo() {
  return '<a class="logo" href="/" aria-label="' + esc(S.name) + ' 首頁"><span class="logo-mark"><i></i></span><b>' + esc(S.brand) + '</b><small>' + esc(S.brand_sub) + '</small></a>';
}

function isActive(url, current) {
  if (!current) return false;
  var u = url.split('#')[0];
  if (u === '/') return current === '/';
  return current.indexOf(u) === 0;
}

function header(current) {
  return '<header class="top"><div class="wrap top-in">' + logo() +
    '<nav class="nav" id="nav">' +
    S.nav.map(function (n) {
      var ext = /^https?:/i.test(n.url);
      return '<a href="' + esc(n.url) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + (isActive(n.url, current) ? ' class="on" aria-current="page"' : '') + '>' + esc(n.label) + '</a>';
    }).join('') +
    '<a class="nav-cta" href="/admin/">' + esc(S.login_label) + '</a>' +
    '</nav>' +
    '<div class="utc mono" id="utc" title="台灣時間（UTC+8）">台灣 --:--:--</div>' +
    '<button class="menu-btn" id="menu-btn" aria-label="開啟選單" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>' +
    '</div></header>\n';
}

function footer() {
  return '<footer class="foot"><div class="wrap">' +
    '<div class="foot-grid">' +
    '<div>' + logo() + '<p class="muted">' + esc(S.footer_text || '') + '</p></div>' +
    '<div><p class="mono dim">Navigation</p>' + S.nav.map(function (n) { return '<a href="' + esc(n.url) + '">' + esc(n.label) + '</a>'; }).join('') + '<a href="/admin/">' + esc(S.login_label) + '</a></div>' +
    '<div><p class="mono dim">Station</p><a href="' + esc(S.github) + '" target="_blank" rel="noopener">GitHub</a><span>' + esc(S.author) + (S.school ? ' · ' + esc(S.school) : '') + '</span><span class="mono status-ok">● Mission status: nominal</span></div>' +
    '</div>' +
    '<div class="foot-bar mono"><span>© ' + new Date().getFullYear() + ' ' + esc(S.name) + '</span><span>Deployed on Cloudflare Pages</span></div>' +
    '</div></footer>\n';
}

function layout(o) {
  var desc = o.desc || S.description;
  return '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(o.title ? o.title + '｜' + S.name : S.name) + '</title>\n' +
    '<meta name="description" content="' + esc(desc) + '">\n' +
    '<meta property="og:title" content="' + esc(o.title || S.name) + '">\n' +
    '<meta property="og:description" content="' + esc(desc) + '">\n' +
    '<meta name="theme-color" content="#13233a">\n' +
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%227%22 fill=%22%235ee6ff%22/%3E%3Cellipse cx=%2216%22 cy=%2216%22 rx=%2215%22 ry=%225%22 fill=%22none%22 stroke=%22%23ffb547%22 stroke-width=%221.6%22 transform=%22rotate(-25 16 16)%22/%3E%3C/svg%3E">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&family=Noto+Sans+TC:wght@400;500;700;900&display=swap" rel="stylesheet">\n' +
    '<link rel="stylesheet" href="/assets/style.css">\n' +
    '</head>\n<body class="' + (o.cls || '') + '">\n' +
    header(o.path) + '<main id="main">\n' + o.body + '\n</main>\n' + footer() +
    '<script src="/assets/app.js"></script>\n</body>\n</html>\n';
}

function pageHead(kicker, title, intro) {
  return '<section class="page-head"><div class="wrap">' +
    '<p class="kicker mono">' + kicker + '</p><h1>' + title + '</h1>' +
    (intro ? '<p class="lead">' + intro + '</p>' : '') +
    '</div></section>';
}

/* ---------- 讀取文章 ---------- */
function loadPosts() {
  var dir = path.join(ROOT, 'posts');
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(function (f) { return /\.md$/i.test(f); }).map(function (f) {
    var p = md.front(fs.readFileSync(path.join(dir, f), 'utf8'));
    var dm = f.match(/^(\d{4}-\d{2}-\d{2})/);
    return {
      file: f,
      slug: slugOf(f),
      title: p.meta.title || slugOf(f),
      date: String(p.meta.date || (dm ? dm[1] : '')).slice(0, 10),
      category: p.meta.category || '未分類',
      summary: p.meta.summary || p.body.replace(/[#>*_\-|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90),
      cover: p.meta.cover || '',
      draft: /^(true|yes|1)$/i.test(String(p.meta.draft || '')),
      html: md(p.body),
      min: readMin(p.body)
    };
  }).filter(function (p) { return !p.draft && p.slug; }).sort(function (a, b) {
    return a.date < b.date ? 1 : a.date > b.date ? -1 : (a.file < b.file ? 1 : -1);
  });
}

function card(p) {
  return '<a class="post-card reveal" href="/posts/' + p.slug + '/" data-cat="' + esc(p.category) + '">' +
    '<div class="pc-top mono"><span class="tag">' + esc(p.category) + '</span><span>' + fmtDate(p.date) + '</span></div>' +
    '<h3>' + esc(p.title) + '</h3><p>' + esc(p.summary) + '</p>' +
    '<span class="pc-more mono">閱讀 · ' + p.min + ' 分鐘 →</span></a>';
}

/* ---------- 首頁 ---------- */
function home(posts) {
  var H = S.hero;
  function btn(label, url, cls) { return label && url ? '<a class="btn' + (cls || '') + '" href="' + esc(fixUrl(url)) + '">' + esc(label) + '</a>' : ''; }
  var body =
    '<section class="hero">' +
    '<canvas id="globe" aria-hidden="true"></canvas>' +
    '<div class="wrap hero-in">' +
    '<p class="kicker mono"><span class="blink"></span>' + esc(H.kicker || '') + '</p>' +
    '<h1>' + esc(H.title1 || S.brand) + '<br><span class="grad">' + esc(H.title2 || S.brand_sub) + '</span></h1>' +
    '<p class="lead">' + esc(H.lead || '') + '</p>' +
    '<div class="btns">' + btn(H.button1_label, H.button1_url, ' primary') + btn(H.button2_label, H.button2_url) + '</div>' +
    '<div class="hero-meta mono"><div><span>Station</span><b>' + esc(H.location || S.school) + '</b></div><div><span>Operator</span><b>' + esc(S.author) + '</b></div><div><span>Logs</span><b>' + posts.length + ' 篇文章</b></div></div>' +
    '</div>' +
    '<div class="scroll-hint mono">Scroll ↓</div>' +
    '</section>';

  var stats = list(S.stats);
  if (stats.length) {
    body += '<section class="stats"><div class="wrap stats-grid">' +
      stats.map(function (s) { return '<div class="stat reveal"><b>' + esc(s.value || '') + '<small>' + esc(s.unit || '') + '</small></b><span>' + esc(s.label || '') + '</span></div>'; }).join('') +
      '</div></section>';
  }

  var areas = list(S.areas);
  if (areas.length) {
    body += '<section class="block"><div class="wrap">' +
      '<div class="sec-head reveal"><span class="mono idx">[01] Research Areas</span><h2>' + esc(S.areas_title || '研究主題') + '</h2><a class="sec-link mono" href="/research/">全部主題 →</a></div>' +
      '<div class="areas">' +
      areas.map(function (a, i) {
        var no = (i < 9 ? '0' : '') + (i + 1);
        return '<a class="area reveal" href="' + esc(fixUrl(a.url || '/research/')) + '"><span class="mono area-no">' + no + '</span><h3>' + esc(a.title || '') + '</h3><p class="mono area-en">' + esc(a.en || '') + '</p><p>' + esc(a.desc || '') + '</p></a>';
      }).join('') +
      '</div></div></section>';
  }

  body +=
    '<section class="block"><div class="wrap lab">' +
    '<div class="lab-text reveal"><span class="mono idx">[02] Orbit Lab</span><h2>' + esc(S.lab_title || '即時遙測（模擬）') + '</h2>' +
    '<p class="muted">' + esc(S.lab_text || '') + '</p>' +
    '<a class="btn" href="/orbit/">開啟軌道計算器 →</a></div>' +
    '<div class="tele reveal" id="telemetry">' +
    '<div class="tele-head mono"><span><i class="dot"></i>SIM-1 · 模擬資料</span><span id="t-rev">REV —</span></div>' +
    '<div class="tele-grid mono">' +
    '<div><span>Latitude</span><b id="t-lat">—</b></div><div><span>Longitude</span><b id="t-lon">—</b></div>' +
    '<div><span>Altitude</span><b>550.0 km</b></div><div><span>Velocity</span><b id="t-vel">—</b></div>' +
    '<div><span>Period</span><b id="t-per">—</b></div><div><span>Inclination</span><b>53.0°</b></div>' +
    '</div>' +
    '<canvas id="track" height="150" aria-label="SIM-1 星下點軌跡"></canvas>' +
    '<p class="tele-note mono">Ground track · equirectangular</p>' +
    '</div>' +
    '</div></section>' +

    '<section class="block"><div class="wrap">' +
    '<div class="sec-head reveal"><span class="mono idx">[03] Latest Logs</span><h2>' + esc(S.latest_title || '最新文章') + '</h2><a class="sec-link mono" href="/articles/">所有文章 →</a></div>' +
    '<div class="posts">' + posts.slice(0, 3).map(card).join('') + '</div>' +
    '</div></section>' +

    '<section class="block"><div class="wrap">' +
    '<div class="cta-box reveal"><div><span class="mono idx">[04] Transmit</span><h2>' + esc(S.cta_title || '') + '</h2>' +
    '<p class="muted">' + esc(S.cta_text || '') + '</p></div>' +
    '<a class="btn primary" href="/admin/#/collections/posts/new">' + esc(S.cta_label || '＋ 新增文章') + '</a></div>' +
    '</div></section>';
  return layout({ path: '/', body: body, cls: 'home' });
}

/* ---------- 一般頁面（pages 資料夾的每個 .md） ---------- */
function docPage(file) {
  var src = md.front(fs.readFileSync(path.join(ROOT, 'pages', file), 'utf8'));
  var slug = slugOf(file);
  var html = md(src.body);
  var toc = [], n = 0;
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, function (_, t) {
    n++;
    toc.push('<a href="#s' + n + '">' + t.replace(/<[^>]+>/g, '') + '</a>');
    return '<h2 id="s' + n + '">' + t + '</h2>';
  });
  var title = src.meta.title || slug;
  var showToc = toc.length > 1 && !/^(false|no|0)$/i.test(String(src.meta.toc || ''));
  var body = pageHead(esc(src.meta.kicker || '[ ' + slug + ' ]'), esc(title), esc(src.meta.summary || '')) +
    '<section class="block tight"><div class="wrap doc' + (showToc ? '' : ' no-toc') + '">' +
    (showToc ? '<aside class="toc mono"><p class="dim">Contents</p>' + toc.join('') + '</aside>' : '<aside></aside>') +
    '<article class="prose">' + html + '</article>' +
    '</div></section>';
  write(slug + '/index.html', layout({ path: '/' + slug + '/', title: title, desc: src.meta.summary, body: body }));
  return slug;
}

/* ---------- 文章列表 ---------- */
function articles(posts) {
  var cats = [];
  posts.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
  var body = pageHead('[ Logs ] Articles', '研究文章', '低軌道衛星的觀念、技術與議題筆記。共 ' + posts.length + ' 篇。') +
    '<section class="block tight"><div class="wrap">' +
    '<div class="filters mono" id="filters"><button class="on" data-cat="*">全部</button>' +
    cats.map(function (c) { return '<button data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') +
    '<a class="filters-new" href="/admin/#/collections/posts/new">＋ 新增文章（需登入）</a></div>' +
    '<div class="posts">' + (posts.length ? posts.map(card).join('') : '<p class="muted">還沒有文章，登入管理後台寫第一篇吧。</p>') + '</div>' +
    '</div></section>';
  return layout({ path: '/articles/', title: '研究文章', body: body });
}

/* ---------- 單篇文章 ---------- */
function postPage(p, i, posts) {
  var newer = posts[i - 1], older = posts[i + 1];
  var body =
    '<article class="post">' +
    '<header class="post-head"><div class="wrap narrow">' +
    '<a class="back mono" href="/articles/">← 所有文章</a>' +
    '<div class="post-meta mono"><span class="tag">' + esc(p.category) + '</span><span>' + fmtDate(p.date) + '</span><span>閱讀約 ' + p.min + ' 分鐘</span></div>' +
    '<h1>' + esc(p.title) + '</h1>' +
    (p.summary ? '<p class="lead">' + esc(p.summary) + '</p>' : '') +
    '</div></header>' +
    (p.cover ? '<div class="wrap narrow"><img class="cover" src="' + esc(p.cover) + '" alt=""></div>' : '') +
    '<div class="wrap narrow"><div class="prose">' + p.html + '</div>' +
    '<div class="post-foot mono"><span>作者 · ' + esc(S.author) + '</span>' +
    '<a href="/admin/#/collections/posts/entries/' + encodeURIComponent(p.file.replace(/\.md$/i, '')) + '">登入後編輯這篇 →</a></div>' +
    '<nav class="post-nav">' +
    (older ? '<a href="/posts/' + older.slug + '/"><span class="mono">← 上一篇</span>' + esc(older.title) + '</a>' : '<span></span>') +
    (newer ? '<a class="r" href="/posts/' + newer.slug + '/"><span class="mono">下一篇 →</span>' + esc(newer.title) + '</a>' : '<span></span>') +
    '</nav></div>' +
    '</article>';
  return layout({ path: '/posts/', title: p.title, desc: p.summary, body: body });
}

/* ---------- 軌道計算器 ---------- */
function orbitPage() {
  var body = pageHead('[ Orbit Lab ] Calculator', '軌道計算器', '拖動滑桿改變衛星高度與最低仰角，即時計算圓軌道的週期、速度、覆蓋範圍、過頂時間與都卜勒頻移。') +
    '<section class="block tight"><div class="wrap calc" id="calc">' +
    '<div class="calc-panel">' +
    '<label class="field"><span class="mono">軌道高度 Altitude<b id="c-alt-v">550 km</b></span><input type="range" id="c-alt" min="160" max="2000" step="10" value="550"></label>' +
    '<label class="field"><span class="mono">最低仰角 Min. elevation<b id="c-el-v">25°</b></span><input type="range" id="c-el" min="0" max="60" step="1" value="25"></label>' +
    '<label class="field"><span class="mono">通訊頻段 Frequency band</span><select id="c-f">' +
    '<option value="1.6">L 頻段 · 1.6 GHz</option><option value="2.2">S 頻段 · 2.2 GHz</option><option value="12" selected>Ku 頻段 · 12 GHz</option><option value="20">Ka 頻段 · 20 GHz</option></select></label>' +
    '<div class="presets mono"><span class="dim">快速選擇</span>' +
    '<button data-alt="400">400 km · 太空站高度</button><button data-alt="550">550 km · 寬頻星系</button><button data-alt="780">780 km</button><button data-alt="1200">1,200 km</button></div>' +
    '<canvas id="c-canvas" height="320" aria-label="軌道與覆蓋範圍示意圖"></canvas>' +
    '</div>' +
    '<div class="calc-out mono">' +
    '<div><span>軌道週期</span><b id="o-per">—</b></div>' +
    '<div><span>軌道速度</span><b id="o-vel">—</b></div>' +
    '<div><span>每日繞行圈數</span><b id="o-rev">—</b></div>' +
    '<div><span>正上方單程光行時間</span><b id="o-lat">—</b></div>' +
    '<div><span>最低仰角時的斜距</span><b id="o-slant">—</b></div>' +
    '<div><span>覆蓋半徑（地表）</span><b id="o-foot">—</b></div>' +
    '<div><span>單次過頂最長時間</span><b id="o-pass">—</b></div>' +
    '<div><span>最大都卜勒頻移</span><b id="o-dop">—</b></div>' +
    '</div>' +
    '<div class="calc-note prose"><h3>計算方式</h3><ul>' +
    '<li>週期 T = 2π√(a³/μ)，a = 地球半徑 6,371 km + 高度，μ = 398,600.4418 km³/s²。</li>' +
    '<li>速度 v = √(μ/a)；光行時間以光速 299,792 km/s 計算。</li>' +
    '<li>覆蓋半徑由地心角 λ = arccos(R·cosε / a) − ε 換算，ε 為最低仰角。</li>' +
    '<li>過頂時間為衛星正好通過頭頂時的近似值，未計入地球自轉。</li>' +
    '<li>最大都卜勒頻移 ≈ f · v · (R / a) · cosε / c，發生在最低仰角時。</li>' +
    '</ul><p>這些是理想圓軌道的教學用估算，實際系統還要考慮大氣阻力、地球扁率與天線指向限制。</p></div>' +
    '</div></section>';
  return layout({ path: '/orbit/', title: '軌道計算器', desc: '低軌道衛星軌道計算器：週期、速度、覆蓋範圍、過頂時間與都卜勒頻移。', body: body });
}

/* ---------- 404 ---------- */
function notFound() {
  var body = '<section class="page-head nf"><div class="wrap"><p class="kicker mono">Signal lost · 404</p><h1>訊號遺失</h1>' +
    '<p class="lead">這個頁面不在軌道上。可能已經離軌，或網址打錯了。</p>' +
    '<div class="btns"><a class="btn primary" href="/">回到首頁</a><a class="btn" href="/articles/">看看文章</a></div></div></section>';
  return layout({ title: '找不到頁面', body: body });
}

/* ---------- 建置 ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
mkdir(OUT);
copyDir(path.join(ROOT, 'assets'), path.join(OUT, 'assets'));
copyDir(path.join(ROOT, 'images'), path.join(OUT, 'images'));
copyDir(path.join(ROOT, 'admin'), path.join(OUT, 'admin'));

var posts = loadPosts();
write('index.html', home(posts));
write('articles/index.html', articles(posts));
posts.forEach(function (p, i) { write('posts/' + p.slug + '/index.html', postPage(p, i, posts)); });

var built = [];
{
  pageFiles().forEach(function (f) {
    var s = slugOf(f);
    if (!s || s === 'index' || RESERVED.indexOf(s) >= 0) { console.warn('略過保留名稱的頁面：' + f); return; }
    built.push(docPage(f));
  });
}
write('orbit/index.html', orbitPage());
write('404.html', notFound());
write('_redirects', '/write /admin/#/collections/posts/new 302\n/write/ /admin/#/collections/posts/new 302\n');

console.log('建置完成：' + posts.length + ' 篇文章、' + built.length + ' 個頁面（' + built.join('、') + '）→ dist/');
