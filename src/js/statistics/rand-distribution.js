/* rand(m,n,"normal"), rand("normal"), rand("info") and rand(x) for a complex x */
(function () {
  const r0 = F.rand; let key = 'uniform';
  const kind = s => { const k = s.toLowerCase(); return k[0] === 'n' && 'normal'.startsWith(k) ? 'normal' : k[0] === 'u' && 'uniform'.startsWith(k) ? 'uniform' : null; };
  F.rand = a => {
    if (a.length && isStr(a[0])) { if (a[0].str === 'info') return STR(key); const k = kind(a[0].str); if (k) { key = k; return null; } if (a[0].str !== 'seed') throw Error('rand: Wrong value for input argument #1: unknown option "' + a[0].str + '".'); return r0(a); }
    let k = key; const l = a[a.length - 1]; if (a.length && isStr(l)) { k = kind(l.str); if (!k) throw Error('rand: Wrong value for the last input argument: "uniform" or "normal" expected.'); a = a.slice(0, -1); }
    const cx = a.length === 1 && a[0].im, u = r0(cx ? [M(a[0].r, a[0].c, a[0].d)] : a); if (!u) return u;
    const nor = v => { if (k !== 'normal') return v; const w = r0([M(v.d.length, 2, new Array(2 * v.d.length).fill(0))]); return { ...v, d: v.d.map((_, i) => Math.sqrt(-2 * Math.log(1 - w.d[2 * i])) * Math.cos(2 * Math.PI * w.d[2 * i + 1])) }; };
    const x = nor(u); return cx ? CX(x.r, x.c, x.d, nor(r0([M(x.r, x.c, x.d)])).d) : x;
  };
  F.rand.__w = 1; CPASS.add('rand');
  [['rand("seed",0); x=rand(1,5000,"normal"); disp(abs(mean(x))<0.05 & abs(stdev(x)-1)<0.05)', 'T'], ['x=rand(1,5000); disp(min(x)>=0 & max(x)<1 & abs(mean(x)-0.5)<0.03)', 'T'], ['rand("normal"); a=rand("info"); x=rand(1,2000); rand("uniform"); disp(a), disp(min(x)<0)', '"normal"\n T'], ['disp(isreal(rand([1 %i])))', 'F'], ['disp(size(rand(2,3,"n")))', '2.   3.']].forEach(r => nlTest('rand-distribution', r[0], r[1]));
})();
