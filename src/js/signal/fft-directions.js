/* fft(A, sign), fft(A, sign, directions), fft(A, sign, dims, incr): Scilab's syntaxes for vectors, matrices and hypermatrices */
(function () {
  const o1 = F.fft, i1 = F.ifft, isNum = v => v && v.d && !isStr(v) && !v.fn && !v.ct && !v.pl && !v.pm, cache = new Map();
  /* one complex transform, not scaled: radix 2, or Bluestein for the other lengths */
  function dft(re, im, sg) {
    const n = re.length; if (n < 2) return; if (n & (n - 1)) return blue(re, im, sg);
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    let w = cache.get(n); if (!w) { w = [new Float64Array(n / 2), new Float64Array(n / 2)]; for (let k = 0; k < n / 2; k++) { w[0][k] = Math.cos(2 * Math.PI * k / n); w[1][k] = Math.sin(2 * Math.PI * k / n); } if (cache.size > 40) cache.clear(); cache.set(n, w); }
    for (let L = 2; L <= n; L <<= 1) { const h = L >> 1, st = n / L; for (let i = 0; i < n; i += L) for (let k = 0; k < h; k++) { const c = w[0][k * st], s = sg * w[1][k * st], p = i + k, q = p + h, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } }
  }
  function blue(re, im, sg) {
    const n = re.length; let m = 1; while (m < 2 * n) m <<= 1; const a = new Float64Array(m), b = new Float64Array(m), c = new Float64Array(m), d = new Float64Array(m), co = new Float64Array(n), si = new Float64Array(n);
    for (let k = 0; k < n; k++) { const t = Math.PI * ((k * k) % (2 * n)) / n; co[k] = Math.cos(t); si[k] = sg * Math.sin(t); a[k] = re[k] * co[k] - im[k] * si[k]; b[k] = re[k] * si[k] + im[k] * co[k]; c[k] = co[k]; d[k] = -si[k]; if (k) { c[m - k] = co[k]; d[m - k] = -si[k]; } }
    dft(a, b, -1); dft(c, d, -1); for (let k = 0; k < m; k++) { const x = a[k] * c[k] - b[k] * d[k]; b[k] = a[k] * d[k] + b[k] * c[k]; a[k] = x; } dft(a, b, 1);
    for (let k = 0; k < n; k++) { const x = a[k] / m, y = b[k] / m; re[k] = x * co[k] - y * si[k]; im[k] = x * si[k] + y * co[k]; }
  }
  const lines = (re, im, n, inc, sg) => { const N = re.length, blk = n * inc, a = new Float64Array(n), b = new Float64Array(n); for (let s = 0; s < N; s += blk) for (let q = 0; q < inc; q++) { for (let k = 0; k < n; k++) { a[k] = re[s + q + k * inc]; b[k] = im[s + q + k * inc]; } dft(a, b, sg); for (let k = 0; k < n; k++) { re[s + q + k * inc] = a[k]; im[s + q + k * inc] = b[k]; } } };
  function run(A, sg, dirs, old) {
    const r = A.r, c = A.c, N = A.d.length, D = A.dims ? A.dims.slice() : [r, c], cm = v => { const o = new Float64Array(N); if (A.dims) { const f = nlFlat({ ...A, d: v, im: undefined }); for (let k = 0; k < N; k++) o[k] = f[k]; } else for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) o[j * r + i] = v[i * c + j]; return o; };
    const re = cm(A.d), im = A.im ? cm(A.im) : new Float64Array(N); let sc = 1;
    if (old) old.forEach(([n, inc]) => { if (!(n >= 1 && inc >= 1) || N % (n * inc)) throw Error('fft: Wrong values for input arguments #3 and #4: incompatible with the size of the array.'); lines(re, im, n, inc, sg); sc *= n; });
    else dirs.forEach(k => { if (!Number.isInteger(k) || k < 1 || k > D.length) throw Error('fft: Wrong value for input argument #3: dimension between 1 and ' + D.length + ' expected.'); const n = D[k - 1], inc = D.slice(0, k - 1).reduce((x, y) => x * y, 1); lines(re, im, n, inc, sg); sc *= n; });
    if (sg > 0) for (let k = 0; k < N; k++) { re[k] /= sc; im[k] /= sc; }
    const bk = v => { if (A.dims) return nlHyper(D, Array.from(v)).d; const o = new Array(N); for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) o[i * c + j] = v[j * r + i]; return o; };
    let mx = 1; for (let k = 0; k < N; k++) mx = Math.max(mx, Math.abs(re[k])); const real = sg > 0 && im.every(v => Math.abs(v) < 1e-12 * mx) || im.every(v => v === 0) && !A.dims && sg < 0 && false;
    const o = A.dims ? nlHyper(D, Array.from(re)) : M(r, c, bk(re)); if (!real) o.im = bk(im).map(x => (x === 0 ? 0 : x)); return o;
  }
  F.fft = a => {
    if (a.length > 1 && isStr(a[a.length - 1])) a = a.slice(0, -1);
    const A = a[0], s = a[1]; if (!isNum(A) || a.length > 1 && !isNum(s)) return o1(a);
    if (a.length === 2 && s.d.length === A.d.length && !(isS(s) && Math.abs(s.d[0]) === 1)) return o1(a);
    if (a.length > 1 && (!isS(s) || Math.abs(s.d[0]) !== 1)) throw Error('fft: Wrong value for input argument #2: Must be in the set {-1,1}.');
    const sg = s ? s.d[0] : -1, D = A.dims ? A.dims : [A.r, A.c]; if (!A.d.length) return A;
    if (a.length === 4) return run(A, sg, null, a[2].d.map((n, k) => [n, a[3].d[k]])); return run(A, sg, a[2] ? a[2].d : D.map((_, k) => k + 1));
  };
  F.fft.__w = 1; F.ifft = a => (isNum(a[0]) && (a.length === 1 || !(isNum(a[1]) && a[1].d.length === a[0].d.length)) ? F.fft([a[0], S(1)].concat(a.slice(1))) : i1(a)); F.ifft.__w = 1;
  [['disp(clean(fft(fft([1 2 3],-1),1)))', '1.   2.   3.'], ['disp(clean(fft([1 2;3 4],-1,1)))', '4.   6.\n  -2.  -2.'], ['x=rand(3,4,2); y=fft(x,-1,2); z=fft(x(2,:,2),-1); disp(norm(y(2,:,2)-z)<1e-12)', 'T'], ['x=rand(5,6); disp(norm(fft(fft(x,-1,1),-1,2)-fft(x))<1e-11)', 'T'], ['x=rand(1,24); y=fft(x,-1,4,2); z=fft(matrix(x,[2,4,3]),-1,2); disp(norm(y(:)-z(:))<1e-12)', 'T'], ['x=rand(1,7)+%i*rand(1,7); y=fft(x); k=0:6; s=sum(x.*exp(-2*%i*%pi*3*k/7)); disp(abs(y(4)-s)<1e-13)', 'T']].forEach(r => nlTest('fft-directions', r[0], r[1]));
})();
