/* ---------- Step 11: statistics, random numbers, special functions ---------- */
let rngState = null;
const setSeed = s => { rngState = s === null ? null : ((Math.floor(s) * 2654435761 + 1013904223) >>> 0); };
const rnd = () => {
  if (rngState === null) return Math.random();
  rngState = (rngState + 0x6D2B79F5) >>> 0;
  let t = rngState; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rndn = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const dimsOf = (a, i, nm) => { const r = a[i] !== undefined ? num(a[i], nm) : 1, c = a[i + 1] !== undefined ? num(a[i + 1], nm) : (a[i] !== undefined ? r : 1); return [r, c]; };
const erfSeries = x => { let sum = x, term = x; for (let n = 1; n < 200; n++) { term *= -x * x / n; const add = term / (2 * n + 1); sum += add; if (Math.abs(add) < 1e-17 * Math.abs(sum)) break; } return 2 / Math.sqrt(Math.PI) * sum; };
const erfcCF = x => { let t = x; for (let k = 80; k >= 1; k--) t = x + (k / 2) / t; return Math.exp(-x * x) / (Math.sqrt(Math.PI) * t); };
const erfN = x => { if (Number.isNaN(x)) return NaN; const ax = Math.abs(x); if (ax > 6) return Math.sign(x); const v = ax < 2.5 ? erfSeries(ax) : 1 - erfcCF(ax); return x < 0 ? -v : v; };
const erfcN = x => { if (Number.isNaN(x)) return NaN; if (x < 0) return 2 - erfcN(-x); if (x < 2.5) return 1 - erfSeries(x); if (x > 27) return 0; return erfcCF(x); };
const normInv = p => {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity; if (p === 1) return Infinity;
  const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  let x;
  if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else { const q = p - 0.5, r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (let k = 0; k < 2; k++) { const e = 0.5 * erfcN(-x / Math.SQRT2) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x = x - u / (1 + x * u / 2); }
  return x;
};
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
const gammaN = x => {
  if (Number.isNaN(x)) return NaN;
  if (Number.isInteger(x)) { if (x <= 0) return Infinity; if (x > 171) return Infinity; let r = 1; for (let k = 2; k < x; k++) r *= k; return r; }
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gammaN(1 - x));
  x -= 1; let s = LG[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) s += LG[i] / (x + i);
  return Math.sqrt(2 * Math.PI) * Math.pow(t, x + 0.5) * Math.exp(-t) * s;
};
const gammalnN = x => {
  if (Number.isNaN(x)) return NaN;
  if (x <= 0 && Number.isInteger(x)) return Infinity;
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - gammalnN(1 - x);
  x -= 1; let s = LG[0]; const t = x + 7.5;
  for (let i = 1; i < 9; i++) s += LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(s);
};
const quantile5 = (s, p) => { const n = s.length; if (!n || Number.isNaN(p)) return NaN; const pos = n * p + 0.5; if (pos <= 1) return s[0]; if (pos >= n) return s[n - 1]; const lo = Math.floor(pos); return s[lo - 1] + (pos - lo) * (s[lo] - s[lo - 1]); };
const quantF = (a, scale, nm) => {
  const x = a[0], pr = a[1]; if (!pr || isStr(pr)) throw Error(nm + ': probability argument expected');
  if (x.r === 1 || x.c === 1) { const s = x.d.filter(v => !Number.isNaN(v)).sort((u, v) => u - v); return map(pr, q => quantile5(s, q / scale)); }
  if (!isS(pr)) throw Error(nm + ': matrix input needs a scalar probability');
  return reduceDim(x, S(1), d => quantile5(d.slice().sort((u, v) => u - v), pr.d[0] / scale), nm);
};
const colsOf = m => (m.r === 1 || m.c === 1) ? [m.d.slice()] : Array.from({ length: m.c }, (_, j) => Array.from({ length: m.r }, (_, i) => m.d[i * m.c + j]));
const covMat = cols => {
  const n = cols[0].length, mu = cols.map(c => sumf(c) / n);
  cols.forEach(c => { if (c.length !== n) throw Error('cov: inputs must have the same number of elements'); });
  return fromRows(cols.map((ci, p) => cols.map((cj, q) => { let s = 0; for (let k = 0; k < n; k++) s += (ci[k] - mu[p]) * (cj[k] - mu[q]); return s / (n - 1); })));
};
const corrMat = cols => { const c = covMat(cols), n = cols.length; return fromRows(Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => c.d[i * n + j] / Math.sqrt(c.d[i * n + i] * c.d[j * n + j])))); };
const twoCols = a => (a[1] && !isStr(a[1])) ? [colsOf(a[0])[0], colsOf(a[1])[0]] : colsOf(a[0]);
const modeOf = d => { const mp = new Map(); d.forEach(v => mp.set(v, (mp.get(v) || 0) + 1)); let best = NaN, bc = 0; [...mp.entries()].sort((p, q) => p[0] - q[0]).forEach(e => { if (e[1] > bc) { bc = e[1]; best = e[0]; } }); return [best, bc]; };
const mom = (d, k) => { const mu = sumf(d) / d.length; return d.reduce((s, x) => s + Math.pow(x - mu, k), 0) / d.length; };
const nmap = (a, nm, f) => { if (!a[0] || isStr(a[0])) throw Error(nm + ': numeric argument expected'); return map(a[0], f); };
Object.assign(F, {
  rand: a => { if (a.length && isStr(a[0])) { if (a[1] !== undefined) setSeed(num(a[1], 'rand')); return null; } const d = dimsOf(a, 0, 'rand'); return M(d[0], d[1], Array.from({ length: d[0] * d[1] }, rnd)); },
  randn: a => { if (a.length && isStr(a[0])) { if (a[1] !== undefined) setSeed(num(a[1], 'randn')); return null; } const d = dimsOf(a, 0, 'randn'); return M(d[0], d[1], Array.from({ length: d[0] * d[1] }, rndn)); },
  rng: a => { if (!a.length) return null; setSeed(isStr(a[0]) ? (a[0].str === 'shuffle' ? null : 42) : num(a[0], 'rng')); return null; },
  randi: a => {
    const lim = a[0].d, lo = lim.length > 1 ? lim[0] : 1, hi = lim.length > 1 ? lim[1] : lim[0], d = dimsOf(a, 1, 'randi');
    return M(d[0], d[1], Array.from({ length: d[0] * d[1] }, () => lo + Math.floor(rnd() * (hi - lo + 1))));
  },
  randperm: a => { const n = num(a[0], 'randperm'), k = a[1] ? num(a[1], 'randperm') : n, v = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [v[i], v[j]] = [v[j], v[i]]; } return M(1, k, v.slice(0, k)); },
  normrnd: a => { const mu = a[0] ? num(a[0], 'normrnd') : 0, sg = a[1] ? num(a[1], 'normrnd') : 1, d = dimsOf(a, 2, 'normrnd'); return M(d[0], d[1], Array.from({ length: d[0] * d[1] }, () => mu + sg * rndn())); },
  erf: a => nmap(a, 'erf', erfN), erfc: a => nmap(a, 'erfc', erfcN),
  erfinv: a => nmap(a, 'erfinv', y => normInv((y + 1) / 2) / Math.SQRT2),
  gamma: a => nmap(a, 'gamma', gammaN), gammaln: a => nmap(a, 'gammaln', gammalnN), lgamma: a => nmap(a, 'lgamma', gammalnN),
  beta: a => elem(a[0], a[1], (x, y) => Math.exp(gammalnN(x) + gammalnN(y) - gammalnN(x + y))),
  normpdf: a => { const mu = a[1] ? num(a[1], 'normpdf') : 0, sg = a[2] ? num(a[2], 'normpdf') : 1; return nmap(a, 'normpdf', x => Math.exp(-0.5 * ((x - mu) / sg) ** 2) / (sg * Math.sqrt(2 * Math.PI))); },
  normcdf: a => { const mu = a[1] ? num(a[1], 'normcdf') : 0, sg = a[2] ? num(a[2], 'normcdf') : 1; return nmap(a, 'normcdf', x => 0.5 * erfcN(-(x - mu) / (sg * Math.SQRT2))); },
  norminv: a => { const mu = a[1] ? num(a[1], 'norminv') : 0, sg = a[2] ? num(a[2], 'norminv') : 1; return nmap(a, 'norminv', pr => mu + sg * normInv(pr)); },
  binopdf: a => { const n = num(a[1], 'binopdf'), pr = num(a[2], 'binopdf'); return nmap(a, 'binopdf', k => { if (k < 0 || k > n || !Number.isInteger(k)) return 0; if (pr === 0) return k === 0 ? 1 : 0; if (pr === 1) return k === n ? 1 : 0; return Math.exp(gammalnN(n + 1) - gammalnN(k + 1) - gammalnN(n - k + 1) + k * Math.log(pr) + (n - k) * Math.log(1 - pr)); }); },
  poisspdf: a => { const l = num(a[1], 'poisspdf'); return nmap(a, 'poisspdf', k => (k < 0 || !Number.isInteger(k)) ? 0 : Math.exp(-l + k * Math.log(l) - gammalnN(k + 1))); },
  mode: a => reduceDim(a[0], a[1], d => modeOf(d)[0], 'mode'),
  range: a => reduceDim(a[0], a[1], d => NLMXMAX(d) - NLMXMIN(d), 'range'),
  iqr: a => reduceDim(a[0], a[1], d => { const s = d.slice().sort((u, v) => u - v); return quantile5(s, 0.75) - quantile5(s, 0.25); }, 'iqr'),
  quantile: a => quantF(a, 1, 'quantile'), percentile: a => quantF(a, 100, 'percentile'), prctile: a => quantF(a, 100, 'prctile'),
  skewness: a => reduceDim(a[0], a[1], d => mom(d, 3) / Math.pow(mom(d, 2), 1.5), 'skewness'),
  kurtosis: a => reduceDim(a[0], a[1], d => mom(d, 4) / Math.pow(mom(d, 2), 2), 'kurtosis'),
  rms: a => reduceDim(a[0], a[1], d => Math.sqrt(sumf(d.map(v => v * v)) / d.length), 'rms'),
  nanmean: a => reduceDim(a[0], a[1], d => { const f = d.filter(v => !Number.isNaN(v)); return f.length ? sumf(f) / f.length : NaN; }, 'nanmean'),
  nansum: a => reduceDim(a[0], a[1], d => sumf(d.filter(v => !Number.isNaN(v))), 'nansum'),
  zscore: a => {
    const x = a[0], f = d => { const mu = sumf(d) / d.length, sd = Math.sqrt(varf(d)); return d.map(v => sd ? (v - mu) / sd : 0); };
    if (x.r === 1 || x.c === 1) return M(x.r, x.c, f(x.d));
    const cols = colsOf(x).map(f); return M(x.r, x.c, Array.from({ length: x.r * x.c }, (_, k) => cols[k % x.c][Math.floor(k / x.c)]));
  },
  cov: a => covMat(twoCols(a)),
  corrcoef: a => corrMat(twoCols(a)),
  corr: a => { const m = corrMat(twoCols(a)); return m.r === 2 && (a[1] && !isStr(a[1])) ? S(m.d[1]) : m; },
  histc: a => {
    const e = a[1].d, x = a[0].d, cnt = new Array(e.length).fill(0);
    x.forEach(v => { if (v === e[e.length - 1]) { cnt[e.length - 1]++; return; } for (let k = 0; k < e.length - 1; k++) if (v >= e[k] && v < e[k + 1]) { cnt[k]++; break; } });
    return M(1, cnt.length, cnt);
  },
  movmean: a => {
    const x = a[0], k = num(a[1], 'movmean'), n = x.d.length;
    return M(x.r, x.c, x.d.map((_, i) => { const lo = Math.max(0, i - Math.floor(k / 2)), hi = Math.min(n - 1, i - Math.floor(k / 2) + k - 1); let s = 0; for (let j = lo; j <= hi; j++) s += x.d[j]; return s / (hi - lo + 1); }));
  },
  summary: a => {
    const d = a[0].d.filter(v => !Number.isNaN(v)), s = d.slice().sort((p, q) => p - q), f = v => fmtPlain(parseFloat(v.toPrecision(6)));
    Hooks.emit(' n = ' + d.length + '   mean = ' + f(sumf(d) / d.length) + '   std = ' + f(Math.sqrt(varf(d))) + '\n min = ' + f(s[0]) + '   Q1 = ' + f(quantile5(s, 0.25)) + '   median = ' + f(quantile5(s, 0.5)) + '   Q3 = ' + f(quantile5(s, 0.75)) + '   max = ' + f(s[s.length - 1]) + '\n');
    return null;
  }
});
F.corrcoef = F.corrcoef;
Object.assign(FM, {
  mode: a => { const r = modeOf(a[0].d); return [S(r[0]), S(r[1])]; },
  hist: a => {
    const d = a[0].d.filter(isFinite), nb = a[1] && !isStr(a[1]) ? num(a[1], 'hist') : 10;
    if (!d.length) throw Error('hist: no data');
    const lo = NLMXMIN(d), hi = NLMXMAX(d), w = (hi - lo) / nb || 1, cnt = new Array(nb).fill(0);
    d.forEach(v => { cnt[Math.min(nb - 1, Math.floor((v - lo) / w))]++; });
    return [M(1, nb, cnt), M(1, nb, cnt.map((_, k) => lo + (k + 0.5) * w))];
  }
});

