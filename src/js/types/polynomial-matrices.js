/* Polynomial and rational matrices: [%s 1; 1 %s], det, inv, products, indexing, horner.
   A matrix value is { pm: [scalar polynomials, row by row], r, c, d }; a 1x1 result becomes an ordinary polynomial. */
(function () {
  const isPM = v => !!v && v.pm !== undefined;
  const num0 = x => !x.im;
  const lift = x => PLV([x], [1], null);
  /* polynomials that came from plain numbers have no variable of their own */
  const wrap = (r, c, items) => {
    const src = items.find(p => p.v && p.free !== true && (p.pl.length > 1 || p.dn.length > 1)) || items.find(p => !p.free), v = src ? src.v : 's';
    items = items.map(p => p.v === v ? p : PLV(p.pl, p.dn, v));
    return r === 1 && c === 1 ? items[0] : { pm: items, v, r, c, d: new Array(r * c).fill(NaN) };
  };
  const free = x => { const p = lift(x); p.free = true; return p; };
  const toPM = (x, who) => {
    if (isPM(x)) return x;
    if (isPl(x)) return { pm: [x], r: 1, c: 1 };
    if (x && x.d && !isStr(x) && !x.fn && x.ct === undefined && !x.dims && num0(x)) return { pm: x.d.map(free), r: x.r, c: x.c };
    throw Error((who || 'Polynomial matrix') + ': real numbers or polynomials expected.');
  };
  const varOf = (a, b) => { const real = p => !p.free && (p.pl.length > 1 || p.dn.length > 1); const x = a.pm.find(real), y = b.pm.find(real); if (x && y && x.v !== y.v) throw Error('Incompatible variables: ' + x.v + ' and ' + y.v); return (x || y || a.pm.find(p => !p.free) || b.pm.find(p => !p.free) || { v: 's' }).v; };
  const op = (o, p, q, v) => simp(plOp(o, PLV(p.pl, p.dn, v), PLV(q.pl, q.dn, v)));
  const simp = p => { if (p.dn.length === 1) return p; const g = pGcd(p.pl, p.dn); if (g.length === 1) return p; return PLV(pDiv(p.pl, g)[1], pDiv(p.dn, g)[1], p.v); };
  function each(o, a, b) {
    const x = toPM(a), y = toPM(b), v = varOf(x, y), s = x.r * x.c === 1, t = y.r * y.c === 1;
    if (!s && !t && (x.r !== y.r || x.c !== y.c)) throw Error(o === 'add' ? 'Inconsistent addition.' : o === 'sub' ? 'Inconsistent subtraction.' : 'Inconsistent row/column dimensions.');
    const r = s ? y.r : x.r, c = s ? y.c : x.c;
    return wrap(r, c, Array.from({ length: r * c }, (_, k) => op(o, x.pm[s ? 0 : k], y.pm[t ? 0 : k], v)));
  }
  function mul(a, b) {
    const x = toPM(a), y = toPM(b);
    if (x.r * x.c === 1 || y.r * y.c === 1) return each('mul', a, b);
    if (x.c !== y.r) throw Error('Inconsistent multiplication.');
    const v = varOf(x, y), out = [];
    for (let i = 0; i < x.r; i++) for (let j = 0; j < y.c; j++) { let s = PLV([0], [1], v); for (let k = 0; k < x.c; k++) s = op('add', s, op('mul', x.pm[i * x.c + k], y.pm[k * y.c + j], v), v); out.push(s); }
    return wrap(x.r, y.c, out);
  }
  const square = (m, who) => { if (m.r !== m.c) throw Error(who + ': Wrong size for input argument #1: A square matrix expected.'); };
  /* determinant of a polynomial matrix: numeric determinants at roots of unity, then an inverse Fourier transform */
  function detEval(m) {
    const n = m.r, v = varOf(m, m), deg = p => { let k = p.pl.length - 1; while (k > 0 && p.pl[k] === 0) k--; return k; }; let dc = 0, dr = 0, sc = 1, whole = true;
    for (let i = 0; i < n; i++) { let a = 0, b = 0, s = 0; for (let j = 0; j < n; j++) { a = Math.max(a, deg(m.pm[j * n + i])); const q = m.pm[i * n + j]; b = Math.max(b, deg(q)); q.pl.forEach(x => { s += Math.abs(x); if (!Number.isInteger(x)) whole = false; }); } dc += a; dr += b; sc *= s || 1; }
    const D = Math.min(dc, dr), N = D + 1, dt = [];
    for (let k = 0; k < N; k++) {
      const c = Math.cos(2 * Math.PI * k / N), s = Math.sin(2 * Math.PI * k / N), R = m.pm.map(p => { let a = 0, b = 0; for (let q = p.pl.length - 1; q >= 0; q--) { const t = a * c - b * s + p.pl[q]; b = a * s + b * c; a = t; } return [a, b]; });
      let d = [1, 0]; for (let q = 0; q < n; q++) { let p = q; for (let r = q + 1; r < n; r++) if (Math.hypot(...R[r * n + q]) > Math.hypot(...R[p * n + q])) p = r; const w = R[p * n + q], h = w[0] * w[0] + w[1] * w[1]; if (!h) { d = [0, 0]; break; }
        if (p !== q) { d = [-d[0], -d[1]]; for (let j = 0; j < n; j++) { const t = R[p * n + j]; R[p * n + j] = R[q * n + j]; R[q * n + j] = t; } } d = [d[0] * w[0] - d[1] * w[1], d[0] * w[1] + d[1] * w[0]];
        for (let r = q + 1; r < n; r++) { const x = R[r * n + q], f = [(x[0] * w[0] + x[1] * w[1]) / h, (x[1] * w[0] - x[0] * w[1]) / h]; for (let j = q; j < n; j++) { const y = R[q * n + j], z = R[r * n + j]; R[r * n + j] = [z[0] - f[0] * y[0] + f[1] * y[1], z[1] - f[0] * y[1] - f[1] * y[0]]; } } }
      dt.push(d);
    }
    const o = []; for (let j = 0; j < N; j++) { let s = 0; for (let k = 0; k < N; k++) { const t = -2 * Math.PI * ((j * k) % N) / N; s += dt[k][0] * Math.cos(t) - dt[k][1] * Math.sin(t); } s /= N; if (Math.abs(s) < 1e-14 * sc) s = 0; else if (whole && Math.abs(s - Math.round(s)) < 1e-13 * sc) s = Math.round(s); o.push(s); }
    while (o.length > 1 && o[o.length - 1] === 0) o.pop(); return PLV(o, [1], v);
  }
  /* determinant by elimination over rational functions */
  function detPM(m) {
    square(m, 'det'); if (m.r > 2 && m.pm.every(p => p.dn.length === 1)) return detEval(m);
    const n = m.r, v = varOf(m, m), A = m.pm.map(p => PLV(p.pl, p.dn, v)); let d = PLV([1], [1], v), sg = 1;
    for (let c = 0; c < n; c++) {
      let p = -1; for (let r = c; r < n; r++) if (!pIsZero(A[r * n + c].pl) && (p < 0 || A[r * n + c].pl.length < A[p * n + c].pl.length)) p = r;
      if (p < 0) return PLV([0], [1], v);
      if (p !== c) { sg = -sg; for (let j = 0; j < n; j++) [A[c * n + j], A[p * n + j]] = [A[p * n + j], A[c * n + j]]; }
      const pv = A[c * n + c]; d = op('mul', d, pv, v);
      for (let r = c + 1; r < n; r++) { if (pIsZero(A[r * n + c].pl)) continue; const f = op('div', A[r * n + c], pv, v); for (let j = c; j < n; j++) A[r * n + j] = op('sub', A[r * n + j], op('mul', f, A[c * n + j], v), v); }
    }
    return sg < 0 ? plNeg(d) : d;
  }
  function invPM(m) {
    square(m, 'inv'); const n = m.r, d = detPM(m), v = d.v; if (pIsZero(d.pl)) throw Error('Problem is singular.');
    if (n === 1) return op('div', PLV([1], [1], v), m.pm[0], v);
    const minor = (i, j) => { const q = []; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (r !== i && c !== j) q.push(m.pm[r * n + c]); return n === 2 ? q[0] : detPM({ pm: q, r: n - 1, c: n - 1 }); };
    const out = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = PLV(minor(j, i).pl, minor(j, i).dn, v); out.push(op('div', (i + j) % 2 ? plNeg(c) : c, d, v)); }
    return wrap(n, n, out);
  }

  /* ---- operators ---- */
  const elem0 = elem, matmul0 = matmul, power0 = power, cmp0 = compare, tr0 = transpose, neg0 = neg, h0 = hcat, v0 = vcat, ix0 = indexM, inv0 = inv, det0 = det;
  const big = v => isPM(v) || (v && v.d && !isStr(v) && !isPl(v) && v.d.length !== 1);
  const mine = (a, b) => isPM(a) || isPM(b) || (isPl(a) && big(b)) || (isPl(b) && big(a));
  elem = function (a, b, f) {
    if (!mine(a, b)) return elem0(a, b, f);
    if (f === Math.pow) { if (!isS(b) || isPl(b)) throw Error('.^: a scalar integer exponent is expected.'); const x = toPM(a); return wrap(x.r, x.c, x.pm.map(p => plPow(p, b.d[0]))); }
    const o = f(6, 2), k = o === 8 ? 'add' : o === 4 ? 'sub' : o === 12 ? 'mul' : o === 3 ? 'div' : null;
    if (!k) throw Error('Operation not defined for polynomial matrices.');
    return each(k, a, b);
  };
  matmul = function (a, b) { return mine(a, b) ? mul(a, b) : matmul0(a, b); };
  power = function (a, b) {
    if (!isPM(a)) return power0(a, b);
    square(a, '^'); let n = b.d[0]; if (!isS(b) || !Number.isInteger(n)) throw Error('^: an integer exponent is expected.');
    let base = n < 0 ? invPM(a) : a, r = F.eye([S(a.r), S(a.r)]); for (n = Math.abs(n); n > 0; n--) r = mul(r, base); return r;
  };
  const numeric = v => v && Array.isArray(v.d) && !isStr(v) && !v.ct && !v.sm && !v.fn && !v.dims;
  compare = function (o, l, r) {
    /* == and <> on different sizes give one answer, so "if k <> [] then" works */
    if ((o === '==' || o === '<>' || o === '~=') && numeric(l) && numeric(r)) {
      const a = l.r * l.c, b = r.r * r.c, same = o === '==';
      if (!a || !b) return BOOL(same === (!a && !b));
      if (a > 1 && b > 1 && (l.r !== r.r || l.c !== r.c)) return BOOL(!same);
    }
    if (!mine(l, r)) return cmp0(o, l, r);
    const x = toPM(l), y = toPM(r), s = x.r * x.c === 1, t = y.r * y.c === 1;
    if (!s && !t && (x.r !== y.r || x.c !== y.c)) return BOOL(o !== '==');
    const m = s ? y : x; return M(m.r, m.c, m.pm.map((_, k) => cmp0(o, x.pm[s ? 0 : k], y.pm[t ? 0 : k]).d[0]), true);
  };
  transpose = function (a) { if (!isPM(a)) return tr0(a); const o = []; for (let j = 0; j < a.c; j++) for (let i = 0; i < a.r; i++) o.push(a.pm[i * a.c + j]); return wrap(a.c, a.r, o); };
  neg = function (a) { return isPM(a) ? wrap(a.r, a.c, a.pm.map(plNeg)) : neg0(a); };
  const some = l => l.length > 1 && l.some(x => isPM(x) || isPl(x));
  hcat = function (l) {
    if (l.length === 1 && (isPl(l[0]) || isPM(l[0]))) return l[0]; if (!some(l)) return h0(l);
    const m = l.map(x => toPM(x)).filter(x => x.r * x.c); if (m.some(x => x.r !== m[0].r)) throw Error('Inconsistent row/column dimensions.');
    const o = []; for (let i = 0; i < m[0].r; i++) m.forEach(x => o.push(...x.pm.slice(i * x.c, i * x.c + x.c))); return wrap(m[0].r, m.reduce((s, x) => s + x.c, 0), o);
  };
  vcat = function (l) {
    if (l.length === 1 && (isPl(l[0]) || isPM(l[0]))) return l[0]; if (!some(l)) return v0(l);
    const m = l.map(x => toPM(x)).filter(x => x.r * x.c); if (m.some(x => x.c !== m[0].c)) throw Error('Inconsistent row/column dimensions.');
    return wrap(m.reduce((s, x) => s + x.r, 0), m[0].c, m.flatMap(x => x.pm));
  };
  /* reuse numeric indexing: index a matrix of positions, then pick the polynomials */
  indexM = function (m, args) {
    const one = isPl(m) && args.every(x => x === 'all' || (x && x.d && !isStr(x) && x.d.length === 1 && x.d[0] === 1));
    if (one) return m; if (!isPM(m)) return ix0(m, args);
    const pos = ix0(M(m.r, m.c, m.pm.map((_, k) => k)), args); return wrap(pos.r, pos.c, pos.d.map(k => m.pm[k]));
  };
  const ai0 = assignIndex; assignIndex = function (name, argStr, rhsStr, sup) {
    const cur = scope.get(name); if (!isPM(cur) && rhsStr.indexOf('%') < 0 && !/[A-Za-z_]/.test(rhsStr)) return ai0(name, argStr, rhsStr, sup);
    const parts = splitTop(argStr, ',').map(x => x[0].trim());
    let rhs = null; if (isPM(cur) || /^%[sz]\b|%[sz]\b/.test(rhsStr) || [...rhsStr.matchAll(/[A-Za-z_]\w*/g)].some(x => { const v = scope.get(x[0]); return isPl(v) || isPM(v); })) rhs = evaluate(rhsStr);
    if (!rhs || !(isPM(cur) || isPl(rhs) || isPM(rhs)) || (cur && (cur.ct !== undefined || isStr(cur)))) return ai0(name, argStr, rhsStr, sup);
    const base = cur ? toPM(cur) : { pm: [], r: 0, c: 0 }, x = toPM(rhs), T = '__nl_pm';
    /* let the numeric rules decide shape and positions: 0 = new cell, k = old element, -k = element of the right-hand side */
    try {
      scope.set(T, M(base.r, base.c, base.pm.map((_, k) => k + 1))); scope.set(T + 'r', M(x.r, x.c, x.pm.map((_, k) => -k - 1)));
      ai0(T, parts.join(','), T + 'r', true); const g = scope.get(T);
      const nv = wrap(g.r, g.c, g.d.map(k => k > 0 ? base.pm[k - 1] : k < 0 ? x.pm[-k - 1] : free(0))); setVar(name, nv); if (!sup) Hooks.emit(fmtVal(name, nv));
    } finally { scope.delete(T); scope.delete(T + 'r'); }
  };
  inv = function (a) { return isPM(a) ? invPM(a) : inv0(a); };
  det = function (a) { return isPM(a) ? detPM(a) : det0(a); };

  /* ---- functions ---- */
  const entry = (n, f) => { const o = F[n]; F[n] = a => isPM(a[0]) ? f(a) : o ? o(a) : (() => { throw Error(n + ': a polynomial matrix is expected.'); })(); };
  const mapNum = (m, f) => M(m.r, m.c, m.pm.map(f));
  entry('det', a => detPM(a[0])); entry('inv', a => invPM(a[0])); entry('transpose', a => transpose(a[0]));
  { const o = F.det; F.det = a => a[0] && isPl(a[0]) ? a[0] : o(a); }
  F.determ = a => detPM(toPM(a[0], 'determ')); F.invr = a => { const m = toPM(a[0], 'invr'); return invPM(m); };
  F.detr = a => detPM(toPM(a[0], 'detr'));
  entry('trace', a => { const m = a[0]; let s = lift(0); s.v = m.v; for (let k = 0; k < Math.min(m.r, m.c); k++) s = op('add', s, m.pm[k * m.c + k], m.v); return s; });
  entry('sum', a => { const m = a[0], w = a[1] ? (isStr(a[1]) ? a[1].str : a[1].d[0] === 1 ? 'r' : 'c') : '*', z = PLV([0], [1], m.v), add = l => l.reduce((s, p) => op('add', s, p, m.v), z);
    if (w === 'r' || w === 'm' && m.r > 1) return wrap(1, m.c, Array.from({ length: m.c }, (_, j) => add(m.pm.filter((_, k) => k % m.c === j))));
    if (w === 'c' || w === 'm') return wrap(m.r, 1, Array.from({ length: m.r }, (_, i) => add(m.pm.slice(i * m.c, i * m.c + m.c)))); return add(m.pm); });
  { const o = F.kron; F.kron = a => { if (!isPM(a[0]) && !isPl(a[0]) && !isPM(a[1]) && !isPl(a[1])) return o(a); const x = toPM(a[0]), y = toPM(a[1]), v = varOf(x, y), l = []; for (let i = 0; i < x.r; i++) for (let p = 0; p < y.r; p++) for (let j = 0; j < x.c; j++) for (let q = 0; q < y.c; q++) l.push(op('mul', x.pm[i * x.c + j], y.pm[p * y.c + q], v)); return wrap(x.r * y.r, x.c * y.c, l); }; F.kron.__w = 1; CPASS.add('kron'); }
  entry('gcd', a => a[0].pm.reduce((g, p) => PLV(pGcd(g.pl, p.pl), [1], a[0].v)));
  entry('lcm', a => a[0].pm.reduce((g, p) => PLV(pDiv(pMul(g.pl, p.pl), pGcd(g.pl, p.pl))[1], [1], a[0].v)));
  entry('degree', a => mapNum(a[0], p => p.pl.length - 1));
  entry('derivat', a => wrap(a[0].r, a[0].c, a[0].pm.map(p => F.derivat([p]))));
  entry('numer', a => wrap(a[0].r, a[0].c, a[0].pm.map(p => PLV(p.pl, [1], p.v)))); entry('denom', a => wrap(a[0].r, a[0].c, a[0].pm.map(p => PLV(p.dn, [1], p.v))));
  entry('simp', a => wrap(a[0].r, a[0].c, a[0].pm.map(simp)));
  entry('clean', a => wrap(a[0].r, a[0].c, a[0].pm.map(p => { const z = c => c.map(x => Math.abs(x) < 1e-10 ? 0 : x); return PLV(z(p.pl), z(p.dn), p.v); })));
  entry('coeff', a => { const m = a[0], n = Math.max(...m.pm.map(p => p.pl.length)), ks = a[1] ? a[1].d : Array.from({ length: n }, (_, k) => k), o = [];
    for (let i = 0; i < m.r; i++) ks.forEach(k => { for (let j = 0; j < m.c; j++) o.push(m.pm[i * m.c + j].pl[k] || 0); }); return M(m.r, m.c * ks.length, o); });
  entry('horner', a => { const m = a[0], x = a[1];
    if (isPl(x)) return wrap(m.r, m.c, m.pm.map(p => { const h = c => c.reduceRight((s, q) => op('add', op('mul', s, x, x.v), PLV([q], [1], x.v), x.v), PLV([0], [1], x.v)); return p.dn.length === 1 ? h(p.pl) : op('div', h(p.pl), h(p.dn), x.v); }));
    if (!x || !isS(x)) throw Error('horner: a scalar is expected for a polynomial matrix.');
    const v = m.pm.map(p => plHorner(p, x)); if (v.some(q => q.im)) return CX(m.r, m.c, v.map(q => q.d[0]), v.map(q => q.im ? q.im[0] : 0)); return M(m.r, m.c, v.map(q => q.d[0])); });
  entry('size', a => { const m = a[0]; if (a.length > 1) { const w = isStr(a[1]) ? a[1].str : a[1].d[0]; return S(w === '*' ? m.r * m.c : w === 'r' || w === 1 ? m.r : m.c); } return M(1, 2, [m.r, m.c]); });
  { const o = FM.size; FM.size = (a, n) => isPM(a[0]) ? [S(a[0].r), S(a[0].c)] : o(a, n); }
  entry('typeof', a => STR(a[0].pm.some(p => p.dn.length > 1) ? 'rational' : 'polynomial')); entry('type', a => S(a[0].pm.some(p => p.dn.length > 1) ? 17 : 2));
  entry('string', a => vcat(Array.from({ length: a[0].r }, (_, i) => hcat(a[0].pm.slice(i * a[0].c, i * a[0].c + a[0].c).map(p => STR(plFlat(p)))))));
  entry('diag', a => { const m = a[0], n = Math.min(m.r, m.c); if (m.r === 1 || m.c === 1) { const k = m.pm.length; return wrap(k, k, Array.from({ length: k * k }, (_, q) => Math.floor(q / k) === q % k ? m.pm[q % k] : free(0))); } return wrap(n, 1, Array.from({ length: n }, (_, k) => m.pm[k * m.c + k])); });
  entry('isequal', a => BOOL(a.slice(1).every(b => compare('==', a[0], b).d.every(Boolean) && (toPM(b).r === a[0].r && toPM(b).c === a[0].c))));
  ['length', 'numel'].forEach(n => entry(n, a => S(a[0].r * a[0].c))); entry('isempty', () => BOOL(0)); entry('isreal', () => BOOL(1));

  /* isequal compares strings, lists, structs, cells and handles element by element */
  { const old = F.isequal, isC = v => v && v.ct !== undefined && !v.sm, isT = v => v && (isStr(v) || v.sm), txt = v => v.sm ? v.items.map(x => x.str) : [v.str];
    const eq = (a, b) => {
      if (!a || !b) return a === b; if (a.ob || b.ob) return a.ob === b.ob; const z = window.nlEq && window.nlEq(a, b, eq); if (z === true || z === false) return z;
      if (a === b && (isC(a) || isT(a))) return true;
      if (isT(a) || isT(b)) { if (!isT(a) || !isT(b)) return false; const x = txt(a), y = txt(b); return (a.sm ? a.r : 1) === (b.sm ? b.r : 1) && x.length === y.length && x.every((s, k) => s === y[k]); }
      if (isC(a) || isC(b)) return !!(isC(a) && isC(b) && a.ct === b.ct && (a.ty || '') === (b.ty || '') && a.items && b.items && a.items.length === b.items.length && (a.ct === 'list' || a.kind === 'tlist' || a.kind === 'mlist' || (a.r === b.r && a.c === b.c)) && a.items.every((v, k) => { const n = a.names && a.names[k], j = n && b.names ? b.names.indexOf(n) : k; return j >= 0 && eq(v, b.items[j]); }));
      if (a.fn || b.fn) return !!(a.fn && b.fn) && a.name === b.name && a.body === b.body;
      return !!old([a, b]).d[0];
    };
    F.isequal = a => { if (a.length < 2) throw Error('isequal: Wrong number of input arguments: at least 2 expected.'); return BOOL(a.slice(1).every(b => eq(a[0], b))); }; }

  /* poly(r, "s") with complex roots: conjugate pairs give a real polynomial */
  { const o = F.poly; CPASS.add('poly').add('__ix'); F.poly = a => {
    const x = a[0]; if (!x || !x.im || (a[2] && isStr(a[2]) && /^c/.test(a[2].str)) || (x.r > 1 && x.c > 1)) { if (x && x.im) throw Error('poly: complex coefficients are not supported'); return o(a); }
    let re = [1], im = [0]; x.d.forEach((p, k) => { const q = x.im[k], nr = new Array(re.length + 1).fill(0), ni = nr.slice(); re.forEach((u, j) => { const v = im[j]; nr[j + 1] += u; ni[j + 1] += v; nr[j] -= u * p - v * q; ni[j] -= u * q + v * p; }); re = nr; im = ni; });
    const sc = Math.max(...re.map(Math.abs), 1); if (im.some(v => Math.abs(v) > 1e-8 * sc)) throw Error('poly: complex roots must come in conjugate pairs');
    return PLV(re, [1], a[1] && isStr(a[1]) ? a[1].str : 's'); }; }

  /* ---- display ---- */
  function text(m) {
    const cells = m.pm.map(p => { const L = plStr(p).split('\n').map(x => x.replace(/^ {3}/, '')); if (p.dn.length === 1 && L.length === 1) L.unshift(''); return { L, w: Math.max(...L.map(x => x.length)), mid: p.dn.length === 1 ? 1 : L.findIndex(x => /^-+$/.test(x)) }; });
    const cw = Array.from({ length: m.c }, (_, j) => Math.max(...cells.filter((_, k) => k % m.c === j).map(x => x.w))), out = [];
    for (let i = 0; i < m.r; i++) {
      const row = cells.slice(i * m.c, i * m.c + m.c), top = Math.max(...row.map(x => x.mid)), h = top + Math.max(...row.map(x => x.L.length - x.mid)), rowOut = [];
      for (let l = 0; l < h; l++) rowOut.push(('   ' + row.map((x, j) => (x.L[l - (top - x.mid)] || '').padEnd(cw[j])).join('   ')).trimEnd());
      if (!rowOut[0]) rowOut.shift(); if (i && row.some(x => x.L.length > 2)) out.push(''); out.push(...rowOut);
    }
    return out.join('\n');
  }
  const fb0 = fmtBody, ds0 = dispStr, fv0 = fmtVal, vv0 = varVal, vt0 = varType;
  fmtBody = function (m) { return isPM(m) ? text(m) : fb0(m); };
  dispStr = function (v) { return isPM(v) ? text(v) : ds0(v); };
  fmtVal = function (n, v) { return isPM(v) ? ' ' + n + '  =\n\n' + text(v) + '\n' : fv0(n, v); };
  varVal = function (v) { return isPM(v) ? '[' + v.pm.slice(0, 6).map(plFlat).join(', ') + (v.pm.length > 6 ? ', …' : '') + ']' : vv0(v); };
  varType = function (v) { return isPM(v) ? 'polynomial matrix' : vt0(v); };

  const K = 's=%s; A=[s 1;1 s]; ';
  [[K + 'disp(size(A))', '2.   2.'], [K + 'disp(det(A))', '-1 + s'], [K + 'disp(horner(det(A),3))', '8.'], [K + 'B=A*A; disp(horner(B,2))', '4.'], [K + 'disp(horner(inv(A),2)*horner(A,2))', '1.'], [K + 'disp(A(1,1)==s)', 'T'],
    [K + 'disp(horner(A\',5))', '5.'], [K + 'A(2,2)=s^3; disp(degree(A(2,2)))', '3.'], [K + 'disp(typeof(A))', 'polynomial'], [K + 'disp(typeof(inv(A)))', 'rational'], [K + 'disp(horner(A*[1;2],1))', '3.'], [K + 'disp(horner(A+eye(2,2),1))', '2.'],
    ['p=[%s %s^2]; disp(size(p))', '1.   2.'], ['p=[%s;1]; disp(horner(p,4))', '4.'], [K + 'disp(coeff(A,1))', '1.   0.'], [K + 'disp(string(A(1,:)))', '"s"  "1"'], [K + 'disp(horner(sum(A),1))', '4.'], [K + 'disp(horner(s*eye(2,2)-[1 2;3 4],0))', '-1.  -2.'],
    ['disp(horner(det(%s*eye(2,2)-[1 2;3 4]),0))', '-2.'], ['disp(isequal([%s 1],[%s 1]))', 'T'], ['z=%z; disp(degree([z^2 z 1]))', '2.   1.   0.']
  , ['k=[1 2]; if k<>[] then disp("full"), end', 'full'], ['disp([]==[]), disp([]<>[])', 'T\n F'], ['disp([1 2]==[]), disp(5<>[])', 'F\n T'], ['disp([1 2 3]==[1 2]), disp([1 2 3]==[1 5 3])', 'F\n  T  F  T'], ['k=0; for i=1:3, x=find([0 1 0]>i); if x==[] then k=k+1; end, end, disp(k)', '3.']
  , ['H=matrix(1:8,2,2,2); disp(H(H>5))', '6.\n   7.\n   8.'], ['H=matrix(1:8,2,2,2); H(H>5)=0; disp(sum(H))', '15.'], ['disp(["a" "b"]==["a" "b" "c"]), disp(["a" "b"]==["a" "c"])', 'F\n  T  F']
  , ['disp(1d-3+1.5D+2)', '150.001'], ['disp(evstr(["1" "2+1"]))', '1.   3.'], ['v=[%t %f]; disp(v(1)), disp(type(v(2)))', 'T\n 4.'], ['v=[%t %f %t]; w=v([1 3]); disp(~w)', 'F  F']
  , ['s=["a" "b" "c"]; s(1:2)=["x" "y"]; disp(s)', '"x"  "y"  "c"'], ['s=["a" "b";"c" "d"]; s(2,:)=["x" "y"]; disp(s)', '"a"  "b"\n  "x"  "y"'], ['s=["a" "b" "c"]; s(2)=[]; disp(s)', '"a"  "c"'], ['s=["a" "b";"c" "d"]; s(:,1)=[]; disp(s)', '"b"\n  "d"'], ['s=[]; t="q"; s($+1)=t; s($+1)=t+"r"; disp(s\')', '"q"  "qr"'], ['s="a"; k=1; t="hello"; s(k)=t; disp(s)', '"hello"'], ['s=["a" "b" "a"]; s(s=="a")="z"; disp(s)', '"z"  "b"  "z"']
  , ['M=[1 2;3 4]; M(M>2)=0; disp(M)', '1.   2.\n   0.   0.'], ['M=[1 2;3 4]; disp(M(M>2))', '3.\n   4.'], ['M=[1 5 2;7 1 9]; M(M>4)=M(M>4)*10; disp(M)', '1.   50.    2.\n   70.    1.   90.'], ['[r,c]=find([0 1;1 0]); disp([r;c])', '2.   1.\n   1.   2.'], ['disp(size(find([0;1;1])))', '1.   2.'],
    ['disp(int8([127 128 129 130]))', '127  -128  -127  -126'], ['disp(uint8([254 255 256 257]))', '254  255    0    1'], ['disp(part("hello",[1 $])+part("abc",$:-1:1))', 'hocba'], ['a=1;b=2; [a,b]=(b,a); disp([a b])', '2.   1.'],
    ['select 3, case {1,3} then disp("in"), else disp("out"), end', 'in'], ['s.a(3).b=4; disp(s.a(3).b+1)', '5.'], ['f=list(); f(1)=cos; disp(f(1)(0))', '1.'], ['disp(%io(2))', '6.']
  , ['x.a=1;x.b="q"; y=x; disp([isequal(x,y) isequal(["a";"b"],["a";"b"]) isequal("a",1) isequal(list(1,"a"),list(1,"b"))])', 'T  T  F  F'], ['J=[1 2]; disp([J (3-1)/2])', '1.   2.   1.'], ['disp("r"==1)', 'F'], ['disp(datenum(2024,2,29,12,0,0)-datenum(2024,2,29))', '0.5'],
    ['p=poly([%i -%i],"s"); disp(coeff(p))', '1.   0.   1.'], ['S=syslin("c",[1 2;3 4],[1;0],[1 0],0); disp(S.A(2,1))', '3.']
  ].forEach(r => nlTest('polynomial-matrices', r[0], r[1]));
  addHelp(`cat:Polynomial matrices
determ|determ(P)|Determinant of a polynomial matrix. det(P) gives the same result.|determ([%s 1;1 %s])
invr|invr(P)|Inverse of a polynomial or rational matrix. inv(P) gives the same result.|invr([%s 1;1 %s])`);
})();
