/* ---------- builtin functions ---------- */
const num = (m, name) => { if (!m || isStr(m) || !isS(m)) throw Error(name + ': scalar argument expected'); return m.d[0]; };
const fillM = (a, v, name) => { const r = num(a[0], name), c = a[1] ? num(a[1], name) : r; return M(r, c, new Array(r * c).fill(v)); };
const un = (f, name) => a => { if (!a[0] || isStr(a[0])) throw Error(name + ': wrong type for argument #1'); return map(a[0], f); };
const fact = n => { if (n !== n) return NaN; let r = 1; for (let k = 2, e = Math.min(n, 171); k <= e; k++) r *= k; return r; }; // 171! is Inf already
function parseStyle(s) {
  const cols = { r: '#d62728', g: '#2ca02c', b: '#1f3fff', k: '#111111', m: '#c026d3', c: '#0891b2', y: '#ca8a04' };
  let line = null;
  if (s.includes('--')) line = '--'; else if (s.includes('-.')) line = '-.'; else if (s.includes(':')) line = ':'; else if (s.includes('-')) line = '-';
  const mk = s.replace(/--|-\.|[-:]/g, '').match(/[o*+x.]/);
  const cm = s.match(/[rgbkmcy]/);
  return { color: cm ? cols[cm[0]] : null, marker: mk ? mk[0] : null, line: line || (mk ? null : '-') };
}
const F = Object.assign(Object.create(null), {
  sin: un(Math.sin, 'sin'), cos: un(Math.cos, 'cos'), tan: un(Math.tan, 'tan'),
  asin: un(Math.asin, 'asin'), acos: un(Math.acos, 'acos'), atan: un(Math.atan, 'atan'),
  sinh: un(Math.sinh, 'sinh'), cosh: un(Math.cosh, 'cosh'), tanh: un(Math.tanh, 'tanh'),
  exp: un(Math.exp, 'exp'), log: un(Math.log, 'log'), log10: un(Math.log10, 'log10'), log2: un(Math.log2, 'log2'),
  sqrt: un(Math.sqrt, 'sqrt'), abs: un(Math.abs, 'abs'), sign: un(Math.sign, 'sign'),
  floor: un(Math.floor, 'floor'), ceil: un(Math.ceil, 'ceil'), round: un(x => x < 0 ? -Math.round(-x) : Math.round(x), 'round'), fix: un(Math.trunc, 'fix'),
  factorial: un(fact, 'factorial'),
  atan2: a => elem(a[0], a[1], Math.atan2),
  modulo: a => elem(a[0], a[1], (x, y) => x - y * Math.trunc(x / y)),
  pmodulo: a => elem(a[0], a[1], (x, y) => { y = Math.abs(y); return x - y * Math.floor(x / y); }),
  mod: a => elem(a[0], a[1], (x, y) => x - y * Math.floor(x / y)),
  rem: a => elem(a[0], a[1], (x, y) => x % y),
  linspace: a => { const lo = num(a[0], 'linspace'), hi = num(a[1], 'linspace'), n = a[2] ? num(a[2], 'linspace') : 100; return M(1, n, Array.from({ length: n }, (_, i) => n === 1 ? hi : lo + (hi - lo) * i / (n - 1))); },
  zeros: a => fillM(a, 0, 'zeros'), ones: a => fillM(a, 1, 'ones'),
  eye: a => { const r = num(a[0], 'eye'), c = a[1] ? num(a[1], 'eye') : r; return M(r, c, Array.from({ length: r * c }, (_, i) => Math.floor(i / c) === i % c ? 1 : 0)); },
  rand: a => { const r = a[0] && !isStr(a[0]) ? num(a[0], 'rand') : 1, c = a[1] ? num(a[1], 'rand') : r; return M(r, c, Array.from({ length: r * c }, Math.random)); },
  diag: a => { const v = a[0]; if (v.r === 1 || v.c === 1) { const n = v.d.length; return M(n, n, Array.from({ length: n * n }, (_, k) => Math.floor(k / n) === k % n ? v.d[k % n] : 0)); } const n = Math.min(v.r, v.c); return M(n, 1, Array.from({ length: n }, (_, k) => v.d[k * v.c + k])); },
  size: a => {
    const x = a[0];
    if (a[1]) { const k = isStr(a[1]) ? (a[1].str === 'r' ? 1 : 2) : num(a[1], 'size'); return S(k === 1 ? x.r : x.c); }
    return M(1, 2, [x.r, x.c]);
  },
  length: a => isStr(a[0]) ? S(a[0].str.length) : S(Math.max(a[0].r * a[0].c === 0 ? 0 : Math.max(a[0].r, a[0].c))),
  numel: a => S(a[0].d.length),
  isempty: a => BOOL(!isStr(a[0]) && a[0].d.length === 0),
  sum: a => S(a[0].d.reduce((s, x) => s + x, 0)),
  prod: a => S(a[0].d.reduce((s, x) => s * x, 1)),
  mean: a => S(a[0].d.reduce((s, x) => s + x, 0) / a[0].d.length),
  median: a => { const s = a[0].d.slice().sort((x, y) => x - y), n = s.length; return S(n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2); },
  stdev: a => { const d = a[0].d, n = d.length, mu = d.reduce((s, x) => s + x, 0) / n; return S(Math.sqrt(d.reduce((s, x) => s + (x - mu) * (x - mu), 0) / (n - 1))); },
  std: a => F.stdev(a),
  cumsum: a => { let s = 0; return map(a[0], x => (s += x)); },
  cumprod: a => { let s = 1; return map(a[0], x => (s *= x)); },
  diff: a => { const d = a[0].d; const r = []; for (let k = 1; k < d.length; k++) r.push(d[k] - d[k - 1]); return M(1, r.length, r); },
  max: a => a[1] && !isStr(a[1]) ? elem(a[0], a[1], Math.max) : S(NLMXMAX(a[0].d)),
  min: a => a[1] && !isStr(a[1]) ? elem(a[0], a[1], Math.min) : S(NLMXMIN(a[0].d)),
  any: a => BOOL(a[0].d.some(x => x !== 0)), all: a => BOOL(a[0].d.every(x => x !== 0)),
  find: a => { const r = []; a[0].d.forEach((x, k) => { if (x !== 0) r.push(k + 1); }); return r.length ? M(1, r.length, r) : M(0, 0, []); },
  sort: a => {
    const v = a[0], desc = a[1] && isStr(a[1]) && a[1].str === 'd';
    return M(v.r, v.c, v.d.slice().sort((x, y) => desc ? y - x : x - y));
  },
  norm: a => S(Math.sqrt(a[0].d.reduce((s, x) => s + x * x, 0))),
  dot: a => S(a[0].d.reduce((s, x, k) => s + x * a[1].d[k], 0)),
  det: a => S(det(a[0])), inv: a => inv(a[0]), transpose: a => transpose(a[0]),
  trace: a => { let s = 0; for (let k = 0; k < Math.min(a[0].r, a[0].c); k++) s += a[0].d[k * a[0].c + k]; return S(s); },
  typeof: a => STR(a[0].fn ? 'function' : isStr(a[0]) ? 'string' : a[0].b ? 'boolean' : 'constant'),
  string: a => STR(a[0].d.length === 1 || isStr(a[0]) ? toS(a[0]) : a[0].d.map(fmtPlain).join(' ')),
  num2str: a => F.string(a),
  upper: a => STR(a[0].str.toUpperCase()), lower: a => STR(a[0].str.toLowerCase()),
  strcat: a => STR(a.map(toS).join('')),
  strlen: a => S(a[0].str.length),
  disp: a => { a.forEach(v => Hooks.emit(dispStr(v))); return null; },
  printf: a => { if (!a.length || !isStr(a[0])) throw Error('printf: format string expected'); Hooks.write(sprintfJS(a[0].str, a.slice(1))); return null; },
  mprintf: a => F.printf(a),
  sprintf: a => { if (!a.length || !isStr(a[0])) throw Error('sprintf: format string expected'); return STR(sprintfJS(a[0].str, a.slice(1))); },
  msprintf: a => F.sprintf(a),
  error: a => { throw Error(a.length ? toS(a[0]) : 'error'); },
  tic: () => { tic0 = Date.now(); return null; },
  toc: () => S((Date.now() - tic0) / 1000),
  clc: () => { Hooks.clc(); return null; },
  clear: () => { scope.clear(); return null; },
  who: () => { Hooks.emit(' Your variables are:\n\n ' + [...scope.keys()].join('  ') + '\n'); return null; },
  help: () => { Hooks.help(); return null; },
  ver: () => { Hooks.emit(' NumLab Gamma by amiyo, version ' + VERSION); return null; },
  pwd: () => STR('/home/user/numlab-gamma'),
  ls: () => { Hooks.emit(Hooks.fsList().join('  ')); return null; },
  dir: () => F.ls(),
  exec: a => {
    const nm = toS(a[0]), txt = Hooks.fsGet(nm);
    if (txt === null || txt === undefined) throw Error('exec: file not found: ' + nm);
    execText(txt); return null;
  },
  /* graphics */
  plot: a => {
    if (!a.length) throw Error('plot: wrong number of input arguments');
    let k = 0;
    while (k < a.length) {
      if (isStr(a[k])) throw Error('plot: unexpected string argument');
      let x, y;
      if (k + 1 < a.length && !isStr(a[k + 1])) { x = a[k].d; y = a[k + 1].d; k += 2; }
      else { y = a[k].d; x = y.map((_, j) => j + 1); k += 1; }
      if (x.length !== y.length) throw Error('plot: x and y must have the same number of elements');
      let style = null;
      if (k < a.length && isStr(a[k])) { style = parseStyle(a[k].str); k++; }
      fig.series.push({ x: x.slice(), y: y.slice(), style: style });
    }
    Hooks.fig(); return null;
  },
  clf: () => { fig.series = []; fig.title = ''; fig.xlabel = ''; fig.ylabel = ''; fig.legend = null; Hooks.fig(); return null; },
  title: a => { fig.title = toS(a[0]); Hooks.fig(); return null; },
  xlabel: a => { fig.xlabel = toS(a[0]); Hooks.fig(); return null; },
  ylabel: a => { fig.ylabel = toS(a[0]); Hooks.fig(); return null; },
  legend: a => { fig.legend = a.map(toS); Hooks.fig(); return null; },
  xgrid: () => { fig.grid = !fig.grid; Hooks.fig(); return null; },
  grid: () => F.xgrid(),
  figure: () => { Hooks.fig(); return null; }
});
F.plot2d = F.plot;
const FM = Object.assign(Object.create(null), {
  size_old: a => [S(a[0].r), S(a[0].c)],
  size: a => [S(a[0].r), S(a[0].c)],
  max: a => { const d = a[0].d, m = NLMXMAX(d); return [S(m), S(d.indexOf(m) + 1)]; },
  min: a => { const d = a[0].d, m = NLMXMIN(d); return [S(m), S(d.indexOf(m) + 1)]; },
  sort: a => {
    const v = a[0], desc = a[1] && isStr(a[1]) && a[1].str === 'd';
    const idx = v.d.map((x, k) => k).sort((p, q) => desc ? v.d[q] - v.d[p] : v.d[p] - v.d[q]);
    return [M(v.r, v.c, idx.map(k => v.d[k])), M(v.r, v.c, idx.map(k => k + 1))];
  }
});

