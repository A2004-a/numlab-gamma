/* ---- variable browser ---- */
function varType(v) { return v.fn ? 'function' : isStr(v) ? 'string' : v.b ? 'boolean' : 'constant'; }
function varVal(v) {
  if (v.fn) return hdesc(v);
  if (isStr(v)) return '"' + v.str + '"';
  if (isS(v)) return v.b ? (v.d[0] ? 'T' : 'F') : fmtPlain(v.d[0]);
  if (!v.d.length) return '[]';
  return '[' + v.d.slice(0, 4).map(fmtPlain).join(' ') + (v.d.length > 4 ? ' …' : '') + ']';
}
let varSort = 'name', prevRefs = new Map();
function refreshVars() {
  const box = $('#varList');
  $('#stVars').textContent = globalScope.size + ' variable' + (globalScope.size === 1 ? '' : 's');
  if (!globalScope.size) { box.innerHTML = '<div class="empty-msg">No variables defined.<br>Try: <code>x = 3</code></div>'; prevRefs = new Map(); return; }
  const sz = k => { const v = globalScope.get(k); return v.r * v.c; };
  const keys = [...globalScope.keys()].sort((a, b) => varSort === 'size' ? sz(b) - sz(a) || a.localeCompare(b) : varSort === 'type' ? varType(globalScope.get(a)).localeCompare(varType(globalScope.get(b))) || a.localeCompare(b) : a.localeCompare(b));
  const th = (k, t) => '<th data-s="' + k + '" style="cursor:pointer" title="Sort by ' + t.toLowerCase() + '">' + t + (varSort === k ? ' ▾' : '') + '</th>';
  let h = '<table class="vt"><tr>' + th('name', 'Name') + '<th>Value</th>' + th('size', 'Size') + th('type', 'Type') + '</tr>';
  keys.forEach(k => {
    const v = globalScope.get(k), chg = prevRefs.get(k) !== v;
    h += '<tr data-v="' + esc(k) + '"' + (chg ? ' class="chg"' : '') + '><td>' + esc(k) + '<span class="vx" data-vdel="' + esc(k) + '" title="Delete variable">✕</span></td><td title="' + esc(varVal(v)) + '">' + esc(varVal(v)) + '</td><td>' + v.r + '×' + v.c + '</td><td><span class="ty" data-k="' + esc(varType(v)) + '">' + esc(varType(v)) + '</span></td></tr>';
  });
  box.innerHTML = h + '</table>';
  prevRefs = new Map(globalScope);
}
$('#varList').addEventListener('click', e => {
  const d = e.target.closest('[data-vdel]'); if (d) { globalScope.delete(d.dataset.vdel); refreshVars(); return; }
  const th = e.target.closest('th[data-s]'); if (th) { varSort = th.dataset.s; refreshVars(); }
});
$('#varList').addEventListener('dblclick', e => {
  const tr = e.target.closest('tr[data-v]');
  if (!tr) return;
  const name = tr.dataset.v, v = globalScope.get(name);
  if (!v) return;
  if (v.fn) { modal('Function: ' + name, '<div style="font-family:var(--mono)">' + esc(hdesc(v)) + '</div>', [['Close']]); return; }
  if (isStr(v)) { modal('Variable: ' + name, '<div style="font-family:var(--mono)">' + esc(v.str) + '</div>', [['Close']]); return; }
  const R = Math.min(v.r, 60), C = Math.min(v.c, 20);
  let h = '<table class="grid"><tr><th></th>' + Array.from({ length: C }, (_, j) => '<th>' + (j + 1) + '</th>').join('') + '</tr>';
  for (let i = 0; i < R; i++) {
    h += '<tr><th>' + (i + 1) + '</th>';
    for (let j = 0; j < C; j++) { const x = v.d[i * v.c + j]; h += '<td>' + (v.b ? (x ? 'T' : 'F') : fmtPlain(x)) + '</td>'; }
    h += '</tr>';
  }
  modal('Variable: ' + name + '  (' + v.r + '×' + v.c + ')', h + '</table>' + (v.r > R || v.c > C ? '<p class="empty-msg">Showing the first ' + R + '×' + C + ' elements.</p>' : ''), [['Close']]);
});

