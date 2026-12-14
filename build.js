/*
 * ALLEN HSU 研究站：靜態網站產生器（不需安裝任何套件）
 * Cloudflare Pages 建置設定 → 建置命令：node build.js　輸出目錄：dist
 * 新增文章：在 posts/ 資料夾放一個 .md 檔即可，推送後自動重新建置。
 */
var fs = require('fs');
var path = require('path');
var md = require('./assets/md.js');

var SITE = {
  name: 'ALLEN HSU 研究站',
  en: 'ALLEN HSU · LEO RESEARCH STATION',
  author: '徐子倫',
  school: '佛光大學',
  repo: 'hsutl-allen/personal-website',
  branch: 'main',
  desc: 'ALLEN HSU 研究站：低軌道（LEO）衛星通訊、星系架構與軌道力學的研究筆記。由徐子倫於佛光大學建立。'
};

var ROOT = __dirname;
var OUT = path.join(ROOT, 'dist');
var esc = md.esc;

function mkdir(p) { fs.mkdirSync(p, { recursive: true }); }
function write(rel, html) { var f = path.join(OUT, rel); mkdir(path.dirname(f)); fs.writeFileSync(f, html); }
function read(rel) { var f = path.join(ROOT, rel); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : ''; }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  mkdir(dst);
  fs.readdirSync(src).forEach(function (n) {
    var s = path.join(src, n), d = path.join(dst, n);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  });
}
function fmtDate(d) { return String(d || '').replace(/-/g, '.'); }
function readMin(text) { return Math.max(1, Math.round(text.replace(/\s+/g, '').length / 450)); }

/* ---------- 版面 ---------- */
var NAV = [
  ['/', '首頁', 'home'],
  ['/research/', '研究主題', 'research'],
  ['/articles/', '文章', 'articles'],
  ['/orbit/', '軌道計算器', 'orbit'],
  ['/about/', '關於', 'about']
];

function header(active) {
  return '<header class="top"><div class="wrap top-in">' +
    '<a class="logo" href="/" aria-label="' + esc(SITE.name) + ' 首頁"><span class="logo-mark"><i></i></span><b>ALLEN HSU</b><small>研究站</small></a>' +
    '<nav class="nav" id="nav">' +
    NAV.map(function (n) { return '<a href="' + n[0] + '"' + (active === n[2] ? ' class="on" aria-current="page"' : '') + '>' + n[1] + '</a>'; }).join('') +
    '<a class="nav-cta' + (active === 'write' ? ' on' : '') + '" href="/write/">＋ 發布文章</a>' +
    '</nav>' +
    '<div class="utc mono" id="utc">UTC --:--:--</div>' +
    '<button class="menu-btn" id="menu-btn" aria-label="開啟選單" aria-expanded="false" aria-controls="nav"><span></span><span></span><span></span></button>' +
    '</div></header>\n';
}

function footer() {
  return '<footer class="foot"><div class="wrap">' +
    '<div class="foot-grid">' +
    '<div><a class="logo" href="/"><span class="logo-mark"><i></i></span><b>ALLEN HSU</b><small>研究站</small></a>' +
    '<p class="muted">低軌道衛星通訊、星系架構與軌道力學的研究筆記。</p></div>' +
    '<div><p class="mono dim">Navigation</p>' + NAV.map(function (n) { return '<a href="' + n[0] + '">' + n[1] + '</a>'; }).join('') + '<a href="/write/">發布文章</a></div>' +
    '<div><p class="mono dim">Station</p><a href="https://github.com/hsutl-allen" target="_blank" rel="noopener">GitHub · hsutl-allen</a><span>' + SITE.author + ' · ' + SITE.school + '</span><span class="mono status-ok">● Mission status: nominal</span></div>' +
    '</div>' +
    '<div class="foot-bar mono"><span>© ' + new Date().getFullYear() + ' ' + esc(SITE.name) + '</span><span>Deployed on Cloudflare Pages</span></div>' +
    '</div></footer>\n';
}

