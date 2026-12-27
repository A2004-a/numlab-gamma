/* remez: minimax approximation by cosines (Parks-McClellan exchange with barycentric interpolation),
   corr(x,[y],nlags) covariances, and %sn for complex arguments */
(function () {
  F.remez = a => {
    if (a.length < 3) throw Error('remez: Wrong number of input arguments: 4 expected.');
    const des = a[1].d, f = a[2].d, W = a[3] ? a[3].d : f.map(() => 1), ng = f.length, nc = a[0].d.length - 2, m = nc + 1;
    if (nc < 1 || ng < m + 1) throw Error('remez: the grid needs more points than cosines.');
    if (des.length !== ng || W.length !== ng) throw Error('remez: Incompatible input arguments: magnitude, grid and weight need the same size.');
    const x = f.map(v => Math.cos(2 * Math.PI * v)); let ix = [...new Set(a[0].d.map(v => Math.min(ng, Math.max(1, Math.round(v))) - 1))].sort((p, q) => p - q).slice(0, m);
    if (ix.length < m) ix = Array.from({ length: m }, (_, k) => Math.round(k * (ng - 1) / (m - 1)));
    const bary = t => t.map((p, i) => { let s = 0, sg = 1; t.forEach((q, j) => { if (j !== i) { const h = 2 * (p - q); s += Math.log(Math.abs(h)); if (h < 0) sg = -sg; } }); return [s, sg]; });
    const norm = w => { const k = Math.min(...w.map(v => v[0])); return w.map(v => v[1] * Math.exp(k - v[0])); };
    let y, xs, w, dev = 0;
    for (let it = 0; it < 100; it++) {
      const t = ix.map(i => x[i]), g = norm(bary(t)); let N = 0, D = 0; g.forEach((v, k) => { N += v * des[ix[k]]; D += (k % 2 ? -1 : 1) * v / W[ix[k]]; });
      dev = N / D; xs = t.slice(0, nc); w = norm(bary(xs)); y = xs.map((_, k) => des[ix[k]] - (k % 2 ? -1 : 1) * dev / W[ix[k]]);
      const P = v => { let n = 0, d = 0; for (let k = 0; k < nc; k++) { const h = v - xs[k]; if (Math.abs(h) < 1e-15) return y[k]; const q = w[k] / h; n += q * y[k]; d += q; } return n / d; };
      const e = x.map((v, i) => (des[i] - P(v)) * W[i]), c = [];
      for (let i = 0; i < ng; i++) { const s = e[i] >= 0 ? 1 : -1, v = e[i] * s, l = i ? e[i - 1] * s : -1, r = i < ng - 1 ? e[i + 1] * s : -1, gl = i > 0 && Math.abs(f[i] - f[i - 1]) > 4 * Math.abs(f[Math.min(i + 1, ng - 1)] - f[i] || 1), gr = i < ng - 1 && i > 0 && Math.abs(f[i + 1] - f[i]) > 4 * Math.abs(f[i] - f[i - 1]); if ((v >= l || gl) && (v > r || gr || i === ng - 1)) c.push(i); }
      const o = []; for (const i of c) { const l = o[o.length - 1]; if (o.length && Math.sign(e[l]) === Math.sign(e[i])) { if (Math.abs(e[i]) > Math.abs(e[l])) o[o.length - 1] = i; } else o.push(i); }
      while (o.length > m) { if (o.length === m + 1) { Math.abs(e[o[0]]) < Math.abs(e[o[o.length - 1]]) ? o.shift() : o.pop(); } else { let k = 0, b = Infinity; for (let j = 0; j < o.length - 1; j++) { const q = Math.min(Math.abs(e[o[j]]), Math.abs(e[o[j + 1]])); if (q < b) { b = q; k = j; } } if (k === 0 && Math.abs(e[o[0]]) <= Math.abs(e[o[1]])) o.shift(); else if (k === o.length - 2 && Math.abs(e[o[k + 1]]) < Math.abs(e[o[k]])) o.pop(); else o.splice(k, 2); } }
      if (o.length < m) break; const same = o.every((v, k) => v === ix[k]), mx = Math.max(...e.map(Math.abs)); ix = o; if (same || mx - Math.abs(dev) < 1e-12 * Math.max(1, mx)) break;
    }
    /* cosine coefficients from equally spaced samples of the interpolating polynomial */
    const L = 2 * nc - 1, P = v => { let n = 0, d = 0; for (let k = 0; k < nc; k++) { const h = v - xs[k]; if (Math.abs(h) < 1e-15) return y[k]; const q = w[k] / h; n += q * y[k]; d += q; } return n / d; };
    const smp = Array.from({ length: nc }, (_, k) => P(Math.cos(2 * Math.PI * k / L))), an = [];
    for (let j = 0; j < nc; j++) { let s = smp[0]; for (let k = 1; k < nc; k++) s += 2 * smp[k] * Math.cos(2 * Math.PI * ((j * k) % L) / L); an.push((j ? 2 : 1) * s / L); }
    return M(1, nc, an);
  };
  addHelp('cat:Signal processing (filters and identification)\nremez|an = remez(guess, mag, fgrid, weight)|Minimax approximation of a magnitude response by n cosines; guess holds n+2 starting indices of the grid.|g=0:0.01:0.49; remez([1 10 20 30 50],bool2s(g<0.2),g,ones(g))\ncorr|cov = corr(x [, y], nlags)|First nlags covariances of x (or of x and y); corr(x, y) alone is the correlation coefficient. corr("fft",...) and corr("updt",...) treat long signals in sections.|corr([1 2 3 4],3)');
  /* corr(x,nlags), corr(x,y,nlags), corr("fft",...), corr("updt",...): covariances as in Scilab. corr(x,y) stays the correlation coefficient */
  const c0 = F.corr, cov = (x, y, n) => { const N = x.length, mx = x.reduce((s, v) => s + v, 0) / N, my = y.reduce((s, v) => s + v, 0) / N, o = []; for (let m = 0; m < n; m++) { let s = 0; for (let k = 0; k + m < N; k++) s += (x[k] - mx) * (y[k + m] - my); o.push(s / N); } return [o, mx, my]; };
  const lag = v => v && !v.fn && !isStr(v) && v.d && v.d.length === 1;
  const isN = v => v && !v.fn && !isStr(v) && !v.im && v.d;
  FM.corr = (a, nout) => {
    const k = isStr(a[0]) ? a[0].str[0] : '';
    if (k === 'f') { const sect = num(a[a.length - 1], 'corr'), n = num(a[a.length - 2], 'corr'), g = f => { let o = []; for (let i = 1; i <= n; i += sect) o = o.concat(callFn(f, [S(Math.min(sect, n - i + 1)), S(i)]).d); return o; }, x = g(a[1]), two = a.length === 5, r = cov(x, two ? g(a[2]) : x, sect); return [M(1, sect, r[0]), two ? M(1, 2, [r[1], r[2]]) : S(r[1])]; }
    if (k === 'u') { /* running cross-spectrum: w collects fft products, xu keeps the last nlags samples */
      const hasXu = a.length === 5 || (a.length === 4 && (!!a[2].im || (a[3].d.length * 2 === a[2].d.length && a[1].d.length !== a[2].d.length))), xu = hasXu ? a[a.length - 1].d : null, w = a[a.length - (hasXu ? 2 : 1)], q = a.slice(1, a.length - (hasXu ? 2 : 1)), x = q[0].d, y = (q[1] || q[0]).d, L = w.d.length / 2;
      const X = (xu || new Array(L).fill(0)).concat(x), c = new Array(2 * L).fill(0); for (let m = 0; m < L; m++) for (let j = 0; j < y.length; j++) c[m] += y[j] * X[L + j - m];
      const f = F.fft([M(1, 2 * L, c), S(-1)]), im = f.im || f.d.map(() => 0), wi = w.im || w.d.map(() => 0); return [CX(1, 2 * L, f.d.map((v, i) => v + w.d[i]), im.map((v, i) => v + wi[i])), M(1, L, X.slice(-L))]; }
    if (isN(a[0]) && ((a.length === 2 && lag(a[1]) && a[0].d.length > 1) || (a.length === 3 && isN(a[1]) && lag(a[2])))) {
      const two = a.length === 3, x = a[0].d, y = two ? a[1].d : x, n = a[a.length - 1].d[0]; if (x.length !== y.length) throw Error('corr: Wrong size for input arguments: x and y must have the same size.'); if (!(n >= 1 && n <= x.length)) throw Error('corr: Wrong value for the number of lags.');
      const r = cov(x, y, n); return [M(1, n, r[0]), two ? M(1, 2, [r[1], r[2]]) : S(r[1])];
    }
    if (nout > 1) throw Error('corr: Wrong number of output arguments.'); return [c0(a)];
  };
  FM.corr.__w = 1; F.corr = a => FM.corr(a, 1)[0]; F.corr.__w = 1; FNARG.add('corr');
  [['disp(corr([1 2 3 4],3))', '0.3125  -0.375'], ['disp(corr([1 2 3 4],[4 3 2 1],2))', '-1.25'], ['disp(corr([1 2 3 4],[2 4 6 8.5]))', '0.99'],
    ['rand("seed",1); x=rand(1,256,"normal"); x=x-mean(x); w0=zeros(1,64); [w1,xu]=corr("updt",x(1:128),w0); w2=corr("updt",x(129:256),w1,xu); zz=real(fft(w2,1))/256; disp(norm(zz(1:32)-corr(x,32))<1e-12)', 'T'],
    ['x=sin(1:256); deff("z=xx(inc,is)","z=x(is:is+inc-1)"); [c,m]=corr("fft",xx,256,32); disp(norm(c-corr(x,32))<1e-12)', 'T'],
    ['nc=21; ng=nc*250; fg=.5*(0:(ng-1))/(ng-1); mag=[ones(1,ng/2) zeros(1,ng/2)]; g=round(1:ng/nc:ng); g(nc+1)=ng; g(nc+2)=ng; an=remez(g,mag,fg,ones(fg)); disp(size(an))', '1.   21.']
  ].forEach(r => nlTest('remez', r[0], r[1]));
})();
