/* Linear systems as values: S1*S2, S1+S2, inv(S), [S1 S2], S1/.S2, S(i,j), S'  in state space and as transfer matrices,
   MIMO ss2tf / tf2ss, lft, minimal realizations and transmission zeros. */
(function () {
  const isSS = v => !!v && v.ss === 1, isR = v => !!v && (v.pl !== undefined || v.pm !== undefined), isNum = v => !!v && Array.isArray(v.d) && !v.ss && !isR(v) && !isStr(v) && !v.ct && !v.sm && !v.fn && !v.dims;
  const Z = (r, c) => M(r, c, new Array(r * c).fill(0)), I = n => { const m = Z(n, n); for (let i = 0; i < n; i++) m.d[i * n + i] = 1; return m; };
  const mul = (a, b) => { const o = Z(a.r, b.c); for (let i = 0; i < a.r; i++) for (let k = 0; k < a.c; k++) { const x = a.d[i * a.c + k]; if (x) for (let j = 0; j < b.c; j++) o.d[i * b.c + j] += x * b.d[k * b.c + j]; } return o; };
  const prod = (...l) => l.reduce(mul), add = (a, b, k = 1) => M(a.r, a.c, a.d.map((x, i) => x + k * b.d[i])), sc = (a, k) => M(a.r, a.c, a.d.map(x => x * k));
  const tr = a => { const o = Z(a.c, a.r); for (let i = 0; i < a.r; i++) for (let j = 0; j < a.c; j++) o.d[j * a.r + i] = a.d[i * a.c + j]; return o; };
  const sub = (a, r, c) => M(r.length, c.length, r.flatMap(i => c.map(j => a.d[i * a.c + j]))), seq = (a, n) => Array.from({ length: n }, (_, k) => a + k);
  /* block([[a,b],[c,d]]) */
  const block = g => { const R = g.map(r => r[0].r), C = g[0].map(x => x.c), n = C.reduce((s, x) => s + x, 0), o = []; g.forEach((row, q) => { for (let i = 0; i < R[q]; i++) row.forEach(b => { for (let j = 0; j < b.c; j++) o.push(b.d[i * b.c + j]); }); }); return M(R.reduce((s, x) => s + x, 0), n, o); };
  const solveInv = m => { if (!m.r) return m; const r = F.inv([m]); if (r.d.some(x => !Number.isFinite(x))) throw Error('Problem is singular.'); return r; };
  const mk = (A, B, C, D, dt) => ({ ss: 1, cs: 1, A, B, C, D, x0: Z(A.r, 1), dt, r: 1, c: 1, d: [NaN] });
  const gain = (D, dt) => mk(Z(0, 0), Z(0, D.c), Z(D.r, 0), D, dt);
  const dtJoin = l => { const t = l.filter(x => x && x.dt !== undefined && x.dt !== null).map(x => x.dt); const n = t.filter(x => x !== undefined); if (!n.length) return undefined; const u = n[0], v = n.find(x => x !== u); if (v !== undefined && [u, v].includes('c')) throw Error('The systems have different time domains.'); return v === undefined ? u : typeof v === 'number' ? v : u; };
  const items = v => v.pm ? v.pm : [v], shape = v => v.ss ? [v.C.r, v.B.c] : [v.r, v.c];
  const tag = (v, dt) => { if (dt === undefined || !isR(v)) return v; const o = { ...v, dt, cs: 1 }; return o; };

  /* controllable part by an orthonormal basis of B, A*B, ...; the observable part is its dual */
  const reach = (A, B, tol) => {
    const n = A.r, Q = [], sB = nlAbsMax(B.d, 1e-300), sA = nlAbsMax(A.d, 1);
    const put = (v, s) => { for (let t = 0; t < 2; t++) Q.forEach(q => { const p = q.reduce((a, x, i) => a + x * v[i], 0); v = v.map((x, i) => x - p * q[i]); }); const m = Math.hypot(...v); if (m > tol * s && Q.length < n) Q.push(v.map(x => x / m)); };
    if (!n) return Z(0, 0);
    for (let j = 0; j < B.c; j++) { const v = seq(0, n).map(i => B.d[i * B.c + j]); if (Math.hypot(...v)) put(v, sB); }
    for (let k = 0; k < Q.length; k++) put(seq(0, n).map(i => { let s = 0; for (let j = 0; j < n; j++) s += A.d[i * n + j] * Q[k][j]; return s; }), sA);
    return Q.length ? tr(M(Q.length, n, Q.flat())) : Z(n, 0);
  };
  const red = (s, tol) => { const Q = reach(s.A, s.B, tol), T = tr(Q); if (Q.c === s.A.r) return s; return mk(prod(T, s.A, Q), mul(T, s.B), mul(s.C, Q), s.D, s.dt); };
  const dual = s => mk(tr(s.A), tr(s.C), tr(s.B), tr(s.D), s.dt);
  const minss = (s, tol = 1e-10) => dual(red(dual(red(s, tol)), tol));

  const siso = (n, d, dt) => { /* controllable form of n/d */
    const N = d.length - 1; if (n.length > d.length) throw Error('tf2ss: the transfer function must be proper'); const l = d[N], D = n.length === d.length ? n[N] / l : 0;
    const A = Z(N, N), B = Z(N, 1), C = Z(1, N); for (let i = 0; i < N - 1; i++) A.d[i * N + i + 1] = 1; for (let j = 0; j < N; j++) { A.d[(N - 1) * N + j] = -d[j] / l; C.d[j] = ((n[j] || 0) - D * d[j]) / l; } if (N) B.d[N - 1] = 1;
    return mk(A, B, C, S(D), dt);
  };
  const strip = c => { c = c.slice(); while (c.length > 1 && c[c.length - 1] === 0) c.pop(); return c; };
  const toSS = (v, dt = 'c') => {
    if (isSS(v)) return v; if (isNum(v)) return gain(v, dt); if (!isR(v)) throw Error('A linear system is expected.');
    const d = v.dt === undefined ? dt : v.dt, p = items(v), rows = [];
    for (let i = 0; i < v.r; i++) rows.push(hs(p.slice(i * v.c, i * v.c + v.c).map(q => siso(strip(q.pl), strip(q.dn), d))));
    const s = vs(rows); return v.r * v.c === 1 ? s : minss(s);
  };
  const diag2 = (a, b) => block([[a, Z(a.r, b.c)], [Z(b.r, a.c), b]]);
  const hs = l => l.reduce((a, b) => { if (a.D.r !== b.D.r) throw Error('Inconsistent row/column dimensions.'); return mk(diag2(a.A, b.A), diag2(a.B, b.B), block([[a.C, b.C]]), block([[a.D, b.D]]), a.dt); });
  const vs = l => l.reduce((a, b) => { if (a.D.c !== b.D.c) throw Error('Inconsistent row/column dimensions.'); return mk(diag2(a.A, b.A), block([[a.B], [b.B]]), diag2(a.C, b.C), block([[a.D], [b.D]]), a.dt); });
  const side = (a, b) => mk(diag2(a.A, b.A), diag2(a.B, b.B), diag2(a.C, b.C), diag2(a.D, b.D), a.dt);
  const plus = (a, b, k) => { if (a.D.r !== b.D.r || a.D.c !== b.D.c) throw Error(k > 0 ? 'Inconsistent addition.' : 'Inconsistent subtraction.'); return mk(diag2(a.A, b.A), block([[a.B], [b.B]]), block([[a.C, sc(b.C, k)]]), add(a.D, b.D, k), a.dt); };
  const times = (a, b) => { if (a.D.c !== b.D.r) throw Error('Inconsistent multiplication.'); return mk(block([[a.A, mul(a.B, b.C)], [Z(b.A.r, a.A.r), b.A]]), block([[mul(a.B, b.D)], [b.B]]), block([[a.C, mul(a.D, b.C)]]), mul(a.D, b.D), a.dt); };
  const invs = s => { if (s.D.r !== s.D.c) throw Error('inv: a square system is expected.'); let E; try { E = solveInv(s.D); } catch (e) { throw Error('inv: the D matrix of the system is singular, so its inverse is not proper.'); } return mk(add(s.A, prod(s.B, E, s.C), -1), mul(s.B, E), sc(mul(E, s.C), -1), E, s.dt); };
  /* connect the outputs yi to the inputs ui (u(ui)=y(yi)) and keep the other channels */
  const close = (s, yi, ui) => {
    const y1 = seq(0, s.D.r).filter(i => !yi.includes(i)), u1 = seq(0, s.D.c).filter(i => !ui.includes(i)), x = seq(0, s.A.r);
    const B1 = sub(s.B, x, u1), B2 = sub(s.B, x, ui), C1 = sub(s.C, y1, x), C2 = sub(s.C, yi, x), D11 = sub(s.D, y1, u1), D12 = sub(s.D, y1, ui), D21 = sub(s.D, yi, u1), D22 = sub(s.D, yi, ui);
    let W; try { W = solveInv(add(I(yi.length), D22, -1)); } catch (e) { throw Error('The feedback loop is not well posed (algebraic loop).'); }
    const L = mul(W, C2), K = mul(W, D21); return mk(add(s.A, mul(B2, L)), add(B1, mul(B2, K)), add(C1, mul(D12, L)), add(D11, mul(D12, K)), s.dt);
  };
  const scal = (v, r, c) => isNum(v) && v.d.length === 1 ? M(r, c, new Array(r * c).fill(v.d[0])) : v;
  const pair = (a, b) => { const dt = dtJoin([a, b]); return [toSS(a, dt), toSS(b, dt)]; };
  const feed = (a, b) => { /* a/(1+b*a) */
    const [p, k] = pair(a, b), [ny, nu] = shape(p); if (k.D.r !== nu || k.D.c !== ny) throw Error('/.: Inconsistent dimensions.');
    const D1 = p.D, D2 = k.D, W = solveInv(add(I(ny), mul(D1, D2))), WC = mul(W, p.C), WD = mul(W, D1), V = add(I(nu), mul(D2, WD), -1);
    return mk(block([[add(p.A, prod(p.B, D2, WC), -1), add(prod(p.B, D2, WD, k.C), mul(p.B, k.C), -1)], [mul(k.B, WC), add(k.A, prod(k.B, WD, k.C), -1)]]), block([[mul(p.B, V)], [mul(k.B, WD)]]), block([[WC, sc(mul(WD, k.C), -1)]]), WD, p.dt);
  };

  /* ---- operators ---- */
  const e0 = elem, m0 = matmul, i0 = inv, n0 = neg, t0 = transpose, h0 = hcat, v0 = vcat, x0 = indexM, p0 = power, c0 = compare;
  const anySS = (a, b) => isSS(a) || isSS(b), keep = (a, b, r) => isR(r) && (a && a.cs || b && b.cs) ? tag(r, dtJoin([a, b])) : r;
  elem = function (a, b, f) {
    if (!anySS(a, b)) return keep(a, b, e0(a, b, f));
    const o = f(6, 2), one = v => shape(v)[0] * shape(v)[1] === 1;
    if (o === 8 || o === 4) { const s = shape(isSS(a) ? a : b), [x, y] = pair(scal(a, ...s), scal(b, ...s)); return plus(x, y, o === 8 ? 1 : -1); }
    if (o === 12 && (one(a) || one(b))) return matmul(a, b);
    if (o === 3 && one(b)) return matmul(a, isSS(b) ? invs(b) : inv(b));
    throw Error('Operation not defined for state-space systems.');
  };
  matmul = function (a, b) {
    if (!anySS(a, b)) return keep(a, b, m0(a, b));
    const one = v => isNum(v) && v.d.length === 1; if (one(a)) return mk(b.A, b.B, sc(b.C, a.d[0]), sc(b.D, a.d[0]), b.dt); if (one(b)) return mk(a.A, sc(a.B, b.d[0]), a.C, sc(a.D, b.d[0]), a.dt);
    const [x, y] = pair(a, b), rep = (s, n) => Array.from({ length: n - 1 }).reduce(t => side(t, s), s);
    if (x.D.r * x.D.c === 1 && y.D.r > 1) return times(rep(x, y.D.r), y); if (y.D.r * y.D.c === 1 && x.D.c > 1) return times(x, rep(y, x.D.c)); return times(x, y);
  };
  inv = function (a) { return isSS(a) ? invs(a) : keep(a, null, i0(a)); };
  neg = function (a) { return isSS(a) ? mk(a.A, a.B, sc(a.C, -1), sc(a.D, -1), a.dt) : keep(a, null, n0(a)); };
  transpose = function (a) { return isSS(a) ? dual(a) : keep(a, null, t0(a)); };
  power = function (a, b) { if (!isSS(a)) return keep(a, null, p0(a, b)); let k = b.d[0], s = k < 0 ? invs(a) : a, r = gain(I(a.D.r), a.dt); if (!Number.isInteger(k)) throw Error('^: an integer exponent is expected.'); for (k = Math.abs(k); k > 0; k--) r = times(r, s); return r; };
  const empty = v => isNum(v) && !v.d.length;
  const cat = (l, f, g) => { if (l.length === 1 && isSS(l[0])) return l[0]; if (!l.some(isSS)) { const t = l.length > 1 && l.some(isR) && l.some(x => x && x.cs); return t ? tag(f(l), dtJoin(l)) : f(l); } const k = l.filter(x => !empty(x)), dt = dtJoin(k); return g(k.map(x => toSS(x, dt))); };
  hcat = function (l) { return cat(l, h0, hs); }; vcat = function (l) { return cat(l, v0, vs); };
  const FLD = [null, null, 'A', 'B', 'C', 'D', 'x0', 'dt'];
  indexM = function (m, args) {
    if (!isSS(m)) { if (m && (m.pm || m.pl) && !m.cs && args.length === 1 && isStr(args[0]) && /^(num|den|dt)$/.test(args[0].str)) return args[0].str === 'dt' ? M(0, 0, []) : F.__cf([m, args[0]]); if (m && m.pm && m.cs) { if (args.length === 1 && isStr(args[0])) return F.__cf([m, args[0]]); return tag(x0(m, args), m.dt); } if (m && m.pl && m.cs && args.length === 1 && isStr(args[0])) return F.__cf([m, args[0]]); return x0(m, args); }
    if (args.length === 1 && args[0] !== 'all') { const a = args[0]; if (isStr(a)) return F.__cf([m, a]); if (isNum(a) && a.d.length === 1 && FLD[a.d[0]]) return F.__cf([m, STR(FLD[a.d[0]])]); if (m.D.r === 1) args = [S(1), a]; else if (m.D.c === 1) args = [a, S(1)]; else throw Error('Two indices are expected for a system with several inputs and outputs.'); }
    if (args.length !== 2) throw Error('Invalid index.');
    const pos = (a, n) => a === 'all' ? seq(0, n) : (a.b ? a.d.flatMap((x, k) => x ? [k] : []) : a.d.map(x => x - 1)).map(k => { if (!(k >= 0 && k < n)) throw Error('Invalid index.'); return k; });
    const r = pos(args[0], m.D.r), c = pos(args[1], m.D.c), x = seq(0, m.A.r); return mk(m.A, sub(m.B, x, c), sub(m.C, r, x), sub(m.D, r, c), m.dt);
  };
  compare = function (o, l, r) { if (!anySS(l, r)) return c0(o, l, r); const same = isSS(l) && isSS(r) && ['A', 'B', 'C', 'D'].every(k => l[k].r === r[k].r && l[k].c === r[k].c && l[k].d.every((x, i) => x === r[k].d[i])) && l.dt === r.dt; if (o === '==') return BOOL(same); if (o === '<>' || o === '~=') return BOOL(!same); throw Error('Operation not defined for state-space systems.'); };
  window.feedbackOp = (a, b) => { if (anySS(a, b)) return feed(a, b); const n = shape(a)[0], x = matmul(a, b); return matmul(inv(elem(n === 1 ? S(1) : I(n), x, (p, q) => p + q)), a); };

  /* ---- functions ---- */
  const wrap = (r, c, l, dt) => tag(r * c === 1 ? l[0] : { pm: l, v: l[0].v, r, c, d: new Array(r * c).fill(NaN) }, dt);
  const oldTf = F.ss2tf, oldSs = F.tf2ss, oldCf = F.__cf, oldSys = F.syslin, oldZ = F.trzeros, oldP = F.poles;
  F.ss2tf = a => {
    const s = a[0]; if (!isSS(s)) return s; const [r, c] = shape(s), l = [], x = seq(0, s.A.r), v = s.dt === 'c' ? 's' : 'z';
    for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) { const e = minss(mk(s.A, sub(s.B, x, [j]), sub(s.C, [i], x), sub(s.D, [i], [j]), s.dt)); const g = e.A.r ? oldTf([e]) : PLV([e.D.d[0]], [1], v); const k = Math.max(...g.pl.map(Math.abs)) * 1e-13; l.push({ ...g, pl: strip(g.pl.map(q => Math.abs(q) <= k ? 0 : q)), v }); }
    return wrap(r, c, l, s.dt);
  };
  F.tf2ss = a => isSS(a[0]) ? a[0] : a[0] && a[0].pl && a[0].v ? oldSs(a) : toSS(a[0]);
  F.syslin = a => {
    const pmIn = a.slice(1).some(v => v && v.pm), dom = a[0];
    if (a.length === 2 && isSS(a[1])) return { ...a[1], dt: oldSys([dom, S(0), S(0), S(0)]).dt };
    if (!pmIn && !(a.length === 3 && isNum(a[1]) && isNum(a[2])) && !(a.length === 2 && isNum(a[1]))) return oldSys(a);
    const dt = oldSys([dom, S(0), S(0), S(0)]).dt; return tag(a.length === 3 ? e0(isNum(a[1]) ? e0(a[1], PLV([1], [1], (a[2].pm || a[2].pl) ? a[2].v : 's'), (x, y) => x * y) : a[1], a[2], (x, y) => x / y) : isNum(a[1]) ? { pm: a[1].d.map(x => PLV([x], [1], 's')), v: 's', r: a[1].r, c: a[1].c, d: a[1].d.map(() => NaN) } : a[1], dt);
  };
  F.__cf = a => { const x = a[0], f = a[1].str; if (!x.pm) return f === 'x0' || f === 'X0' ? (x.ss ? x.x0 : S(0)) : oldCf(a); if (f === 'num') return wrap(x.r, x.c, x.pm.map(p => PLV(p.pl, [1], p.v))); if (f === 'den') return wrap(x.r, x.c, x.pm.map(p => PLV(p.dn, [1], p.v))); if (f === 'dt') return typeof x.dt === 'number' ? S(x.dt) : STR(x.dt); throw Error('Unknown field: ' + f); };
  F.poles = a => a[0] && a[0].pm ? F.spec([toSS(a[0]).A]) : oldP(a);
  /* transmission zeros of a system with any number of inputs and outputs */
  const pencilZeros = s => {
    s = minss(s); const n = s.A.r, p = s.D.r, m = s.D.c; if (!n) return [];
    const run = seed => {
      let B = s.B, C = s.C, D = s.D, q = seed; const rnd = (r, c) => M(r, c, seq(0, r * c).map(() => { q = (q * 16807) % 2147483647; return q / 2147483647 - 0.5; }));
      if (p > m) { const T = rnd(m, p); C = mul(T, C); D = mul(T, D); } else if (m > p) { const T = rnd(m, p); B = mul(B, T); D = mul(D, T); }
      const N = n + D.r, sg = 0.3713 + (seed % 7) / 11, P = block([[add(s.A, I(n), -sg), B], [C, D]]), E = Z(N, N); for (let i = 0; i < n; i++) E.d[i * N + i] = 1;
      let G; try { G = mul(solveInv(P), E); } catch (e) { return []; }
      const w = F.spec([sub(G, seq(0, n), seq(0, n))]), o = []; w.d.forEach((x, k) => { const y = w.im ? w.im[k] : 0, h = x * x + y * y; if (h > 1e-10) o.push([sg + x / h, -y / h]); }); return o;
    };
    const a = run(12345); if (p === m) return a; const b = run(998877); return a.filter(z => b.some(w => Math.hypot(z[0] - w[0], z[1] - w[1]) < 1e-6 * (1 + Math.hypot(...z))));
  };
  const cvec = l => l.length ? (l.some(z => Math.abs(z[1]) > 1e-10 * (1 + Math.abs(z[0]))) ? CX(l.length, 1, l.map(z => z[0]), l.map(z => z[1])) : M(l.length, 1, l.map(z => z[0]))) : M(0, 0, []);
  F.trzeros = a => { const g = a[0]; if (g && g.pl) return oldZ(a); const s = toSS(g); if (s.D.d.length === 1) return oldZ([F.ss2tf([s])]); if (s.D.r !== s.D.c) return callFn({ fn: true, name: '%nl_tz' }, [s]); return cvec(pencilZeros(s)); }; F.tzero = F.zero = F.trzeros;
  F.minss = a => minss(toSS(a[0]), a[1] ? a[1].d[0] : 1e-10);
  F.ss2ss = a => { let s = toSS(a[0]); if (a.length < 2) return s; const T = a[1], Ti = solveInv(T); if (a[2]) s = mk(add(s.A, mul(s.B, a[2])), s.B, add(s.C, mul(s.D, a[2])), s.D, s.dt); if (a[3]) s = mk(add(s.A, mul(a[3], s.C)), add(s.B, mul(a[3], s.D)), s.C, s.D, s.dt); return mk(prod(Ti, s.A, T), mul(Ti, s.B), mul(s.C, T), s.D, s.dt); };
  FM.lft = (a) => {
    const P = a[0], two = a.length < 3, K = two ? a[1] : a[2], dt = dtJoin([P, K]), p = toSS(P, dt), k = toSS(K, dt); let ny, nu, r = [0, 0];
    if (two) { ny = k.D.c; nu = k.D.r; } else { ny = a[1].d[0]; nu = a[1].d[1]; if (a[3]) r = a[3].d; else r = [k.D.r - nu, k.D.c - ny]; }
    const n = p.D.r, m = p.D.c; if (ny > n || nu > m || k.D.c < ny || k.D.r < nu) throw Error('lft: Inconsistent dimensions.');
    const s = side(p, k), out = close(s, [...seq(n - ny, ny), ...seq(n, nu)], [...seq(m, ny), ...seq(m - nu, nu)]);
    const v = isSS(P) || isSS(K) ? out : isR(P) || isR(K) ? F.ss2tf([out]) : out.D; return [v, M(1, 2, [r[0], r[1]])];
  };
  F.lft = a => FM.lft(a)[0];
  { const o = F.horner; F.horner = a => { const s = a[0], x = a[1]; if (!isSS(s)) return o(a); if (!isNum(x) || x.d.length !== 1) return o([F.ss2tf([s]), x]);
      const z = matmul(x, I(s.A.r)); return s.A.r ? elem(matmul(matmul(s.C, inv(elem(z, s.A, (p, q) => p - q))), s.B), s.D, (p, q) => p + q) : s.D; }; F.horner.__w = 1; }
  F.sysdiag = (o => a => a.some(isSS) ? a.map(x => toSS(x, dtJoin(a))).reduce(side) : a.some(x => x && x.cs) ? tag(o(a), dtJoin(a)) : o(a))(F.sysdiag);
  { const o = F.size, oM = FM.size; F.size = a => { if (!isSS(a[0])) return o(a); const q = shape(a[0]); if (a.length === 1) return M(1, 2, q); const k = isStr(a[1]) ? { r: 0, c: 1, '*': 2 }[a[1].str] : a[1].d[0] - 1; return S(k === 2 ? q[0] * q[1] : q[k]); }; F.size.__w = 1;
    FM.size = (a, n) => isSS(a[0]) ? (n === 3 ? [...shape(a[0]), a[0].A.r] : shape(a[0])).map(S) : oM(a, n); FM.size.__w = 1; }
  ['csim', 'dsimul', 'step', 'impulse', 'lsim'].forEach(n => { [F, FM].forEach(T => { const o = T[n]; if (o) { T[n] = (a, k) => o(a.map(v => v && v.pm ? toSS(v) : v), k); T[n].__w = 1; } }); });
  /* regulator and estimator gains with Scilab's convention: A+B*K and A+K*C are stable */
  { const o = FM.lqr, oe = FM.lqe, L = (s, Q, R, S0) => { const disc = s.dt !== 'c', Ri = solveInv(R), A = add(s.A, prod(s.B, Ri, S0), -1), Q1 = add(Q, prod(tr(S0), Ri, S0), -1); const X = (disc ? F.dare : F.care)([A, s.B, Q1, R]);
      const K = disc ? sc(mul(solveInv(add(R, prod(tr(s.B), X, s.B))), add(prod(tr(s.B), X, s.A), S0)), -1) : sc(mul(Ri, add(mul(tr(s.B), X), S0)), -1); return [K, X]; };
    FM.lqr = (a, k) => { if (!isSS(a[0])) return o(a, k); const s = a[0]; if (a.length === 1) return L(s, mul(tr(s.C), s.C), mul(tr(s.D), s.D), mul(tr(s.D), s.C)); return L(s, a[1], a[2] || I(s.B.c), a[3] && a[3].d.length > 1 | (s.B.c * s.A.r === 1) ? (a[3].r === s.B.c && a[3].c === s.A.r ? a[3] : tr(a[3])) : Z(s.B.c, s.A.r)); };
    FM.lqr.__w = 1; F.lqr = a => FM.lqr(a, 1)[0];
    FM.lqe = (a, k) => { if (!isSS(a[0])) return oe(a, k); const s = a[0], d = mk(tr(s.A), tr(s.C), Z(0, s.A.r), Z(0, s.C.r), s.dt), Bw = s.B, Dw = s.D; const r = a.length === 1 ? L(d, mul(Bw, tr(Bw)), mul(Dw, tr(Dw)), mul(Dw, tr(Bw))) : L(d, a[1], a[2], a[3] && a[3].d.length === s.A.r * s.C.r ? tr(a[3]) : Z(s.C.r, s.A.r)); return [tr(r[0]), r[1]]; };
    FM.lqe.__w = 1; F.lqe = a => FM.lqe(a, 1)[0]; }
  /* pole placement for several inputs: a random combination of the inputs makes the pair cyclic */
  { const o = F.ppol; F.ppol = a => { const [A, B, p] = a; if (B.c === 1) return o(a); let q = 4711; const rnd = (r, c) => M(r, c, seq(0, r * c).map(() => { q = (q * 16807) % 2147483647; return q / 2147483647 - 0.5; }));
      let best = null, err = Infinity; const nA = nlAbsMax(A.d, 1); for (let t = 0; t < 12; t++) { try { const F0 = sc(rnd(B.c, A.r), t ? nA : 0), g = rnd(B.c, 1), k = o([add(A, mul(B, F0)), mul(B, g), p]), K = add(mul(g, k), F0, -1), n = Math.hypot(...K.d); if (n < err) { err = n; best = K; } } catch (e) { if (t === 11 && !best) throw e; } } return best; }; }
  'horner syslin lft minss ss2ss ss2tf tf2ss trzeros tzero zero poles __cf ppol lqr lqe size'.split(' ').forEach(n => { if (F[n]) F[n].__w = 1; if (FM[n]) FM[n].__w = 1; CPASS.add(n); });

  /* S.A = ..., S("A") = ..., S(5) = ... on a system variable */
  const rs = runStatement; runStatement = function (s, sup) {
    const m = /^\s*([A-Za-z_]\w*)\s*(?:\.(A|B|C|D|X0|x0|dt)|\(\s*(?:["'](A|B|C|D|X0|dt)["']|([2-7]))\s*\))\s*=(?!=)([\s\S]+)$/.exec(s), v = m && scope.get(m[1]);
    if (!m || !isSS(v)) return rs(s, sup); const k = (m[2] || m[3] || FLD[+m[4]]).replace('X0', 'x0'), x = evaluate(m[5]), n = { ...v };
    n[k] = k === 'dt' ? (isStr(x) ? x.str : x.d[0]) : x; setVar(m[1], n); if (!sup) Hooks.emit(fmtVal(m[1], n));
  };

  [['T=syslin("c",-1,1,1,0)*syslin("c",-2,1,1,0); disp(T.A)', '-1.   1.\n   0.  -2.'], ['S=syslin("c",-1,1,1,0); disp(ss2tf(S+S))', '2'], ['S=syslin("c",-1,1,1,1); T=inv(S); disp(T.A)', '-2.'],
   ['S=syslin("c",-1,1,1,0); T=[S;S 0*S]; disp(1)', 'nconsistent'], ['S=syslin("c",-1,1,1,0); T=[S 1]; disp(T.D)', '0.   1.'], ['S=syslin("c",-1,1,1,0); T=S/.S; disp(spec(T.A)+1)', 'i'], ['S=syslin("c",-1,2,3,0); T=S\'; disp([T.B T.C])', '3.   2.'],
   ['S=syslin("c",-1,1,1,0); T=2*S-S; g=ss2tf(minss(T)); disp(g)', '1 + s'], ['S=syslin("c",[-1 0;0 -2],eye(2,2),eye(2,2)); T=S(2,2); disp(ss2tf(T))', '2 + s'], ['H=syslin("c",[1/%s 1;%s/(%s+1) 2]); S=tf2ss(H); disp(size(S.A)), disp(norm(coeff(numer(ss2tf(S)-H)))<1e-10)', '2.   2.\n T'],
   ['S=syslin("c",-1,1,1,0); S.A=-3; S("D")=2; S(7)="d"; disp([S.A S.D]), disp(S.dt)', '-3.   2.\n  "d"'], ['P=[1/%s, 1/(%s+1); 1/(%s+2),2/%s]; R=1/(%s-1); a=lft(P,R); b=P(1,1)+P(1,2)*R*inv(1-P(2,2)*R)*P(2,1); disp(abs(horner(a,3)-horner(b,3))<1e-9)', 'T'],
   ['S=ssrand(2,3,4); [r,c]=size(S); disp([r c])', '2.   3.'], ['A=[1 2;0 3]; S=syslin("c",A,eye(2,2),eye(2,2),eye(2,2)); disp(gsort(trzeros(S)))', '2.\n   0.'], ['A=rand(4,4); B=rand(4,2); K=ppol(A,B,[-1 -2 -3 -4]); disp(norm(gsort(real(spec(A-B*K)))-[-1;-2;-3;-4])<1e-6)', 'T'],
   ['P=syslin("c",[0 1;0 0],[0;1],[1 0;0 0],[0;1]); K=lqr(P); disp(max(real(spec(P.A+P.B*K)))<0)', 'T'], ['P=syslin("c",[0 1;0 0],[0;1],[1 0],0); [K,X]=lqe(P,eye(2,2),1); disp(max(real(spec(P.A+K*P.C)))<0)', 'T'], ['g=syslin("c",1/(%s+1)); h=g*g; disp(h.dt)', 'c'], ['disp(2/.5)', '4.'], ['disp([1 2].*.[1;1])', '1.   2.\n   1.   2.'], ['disp([2 4].\\[4 4])', '2.   1.'], ['A=[1 2]\'.*.[1 3]; disp(A)', '1.   3.\n   2.   6.'], ['disp([%s 1].*.[1;2])', '2s   2'], ['disp(horner(syslin("c",-1,1,2,3),1)), disp(horner(syslin("c",-1,1,2,3),%i))', '4.\n 4. - i']
  ].forEach(r => nlTest('system-algebra', r[0], r[1]));
})();
