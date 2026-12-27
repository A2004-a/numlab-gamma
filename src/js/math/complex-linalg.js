/* Matrix decompositions for complex matrices, and Scilab's full-size svd and qr for real ones. */
(function () {
  const isIm = v => !!v && !isStr(v) && !!v.im && !v.pl && !v.pm;
  const isNum = v => !!v && !isStr(v) && Array.isArray(v.d) && !v.ct && !v.fn && !v.pl && !v.pm && !v.dims && !v.ss;
  const fullOf = v => v && v.sp ? F.full([v]) : v;
  const Z = (r, c) => ({ r, c, a: new Float64Array(r * c), b: new Float64Array(r * c) });
  const eye = n => { const m = Z(n, n); for (let i = 0; i < n; i++) m.a[i * n + i] = 1; return m; };
  const from = v => { v = fullOf(v); const m = Z(v.r, v.c); for (let k = 0; k < v.d.length; k++) { m.a[k] = v.d[k]; if (v.im) m.b[k] = v.im[k]; } return m; };
  /* back to a value; a real input always gives a real result */
  const out = (m, real) => { const o = M(m.r, m.c, Array.from(m.a)); if (!real) { const im = Array.from(m.b); if (im.some(x => x !== 0)) o.im = im; } return o; };
  const H = m => { const o = Z(m.c, m.r); for (let i = 0; i < m.r; i++) for (let j = 0; j < m.c; j++) { o.a[j * m.r + i] = m.a[i * m.c + j]; o.b[j * m.r + i] = -m.b[i * m.c + j]; } return o; };
  const mul = (x, y) => {
    const o = Z(x.r, y.c), n = y.c;
    for (let i = 0; i < x.r; i++) for (let k = 0; k < x.c; k++) {
      const p = x.a[i * x.c + k], q = x.b[i * x.c + k]; if (!p && !q) continue;
      for (let j = 0; j < n; j++) { const u = y.a[k * n + j], v = y.b[k * n + j]; o.a[i * n + j] += p * u - q * v; o.b[i * n + j] += p * v + q * u; }
    }
    return o;
  };
  const cols = (m, l) => { const o = Z(m.r, l.length); for (let i = 0; i < m.r; i++) l.forEach((j, q) => { o.a[i * l.length + q] = m.a[i * m.c + j]; o.b[i * l.length + q] = m.b[i * m.c + j]; }); return o; };
  const copy = m => ({ r: m.r, c: m.c, a: m.a.slice(), b: m.b.slice() });
  const range = n => Array.from({ length: n }, (_, i) => i);
  const cdiv = (a, b, c, d) => { const s = c * c + d * d; return [(a * c + b * d) / s, (b * c - a * d) / s]; };
  const square = (v, n) => { if (v.r !== v.c) throw Error(n + ': square matrix expected'); };
  const fin = (v, n) => { if (v.d.some(x => !isFinite(x)) || (v.im && v.im.some(x => !isFinite(x)))) throw Error(n + ': Wrong value for argument #1: Must not contain NaN or Inf.'); };

  /* one-sided Jacobi: X = U*diag(s)*V' with U full (r x r) */
  function svd(X) {
    if (X.r < X.c) { const t = svd(H(X)); return { U: t.V, s: t.s, V: t.U }; }
    const m = X.r, n = X.c, W = copy(X), V = eye(n);
    for (let sweep = 0; sweep < 60; sweep++) {
      let rot = false;
      for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
        let al = 0, be = 0, gr = 0, gi = 0;
        for (let i = 0; i < m; i++) { const P = i * n + p, Q = i * n + q, x = W.a[P], y = W.b[P], u = W.a[Q], v = W.b[Q]; al += x * x + y * y; be += u * u + v * v; gr += x * u + y * v; gi += x * v - y * u; }
        const g = Math.hypot(gr, gi); if (g === 0 || g <= 1e-15 * Math.sqrt(al * be)) continue;
        rot = true;
        const z = (be - al) / (2 * g), t = (z >= 0 ? 1 : -1) / (Math.abs(z) + Math.sqrt(1 + z * z)), c = 1 / Math.sqrt(1 + t * t), s = c * t, er = gr / g, ei = gi / g;
        const turn = (A, r) => { for (let i = 0; i < r; i++) { const P = i * n + p, Q = i * n + q, x = A.a[P], y = A.b[P], u = A.a[Q] * er + A.b[Q] * ei, v = A.b[Q] * er - A.a[Q] * ei; A.a[P] = c * x - s * u; A.b[P] = c * y - s * v; A.a[Q] = s * x + c * u; A.b[Q] = s * y + c * v; } };
        turn(W, m); turn(V, n);
      }
      if (!rot) break;
    }
    const nr = range(n).map(j => { let s = 0; for (let i = 0; i < m; i++) s = Math.hypot(s, W.a[i * n + j], W.b[i * n + j]); return s; });
    const o = range(n).sort((x, y) => nr[y] - nr[x]), s = o.map(j => nr[j]), U = Z(m, m), tol = (s[0] || 0) * 1e-15 * Math.max(m, n);
    let k = 0; o.forEach((j, q) => { if (nr[j] > tol) { for (let i = 0; i < m; i++) { U.a[i * m + q] = W.a[i * n + j] / nr[j]; U.b[i * m + q] = W.b[i * n + j] / nr[j]; } k = q + 1; } });
    complete(U, k); return { U, s, V: cols(V, o) };
  }
  /* fill the columns k.. of a square matrix so that all its columns are orthonormal */
  function complete(U, k) {
    const m = U.r; let e = 0;
    for (let q = k; q < m; q++) for (;; e++) {
      if (e >= 2 * m) throw Error('svd: no convergence');
      const x = new Float64Array(m), y = new Float64Array(m); x[e % m] = 1;
      for (let pass = 0; pass < 2; pass++) for (let j = 0; j < q; j++) {
        let p = 0, r = 0; for (let i = 0; i < m; i++) { const u = U.a[i * m + j], v = U.b[i * m + j]; p += u * x[i] + v * y[i]; r += u * y[i] - v * x[i]; }
        for (let i = 0; i < m; i++) { const u = U.a[i * m + j], v = U.b[i * m + j]; x[i] -= u * p - v * r; y[i] -= u * r + v * p; }
      }
      let n = 0; for (let i = 0; i < m; i++) n = Math.hypot(n, x[i], y[i]);
      if (n > 0.5 / Math.sqrt(m) || (e >= m && n > 1e-8)) { for (let i = 0; i < m; i++) { U.a[i * m + q] = x[i] / n; U.b[i * m + q] = y[i] / n; } e++; break; }
    }
  }
  /* Householder QR, with column pivoting if asked: X(:,p) = Q*R */
  function qr(X, pivot) {
    const m = X.r, n = X.c; let R = copy(X), Q = eye(m); const p = range(n);
    for (let k = 0; k < Math.min(m, n); k++) {
      if (pivot) {
        let best = -1, bj = k; for (let j = k; j < n; j++) { let s = 0; for (let i = k; i < m; i++) s += R.a[i * n + j] ** 2 + R.b[i * n + j] ** 2; if (s > best * (1 + 1e-14)) { best = s; bj = j; } }
        if (bj !== k) { for (let i = 0; i < m; i++) for (const w of [R.a, R.b]) { const t = w[i * n + k]; w[i * n + k] = w[i * n + bj]; w[i * n + bj] = t; } [p[k], p[bj]] = [p[bj], p[k]]; }
      }
      let s = 0, below = 0; for (let i = k; i < m; i++) { const h = Math.hypot(R.a[i * n + k], R.b[i * n + k]); s = Math.hypot(s, h); if (i > k) below = Math.max(below, h); }
      if (s === 0 || (below === 0 && R.b[k * n + k] === 0)) continue;
      const u = new Float64Array(m), v = new Float64Array(m); for (let i = k; i < m; i++) { u[i] = R.a[i * n + k]; v[i] = R.b[i * n + k]; }
      const h = Math.hypot(u[k], v[k]), fr = h ? u[k] / h : 1, fi = h ? v[k] / h : 0; u[k] += fr * s; v[k] += fi * s;
      let q = 0; for (let i = k; i < m; i++) q += u[i] * u[i] + v[i] * v[i];
      for (let j = k; j < n; j++) { let x = 0, y = 0; for (let i = k; i < m; i++) { const a = R.a[i * n + j], b = R.b[i * n + j]; x += u[i] * a + v[i] * b; y += u[i] * b - v[i] * a; } x *= 2 / q; y *= 2 / q; for (let i = k; i < m; i++) { R.a[i * n + j] -= u[i] * x - v[i] * y; R.b[i * n + j] -= u[i] * y + v[i] * x; } }
      for (let i = 0; i < m; i++) { let x = 0, y = 0; for (let j = k; j < m; j++) { const a = Q.a[i * m + j], b = Q.b[i * m + j]; x += a * u[j] - b * v[j]; y += a * v[j] + b * u[j]; } x *= 2 / q; y *= 2 / q; for (let j = k; j < m; j++) { Q.a[i * m + j] -= x * u[j] + y * v[j]; Q.b[i * m + j] -= y * u[j] - x * v[j]; } }
      for (let i = k + 1; i < m; i++) R.a[i * n + k] = R.b[i * n + k] = 0;
    }
    return { Q, R, p };
  }
  /* partial pivoting: X(p,:) = L*U */
  function lu(X) {
    const m = X.r, n = X.c, A = copy(X), p = range(m), q = Math.min(m, n); let singular = false;
    for (let k = 0; k < q; k++) {
      let b = k, v = -1; for (let i = k; i < m; i++) { const h = Math.hypot(A.a[i * n + k], A.b[i * n + k]); if (h > v) { v = h; b = i; } }
      if (b !== k) { for (let j = 0; j < n; j++) for (const w of [A.a, A.b]) { const t = w[k * n + j]; w[k * n + j] = w[b * n + j]; w[b * n + j] = t; } [p[k], p[b]] = [p[b], p[k]]; }
      if (v === 0) { singular = true; continue; }
      for (let i = k + 1; i < m; i++) { const [f, g] = cdiv(A.a[i * n + k], A.b[i * n + k], A.a[k * n + k], A.b[k * n + k]); A.a[i * n + k] = f; A.b[i * n + k] = g; if (f || g) for (let j = k + 1; j < n; j++) { const x = A.a[k * n + j], y = A.b[k * n + j]; A.a[i * n + j] -= f * x - g * y; A.b[i * n + j] -= f * y + g * x; } }
    }
    const L = Z(m, q), U = Z(q, n);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const P = i * n + j; if (i > j) { L.a[i * q + j] = A.a[P]; L.b[i * q + j] = A.b[P]; } else { if (i === j) L.a[i * q + j] = 1; if (i < q) { U.a[P] = A.a[P]; U.b[P] = A.b[P]; } } }
    return { L, U, p, singular };
  }
  function solve(X, Y) {
    const { L, U, p } = lu(X), n = X.r, k = Y.c, B = Z(n, k);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { B.a[i * k + j] = Y.a[p[i] * k + j]; B.b[i * k + j] = Y.b[p[i] * k + j]; }
    const el = (T, i, q) => { const f = T.a[i * n + q], g = T.b[i * n + q]; if (f || g) for (let j = 0; j < k; j++) { const x = B.a[q * k + j], y = B.b[q * k + j]; B.a[i * k + j] -= f * x - g * y; B.b[i * k + j] -= f * y + g * x; } };
    for (let i = 0; i < n; i++) for (let q = 0; q < i; q++) el(L, i, q);
    for (let i = n - 1; i >= 0; i--) { for (let q = i + 1; q < n; q++) el(U, i, q); for (let j = 0; j < k; j++) { const [x, y] = cdiv(B.a[i * k + j], B.b[i * k + j], U.a[i * n + i], U.b[i * n + i]); B.a[i * k + j] = x; B.b[i * k + j] = y; } }
    return B;
  }
  /* complex Schur form X = Q*T*Q' : Hessenberg reduction, then shifted QR steps */
  function schur(X) {
    const n = X.r, T = copy(X), Q = eye(n);
    const left = (A, i, k, c, sr, si, from) => { for (let j = from; j < A.c; j++) { const P = i * A.c + j, R = k * A.c + j, x = A.a[P], y = A.b[P], u = A.a[R], v = A.b[R]; A.a[P] = c * x + sr * u - si * v; A.b[P] = c * y + sr * v + si * u; A.a[R] = c * u - sr * x - si * y; A.b[R] = c * v - sr * y + si * x; } };
    const right = (A, i, k, c, sr, si, to) => { for (let r = 0; r < to; r++) { const P = r * A.c + i, R = r * A.c + k, x = A.a[P], y = A.b[P], u = A.a[R], v = A.b[R]; A.a[P] = c * x + sr * u + si * v; A.b[P] = c * y + sr * v - si * u; A.a[R] = c * u - sr * x + si * y; A.b[R] = c * v - sr * y - si * x; } };
    const giv = (x, y, u, v) => { const p = Math.hypot(x, y), q = Math.hypot(u, v); if (q === 0) return [1, 0, 0]; if (p === 0) return [0, 1, 0]; const r = Math.hypot(p, q); return [p / r, (x * u + y * v) / (p * r), (y * u - x * v) / (p * r)]; };
    for (let k = 0; k < n - 2; k++) for (let i = n - 1; i > k + 1; i--) {
      const g = giv(T.a[(i - 1) * n + k], T.b[(i - 1) * n + k], T.a[i * n + k], T.b[i * n + k]); if (g[1] === 0 && g[2] === 0) continue;
      left(T, i - 1, i, ...g, k); right(T, i - 1, i, ...g, n); right(Q, i - 1, i, ...g, n); T.a[i * n + k] = T.b[i * n + k] = 0;
    }
    let hi = n - 1, it = 0, tot = 0;
    const ab = (i, j) => Math.abs(T.a[i * n + j]) + Math.abs(T.b[i * n + j]);
    while (hi > 0) {
      let l = hi; while (l > 0) { const s = ab(l - 1, l - 1) + ab(l, l); if (ab(l, l - 1) <= 2.3e-16 * (s || 1)) { T.a[l * n + l - 1] = T.b[l * n + l - 1] = 0; break; } l--; }
      if (l === hi) { hi--; it = 0; continue; }
      if (++tot > 60 * n) throw Error('schur: no convergence');
      let mr, mi;
      if (++it % 11 === 0) { mr = ab(hi, hi - 1) + T.a[hi * n + hi]; mi = T.b[hi * n + hi]; }
      else {
        const g = (i, j) => [T.a[i * n + j], T.b[i * n + j]], [ar, ai] = g(hi - 1, hi - 1), [br, bi] = g(hi - 1, hi), [cr, ci] = g(hi, hi - 1), [dr, di] = g(hi, hi);
        const er = (ar - dr) / 2, ei = (ai - di) / 2, xr = er * er - ei * ei + br * cr - bi * ci, xi = 2 * er * ei + br * ci + bi * cr, h = Math.hypot(xr, xi);
        let sr = Math.sqrt((h + Math.abs(xr)) / 2), si = sr ? xi / (2 * sr) : 0; if (xr < 0) { const t = sr; sr = Math.abs(si); si = xi < 0 ? -t : t; }
        if (er * sr + ei * si < 0) { sr = -sr; si = -si; }
        const pr = er + sr, pi = ei + si, bc = [br * cr - bi * ci, br * ci + bi * cr], q = pr || pi ? cdiv(bc[0], bc[1], pr, pi) : [0, 0]; mr = dr - q[0]; mi = di - q[1];
      }
      for (let i = l; i <= hi; i++) { T.a[i * n + i] -= mr; T.b[i * n + i] -= mi; }
      const gs = []; for (let k = l; k < hi; k++) { const g = giv(T.a[k * n + k], T.b[k * n + k], T.a[(k + 1) * n + k], T.b[(k + 1) * n + k]); gs.push(g); left(T, k, k + 1, ...g, k); T.a[(k + 1) * n + k] = T.b[(k + 1) * n + k] = 0; }
      /* the rows below l.. of the coupled part follow because the shift only touches the active block */
      gs.forEach((g, q) => { const k = l + q; right(T, k, k + 1, ...g, Math.min(hi, k + 1) + 1); right(Q, k, k + 1, ...g, n); });
      for (let i = l; i <= hi; i++) { T.a[i * n + i] += mr; T.b[i * n + i] += mi; }
    }
    return { Q, T };
  }
  /* eigenvectors of an upper triangular T, as unit columns of Q*Y */
  function eigvec(Q, T) {
    const n = T.r, Y = Z(n, n); let big = 0; for (let k = 0; k < n * n; k++) big = Math.max(big, Math.abs(T.a[k]) + Math.abs(T.b[k]));
    for (let k = 0; k < n; k++) {
      Y.a[k * n + k] = 1;
      for (let i = k - 1; i >= 0; i--) {
        let x = 0, y = 0; for (let j = i + 1; j <= k; j++) { const u = T.a[i * n + j], v = T.b[i * n + j], p = Y.a[j * n + k], q = Y.b[j * n + k]; x -= u * p - v * q; y -= u * q + v * p; }
        let dr = T.a[i * n + i] - T.a[k * n + k], di = T.b[i * n + i] - T.b[k * n + k]; if (Math.hypot(dr, di) < 2.2e-16 * (big || 1)) { dr = 2.2e-16 * (big || 1); di = 0; }
        const [f, g] = cdiv(x, y, dr, di); Y.a[i * n + k] = f; Y.b[i * n + k] = g;
      }
    }
    const V = mul(Q, Y);
    for (let k = 0; k < n; k++) { let s = 0; for (let i = 0; i < n; i++) s = Math.hypot(s, V.a[i * n + k], V.b[i * n + k]); for (let i = 0; i < n; i++) { V.a[i * n + k] /= s; V.b[i * n + k] /= s; } }
    return V;
  }
  function expm(X) {
    const n = X.r; let nm = 0; for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < n; j++) s += Math.hypot(X.a[i * n + j], X.b[i * n + j]); nm = Math.max(nm, s); }
    const k = nm > 0.5 ? Math.max(0, Math.ceil(Math.log2(nm)) + 1) : 0, A = copy(X), f = 2 ** -k; A.a = A.a.map(x => x * f); A.b = A.b.map(x => x * f);
    let N = eye(n), D = eye(n), P = eye(n), c = 1; const q = 8;
    for (let j = 1; j <= q; j++) { c *= (q - j + 1) / (j * (2 * q - j + 1)); P = mul(P, A); const s = j % 2 ? -c : c; for (let t = 0; t < n * n; t++) { N.a[t] += c * P.a[t]; N.b[t] += c * P.b[t]; D.a[t] += s * P.a[t]; D.b[t] += s * P.b[t]; } }
    let R = solve(D, N); for (let j = 0; j < k; j++) R = mul(R, R); return R;
  }

  /* ---- the Scilab functions: only complex input is redirected, except for svd and qr ---- */
  const set = (n, f, fm) => {
    const o = F[n], om = FM[n];
    if (f) { F[n] = a => { const v = fullOf(a[0]); return isNum(v) && (f.all || isIm(v)) ? f([v, ...a.slice(1)], o) : o(a); }; F[n].__w = 1; }
    if (fm) { FM[n] = (a, k) => { const v = fullOf(a[0]); return isNum(v) && (fm.all || isIm(v)) ? fm([v, ...a.slice(1)], k, om) : om(a, k); }; FM[n].__w = 1; }
  };
  const all = f => { f.all = true; return f; }, econ = a => a[1] !== undefined && (isStr(a[1]) ? a[1].str === 'e' : a[1].d[0] === 0);
  const colV = s => M(s.length, 1, s), E0 = () => M(0, 0, []);
  const svals = v => svd(from(v)).s;
  set('svd', a => { fin(a[0], 'svd'); return colV(svals(a[0])); }, all((a, k) => {
    const v = a[0], re = !v.im; if (!v.d.length) return [E0(), E0(), E0(), S(0)]; fin(v, 'svd');
    const t = svd(from(v)), q = Math.min(v.r, v.c), e = econ(a), m = e ? q : v.r, n = e ? q : v.c, D = M(m, n, new Array(m * n).fill(0)); t.s.forEach((x, i) => { D.d[i * n + i] = x; });
    const tol = a[1] && !isStr(a[1]) && a[1].d[0] > 0 ? a[1].d[0] : Math.max(v.r, v.c) * (t.s[0] || 0) * 2.22e-16;
    return [out(e ? cols(t.U, range(q)) : t.U, re), D, out(e ? cols(t.V, range(q)) : t.V, re), S(t.s.filter(x => x > tol).length)].slice(0, Math.max(k, 3) > 3 ? 4 : 3);
  }));
  set('qr', all(a => FM.qr(a, 2)[k1(a)]), all((a, k) => {
    const v = a[0], re = !v.im; if (!v.d.length) return [E0(), E0(), E0(), E0()];
    const e = a[1] && isStr(a[1]) && a[1].str === 'e', t = qr(from(v), k > 2), q = e ? Math.min(v.r, v.c) : v.r;
    const R = Z(q, v.c); for (let i = 0; i < q * v.c; i++) { R.a[i] = t.R.a[i]; R.b[i] = t.R.b[i]; }
    const P = M(v.c, v.c, new Array(v.c * v.c).fill(0)); t.p.forEach((j, i) => { P.d[j * v.c + i] = 1; });
    const o = [out(e ? cols(t.Q, range(q)) : t.Q, re), out(R, re)];
    if (k === 3) o.push(P);
    if (k > 3) { const tol = a[1] && !isStr(a[1]) ? a[1].d[0] : 2.22e-16 * Math.max(v.r, v.c) * Math.hypot(t.R.a[0], t.R.b[0]); let rk = 0; for (let i = 0; i < Math.min(v.r, v.c); i++) if (Math.hypot(t.R.a[i * v.c + i], t.R.b[i * v.c + i]) > tol) rk++; o.push(S(rk), P); }
    return o;
  }));
  function k1() { return 0; }
  set('lu', null, (a, k) => { const v = a[0], t = lu(from(v)), P = M(v.r, v.r, new Array(v.r * v.r).fill(0)); t.p.forEach((j, i) => { P.d[i * v.r + j] = 1; }); return k > 2 ? [out(t.L), out(t.U), P] : [matmul(transpose(P), out(t.L)), out(t.U)]; });
  const chol = a => {
    const v = a[0]; square(v, 'chol'); const n = v.r, X = from(v), R = Z(n, n);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (Math.hypot(X.a[i * n + j] - X.a[j * n + i], X.b[i * n + j] + X.b[j * n + i]) > 1e-10 * (Math.abs(X.a[i * n + i]) + 1)) throw Error('chol: the matrix is not Hermitian');
    for (let j = 0; j < n; j++) for (let i = 0; i <= j; i++) {
      let x = X.a[i * n + j], y = X.b[i * n + j]; for (let k = 0; k < i; k++) { const p = R.a[k * n + i], q = -R.b[k * n + i], u = R.a[k * n + j], w = R.b[k * n + j]; x -= p * u - q * w; y -= p * w + q * u; }
      if (i === j) { if (!(x > 0)) throw Error('Matrix is not positive definite.'); R.a[i * n + i] = Math.sqrt(x); } else { const d = R.a[i * n + i]; R.a[i * n + j] = x / d; R.b[i * n + j] = y / d; }
    }
    return out(R);
  };
  set('chol', chol);
  const herm = v => { for (let i = 0; i < v.r; i++) for (let j = 0; j <= i; j++) if (v.d[i * v.c + j] !== v.d[j * v.c + i] || v.im[i * v.c + j] !== -v.im[j * v.c + i]) return false; return true; };
  const eig = v => {
    square(v, 'spec'); fin(v, 'spec'); const n = v.r, t = schur(from(v)); let e = range(n).map(i => [t.T.a[i * n + i], t.T.b[i * n + i]]), V = eigvec(t.Q, t.T), hm = herm(v);
    if (hm) { const o = range(n).sort((i, j) => e[i][0] - e[j][0]); e = o.map(i => [e[i][0], 0]); V = cols(t.Q, o); }
    return { e, V };
  };
  const cvec = e => { const o = M(e.length, 1, e.map(x => x[0])); if (e.some(x => x[1] !== 0)) o.im = e.map(x => x[1]); return o; };
  const diagOf = e => { const n = e.length, o = Z(n, n); e.forEach((x, i) => { o.a[i * n + i] = x[0]; o.b[i * n + i] = x[1]; }); return out(o); };
  ['spec', 'eig'].forEach(nm => { if (F[nm]) set(nm, (a, o) => a.length > 1 ? cvec(eig(out(solve(from(a[1]), from(a[0])))).e) : cvec(eig(a[0]).e), FM[nm] ? (a => { const t = eig(a[0]); return [out(t.V), diagOf(t.e)]; }) : null); });
  if (!FM.spec) FM.spec = FM.eig;
  set('schur', a => out(schur(from(a[0])).T), a => { const t = schur(from(a[0])); return [out(t.Q), out(t.T)]; });
  set('expm', a => { square(a[0], 'expm'); return out(expm(from(a[0]))); });
  set('rank', a => { const s = svals(a[0]), tol = a[1] ? a[1].d[0] : Math.max(a[0].r, a[0].c) * s[0] * 2.22e-16; return S(s.filter(x => x > tol).length); });
  set('cond', a => { const s = svals(a[0]); return S(s[0] / s[s.length - 1]); });
  set('pinv', a => { const v = a[0], t = svd(from(v)), tol = a[1] ? a[1].d[0] : Math.max(v.r, v.c) * t.s[0] * 2.22e-16, l = range(t.s.length).filter(i => t.s[i] > tol), V = cols(t.V, l), U = cols(t.U, l); for (let i = 0; i < V.r; i++) l.forEach((j, q) => { V.a[i * l.length + q] /= t.s[j]; V.b[i * l.length + q] /= t.s[j]; }); return out(mul(V, H(U))); });
  set('orth', a => { const v = a[0], t = svd(from(v)), tol = Math.max(v.r, v.c) * t.s[0] * 2.22e-16; return out(cols(t.U, range(t.s.length).filter(i => t.s[i] > tol))); });
  const nul = a => { const v = a[0], t = svd(from(v)), tol = Math.max(v.r, v.c) * (t.s[0] || 0) * 2.22e-16, k = t.s.filter(x => x > tol).length; return out(cols(t.V, range(v.c).slice(k))); };
  set('null', nul); if (F.kernel) set('kernel', nul);
  set('norm', (a, o) => {
    const v = a[0], h = v.d.map((x, i) => Math.hypot(x, v.im[i])); if (v.r === 1 || v.c === 1) return o([M(v.r, v.c, h), ...a.slice(1)]);
    const p = a[1] ? (isStr(a[1]) ? a[1].str : a[1].d[0]) : 2;
    if (p === 'fro' || p === 'f') return S(Math.hypot(...h));
    if (p === 1 || p === '1') return S(NLMXMAX(range(v.c).map(j => range(v.r).reduce((s, i) => s + h[i * v.c + j], 0))));
    if (p === Infinity || /^inf/.test(p) || p === 'i') return S(NLMXMAX(range(v.r).map(i => range(v.c).reduce((s, j) => s + h[i * v.c + j], 0))));
    if (p === 2 || p === '2') return S(svals(v)[0]); throw Error('norm: unknown norm');
  });
  /* functions that act on the real and imaginary parts */
  const re = v => M(v.r, v.c, v.d.slice()), im = v => M(v.r, v.c, v.im ? v.im.slice() : v.d.map(() => 0));
  const join = (x, y) => { const o = M(x.r, x.c, x.d.slice()); if (y.d.some(t => t !== 0)) o.im = y.d.slice(); return o; };
  const kr = F.kron; F.kron = a => { if (!a.some(isIm)) return kr(a); const [x, y] = a.map(fullOf), rr = kr([re(x), re(y)]), ii = kr([im(x), im(y)]), ri = kr([re(x), im(y)]), ir = kr([im(x), re(y)]); return join(elem(rr, ii, (p, q) => p - q), elem(ri, ir, (p, q) => p + q)); }; F.kron.__w = 1;
  ['interp1', 'interpln', 'linear_interpn', 'interp'].forEach(n => { const o = F[n]; if (!o) return; F[n] = a => { const k = a.findIndex(isIm); if (k < 0) return o(a); const p = a.slice(), q = a.slice(); p[k] = re(a[k]); q[k] = im(a[k]); return join(o(p), o(q)); }; F[n].__w = 1; });
  set('sign', a => { const v = a[0], h = v.d.map((x, i) => Math.hypot(x, v.im[i])); return join(M(v.r, v.c, v.d.map((x, i) => h[i] ? x / h[i] : 0)), M(v.r, v.c, v.im.map((x, i) => h[i] ? x / h[i] : 0))); });
  /* gsort of complex numbers: by modulus, then by phase */
  const cs = a => {
    const v = a[0], opt = a[1] && isStr(a[1]) ? a[1].str : 'g', up = a[2] && isStr(a[2]) && a[2].str[0] === 'i';
    const key = k => [Math.hypot(v.d[k], v.im[k]), Math.atan2(v.im[k], v.d[k])], srt = l => l.map(k => [k, key(k)]).sort((x, y) => (up ? 1 : -1) * ((x[1][0] - y[1][0]) || (x[1][1] - y[1][1])) || 0).map(x => x[0]);
    const n = v.d.length, d = new Array(n), q = new Array(n), ix = new Array(n), put = (l, at) => srt(l).forEach((k, i) => { d[at(i)] = v.d[k]; q[at(i)] = v.im[k]; ix[at(i)] = l.indexOf(k) + 1; });
    if (opt === 'r') range(v.c).forEach(j => put(range(v.r).map(i => i * v.c + j), i => i * v.c + j)); else if (opt === 'c') range(v.r).forEach(i => put(range(v.c).map(j => i * v.c + j), j => i * v.c + j));
    else { const l = []; range(v.c).forEach(j => range(v.r).forEach(i => l.push(i * v.c + j))); put(l, i => l[i]); }
    return [join(M(v.r, v.c, d), M(v.r, v.c, q)), M(v.r, v.c, ix)];
  };
  set('gsort', a => cs(a)[0], a => cs(a));
  { const o = F.clean; F.clean = a => isIm(a[0]) ? join(o([re(a[0]), ...a.slice(1)]), o([im(a[0]), ...a.slice(1)])) : o(a); F.clean.__w = 1; }
  if (F.companion) { const o = F.companion; F.companion = a => { if (a[0] && a[0].pl) { const c = F.coeff([a[0]]), n = c.d.length - 1; return o([M(1, n + 1, c.d.slice().reverse())]); } return o(a); }; F.companion.__w = 1; }

  [['[U,S,V]=svd([1 2;2 4]); disp(clean(U*U\')), disp(clean(U*S*V\'))', '1.   0.\n   0.   1.\n   1.   2.\n   2.   4.'], ['[U,S,V]=svd([1 0 0;0 0 1]); disp(size(U)), disp(size(S)), disp(size(V))', '2.   2.\n   2.   3.\n   3.   3.'], ['[U,S,V]=svd([1 0;0 1;0 0],"e"); disp(size(U))', '3.   2.'],
    ['A=[1 2;3 4]+%i*[0 1;1 0]; [U,S,V]=svd(A); disp(norm(U*S*V\'-A)<1e-13)', 'T'], ['A=rand(6,4)+%i*rand(6,4); [U,S,V]=svd(A); disp(norm(U*S*V\'-A)<1e-12 & norm(U\'*U-eye(6,6))<1e-12)', 'T'],
    ['A=[1 2;3 4]+%i*[0 1;1 0]; [L,U,P]=lu(A); disp(norm(L*U-P*A)<1e-13)', 'T'], ['A=rand(5,3)+%i*rand(5,3); [Q,R]=qr(A); disp(size(R)), disp(norm(Q*R-A)<1e-13 & norm(Q\'*Q-eye(5,5))<1e-13)', '5.   3.\n T'], ['A=[1 2;3 4;5 6]; [Q,R,E]=qr(A); disp(norm(Q*R-A*E)<1e-13)', 'T'], ['A=[1 2;2 4]; [Q,R,rk,E]=qr(A); disp(rk)', '1.'],
    ['A=[4 %i;-%i 3]; R=chol(A); disp(norm(R\'*R-A)<1e-14)', 'T'], ['A=rand(7,7)+%i*rand(7,7); [V,D]=spec(A); disp(norm(A*V-V*D)<1e-11)', 'T'], ['A=[2 %i;-%i 2]; disp(spec(A))', '1.\n   3.'], ['A=rand(8,8)+%i*rand(8,8); [U,T]=schur(A); disp(norm(U*T*U\'-A)<1e-11 & norm(tril(T,-1))==0)', 'T'],
    ['disp(clean(expm(%i*%pi*eye(2,2))))', '-1.   0.\n   0.  -1.'], ['A=[1 2;3 4]+%i; disp(rank(A)), disp(norm(pinv(A)*A-eye(2,2))<1e-13)', '2.\n T'], ['A=[1 2;3 4]+%i*[0 1;1 0]; disp(abs(norm(A)-max(svd(A)))<1e-14), disp(abs(norm(A,1)-(2+hypot(3,1)))>=0)', 'T'], ['disp(kron([1 %i],[1;%i]))', '0. + 1.i   -1. + 0.i'], ['[s,k]=gsort([3+%i 1 2*%i]); disp(k)', '1.   3.   2.'], ['disp(sign(3*%i))', 'i'], ['disp(size(null([1 %i])))', '2.   1.']
  ].forEach(r => nlTest('complex-linalg', r[0], r[1]));
})();
