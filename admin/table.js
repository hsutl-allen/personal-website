/*
 * 管理後台：在文章／頁面編輯器的「＋」選單加入「表格」。
 * 先選欄數、列數，再直接在格子裡填內容；儲存時會轉成標準 Markdown 表格。
 */
(function () {
  var MAX_COLS = 10, MAX_ROWS = 30;

  function cells(line) {
    return String(line).trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); });
  }
  function isSep(line) { return /^\s*\|?\s*:?-{2,}/.test(line); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function get(data, k) { return data && typeof data.get === 'function' ? data.get(k) : data && data[k]; }

  /* Markdown 表格 ⇄ 二維陣列（第 0 列是標題列） */
  function parse(md) {
    var lines = String(md || '').split(/\r?\n/).filter(function (l) { return /^\s*\|/.test(l) && !isSep(l); });
    if (!lines.length) return null;
    var grid = lines.map(cells), n = 0;
    grid.forEach(function (r) { if (r.length > n) n = r.length; });
    grid.forEach(function (r) { while (r.length < n) r.push(''); });
    if (grid.length < 2) grid.push(blankRow(n));
    return grid;
  }
  function blankRow(n) { var r = []; for (var i = 0; i < n; i++) r.push(''); return r; }
  function blank(cols, rows) {
    var g = [];
    for (var r = 0; r <= rows; r++) g.push(blankRow(cols));
    for (var c = 0; c < cols; c++) g[0][c] = '標題 ' + (c + 1);
    return g;
  }
  function toMd(grid) {
    var n = grid[0].length, sep = [];
    for (var i = 0; i < n; i++) sep.push('---');
    var line = function (r) { return '| ' + r.map(function (c) { return String(c || '').replace(/\|/g, '｜').replace(/\s*\n\s*/g, ' ').trim(); }).join(' | ') + ' |'; };
    return [line(grid[0]), line(sep)].concat(grid.slice(1).map(line)).join('\n');
  }
  function resize(grid, cols, rows) {
    var out = [];
    for (var r = 0; r <= rows; r++) {
      var src = grid[r] || [], row = [];
      for (var c = 0; c < cols; c++) row.push(src[c] !== undefined ? src[c] : (r === 0 ? '標題 ' + (c + 1) : ''));
      out.push(row);
    }
    return out;
  }
  function toHtml(md) {
    var g = parse(md);
    if (!g) return '';
    return '<table><thead><tr>' + g[0].map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      g.slice(1).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table>';
  }

  var api = window.ALLEN_TABLE = { parse: parse, toMd: toMd, resize: resize, blank: blank, toHtml: toHtml };

  if (!window.CMS || !window.createClass || !window.h) return;
  var h = window.h;

  /* 表格格子編輯器（自訂欄位） */
  var TableGrid = window.createClass({
    getInitialState: function () {
      return { grid: parse(this.props.value) || blank(3, 3) };
    },
    componentDidMount: function () {
      if (!this.props.value) this.props.onChange(toMd(this.state.grid));
    },
    emit: function (grid) {
      this.setState({ grid: grid });
      this.props.onChange(toMd(grid));
    },
    setSize: function (cols, rows) {
      cols = Math.max(1, Math.min(MAX_COLS, cols));
      rows = Math.max(1, Math.min(MAX_ROWS, rows));
      this.emit(resize(this.state.grid, cols, rows));
    },
    setCell: function (r, c, v) {
      var g = this.state.grid.map(function (row) { return row.slice(); });
      g[r][c] = v;
      this.emit(g);
    },
    render: function () {
      var self = this, g = this.state.grid, cols = g[0].length, rows = g.length - 1;
      function options(max) {
        var o = [];
        for (var i = 1; i <= max; i++) o.push(h('option', { key: i, value: i }, String(i)));
        return o;
      }
      var selStyle = { padding: '6px 10px', borderRadius: '6px', border: '1px solid #c7cdd8', fontSize: '15px', background: '#fff' };
      var btnStyle = { padding: '6px 10px', borderRadius: '6px', border: '1px solid #c7cdd8', background: '#f3f5f9', cursor: 'pointer', fontSize: '13px' };
      var cellStyle = function (head) {
        return { width: '100%', minWidth: '90px', boxSizing: 'border-box', padding: '7px 9px', fontSize: '14px', border: '1px solid #c7cdd8', borderRadius: '4px',
          fontWeight: head ? 700 : 400, background: head ? '#e8f7fb' : '#fff' };
      };
      return h('div', { className: this.props.classNameWrapper, style: { padding: '14px' } },
        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', marginBottom: '12px' } },
          h('label', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, '欄數',
            h('select', { value: cols, style: selStyle, onChange: function (e) { self.setSize(+e.target.value, rows); } }, options(MAX_COLS))),
          h('label', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, '列數（不含標題列）',
            h('select', { value: rows, style: selStyle, onChange: function (e) { self.setSize(cols, +e.target.value); } }, options(MAX_ROWS))),
          h('span', { style: { display: 'flex', gap: '6px' } },
            h('button', { type: 'button', style: btnStyle, onClick: function () { self.setSize(cols + 1, rows); } }, '＋ 欄'),
            h('button', { type: 'button', style: btnStyle, onClick: function () { self.setSize(cols - 1, rows); } }, '－ 欄'),
            h('button', { type: 'button', style: btnStyle, onClick: function () { self.setSize(cols, rows + 1); } }, '＋ 列'),
            h('button', { type: 'button', style: btnStyle, onClick: function () { self.setSize(cols, rows - 1); } }, '－ 列'))
        ),
        h('div', { style: { overflowX: 'auto' } },
          h('table', { style: { borderCollapse: 'separate', borderSpacing: '4px', width: '100%' } },
            h('tbody', null, g.map(function (row, r) {
              return h('tr', { key: r }, row.map(function (cell, c) {
                return h('td', { key: c, style: { padding: 0 } },
                  h('input', {
                    type: 'text', value: cell, style: cellStyle(r === 0),
                    placeholder: r === 0 ? '標題' : '',
                    'aria-label': (r === 0 ? '標題列' : '第 ' + r + ' 列') + '，第 ' + (c + 1) + ' 欄',
                    onChange: function (e) { self.setCell(r, c, e.target.value); }
                  }));
              }));
            }))
          )
        ),
        h('p', { style: { margin: '10px 0 0', fontSize: '12px', color: '#6b7280' } }, '第一列（淺藍色）是標題列。減少欄數或列數時，被移除的格子內容會一起刪除。')
      );
    }
  });

  window.CMS.registerWidget('tablegrid', TableGrid);

  window.CMS.registerEditorComponent({
    id: 'table',
    label: '表格',
    fields: [{ name: 'table', label: '表格：先選欄數與列數，再填入內容', widget: 'tablegrid' }],
    pattern: /^(\|[^\n]*\|[ \t]*(?:\n\|[^\n]*\|[ \t]*)+)$/m,
    fromBlock: function (match) { return { table: match[1] }; },
    toBlock: function (data) { return get(data, 'table') || toMd(blank(3, 3)); },
    toPreview: function (data) { return toHtml(get(data, 'table') || toMd(blank(3, 3))); }
  });
})();
