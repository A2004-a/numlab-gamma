/* Step 173: sizes, orders and counts that would never end.
   A built-in loop cannot be stopped by the time limit, so %inf, 0 or 1e10 where a function counts would freeze the window.
   Each entry: function, then for each checked argument [position from 1, smallest value, largest value]. */
(() => {
  const BIG = 1e7, LIMITS = {
    besselj: [[1, -1e4, 1e4]], bessely: [[1, -1e4, 1e4]], besseli: [[1, -1e4, 1e4]], besselk: [[1, -1e4, 1e4]], besselh: [[1, -1e4, 1e4]],
    binomial: [[2, 0, 1e6]], binornd: [[1, 0, BIG]], cat: [[1, 1, 1e3]], combinations: [[2, -Infinity, BIG]], permutation: [[2, -Infinity, BIG]], czt: [[2, 1, BIG]], decimate: [[2, 1, BIG]],
    invhilb: [[1, 0, 1e3]], medfilt1: [[2, 1, 1e5]], medfilt2: [[2, 0, 1e3]], moebius: [[1, -1e15, 1e15]], totient: [[1, -1e15, 1e15]], primepi: [[1, -Infinity, 1e8]], pwelch: [[2, 0, 1e8]],
    range: [[2, 0, 1e4]], factor: [[1, -9007199254740991, 9007199254740991]], xgraduate: [[1, -1e300, 1e300], [2, -1e300, 1e300]], sumdigits: [[2, 2, 1e15]], repelem: [[2, 0, BIG]], histcounts: [[2, -Infinity, BIG, 1]], bezout: [[1, -1e15, 1e15], [2, -1e15, 1e15]]
  };
  const plain = v => v && Array.isArray(v.d) && v.ct === undefined && v.str === undefined && !v.fn && !v.sp && !v.pl && !v.pm && !v.im;
  const check = (n, a) => { for (const [k, lo, hi, scalar] of LIMITS[n]) { const v = a[k - 1]; if (!plain(v) || scalar && v.d.length !== 1) continue; for (const x of v.d) if (!(x >= lo && x <= hi)) throw Error(n + ': Wrong value for input argument #' + k + ': Must be ' + (lo === -Infinity ? 'at most ' + hi : 'between ' + lo + ' and ' + hi) + '.'); } };
  Object.keys(LIMITS).forEach(n => [F, FM].forEach(T => { const f = T[n]; if (f) T[n] = Object.assign(function (a, k) { check(n, a); return f.call(this, a, k); }, f); }));

  /* Bessel functions far out: the integrals need more and more steps there, the asymptotic series fewer and fewer */
  const far = { besselj: (n, x) => wave(n, x, 0), bessely: (n, x) => wave(n, x, 1), besseli: (n, x) => (x > 0 ? Infinity : Math.abs(n) % 2 === 1 ? -Infinity : Number.isInteger(n) ? Infinity : NaN) };
  const wave = (n, x, y) => {
    if (x < 0) return Number.isInteger(n) && !y ? (n % 2 ? -1 : 1) * wave(n, -x, y) : NaN; if (x === Infinity) return 0;
    const m = 4 * n * n, c = Math.cos((n / 2 + 0.25) * Math.PI), s = Math.sin((n / 2 + 0.25) * Math.PI), C = Math.cos(x) * c + Math.sin(x) * s, S_ = Math.sin(x) * c - Math.cos(x) * s;
    const p = 1 - (m - 1) * (m - 9) / (128 * x * x), q = (m - 1) / (8 * x), w = Math.sqrt(2 / (Math.PI * x)); return w * (y ? S_ * p + C * q : C * p - S_ * q);
  };
  Object.keys(far).forEach(n => {
    const f = F[n], out = (o, v) => (n === 'besseli' ? Math.abs(v) > 720 : Math.abs(v) >= 1e4 && o * o < Math.abs(v));
    F[n] = Object.assign(function (a) {
      const o = a[0], x = a[1], at = (m, i) => m.d[m.d.length === 1 ? 0 : i]; if (!plain(o) || !plain(x) || !x.d.some((v, i) => out(at(o, i) || 0, v))) return f.call(this, a);
      if (o.d.length !== 1 && x.d.length !== 1 && o.d.length !== x.d.length) throw Error(n + ': inconsistent dimensions');
      const r = f.call(this, [o, Object.assign(M(x.r, x.c, x.d.map((v, i) => (out(at(o, i), v) ? 1 : v))), x.dims && { dims: x.dims }), ...a.slice(2)]);
      r.d = r.d.map((v, i) => (out(at(o, i), at(x, i)) ? far[n](at(o, i), at(x, i)) : v)); return r;
    }, f);
  });
  const er = FM.example_run; if (er) FM.example_run = F.example_run = (a, n) => { if (a.some(v => !(isStr(v) || v.sm || (v.d && !v.d.length)))) throw Error('example_run: Wrong type for input argument: string or [] expected.'); const r = er(a, n); return n ? r : null; };
  const fa = F.findall; if (fa) F.findall = a => { if (a.length > 1 && !a.some(isStr)) throw Error('findall: Wrong type for input argument: a property name is expected.'); return fa(a); };
  ['besselj(1,%inf)|0.', 'abs(besselj(0,20000)-sqrt(2/(%pi*20000))*cos(20000-%pi/4))<1e-7|T', 'besselj([1 2;3 4],0)(4)|0.', 'factorial(%inf)|Inf', 'expm(%inf)|Inf'].forEach(t => { const [c, e] = t.split('|'); nlTest('limits', 'disp(' + c + ')', e); });
  ['gray(%inf)', '1:%inf', 'expm([%inf 1;1 1])', 'medfilt2(1,%inf)', 'decimate(1:5,0)', 'totient(%inf)', 'permutation(%inf,%inf)', 'sumdigits(5,0)', 'binornd(1e10)'].forEach(c => nlTest('limits', 'try, ' + c + '; disp("no"), catch, disp("stopped"), end', 'stopped'));
})();
