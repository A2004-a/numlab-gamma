/* ---------- Step 12: advanced linear algebra ---------- */
const EPS = 2.220446049250313e-16;
function svdJacobi(rows) {
  const m = rows.length, n = rows[0].length, U = rows.map(r => r.slice()), V = eyeRows(n);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n - 1; p++) for (let q = p + 1; q < n; q++) {
      let al = 0, be = 0, ga = 0;
      for (let i = 0; i < m; i++) { al += U[i][p] * U[i][p]; be += U[i][q] * U[i][q]; ga += U[i][p] * U[i][q]; }
      if (ga === 0 || Math.abs(ga) <= 1e-15 * Math.sqrt(al * be)) continue;
      off = Math.max(off, Math.abs(ga) / Math.sqrt(al * be));
      const ze = (be - al) / (2 * ga), t = Math.sign(ze || 1) / (Math.abs(ze) + Math.sqrt(1 + ze * ze)), c = 1 / Math.sqrt(1 + t * t), s = c * t;
      for (let i = 0; i < m; i++) { const x = U[i][p], y = U[i][q]; U[i][p] = c * x - s * y; U[i][q] = s * x + c * y; }
      for (let i = 0; i < n; i++) { const x = V[i][p], y = V[i][q]; V[i][p] = c * x - s * y; V[i][q] = s * x + c * y; }
    }
    if (off < 1e-15) break;
  }
  const sv = Array.from({ length: n }, (_, j) => Math.sqrt(U.reduce((s, r) => s + r[j] * r[j], 0)));
  const idx = sv.map((_, j) => j).sort((a, b) => sv[b] - sv[a]);
  return { U: U.map(r => idx.map(j => sv[j] > 1e-300 ? r[j] / sv[j] : 0)), s: idx.map(j => sv[j]), V: V.map(r => idx.map(j => r[j])) };
}
function svdThin(rows) {
  if (!rows.length || !rows[0].length) throw Error('svd: empty matrix');
  if (rows.length >= rows[0].length) return svdJacobi(rows);
  const t = svdJacobi(tposRows(rows));
  return { U: t.V, s: t.s, V: t.U };
}
/* Singular values of a larger matrix: Householder steps make it bidiagonal, then bisection finds the values one by one.
   Far less work than the rotations of svdJacobi, which also give U and V. */
