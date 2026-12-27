/* Lyapunov and Sylvester equations with Scilab's "c"/"d" flag:
   lyap(A,C,"c"): A'*X+X*A=C, lyap(A,C,"d"): A'*X*A-X=C, sylv(A,B,C,"c"): A*X+X*B=C, sylv(A,B,C,"d"): A*X*B+X=C */
(function () {
  const lyap0 = F.lyap, sylv0 = F.sylv, tr = x => transpose(x), sum = (a, b, k) => elem(a, b, (x, y) => x + k * y);
  const flag = v => { const f = isStr(v) ? v.str.toLowerCase()[0] : ''; if (f !== 'c' && f !== 'd') throw Error('Wrong value for the flag: Must be in the set {"c","d"}.'); return f; };
  const solve = (A, B, C, f) => { /* f="c": A*X+X*B=C, f="d": A*X*B+X=C */
    const n = A.r, m = B.r; if (A.r !== A.c || B.r !== B.c || C.r !== n || C.c !== m) throw Error('sylv: Inconsistent dimensions.'); if (!n || !m) return M(n, m, []);
    if (n * m > 200) { /* diagonalize both matrices, check the result and fall back when they are defective */
      const [V, D] = FM.spec([A], 2), [W, E] = FM.spec([B], 2), Vi = F.inv([V]), Wi = F.inv([W]), T = matmul(matmul(Vi, C), W), re = [], im = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = D.d[i * n + i], ai = D.im ? D.im[i * n + i] : 0, b = E.d[j * m + j], bi = E.im ? E.im[j * m + j] : 0, p = f === 'c' ? a + b : a * b - ai * bi + 1, q = f === 'c' ? ai + bi : a * bi + ai * b, h = p * p + q * q, x = T.d[i * m + j], y = T.im ? T.im[i * m + j] : 0; re.push((x * p + y * q) / h); im.push((y * p - x * q) / h); }
      const X = F.real([matmul(matmul(V, CX(n, m, re, im)), Wi)]), R = f === 'c' ? sum(sum(matmul(A, X), matmul(X, B), 1), C, -1) : sum(sum(matmul(matmul(A, X), B), X, 1), C, -1);
      if (Math.hypot(...R.d) < 1e-7 * (1 + Math.hypot(...C.d))) return X;
    }
    const N = n * m, K = M(N, N, new Array(N * N).fill(0)), g = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const r = i * m + j; g.push(C.d[r]); if (f === 'c') { for (let k = 0; k < n; k++) K.d[r * N + k * m + j] += A.d[i * n + k]; for (let k = 0; k < m; k++) K.d[r * N + i * m + k] += B.d[k * m + j]; } else { for (let k = 0; k < n; k++) for (let l = 0; l < m; l++) K.d[r * N + k * m + l] += A.d[i * n + k] * B.d[l * m + j]; K.d[r * N + r] += 1; } }
    return M(n, m, solveLin(K, M(N, 1, g)).d);
  };
  F.sylv = a => a.length < 4 ? (sylv0 ? sylv0(a) : solve(a[0], a[1], a[2], 'c')) : solve(a[0], a[1], a[2], flag(a[3]));
  F.lyap = a => { if (a.length < 3) return lyap0(a); const f = flag(a[2]), A = a[0], T = tr(A); return f === 'c' ? solve(T, A, a[1], 'c') : neg(solve(neg(T), A, a[1], 'd')); };
  [['A=[-1 1;0 -2]; C=-[2 1;1 3]; X=lyap(A,C,"c"); disp(norm(A\'*X+X*A-C)<1e-12)', 'T'], ['A=[0.5 1;0 0.2]; C=[2 1;1 3]; X=lyap(A,C,"d"); disp(norm(A\'*X*A-X-C)<1e-12)', 'T'], ['A=[1 2;0 3]; B=[1 2;0 4]; C=[1 2;3 4]; disp(norm(A*sylv(A,B,C,"c")+sylv(A,B,C,"c")*B-C)+norm(A*sylv(A,B,C,"d")*B+sylv(A,B,C,"d")-C)<1e-12)', 'T'],
   ['A=rand(20,20); B=rand(15,15); C=rand(20,15); X=sylv(A,B,C,"c"); disp(norm(A*X+X*B-C)<1e-6)', 'T']].forEach(r => nlTest('matrix-equations', r[0], r[1]));
})();
