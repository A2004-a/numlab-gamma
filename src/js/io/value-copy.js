/* Saves every kind of value: polynomials, rationals, state-space systems, tables ... are written with all their parts (the basic form keeps only r, c and d). */
(function () {
  const BASIC = new Set(['r', 'c', 'd', 'b', 'it', 'im']), sv = serVal, dv = desVal, plain = v => Object.keys(v).every(k => BASIC.has(k) || v[k] === undefined);
  const enc = x => {
    if (typeof x === 'number') return Number.isFinite(x) && !Object.is(x, -0) ? x : { $n: Object.is(x, -0) ? '-0' : String(x) }; if (x === null || typeof x === 'string' || typeof x === 'boolean') return x;
    if (typeof x === 'bigint') return { $b: String(x) }; if (typeof x === 'function' || typeof x === 'symbol') throw Error('save: this type of variable can not be saved.'); if (Array.isArray(x)) return Array.from(x, e => (e === undefined ? { $u: 1 } : enc(e)));
    if (ArrayBuffer.isView(x)) return { $t: x.constructor.name, d: Array.from(x, enc) }; if (x instanceof Map) return { $m: [...x].map(([k, e]) => [enc(k), enc(e)]) }; if (x instanceof Set) return { $s: [...x].map(enc) };
    if (x.fn || x.ob) return { $v: sv(x) }; if (x.h5 !== undefined) throw Error('save: an H5Object can not be saved.'); const o = {}; Object.keys(x).forEach(k => { if (x[k] !== undefined) o[k[0] === '$' ? '$' + k : k] = enc(x[k]); }); return o;
  };
  const TA = { Float64Array, Float32Array, Int32Array, Uint32Array, Int16Array, Uint16Array, Int8Array, Uint8Array, Uint8ClampedArray }, dec = x => {
    if (x === null || typeof x !== 'object') return x; if (Array.isArray(x)) return x.map(dec); if ('$n' in x) return Number(x.$n); if ('$b' in x) return BigInt(x.$b); if ('$u' in x) return undefined; if ('$t' in x) return (TA[x.$t] || Array).from(x.d, dec); if ('$m' in x) return new Map(x.$m.map(([k, e]) => [dec(k), dec(e)])); if ('$s' in x) return new Set(x.$s.map(dec)); if ('$v' in x) return dv(x.$v);
    const o = {}; Object.keys(x).forEach(k => { o[k.startsWith('$$') ? k.slice(1) : k] = dec(x[k]); }); return o;
  };
  serVal = function (v) { return !v || v.fn || v.ob || isStr(v) || plain(v) && !v.d.some(x => Object.is(x, -0)) ? sv(v) : { t: 'x', v: enc(v) }; };
  desVal = function (o) { return o && o.t === 'x' ? dec(o.v) : dv(o); };
  /* isequal for polynomials, rationals, linear systems and values without items (calendar durations, times ...) */
  const poly = v => v.pl || v.pm || v.cz, dim = v => (v.pl && !v.pm ? [1, 1] : [v.r, v.c]);
  window.nlEq = (a, b) => {
    if (a.ss || b.ss) return !!(a.ss && b.ss) && JSON.stringify(enc(a)) === JSON.stringify(enc(b)); if (poly(a) || poly(b)) { if (isStr(a) || isStr(b) || a.ct !== undefined || b.ct !== undefined || a.fn || b.fn) return false; const p = dim(a), q = dim(b); return p[0] === q[0] && p[1] === q[1] && Array.from(compare('==', a, b).d).every(Boolean); }
    if (a.tm === 'calendarDuration' && b.tm === a.tm) return a.r === b.r && a.c === b.c && JSON.stringify(enc(a.d)) === JSON.stringify(enc(b.d)); if (a.ct !== undefined && b.ct !== undefined && !a.items && !b.items) return JSON.stringify(enc(a)) === JSON.stringify(enc(b)); return undefined;
  };
  nlTest('~file read/write', 'E=[]; for a=list(1+%s,[1 %s;%s^2 2],1/(1+%s),[1/%s;%s],syslin("c",-1,1,1),table([1;2],["a";"b"]),timeseries(seconds([1;2]),[3;4]),calendarDuration(1,2,3),struct("p",1-%s),{1,%s},sparse([1 2;3 4],[5;6],[4 4]),hypermat([2 2 2],1:8),datetime(2020,1,2)), v=a; save(TMPDIR+"/v.dat","v"); clear v; load(TMPDIR+"/v.dat"); E($+1)=isequal(a,v) & typeof(a)==typeof(v); end; disp(and(E))', ' loaded 1 variable\n'.repeat(13) + ' T');
})();
