/* x("name") reads and x("name")=v writes a field of a struct, tlist or mlist */
(function () {
  const names = v => v && v.ct !== undefined && !v.sm ? (v.names && v.names.length ? v.names : v.items && v.items[0] && (v.items[0].sm || isStr(v.items[0])) ? (v.items[0].sm ? v.items[0].items.map(x => x.str) : [v.items[0].str]) : null) : null;
  const ix = indexM; indexM = function (m, args) {
    if (args.length === 1 && isStr(args[0])) { const n = names(m), k = n ? n.indexOf(args[0].str) : -1; if (n && k >= 0 && m.items[k] !== undefined) return m.items[k]; if (n) throw Error('Undefined field: ' + args[0].str); }
    return ix(m, args);
  };
  const rs = runStatement; runStatement = function (s, sup) {
    const m = /^\s*([A-Za-z_]\w*)\s*\(\s*(["'])([A-Za-z_]\w*)\2\s*\)((?:\([^=]*\))?\s*=(?!=)[\s\S]+)$/.exec(s); if (m && names(scope.get(m[1]))) return rs(m[1] + '.' + m[3] + m[4], sup);
    /* the field name may be computed: p(name)=v, p(h(k+1))=v */
    const q = /^\s*([A-Za-z_]\w*)\s*\(/.exec(s), b = q && scope.get(q[1]);
    if (b && b.ct !== undefined && !b.sm && names(b)) {
      let d = 0, e = q[0].length - 1, str = null; for (; e < s.length; e++) { const c = s[e]; if (str) { if (c === str) str = null; } else if (c === '"') str = c; else if (c === '(') d++; else if (c === ')' && --d === 0) break; }
      const r = s.slice(e + 1), a = s.slice(q[0].length, e); if (/^(?:\([^=]*\))?\s*=(?!=)/.test(r) && /^[A-Za-z_"]/.test(a) && !/\$/.test(a)) { let v = null; try { v = evaluate(a); } catch (x) { v = null; } if (v && isStr(v) && !v.sm && /^[A-Za-z_]\w*$/.test(v.str)) return rs(q[1] + '.' + v.str + r, sup); }
    }
    return rs(s, sup);
  };
  [['x=struct("a",1); disp(x("a"))', '1.'], ['x=tlist(["ar","a","b"],1,2); x("a")=7; disp(x("a")+x.b)', '9.'], ['x=struct("a",[1 2 3]); x("a")(2)=9; disp(x.a)', '1.   9.   3.'], ['x=struct("a",1); h=["a" "b"]; x(h(2))=4; n="a"; x(n)=6; disp(x.b+x.a)', '10.'], ['x=struct("a",1); x("zz")', 'Undefined field']].forEach(r => nlTest('string-index', r[0], r[1]));
})();
