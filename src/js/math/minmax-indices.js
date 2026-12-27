/* min and max with the position of the extreme element: by rows or columns, between several matrices, and for lists */
(function () {
  const num = v => v && !isStr(v) && Array.isArray(v.d) && !v.ct && !v.fn && !v.pl && !v.pm && !v.im && !v.dims;
  const full = v => v && v.sp ? F.full([v]) : v;
  ['max', 'min', 'maxi', 'mini'].forEach(n => {
    const o = F[n], om = FM[n], up = n[1] === 'a', better = up ? (x, y) => x > y : (x, y) => x < y; if (!o) return;
    const pick = l => { let b = -1; for (let i = 0; i < l.length; i++) if (l[i] === l[i] && (b < 0 || better(l[i], l[b]))) b = i; return b; };
    const like = (v, m) => { if (v.it) m.it = v.it; return m; };
    const run = (a, k) => {
      if (a.length === 1 && a[0] && a[0].ct === 'list' && a[0].items.length) a = a[0].items;
      a = a.map(full);
      const d = a.length === 2 && (isStr(a[1]) ? ({ r: 1, c: 2, m: 0 })[a[1].str] : undefined), v = a[0];
      if (d && num(v)) {
        const R = d === 1 ? v.c : v.r, L = d === 1 ? v.r : v.c, m = [], ix = [];
        if (!v.d.length) return [M(0, 0, []), M(0, 0, [])];
        for (let i = 0; i < R; i++) { const l = Array.from({ length: L }, (_, j) => v.d[d === 1 ? j * v.c + i : i * v.c + j]), p = pick(l); m.push(p < 0 ? NaN : l[p]); ix.push(p < 0 ? 1 : p + 1); }
        const s = d === 1 ? [1, R] : [R, 1]; return [like(v, M(s[0], s[1], m)), M(s[0], s[1], ix)];
      }
      if (a.length > 1 && a.every(num)) {
        const s = a.find(x => x.d.length !== 1) || a[0], nn = s.d.length, m = [], ix = [];
        if (a.some(x => !x.d.length)) return [M(0, 0, []), M(0, 0, [])];
        if (a.some(x => x.d.length !== 1 && (x.r !== s.r || x.c !== s.c))) throw Error(n + ': Inconsistent dimensions of the input arguments.');
        for (let i = 0; i < nn; i++) { const l = a.map(x => x.d[x.d.length === 1 ? 0 : i]), p = pick(l); m.push(p < 0 ? NaN : l[p]); ix.push(p < 0 ? 1 : p + 1); }
        return [like(a.find(x => x.it) || s, M(s.r, s.c, m)), M(s.r, s.c, ix)];
      }
      if (a.length === 1 && num(v) && v.d.some(x => x !== x) && v.d.some(x => x === x)) {
        const p = pick(v.d); if (k < 2) return [like(v, S(v.d[p]))];
        const i = Math.floor(p / v.c) + 1, j = p % v.c + 1; return [like(v, S(v.d[p])), v.r === 1 ? S(j) : v.c === 1 ? S(i) : M(1, 2, [i, j])];
      }
      return null;
    };
    F[n] = a => { const r = run(a, 1); return r ? r[0] : o(a); }; F[n].__w = 1;
    FM[n] = (a, k) => { const r = run(a, 2); return r || om(a, k); }; FM[n].__w = 1;
  });
  [['[m,k]=min([3 1;2 5],"c"); disp(m), disp(k)', '1.\n   2.\n   2.\n   1.'], ['[m,k]=max([3 1;2 5],"r"); disp(m), disp(k)', '3.   5.\n   1.   2.'], ['[m,k]=min([1 5],[3 2]); disp(m), disp(k)', '1.   2.\n   1.   2.'], ['[m,k]=max(list(1,5,3)); disp(m), disp(k)', '5.\n 2.'], ['[m,k]=max([1 %nan 3]); disp(m), disp(k)', '3.\n 3.'], ['[m,k]=max([1 9;4 2]); disp(k)', '1.   2.'], ['disp(max(int8([1 2]),int8([2 1])))', '2  2']
  ].forEach(r => nlTest('minmax-indices', r[0], r[1]));
})();
