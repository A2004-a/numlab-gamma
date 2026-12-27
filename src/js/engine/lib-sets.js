/* ---------- Step 9: indexing helpers & sets ---------- */
const setOut = (l, a, b) => !l.length ? M(0, 0, []) : (a.c === 1 && a.r > 1 && (!b || (b.c === 1 && b.r > 1))) ? M(l.length, 1, l) : M(1, l.length, l);
const setList = x => [...new Set(x.d)].sort((p, q) => p - q);
Object.assign(F, {
  find: a => {
    const m = a[0]; if (isStr(m) || m.fn) throw Error('find: numeric argument expected');
    const lim = a[1] ? num(a[1], 'find') : Infinity, r = [];
    for (let j = 0; j < m.c && r.length < lim; j++) for (let i = 0; i < m.r && r.length < lim; i++) if (m.d[i * m.c + j] !== 0) r.push(j * m.r + i + 1);
    if (!r.length) return M(0, 0, []);
    return M(1, r.length, r); /* always a row, as in Scilab */
  },
  any: a => { const r = reduceDim(a[0], a[1], d => d.some(x => x !== 0) ? 1 : 0, 'any'); r.b = true; return r; },
  all: a => { const r = reduceDim(a[0], a[1], d => d.every(x => x !== 0) ? 1 : 0, 'all'); r.b = true; return r; },
  nnz: a => S(a[0].d.filter(x => x !== 0).length),
  ndims: () => S(2),
  isrow: a => BOOL(a[0].r === 1), iscolumn: a => BOOL(a[0].c === 1),
  isvector: a => BOOL((a[0].r === 1 || a[0].c === 1) && a[0].d.length >= 1),
  isscalar: a => BOOL(isS(a[0])), ismatrix: () => BOOL(1),
  horzcat: a => hcat(a), vertcat: a => vcat(a),
  colon: a => a.length >= 3 ? range(a[0], a[1], a[2]) : range(a[0], S(1), a[1]),
  sub2ind: a => { const dm = a[0].d; return elem(a[1], a[2], (i, j) => { if (i < 1 || i > dm[0] || j < 1 || j > dm[1]) throw Error('sub2ind: index out of range'); return (j - 1) * dm[0] + i; }); },
  ind2sub: a => FM.ind2sub(a)[0],
  ismember: a => { const s = new Set(a[1].d); return mapB(a[0], x => s.has(x) ? 1 : 0); },
  union: a => setOut([...new Set([...a[0].d, ...a[1].d])].sort((p, q) => p - q), a[0], a[1]),
  intersect: a => { const s = new Set(a[1].d); return setOut(setList(a[0]).filter(x => s.has(x)), a[0], a[1]); },
  setdiff: a => { const s = new Set(a[1].d); return setOut(setList(a[0]).filter(x => !s.has(x)), a[0], null); }
});
Object.assign(FM, {
  find: a => { const m = a[0], ix = F.find(a).d; return [M(1, ix.length, ix.map(k => (k - 1) % m.r + 1)), M(1, ix.length, ix.map(k => Math.floor((k - 1) / m.r) + 1))]; },
  ind2sub: a => { const r = a[0].d[0]; return [map(a[1], k => (k - 1) % r + 1), map(a[1], k => Math.floor((k - 1) / r) + 1)]; }
});

