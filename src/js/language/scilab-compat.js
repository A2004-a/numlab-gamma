/* Scilab semantics that differ from MATLAB: sizes, cumulative sums, function values, struct arrays, list growth, printf with matrices. */
(function () {
  const plain = v => !!v && v.d !== undefined && !isStr(v) && !v.fn && v.ct === undefined && !v.sm && !v.pl && !v.ss;
  const isList = v => !!v && v.ct === 'list', /* handles, controls and XML nodes also use ct 'struct' but carry extra keys */
    isStruct = v => !!v && v.ct === 'struct' && Object.keys(v).length === 6;
  const EMPTY = () => M(0, 0, []);
  const mk = (ct, items, names) => ({ ct, items, names: names || null, r: 1, c: 1, d: [NaN] });
  /* a struct array is a list of structs that carries the flag sa */
  const structArray = (items, sd) => { const o = mk('list', items); o.sa = true; if (sd && (sd[0] !== 1 || sd.length > 2)) o.sd = sd.slice(); return o; };
  const sdOf = x => x.sd || [1, x.items.length]; window.nlSA = { make: structArray, dims: sdOf, blank: () => mk('struct', [], []) };

  /* ---- ones(A), zeros(A), rand(A), eye(A): one matrix argument means "the size of A" ---- */
  ['ones', 'zeros', 'rand', 'eye'].forEach(n => {
    const o = F[n];
    F[n] = a => {
      const x = a[0];
      if (a.length === 1 && x && x.d && !isStr(x) && !x.fn && x.ct === undefined && x.d.length !== 1) return x.dims && n !== 'eye' ? o(x.dims.map(S)) : x.d.length ? o([S(x.r), S(x.c)]) : EMPTY();
      if (a.length === 1 && x && plain(x) && x.d[0] === x.d[0] && (x.im || !Number.isInteger(x.d[0]) || x.d[0] < 0)) return o([S(1), S(1)]);
      if (n === 'eye' && a.length === 0) return S(1);
      return o(a);
    };
  });

  /* ---- a string is one element ---- */
  const size0 = F.size, fmSize0 = FM.size;
  F.size = a => {
    const x = a[0];
    if (isStr(x)) return a.length > 1 ? S(1) : M(1, 2, [1, 1]);
    if (x && x.sa) { const d = sdOf(x); return a.length > 1 ? (isStr(a[1]) ? S(a[1].str === '*' ? x.items.length : a[1].str === 'c' ? d[1] : d[0]) : M(a[1].r, a[1].c, a[1].d.map(k => d[k - 1] === undefined ? 1 : d[k - 1]))) : M(1, d.length, d.slice()); }
    return size0(a);
  };
  FM.size = (a, n) => isStr(a[0]) ? [S(1), S(1)] : a[0] && a[0].sa ? (d => Array.from({ length: Math.max(2, n || 2) }, (_, i) => S(i === Math.max(2, n || 2) - 1 ? d.slice(i).reduce((p, q) => p * q, 1) : d[i] === undefined ? 1 : d[i])))(sdOf(a[0])) : fmSize0(a, n);

  /* ---- cumsum / cumprod of a matrix run through all elements in column order ---- */
  [['cumsum', (x, y) => x + y], ['cumprod', (x, y) => x * y]].forEach(([n, f]) => {
    const o = F[n];
    F[n] = a => {
      const m = a[0];
      if (plain(m) && !m.im && !m.it && !m.dims && !m.sp && m.r > 1 && m.c > 1 && (a.length === 1 || (isStr(a[1]) && a[1].str === '*'))) {
        const d = new Array(m.d.length); let acc;
        for (let j = 0; j < m.c; j++) for (let i = 0; i < m.r; i++) { const k = i * m.c + j; acc = i + j === 0 ? m.d[k] : f(acc, m.d[k]); d[k] = acc; }
        return M(m.r, m.c, d);
      }
      return o(a[1] && isStr(a[1]) && a[1].str === '*' ? [m] : a);
    };
  });

  /* ---- [m, k] = max(A): k = [row, column] for a matrix ---- */
  ['max', 'min'].forEach(n => {
    const o = FM[n]; if (!o) return;
    FM[n] = (a, nout) => {
      const m = a[0];
      if (a.length === 1 && plain(m) && !m.im && !m.dims && m.r > 1 && m.c > 1) {
        let bi = -1, bj = -1, bv = NaN;
        for (let j = 0; j < m.c; j++) for (let i = 0; i < m.r; i++) { const v = m.d[i * m.c + j]; if (v === v && (bi < 0 || (n === 'max' ? v > bv : v < bv))) { bv = v; bi = i; bj = j; } }
        const r = S(bv); if (m.it) r.it = m.it;
        return [r, M(1, 2, [bi + 1, bj + 1])];
      }
      return o(a, nout);
    };
  });

  /* ---- string(%t) is "T" ---- */
  const string0 = F.string;
  F.string = a => a[0] && a[0].b && a[0].d.length === 1 ? STR(a[0].d[0] ? 'T' : 'F') : string0(a);

  /* ---- modulo and pmodulo keep integer types ---- */
  ['modulo', 'pmodulo'].forEach(n => { const o = F[n]; F[n] = a => { const t = a[0] && a[0].it || a[1] && a[1].it, r = o(a); return t && !r.it ? callBuiltin(t, [r]) : r; }; });
  /* ---- max([]) and min([]) are [] ---- */
  ['max', 'min'].forEach(n => { const o = F[n]; F[n] = a => a.length === 1 && plain(a[0]) && !a[0].d.length ? EMPTY() : o(a); });

  /* ---- type codes and names of values ---- */
  const type0 = F.type, typeof0 = F.typeof;
  const builtinFn = v => v && v.fn && v.name && !v.params && !funcs.has(v.name) && F[v.name];
  F.type = a => {
    const v = a[0]; if (!v) return type0(a);
    if (v.fn) return S(builtinFn(v) ? 130 : 13);
    if (v.sa || isStruct(v)) return S(17);
    if (isList(v)) return S(15);
    if (v.pl) return S(v.dn && v.dn.length > 1 ? 17 : 2);
    if (v.sp) return S(v.b ? 6 : 5);
    if (v.ss) return S(17);
    return type0(a);
  };
  F.typeof = a => a[0] && a[0].sa ? STR('st') : builtinFn(a[0]) ? STR('fptr') : typeof0(a);
  ['typeof', 'type', 'isfunction', 'cellfun', 'arrayfun', 'list'].forEach(n => FNARG.add(n));
  if (F.fieldnames) { const fn0 = F.fieldnames; F.fieldnames = a => fn0(a[0] && a[0].sa && a[0].items.length ? [a[0].items[0]] : a); }
  if (F.isstruct) { const is0 = F.isstruct; F.isstruct = a => a[0] && a[0].sa ? BOOL(1) : is0(a); }
  if (F.isfield) { const if0 = F.isfield; F.isfield = a => if0(a[0] && a[0].sa && a[0].items.length ? [a[0].items[0], a[1]] : a); }

  /* ---- printf family: row k of every matrix argument feeds pass k over the format ---- */
  const rowsOf = args => {
    const mats = args.map(x => x && x.sm ? { r: x.r, c: x.c, at: k => x.items[k] } : plain(x) && !x.im ? { r: x.r, c: x.c, at: k => { const v = x.b ? BOOL(x.d[k]) : S(x.d[k]); if (x.it) v.it = x.it; return v; } } : { r: 1, c: 1, at: () => x });
    const n = Math.max(1, ...mats.map(m => m.r)), out = [];
    for (let i = 0; i < n; i++) { const row = []; mats.forEach(m => { const k = m.r === 1 ? 0 : i; if (k < m.r) for (let j = 0; j < m.c; j++) row.push(m.at(k * m.c + j)); }); out.push(row); }
    return out;
  };
  window.nlRows = rowsOf;
  const many = a => a.slice(1).some(x => x && ((x.sm && x.r > 1) || (plain(x) && x.r > 1)));
  ['printf', 'mprintf'].forEach(n => { const o = F[n]; F[n] = a => { if (!a.length || !isStr(a[0]) || !(many(a) || a.slice(1).some(x => x && x.sm))) return o(a); Hooks.write(rowsOf(a.slice(1)).map(r => sprintfJS(a[0].str, r)).join('')); return null; }; });
  ['sprintf', 'msprintf'].forEach(n => {
    const o = F[n];
    F[n] = a => {
      if (!a.length || !isStr(a[0]) || !many(a)) return o(a);
      const t = rowsOf(a.slice(1)).map(r => sprintfJS(a[0].str, r)).join('').replace(/\n$/, '').split('\n');
      return t.length === 1 ? STR(t[0]) : hvStr(t);
    };
  });
  const hvStr = t => vcat(t.map(STR));

  /* ---- struct arrays on display ---- */
  const saText = v => '  ' + sdOf(v).join('x') + ' struct array' + (v.items[0] && v.items[0].names && v.items[0].names.length ? ' with fields:\n' + v.items[0].names.map(n => '    ' + n).join('\n') : '');
  const fmt0 = fmtVal; fmtVal = function (n, v) { return v && v.sa ? ' ' + n + '  =\n\n' + saText(v) + '\n' : fmt0(n, v); };
  const disp0 = dispStr; dispStr = function (v) { return v && v.sa ? saText(v) : disp0(v); };

  /* s(2).a, l(1).name(3): rewrite to field access on the indexed element.  s.a on a struct array gives the list of its fields. */
  const gf0 = F.__gf;
  F.__gf = a => a[0] && a[0].sa ? mk('list', a[0].items.map(x => gf0([x, a[1]]))) : gf0(a);
  const quoteAt = (s, i) => s[i] === '"' || (s[i] === "'" && !(i > 0 && /[\w)\]'.]/.test(s[i - 1])));
  function fieldRw(src) {
    if (!/\)\s*\.[A-Za-z_]/.test(src)) return src;
    for (let guard = 0; guard < 60; guard++) {
      let q = null, j = -1; const open = [];
      let from = -1;
      for (let i = 0; i < src.length - 2; i++) {
        const ch = src[i];
        if (q) { if (ch === q) { if (src[i + 1] === q) i++; else q = null; } continue; }
        if (quoteAt(src, i)) { q = ch; continue; }
        if (ch === '(') open.push(i);
        else if (ch === ')') { from = open.pop(); if (src[i + 1] === '.' && /[A-Za-z_]/.test(src[i + 2]) && from !== undefined) {
          let b = from; while (b > 0 && /[\w%.]/.test(src[b - 1])) b--;
          if (!/^[A-Za-z_%][\w.]*$/.test(src.slice(b, from))) { b = from; while (b > 0 && /[\w%]/.test(src[b - 1])) b--; }
          const id = src.slice(b, from), v = scope.get(id.split('.')[0]); /* also s.a(3).b */
          if (!id) while (b > 0 && src[b - 1] === ')') { let d = 0, k = b - 1; for (; k >= 0; k--) { if (src[k] === ')') d++; else if (src[k] === '(' && !--d) break; } if (k < 0) break; b = k; while (b > 0 && /[\w%]/.test(src[b - 1])) b--; }
          const w = /^[A-Za-z_%]\w*/.exec(src.slice(b, from)); /* f(x).field, (expression).field, f(x)(2).field */
          if (id === '__gf' || id === '__ix' || (w ? !scope.has(w[0]) && (F[w[0]] || FM[w[0]] || funcs.has(w[0])) && !/^(gc[adfeo]|gce|get|findobj|figure|newaxes|scf|uicontrol|uimenu|__x\w)$/.test(w[0]) : !id) || (v && (isList(v) || isStruct(v) || v.ty))) { j = i; from = b; break; }
        } }
      }
      if (j < 0) return src;
      const m = src.slice(j + 1).match(/^\.([A-Za-z_]\w*)/);
      src = src.slice(0, from) + '__gf(' + src.slice(from, j + 1) + ',"' + m[1] + '")' + src.slice(j + 1 + m[0].length);
    }
    return src;
  }
  const ev0 = evaluate; evaluate = function (s, c) { return ev0(typeof s === 'string' ? fieldRw(s) : s, c); };
  const ix0 = indexM; indexM = function (m, args) {
    if (m && m.sa && args.length > 1) {
      const d = sdOf(m), L = args.map((q, k) => q === 'all' ? Array.from({ length: d[k] || 1 }, (_, i) => i + 1) : Array.from(q.b ? q.d.map((v, i) => v ? i + 1 : 0).filter(Boolean) : q.d)); L.forEach((l, k) => { if (l.some(v => v < 1 || v > (d[k] || 1))) throw Error('Invalid index.'); });
      let P = [0], st = 1; L.forEach((l, k) => { P = l.flatMap(v => P.map(p => p + (v - 1) * st)); st *= d[k] || 1; }); return P.length === 1 ? m.items[P[0]] : structArray(P.map(p => m.items[p]), L.map(l => l.length));
    }
    return ix0(m, args);
  };

  /* ---- assignment through any mix of fields and indices: a.b(3)=1, s(2).x=5, s(1).p.q(2)=7 ---- */
  function parsePath(s) {
    const m0 = s.match(/^[A-Za-z_]\w*/); if (!m0) return null;
    let i = m0[0].length; const path = [];
    for (;;) {
      while (s[i] === ' ') i++;
      if (s[i] === '.') { const m = s.slice(i + 1).match(/^[A-Za-z_]\w*/); if (!m) return null; path.push({ f: m[0] }); i += 1 + m[0].length; }
      else if (s[i] === '(') {
        let d = 0, q = null, j = i;
        for (; j < s.length; j++) { const ch = s[j]; if (q) { if (ch === q) q = null; continue; } if (quoteAt(s, j)) { q = ch; continue; } if (ch === '(' || ch === '[') d++; else if (ch === ')' || ch === ']') { d--; if (!d) break; } }
        if (j >= s.length) return null;
        path.push({ i: s.slice(i + 1, j) }); i = j + 1;
      } else break;
    }
    if (s[i] !== '=' || s[i + 1] === '=') return null;
    return { root: m0[0], path, rhs: s.slice(i + 1).trim() };
  }
  window.nlParsePath = parsePath;
  const setField = (c, n, v) => { const o = mk('struct', c.items.slice(), c.names.slice()), k = o.names.indexOf(n); if (k < 0) { o.names.push(n); o.items.push(v); } else o.items[k] = v; return o; };
  const isVoid = v => v === undefined || (plain(v) && v.d.length === 0 && Object.keys(v).length === 3);
  function put(cur, path, rhs, rs) {
    if (!path.length) return rhs;
    const [p, ...rest] = path;
    if (p.f !== undefined) {
      const c = isVoid(cur) ? mk('struct', [], []) : cur;
      if (!isStruct(c)) throw Error(c.sa ? 'Give an index to set a field of a struct array: s(k).' + p.f : 'Field assignment needs a struct.');
      const k = c.names.indexOf(p.f);
      return setField(c, p.f, put(k < 0 ? undefined : c.items[k], rest, rhs, rs));
    }
    if (rest.length || (cur && cur.sa) || (isStruct(cur) && isStruct(rhs))) {
      let list = isVoid(cur) ? [] : isStruct(cur) ? (cur.names.length ? [cur] : []) : isList(cur) ? cur.items.slice() : null;
      if (!list) throw Error('This value cannot be indexed and then given a field.');
      const parts = splitTop(p.i, ',').map(x => x[0]);
      let sd = null; if (parts.length > 1 && !(isList(cur) && !cur.sa)) {
        const old = cur && cur.sa ? sdOf(cur) : list.length ? [1, 1] : [0, 0], ix = parts.map((q, k) => { const v = evaluate(q, { m: { d: list, r: old[0], c: old[1] || 1, dims: old }, k, n: parts.length }); return v && !isStr(v) && v.d.length === 1 ? v.d[0] : NaN; });
        if (ix.some(v => !Number.isInteger(v) || v < 1)) throw Error('Invalid index.'); sd = Array.from({ length: Math.max(ix.length, old.length) }, (_, k) => Math.max(ix[k] || 1, k < old.length ? old[k] : 1)); while (sd.length > 2 && sd[sd.length - 1] === 1) sd.pop();
        const pos = (t, dm) => t.reduce((s, v, k) => [s[0] + v * s[1], s[1] * (dm[k] || 1)], [0, 1])[0], grown = []; list.forEach((x, k) => { let r = k; const t = old.map(q => { const v = r % (q || 1); r = Math.floor(r / (q || 1)); return v; }); grown[pos(t, sd)] = x; }); list = grown;
        parts.splice(0, parts.length, String(pos(ix.map(v => v - 1), sd) + 1));
        const tot = sd.reduce((p, q) => p * q, 1), seed = grown.find(isStruct); for (let k = 0; k < tot; k++) if (!list[k]) list[k] = mk('struct', seed ? seed.names.map(EMPTY) : [], seed ? seed.names.slice() : []);
      }
      const iv = evaluate(parts[parts.length - 1], { m: { d: list, r: 1, c: list.length }, k: 0, n: 1 });
      const n = iv && !isStr(iv) && iv.d.length === 1 ? iv.d[0] : NaN;
      if (!Number.isInteger(n) || n < 1 || (parts.length > 1 && evaluate(parts[0]).d[0] !== 1)) throw Error('Invalid index.');
      const plainList = isList(cur) && !cur.sa, blank = () => { const t = list.find(isStruct); return plainList ? EMPTY() : mk('struct', t ? t.names.map(EMPTY) : [], t ? t.names.slice() : []); };
      while (list.length < n) list.push(blank());
      list[n - 1] = put(list[n - 1], rest, rhs, rs);
      if (plainList) return mk('list', list);
      const names = [...new Set(list.flatMap(x => x.names || []))];
      list.forEach((x, k) => { if (isStruct(x) && names.some(nm => !x.names.includes(nm))) list[k] = mk('struct', names.map(nm => { const q = x.names.indexOf(nm); return q < 0 ? EMPTY() : x.items[q]; }), names.slice()); });
      return list.length === 1 ? list[0] : structArray(list, sd || (cur && cur.sa && cur.items.length === list.length ? sdOf(cur) : cur && cur.sa && sdOf(cur)[1] === 1 && sdOf(cur)[0] > 1 ? [list.length, 1] : null));
    }
    const T = '__nl_tmp', R = '__nl_rhs';
    try { if (cur !== undefined) scope.set(T, cur); scope.set(R, rhs); OWN.delete(cur); rs(T + '(' + p.i + ') = ' + R, true); return scope.get(T); } finally { scope.delete(T); scope.delete(R); }
  }

  /* L(1) = sin stores the function itself */
  const fnValue = id => {
    if (!/^[A-Za-z_]\w*$/.test(id) || scope.has(id) || CONSTS[id]) return null;
    const v = { r: 1, c: 1, d: [NaN], fn: true, name: id };
    if (funcs.has(id)) return funcs.get(id).params.length ? v : null;
    if (!F[id]) return null;
    try { return F[id]([]); } catch (e) { return v; }
  };
  const rs0 = runStatement;
  runStatement = function (s, sup) {
    const t = s.trim(), eq = t.indexOf('=');
    if (eq > 0) {
      let m;
      /* f = sin, g = myfunction: the function itself is the value */
      if ((m = /^([A-Za-z_]\w*)\s*=\s*([A-Za-z_]\w*)$/.exec(t)) && !scope.has(m[2])) {
        const id = m[2], asValue = () => { const v = { r: 1, c: 1, d: [NaN], fn: true, name: id }; setVar(m[1], v); if (!sup) Hooks.emit(fmtVal(m[1], v)); };
        if (funcs.has(id) && funcs.get(id).params.length) return asValue();
        if (F[id] && !funcs.has(id) && !CONSTS[id]) { try { return rs0(s, sup); } catch (e) { if (e instanceof Error && /Wrong number of input arg/i.test(e.message)) return asValue(); throw e; } }
      }
      const lhs = t.slice(0, eq);
      if (lhs.indexOf('(') > 0 && lhs[0] !== '[') {
        /* l(k) = null() removes an element; l(k) = x past the end grows the list */
        if ((m = /^([A-Za-z_]\w*)\s*\((.*)\)\s*=\s*([\s\S]+)$/.exec(t)) && isList(scope.get(m[1])) && !scope.get(m[1]).sa && matchIdx(t)) {
          const q = matchIdx(t), L = scope.get(m[1]), iv = evaluate(q[2], { m: { d: L.items, r: 1, c: L.items.length }, k: 0, n: 1 });
          const n = iv && iv.d && iv.d.length === 1 && !isStr(iv) ? iv.d[0] : NaN;
          if (Number.isInteger(n) && n >= 0) {
            const items = L.items.slice(), kill = /^null\s*\(\s*\)$/.test(q[3].trim());
            if (kill) { if (n >= 1 && n <= items.length) items.splice(n - 1, 1); }
            else { let rhs = fnValue(q[3].trim()) || evaluate(q[3]); if (rhs === null) rhs = nlNoVal(q[3]); if (n === 0) items.unshift(rhs); else { while (items.length < n) items.push(EMPTY()); items[n - 1] = rhs; } }
            const nv = mk('list', items); setVar(m[1], nv); if (!sup) Hooks.emit(fmtVal(m[1], nv)); return;
          }
        }
        const root = scope.get((/^[A-Za-z_]\w*/.exec(t) || [])[0]);
        if ((lhs.indexOf('.') > 0 && /\)\s*\.[A-Za-z_]|\.[A-Za-z_]\w*\s*\(/.test(lhs) && ((root === undefined && !F[(/^\w+/.exec(t) || [''])[0]]) || isList(root) || isStruct(root) || (root !== undefined && isVoid(root)))) || (root && (root.sa || isStruct(root)))) {
          const p = parsePath(t);
          if (p && p.path.length && p.path.some(x => x.i !== undefined)) {
            let rhs = evaluate(p.rhs); if (rhs === null) rhs = nlNoVal(p.rhs);
            const nv = put(root, p.path, rhs, rs0); setVar(p.root, nv); if (!sup) Hooks.emit(fmtVal(p.root, nv)); return;
          }
        }
      }
    } else if (/^[A-Za-z_]\w*$/.test(t) && !scope.has(t) && funcs.has(t) && funcs.get(t).params.length) {
      const f = funcs.get(t); if (!sup) Hooks.emit(' ' + t + '  =\n\n[' + f.outs.join(',') + ']=' + t + '(' + f.params.join(',') + ')\n'); return;
    }
    return rs0(s, sup);
  };

  [['disp(2^3^2)', '512'], ['disp(2^-1^2)', '0.5'], ['x=2; y=x^x^3; disp(y)', '256'], ['disp(modulo(-7,3))', '-1'], ['disp(pmodulo(-7,3))', '2'], ['disp(pmodulo(10,-6))', '4'], ['a=-7; b=modulo(a,3); disp(b)', '-1'],
    ['disp(size(ones([1 2;3 4])))', '2.   2.'], ['disp(size(zeros(1:5)))', '1.   5.'], ['disp(size("hello"))', '1.   1.'],
    ['disp(cumsum([1 2;3 4]))', '4.   10.'], ['disp(cumsum([1 2;3 4],"r"))', '4.   6.'], ['disp(cumprod([1 2;3 4]))', '3.   24.'], ['[m,k]=max([1 5;7 2]); disp(k)', '2.   1.'],
    ['disp(string(%t))', '"T"'], ['printf("%d %d\\n",[1 2;3 4])', '1 2\n3 4\n'], ['x=msprintf("%d %d\\n",[1 2;3 4]); disp(size(x))', '2.   1.'], ['mprintf("%s\\n",["a";"b"])', 'a\nb\n'], ['mprintf("%s=%d\\n",["a";"b"],[1;2])', 'a=1\nb=2\n'],
    ['clear a; a.b(3)=5; disp(a.b\')', '0.   0.   5.'], ['s(3).a=2; disp(size(s)); disp(s(3).a)', '2.'], ['s(1).p.q(2)=7; disp(s.p.q(2))', '7.'], ['s(1).n="x"; s(2).n="yy"; disp(length(s(2).n))', '2.'], ['s(2).a=[4 5]; disp(s(2).a(2)+1)', '6.'], ['s(2).a=1; disp(typeof(s))', 'st'],
    ['l=list(1,2); l(4)=7; disp(size(l))', '4.'], ['l=list(1,2,3); l(2)=null(); disp(l(2))', '3.'], ['for x=list(1,"a",%t), disp(typeof(x)), end', 'boolean'],
    ['f=sin; disp(f(0))', '0.'], ['function y=g(x), y=x+1, endfunction; h=g; disp(h(2))', '3.'], ['function r=ap(f,x), r=f(x), endfunction; disp(ap(cos,0))', '1.'], ['function r=cnt(a,b,c), r=argn(2), endfunction; disp(cnt(1,2))', '2.'], ['disp(typeof(sin))', 'fptr'], ['disp(type(%s))', '2.'], ['disp(type(list()))', '15.']
    , ['function y=q(x), y=x^2, z=3, endfunction; w=q(2);', ''], ['function y=q(x), z=77, y=x, endfunction; w=q(2); disp(w)', '2.'], ['x=1 /* note */ + 2; disp(x)', '3.'], ['disp(typeof(modulo(int8(-7),int8(3))))', 'int8'], ['try, error(123,"bad"); catch, [m,n]=lasterror(); disp(m); disp(n); end', '"bad"'], ['disp(size(max([])))', '0.   0.']
  ].forEach(r => nlTest('scilab-compat', r[0], r[1]));
})();
