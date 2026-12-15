/*
 * 管理後台：在文章／頁面編輯器的「＋」選單加入「表格」。
 * 標題列與資料列用 | 分隔欄位，資料列每行一列；儲存時會轉成標準 Markdown 表格。
 */
(function () {
  function cells(line) {
    return String(line).trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
  }
  function isSep(line) { return /^\s*\|?\s*:?-{2,}/.test(line); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function parse(data) {
    var head = cells(data.header || '欄位一 | 欄位二');
    var rows = String(data.rows || '').split(/\r?\n/).filter(function (l) { return l.trim(); }).map(cells);
    var n = head.length;
    rows.forEach(function (r) { if (r.length > n) n = r.length; });
    function pad(r) { while (r.length < n) r.push(''); return r; }
    return { head: pad(head), rows: rows.map(pad), n: n };
  }

  var TABLE = window.ALLEN_TABLE = {
    id: 'table',
    label: '表格',
    fields: [
      { name: 'header', label: '標題列（欄位之間用 | 分隔）', widget: 'string', default: '項目 | 數值 | 說明' },
      { name: 'rows', label: '資料列（每一行是一列，欄位之間用 | 分隔）', widget: 'text', default: '軌道高度 | 550 km | 寬頻星系常見高度\n軌道速度 | 7.59 km/s | 約每小時 27,000 公里' }
    ],
    pattern: /^(\|[^\n]*\|[ \t]*(?:\n\|[^\n]*\|[ \t]*)+)$/m,
    fromBlock: function (match) {
      var lines = match[1].split('\n');
      return {
        header: cells(lines[0]).join(' | '),
        rows: lines.slice(1).filter(function (l) { return !isSep(l); }).map(function (l) { return cells(l).join(' | '); }).join('\n')
      };
    },
    toBlock: function (data) {
      var t = parse(data);
      var line = function (r) { return '| ' + r.join(' | ') + ' |'; };
      var sep = [];
      for (var i = 0; i < t.n; i++) sep.push('---');
      return [line(t.head), line(sep)].concat(t.rows.map(line)).join('\n');
    },
    toPreview: function (data) {
      var t = parse(data);
      return '<table><thead><tr>' + t.head.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        t.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table>';
    }
  };

  if (window.CMS) window.CMS.registerEditorComponent(TABLE);
})();
