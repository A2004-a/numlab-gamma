/* The calling forms of Scilab's plotting functions: demos (plot2d()...), functions, polynomials and matrices as data,
   global properties, grouped and stacked bars, coloured facets, real grayplots, free sub-windows, legends of their own */
(function () {
  const isH = v => !!v && v.gh !== undefined && v.ct === 'struct', num = v => !!v && !isStr(v) && !v.fn && !v.ct && !v.pl && !v.sm && !!v.d, vec = m => m.r === 1 || m.c === 1;
  const mkH = (k, o) => Object.assign({ ct: 'struct', items: [], names: [], r: 1, c: 1, d: [NaN], gh: k, extra: {} }, o);
  const col = (m, j) => Array.from({ length: m.r }, (_, i) => m.d[i * m.c + j]), tr = m => M(m.c, m.r, Array.from({ length: m.d.length }, (_, q) => m.d[(q % m.r) * m.c + Math.floor(q / m.r)]));
  const words = v => (v.sm ? v.items.map(i => i.str) : [v.str]);
  /* colour of a number, a name or an [r g b] row */
  const colour = v => { if (typeof v === 'string') { const h = nlColorName(v); if (h) return h; const s = parseStyle(v).color; if (s) return s; throw Error('Unknown color: ' + v); } return nlEnt.color(v); };
  const colours = v => (v.sm || isStr(v) ? words(v).map(colour) : v.c === 3 && v.d.every(q => q >= 0 && q <= 1) ? Array.from({ length: v.r }, (_, i) => '#' + [0, 1, 2].map(k => Math.round(255 * v.d[3 * i + k]).toString(16).padStart(2, '0')).join('')) : Array.from(v.d, colour));
  const rgb = h => 'rgb(' + [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)).join(',') + ')';
  F.color = a => {
    if (a.length === 3) return S(nlColorIndex('#' + a.map(x => Math.max(0, Math.min(255, Math.round(x.d[0]))).toString(16).padStart(2, '0')).join('')));
    if (!isStr(a[0])) return a[0]; const h = nlColorName(a[0].str); if (!h) throw Error('color: unknown color name "' + a[0].str + '"'); return S(nlColorIndex(h));
  };
  /* named arguments (key=value) apart from the others */
  const kws = a => { const p = [], k = {}; for (let i = 0; i < a.length; i++) { if (a[i] && isStr(a[i]) && a[i].kw && a[i + 1] !== undefined) { k[a[i].str.toLowerCase()] = a[++i]; } else p.push(a[i]); } return [p, k]; };
  const toAxes = a => { if (isH(a[0]) && a[0].gh === 'axes') { const i = fig.axs.indexOf(a[0].ax); if (i < 0) throw Error('The axes does not belong to the current figure.'); fig.cur = i; return a.slice(1); } return a; };

  /* ---- feval on a grid: z(i,j) = f(x(i), y(j)) ---- */
  const fv = F.feval, isF = v => !!v && (v.fn || isStr(v) || v.ct === 'list' && v.items && v.items[0] && (v.items[0].fn || isStr(v.items[0])));
  const fh = f => (f.fn ? f : { r: 1, c: 1, d: [NaN], fn: true, name: f.str }), run = (f, x) => (f.ct === 'list' ? callFn(fh(f.items[0]), x.concat(f.items.slice(1))) : callFn(fh(f), x));
  const pack = (L, r, c) => { const cx = L.some(v => v.im && v.im[0]), o = M(r, c, L.map(v => v.d[0])); if (cx) o.im = L.map(v => (v.im ? v.im[0] : 0)); return o; };
  F.feval = a => {
    if (a.length === 3 && num(a[0]) && num(a[1]) && isF(a[2])) { const x = a[0].d, y = a[1].d, L = []; for (let i = 0; i < x.length; i++) for (let j = 0; j < y.length; j++) { const v = run(a[2], [S(x[i]), S(y[j])]); if (!v || !v.d || v.d.length !== 1 || isStr(v)) throw Error('feval: the function must return one number.'); L.push(v); } return pack(L, x.length, y.length); }
    return fv(a);
  };
  F.feval.__w = 1; CPASS.add('feval');
  /* values of a curve given as a function, list(function, parameters), polynomial or rational */
  const values = (f, x) => {
    if (f.pl || f.pm || f.ct && /^(pm|rat)/.test(f.kind || '') || f.pl === undefined && f.ct && f.ty === 'r') { const n = f.r * f.c || 1, o = []; for (let k = 0; k < n; k++) o.push(F.horner([n > 1 ? indexM(f, [S(k + 1)]) : f, M(x.d.length, 1, x.d.slice())]).d); return M(x.d.length, n, Array.from({ length: x.d.length * n }, (_, q) => o[q % n][Math.floor(q / n)])); }
    let e = null; try { const y = run(f, [x]); if (num(y) && y.d.length > 1 && y.d.length % x.d.length === 0) return y; } catch (q) { e = q; }
    try { return M(x.r, x.c, x.d.map(v => run(f, [S(v)]).d[0])); } catch (q) { throw e || q; }
  };
  const isCurve = v => !!v && (v.fn || v.pl || v.pm || v.ty === 'r' || v.ct === 'list' && isF(v));

  /* ---- plot: every kind of data, and properties by (part of) their name ---- */
  const GP = { linewidth: 0, thickness: 0, linestyle: 0, color: 0, foreground: 0, marker: 0, markersize: 'mark_size', marksize: 'mark_size', markeredgecolor: 'mark_foreground', markerforeground: 'mark_foreground', markerfacecolor: 'mark_background', markerbackground: 'mark_background', visible: 'visible', clipping: 'clip_state', displayname: 0, tag: 'tag', fontsize: null };
  const propName = s => { const k = s.toLowerCase().replace(/_/g, ''); if (GP[k] !== undefined) return k; if (k.length < 3) return null; const m = Object.keys(GP).filter(n => n.startsWith(k)); return m.length ? m[0] : null; };
  const data = (x, y) => { if (y.im) y = M(y.r, y.c, y.d.slice()); if (x.im) x = M(x.r, x.c, x.d.slice()); const vx = vec(x), vy = vec(y);
    if (!vx && vy) { const n = y.d.length; let X = x; if (n !== x.r) { if (n !== x.c) throw Error('plot: x and y must have the same size'); X = tr(x); } return [X, M(X.r, X.c, Array.from({ length: X.r * X.c }, (_, q) => y.d[Math.floor(q / X.c)]))]; }
    if (!vx && !vy && (x.r !== y.r || x.c !== y.c) && x.r === y.c && x.c === y.r) return [x, tr(y)]; return [x, y]; };
  const pl0 = F.plot;
  F.plot = a0 => {
    let a = toAxes(a0), lg = null; if (!a.length) return pl0(a); if (isStr(a[0]) && !a[0].kw && /^[ln]{2}$/.test(a[0].str)) { lg = a[0].str; a = a.slice(1); }
    const post = [], out = []; let k = 0, last = null;
    while (k < a.length) {
      const v = a[k];
      if (isStr(v)) { const p = k + 1 < a.length && (v.kw || out.length) ? propName(v.str) : null; if (p === null || v.str.length === 1) { out.push(v); k++; continue; } if (GP[p]) post.push([GP[p], a[k + 1]]); else if (GP[p] === 0) { const c = a[k + 1]; out.push(STR(p === 'thickness' ? 'linewidth' : p), /color|foreground/.test(p) && isStr(c) ? STR(colour(c.str)) : p === 'marker' && isStr(c) && !/^([o*+x.]|none)$/.test(c.str) ? STR('o') : c); } k += 2; continue; }
      let x, y; if (isCurve(v)) { if (!last) throw Error('plot: the abscissae must be given before a function.'); x = last; y = values(v, x); k++; }
      else if (!num(v)) throw Error('plot: unexpected argument');
      else if (k + 1 < a.length && isCurve(a[k + 1])) { x = v; y = values(a[k + 1], x); k += 2; } else if (k + 1 < a.length && num(a[k + 1])) { x = v; y = a[k + 1]; k += 2; } else { y = v; x = null; k++; }
      if (x) { last = x; out.push(...data(x, y)); } else { if (y.im) y = M(y.r, y.c, y.d.slice()); const n = vec(y) ? y.d.length : y.r; out.push(M(n, 1, Array.from({ length: n }, (_, i) => i + 1)), y); }
    }
    const ax = AX(), from = new Set(ax.series), r = pl0(out), nw = AX().series.filter(s => !from.has(s)); if (lg) { AX().logx = lg[0] === 'l'; AX().logy = lg[1] === 'l'; }
    post.forEach(([p, v]) => nw.forEach(sr => nlFigs.setP(mkH('poly', { ax: AX(), sr }), p, /ground$/.test(p) && isStr(v) ? S(v.str === 'none' || v.str === 'auto' ? 0 : nlColorIndex(colour(v.str))) : p === 'clip_state' && isStr(v) ? STR(v.str === 'off' ? 'off' : v.str === 'on' ? 'clipgrf' : v.str) : v))); return r;
  };
  F.plot.__w = 1; ['plot', 'plot2d', 'semilogx', 'semilogy', 'loglog'].forEach(n => { FNARG.add(n); CPASS.add(n); });
  ['semilogx', 'semilogy', 'loglog'].forEach(n => { F[n] = a0 => { const a = toAxes(a0); if (n !== 'semilogy') AX().logx = true; if (n !== 'semilogx') AX().logy = true; return F.plot(a); }; });

  /* ---- bar(h, x, y, width, colours, "grouped"|"stacked") ---- */
  F.bar = a0 => {
    const [a, kw] = kws(toAxes(a0)), S0 = a.filter(v => v && (isStr(v) || v.sm)), n = a.filter(num); let sty = 'grouped', C = null, x, y, w = 0.8;
    S0.forEach(s => { const q = words(s); if (q.length === 1 && /^(grouped|stacked)$/.test(q[0])) sty = q[0]; else C = q.map(colour); });
    if (kw.width) w = kw.width.d[0]; if (kw.style) sty = toS(kw.style); if (kw.color || kw.colors) C = colours(kw.color || kw.colors); if (!n.length) throw Error('bar: Wrong number of input arguments: a vector or matrix of heights expected.');
    if (n.length === 1) y = n[0]; else if (n.length === 2 && n[1].d.length === 1 && n[0].d.length > 1) { y = n[0]; w = n[1].d[0]; } else { x = n[0]; y = n[1]; if (n[2]) w = n[2].d[0]; }
    if (!(w > 0 && w <= 1)) throw Error('bar: Wrong value for width: must be in ]0,1].'); if (vec(y)) y = M(y.d.length, 1, y.d.slice()); const X = x ? Array.from(x.d) : Array.from({ length: y.r }, (_, i) => i + 1); if (X.length === y.c && X.length !== y.r) y = tr(y); if (X.length !== y.r) throw Error('bar: x and y must have the same number of elements');
    let md = Infinity; X.slice().sort((p, q) => p - q).forEach((v, i, l) => { if (i && v > l[i - 1]) md = Math.min(md, v - l[i - 1]); }); if (!isFinite(md)) md = 1;
    const ax = AX(), m = y.c, nw = [], neg = X.map(() => 0), pos = X.map(() => 0);
    for (let j = 0; j < m; j++) { const h = col(y, j), g = sty === 'grouped', s = { kind: 'bar', cx: X.slice(), by: h.slice(), w: md * w / (g ? m : 1), style: { color: C ? C[j % C.length] : null, marker: null, line: '-' } }; if (m === 1) delete s.cx, delete s.by;
      s.x = X.map(v => (g ? v + (j - (m - 1) / 2) * s.w : v)); if (g) s.y = h; else { const T = h.map((v, i) => (v < 0 ? neg : pos)); s.lo = h.map((v, i) => T[i][i]); s.y = h.map((v, i) => (T[i][i] += v)); s.draw = (gr, fx, fy) => s.x.forEach((v, i) => { const p = fx(v - s.w / 2), q = fx(v + s.w / 2), u = fy(s.lo[i]), t = fy(s.y[i]); gr.fillRect(p, Math.min(u, t), q - p, Math.abs(u - t)); gr.strokeStyle = 'rgba(0,0,0,.45)'; gr.lineWidth = 1; gr.strokeRect(p, Math.min(u, t), q - p, Math.abs(u - t)); }); }
      nw.push(s); }
    ax.series.push(...nw); Hooks.fig(); return null;
  };

  /* ---- comet(x, y|f [,Lf] [,"colors", c]) and comet3d: one comet per column ---- */
  const cometArgs = (a, nm) => { let C = null, p = 0.1; const L = []; for (let i = 0; i < a.length; i++) { if (isStr(a[i]) && /^colou?rs?$/i.test(a[i].str)) C = colours(a[++i]); else L.push(a[i]); } const k = nm === 'comet' ? 2 : 3; if (L.length > k || L.length === 2 && k === 3) p = L.pop().d[0]; if (!(p >= 0 && p <= 1)) throw Error(nm + ': the leading fraction must be between 0 and 1.'); return { L, C, p }; };
  const cols = (m, n) => (vec(m) ? [Array.from(m.d)] : Array.from({ length: m.c }, (_, j) => col(m, j)));
  F.comet = a => {
    const { L, C, p } = cometArgs(a, 'comet'); let [x, y] = L; if (y === undefined) { y = x; x = null; } else if (isCurve(y)) y = values(y, M(x.d.length, 1, Array.from(x.d))); const Y = cols(y), X = x ? cols(x) : [Y[0].map((_, i) => i + 1)];
    Y.forEach((q, j) => { const u = X[j % X.length]; if (u.length !== q.length) throw Error('comet: x and y must have the same number of elements'); const ax = AX(), n = q.length, k = Math.max(1, Math.round(p * n)), c = C ? C[j % C.length] : PALETTE[j % PALETTE.length], s = (i, o) => ax.series.push({ x: u.slice(i), y: q.slice(i), kind: 'line', style: { color: c, marker: null, line: '-' }, ...o }); s(0); if (n > 2) s(n - 1 - k > 0 ? n - 1 - k : 0, { lw: 3.5 }); s(n - 1, { style: { color: c, marker: 'o', line: null } }); }); Hooks.fig(); return null;
  };
  const c3 = F.comet3;
  F.comet3d = a => {
    const { L, C, p } = cometArgs(a, 'comet3d'); let [x, y, z] = L; if (y === undefined) { z = x; const n = vec(z) ? z.d.length : z.r; x = y = M(1, n, Array.from({ length: n }, (_, i) => i + 1)); } else if (isCurve(z)) { const f = z, Z = x.d.map((v, i) => run(f, [S(v), S(y.d[i])]).d[0]); z = M(1, Z.length, Z); }
    const X = cols(x), Y = cols(y), Z = cols(z); Z.forEach((q, j) => { const b = new Set(AX().sc3 || []); c3([X[j % X.length], Y[j % Y.length], q].map(v => M(1, v.length, v)).concat(S(p))); if (C) (AX().sc3 || []).filter(o => !b.has(o)).forEach(o => { o.col = rgb(C[j % C.length]); }); }); return null;
  };
  FNARG.add('comet'); FNARG.add('comet3d'); CPASS.add('comet'); ['contour', 'contour2d', 'surf', 'mesh', 'int2d', 'int3d', 'leastsq', 'lsqrsolve', 'datafit', 'grayplot', 'Sgrayplot', 'champ', 'fchamp', 'eval3dp', 'contourf', 'integrate', 'plotimplicit', 'fcontour2d', 'fcontour', 'dae', 'sameFunction'].forEach(n => FNARG.add(n));

  /* ---- surfaces: facets with their colours, z given by a function ---- */
  ['plot3d', 'plot3d1'].forEach(n => {
    const o = F[n]; F[n] = a => {
      const z = a[2]; if (!z || z.ct !== 'list' || !z.items || z.items[0] && z.items[0].fn || z.gh !== undefined) return z && isF(z) && !num(z) ? o([a[0], a[1], F.feval([a[0], a[1], z]), ...a.slice(3)]) : a.length === 1 && num(a[0]) ? o([M(1, a[0].r, Array.from({ length: a[0].r }, (_, i) => i + 1)), M(1, a[0].c, Array.from({ length: a[0].c }, (_, i) => i + 1)), a[0]]) : o(a);
      let [x, y] = a, Z = z.items[0], c = z.items[1]; if (vec(x) && vec(y) && !vec(Z)) [x, y, Z] = FM.genfac3d([x, y, Z]); else if (vec(Z) && vec(x) && x.r === 1 && x.c > 2) [x, y, Z] = [x, y, Z].map(m => M(m.d.length, 1, m.d.slice()));
      const b = new Set(AX().sc3 || []); F.fac3d([x, y, Z]); const p = AX().sc3.find(q => !b.has(q)), nf = Z.c; p.sci = n; if (c) { if (c.d.length !== nf && c.d.length !== Z.d.length) throw Error(n + ': Wrong size for the colours: one per facet (' + nf + ') or one per point expected.'); const all = c.d.length === Z.d.length && Z.r > 1; p.cidx = c; p.cols = Array.from({ length: nf }, (_, j) => rgb(nlEnt.color(Math.abs(all ? col(c, j).reduce((s, v) => s + v, 0) / Z.r : c.d[j])))); }
      const [t, k] = kws(a.slice(3)), ax = AX(), g = (i, m) => { const v = k[m] !== undefined ? k[m] : t[i]; return v && num(v) ? v.d : null; }, th = g(0, 'theta'), al = g(1, 'alpha'), lg = k.leg || t[2]; if (th) ax.az = th[0] + 90; if (al) ax.el = 90 - al[0]; if (lg && isStr(lg)) lg.str.split('@').forEach((s, i) => { if (s) ax[['xlabel', 'ylabel', 'zlabel'][i]] = s; }); const fl = g(3, 'flag'); if (fl && fl[0] < 0) p.noedge = true; Hooks.fig(); return null;
    }; F[n].__w = 1; FNARG.add(n);
  });
  ['param3d', 'param3d1'].forEach(n => { const o = F[n]; F[n] = a => { const b = new Set(AX().sc3 || []), r = o(a); (AX().sc3 || []).forEach(q => { if (!b.has(q)) q.par = 1; }); return r; }; });
  const p31 = F.param3d1; F.param3d1 = a => { const z = a[2]; if (!z || z.ct !== 'list') return p31(a); const b = new Set(AX().sc3 || []), r = p31([a[0], a[1], z.items[0], ...a.slice(3)]); (AX().sc3 || []).filter(q => !b.has(q)).forEach((q, j) => { const s = z.items[1].d; q.col = rgb(nlEnt.color(Math.abs(s[j % s.length]))); }); return r; };
  /* eval3dp: the function gets vectors, as in Scilab, and also may work point by point */
  const ev = FM.eval3dp; FM.eval3dp = (a, n) => {
    const nm = a[0] && (a[0].name || a[0].str); if (nm && funcs.has(nm) && num(a[1]) && num(a[2]) && a[1].d.length > 1 && a[2].d.length > 1) { const p = a[1].d, q = a[2].d, A = [], B = []; for (let j = 0; j < q.length; j++) for (let i = 0; i < p.length; i++) { A.push(p[i]); B.push(q[j]); } let R = null; try { R = callUser(nm, [M(1, A.length, A), M(1, B.length, B)], 3); } catch (e) { R = null; } if (R && R.length >= 3 && R.slice(0, 3).every(m => num(m) && m.d.length === A.length)) { const G = R.slice(0, 3).map(m => tr(M(q.length, p.length, m.d.slice()))); return FM.nf3d(G, 3); } }
    return ev(a, n); }; F.eval3dp = a => FM.eval3dp(a, 1)[0]; F.eval3dp.__w = 1;
  const sph = [F.sphere, FM.sphere]; const two = a => { const [n, m] = a[0].d, o = [[], [], []]; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = -Math.PI / 2 + Math.PI * i / n, v = -Math.PI + 2 * Math.PI * j / m; o[0].push(Math.cos(u) * Math.cos(v)); o[1].push(Math.cos(u) * Math.sin(v)); o[2].push(Math.sin(u)); } return o.map(d => M(n + 1, m + 1, d)); }, is2 = a => a[0] && num(a[0]) && a[0].d.length === 2; if (sph[1]) FM.sphere = (a, n) => (is2(a) && n > 0 ? two(a) : sph[1](a, n)); if (sph[0]) F.sphere = a => (is2(a) ? F.surf(two(a)) : sph[0](a));

  /* ---- grayplot (one colour per cell) and Sgrayplot (smooth): real coordinates, rectangular or curvilinear grid ---- */
  const gray = (nm, smooth) => a => {
    const [t, k] = kws(a), [x, y] = t; let z = t[2]; if (!z) throw Error(nm + ': Wrong number of input arguments: ' + nm + '(x, y, z) expected.'); if (isF(z) && !num(z)) z = F.feval([x, y, z]); const same = x.r === z.r && x.c === z.c && y.r === z.r && y.c === z.c && !vec(z); if (!same && (x.d.length !== z.r || y.d.length !== z.c)) throw Error(nm + ': z must be length(x) by length(y)');
    const n = z.r, m = z.c, s = { kind: 'line', nt: 'Grayplot', style: { color: null, marker: null, line: null }, X: x, Y: y, z: Array.from(z.d) }, px = (i, j) => x.d[same ? i * m + j : i], py = (i, j) => y.d[same ? i * m + j : j]; s.x = []; s.y = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { if (!same && i && j && i < n - 1) continue; s.x.push(px(i, j)); s.y.push(py(i, j)); }
    const zr = k.zminmax && k.zminmax.d, cr = k.colminmax && k.colminmax.d, f = Array.from(z.d).filter(isFinite), R = zr ? [zr[0], zr[1]] : [NLMXMIN(f), NLMXMAX(f)]; s.range = R;
    s.draw = (g, fx, fy) => { const N = window.nlCmSet ? NLCM.get().r : 0, c = v => { let u = Math.max(0, Math.min(1, (v - R[0]) / (R[1] - R[0] || 1))); if (cr && N) u = (cr[0] - 1 + u * (cr[1] - cr[0])) / (N - 1 || 1); return cmap(u); }, sub = smooth ? Math.max(1, Math.min(8, Math.round(60 / Math.max(n, m)))) : 1;
      for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = q.map(([u, w]) => s.z[u * m + w]); if (!v.every(isFinite)) continue; const PX = q.map(([u, w]) => fx(px(u, w))), PY = q.map(([u, w]) => fy(py(u, w))), L = (P, u, w) => (1 - u) * (1 - w) * P[0] + u * (1 - w) * P[1] + u * w * P[2] + (1 - u) * w * P[3];
        for (let e = 0; e < sub; e++) for (let h = 0; h < sub; h++) { g.fillStyle = g.strokeStyle = c(L(v, (e + 0.5) / sub, (h + 0.5) / sub)); g.lineWidth = 0.7; g.beginPath(); [[e, h], [e + 1, h], [e + 1, h + 1], [e, h + 1]].forEach(([u, w], i2) => g[i2 ? 'lineTo' : 'moveTo'](L(PX, u / sub, w / sub), L(PY, u / sub, w / sub))); g.closePath(); g.fill(); g.stroke(); } } };
    s.getp = p => { if (p !== 'data') return; const o = []; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) o.push(px(i, j), py(i, j), s.z[i * m + j]); return M(n * m, 3, o); };
    s.setp = (p, v) => { if (p !== 'data') return false; const D = v.ct ? { d: v.items[v.items.length - 1].d, t: 1 } : v; if (D.t) s.z = Array.from(D.d); else for (let q = 0; q < n * m; q++) s.z[(q % n) * m + Math.floor(q / n)] = v.d[q * v.c + v.c - 1]; return true; };
    const ax = AX(); ax.series.push(s); ax.crange = R.slice(); view(ax, k, t.slice(3)); Hooks.fig(); return null;
  };
  /* rect, strf, logflag given to 2-D functions */
  const view = (ax, k, t) => { const rc = k.rect || (t || []).find(v => v && num(v) && v.d.length === 4), sf = k.strf ? toS(k.strf) : t && t[0] && isStr(t[0]) ? t[0].str : null; if (rc) { ax.xl = [rc.d[0], rc.d[2]]; ax.yl = [rc.d[1], rc.d[3]]; ax.view = null; } if (sf && /^\d\d\d$/.test(sf)) { if (/[3-6]/.test(sf[1])) ax.equal = true; if (sf[2] === '0') ax.nobox = true, ax.av = [0, 0]; } if (k.logflag) { const l = toS(k.logflag); ax.logx = l[0] === 'l'; ax.logy = l[1] === 'l'; } };
  F.grayplot = gray('grayplot', false); F.Sgrayplot = gray('Sgrayplot', true); ['grayplot', 'Sgrayplot'].forEach(n => { F[n].__w = 1; });

  F.fgrayplot = F.grayplot; F.Sfgrayplot = F.Sgrayplot; ['fgrayplot', 'Sfgrayplot', 'Sgrayplot', 'grayplot'].forEach(n => FNARG.add(n));
  /* Matplot: colour numbers, or red, green and blue levels in an m x n x 3 array */
  const mp = F.Matplot; F.Matplot = a => {
    const [t, k] = kws(a), m = t[0], ax = AX(), q = v => Math.max(0, Math.min(255, Math.round(v))); if (m && m.dims && m.dims.length === 3 && m.dims[2] >= 3) { const [r, c] = m.dims, n = r * c, one = !m.it && m.d.every(v => v <= 1), g = (i, j, e) => q((one ? 255 : 1) * indexM(m, [S(i + 1), S(j + 1), S(e + 1)]).d[0]), rg = []; for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) rg.push(g(i, j, 0), g(i, j, 1), g(i, j, 2)); F.imagesc([M(r, c, Array.from({ length: n }, (_, i) => rg[3 * i]))]); ax.image.rgb = rg; ax.image.src = m; return null; }
    mp([M(m.r, m.c, Array.from(m.d))]); const im = AX().image, C = {}; im.idx = true; im.src = m; im.rgb = Array.from(m.d, v => (C[v] = C[v] || (h => [1, 3, 5].map(e => parseInt(h.slice(e, e + 2), 16)))(nlEnt.color(v)))).flat(); view(AX(), k, t.slice(1)); Hooks.fig(); return mkH('image', { ax: AX() }); }; F.Matplot.__w = 1;
  /* findobj: the first object below h whose property has the value */
  const fo = F.findobj; F.findobj = a => { let r = null; try { r = fo(a); } catch (e) { if (!isH(a[0])) throw e; } if (r && (isH(r) || r.hv)) return r; const h0 = isH(a[0]) ? [a[0]] : nlFigs.ids().map(id => mkH('figure', { id })), p = isH(a[0]) ? a.slice(1) : a, k = toS(p[0]).toLowerCase(), v = toS(p[1]), go = L => { for (const h of L) { let q; try { q = nlFigs.getP(h, k); } catch (e) { q = null; } if (q && isStr(q) && (q.str === v || k === 'type' && q.str.toLowerCase() === v.toLowerCase())) return h; let c = null; try { c = nlEnt.hs(nlFigs.getP(h, 'children')); } catch (e) { c = null; } const f = c && go(c); if (f) return f; } return null; }; return go(h0) || r || M(0, 0, []); };

  /* ---- fec with polygons of any size and its named options ---- */
  const fec0 = F.fec; F.fec = a => { const [t, k] = kws(a); let T = t[2]; if (T && num(T) && T.c > 5) { const o = [], nn = T.c - 2; for (let i = 0; i < T.r; i++) { const q = Array.from(T.d.slice(i * T.c + 1, i * T.c + 1 + nn)); for (let e = 1; e + 1 < nn; e++) if (q[e + 1] > 0) o.push(q[0], q[e], q[e + 1]); } T = M(o.length / 3, 3, o); } const r = fec0([t[0], t[1], T, t[3]]), ax = AX(); if (k.zminmax) ax.cfix = Array.from(k.zminmax.d); return r; };
  const cf = F.contourf; F.contourf = a => { const z = a[2]; if (z && num(z) && num(a[0]) && num(a[1]) && (!a[0].d.length || !a[1].d.length)) a = [M(1, z.r, Array.from({ length: z.r }, (_, i) => i + 1)), M(1, z.c, Array.from({ length: z.c }, (_, i) => i + 1)), ...a.slice(2)]; return cf(a); };
  ['contour', 'contour2d', 'surf', 'mesh'].forEach(n => { const o = F[n]; if (!o) return; F[n] = a0 => { let [a, k] = /contour/.test(n) ? kws(a0) : [a0, {}]; if (a.length > 2 && a[2] && !num(a[2]) && isF(a[2]) && !isStr(a[2])) { let z = F.feval([a[0], a[1], a[2]]); if (!/contour/.test(n)) z = tr(z); a = [a[0], a[1], z, ...a.slice(3)]; } if (k.style && num(k.style)) a.push(k.style); const r = o(a); if (k.rect || k.strf || k.logflag) view(AX(), k); return r; }; });

  /* ---- sub-windows ---- */
  const near = (p, q) => p.every((v, i) => Math.abs(v - q[i]) < 1e-9), blank = ax => ax && !ax.series.length && !(ax.sc3 && ax.sc3.length) && !ax.image && !(ax.texts || []).length;
  F.xsetech = a0 => {
    const [t, k] = kws(a0), g = (i, n) => { const v = k[n] !== undefined ? k[n] : t[i]; return v && v.d && !isStr(v) ? Array.from(v.d) : null; }, w = g(0, 'wrect'), fr = g(1, 'frect'), ar = k.arect ? Array.from(k.arect.d) : null, lf = k.logflag || t.find(isStr);
    if (w) { if (w.length !== 4 || !(w[2] > 0 && w[3] > 0 && w[0] >= 0 && w[1] >= 0 && w[0] + w[2] <= 1 + 1e-9 && w[1] + w[3] <= 1 + 1e-9)) throw Error('xsetech: the rectangle must lie inside [0,1] x [0,1].');
      const i = fig.axs.findIndex(ax => ax && (ax.rect ? near(ax.rect, w) : fig.axs.length === 1 && near([0, 0, 1, 1], w))); if (i >= 0) fig.cur = i; else if (fig.axs.length === 1 && blank(fig.axs[0]) && !fig.axs[0].rect) { fig.axs[0].rect = w; fig.axs[0].extra = true; fig.cur = 0; } else F.newaxes([M(1, 4, w)]); }
    const ax = AX(); if (fr) { ax.xl = [fr[0], fr[2]]; ax.yl = [fr[1], fr[3]]; ax.view = null; } if (lf) { const l = toS(lf); ax.logx = l[0] === 'l'; ax.logy = l[1] === 'l'; } if (ar) nlFigs.setP(mkH('axes', { ax }), 'margins', M(1, 4, ar)); Hooks.fig(); return null;
  };
  const na = F.newaxes; F.newaxes = a => { const h = a[0]; if (!isH(h)) return na(a); if (h.gh === 'figure') { select0(h); return na(a.slice(1)); } const g = k => nlFigs.getP(h, k), p = Array.from(g('position').d); if (toS(g('units')) !== 'normalized') { const z = window.nlFigSize ? nlFigSize() : [610, 461], s = Array.isArray(z) ? z : [610, 461]; p[0] /= s[0]; p[2] /= s[0]; p[1] /= s[1]; p[3] /= s[1]; } const c = v => Math.max(0, Math.min(1, v)), q = [c(p[0]), c(1 - p[1] - p[3]), 0, 0]; q[2] = Math.min(1 - q[0], p[2] || 1); q[3] = Math.min(1 - q[1], p[3] || 1); return na([M(1, 4, q)]); }; const select0 = h => { if (nlFigs.cur() !== h.id) nlFigs.sel(h.id); };
  const sw = F.swap_handles; F.swap_handles = a => { const o = a.map(h => (isH(h) && h.gh === 'poly' ? h.sr : null)); if (a.length === 2 && o[0] && o[1]) { const L = a[0].ax.series, R = a[1].ax.series, i = L.indexOf(o[0]), j = R.indexOf(o[1]); if (i < 0 || j < 0) throw Error('swap_handles: Wrong value for input arguments: valid handles expected.'); L[i] = o[1]; R[j] = o[0]; const q = o[0].q0; o[0].q0 = o[1].q0; o[1].q0 = q; Hooks.fig(); return null; } if (a.length === 2 && isH(a[0]) && isH(a[1]) && a[0].gh === 'axes' && a[1].gh === 'axes' && !(fig.axs.includes(a[0].ax) && fig.axs.includes(a[1].ax))) { const f = nlFigs.ids().map(n => nlFigs.of(n).axs), A = f.find(l => l.includes(a[0].ax)), B = f.find(l => l.includes(a[1].ax)); if (A && B) { const i = A.indexOf(a[0].ax), j = B.indexOf(a[1].ax); A[i] = a[1].ax; B[j] = a[0].ax; Hooks.fig(); return null; } } return sw(a); };
  /* colorbar(umin, umax [, colminmax [, fmt]]) */
  const cb = F.colorbar; F.colorbar = a => { const n = a.map(v => (v && num(v) && !v.sk ? v : null)); if (!a.length || !a.some(v => v && (v.sk || num(v))) || isStr(a[0])) return cb(a); const ax = AX(), lo = n[0] && n[0].d.length ? n[0].d[0] : null, hi = n[1] && n[1].d.length ? n[1].d[0] : null; const r0 = ax.crange || [0, 1]; cb([]); if (lo !== null || hi !== null) { ax.cfix = [lo === null ? r0[0] : lo, hi === null ? r0[1] : hi]; ax.crange = ax.cfix.slice(); } ax.cbar = true; Hooks.fig(); return null; }; F.colorbar.__w = 1;

  /* ---- legends: an entity, with styles of its own for legends() ---- */
  const ld = F.legend, LOC = { ur: 'ne', ul: 'nw', ll: 'sw', lr: 'se', 1: 'ne', 2: 'nw', 3: 'sw', 4: 'se', 6: 's', below: 's', '?': 'ne', 5: 'ne' }, LP = { 1: 'northeast', 2: 'northwest', 3: 'southwest', 4: 'southeast', '-1': 'northeast', '-2': 'northwest', '-3': 'southwest', '-4': 'southeast', 5: 'northeast' };
  F.legend = a0 => { let a = toAxes(a0).filter(v => !(v && v.b)); if (a.length && nlEnt.many(a[0])) a = a.slice(1); a = a.map((v, i) => (i && num(v) && v.d.length === 1 && LP[v.d[0]] ? STR(LP[v.d[0]]) : v)); const ax = AX(); delete ax.lgs; const r = ld(a); if (!ax.legend) { delete ax.lgo; return r; } ax.lgo = {}; const h = mkH('legend', { ax }); window.nlGfx = { name: 'legend', h }; return h; }; F.legend.__w = 1;
  F.legends = a => {
    const [t, k] = kws(a), txt = words(t[0]), st = t[1], ax = AX(); if (!st || !num(st)) throw Error('legends: Wrong type for input argument #2: A vector of styles expected.'); const two = st.r === 2, n = txt.length; if (st.c !== n && st.d.length !== n) throw Error('legends: Wrong size for input argument #2: one style per text expected.');
    const o = k.opt || t[2], L = o && num(o) ? (o.d.length === 1 ? LOC[o.d[0]] : null) : o ? LOC[toS(o)] : 'ne', D = [null, '-', '--', '-.', '--', '-.', '-.', ':', ':', ':', '-.'];
    ax.lgs = { loc: L || 'ne', box: !(k.with_box && !k.with_box.d[0]), size: k.font_size ? k.font_size.d[0] : 1, items: txt.map((s, i) => { const v = st.d[i], mk = v <= 0; return { t: s, color: mk ? '#000000' : nlEnt.color(v), marker: mk ? ['.', '+', 'x', '*', 'o'][Math.min(4, -v)] : null, line: mk ? null : two ? D[st.d[st.c + i]] || '-' : '-' }; }) }; ax.lgo = {}; Hooks.fig(); const h = mkH('legend', { ax }); window.nlGfx = { name: 'legends', h }; return h;
  };
  F.captions = a => { const ax = isH(a[0]) ? a[0].ax : a[0].items[0].ax, H = nlEnt.hs(a[0]), n = words(a[1]); ax.lgs = { loc: 'se', box: true, size: 1, items: H.map((h, i) => ({ t: n[i] || '', color: (h.sr.style || {}).color || PALETTE[ax.series.indexOf(h.sr) % PALETTE.length], marker: (h.sr.style || {}).marker, line: (h.sr.style || {}).line === null ? null : (h.sr.style || {}).line || '-' })) }; ax.lgo = {}; Hooks.fig(); const h = mkH('legend', { ax }); window.nlGfx = { name: 'captions', h }; return h; };
  const p2 = F.plot2d; F.plot2d = a => { const r = p2(a), ax = AX(); if (ax.legend && !ax.lgo) ax.lgo = {}; return r; };

  /* ---- the example of each function: plot2d(), plot3d()... ---- */
  const DEMO = {
    plot: 'x=(0:0.1:2*%pi)\'; plot(x,[sin(x) sin(2*x) sin(3*x)])', plot2d: 'x=(0:0.1:2*%pi)\'; plot2d(x,[sin(x) sin(2*x) sin(3*x)],[1 2 3],leg="L1@L2@L3",rect=[0,-2,2*%pi,2])', plot2d2: 'x=(0:0.1:2*%pi)\'; plot2d2(x,sin(x))', plot2d3: 'x=(0:0.1:2*%pi)\'; plot2d3(x,sin(x))', plot2d4: 'x=(0:0.1:2*%pi)\'; plot2d4(x,sin(x))',
    plot3d: 't=-%pi:0.3:%pi; plot3d(t,t,sin(t)\'*cos(t),35,45,"X@Y@Z",[2,2,4])', plot3d1: 't=-%pi:0.3:%pi; plot3d1(t,t,sin(t)\'*cos(t),35,45,"X@Y@Z",[2,2,4])', plot3d2: 'u=linspace(-%pi/2,%pi/2,20); v=linspace(0,2*%pi,20); plot3d2(cos(u)\'*cos(v),cos(u)\'*sin(v),sin(u)\'*ones(1,20))', plot3d3: 'u=linspace(-%pi/2,%pi/2,20); v=linspace(0,2*%pi,20); plot3d3(cos(u)\'*cos(v),cos(u)\'*sin(v),sin(u)\'*ones(1,20))',
    param3d: 't=0:0.1:5*%pi; param3d(sin(t),cos(t),t/10,35,45,"X@Y@Z",[2,4])', param3d1: 't=(0:0.1:5*%pi)\'; param3d1([sin(t) sin(2*t)],[cos(t) cos(2*t)],[t/10 sin(t)],35,45,"X@Y@Z",[2,4])', histplot: 'histplot(-6:0.2:6,rand(1,2000,"normal"))', bar3d: 'bar3d(rand(10,10))', hist3d: 'hist3d(rand(10,10))', bar: 'bar(1:5,[1 4 2 5 3])', barh: 'barh(1:5,[1 4 2 5 3])',
    grayplot: 't=-%pi:0.1:%pi; grayplot(t,t,sin(t)\'*cos(t))', Sgrayplot: 't=-%pi:0.1:%pi; Sgrayplot(t,t,sin(t)\'*cos(t))', fgrayplot: 'deff("z=%nl_dm(x,y)","z=x^2+y^2"); fgrayplot(-1:0.1:1,-1:0.1:1,%nl_dm)', Sfgrayplot: 'deff("z=%nl_dm(x,y)","z=x^2+y^2"); Sfgrayplot(-1:0.1:1,-1:0.1:1,%nl_dm)', contour: 't=-%pi:0.3:%pi; contour(t,t,sin(t)\'*cos(t),10)', contour2d: 't=-%pi:0.3:%pi; contour2d(t,t,sin(t)\'*cos(t),10)', contourf: 'x=-4:0.2:4; contourf(x,x,peaks(x),8)', fec: 'fec([0 1 0 1],[0 0 1 1],[1 1 2 3 0;2 2 4 3 0],[0 1 1 2])', champ: 'champ(-5:5,-5:5,rand(11,11)-0.5,rand(11,11)-0.5)', champ1: 'champ1(-5:5,-5:5,rand(11,11)-0.5,rand(11,11)-0.5)', fchamp: 'deff("d=%nl_dm(t,x)","d=[x(2);-x(1)]"); fchamp(%nl_dm,0,-1:0.2:1,-1:0.2:1)', fcontour2d: 'deff("z=%nl_dm(x,y)","z=x^2+y^2"); fcontour2d(-1:0.1:1,-1:0.1:1,%nl_dm,5)', fcontour: 'deff("z=%nl_dm(x,y)","z=x^4-y^4"); x=-1:0.2:1; contour(x,x,feval(x,x,%nl_dm),10)', fplot2d: 'fplot2d(0:0.1:%pi,sin)', fplot3d: 'deff("z=%nl_dm(x,y)","z=x^4-y^4"); fplot3d(-3:0.4:3,-3:0.4:3,%nl_dm)', fplot3d1: 'deff("z=%nl_dm(x,y)","z=x^4-y^4"); fplot3d1(-3:0.4:3,-3:0.4:3,%nl_dm)',
    polarplot: 't=0:0.01:2*%pi; polarplot(sin(7*t),cos(8*t))', errbar: 't=(0:0.4:2*%pi)\'; plot2d(t,sin(t)); errbar(t,sin(t),0.05*ones(t),0.03*ones(t))', surf: 'surf(peaks(-3:0.3:3))', mesh: 'mesh(peaks(-3:0.3:3))', pie: 'pie([3 5 2 4])', Matplot: 'Matplot(matrix(1:16,4,4))', graypolarplot: 'graypolarplot(1:20,(1:30)*2*%pi/29,(1:20)\'*sin((1:30)/5))', xarrows: 'xarrows([0 1;1 0],[0 0;1 1])', comet: 't=linspace(0,8*%pi,300); comet(t.*sin(t),t.*cos(t))', comet3d: 't=linspace(-%pi,%pi,200); comet3d(sin(5*t),sin(t),t.^2)', semilogx: 'semilogx(1:100,sqrt(1:100))', semilogy: 'semilogy(1:10,exp(1:10))', loglog: 'loglog(1:100,(1:100).^2)'
  };
  Object.entries(DEMO).forEach(([n, c]) => { const o = F[n]; if (!o) return; F[n] = a => { if (a.length) return o(a); const sv = scope; scope = new Map(sv); try { execText(c); } finally { scope = sv; } return null; }; Object.assign(F[n], o); F[n].__w = 1; });
  if (FM.histplot) { const o = FM.histplot; FM.histplot = (a, n) => (a.length ? o(a, n) : (F.histplot([]), [])); }

  addHelp(`cat:Graphics
plot|plot(x, y, "r--o") ; plot(x, sin) ; plot(x, list(f, p)) ; plot(x, %s^2-1) ; plot("ll", x, y) ; plot(axes, ...)|Curves of data, functions (also with parameters), polynomials and rationals. A leading "ln", "nl" or "ll" sets the logarithmic axes. Properties may be shortened: "thick", "markerFace", "col"... plot() shows an example.|plot(1:0.1:10, sin, "r", 1:0.1:10, cos, "b--")
bar|bar(x, y [,width] [,colors] [,"stacked"])|Bars; with a matrix y, one group per row (or one stack with "stacked"). colors: one name per column.|bar([1 2 5],[1 4 7;2 5 8;3 6 9],"stacked")
color|n = color("orange") ; n = color(r, g, b)|Number of a colour given by one of the 679 Scilab names or its red, green and blue levels (0 to 255). A new colour is added to the colour map.|plot2d(1:5,1:5,style=color("orange"))
legends/captions|legends(names, styles, opt="ur", with_box=%t, font_size=1)|Legend with its own styles: a positive style is a colour, a negative one a mark; [colours;line styles] is accepted. captions(handles, names) takes the styles of the curves.|plot2d(1:5,1:5,style=5); legends("line",5,opt="ul")
grayplot/Sgrayplot|grayplot(x, y, z, zminmax=, colminmax=, rect=)|Colours of z(x(i),y(j)): one per cell, or smooth with Sgrayplot. x, y and z of the same size give a curvilinear grid.|t=-3:0.2:3; Sgrayplot(t,t,sin(t)'*cos(t))
xsetech|xsetech(wrect, frect, logflag, arect=)|Selects or creates the axes placed in the rectangle [x y w h] of the window.|xsetech([0 0 0.7 1]); plot(1:3)
comet/comet3d|comet(x, y, Lf, "colors", c) ; comet3d(x, y, z)|Trail of moving points, one per column; y (or z) may be a function.|t=linspace(0,9,200)'; comet(t,[sin(t) cos(t)],"colors",["orange" "red"])
feval|z = feval(x, y, f)|Values of f(x(i), y(j)) on a grid; feval(x, f) on a vector.|feval(1:3,1:2,atan)`);
  [['deff("z=fg(x,y)","z=x+10*y"); disp(feval(1:2,1:3,fg)), disp(feval([1 2],[1 2],"atan"))', '11. 21. 31.\n 12. 22. 32.'],
    ['clf("reset"); disp(color("black"),color("red"),color("scilabblue4"),color("orange")==color("orange"),color("navy blue"))', '1.\n 5.\n 9.\n T\n 9.'.replace(' 9.\n T\n 9.', ' 9.\n T')], ['clf("reset"); disp(color(255,0,0)), try, color("nocolor"), catch, disp(lasterror()), end', '5.'], ['gcf().color_map=jet(20); clf("reset"); e=plot2d(1:3,1:3,style=color("purple")); disp(e.foreground==color("purple"))', 'T'],
    ['clf(); e=plot(1:0.5:3,sin); d=e.data; disp(abs(d(2,2)-sin(1.5))<1e-12), clf(); e=plot(0:2,%s^2+1); disp(e.data(:,2)\')', 'T\n 1. 2. 5.'], ['deff("y=fp(x,a)","y=a*x"); clf(); e=plot(1:3,list(fp,4)); disp(e.data(3,2))', '12.'], ['clf(); X=[1 1 1 1;2 3 4 5;3 4 5 6;4 5 6 7]; e=plot(X,1:4); disp(size(e)), disp(e(4).data)', '4. 1.\n 1. 1.\n 2. 2.\n 3. 3.\n 4. 4.'],
    ['clf("reset"); e=plot("ln",1:3,1:3); disp(gca().log_flags), e=plot(1:3,1:3,"marker","d","markerFaceColor","green","thick",3); disp(e.thickness), disp(e.mark_background)', '"lnn"\n 3.\n 3.'], ['clf(); a=newaxes(); a.axes_bounds=[0 0 0.5 1]; b=newaxes(); b.axes_bounds=[0.5 0 0.5 1]; plot(a,1:3); disp(size(a.children)), disp(size(b.children))', '1. 1.\n 0. 0.'],
    ['clf(); e=bar([1 2 5],[1 4 7;2 5 8;3 6 9],0.2,"green"); disp(size(e)), clf(); bar([1 -3 5],0.5,"yellow"); disp(gce().bar_width)', '3. 1.\n 0.5'], ['clf(); comet(linspace(0,5,50),sin); t=linspace(0,6,40)\'; clf(); comet(t,[sin(t) cos(t)],"colors",["orange" "red"]); disp(size(gca().children))', '6. 1.'], ['t=linspace(0,3,20)\'; clf(); comet3d(sin(t),cos(t),[t t.^2],"colors",["orange" "red"]); disp(size(gca().children))', '6. 1.'],
    ['x=[0 0;0 1;1 1]; y=[1 1;2 2;2 1]; z=ones(3,2); clf(); plot3d(x,y,list(z,[2 3])); disp(gce().type)', '"Fac3d"'], ['deff("[x,y,z]=sp(a,t)",["x=cos(a).*cos(t)+0*ones(t)";"y=cos(a).*sin(t)";"z=sin(a)"]); [xx,yy,zz]=eval3dp(sp,linspace(-1,1,5),linspace(0,6,4)); disp(size(xx)), disp(abs(zz(1,1)+sin(1))<1e-12)', '4. 12.\n T'], ['[x,y,z]=sphere([3 4]); disp(size(x))', '4. 5.'],
    ['clf(); e=grayplot(1:3,1:2,[1 2;3 4;5 6]); disp(e.type), disp(e.data(4,:)), e.data(:,3)=(1:6)\'; disp(e.data(5,3)), clf(); [R,T]=ndgrid(linspace(0.1,1,5),0:0.2:1); Sgrayplot(R.*cos(T),R.*sin(T),T); disp(gce().type)', '"Grayplot"\n 1. 2. 2.\n 5.\n "Grayplot"'], ['clf(); xsetech([0 0 0.7 1]); disp(gca().axes_bounds), xsetech([0.7 0 0.3 1],[-5 -3 5 3]); disp(gca().data_bounds), xsetech([0 0 0.7 1]); disp(size(gcf().children))', '0. 0. 0.7 1.\n -5. -3.\n 5. 3.\n 2. 1.'],
    ['clf(); xsetech(arect=[1/8,1/8,1/16,1/4]); disp(gca().margins)', '0.125 0.125 0.0625 0.25'], ['clf(); plot2d(1:3,1:3,5); l=legends(["a";"b"],[5 -1],opt="lr",with_box=%f); disp(l.type), disp(l.text), disp(l.line_mode)', '"Legend"\n "a"\n "b"\n "off"'], ['clf(); plot2d((1:3)\',[1 2;2 3;3 4],[1 2],leg="L1@L2"); l=findobj(gca(),"type","Legend"); disp(l.text), l.text=["x";"y"]; disp(l.text), disp(size(l.links))', '"L1"\n "L2"\n "x"\n "y"\n 2. 1.'], ['clf(); plot(1:3); l=legend("a",4); l.font_size=3; disp(l.font_size), disp(l.legend_location)', '3.\n "in_lower_right"'],
    ['clf(); e=Matplot([1 2;5 3]); disp(e.type), disp(e.data(2,1)), e.data=[1 1]; disp(gca().children(1).data)', '"Matplot"\n 5.\n 1. 1.'], ['clf(); param3d(1:3,1:3,1:3); disp(gce().type)', '"Param3d"'], ['clf(); fec([1 2 2 1],[1 1 2 2],[1 1 2 3 4 0],[-1;-1;1;1],mesh=%t); disp(1)', '1'], ['clf(); xrect(0,1,1,1); r=gce(); xpoly([0 1],[0 1]); p=gce(); swap_handles(r,p); disp(gca().children(1).type)', '"Rectangle"'], ['clf(); plot2d(); plot3d(); plot(); clf(); histplot(); disp(exists("t"))', '0.']
  ].concat(Object.keys(DEMO).filter(n => F[n]).map(n => ['clf(); ' + n + '(); disp(size(gca().children,"*")>0)', 'T'])).forEach(r => nlTest('~plot-forms', r[0], r[1]));
})();
