/* semidef: semidefinite programs  min c'x  subject to  F0 + x1 F1 + ... + xm Fm >= 0  (barrier path following with exact Newton steps) */
(function () {
  const chol = (A, n) => { const L = A.slice(); for (let j = 0; j < n; j++) { let s = L[j * n + j]; for (let k = 0; k < j; k++) s -= L[j * n + k] ** 2; if (!(s > 0)) return null; const d = Math.sqrt(s); L[j * n + j] = d; for (let i = j + 1; i < n; i++) { let t = L[i * n + j]; for (let k = 0; k < j; k++) t -= L[i * n + k] * L[j * n + k]; L[i * n + j] = t / d; } for (let k = j + 1; k < n; k++) L[j * n + k] = 0; } return L; };
  const invL = (L, n) => { const R = new Array(n * n).fill(0); for (let j = 0; j < n; j++) { R[j * n + j] = 1 / L[j * n + j]; for (let i = j + 1; i < n; i++) { let s = 0; for (let k = j; k < i; k++) s -= L[i * n + k] * R[k * n + j]; R[i * n + j] = s / L[i * n + i]; } } return R; };
  const mulT = (A, B, n) => { const o = new Array(n * n).fill(0); for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const v = A[i * n + k]; if (v) for (let j = 0; j < n; j++) o[i * n + j] += v * B[k * n + j]; } return o; };
  const tr = (A, n) => { const o = new Array(n * n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) o[j * n + i] = A[i * n + j]; return o; };
  const solve = (H, g, m) => { let L = null, e = 0; const dm = Math.max(...Array.from({ length: m }, (_, i) => H[i * m + i]), 1e-300); for (let t = 0; t < 30 && !L; t++) { const A = H.slice(); for (let i = 0; i < m; i++) A[i * m + i] += e * dm; L = chol(A, m); e = e ? e * 10 : 1e-15; } if (!L) return null; const y = g.slice(); for (let i = 0; i < m; i++) { for (let k = 0; k < i; k++) y[i] -= L[i * m + k] * y[k]; y[i] /= L[i * m + i]; } for (let i = m - 1; i >= 0; i--) { for (let k = i + 1; k < m; k++) y[i] -= L[k * m + i] * y[k]; y[i] /= L[i * m + i]; } return y; };
  /* blocks: list of {n, F:[F0..Fm] dense}; x strictly feasible */
  function sdp(blocks, c, x, opt) {
    const m = c.length, N = blocks.reduce((s, b) => s + b.n, 0); let mu = opt.mu, it = 0, info = 1, Z = null, gap = Infinity;
    const val = (b, y) => { const o = b.F[0].slice(); for (let k = 0; k < m; k++) if (y[k]) { const f = b.F[k + 1]; for (let i = 0; i < o.length; i++) o[i] += y[k] * f[i]; } return o; };
    const phi = (y, u) => { let s = 0; for (const b of blocks) { const L = chol(val(b, y), b.n); if (!L) return Infinity; for (let i = 0; i < b.n; i++) s -= 2 * Math.log(L[i * b.n + i]); } return s + c.reduce((q, v, k) => q + v * y[k], 0) / u; };
    for (; it < opt.maxit; it++) {
      const g = c.map(v => v / mu), H = new Array(m * m).fill(0), Ri = [];
      for (const b of blocks) { const n = b.n, L = chol(val(b, x), n); if (!L) return { x, info: -1 }; const R = invL(L, n), Rt = tr(R, n), G = []; Ri.push([R, Rt]); for (let k = 0; k < m; k++) { const Q = mulT(mulT(R, b.F[k + 1], n), Rt, n); G.push(Q); for (let i = 0; i < n; i++) g[k] -= Q[i * n + i]; } for (let p = 0; p < m; p++) for (let q = 0; q <= p; q++) { let s = 0; for (let i = 0; i < n * n; i++) s += G[p][i] * G[q][i]; H[p * m + q] += s; if (p !== q) H[q * m + p] += s; } }
      const dx = solve(H, g.map(v => -v), m); if (!dx) { info = 1; break; } const dec = -dx.reduce((s, v, k) => s + v * g[k], 0);
      if (dec < 1e-7) { gap = mu * N; Z = blocks.map((b, k) => { const Q = mulT(Ri[k][1], Ri[k][0], b.n); return Q.map(v => v * mu); }); const f = c.reduce((q, v, k) => q + v * x[k], 0); if (opt.stop && opt.stop(x)) { info = 4; break; } if (gap <= opt.abstol) { info = 2; break; } if (opt.reltol > 0 && gap <= opt.reltol * Math.abs(f)) { info = 3; break; } if (opt.reltol < 0 && f < opt.tv) { info = 4; break; } mu *= 0.2; continue; }
      let a = 1; const f0 = phi(x, mu); let y; for (let k = 0; k < 60; k++) { y = x.map((v, i) => v + a * dx[i]); if (phi(y, mu) <= f0 - 1e-4 * a * dec + 1e-13 * Math.abs(f0)) break; a /= 2; } if (a < 1e-17) { gap = mu * N; mu *= 0.2; if (gap <= opt.abstol) { info = 2; break; } continue; } x = y; if (opt.stop && opt.stop(x)) { info = 4; break; }
    }
    if (!Z) Z = blocks.map(b => { const L = chol(val(b, x), b.n); if (!L) return new Array(b.n * b.n).fill(0); const R = invL(L, b.n); return mulT(tr(R, b.n), R, b.n).map(v => v * mu); });
    return { x, Z, info, it };
  }
  window.nlSdp = sdp;
  const cmp = (v, bs) => { let p = 0; return bs.map(n => { const A = new Array(n * n).fill(0); for (let i = 0; i < n; i++) for (let j = i; j < n; j++) { A[i * n + j] = A[j * n + i] = v[p++]; } return A; }); };
  FM.semidef = a => {
    if (a.length < 5) throw Error('semidef: Wrong number of input arguments: 5 or 6 expected.');
    const [x0, , F, bz, c] = a, o = a[5] ? a[5].d : [10, 1e-8, 1e-8, 0, 100], bs = bz.d, m = c.d.length, L = bs.reduce((s, n) => s + n * (n + 1) / 2, 0); if (F.r !== L || F.c !== m + 1) throw Error('semidef: Wrong size for input argument #3: ' + L + 'x' + (m + 1) + ' expected (compressed storage).');
    const cols = Array.from({ length: m + 1 }, (_, j) => cmp(Array.from({ length: L }, (_, i) => F.d[i * F.c + j]), bs)), blocks = bs.map((n, k) => ({ n, F: cols.map(q => q[k]) }));
    if (blocks.some(b => { const v = b.F[0].slice(); x0.d.forEach((t, k) => b.F[k + 1].forEach((f, i) => { v[i] += t * f; })); return !chol(v, b.n); })) throw Error('semidef: Wrong value for input argument #1: x0 is not strictly primal feasible.');
    const r = sdp(blocks, c.d.slice(), x0.d.slice(), { mu: Math.max(1, Math.abs(c.d.reduce((s, v, k) => s + v * x0.d[k], 0))), abstol: Math.max(1e-8, o[1]), reltol: o[2], tv: o[3], maxit: Math.max(o[4], 1) * 8 });
    const z = []; let dual = 0; r.Z.forEach((Q, k) => { const n = bs[k], F0 = blocks[k].F[0]; for (let i = 0; i < n * n; i++) dual -= Q[i] * F0[i]; for (let i = 0; i < n; i++) for (let j = i; j < n; j++) z.push(Q[i * n + j]); });
    return [M(m, 1, r.x), M(z.length, 1, z), M(1, 2, [r.x.reduce((s, v, k) => s + v * c.d[k], 0), dual]), S(r.info)];
  };
  F.semidef = a => FM.semidef(a, 1)[0];
  /* internal: phase 1 and phase 2 of lmisolver. a = (blocksizes, F0|F1..Fm full columns, c, bound, abstol, maxit) */
  FM.nl_lmi__ = a => {
    const bs = a[0].d, F = a[1], c = a[2].d.slice(), B = a[3].d[0], m = c.length; let p = 0; const blocks = bs.map(n => { const f = Array.from({ length: m + 1 }, (_, j) => { const A = Array.from({ length: n * n }, (_, i) => F.d[(p + i) * F.c + j]); return A.map((v, i) => (v + A[(i % n) * n + Math.floor(i / n)]) / 2); }); p += n * n; return { n, F: f }; });
    const box = []; for (let k = 0; k < m; k++) for (const s of [1, -1]) { const f = [[B]]; for (let j = 0; j < m; j++) f.push([j === k ? s : 0]); box.push({ n: 1, F: f }); }
    const all = blocks.concat(box); let t = 1; for (const b of blocks) for (let i = 0; i < b.n; i++) { let s = -b.F[0][i * b.n + i]; for (let j = 0; j < b.n; j++) if (j !== i) s += Math.abs(b.F[0][i * b.n + j]); t = Math.max(t, s + 1); }
    const p1 = all.map(b => { const I = new Array(b.n * b.n).fill(0); for (let i = 0; i < b.n; i++) I[i * b.n + i] = 1; return { n: b.n, F: b.F.concat([b.F[0].length === 1 && box.includes(b) ? [0] : I]) }; }), c1 = new Array(m).fill(0).concat([1]);
    const r1 = sdp(p1, c1, new Array(m).fill(0).concat([t]), { mu: t, abstol: a[4].d[0] * 0.1, reltol: 0, maxit: a[5].d[0] * 10, stop: x => x[m] < -1e-7 * Math.max(1, t) }), x = r1.x.slice(0, m);
    if (!(r1.x[m] < 0)) return [M(m, 1, x), S(r1.x[m] < 1e-6 * Math.max(1, t) ? 1 : 2)];
    if (c.every(v => v === 0)) return [M(m, 1, x), S(0)];
    const r = sdp(all, c, x, { mu: Math.max(1, Math.abs(c.reduce((s, v, k) => s + v * x[k], 0))), abstol: a[4].d[0], reltol: a[6] ? a[6].d[0] : 0, maxit: a[5].d[0] * 10 }); return [M(m, 1, r.x), S(0)];
  };
  F.nl_lmi__ = a => FM.nl_lmi__(a)[0];
  addHelp("cat:Optimization (matrix inequalities)\nsemidef|[x, Z, ul, info] = semidef(x0, Z0, F, blocksizes, c [, options])|Semidefinite programming: minimizes c'*x subject to F0+x1*F1+...+xm*Fm >= 0. F holds the compressed matrices (see pack); options = [nu, abstol, reltol, tv, maxiters].|x=semidef(0,[1;1],[1 1;1 -1],[1 1],1)");
  [['[x,Z,ul,info]=semidef(0,[1;1],[1 1;1 -1],[1 1],1); disp(round(1e6*x)/1e6), disp(abs(ul(1)-ul(2))<1e-6)', '-1.\n T'], ['A=[2 1;1 3]; [x,Z,ul,info]=semidef(9,[1;0;1],[-2 1;-1 0;-3 1],2,1); disp(abs(x-max(spec(A)))<1e-6), disp(abs(ul(1)-ul(2))<1e-6), disp(info)', 'T\n T\n 3.']].forEach(r => nlTest('semidefinite', r[0], r[1]));
})();
