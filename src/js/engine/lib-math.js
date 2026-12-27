/* ---------- Step 1: extended math & matrix library ---------- */
const rowsOf = m => Array.from({ length: m.r }, (_, i) => m.d.slice(i * m.c, i * m.c + m.c));
const fromRows = rs => M(rs.length, rs.length ? rs[0].length : 0, rs.flat());
const eyeRows = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0));
const mulRows = (a, b) => a.map(r => b[0].map((_, j) => r.reduce((s, x, k) => s + x * b[k][j], 0)));
const tposRows = a => a[0].map((_, j) => a.map(r => r[j]));
const sumf = d => d.reduce((s, x) => s + x, 0);
const medf = d => { const s = d.slice().sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const varf = d => { const n = d.length, mu = sumf(d) / n; return d.reduce((s, x) => s + (x - mu) * (x - mu), 0) / (n - 1); };
const mapB = (m, f) => { const r = map(m, f); r.b = true; return r; };
const gcdN = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; };
const isPrimeN = n => { if (n < 2 || !Number.isInteger(n)) return 0; for (let i = 2; i * i <= n; i++) if (n % i === 0) return 0; return 1; };
function dimOf(x) { if (x === undefined || (!isStr(x) && !x.d.length)) return 0; if (isStr(x)) return x.str === 'r' ? 1 : x.str === 'c' ? 2 : 0; return num(x, 'dim'); }
function reduceDim(m, dimArg, fn, name) {
  if (!m || isStr(m)) throw Error(name + ': numeric argument expected');
  const dim = dimOf(dimArg);
  if (dim === 0) return S(fn(m.d));
  if (dim === 1) { const out = []; for (let j = 0; j < m.c; j++) { const col = []; for (let i = 0; i < m.r; i++) col.push(m.d[i * m.c + j]); out.push(fn(col)); } return M(1, m.c, out); }
  return M(m.r, 1, rowsOf(m).map(fn));
}
function qrDecomp(rows) {
  const m = rows.length, n = rows[0].length, cols = Array.from({ length: n }, (_, j) => rows.map(r => r[j])), Q = [], R = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let j = 0; j < n; j++) {
    let v = cols[j].slice();
    for (let k = 0; k < Q.length; k++) { const r = Q[k].reduce((s, x, i) => s + x * v[i], 0); R[k][j] = r; v = v.map((x, i) => x - r * Q[k][i]); }
    const nr = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); R[j][j] = nr;
    Q.push(nr > 1e-14 ? v.map(x => x / nr) : new Array(m).fill(0));
  }
  return { Q: tposRows(Q), R: R };
}
function jacobiEig(A) {
  const n = A.length, a = A.map(r => r.slice()), v = eyeRows(n);
  for (let sweep = 0; sweep < 100; sweep++) {
    let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j];
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const th = (a[q][q] - a[p][p]) / (2 * a[p][q]), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1)), c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < n; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = v[k][p], y = v[k][q]; v[k][p] = c * x - s * y; v[k][q] = s * x + c * y; }
    }
  }
  const vals = a.map((r, i) => r[i]), idx = vals.map((_, i) => i).sort((x, y) => vals[x] - vals[y]);
  return { vals: idx.map(i => vals[i]), vecs: v.map(r => idx.map(i => r[i])) };
}
function eigVals(rows) {
  const n = rows.length; let A = rows.map(r => r.slice());
  const scale = nlAbsMax(rows.flat(), 1e-300);
  for (let it = 0; it < 3000; it++) {
    const mu = A[n - 1][n - 1] + 1e-9 * scale;
    const B = A.map((r, i) => r.map((x, j) => x - (i === j ? mu : 0)));
    const { Q, R } = qrDecomp(B);
    A = mulRows(R, Q).map((r, i) => r.map((x, j) => x + (i === j ? mu : 0)));
    let off = 0; for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) off += Math.abs(A[i][j]);
    if (off < 1e-11 * scale) break;
  }
  let off = 0; for (let i = 1; i < n; i++) for (let j = 0; j < i; j++) off += Math.abs(A[i][j]);
  if (off > 1e-6 * scale) throw Error('eig: complex eigenvalues are not supported');
  return A.map((r, i) => r[i]).sort((x, y) => x - y);
}
const isSymRows = rows => rows.every((r, i) => r.every((x, j) => Math.abs(x - rows[j][i]) <= 1e-12 * (1 + Math.abs(x))));
function luDecomp(rows) {
  const n = rows.length, U = rows.map(r => r.slice()), L = eyeRows(n), P = eyeRows(n);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(U[r][c]) > Math.abs(U[p][c])) p = r;
    if (p !== c) { [U[c], U[p]] = [U[p], U[c]]; [P[c], P[p]] = [P[p], P[c]]; for (let j = 0; j < c; j++) [L[c][j], L[p][j]] = [L[p][j], L[c][j]]; }
    if (Math.abs(U[c][c]) < 1e-300) continue;
    for (let r = c + 1; r < n; r++) { const f = U[r][c] / U[c][c]; L[r][c] = f; for (let j = c; j < n; j++) U[r][j] -= f * U[c][j]; U[r][c] = 0; }
  }
  return { L: L, U: U, P: P };
}
/* largest and smallest singular value */
function sqNorm2(m) { if (m.d.length && m.d.every(Number.isFinite)) { const s = svdVals(m); return [s[0], s[s.length - 1]]; } const r = rowsOf(m), ev = jacobiEig(mulRows(tposRows(r), r)).vals; return [Math.sqrt(Math.max(0, ev[ev.length - 1])), Math.sqrt(Math.max(0, ev[0]))]; }
const needSq = (m, n) => { if (isStr(m) || m.r !== m.c) throw Error(n + ': square matrix expected'); return m; };
Object.assign(F, {
  sum: a => reduceDim(a[0], a[1], sumf, 'sum'),
  prod: a => reduceDim(a[0], a[1], d => d.reduce((s, x) => s * x, 1), 'prod'),
  mean: a => reduceDim(a[0], a[1], d => sumf(d) / d.length, 'mean'),
  median: a => reduceDim(a[0], a[1], medf, 'median'),
  variance: a => reduceDim(a[0], a[1], varf, 'variance'),
  stdev: a => reduceDim(a[0], a[1], d => Math.sqrt(varf(d)), 'stdev'),
  max: a => (a[1] && !isStr(a[1]) && a[1].d.length) ? elem(a[0], a[1], Math.max) : reduceDim(a[0], a[2] !== undefined ? a[2] : a[1], d => NLMXMAX(d), 'max'),
  min: a => (a[1] && !isStr(a[1]) && a[1].d.length) ? elem(a[0], a[1], Math.min) : reduceDim(a[0], a[2] !== undefined ? a[2] : a[1], d => NLMXMIN(d), 'min'),
  cbrt: un(Math.cbrt, 'cbrt'), log1p: un(Math.log1p, 'log1p'), expm1: un(Math.expm1, 'expm1'),
  deg2rad: un(x => x * Math.PI / 180, 'deg2rad'), rad2deg: un(x => x * 180 / Math.PI, 'rad2deg'),
  hypot: a => elem(a[0], a[1], Math.hypot),
  nthroot: a => elem(a[0], a[1], (x, n) => x < 0 && n % 2 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n)),
  gcd: a => elem(a[0], a[1], gcdN), lcm: a => elem(a[0], a[1], (x, y) => x && y ? Math.abs(x * y) / gcdN(x, y) : 0),
  isnan: a => mapB(a[0], x => Number.isNaN(x) ? 1 : 0),
  isinf: a => mapB(a[0], x => (x === Infinity || x === -Infinity) ? 1 : 0),
  isprime: a => mapB(a[0], isPrimeN),
  nchoosek: a => { const n = num(a[0], 'nchoosek'), k = num(a[1], 'nchoosek'); let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return S(Math.round(r)); },
  primes: a => { const n = Math.floor(num(a[0], 'primes')), sv = new Array(n + 1).fill(true), o = []; for (let i = 2; i <= n; i++) if (sv[i]) { o.push(i); for (let j = i * i; j <= n; j += i) sv[j] = false; } return M(1, o.length, o); },
  factor: a => { let n = num(a[0], 'factor'); const f = []; for (let p = 2; p * p <= n; p++) while (n % p === 0) { f.push(p); n /= p; } if (n > 1 || !f.length) f.push(n); return M(1, f.length, f); },
  unique: a => { const u = [...new Set(a[0].d)].sort((x, y) => x - y); return a[0].c === 1 && a[0].r > 1 ? M(u.length, 1, u) : M(1, u.length, u); },
  cummax: a => { let m = -Infinity; return map(a[0], x => (m = Math.max(m, x))); },
  cummin: a => { let m = Infinity; return map(a[0], x => (m = Math.min(m, x))); },
  randn: a => { const r = a[0] && !isStr(a[0]) ? num(a[0], 'randn') : 1, c = a[1] ? num(a[1], 'randn') : r; return M(r, c, Array.from({ length: r * c }, () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()))); },
  isequal: a => BOOL(isStr(a[0]) || isStr(a[1]) ? (isStr(a[0]) && isStr(a[1]) && a[0].str === a[1].str) : (a[0].r === a[1].r && a[0].c === a[1].c && a[0].d.every((x, i) => x === a[1].d[i]))),
  reshape: a => { const m = a[0], r = num(a[1], 'reshape'), c = num(a[2], 'reshape'); if (r * c !== m.d.length) throw Error('reshape: size mismatch'); return transpose(M(c, r, transpose(m).d)); },
  repmat: a => { const m = a[0], rr = num(a[1], 'repmat'), cc = a[2] ? num(a[2], 'repmat') : rr, rows = rowsOf(m), o = []; for (let i = 0; i < rr; i++) rows.forEach(r => { const line = []; for (let j = 0; j < cc; j++) for (let k = 0; k < r.length; k++) line.push(r[k]); o.push(line); }); return fromRows(o); },
  fliplr: a => fromRows(rowsOf(a[0]).map(r => r.slice().reverse())),
  flipud: a => fromRows(rowsOf(a[0]).reverse()),
  circshift: a => { const m = a[0], k = num(a[1], 'circshift'), n = m.d.length; if (m.r !== 1 && m.c !== 1) throw Error('circshift: only vectors are supported'); const o = new Array(n); m.d.forEach((x, i) => { o[(((i + k) % n) + n) % n] = x; }); return M(m.r, m.c, o); },
  triu: a => { const k = a[1] ? num(a[1], 'triu') : 0; return M(a[0].r, a[0].c, a[0].d.map((x, p) => (p % a[0].c) - Math.floor(p / a[0].c) >= k ? x : 0)); },
  tril: a => { const k = a[1] ? num(a[1], 'tril') : 0; return M(a[0].r, a[0].c, a[0].d.map((x, p) => (p % a[0].c) - Math.floor(p / a[0].c) <= k ? x : 0)); },
  kron: a => { const A = rowsOf(a[0]), B = rowsOf(a[1]), o = []; A.forEach(ra => B.forEach(rb => { const line = []; ra.forEach(x => rb.forEach(y => line.push(x * y))); o.push(line); })); return fromRows(o); },
  cross: a => { const u = a[0].d, v = a[1].d; if (u.length !== 3 || v.length !== 3) throw Error('cross: 3-element vectors expected'); return M(a[0].r, a[0].c, [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); },
  rank: a => { const A = rowsOf(a[0]), R = A.length, C = R ? A[0].length : 0, tol = 1e-10 * nlAbsMax(a[0].d, 1); let rk = 0; for (let c = 0; c < C && rk < R; c++) { let p = rk; for (let r = rk + 1; r < R; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; if (Math.abs(A[p][c]) <= tol) continue; [A[rk], A[p]] = [A[p], A[rk]]; for (let r = rk + 1; r < R; r++) { const f = A[r][c] / A[rk][c]; for (let j = c; j < C; j++) A[r][j] -= f * A[rk][j]; } rk++; } return S(rk); },
  norm: a => {
    const m = a[0], p = a[1]; let pv = p === undefined ? 2 : isStr(p) ? p.str : num(p, 'norm');
    if (pv === 'Inf' || pv === 'inf') pv = Infinity;
    if (m.r === 1 || m.c === 1) {
      if (pv === 'fro') pv = 2;
      if (pv === Infinity) return S(NLMXMAX(m.d.map(Math.abs)));
      if (pv === 1) return S(sumf(m.d.map(Math.abs)));
      return S(Math.pow(sumf(m.d.map(x => Math.pow(Math.abs(x), pv))), 1 / pv));
    }
    if (pv === 'fro') return S(Math.sqrt(sumf(m.d.map(x => x * x))));
    if (pv === 1) return S(NLMXMAX(tposRows(rowsOf(m)).map(c => sumf(c.map(Math.abs)))));
    if (pv === Infinity) return S(NLMXMAX(rowsOf(m).map(r => sumf(r.map(Math.abs)))));
    if (pv === 2) return S(sqNorm2(m)[0]);
    throw Error('norm: unsupported norm type');
  },
  cond: a => { const [hi, lo] = sqNorm2(a[0]); return S(lo > 0 ? hi / lo : Infinity); },
  eig: a => { const m = needSq(a[0], 'eig'), rows = rowsOf(m), v = isSymRows(rows) ? jacobiEig(rows).vals : eigVals(rows); return M(v.length, 1, v); },
  trapz: a => { const y = (a[1] || a[0]).d, x = a[1] ? a[0].d : y.map((_, i) => i + 1); let s = 0; for (let i = 1; i < y.length; i++) s += (x[i] - x[i - 1]) * (y[i] + y[i - 1]) / 2; return S(s); },
  cumtrapz: a => { const y = (a[1] || a[0]).d, x = a[1] ? a[0].d : y.map((_, i) => i + 1), o = [0]; for (let i = 1; i < y.length; i++) o.push(o[i - 1] + (x[i] - x[i - 1]) * (y[i] + y[i - 1]) / 2); return M(1, o.length, o); },
  polyval: a => { const p = a[0].d; return map(a[1], x => p.reduce((s, c) => s * x + c, 0)); },
  polyfit: a => {
    const x = a[0].d, y = a[1].d, n = num(a[2], 'polyfit');
    if (x.length !== y.length) throw Error('polyfit: x and y must have the same length');
    if (x.length <= n) throw Error('polyfit: need more than ' + n + ' points for degree ' + n);
    const { Q, R } = qrDecomp(x.map(xi => Array.from({ length: n + 1 }, (_, j) => Math.pow(xi, n - j))));
    const qty = tposRows(Q).map(c => c.reduce((s, q, i) => s + q * y[i], 0)), c = new Array(n + 1).fill(0);
    for (let i = n; i >= 0; i--) { let s = qty[i]; for (let j = i + 1; j <= n; j++) s -= R[i][j] * c[j]; c[i] = s / R[i][i]; }
    return M(1, n + 1, c);
  },
  roots: a => {
    let p = a[0].d.slice(); while (p.length && p[0] === 0) p.shift();
    const n = p.length - 1; if (n < 1) return M(0, 0, []);
    const A = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let j = 0; j < n; j++) A[0][j] = -p[j + 1] / p[0];
    for (let i = 1; i < n; i++) A[i][i - 1] = 1;
    const v = n === 1 ? [A[0][0]] : eigVals(A); return M(v.length, 1, v);
  },
  conv: a => { const x = a[0].d, y = a[1].d, r = new Array(x.length + y.length - 1).fill(0); x.forEach((xi, i) => y.forEach((yj, j) => { r[i + j] += xi * yj; })); return M(1, r.length, r); }
});
F.var = F.variance; F.std = F.stdev;
Object.assign(FM, {
  eig: a => { const m = needSq(a[0], 'eig'), rows = rowsOf(m); if (!isSymRows(rows)) throw Error('eig: eigenvectors are only available for symmetric matrices'); const r = jacobiEig(rows), n = rows.length; return [fromRows(r.vecs), M(n, n, Array.from({ length: n * n }, (_, k) => Math.floor(k / n) === k % n ? r.vals[k % n] : 0))]; },
  qr: a => { const { Q, R } = qrDecomp(rowsOf(a[0])); return [fromRows(Q), fromRows(R)]; },
  lu: a => { const m = needSq(a[0], 'lu'), r = luDecomp(rowsOf(m)); return [fromRows(r.L), fromRows(r.U), fromRows(r.P)]; }
});

