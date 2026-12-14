/* 迷你 Markdown 轉換器：網站建置（Node）與「發布文章」頁的即時預覽（瀏覽器）共用 */
(function (root) {
  var TICK = String.fromCharCode(96), FENCE = TICK + TICK + TICK, MARK = '\u0001';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function safeUrl(u) {
    return /^\s*(javascript|data|vbscript):/i.test(u) ? '#' : u;
  }

  function inline(s) {
    var keep = [];
    function stash(html) { keep.push(html); return MARK + (keep.length - 1) + MARK; }
    s = s.replace(new RegExp(TICK + '([^' + TICK + ']+)' + TICK, 'g'), function (_, c) {
      return stash('<code>' + esc(c) + '</code>');
    });
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, u) {
      return stash('<img src="' + esc(safeUrl(u)) + '" alt="' + esc(alt) + '" loading="lazy">');
    });
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) {
      var ext = /^https?:/i.test(u);
      return stash('<a href="' + esc(safeUrl(u)) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(t) + '</a>');
    });
    s = esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(new RegExp(MARK + '(\\d+)' + MARK, 'g'), function (_, i) { return keep[+i]; });
    return s;
  }

  function cells(r) {
    return r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
  }

  function md(src) {
    var lines = String(src || '').replace(/\r\n?/g, '\n').split('\n');
    var out = [], para = [], i = 0, m;
    function flush() {
      if (para.length) { out.push('<p>' + inline(para.join(' ')) + '</p>'); para = []; }
    }
    while (i < lines.length) {
      var t = lines[i].trim();
      if (t.indexOf(FENCE) === 0) {
        flush();
        var lang = t.slice(3).trim(), buf = [];
        i++;
        while (i < lines.length && lines[i].trim().indexOf(FENCE) !== 0) { buf.push(lines[i]); i++; }
        i++;
        out.push('<pre><code' + (lang ? ' data-lang="' + esc(lang) + '"' : '') + '>' + esc(buf.join('\n')) + '</code></pre>');
        continue;
      }
      if (!t) { flush(); i++; continue; }
      if ((m = t.match(/^(#{1,4})\s+(.+)$/))) {
        flush();
        var n = m[1].length;
        out.push('<h' + n + '>' + inline(m[2]) + '</h' + n + '>');
        i++; continue;
      }
      if (/^(-{3,}|\*{3,}|_{3,})$/.test(t)) { flush(); out.push('<hr>'); i++; continue; }
      if (/^>/.test(t)) {
        flush();
        var q = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { q.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out.push('<blockquote>' + md(q.join('\n')) + '</blockquote>');
        continue;
      }
      if (/^[-*+]\s+/.test(t)) {
        flush();
        var ul = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) { ul.push('<li>' + inline(lines[i].replace(/^\s*[-*+]\s+/, '')) + '</li>'); i++; }
        out.push('<ul>' + ul.join('') + '</ul>');
        continue;
      }
      if (/^\d+[.)]\s+/.test(t)) {
        flush();
        var ol = [];
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { ol.push('<li>' + inline(lines[i].replace(/^\s*\d+[.)]\s+/, '')) + '</li>'); i++; }
        out.push('<ol>' + ol.join('') + '</ol>');
        continue;
      }
      if (/^\|/.test(t)) {
        flush();
        var rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        var head = cells(rows[0]);
        var body = rows.slice(1).filter(function (r) { return !/^\s*\|?\s*:?-{2,}/.test(r); });
        out.push('<div class="table"><table><thead><tr>' +
          head.map(function (c) { return '<th>' + inline(c) + '</th>'; }).join('') +
          '</tr></thead><tbody>' +
          body.map(function (r) { return '<tr>' + cells(r).map(function (c) { return '<td>' + inline(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
          '</tbody></table></div>');
        continue;
      }
      para.push(t);
      i++;
    }
    flush();
    return out.join('\n');
  }

  function unquote(v) {
    v = v.trim();
    if (/^'[\s\S]*'$/.test(v)) return v.slice(1, -1).replace(/''/g, "'");
    if (/^"[\s\S]*"$/.test(v)) { try { return JSON.parse(v); } catch (e) { return v.slice(1, -1); } }
    return v;
  }

  /* 讀取文章開頭的 --- 設定區（支援後台寫入的引號與多行格式） */
  function front(src) {
    var s = String(src || '');
    if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1);
    var m = s.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    var meta = {};
    if (!m) return { meta: meta, body: s };
    var lines = m[1].split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var kv = lines[i].match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
      if (!kv) continue;
      var v = kv[2];
      if (/^[>|][+-]?$/.test(v.trim())) {
        var fold = v.trim().charAt(0) === '>', buf = [];
        while (i + 1 < lines.length && (/^\s+/.test(lines[i + 1]) || lines[i + 1] === '')) { i++; buf.push(lines[i].trim()); }
        v = buf.join(fold ? ' ' : '\n').trim();
      } else {
        while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) { i++; v += ' ' + lines[i].trim(); }
        v = unquote(v);
      }
      meta[kv[1]] = v;
    }
    return { meta: meta, body: m[2] };
  }

  md.esc = esc;
  md.inline = inline;
  md.front = front;
  if (typeof module !== 'undefined' && module.exports) module.exports = md;
  else root.MD = md;
})(this);
