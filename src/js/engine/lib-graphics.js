/* ---------- Step 3: graphics ---------- */
function parsePlotArgs(a, name) {
  if (!a.length) throw Error(name + ': wrong number of input arguments');
  const out = []; let k = 0;
  while (k < a.length) {
    if (isStr(a[k]) || a[k].fn) throw Error(name + ': unexpected argument');
    let x, ys;
    if (k + 1 < a.length && !isStr(a[k + 1])) {
      x = a[k].d; const xm = a[k], ym = a[k + 1]; k += 2;
      if (xm.r > 1 && xm.c > 1) { if (xm.r !== ym.r || xm.c !== ym.c) throw Error(name + ': x and y must have the same size'); const xs = tposRows(rowsOf(xm)); ys = tposRows(rowsOf(ym)); x = { m: xs }; }
      else if (ym.r === x.length && ym.c > 1) ys = tposRows(rowsOf(ym));
      else if (ym.c === x.length && ym.r > 1) ys = rowsOf(ym);
      else ys = [ym.d];
    } else { ys = a[k].r > 1 && a[k].c > 1 ? tposRows(rowsOf(a[k])) : [a[k].d]; x = ys[0].map((_, j) => j + 1); k++; }
    let style = null; if (k < a.length && isStr(a[k])) { style = parseStyle(a[k].str); k++; }
    ys.forEach((y, j) => { const X = x.m ? x.m[j] : x; if (X.length !== y.length) throw Error(name + ': x and y must have the same number of elements'); out.push({ x: X.slice(), y: y.slice(), style: style && ys.length > 1 ? { ...style } : style, kind: 'line' }); });
  }
  return out;
}
const styleArg = a => { const q = a.find(isStr); return q ? parseStyle(q.str) : null; };
Object.assign(F, {
  plot: a => { const ax = AX(); parsePlotArgs(a, 'plot').forEach(sr => ax.series.push(sr)); Hooks.fig(); return null; },
  semilogx: a => { AX().logx = true; return F.plot(a); },
  semilogy: a => { AX().logy = true; return F.plot(a); },
  loglog: a => { AX().logx = true; AX().logy = true; return F.plot(a); },
  scatter: a => {
    const x = a[0].d, y = a[1].d; if (x.length !== y.length) throw Error('scatter: x and y must have the same number of elements');
    const st = styleArg(a) || {}; AX().series.push({ x: x.slice(), y: y.slice(), kind: 'line', style: { color: st.color || null, marker: st.marker || 'o', line: null } }); Hooks.fig(); return null;
  },
  bar: a => {
    const nums = a.filter(v => !isStr(v)), y = (nums[1] || nums[0]).d, x = nums[1] ? nums[0].d : y.map((_, j) => j + 1);
    if (x.length !== y.length) throw Error('bar: x and y must have the same number of elements');
    AX().series.push({ x: x.slice(), y: y.slice(), kind: 'bar', style: styleArg(a) }); Hooks.fig(); return null;
  },
  hist: a => {
    const d = a[0].d.filter(isFinite), nb = a[1] && !isStr(a[1]) ? num(a[1], 'hist') : 10;
    if (!d.length) throw Error('hist: no data'); const lo = NLMXMIN(d), hi = NLMXMAX(d), w = (hi - lo) / nb || 1, cnt = new Array(nb).fill(0);
    d.forEach(v => { cnt[Math.min(nb - 1, Math.floor((v - lo) / w))]++; });
    AX().series.push({ x: cnt.map((_, k) => lo + (k + 0.5) * w), y: cnt, kind: 'bar', w: w, style: styleArg(a) }); Hooks.fig(); return null;
  },
  imagesc: a => { if (isStr(a[0])) throw Error('imagesc: numeric matrix expected'); AX().image = { r: a[0].r, c: a[0].c, d: a[0].d.slice() }; Hooks.fig(); return null; },
  axis: a => {
    const ax = AX(), v = a[0];
    if (v && isStr(v)) { if (v.str === 'equal') ax.equal = true; else if (v.str === 'tight' || v.str === 'auto') { ax.xl = null; ax.yl = null; ax.equal = false; ax.view = null; } }
    else if (v && v.d.length >= 4) { ax.xl = [v.d[0], v.d[1]]; ax.yl = [v.d[2], v.d[3]]; ax.view = null; }
    Hooks.fig(); return null;
  },
  xlim: a => { const ax = AX(); ax.xl = a[0].d.length >= 2 ? [a[0].d[0], a[0].d[1]] : null; ax.view = null; Hooks.fig(); return null; },
  ylim: a => { const ax = AX(); ax.yl = a[0].d.length >= 2 ? [a[0].d[0], a[0].d[1]] : null; ax.view = null; Hooks.fig(); return null; },
  text: a => { AX().texts.push({ x: num(a[0], 'text'), y: num(a[1], 'text'), s: toS(a[2]) }); Hooks.fig(); return null; },
  subplot: a => {
    let m, n, k;
    if (a.length === 1) { const v = num(a[0], 'subplot'); m = Math.floor(v / 100); n = Math.floor(v / 10) % 10; k = v % 10; }
    else { m = num(a[0], 'subplot'); n = num(a[1], 'subplot'); k = num(a[2], 'subplot'); }
    if (m < 1 || n < 1 || k < 1 || k > m * n) throw Error('subplot: index out of range');
    if (m !== fig.rows || n !== fig.cols) { fig.rows = m; fig.cols = n; fig.axs = new Array(m * n).fill(null); }
    fig.cur = k - 1; AX(); Hooks.fig(); return null;
  },
  clf: () => { fig.rows = 1; fig.cols = 1; fig.cur = 0; fig.axs = [blankAx()]; Hooks.fig(); return null; },
  title: a => { AX().title = toS(a[0]); Hooks.fig(); return null; },
  xlabel: a => { AX().xlabel = toS(a[0]); Hooks.fig(); return null; },
  ylabel: a => { AX().ylabel = toS(a[0]); Hooks.fig(); return null; },
  legend: a => { AX().legend = a.map(toS); Hooks.fig(); return null; },
  xgrid: () => { const ax = AX(); ax.grid = !ax.grid; Hooks.fig(); return null; },
  meshgrid: a => FM.meshgrid(a)[0]
});
F.plot2d = F.plot; F.grid = F.xgrid;
FM.meshgrid = a => { const x = a[0].d, y = (a[1] || a[0]).d, X = [], Y = []; y.forEach(yv => x.forEach(xv => { X.push(xv); Y.push(yv); })); return [M(y.length, x.length, X), M(y.length, x.length, Y)]; };