function layout(o) {
  return '<!DOCTYPE html>\n<html lang="zh-Hant">\n<head>\n<meta charset="UTF-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<title>' + esc(o.title ? o.title + '｜' + SITE.name : SITE.name + '｜低軌道衛星研究') + '</title>\n' +
    '<meta name="description" content="' + esc(o.desc || SITE.desc) + '">\n' +
    '<meta property="og:title" content="' + esc(o.title || SITE.name) + '">\n' +
    '<meta property="og:description" content="' + esc(o.desc || SITE.desc) + '">\n' +
    '<meta name="theme-color" content="#04060b">\n' +
    '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Ccircle cx=%2216%22 cy=%2216%22 r=%227%22 fill=%22%235ee6ff%22/%3E%3Cellipse cx=%2216%22 cy=%2216%22 rx=%2215%22 ry=%225%22 fill=%22none%22 stroke=%22%23ffb547%22 stroke-width=%221.6%22 transform=%22rotate(-25 16 16)%22/%3E%3C/svg%3E">\n' +
    '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n' +
    '<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Space+Grotesk:wght@500;700&family=Noto+Sans+TC:wght@400;500;700;900&display=swap" rel="stylesheet">\n' +
    '<link rel="stylesheet" href="/assets/style.css">\n' +
    '</head>\n<body class="' + (o.cls || '') + '">\n' +
    header(o.active) + '<main id="main">\n' + o.body + '\n</main>\n' + footer() +
    (o.scripts || '') +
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
    var src = fs.readFileSync(path.join(dir, f), 'utf8');
    var p = md.front(src);
    var slug = f.replace(/\.md$/i, '').toLowerCase().replace(/[^a-z0-9\-_]+/g, '-');
    var dm = f.match(/^(\d{4}-\d{2}-\d{2})/);
    var html = md(p.body);
    return {
      file: f,
      slug: slug,
      title: p.meta.title || slug,
      date: p.meta.date || (dm ? dm[1] : ''),
      category: p.meta.category || '未分類',
      summary: p.meta.summary || p.body.replace(/[#>*_\-|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 90),
      cover: p.meta.cover || '',
      draft: /^(true|yes|1)$/i.test(p.meta.draft || ''),
      html: html,
      min: readMin(p.body)
    };
  }).filter(function (p) { return !p.draft; }).sort(function (a, b) {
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
var AREAS = [
  ['01', '星系架構與軌道設計', 'Constellation Design', '軌道高度、傾角與軌道面數量如何決定覆蓋率與衛星數量。'],
  ['02', '星間鏈路與網路路由', 'Inter-Satellite Links', '雷射星間鏈路讓衛星在太空中轉送資料，形成移動的網狀網路。'],
  ['03', '都卜勒頻移與換手', 'Doppler & Handover', '衛星以每秒約 7.6 公里飛行，訊號頻率與連線對象不斷變化。'],
  ['04', '地面站與使用者終端', 'Ground Segment', '相位陣列天線以電子方式追蹤衛星，是平價終端的關鍵。'],
  ['05', '太空碎片與軌道永續', 'Space Sustainability', '大型星系時代，如何避免碰撞並讓退役衛星安全離軌。'],
  ['06', '應用場景', 'Applications', '偏遠地區連網、海事航空、災害應變與物聯網。']
];

function home(posts) {
  var body =
    '<section class="hero">' +
    '<canvas id="globe" aria-hidden="true"></canvas>' +
    '<div class="wrap hero-in">' +
    '<p class="kicker mono"><span class="blink"></span>Low Earth Orbit Research Station</p>' +
    '<h1>ALLEN HSU<br><span class="grad">研究站</span></h1>' +
    '<p class="lead">追蹤 160 到 2,000 公里高空的那一層網路。這裡記錄低軌道（LEO）衛星通訊、星系架構與軌道力學的研究筆記。</p>' +
    '<div class="btns"><a class="btn primary" href="/articles/">閱讀研究文章 →</a><a class="btn" href="/orbit/">開啟軌道計算器</a></div>' +
    '<div class="hero-meta mono"><div><span>Station</span><b>' + SITE.school + ' · 宜蘭</b></div><div><span>Operator</span><b>' + SITE.author + '</b></div><div><span>Logs</span><b>' + posts.length + ' 篇文章</b></div></div>' +
    '</div>' +
    '<div class="scroll-hint mono">Scroll ↓</div>' +
    '</section>' +

    '<section class="stats"><div class="wrap stats-grid">' +
    '<div class="stat reveal"><b>160–2,000<small>km</small></b><span>低軌道的高度範圍</span></div>' +
    '<div class="stat reveal"><b>≈ 7.7<small>km/s</small></b><span>400 km 高度的軌道速度</span></div>' +
    '<div class="stat reveal"><b>88–127<small>min</small></b><span>繞地球一圈所需時間</span></div>' +
    '<div class="stat reveal"><b>≈ 1.8<small>ms</small></b><span>光從地面到正上方 550 km 衛星</span></div>' +
    '</div></section>' +

    '<section class="block"><div class="wrap">' +
    '<div class="sec-head reveal"><span class="mono idx">[01] Research Areas</span><h2>研究主題</h2><a class="sec-link mono" href="/research/">全部主題 →</a></div>' +
    '<div class="areas">' +
    AREAS.map(function (a) {
      return '<a class="area reveal" href="/research/#s' + (+a[0]) + '"><span class="mono area-no">' + a[0] + '</span><h3>' + a[1] + '</h3><p class="mono area-en">' + a[2] + '</p><p>' + a[3] + '</p></a>';
    }).join('') +
    '</div></div></section>' +

    '<section class="block"><div class="wrap lab">' +
    '<div class="lab-text reveal"><span class="mono idx">[02] Orbit Lab</span><h2>即時遙測（模擬）</h2>' +
    '<p class="muted">右側面板是一顆模擬衛星 SIM-1 的即時位置，以 550 km 圓軌道、53° 傾角，用克卜勒公式即時計算。想換成其他高度？打開軌道計算器，拖動滑桿就能看到週期、速度、覆蓋範圍和都卜勒頻移怎麼變化。</p>' +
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
    '<div class="sec-head reveal"><span class="mono idx">[03] Latest Logs</span><h2>最新文章</h2><a class="sec-link mono" href="/articles/">所有文章 →</a></div>' +
    '<div class="posts">' + posts.slice(0, 3).map(card).join('') + '</div>' +
    '</div></section>' +

    '<section class="block"><div class="wrap">' +
    '<div class="cta-box reveal"><div><span class="mono idx">[04] Transmit</span><h2>寫下你的下一份研究紀錄</h2>' +
    '<p class="muted">在「發布文章」頁面撰寫、即時預覽，按下發布後交給 GitHub，約一分鐘後就會出現在網站上。</p></div>' +
    '<a class="btn primary" href="/write/">＋ 發布文章</a></div>' +
    '</div></section>';
  return layout({ active: 'home', body: body, cls: 'home' });
}

/* ---------- 一般頁面（研究主題、關於） ---------- */
function docPage(opt) {
  var src = md.front(read(opt.file));
  var html = md(src.body);
  var toc = [], n = 0;
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, function (_, t) {
    n++;
    toc.push('<a href="#s' + n + '">' + t.replace(/<[^>]+>/g, '') + '</a>');
    return '<h2 id="s' + n + '">' + t + '</h2>';
  });
  var body = pageHead(opt.kicker, esc(src.meta.title || opt.title), esc(src.meta.summary || '')) +
    '<section class="block tight"><div class="wrap doc">' +
    (toc.length ? '<aside class="toc mono"><p class="dim">Contents</p>' + toc.join('') + '</aside>' : '<aside></aside>') +
    '<article class="prose">' + html + '</article>' +
    '</div></section>';
  return layout({ active: opt.active, title: src.meta.title || opt.title, desc: src.meta.summary, body: body });
}

/* ---------- 文章列表 ---------- */
function articles(posts) {
  var cats = [];
  posts.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
  var body = pageHead('[ Logs ] Articles', '研究文章', '低軌道衛星的觀念、技術與議題筆記。共 ' + posts.length + ' 篇。') +
    '<section class="block tight"><div class="wrap">' +
    '<div class="filters mono" id="filters"><button class="on" data-cat="*">全部</button>' +
    cats.map(function (c) { return '<button data-cat="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') +
    '<a class="filters-new" href="/write/">＋ 發布文章</a></div>' +
    '<div class="posts">' + (posts.length ? posts.map(card).join('') : '<p class="muted">還沒有文章，去「發布文章」寫第一篇吧。</p>') + '</div>' +
    '</div></section>';
  return layout({ active: 'articles', title: '研究文章', body: body });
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
    '<div class="post-foot mono"><span>作者 · ' + SITE.author + '</span>' +
    '<a href="https://github.com/' + SITE.repo + '/edit/' + SITE.branch + '/posts/' + encodeURIComponent(p.file) + '" target="_blank" rel="noopener">在 GitHub 編輯這篇 ↗</a></div>' +
    '<nav class="post-nav">' +
    (older ? '<a href="/posts/' + older.slug + '/"><span class="mono">← 上一篇</span>' + esc(older.title) + '</a>' : '<span></span>') +
    (newer ? '<a class="r" href="/posts/' + newer.slug + '/"><span class="mono">下一篇 →</span>' + esc(newer.title) + '</a>' : '<span></span>') +
    '</nav></div>' +
    '</article>';
  return layout({ active: 'articles', title: p.title, desc: p.summary, body: body });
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
  return layout({ active: 'orbit', title: '軌道計算器', desc: '低軌道衛星軌道計算器：週期、速度、覆蓋範圍、過頂時間與都卜勒頻移。', body: body });
}

/* ---------- 發布文章 ---------- */
function writePage(posts) {
  var cats = [];
  posts.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
  ['研究筆記', '入門', '技術', '議題', '站務'].forEach(function (c) { if (cats.indexOf(c) < 0) cats.push(c); });
  var body = pageHead('[ Transmit ] New Log', '發布文章', '在左邊寫，右邊即時預覽。按「發布到 GitHub」後，在 GitHub 頁面按下 Commit changes，約一分鐘後文章就會上線。') +
    '<section class="block tight"><div class="wrap writer" id="writer" data-repo="' + SITE.repo + '" data-branch="' + SITE.branch + '">' +
    '<div class="w-form">' +
    '<label class="field"><span class="mono">標題</span><input id="w-title" type="text" placeholder="例如：星鏈衛星的換手機制觀察" maxlength="120"></label>' +
    '<div class="w-row">' +
    '<label class="field"><span class="mono">分類</span><input id="w-cat" type="text" list="w-cats" placeholder="研究筆記"><datalist id="w-cats">' +
    cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></label>' +
    '<label class="field"><span class="mono">日期</span><input id="w-date" type="date"></label>' +
    '</div>' +
    '<label class="field"><span class="mono">摘要（顯示在文章列表）</span><input id="w-sum" type="text" maxlength="160" placeholder="一兩句話說明這篇文章在講什麼"></label>' +
    '<label class="field"><span class="mono">網址代稱（英文、數字、連字號，可留空）</span><input id="w-slug" type="text" placeholder="例如 starlink-handover"></label>' +
    '<div class="toolbar mono" id="w-tools">' +
    '<button data-md="h2" title="大標題">H2</button><button data-md="h3" title="小標題">H3</button><button data-md="bold" title="粗體"><b>B</b></button><button data-md="italic" title="斜體"><i>I</i></button>' +
    '<button data-md="ul" title="項目清單">• 清單</button><button data-md="ol" title="編號清單">1. 清單</button><button data-md="quote" title="引用">❝ 引用</button>' +
    '<button data-md="link" title="連結">連結</button><button data-md="img" title="圖片">圖片</button><button data-md="table" title="表格">表格</button><button data-md="hr" title="分隔線">—</button>' +
    '</div>' +
    '<label class="field grow"><span class="mono">內文（Markdown 格式）</span><textarea id="w-body" spellcheck="false" placeholder="## 研究背景&#10;&#10;在這裡開始寫……"></textarea></label>' +
    '<div class="w-actions">' +
    '<button class="btn primary" id="w-publish">發布到 GitHub ↗</button>' +
    '<button class="btn" id="w-copy">複製 Markdown</button>' +
    '<button class="btn" id="w-dl">下載 .md</button>' +
    '<button class="btn ghost" id="w-clear">清除草稿</button>' +
    '</div>' +
    '<p class="w-status mono" id="w-status">草稿會自動儲存在這台電腦的瀏覽器裡。</p>' +
    '</div>' +
    '<div class="w-preview"><div class="w-preview-head mono"><span>即時預覽 Preview</span><span id="w-file" class="dim"></span></div>' +
    '<div class="w-card"><div class="post-meta mono"><span class="tag" id="p-cat">研究筆記</span><span id="p-date"></span></div><h1 id="p-title">文章標題</h1><p class="lead" id="p-sum"></p><div class="prose" id="w-preview"></div></div>' +
    '<details class="help"><summary class="mono">Markdown 速查</summary><div class="prose">' +
    '<ul><li><b>## 標題</b>：大標題；<b>### 標題</b>：小標題</li><li><b>**粗體**</b>、<b>*斜體*</b></li><li><b>- 項目</b>：清單；<b>1. 項目</b>：編號清單</li><li><b>&gt; 文字</b>：引用</li><li><b>[文字](https://網址)</b>：連結</li><li><b>![說明](圖片網址)</b>：圖片</li><li>表格用 | 分隔欄位，第二行寫 | --- | --- |</li></ul>' +
    '<p>發布流程：按「發布到 GitHub」→ 確認你已登入 GitHub → 按綠色的 <b>Commit changes</b> → 約一分鐘後上線。若要修改已發布的文章，到文章底部點「在 GitHub 編輯這篇」。</p>' +
    '</div></details>' +
    '</div>' +
    '</div></section>';
  return layout({ active: 'write', title: '發布文章', body: body, cls: 'page-write', scripts: '<script src="/assets/md.js"></script>\n' });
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

var posts = loadPosts();
write('index.html', home(posts));
write('articles/index.html', articles(posts));
posts.forEach(function (p, i) { write('posts/' + p.slug + '/index.html', postPage(p, i, posts)); });
write('research/index.html', docPage({ file: 'pages/research.md', title: '研究主題', kicker: '[ Research ] Areas', active: 'research' }));
write('about/index.html', docPage({ file: 'pages/about.md', title: '關於', kicker: '[ About ] Station', active: 'about' }));
write('orbit/index.html', orbitPage());
write('write/index.html', writePage(posts));
write('404.html', notFound());

console.log('建置完成：' + posts.length + ' 篇文章 → dist/');
