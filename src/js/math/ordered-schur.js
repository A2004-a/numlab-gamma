/* schur(A,"c"|"d"|function): ordered Schur form [U, dim, T] as in Scilab */
(function () {
  const base = FM.schur;
  /* move the selected eigenvalues of the upper triangular T (complex) to the top with Givens rotations */
  function order(U, T, sel) {
    const n = T.r, a = Float64Array.from(T.d), b = Float64Array.from(T.im || new Array(n * n).fill(0)), p = Float64Array.from(U.d), q = Float64Array.from(U.im || new Array(n * n).fill(0));
    const s = Array.from({ length: n }, (_, i) => sel(a[i * n + i], b[i * n + i]));
    const rot = (k, cr, sr, si) => { /* G = [c s; -conj(s) c] acting on rows k,k+1 of T, columns k,k+1 of T and U */
      const rows = (x, y) => { for (let j = 0; j < n; j++) { const i = k * n + j, m = i + n, x1 = x[i], y1 = y[i], x2 = x[m], y2 = y[m]; x[i] = cr * x1 + sr * x2 - si * y2; y[i] = cr * y1 + sr * y2 + si * x2; x[m] = -(sr * x1 + si * y1) + cr * x2; y[m] = -(sr * y1 - si * x1) + cr * y2; } };
      const cols = (x, y) => { for (let r = 0; r < n; r++) { const i = r * n + k, m = i + 1, x1 = x[i], y1 = y[i], x2 = x[m], y2 = y[m]; x[i] = cr * x1 + sr * x2 + si * y2; y[i] = cr * y1 + sr * y2 - si * x2; x[m] = -(sr * x1 - si * y1) + cr * x2; y[m] = -(sr * y1 + si * x1) + cr * y2; } };
      rows(a, b); cols(a, b); cols(p, q);
    };
    let d = 0;
    for (let i = 0; i < n; i++) if (s[i]) {
      for (let k = i - 1; k >= d; k--) { /* swap positions k and k+1: the first column of G' is the eigenvector (t12, t22-t11) */
        const xr = a[k * n + k + 1], xi = b[k * n + k + 1], yr = a[(k + 1) * n + k + 1] - a[k * n + k], yi = b[(k + 1) * n + k + 1] - b[k * n + k], h = Math.hypot(xr, xi, yr, yi); if (!h) continue;
        const ax = Math.hypot(xr, xi); let c, sr, si; if (ax === 0) { c = 0; sr = 1; si = 0; } else { c = ax / h; /* s = conj(y)*x/|x|/h */ const ur = xr / ax, ui = xi / ax; sr = (yr * ur + yi * ui) / h; si = (yr * ui - yi * ur) / h; }
        rot(k, c, sr, si); a[(k + 1) * n + k] = 0; b[(k + 1) * n + k] = 0;
      }
      d++;
    }
    return { U: CX(n, n, Array.from(p), Array.from(q)), T: CX(n, n, Array.from(a), Array.from(b)), d };
  }
  FM.schur = (a, nout) => {
    if (a.length < 2) return base(a, nout);
    const f = a[1]; if (!isStr(f) && !f.fn) throw Error('schur: Wrong type for input argument #2: "c", "d" or a function expected (for a pencil use gschur).');
    const A = a[0], n = A.r, k = isStr(f) && !funcs.has(f.str) ? f.str[0].toLowerCase() : 'f'; if (A.r !== A.c) throw Error('schur: Wrong size for input argument #1: Square matrix expected.');
    if (k === 'r' && isStr(f)) return base([A], nout);
    if (!n) return [M(0, 0, []), S(0), M(0, 0, [])];
    const sel = k === 'c' ? x => x < 0 : k === 'd' ? (x, y) => Math.hypot(x, y) < 1 : (x, y) => { const r = callFn(f, [CX(1, 1, [x], [y])]); return !!(r && r.d[0]); };
    const w = base([{ ...A, im: A.im || new Array(n * n).fill(0) }], 2), o = order(w[0], w[1], sel);
    if (A.im) return [o.U, S(o.d), o.T];
    /* real matrix: the selected subspace has a real basis */
    const d = o.d, B = []; let U;
    if (d === 0 || d === n) U = base([A], 2)[0];
    else {
      const cand = []; for (let j = 0; j < d; j++) { cand.push(Array.from({ length: n }, (_, i) => o.U.d[i * n + j])); cand.push(Array.from({ length: n }, (_, i) => (o.U.im ? o.U.im[i * n + j] : 0))); }
      const add = list => { let best = null, bn = 0; list.forEach(v => { const r = v.slice(); for (let t = 0; t < 2; t++) B.forEach(u => { let s = 0; for (let i = 0; i < n; i++) s += u[i] * r[i]; for (let i = 0; i < n; i++) r[i] -= s * u[i]; }); const h = Math.hypot(...r); if (h > bn) { bn = h; best = r.map(x => x / h); } }); B.push(best); };
      while (B.length < d) add(cand); const I = Array.from({ length: n }, (_, k2) => Array.from({ length: n }, (_, i) => (i === k2 ? 1 : 0))); while (B.length < n) add(I);
      const Q = M(n, n, Array.from({ length: n * n }, (_, t) => B[t % n][Math.floor(t / n)])), R = matmul(matmul(transpose(Q), A), Q), blk = (i0, m) => base([M(m, m, Array.from({ length: m * m }, (_, t) => R.d[(i0 + Math.floor(t / m)) * n + i0 + t % m]))], 2)[0], u1 = blk(0, d), u2 = blk(d, n - d), D = M(n, n, new Array(n * n).fill(0));
      for (let i = 0; i < d; i++) for (let j = 0; j < d; j++) D.d[i * n + j] = u1.d[i * d + j]; for (let i = 0; i < n - d; i++) for (let j = 0; j < n - d; j++) D.d[(d + i) * n + d + j] = u2.d[i * (n - d) + j]; U = matmul(Q, D);
    }
    const T = matmul(matmul(transpose(U), A), U); for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (j < i - 1 || Math.abs(T.d[i * n + j]) < 1e-13 * (Math.abs(T.d[i * n + i]) + Math.abs(T.d[j * n + j])) || (i === d)) T.d[i * n + j] = 0;
    return [U, S(d), T];
  };
  FNARG.add('schur'); FM.schur.__w = 1; const f0 = F.schur; F.schur = a => a.length < 2 ? f0(a) : FM.schur(a, 1)[0]; F.schur.__w = 1;
  [['A=[1 2 0;0 -3 1;0 0 -4]; [U,d,T]=schur(A,"c"); disp(d), disp(norm(U*T*U\'-A)<1e-12 & T(1,1)<0 & T(2,2)<0 & abs(T(3,3)-1)<1e-12)', '2.\n T'],
    ['A=rand(7,7)-0.5; [U,d,T]=schur(A,"d"); e=spec(A); disp(d==sum(abs(e)<1)), disp(norm(U\'*U-eye(7,7))<1e-12 & norm(U*T*U\'-A)<1e-11 & norm(tril(T,-2))==0), disp(max(abs(spec(T(1:d,1:d))))<1)', 'T\n T\n T'],
    ['A=rand(6,6)-0.5+%i*rand(6,6); [U,d,T]=schur(A,"c"); disp(norm(U*T*U\'-A)<1e-11), t=real(diag(T)); disp(and(t(1:d)<0) & and(t(d+1:$)>=0) & d==sum(real(spec(A))<0))', 'T\n T'],
    ['function t=big(x), t=abs(x)>2, endfunction; [U,d]=schur([1 5;0 3],big); disp(d), disp(abs(U(:,1)\'*[1 5;0 3]*U(:,1)-3)<1e-12)', '1.\n T']].forEach(r => nlTest('ordered-schur', r[0], r[1]));
})();