function svdFast(M0) {
  const tall = M0.r >= M0.c, m = tall ? M0.r : M0.c, n = tall ? M0.c : M0.r, A = new Float64Array(m * n), big = nlAbsMax(M0.d, 0); if (!big) return new Array(n).fill(0);
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) A[i * n + j] = (tall ? M0.d[i * n + j] : M0.d[j * m + i]) / big;
  const b = new Float64Array(2 * n - 1), w = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    let s = 0; for (let i = k; i < m; i++) s += A[i * n + k] * A[i * n + k];
    let a = Math.sqrt(s); if (a) {
      if (A[k * n + k] > 0) a = -a; const v0 = A[k * n + k] - a, h = s - A[k * n + k] * a; A[k * n + k] = v0; w.fill(0);
      for (let i = k; i < m; i++) { const v = A[i * n + k]; if (v) for (let j = k + 1, q = i * n + j; j < n; j++, q++) w[j] += v * A[q]; }
      for (let i = k; i < m; i++) { const v = A[i * n + k] / h; if (v) for (let j = k + 1, q = i * n + j; j < n; j++, q++) A[q] -= v * w[j]; }
    }
    b[2 * k] = Math.abs(a); if (k === n - 1) break;
    const o = k * n; s = 0; for (let j = k + 1; j < n; j++) s += A[o + j] * A[o + j];
    let e = Math.sqrt(s); if (e) {
      if (A[o + k + 1] > 0) e = -e; const h = s - A[o + k + 1] * e; A[o + k + 1] -= e;
      for (let i = k + 1; i < m; i++) { const r = i * n; let t = 0; for (let j = k + 1; j < n; j++) t += A[r + j] * A[o + j]; if (t) { t /= h; for (let j = k + 1; j < n; j++) A[r + j] -= t * A[o + j]; } }
    }
    b[2 * k + 1] = Math.abs(e);
  }
  /* the singular values are the positive eigenvalues of the symmetric tridiagonal matrix with zero diagonal and b beside it */
  const N = b.length, B2 = b.map(x => x * x), below = x => { let q = -x, c = 1; for (let i = 0; i < N; i++) { if (q === 0) q = 1e-300; q = -x - B2[i] / q; if (q < 0) c++; } return c - n; };
  let top = 0; for (let i = 0; i <= N; i++) top = Math.max(top, (b[i - 1] || 0) + (b[i] || 0));
  const out = new Array(n); let hi0 = top * (1 + 1e-15) + 1e-300;
  for (let k = 0; k < n; k++) { /* the k-th largest */
    let lo = 0, hi = hi0; for (let t = 0; t < 1100; t++) { const c = (lo + hi) / 2; if (c <= lo || c >= hi || hi < 1e-18 * top) break; if (below(c) >= n - k) hi = c; else lo = c; }
    out[k] = (lo + hi) / 2 * big; hi0 = hi;
  }
  return out;
}
const svdVals = m => { if (isStr(m) || m.fn) throw Error('svd: numeric matrix expected'); return Math.min(m.r, m.c) > 40 && m.d.every(Number.isFinite) ? svdFast(m) : svdThin(rowsOf(m)).s; };
const rankTol = (m, s) => Math.max(m.r, m.c) * (s.length ? s[0] : 0) * EPS;
function pinvM(m) {
  const t = svdThin(rowsOf(m)), tol = rankTol(m, t.s), k = t.s.length;
  return fromRows(t.V.map(vr => t.U.map(ur => { let s = 0; for (let q = 0; q < k; q++) if (t.s[q] > tol) s += vr[q] * ur[q] / t.s[q]; return s; })));
}
function rrefCore(rows, tol) {
  const m = rows.length, n = m ? rows[0].length : 0, A = rows.map(r => r.slice()), piv = []; let r0 = 0;
  for (let c = 0; c < n && r0 < m; c++) {
    let p = r0; for (let i = r0 + 1; i < m; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    if (Math.abs(A[p][c]) <= tol) { for (let i = r0; i < m; i++) A[i][c] = 0; continue; }
    [A[r0], A[p]] = [A[p], A[r0]];
    const pv = A[r0][c]; for (let j = 0; j < n; j++) A[r0][j] /= pv;
    for (let i = 0; i < m; i++) if (i !== r0) { const f = A[i][c]; if (f) for (let j = 0; j < n; j++) A[i][j] -= f * A[r0][j]; }
    piv.push(c); r0++;
  }
  return { A: A, piv: piv };
}
function nullBasis(rows, tol) {
  const n = rows[0].length, r = rrefCore(rows, tol), free = [];
  for (let c = 0; c < n; c++) if (!r.piv.includes(c)) free.push(c);
  return free.map(fc => { const v = new Array(n).fill(0); v[fc] = 1; r.piv.forEach((pc, k) => { v[pc] = -r.A[k][fc]; }); return v; });
}
function solveSq(a, b) {
  if (b.r !== a.r) throw Error('Inconsistent dimensions: ' + a.r + 'x' + a.c + ' \\ ' + b.r + 'x' + b.c);
  const n = a.r, A = rowsOf(a).map((r, i) => r.concat(b.d.slice(i * b.c, i * b.c + b.c))), scale = nlAbsMax(a.d, 1e-300);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14 * scale) throw Error('matrix is singular to working precision');
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = c + 1; r < n; r++) { const f = A[r][c] / A[c][c]; if (f) for (let j = c; j < n + b.c; j++) A[r][j] -= f * A[c][j]; }
  }
  const X = Array.from({ length: n }, () => new Array(b.c).fill(0));
  for (let k = 0; k < b.c; k++) for (let i = n - 1; i >= 0; i--) { let s = A[i][n + k]; for (let j = i + 1; j < n; j++) s -= A[i][j] * X[j][k]; X[i][k] = s / A[i][i]; }
  return fromRows(X);
}
function solveLin(l, r) {
  if (isStr(l) || isStr(r) || l.fn || r.fn) throw Error('operation not defined for strings or function handles');
  if (l.r === l.c) return solveSq(l, r);
  if (r.r !== l.r) throw Error('Inconsistent dimensions: ' + l.r + 'x' + l.c + ' \\ ' + r.r + 'x' + r.c);
  return matmul(pinvM(l), r);
}
function expmN(rows) {
  if (rows.length === 1) return [[Math.exp(rows[0][0])]];
  if (!rows.every(r => r.every(Number.isFinite))) throw Error('expm: Wrong value for input argument #1: Must not contain NaN or Inf.');
  const n = rows.length, nrm = Math.max(1e-300, ...rows.map(r => sumf(r.map(Math.abs)))), sc = Math.max(0, Math.ceil(Math.log2(nrm)) + 1), f = Math.pow(2, sc);
  const X = rows.map(r => r.map(x => x / f)); let T = eyeRows(n), R = eyeRows(n);
  for (let k = 1; k <= 22; k++) { T = mulRows(T, X).map(r => r.map(x => x / k)); R = R.map((r, i) => r.map((x, j) => x + T[i][j])); }
  for (let k = 0; k < sc; k++) R = mulRows(R, R);
  return R;
}
function cholN(rows) {
  const n = rows.length, L = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
    if (Math.abs(rows[i][j] - rows[j][i]) > 1e-10 * (1 + Math.abs(rows[i][j]))) throw Error('chol: matrix must be symmetric');
    let s = rows[i][j]; for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
    if (i === j) { if (s <= 0) throw Error('chol: matrix must be positive definite'); L[i][i] = Math.sqrt(s); } else L[i][j] = s / L[j][j];
  }
  return tposRows(L);
}
function charPoly(rows) {
  const n = rows.length, c = [1]; let Mk = rows.map(r => r.map(() => 0));
  for (let k = 1; k <= n; k++) {
    Mk = mulRows(rows, Mk).map((r, i) => r.map((x, j) => x + (i === j ? c[k - 1] : 0)));
    const AM = mulRows(rows, Mk); let tr = 0; for (let i = 0; i < n; i++) tr += AM[i][i];
    c.push(-tr / k);
  }
  return c;
}
function magicN(n) {
  if (n < 1) return M(0, 0, []);
  if (n === 1) return S(1);
  if (n === 2) throw Error('magic: no magic square of order 2 exists');
  let A = Array.from({ length: n }, () => new Array(n).fill(0));
  if (n % 2 === 1) {
    let i = 0, j = (n - 1) / 2;
    for (let k = 1; k <= n * n; k++) { A[i][j] = k; const ni = (i - 1 + n) % n, nj = (j + 1) % n; if (A[ni][nj]) i = (i + 1) % n; else { i = ni; j = nj; } }
  } else if (n % 4 === 0) {
    const h = v => v % 4 === 0 || v % 4 === 3;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const k = i * n + j + 1; A[i][j] = h(i) === h(j) ? n * n + 1 - k : k; }
  } else {
    const p = n / 2, Mp = rowsOf(magicN(p)), k = (n - 2) / 4;
    for (let i = 0; i < p; i++) for (let j = 0; j < p; j++) { A[i][j] = Mp[i][j]; A[i][j + p] = Mp[i][j] + 2 * p * p; A[i + p][j] = Mp[i][j] + 3 * p * p; A[i + p][j + p] = Mp[i][j] + p * p; }
    const cols = []; for (let j = 0; j < k; j++) cols.push(j); for (let j = n - k + 1; j < n; j++) cols.push(j);
    cols.forEach(j => { for (let i = 0; i < p; i++) { const t = A[i][j]; A[i][j] = A[i + p][j]; A[i + p][j] = t; } });
    [0, k].forEach(j => { const t = A[k][j]; A[k][j] = A[k + p][j]; A[k + p][j] = t; });
  }
  return fromRows(A);
}
const eigVecsGeneral = rows => {
  const n = rows.length, vals = eigVals(rows), scale = nlAbsMax(rows.flat(), 1e-300), V = Array.from({ length: n }, () => new Array(n).fill(0)), used = new Array(n).fill(false);
  for (let k = 0; k < n; k++) {
    if (used[k]) continue;
    const same = []; for (let q = k; q < n; q++) if (Math.abs(vals[q] - vals[k]) <= 1e-6 * (1 + Math.abs(vals[k]))) { same.push(q); used[q] = true; }
    const lam = sumf(same.map(q => vals[q])) / same.length, sh = rows.map((r, i) => r.map((x, j) => x - (i === j ? lam : 0)));
    let basis = []; for (const tf of [1e-10, 1e-8, 1e-6, 1e-4]) { basis = nullBasis(sh, tf * scale); if (basis.length) break; }
    if (!basis.length) throw Error('eig: could not compute the eigenvectors');
    same.forEach((q, t) => {
      const v = basis[Math.min(t, basis.length - 1)], nr = Math.sqrt(sumf(v.map(x => x * x))) || 1;
      let big = 0; v.forEach((x, i) => { if (Math.abs(x) > Math.abs(v[big]) + 1e-12) big = i; });
      const sg = v[big] < 0 ? -1 : 1;
      for (let i = 0; i < n; i++) V[i][q] = sg * v[i] / nr;
    });
  }
  return { vals: vals, V: V };
};
Object.assign(F, {
  svd: a => { const s = svdVals(a[0]); return M(s.length, 1, s); },
  cond: a => { const s = svdVals(a[0]), lo = s[s.length - 1]; return S(lo > 0 ? s[0] / lo : Infinity); },
  rank: a => { const s = svdVals(a[0]), tol = rankTol(a[0], s); return S(s.filter(v => v > tol).length); },
  pinv: a => { if (isStr(a[0]) || a[0].fn) throw Error('pinv: numeric matrix expected'); return pinvM(a[0]); },
  null: a => {
    const m = a[0], n = m.c, rows = rowsOf(m); while (rows.length < n) rows.push(new Array(n).fill(0));
    const t = svdJacobi(rows), tol = rankTol(m, t.s), keep = t.s.map((v, i) => i).filter(i => t.s[i] <= tol);
    return keep.length ? fromRows(t.V.map(r => keep.map(i => r[i]))) : M(n, 0, []);
  },
  orth: a => { const t = svdThin(rowsOf(a[0])), tol = rankTol(a[0], t.s), keep = t.s.map((v, i) => i).filter(i => t.s[i] > tol); return keep.length ? fromRows(t.U.map(r => keep.map(i => r[i]))) : M(a[0].r, 0, []); },
  chol: a => fromRows(cholN(rowsOf(needSq(a[0], 'chol')))),
  expm: a => fromRows(expmN(rowsOf(needSq(a[0], 'expm')))),
  rref: a => fromRows(rrefCore(rowsOf(a[0]), Math.max(a[0].r, a[0].c) * EPS * nlAbsMax(a[0].d, 1e-300)).A),
  linsolve: a => solveLin(a[0], a[1]),
  poly: a => {
    const m = a[0];
    if (m.r === m.c && m.r > 1) { const c = charPoly(rowsOf(m)); return M(1, c.length, c); }
    let c = [1]; m.d.forEach(r => { const nc = new Array(c.length + 1).fill(0); c.forEach((x, i) => { nc[i] += x; nc[i + 1] -= x * r; }); c = nc; });
    return M(1, c.length, c);
  },
  magic: a => magicN(num(a[0], 'magic')),
  hilb: a => { const n = num(a[0], 'hilb'); return M(n, n, Array.from({ length: n * n }, (_, k) => 1 / (Math.floor(k / n) + (k % n) + 1))); },
  vander: a => { const v = a[0].d, n = v.length; return M(n, n, Array.from({ length: n * n }, (_, k) => Math.pow(v[Math.floor(k / n)], n - 1 - (k % n)))); },
  toeplitz: a => { const c = a[0].d, r = a[1] ? a[1].d : c, m = c.length, n = r.length; return M(m, n, Array.from({ length: m * n }, (_, k) => { const i = Math.floor(k / n), j = k % n; return i >= j ? c[i - j] : r[j - i]; })); },
  issymmetric: a => BOOL(a[0].r === a[0].c && isSymRows(rowsOf(a[0]))),
  isdiag: a => BOOL(a[0].d.every((x, k) => x === 0 || Math.floor(k / a[0].c) === k % a[0].c))
});
Object.assign(FM, {
  svd: a => { const t = svdThin(rowsOf(a[0])); return [fromRows(t.U), fromRows(t.s.map((v, i) => t.s.map((_, j) => i === j ? v : 0))), fromRows(t.V)]; },
  eig: a => {
    const m = needSq(a[0], 'eig'), rows = rowsOf(m), n = rows.length;
    if (isSymRows(rows)) { const r = jacobiEig(rows); return [fromRows(r.vecs), M(n, n, Array.from({ length: n * n }, (_, k) => Math.floor(k / n) === k % n ? r.vals[k % n] : 0))]; }
    const g = eigVecsGeneral(rows);
    return [fromRows(g.V), M(n, n, Array.from({ length: n * n }, (_, k) => Math.floor(k / n) === k % n ? g.vals[k % n] : 0))];
  },
  rref: a => { const r = rrefCore(rowsOf(a[0]), Math.max(a[0].r, a[0].c) * EPS * nlAbsMax(a[0].d, 1e-300)); return [fromRows(r.A), M(1, r.piv.length, r.piv.map(c => c + 1))]; }
});

