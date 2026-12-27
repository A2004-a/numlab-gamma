/* ---------- Step 2: function handles & numerical methods ---------- */
const hdesc = h => h.name ? '@' + h.name : '@(' + h.params.join(',') + ') ' + h.body;
function callFn(f, args) {
  if (f && isStr(f)) f = { fn: true, name: f.str };
  if (!f || !f.fn) throw Error('function handle expected');
  if (f.name) {
    if (funcs.has(f.name)) { const r = callUser(f.name, args, 1); return r.length ? r[0] : null; }
    if (F[f.name]) return F[f.name](args);
    throw Error('Undefined function: ' + f.name);
  }
  if (++callDepth > (window.nlDepth ? window.nlDepth.max : 150)) { callDepth--; throw Error('Recursion too deep in anonymous function'); }
  const saved = scope;
  try {
    scope = new Map(f.cap);
    f.params.forEach((p, k) => { if (args[k] !== undefined) scope.set(p, args[k]); });
    return evaluate(f.body);
  } finally { scope = saved; callDepth--; }
}
const scalarFn = (fh, name) => x => { const r = callFn(fh, [S(x)]); if (!r || isStr(r) || r.fn || !r.d.length) throw Error(name + ': function must return a number'); return r.d[0]; };
function integ(fh, a, b, tol) {
  const g = scalarFn(fh, 'integral'); let cnt = 0;
  const cg = x => { if (++cnt > 2e6) throw Error('integral: too many function evaluations'); return g(x); };
  let lo = a, hi = b, sign = 1, ff = cg;
  if (lo > hi) { [lo, hi] = [hi, lo]; sign = -1; }
  const fin = v => isFinite(v) ? v : 0;
  if (!isFinite(lo) && !isFinite(hi)) { ff = t => fin(cg(t / (1 - t * t)) * (1 + t * t) / Math.pow(1 - t * t, 2)); lo = -1; hi = 1; }
  else if (!isFinite(hi)) { const a0 = lo; ff = t => fin(cg(a0 + t / (1 - t)) / ((1 - t) * (1 - t))); lo = 0; hi = 1; }
  else if (!isFinite(lo)) { const b0 = hi; ff = t => fin(cg(b0 - t / (1 - t)) / ((1 - t) * (1 - t))); lo = 0; hi = 1; }
  const rec = (a, b, fa, fm, fb, whole, tl, depth) => {
    const m = (a + b) / 2, lm = (a + m) / 2, rm = (m + b) / 2, flm = ff(lm), frm = ff(rm);
    const left = (m - a) / 6 * (fa + 4 * flm + fm), right = (b - m) / 6 * (fm + 4 * frm + fb), d = left + right - whole;
    if (depth <= 0 || Math.abs(d) <= 15 * tl) return left + right + d / 15;
    return rec(a, m, fa, flm, fm, left, tl / 2, depth - 1) + rec(m, b, fm, frm, fb, right, tl / 2, depth - 1);
  };
  let tot = 0; const N = 4, w = (hi - lo) / N;
  for (let k = 0; k < N; k++) {
    const x0 = lo + k * w, x1 = x0 + w, fa = ff(x0), fb = ff(x1), fm = ff((x0 + x1) / 2);
    tot += rec(x0, x1, fa, fm, fb, w / 6 * (fa + 4 * fm + fb), tol / N, 40);
  }
  return sign * tot;
}
function fzeroScalar(fh, x0) {
  const fv = scalarFn(fh, 'fzero'); let a, b, fa, fb;
  if (x0.length >= 2) {
    a = x0[0]; b = x0[1]; fa = fv(a); fb = fv(b);
    if (fa === 0) return a; if (fb === 0) return b;
    if (fa * fb > 0) throw Error('fzero: f(a) and f(b) must have opposite signs');
  } else {
    a = x0[0]; fa = fv(a); if (fa === 0) return a;
    let step = Math.abs(a) * 0.1 || 0.1, found = false;
    for (let k = 0; k < 60 && !found; k++) {
      for (const sg of [1, -1]) { b = a + sg * step; fb = fv(b); if (fb === 0) return b; if (fa * fb < 0) { found = true; break; } }
      step *= 1.6;
    }
    if (!found) throw Error('fzero: could not find a sign change near x0');
  }
  let side = 0;
  for (let it = 0; it < 400; it++) {
    const c = (a * fb - b * fa) / (fb - fa), fc = fv(c);
    if (Math.abs(fc) < 1e-15 || Math.abs(b - a) < 1e-14 * (1 + Math.abs(c))) return c;
    if (fc * fb > 0) { b = c; fb = fc; if (side === -1) fa /= 2; side = -1; }
    else { a = c; fa = fc; if (side === 1) fb /= 2; side = 1; }
  }
  return (a + b) / 2;
}
function newtonSys(fh, x0) {
  const n = x0.d.length; let x = x0.d.slice();
  const ev = v => { const r = callFn(fh, [M(x0.r, x0.c, v)]); if (!r || r.d.length !== n) throw Error('fsolve: function must return ' + n + ' values'); return r.d; };
  const nrm = v => Math.sqrt(sumf(v.map(q => q * q)));
  for (let it = 0; it < 100; it++) {
    const f0 = ev(x), nf = nrm(f0);
    if (nf < 1e-12) break;
    const J = Array.from({ length: n }, () => new Array(n));
    for (let j = 0; j < n; j++) { const h = 1e-7 * Math.max(1, Math.abs(x[j])), xp = x.slice(); xp[j] += h; const f1 = ev(xp); for (let i = 0; i < n; i++) J[i][j] = (f1[i] - f0[i]) / h; }
    const dx = matmul(inv(fromRows(J)), M(n, 1, f0)).d;
    let lam = 1, xn = x.map((v, i) => v - dx[i]);
    for (let k = 0; k < 20; k++) { if (nrm(ev(xn)) < nf * (1 - 1e-4 * lam) || k === 19) break; lam /= 2; xn = x.map((v, i) => v - lam * dx[i]); }
    x = xn;
  }
  return x;
}
function nelder(fv, x0) {
  const n = x0.length; let sx = [x0.slice()];
  for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] = p[i] !== 0 ? p[i] * 1.05 : 0.00025; sx.push(p); }
  let fs = sx.map(fv);
  for (let it = 0; it < 400 * n + 400; it++) {
    const idx = fs.map((_, i) => i).sort((p, q) => fs[p] - fs[q]); sx = idx.map(i => sx[i]); fs = idx.map(i => fs[i]);
    const size = NLMXMAX(sx.slice(1).map(p => Math.max(...p.map((v, k) => Math.abs(v - sx[0][k])))));
    if (Math.abs(fs[n] - fs[0]) <= 1e-14 * (1 + Math.abs(fs[0])) && size <= 1e-9 * (1 + NLMXMAX(sx[0].map(Math.abs)))) break;
    const cen = sx[0].map((_, k) => sumf(sx.slice(0, n).map(p => p[k])) / n);
    const at = c => cen.map((v, k) => v + c * (sx[n][k] - v));
    const xr = at(-1), fr = fv(xr);
    if (fr < fs[0]) { const xe = at(-2), fe = fv(xe); if (fe < fr) { sx[n] = xe; fs[n] = fe; } else { sx[n] = xr; fs[n] = fr; } }
    else if (fr < fs[n - 1]) { sx[n] = xr; fs[n] = fr; }
    else {
      const xc = fr < fs[n] ? at(-0.5) : at(0.5), fc = fv(xc);
      if (fc < Math.min(fr, fs[n])) { sx[n] = xc; fs[n] = fc; }
      else for (let i = 1; i <= n; i++) { sx[i] = sx[0].map((v, k) => v + 0.5 * (sx[i][k] - v)); fs[i] = fv(sx[i]); }
    }
  }
  const b = fs.indexOf(NLMXMIN(fs)); return { x: sx[b], f: fs[b] };
}
function goldenMin(fv, a, b) {
  const g = (Math.sqrt(5) - 1) / 2; let c = b - g * (b - a), d = a + g * (b - a), fc = fv(c), fd = fv(d);
  for (let k = 0; k < 200 && Math.abs(b - a) > 1e-12 * (1 + Math.abs(a) + Math.abs(b)); k++) {
    if (fc < fd) { b = d; d = c; fd = fc; c = b - g * (b - a); fc = fv(c); } else { a = c; c = d; fc = fd; d = a + g * (b - a); fd = fv(d); }
  }
  const x = (a + b) / 2; return { x: x, f: fv(x) };
}
const DP_A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729], [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]];
const DP_C = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1];
const DP_B5 = [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84, 0];
const DP_B4 = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40];
function dp45(f, t0, tf, y0, rtol, atol) {
  const dir = Math.sign(tf - t0) || 1; let t = t0, y = y0.slice(), h = Math.abs(tf - t0) / 50, steps = 0;
  const T = [t], Y = [y.slice()];
  while ((tf - t) * dir > 1e-13 * (1 + Math.abs(tf))) {
    if (++steps > 200000) throw Error('ode: too many steps (problem may be stiff)');
    if (h < 1e-14 * (1 + Math.abs(t))) throw Error('ode: step size became too small');
    if ((t + dir * h - tf) * dir > 0) h = Math.abs(tf - t);
    const k = [];
    for (let st = 0; st < 7; st++) k.push(f(t + DP_C[st] * dir * h, y.map((v, i) => { let acc = 0; for (let j = 0; j < st; j++) acc += DP_A[st][j] * k[j][i]; return v + dir * h * acc; })));
    const y5 = y.map((v, i) => { let q = 0; for (let j = 0; j < 6; j++) q += DP_B5[j] * k[j][i]; return v + dir * h * q; });
    let err = 0;
    y.forEach((v, i) => { let e = 0; for (let j = 0; j < 7; j++) e += (DP_B5[j] - DP_B4[j]) * k[j][i]; err = Math.max(err, Math.abs(h * e) / (atol + rtol * Math.max(Math.abs(v), Math.abs(y5[i])))); });
    if (err <= 1) { t += dir * h; y = y5; T.push(t); Y.push(y.slice()); }
    h *= Math.min(5, Math.max(0.2, 0.9 * Math.pow(err || 1e-10, -0.2)));
  }
  return { T: T, Y: Y };
}
function odeRun(fh, ts, y0) {
  const n = y0.length;
  const f = (t, y) => { const r = callFn(fh, [S(t), M(n, 1, y)]); if (!r || isStr(r) || r.fn || r.d.length !== n) throw Error('ode: f(t,y) must return ' + n + ' values'); return r.d; };
  if (ts.length === 2) return dp45(f, ts[0], ts[1], y0, 1e-6, 1e-9);
  let y = y0.slice(); const T = [ts[0]], Y = [y.slice()];
  for (let k = 1; k < ts.length; k++) { const o = dp45(f, ts[k - 1], ts[k], y, 1e-8, 1e-10); y = o.Y[o.Y.length - 1]; T.push(ts[k]); Y.push(y.slice()); }
  return { T: T, Y: Y };
}
const odeOut = o => [M(o.T.length, 1, o.T), fromRows(o.Y)];
function interp1(xs, ys, xq, meth) {
  const idx = xs.map((_, i) => i).sort((p, q) => xs[p] - xs[q]), x = idx.map(i => xs[i]), y = idx.map(i => ys[i]), n = x.length;
  if (n < 2) throw Error('interp1: at least two points are required');
  let y2 = null;
  if (meth === 'spline') {
    y2 = new Array(n).fill(0); const u = new Array(n).fill(0);
    for (let i = 1; i < n - 1; i++) { const sig = (x[i] - x[i - 1]) / (x[i + 1] - x[i - 1]), p = sig * y2[i - 1] + 2; y2[i] = (sig - 1) / p; u[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]) - (y[i] - y[i - 1]) / (x[i] - x[i - 1]); u[i] = (6 * u[i] / (x[i + 1] - x[i - 1]) - sig * u[i - 1]) / p; }
    for (let k = n - 2; k >= 0; k--) y2[k] = y2[k] * y2[k + 1] + u[k];
  }
  return v => {
    if (!(v >= x[0] && v <= x[n - 1])) return NaN;
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x[mid] > v) hi = mid; else lo = mid; }
    const h = x[hi] - x[lo], A = (x[hi] - v) / h, B = (v - x[lo]) / h;
    if (meth === 'nearest') return B >= 0.5 ? y[hi] : y[lo];
    if (meth === 'previous') return v === x[hi] ? y[hi] : y[lo];
    if (meth === 'next') return v === x[lo] ? y[lo] : y[hi];
    if (meth === 'spline') return A * y[lo] + B * y[hi] + ((A * A * A - A) * y2[lo] + (B * B * B - B) * y2[hi]) * h * h / 6;
    return A * y[lo] + B * y[hi];
  };
}
const sysArgs = a => a[0].fn || (isStr(a[0]) && !isStr(a[1])) ? [a[0], a[1]] : [a[1], a[0]];
const vecFn = (fh, x0) => v => { const r = callFn(fh, [M(x0.r, x0.c, v)]); if (!r || isStr(r) || !r.d.length) throw Error('function must return a number'); return r.d[0]; };
Object.assign(F, {
  feval: a => { if (!a.length) throw Error('feval: function expected'); return callFn(a[0], a.slice(1)); },
  arrayfun: a => { const m = a[1]; if (!m || isStr(m)) throw Error('arrayfun: numeric array expected'); const sf = scalarFn(a[0], 'arrayfun'); return M(m.r, m.c, m.d.map(sf)); },
  func2str: a => STR(hdesc(a[0])),
  str2func: a => { const t = toS(a[0]).trim(); return t[0] === '@' ? evaluate(t) : { r: 1, c: 1, d: [NaN], fn: true, name: t }; },
  integral: a => S(integ(a[0], num(a[1], 'integral'), num(a[2], 'integral'), a[3] ? num(a[3], 'integral') : 1e-10)),
  intg: a => S(integ(a[2], num(a[0], 'intg'), num(a[1], 'intg'), a[3] ? num(a[3], 'intg') : 1e-10)),
  fzero: a => S(fzeroScalar(a[0], a[1].d)),
  fsolve: a => { const [fh, x0] = sysArgs(a); if (x0.d.length === 1) return S(fzeroScalar(fh, x0.d)); return M(x0.r, x0.c, newtonSys(fh, x0)); },
  fminsearch: a => { const [fh, x0] = sysArgs(a); const o = nelder(vecFn(fh, x0), x0.d); return M(x0.r, x0.c, o.x); },
  fminbnd: a => S(goldenMin(scalarFn(a[0], 'fminbnd'), num(a[1], 'fminbnd'), num(a[2], 'fminbnd')).x),
  ode45: a => odeOut(odeRun(a[0], a[1].d, a[2].d))[1],
  ode: a => { const o = odeRun(a[3], [num(a[1], 'ode')].concat(a[2].d), a[0].d); return transpose(fromRows(o.Y.slice(1))); },
  interp1: a => { const meth = a[3] ? toS(a[3]) : 'linear', f = interp1(a[0].d, a[1].d, a[2], meth); return map(a[2], f); },
  fplot: a => { const f = scalarFn(a[0], 'fplot'), lim = a[1] ? a[1].d : [-5, 5], n = 300, xs = Array.from({ length: n }, (_, k) => lim[0] + (lim[1] - lim[0]) * k / (n - 1)); return F.plot([M(1, n, xs), M(1, n, xs.map(f))].concat(a[2] && isStr(a[2]) ? [a[2]] : [])); }
});
F.quad = F.integral;
Object.assign(FM, {
  fzero: a => { const x = fzeroScalar(a[0], a[1].d); return [S(x), S(scalarFn(a[0], 'fzero')(x))]; },
  fsolve: a => { const [fh, x0] = sysArgs(a); const x = x0.d.length === 1 ? S(fzeroScalar(fh, x0.d)) : M(x0.r, x0.c, newtonSys(fh, x0)); const r = callFn(fh, [x]); return [x, r]; },
  fminsearch: a => { const [fh, x0] = sysArgs(a); const o = nelder(vecFn(fh, x0), x0.d); return [M(x0.r, x0.c, o.x), S(o.f)]; },
  fminbnd: a => { const o = goldenMin(scalarFn(a[0], 'fminbnd'), num(a[1], 'fminbnd'), num(a[2], 'fminbnd')); return [S(o.x), S(o.f)]; },
  ode45: a => odeOut(odeRun(a[0], a[1].d, a[2].d))
});

