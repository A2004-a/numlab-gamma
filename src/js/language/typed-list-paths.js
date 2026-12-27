/* Assignment through typed lists at any depth: L(2).g.orig=[1 2], scs_m.objs(1).graphics.exprs(2)="5", scs_m.objs($+1)=blk */
(() => {
  const isT = v => !!(v && v.ty && v.kind && Array.isArray(v.items) && Array.isArray(v.names) && (v.kind === 'tlist' || v.kind === 'mlist') && v.ty !== 'table' && v.ty !== 'timeseries'), isPL = v => v && v.ct === 'list' && !v.sa && !v.ty, isSt = v => v && v.ct === 'struct' && !v.ty && !v.sa && !v.h5 && !v.ob;
  const lead = /^\s*([A-Za-z_%]\w*)\s*[.(]/, rs0 = runStatement, T = '__tl_tmp', R = '__tl_rhs';
  const copy = (v, items) => { const o = Object.assign({}, v); o.items = items; return o; };
  const touches = (v, path) => { /* does the path go through a typed list (below the first level, or below one of its fields)? */
    let cur = v; for (let k = 0; k < path.length; k++) { const p = path[k]; if (isT(cur) && (k > 0 || path.length > 1)) return true; if (cur === undefined) return false;
      if (p.f !== undefined) { if (!(isT(cur) || isSt(cur))) return false; const q = cur.names.indexOf(p.f); cur = q < 0 ? undefined : cur.items[q]; }
      else if (isPL(cur) && k < path.length - 1) { const n = one(p.i, cur); cur = n >= 1 ? cur.items[n - 1] : undefined; } else return false; } return false; };
  function one(src, cur) { const v = evaluate(src, { m: { d: cur.items, r: 1, c: cur.items.length }, k: 0, n: 1 }); return v && !isStr(v) && v.d && v.d.length === 1 && Number.isInteger(v.d[0]) ? v.d[0] : NaN; }
  function put(cur, path, rhs) {
    if (!path.length) return rhs; const [p, ...rest] = path;
    if (p.f !== undefined) {
      if (isT(cur)) { const q = cur.names.indexOf(p.f); if (q < 0) throw Error('Unknown field: ' + p.f + '.'); const it = cur.items.slice(); it[q] = put(it[q], rest, rhs); return copy(cur, it); }
      const c = cur === undefined || (cur.d && !cur.ct && !cur.d.length) ? { ct: 'struct', names: [], items: [], r: 1, c: 1, d: [NaN] } : cur; if (!isSt(c)) throw Error('Field assignment needs a struct or a typed list.');
      const q = c.names.indexOf(p.f), o = copy(c, c.items.slice()); o.names = c.names.slice(); const v = put(q < 0 ? undefined : c.items[q], rest, rhs); if (q < 0) { o.names.push(p.f); o.items.push(v); } else o.items[q] = v; return o;
    }
    if (rest.length && isPL(cur)) { const n = one(p.i, cur); if (!(n >= 1)) throw Error('Invalid index.'); const it = cur.items.slice(); while (it.length < n - 1) it.push(M(0, 0, [])); it[n - 1] = put(it[n - 1], rest, rhs); return copy(cur, it); }
    const had = scope.has(T) ? scope.get(T) : undefined; /* the innermost assignment (or one through a struct array) uses the usual rules */
    try { if (cur !== undefined) scope.set(T, cur); else scope.delete(T); scope.set(R, rhs); if (typeof OWN !== 'undefined') OWN.delete(cur); const tail = rest.map(x => (x.f !== undefined ? '.' + x.f : '(' + x.i + ')')).join(''); rs0(T + '(' + p.i + ')' + tail + ' = ' + R, true); return scope.get(T); } finally { if (had !== undefined) scope.set(T, had); else scope.delete(T); scope.delete(R); }
  }
  runStatement = function (s, sup) {
    const m = lead.exec(s); if (m && s.indexOf('=') > 0) { const root = scope.get(m[1]); if (root && root.ct) { const p = window.nlParsePath(s.trim()); if (p && p.path.length > 1 && touches(root, p.path)) {
      const kill = /^null\s*\(\s*\)$/.test(p.rhs); let v; if (kill) { const last = p.path[p.path.length - 1]; if (last.i === undefined) throw Error('null() removes an element of a list.'); const own = p.path.slice(0, -1); let cur = root; own.forEach(q => { cur = q.f !== undefined ? cur.items[cur.names.indexOf(q.f)] : cur.items[one(q.i, cur) - 1]; }); const it = cur.items.slice(), n = one(last.i, cur); if (n >= 1 && n <= it.length) it.splice(n - 1, 1); v = put(root, own, copy(cur, it)); }
      else { let rhs = evaluate(p.rhs); if (rhs === null) throw Error('The right-hand side has no value.'); if (typeof rhs === 'object' && OWN.has(rhs)) OWN.delete(rhs); v = put(root, p.path, rhs); }
      setVar(p.root, v); if (!sup) Hooks.emit(fmtVal(p.root, v)); return; } } }
    return rs0(s, sup);
  };
  window.nlTL = { is: isT, plainList: isPL };
  [['s=list(1,tlist(["Bk","a","g"],1,tlist(["gr","orig"],[0 0]))); s(2).g.orig=[3 4]; s(2).g.orig(2)=9; disp(s(2).g.orig, typeof(s(2)), typeof(s(2).g))', '3. 9.\n "Bk"\n "gr"'],
   ['m=tlist(["dg","objs","p"],list(),struct("t",1)); m.objs($+1)=5; m.objs($+1)=tlist(["Bk","a"],["x";"y"]); m.objs(2).a(2)="z"; m.p.t=7; disp(length(m.objs), m.objs(2).a\', m.p.t, typeof(m))', '2.\n "x" "z"\n 7.\n "dg"'],
   ['m=tlist(["dg","objs"],list(1,2,3)); m.objs(2)=null(); disp(length(m.objs), m.objs(2)); try, m.objs(1).zz=3; catch, disp("no"); end; a=m; a.objs(1)=8; disp(m.objs(1))', '2.\n 3.\n "no"\n 1.']
  ].forEach(t => nlTest('~typed-paths', t[0], t[1]));
})();
