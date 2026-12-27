/* classdef: classes with properties, methods, enumerations, inheritance, static members and access rights.
   An object is a value {ct:'struct', ty:class, ob:{cn, v:Map, ...}}: copies of the value share the same ob, so objects are references, as in Scilab. */
(function () {
  const DEF = new Map(), CTX = new WeakMap(), live = new Set();
  let RES = new Map(), pend = null, NOUT = 1;
  const clean = s => s.trim().toLowerCase(), isO = v => !!v && v.ob !== undefined, isK = v => !!v && v.cdf !== undefined, box = v => !!v && v.items !== undefined && Array.isArray(v.items) && !isO(v);
  const hasOb = (v, d = 0) => { if (!v || typeof v !== 'object') return false; if (isO(v) || isK(v)) return true; if (!box(v) || v.sm || d > 5) return false; for (let i = 0; i < v.items.length && i < 2000; i++) if (hasOb(v.items[i], d + 1)) return true; return false; };
  const quoteAt = (s, i) => s[i] === '"' || (s[i] === "'" && !(i > 0 && /[\w)\]}'.]/.test(s[i - 1])));
  const strEnd = (s, i) => { const q = s[i]; for (i++; i < s.length; i++) if (s[i] === q) { if (s[i + 1] === q) i++; else return i + 1; } return s.length; };
  const close = (s, i) => { let d = 0; for (let j = i; j < s.length; j++) { if (quoteAt(s, j)) { j = strEnd(s, j) - 1; continue; } if ('([{'.includes(s[j])) d++; else if (')]}'.includes(s[j]) && !--d) return j; } return -1; };

  /* ---- reading a class in a program text ---- */
  const OPEN = /^(for|while|if|select|switch|try|function|classdef)$/;
  function* words(s, i) { /* words out of texts, comments and brackets; f: first of its instruction */
    let d = 0, first = true;
    while (i < s.length) {
      const c = s[i];
      if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
      if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i + 2); i = e < 0 ? s.length : e + 2; continue; }
      if (quoteAt(s, i)) { const e = s.indexOf('\n', i), z = strEnd(s, i); i = e >= 0 && z > e ? e : z; first = false; continue; }
      if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--;
      if (c === '\n' && d <= 0) d = 0;
      if (/[A-Za-z_%]/.test(c)) { const w = /^[A-Za-z_%][\w]*/.exec(s.slice(i, i + 80))[0]; if (!d && s[i - 1] !== '.') yield { w, i, e: i + w.length, f: first }; i += w.length; first = false; continue; }
      if (c === '\n' || c === ';' || (c === ',' && !d)) first = true; else if (!/\s/.test(c)) first = false;
      i++;
    }
  }
  function blockEnd(s, i) { /* end of the block that starts at i */
    let d = 0, fn = false;
    for (const t of words(s, i)) {
      if (OPEN.test(t.w)) { d++; if (t.w === 'function') fn = true; }
      else if (t.w === 'arguments' && t.f && d && /^\s*(\/\/|\n|;|,)/.test(s.slice(t.e, t.e + 40)) && fn) d++;
      else if ((t.w === 'end' || t.w === 'endfunction') && !--d) return t;
    }
    return null;
  }
  const lines = s => { const r = []; let cur = '', d = 0; for (let i = 0; i < s.length; i++) { const c = s[i]; if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; i--; continue; } if (c === '/' && s[i + 1] === '*') { const e = s.indexOf('*/', i); i = e < 0 ? s.length : e + 1; continue; } if (quoteAt(s, i)) { const e = strEnd(s, i); cur += s.slice(i, e); i = e - 1; continue; } if (c === '.' && /^\.\.+\s*(\/\/[^\n]*)?\n/.test(s.slice(i, i + 200))) { while (s[i] !== '\n') i++; continue; } if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; if (!d && (c === '\n' || c === ';' || c === ',')) { if (cur.trim()) r.push(cur.trim()); cur = ''; } else cur += c === '\n' ? ' ' : c; } if (cur.trim()) r.push(cur.trim()); return r; };
  const attrs = t => { const a = { st: false, ac: 'public' }; (t || '').split(',').map(clean).filter(Boolean).forEach(q => { if (q === 'static') a.st = true; else if (/^(public|protected|private)$/.test(q)) a.ac = q; else throw Error("classdef: Unknown attribute '" + q + "'."); }); return a; };
  function nodeOf(src, ln) { /* the function node of a method, without defining a function */
    const nm = /^function\s+(?:(?:\[[^\]]*\]|[\w%]+)\s*=\s*)?([A-Za-z_%]\w*)/.exec(src), get = Map.prototype.get, had = nm && Map.prototype.has.call(funcs, nm[1]), old = had && get.call(funcs, nm[1]), so = nm && window.nlSrc && nlSrc.get(nm[1]);
    if (!nm) throw Error('classdef: syntax error in a method definition.');
    try { execText('\n'.repeat(ln) + src); return { n: nm[1], node: Map.prototype.get.call(funcs, nm[1]) }; }
    finally { if (had) Map.prototype.set.call(funcs, nm[1], old); else funcs.delete(nm[1]); if (window.nlSrc) { if (so) nlSrc.set(nm[1], so); else nlSrc.delete(nm[1]); } }
  }
  function parse(s, line0) {
    const h = /^classdef\s+([A-Za-z_]\w*)\s*(?:<\s*([A-Za-z_]\w*(?:\s*&\s*[A-Za-z_]\w*)*))?/.exec(s); if (!h) throw Error("classdef: a class name is expected after 'classdef'.");
    const D = { n: h[1], up: h[2] ? h[2].split('&').map(x => x.trim()) : [], p: new Map(), m: new Map(), e: new Map(), sv: new Map(), ev: new Map() };
    let i = h[0].length;
    for (;;) {
      const t = words(s, i).next().value; if (!t) throw Error("classdef: missing 'end' for class '" + D.n + "'.");
      if (t.w === 'end') break;
      if (!/^(properties|methods|enumeration)$/.test(t.w)) throw Error("classdef: 'properties', 'methods' or 'enumeration' expected in class '" + D.n + "', '" + t.w + "' found.");
      const a = /^\s*\(([^)]*)\)/.exec(s.slice(t.e)), at = attrs(t.w !== 'enumeration' && a ? a[1] : ''); let j = t.w !== 'enumeration' && a ? t.e + a[0].length : t.e;
      if (t.w === 'methods') {
        for (;;) {
          const q = words(s, j).next().value; if (!q) throw Error("classdef: missing 'end' for 'methods'.");
          if (q.w === 'end') { i = q.e; break; }
          let k;
          if (q.w === 'function') { const z = blockEnd(s, q.i); if (!z) throw Error("classdef: missing 'end' for a method of '" + D.n + "'."); k = nodeOf(s.slice(q.i, z.e), line0 + s.slice(0, q.i).split('\n').length - 1); j = z.e; }
          else { const f = /^([A-Za-z_]\w*)\s*=\s*([A-Za-z_%]\w*)/.exec(s.slice(q.i)); if (!f) throw Error("classdef: a function is expected in the methods of '" + D.n + "'."); const g = funcs.get(f[2]); if (!g) throw Error("classdef: Undefined function '" + f[2] + "'."); k = { n: f[1], node: g }; j = q.i + f[0].length; }
          if (k.n === D.n && at.st) throw Error("'classdef': Constructor of '" + D.n + "' can not be static.");
          D.m.set(k.n, { ...at, own: D.n, n: k.n, node: { ...k.node, name: D.n + '.' + k.n, body: [{ t: 'stmt', text: '__cdthis()', sup: true, ln: k.node.ln }, ...k.node.body] } });
        }
      } else {
        let e = null; for (const q of words(s, j)) if (q.w === 'end') { e = q; break; }
        if (!e) throw Error("classdef: missing 'end' for '" + t.w + "'."); i = e.e;
        lines(s.slice(j, e.i)).forEach(l => {
          if (t.w === 'enumeration') { const m = /^([A-Za-z_]\w*)\s*(?:\(([\s\S]*)\))?$/.exec(l); if (!m) throw Error("classdef: Wrong enumeration '" + l + "'."); D.e.set(m[1], (m[2] || '').trim()); return; }
          const d = window.nlDecl(l); if (!d) throw Error("classdef: Wrong property '" + l + "'.");
          (d.val || []).forEach(q => { window.nlRule(D.n + '.' + d.n, q, d.n, ''); if (/\bthis\b/.test(q.replace(/"[^"]*"/g, ''))) throw Error(D.n + '.' + d.n + ': The validation of a property can not use the object.'); });
          D.p.set(d.n, { ...at, ...d, own: D.n });
        });
      }
    }
    return D;
  }
  const TODO = [];
  function cut(s) { /* the class texts become __cddef(k); the line numbers do not change */
    let o = '', i = 0;
    for (;;) {
      let t = null; for (const q of words(s, i)) if (q.w === 'classdef' && q.f) { t = q; break; }
      if (!t) return o + s.slice(i);
      const e = blockEnd2(s, t.i); if (!e) throw Error("syntax error: missing 'end' for 'classdef'");
      const src = s.slice(t.i, e.e); TODO.push({ src, ln: s.slice(0, t.i).split('\n').length - 1 });
      const nl = src.split('\n').length - 1; o += s.slice(i, t.i) + '__cddef(' + TODO.length + ')' + (/^[ \t]*[,;]/.test(s.slice(e.e)) || nl ? '' : ',') + '\n'.repeat(nl); i = e.e;
    }
  }
  function blockEnd2(s, i) { let d = 0, fn = 0; for (const t of words(s, i)) { if (OPEN.test(t.w)) { d++; if (t.w === 'function') fn = d; } else if (d === 1 && t.f && /^(properties|methods|enumeration)$/.test(t.w)) d++; else if (t.w === 'arguments' && t.f && fn && /^\s*(\/\/|\n|;|,)/.test(s.slice(t.e, t.e + 40))) d++; else if (t.w === 'end' || t.w === 'endfunction') { if (d === fn) fn = 0; if (!--d) return t; } } return null; }
  const HAS = /(^|[\n;,])\s*classdef\s/;
  const ex0 = execText; execText = function (s) { return ex0(typeof s === 'string' && HAS.test(s) ? cut(s) : s); };
  const bd0 = blockDepth; blockDepth = function (s) { if (!HAS.test(s)) return bd0(s); try { const k = TODO.length, r = bd0(cut(s)); TODO.length = k; return r; } catch (e) { return 1; } };
  F.__cddef = a => { const t = TODO[a[0].d[0] - 1], D = parse(t.src, t.ln); DEF.set(D.n, D); RES = new Map(); D.m.forEach((m, k) => { if (!m.st) lift(k); }); OV = operate; return null; };

  /* ---- classes ---- */
  function load(n, seen = []) {
    if (RES.has(n)) return RES.get(n);
    const D = DEF.get(n); if (!D) throw Error("'" + n + "' does not exist");
    if (seen.includes(n)) throw Error("Inheritance cycle detected for class '" + seen[0] + "'.");
    const C = { n, D, up: [], p: new Map(), m: new Map(), all: new Set([n]) };
    for (const u of D.up) { const U = load(u, seen.concat(n)); C.up.push(U); U.all.forEach(x => C.all.add(x)); U.p.forEach((v, k) => { if (!C.p.has(k)) C.p.set(k, v); }); U.m.forEach((v, k) => { if (k !== u && !C.m.has(k)) C.m.set(k, v); }); }
    D.p.forEach((v, k) => { C.p.delete(k); C.p.set(k, v); }); D.m.forEach((v, k) => C.m.set(k, v));
    RES.set(n, C);
    try { D.p.forEach(p => { if (p.st && !D.sv.has(p.n)) D.sv.set(p.n, initial(n, p)); }); } catch (e) { RES.delete(n); throw e; }
    return C;
  }
  const caller = () => { const c = CTX.get(scope); return c ? c.cls : null; };
  const may = (ac, own) => { if (ac === 'public') return true; const c = caller(); return c !== null && (c === own || ac === 'protected' && DEF.has(c) && load(c).all.has(own)); };
  const isa = (v, n) => (isO(v) ? load(v.ob.cn).all.has(n) : false);
  window.nlIsa = (v, n, f) => { if (DEF.has(n)) return isa(v, n); const t = toS(F.typeof([v])); if (t === n) return true; if (!/^(constant|polynomial|rational|state-space|function|fptr|list|tlist|mlist|cell|st|struct|sparse|boolean sparse|handle|table|timeseries|datetime|duration|calendarDuration|implicitlist|hypermat|library|ce)$/.test(n)) throw Error(f + ": Unknown conversion function '" + n + "'"); return n === 'struct' && t === 'st'; };
  const KIND = /^(double|bool|boolean|string|int|uint|u?int(8|16|32|64))$/, MT = () => M(0, 0, []), dimsOf = v => window.nlArg.sizeOf(v);
  function check(cn, p, v, conv) {
    const bad = m => Error(cn + ': Wrong ' + m);
    if (p.ty) {
      const t = toS(F.typeof([v])), ok = KIND.test(p.ty) ? t === ({ double: 'constant', bool: 'boolean', int: 'int32', uint: 'uint32' }[p.ty] || p.ty) : window.nlIsa(v, p.ty, cn + '.' + p.n);
      if (!ok) { const no = bad("type for property '" + p.n + "': " + p.ty + ' expected.'); if (!conv || !KIND.test(p.ty)) throw no; v = window.nlArg.conv(v, p.ty, cn + '.' + p.n); }
    }
    if (p.dims) {
      const D = p.dims.map(q => (q.trim() === ':' ? null : num(evaluate(q), 'classdef'))); if (D.length === 1) D.push(1);
      let [r, c] = dimsOf(v); const ok = () => (D[0] === null || r === D[0]) && (D[1] === null || c === D[1]);
      if (!ok() && conv && r * c === 1) { const n = D.map(x => (x === null ? 1 : x)); v = indexM(v, [M(n[0], 1, Array(n[0]).fill(1)), M(1, n[1], Array(n[1]).fill(1))]); [r, c] = dimsOf(v); }
      if (!ok()) throw bad("size of property '" + p.n + "': " + D.map((x, i) => (x === null ? 'mn'[i] : x)).join(' x ') + ' expected.');
    }
    if (p.val && p.val.length) {
      const sv = scope; scope = new FScope(globalScope); CTX.set(scope, { cls: p.own }); scope.set(p.n, v);
      try { p.val.forEach(q => window.nlValid(q, p.n, cn + '.' + p.n, k => cn + ': Wrong ' + k + " for property '" + p.n + "': ")); }
      finally { scope = sv; }
    }
    return v;
  }
  const initial = (cn, p) => { if (p.def === null || p.def === undefined) return MT(); const v = evaluate(p.def); if (v === null) throw Error(cn + "." + p.n + ': the default value has no value.'); return check(cn, p, v, true); };
  const make = ob => { const v = { ct: 'struct', ty: ob.cn, kind: 'object', r: 1, c: 1, d: [NaN] }; Object.defineProperties(v, { ob: { value: ob, enumerable: true }, names: { get: () => shown(ob).map(p => p.n) }, items: { get: () => shown(ob).map(p => (p.st ? DEF.get(p.own).sv.get(p.n) : ob.v.get(p.n) || MT())) } }); return v; };
  const shown = ob => [...load(ob.cn).p.values()].filter(p => may(p.ac, p.own));
  const nil = n => { throw Error("Unknown property or method: '" + n + "'"); }, shut = (n, own) => { throw Error("'" + n + "' is not accessible: it is a " + own.ac + " member of class '" + own.own + "'."); };
  const BUILT = { outline: o => STR(' (' + o.ob.cn + ' object)'), clone: o => { const w = make({ cn: o.ob.cn, v: new Map(o.ob.v) }); if (load(o.ob.cn).m.has('delete')) live.add(w.ob); return w; }, disp: o => { Hooks.emit(plainText(o) + '\n'); }, delete: () => undefined, eq: (o, a) => BOOL(isO(a) && a.ob === o.ob), ne: (o, a) => BOOL(!(isO(a) && a.ob === o.ob)) };
  function bind(cn, m, o) { return { fn: true, name: undefined, params: m.node ? m.node.params : [], body: cn + '.' + m.n, cap: new Map(), mb: { m, o } }; }
  function get(v, n) {
    if (isK(v)) {
      const C = load(v.cdf), en = C2 => { if (C2.D.e.has(n)) return C2; for (const u of C2.up) { const r = en(u); if (r) return r; } return null; }, E = en(C);
      if (E) { const D = E.D; if (!D.ev.has(n)) { const sv = scope; scope = new FScope(sv); CTX.set(scope, { cls: E.n }); try { const a = D.e.get(n) ? evaluate('list(' + D.e.get(n) + ')').items : []; D.ev.set(n, build(E.n, a, true)); } finally { scope = sv; } } return D.ev.get(n); }
      const p = C.p.get(n), m = C.m.get(n);
      if (p && p.st) { if (!may(p.ac, p.own)) shut(n, p); load(p.own); return DEF.get(p.own).sv.get(n); }
      if (m && m.st) { if (!may(m.ac, m.own)) shut(n, m); return bind(C.n, m, null); }
      if (p || m) throw Error("'" + n + "' is not a static member of class '" + C.n + "'."); return nil(n);
    }
    const C = load(v.ob.cn), p = C.p.get(n);
    if (p) { if (!may(p.ac, p.own)) shut(n, p); if (p.st) return DEF.get(p.own).sv.get(n); if (!v.ob.v.has(n)) v.ob.v.set(n, initial(C.n, p)); return v.ob.v.get(n); }
    const m = C.m.get(n); if (m) { if (!may(m.ac, m.own)) shut(n, m); return bind(C.n, m, m.st ? null : v); }
    if (BUILT[n]) return bind(C.n, { n, js: BUILT[n] }, v); return nil(n);
  }
  function set(v, n, x) {
    const C = load(isK(v) ? v.cdf : v.ob.cn), p = C.p.get(n);
    if (!p) return nil(n); if (!may(p.ac, p.own)) shut(n, p);
    if (isK(v) && !p.st) throw Error("'" + n + "' is not a static property of class '" + C.n + "'.");
    x = check(C.n, p, x, false); if (p.st) DEF.get(p.own).sv.set(n, x); else v.ob.v.set(n, x);
  }
  function invoke(m, o, args, nout) { /* runs a method with 'this' and the rights of its class */
    if (m.js) { const r = m.js(o, ...args); return r === undefined ? [] : [r]; }
    const k = m.node.name, G = Map.prototype, old = G.get.call(funcs, k), had = G.has.call(funcs, k);
    pend = { cls: m.own, o, ctor: m.ctor }; G.set.call(funcs, k, m.node);
    try { return callUser(k, args, nout); } catch (e) { throw e; } finally { pend = null; if (had) G.set.call(funcs, k, old); else funcs.delete(k); }
  }
  F.__cdthis = () => { const p = pend; pend = null; if (p) { CTX.set(scope, p); if (p.o) scope.set('this', p.o); } return null; };
  const callsUp = (nodes, n) => nodes.some(q => { const t = (q.text || '').trim(); if (new RegExp('^' + n + '\\s*(\\(|$)').test(t)) return true; return ['body', 'else', 'cbody'].some(k => Array.isArray(q[k]) && callsUp(q[k], n)) || (q.branches || q.cases || []).some(b => callsUp(b.body, n)); });
  function init(o, cn, args) { /* the constructor of class cn on the object o; those of the parents first, unless called by it */
    const C = load(cn), c = C.D.m.get(cn); if (o.ob.done.has(cn)) return; o.ob.done.add(cn);
    for (const U of C.up) if (!c || !callsUp(c.node.body, U.n)) { rights(U, cn); try { init(o, U.n, []); } catch (e) { if (e.cd) throw e; const z = Error(U.D.m.has(U.n) ? cn + ": implicit call of the constructor of '" + U.n + "' without argument failed, call it in the constructor.\n" + e.message : e.message); z.cd = true; throw z; } }
    if (c) invoke({ ...c, ctor: true }, o, args, 0); else if (args.length) throw Error(cn + ': Wrong number of input arguments: 0 expected.');
  }
  const rights = (C, from) => { const c = C.D.m.get(C.n); if (c && c.ac !== 'public' && !(c.ac === 'protected' && from && load(from).all.has(C.n)) && from !== C.n) { const e = Error("Constructor of '" + C.n + "' is not accessible."); e.cd = true; throw e; } };
  function build(cn, args, free) {
    const C = load(cn); if (!free) rights(C, caller());
    const o = make({ cn, v: new Map(), done: new Set() }); C.p.forEach(p => { if (!p.st) o.ob.v.set(p.n, initial(cn, p)); });
    init(o, cn, args); if (C.m.has('delete')) live.add(o.ob); return o;
  }
  F.__cdnew = a => build(a[0].str, a.slice(1)); F.__cdcls = a => { load(a[0].str); return { ct: 'struct', ty: 'classdef', kind: 'classdef', cdf: a[0].str, names: [], items: [], r: 1, c: 1, d: [NaN] }; };
  F.__cdget = a => (isO(a[0]) || isK(a[0]) ? get(a[0], a[1].str) : gf0(a)); const gf0 = F.__gf; F.__gf = a => (isO(a[0]) || isK(a[0]) ? get(a[0], a[1].str) : gf0(a));
  F.__cdx = a => { const n = NOUT; NOUT = 1; if (a[0].fn && a[0].mb) { const r = invoke(a[0].mb.m, a[0].mb.o, a.slice(1).map(x => (x === 'all' ? STR(':') : x)), n); F.__cdx.out = r; return r.length ? r[0] : null; } const v = F.__ix(a); F.__cdx.out = v === null ? [] : [v]; return v; };
  const cf0 = callFn; callFn = function (f, args) { if (f && f.mb) { const r = invoke(f.mb.m, f.mb.o, args.map(x => (x === 'all' ? STR(':') : x)), 1); return r.length ? r[0] : null; } return cf0(f, args); };
  ['__cddef', '__cdthis', '__cdnew', '__cdcls', '__cdget', '__cdx', '__gf'].forEach(n => { F[n].__w = 1; CPASS.add(n); });

  /* ---- a.b(c).d in the instructions ---- */
  const ID = /^[A-Za-z_%][\w]*/;
  function chain(s, i) { /* the chain that starts at i, when it uses a class or an object: {e: its new text, j: its end, call: ends with (...)} */
    const id = ID.exec(s.slice(i, i + 100))[0], has = scope.has(id), v = has ? scope.get(id) : undefined, isC = !has && DEF.has(id); let j = i + id.length; const g = [];
    if (!has && !isC && !funcs.has(id)) return null;
    for (;;) { if (s[j] === '(') { const k = close(s, j); if (k < 0) break; g.push({ a: s.slice(j + 1, k) }); j = k + 1; } else if (s[j] === '.' && /[A-Za-z_]/.test(s[j + 1] || '')) { const m = ID.exec(s.slice(j + 1, j + 100)); g.push({ f: m[0] }); j += 1 + m[0].length; } else break; }
    if (isC) { if (!g.length && /^\s*=(?!=)/.test(s.slice(j))) return null; if (!g.length) { const w = /^\s+(?=\()/.exec(s.slice(j)); if (w && !/[[{]/.test(s.slice(0, i))) { const k = close(s, j + w[0].length); if (k > 0) { g.push({ a: s.slice(j + w[0].length + 1, k) }); j = k + 1; } } } }
    else if (!g.some(x => x.f) || (has ? !hasOb(v) : !g[0].a && g[0].a !== '')) return null;
    let e = id, call = false;
    if (isC) { if (g.length && g[0].a !== undefined) e = '__cdnew("' + id + '"' + (g[0].a.trim() ? ',' + rw(g.shift().a) : (g.shift(), '')) + ')'; else e = '__cdcls("' + id + '")'; }
    else if (!has) e = id + '(' + rw(g.shift().a) + ')';
    for (const x of g) { if (x.f) { e = '__cdget(' + e + ',"' + x.f + '")'; call = false; } else { e = '__ix(' + e + (x.a.trim() ? ',' + rw(x.a) : '') + ')'; call = true; } }
    return { e, j, call, nw: isC && !g.length };
  }
  function rw(s) {
    let o = '', i = 0; const n = s.length;
    while (i < n) {
      const c = s[i];
      if (quoteAt(s, i)) { const e = strEnd(s, i); o += s.slice(i, e); i = e; continue; }
      if (/[0-9]/.test(c) || c === '.' && /[0-9]/.test(s[i + 1] || '')) { const m = /^(\d+(\.(?![*/\\^'])\d*)?|\.\d+)([eEdD][+-]?\d+)?/.exec(s.slice(i, i + 60)); o += m[0]; i += m[0].length; continue; }
      if (/[A-Za-z_%]/.test(c)) { const p = i && s[i - 1] === '.' ? null : chain(s, i); if (p) { o += p.e; i = p.j; continue; } const w = ID.exec(s.slice(i, i + 100))[0]; o += w; i += w.length; continue; }
      o += c; i++;
    }
    return o;
  }
  const ev0 = evaluate; evaluate = function (s, c) { return ev0(DEF.size && typeof s === 'string' ? rw(s) : s, c); };

  /* ---- instructions: o.p = x, [o.p, q] = f(x), o.m(x), Parent(x) in a constructor ---- */
  function lhs(t) { const m = ID.exec(t); if (!m) return null; let j = m[0].length; const g = []; for (;;) { if (t[j] === '(') { const k = close(t, j); if (k < 0) return null; g.push({ s: t.slice(j, k + 1), a: t.slice(j + 1, k) }); j = k + 1; } else if (t[j] === '.' && /[A-Za-z_]/.test(t[j + 1] || '')) { const q = ID.exec(t.slice(j + 1)); g.push({ s: '.' + q[0], f: q[0] }); j += 1 + q[0].length; } else break; } const q = /^\s*([+*/^-]|\.[*/^])?=(?!=)\s*/.exec(t.slice(j)); return q ? { id: m[0], g, op: q[1], left: t.slice(0, j), rhs: t.slice(j + q[0].length) } : { id: m[0], g, j }; }
  let deep = 0;
  function put(cur, g, x, del) { /* changes the object reached by the path; false: there is none */
    if (isO(cur) || isK(cur)) {
      if (g[0].f === undefined) { if (g.length > 1) { const w = indexM(cur, idx(g[0].a)); return put(w, g.slice(1), x, del); } if (isK(cur)) return false; return over(cur, idx(g[0].a), x); }
      if (g.length === 1) { set(cur, g[0].f, x); return true; }
      const nv = get(cur, g[0].f), rest = g.slice(1); if (hasOb(nv) && put(nv, rest, x, del)) return true;
      const a = '__cda' + deep, b = '__cdb' + deep; deep++;
      try { if (!(rest[0].f && nv.d && !nv.d.length && !nv.items)) scope.set(a, nv); scope.set(b, x); rs0(a + rest.map(q => q.s).join('') + '=' + (del ? '[]' : b), true); set(cur, g[0].f, scope.get(a)); } finally { deep--; scope.delete(a); scope.delete(b); }
      return true;
    }
    if (!box(cur) || !hasOb(cur) || g.length < 2) return false;
    const a = '__cda' + deep; deep++; let w; scope.set(a, cur); try { w = evaluate(a + g[0].s); } catch (e) { return false; } finally { deep--; scope.delete(a); }
    return hasOb(w) && put(w, g.slice(1), x, del);
  }
  const idx = s => { const r = ev0('list(' + rw(s).replace(/^\s*:\s*(?=,|$)|,\s*:\s*(?=,|$)/g, m => m.replace(':', '":"')) + ')'); return r.items; };
  function over(o, ix, x) { const C = load(o.ob.cn), m = C.m.get('insert_' + code(x)) || C.m.get('insert'); if (!m) return false; invoke(m, o, ix.concat([x]), 0); return true; }
  const rs0 = runStatement;
  function step(s, sup) {
    const t = s.trim(), c0 = t[0];
    if (c0 === '[') {
      const k = close(t, 0), q = k > 0 && /^\s*=(?!=)\s*/.exec(t.slice(k + 1)); if (!q) return rs0(s, sup);
      const parts = []; { let d = 0, cur = ''; for (const c of t.slice(1, k)) { if ('(['.includes(c)) d++; if (')]'.includes(c)) d--; if (!d && /[,\s]/.test(c)) { if (cur) parts.push(cur); cur = ''; } else cur += c; } if (cur) parts.push(cur); }
      const rhs = t.slice(k + 1 + q[0].length).trim(), p = ID.test(rhs) && chain(rhs, 0), whole = p && p.j === rhs.length && p.call, obj = parts.some(x => { const l = lhs(x); return l && l.g.length && (scope.has(l.id) ? hasOb(scope.get(l.id)) : DEF.has(l.id)); });
      if (!whole && !obj) return rs0(s, sup);
      let vals; if (whole) { NOUT = parts.length; ev0(p.e.replace(/^__ix\(/, '__cdx(')); vals = F.__cdx.out; } else { const nm = parts.map((_, i) => '__cdo' + i); rs0('[' + nm.join(',') + ']=' + rw(rhs), true); vals = nm.map(x => { const v = scope.get(x); scope.delete(x); return v; }); }
      parts.forEach((x, i) => { if (/^[~?_]$/.test(x)) return; if (vals[i] === undefined) throw Error('Wrong number of output arguments: ' + vals.length + ' expected.'); scope.set('__cdv', vals[i]); try { step(x + '=__cdv', sup); } finally { scope.delete('__cdv'); } }); return;
    }
    if (!/[A-Za-z_%]/.test(c0 || '')) return rs0(s, sup);
    const L = lhs(t);
    if (L && L.rhs !== undefined) {
      if (!L.g.length) { if (L.op) return rs0(s, sup); const r = scope.get(L.id); if (isO(r) || DEF.size) { const p = ID.test(L.rhs) && chain(L.rhs, 0); if (p && p.j === L.rhs.length) { NOUT = 1; const v = ev0(p.e); setVar(L.id, v === null ? nlNoVal(L.rhs) : v); if (!sup) Hooks.emit(fmtVal(L.id, scope.get(L.id))); return; } } return rs0(s, sup); }
      const root = scope.has(L.id) ? scope.get(L.id) : DEF.has(L.id) ? F.__cdcls([STR(L.id)]) : undefined;
      if (!root || !hasOb(root)) return rs0(s, sup);
      const del = L.rhs.replace(/\s/g, '') === '[]'; let x = del ? MT() : evaluate(L.op ? '(' + L.left + ')' + L.op + '(' + L.rhs + ')' : L.rhs); if (x === null) x = nlNoVal(L.rhs);
      if (!put(root, L.g, x, del)) return rs0(s, sup);
      if (!sup && !isK(root)) Hooks.emit(fmtVal(L.id, root)); return;
    }
    const p = chain(t, 0);
    if (p && p.j === t.length) {
      const id = ID.exec(t)[0], x = CTX.get(scope);
      if (p.nw && x && x.o && x.cls !== id && load(x.cls).all.has(id)) {
        if (!x.ctor || !load(x.cls).up.some(u => u.n === id)) throw Error("Constructor of '" + id + "' can only be called from the constructor of a direct subclass.");
        rights(load(id), x.cls); const a = /\(([\s\S]*)\)$/.exec(t); init(x.o, id, a && a[1].trim() ? evaluate('list(' + a[1] + ')').items : []); return;
      }
      NOUT = p.call ? 0 : 1; let v; try { v = ev0(p.call ? p.e.replace(/^__ix\(/, '__cdx(') : p.e); } finally { NOUT = 1; }
      if (v !== null && v !== undefined) { setVar('ans', v); if (!sup) Hooks.emit(fmtVal('ans', v)); } return;
    }
    return rs0(s, sup);
  }
  runStatement = function (s, sup) { if (!DEF.size) return rs0(s, sup); if (live.size && callDepth === 0) sweep(); const r = step(s, sup); if (live.size && callDepth === 0) sweep(); return r; };

  /* ---- delete(): called for the objects that no variable reaches any more ---- */
  function sweep() {
    const seen = new Set(), go = v => { if (!v || typeof v !== 'object') return; if (isO(v)) { if (seen.has(v.ob)) return; seen.add(v.ob); v.ob.v.forEach(go); return; } if (v.mb) go(v.mb.o); if (v.cap) v.cap.forEach(go); if (box(v) && !v.sm && !seen.has(v)) { seen.add(v); v.items.forEach(go); } };
    for (let s = scope; s; s = s.up) s.forEach(go); globalScope.forEach(go); GLOBALS.forEach(go); DEF.forEach(D => { D.sv.forEach(go); D.ev.forEach(go); });
    [...live].forEach(ob => { if (seen.has(ob)) return; live.delete(ob); const o = make(ob), m = load(ob.cn).m.get('delete'); if (m) try { invoke(m, o, [], 0); } catch (e) { Hooks.emit(' delete: ' + e.message + '\n'); } });
  }

  /* ---- operators and functions ---- */
  const code = v => (isO(v) ? v.ty : isStr(v) || v && v.sm ? 'c' : v && v.ty ? v.ty : v && v.ct ? { struct: 'st', list: 'l', cell: 'ce' }[v.ct] : !v || v === 'all' ? 's' : v.fn ? 'fptr' : v.pl || v.cz || v.pm ? 'p' : v.b ? 'b' : v.it ? 'i' : v.sp ? 'sp' : 's');
  const NAMES = { '+': 'plus', '-': 'minus', '*': 'mtimes', '/': 'mrdivide', '\\': 'mldivide', '^': 'mpower', '.*': 'times', './': 'rdivide', '.\\': 'ldivide', '.^': 'power', '.*.': 'kron', './.': 'rkron', '.\\.': 'lkron', '/.': 'controlrdivide', '==': 'eq', '<>': 'ne', '~=': 'ne', '<': 'lt', '<=': 'le', '>': 'gt', '>=': 'ge', '&': 'and', '|': 'or', '&&': 'and', '||': 'or', 'u+': 'uplus', 'u-': 'uminus', '~': 'not', "'": 'ctranspose', ".'": 'transpose', '[,]': 'horzcat', '[;]': 'vertcat' };
  const OLD = { '+': 'a', '-': 's', '*': 'm', '/': 'r', '\\': 'l', '^': 'p', '.*': 'x', './': 'd', '.\\': 'q', '.^': 'j', '.*.': 'k', './.': 'y', '.\\.': 'z', '/.': 'v', '==': 'o', '<>': 'n', '~=': 'n', '<': '1', '>': '2', '<=': '3', '>=': '4', '&': 'g', '|': 'h', '&&': 'g', '||': 'h', 'u+': 'a', 'u-': 's', '~': '5', "'": 't', ".'": '0', '[,]': 'c', '[;]': 'f' };
  function operate(op, a, b) {
    const n = NAMES[op], two = b !== undefined, args = two ? [a, b] : [a];
    for (const [o, z] of two ? [[a, b], [b, a]] : [[a]]) if (isO(o)) { const C = load(o.ob.cn), m = two && C.m.get(n + '_' + code(z)) || C.m.get(n); if (m) { const k = m.node.params, r = invoke(m, o, k.length >= args.length || k.includes('varargin') ? args : args.slice(args.length - k.length), 1); return r.length ? r[0] : null; } }
    const q = '%' + code(a) + '_' + OLD[op] + (two ? '_' + code(b) : ''); if (funcs.has(q)) return callUser(q, args, 1)[0];
    if (n === 'eq' || n === 'ne') return BOOL((isO(a) && isO(b) && a.ob === b.ob) === (n === 'eq'));
    throw Error('Undefined operation for the given operand' + (two ? 's' : '') + ".\ncheck or define method '" + n + "' in the class or function " + q + ' for overloading.');
  }
  [['hcat', '[,]'], ['vcat', '[;]']].forEach(([n, op]) => { const o = n === 'hcat' ? hcat : vcat, w = l => { if (!DEF.size || !l.some(isO)) return o(l); return l.reduce((a, b) => operate(op, a, b)); }; if (n === 'hcat') hcat = w; else vcat = w; });
  const ix0 = indexM; indexM = function (m, args) { if (!isO(m)) return ix0(m, args); const C = load(m.ob.cn), q = args.map(x => (x === 'all' ? STR(':') : x)), k = C.m.get('extract_' + code(args[0])) || C.m.get('extract'); if (k) return invoke(k, m, q, 1)[0]; if (funcs.has('%' + m.ty + '_e')) return callUser('%' + m.ty + '_e', q.concat([m]), 1)[0]; throw Error("Undefined operation for the given operands.\ncheck or define method 'extract' in class '" + m.ob.cn + "' for overloading."); };
  const lifted = new Set();
  function lift(k) { if (lifted.has(k) || /^__/.test(k) || !F[k] && !FM[k]) return; lifted.add(k); const mk = (o, one) => { const w = function (a, n) { const v = a[0]; if (!isO(v)) return o(a, n); const m = load(v.ob.cn).m.get(k); if (!m || m.st) return o(a, n); const r = invoke(m, v, a.slice(1), one ? 1 : n); return one ? (r.length ? r[0] : null) : r; }; Object.assign(w, o); w.__w = 1; return w; }; if (F[k]) F[k] = mk(F[k], true); if (FM[k]) FM[k] = mk(FM[k], false); }
  const only = (n, f) => { const o = F[n]; F[n] = a => (a.length && (isO(a[0]) || isK(a[0])) ? f(a) : o ? o(a) : (() => { throw Error(n + ': Wrong type for input argument #1: a classdef or an object expected.'); })()); if (o) Object.assign(F[n], o); F[n].__w = 1; CPASS.add(n); const m = FM[n]; if (m) { FM[n] = (a, k) => (a.length && (isO(a[0]) || isK(a[0])) ? [f(a)] : m(a, k)); Object.assign(FM[n], m); FM[n].__w = 1; } };
  only('typeof', a => STR(a[0].ty)); only('type', () => S(17)); only('size', a => (a[1] ? S(1) : M(1, 2, [1, 1]))); only('length', () => S(1)); only('isempty', () => BOOL(false)); only('isstruct', () => BOOL(false)); only('ismlist', () => BOOL(false)); only('istlist', () => BOOL(false));
  only('isa', a => { const q = isStr(a[1]) ? [a[1]] : a[1].items, r = q.map(t => (isK(a[0]) ? t.str === 'classdef' : t.str === 'object' || isa(a[0], t.str)) ? 1 : 0); return M(isStr(a[1]) ? 1 : a[1].r, isStr(a[1]) ? 1 : a[1].c, r, true); }); only('delete', a => { const m = load(a[0].ob.cn).m.get('delete'); if (m) { live.delete(a[0].ob); invoke(m, a[0], [], 0); } return null; });
  const iq = F.isequal; F.isequal = a => (a.some(isO) ? BOOL(a.every(x => isO(x) && x.ob === a[0].ob)) : iq(a)); Object.assign(F.isequal, iq); F.isequal.__w = 1;
  only('fieldnames', a => SMc(shown(a[0].ob).map(p => p.n))); only('isfield', a => { const N = new Set(shown(a[0].ob).map(p => p.n)); return BOOL(isStr(a[1]) && N.has(a[1].str)); });
  const SMc = l => (l.length ? { ct: 'cell', sm: true, r: l.length, c: 1, items: l.map(STR), names: null, d: [NaN] } : MT());
  const LISTS = { properties: C => [...C.p.values()].filter(p => may(p.ac, p.own)).map(p => p.n), methods: C => [...C.m.values()].filter(p => may(p.ac, p.own) && p.n !== p.own).map(p => p.n), enumeration: C => [...C.D.e.keys(), ...C.up.flatMap(LISTS_E)] }; function LISTS_E(C) { return LISTS.enumeration(C); }
  Object.keys(LISTS).forEach(n => { const o1 = F[n], o2 = FM[n], mine = a => a.length && (isO(a[0]) || isK(a[0])) || !o1; const l = a => { if (a.length !== 1 || !isO(a[0]) && !isK(a[0])) throw Error(n + ': Wrong type for input argument #1: a classdef or an object expected.'); return LISTS[n](load(isK(a[0]) ? a[0].cdf : a[0].ob.cn)); }; FM[n] = (a, k) => { if (!mine(a)) return o2 ? o2(a, k) : [o1(a)]; const r = l(a); if (k) return [SMc(r)]; Hooks.emit(r.map(x => '  ' + x).join('\n') + (r.length ? '\n' : '')); return []; }; F[n] = a => (mine(a) ? SMc(l(a)) : o1(a)); F[n].__w = FM[n].__w = 1; CPASS.add(n); });
  { const r0 = rs0, q = /^(properties|methods|enumeration)\s*\(\s*([A-Za-z_]\w*)\s*\)$/, old = step; step = function (s, sup) { const m = q.exec(s.trim()); if (m && !scope.has(m[1])) { FM[m[1]]([evaluate(m[2])], 0); return; } return old(s, sup); }; }

  /* ---- display ---- */
  const grab = f => { let b = ''; const e = Hooks.emit, w = Hooks.write; Hooks.emit = t => { b += t.endsWith('\n') ? t : t + '\n'; }; Hooks.write = t => { b += t; }; try { f(); } finally { Hooks.emit = e; Hooks.write = w; } return b; };
  const plainText = o => { const p = shown(o.ob); return '  (' + o.ob.cn + ' object)' + (p.length ? '\n  With properties:\n' + p.map(q => { const v = get(o, q.n), t = isO(v) ? '(' + v.ob.cn + ' object)' : dispStr(v).trim(); return '    ' + q.n + ': ' + (t.includes('\n') ? '[' + (isStr(v) ? '1x1' : v.r + 'x' + v.c) + ' ' + toS(F.typeof([v])) + ']' : t || '[]'); }).join('\n') : ''); };
  const text = o => { const m = load(o.ob.cn).m.get('disp') || load(o.ob.cn).m.get('display'); return m ? grab(() => invoke(m, o, [], 0)).replace(/\n$/, '') : funcs.has('%' + o.ty + '_p') ? grab(() => callUser('%' + o.ty + '_p', [o], 0)).replace(/\n$/, '') : plainText(o); };
  const kText = v => '  Constructor of classdef "' + v.cdf + '"', bText = f => '  Method ' + f.body;
  const ds0 = dispStr; dispStr = function (v) { return isO(v) ? text(v) : isK(v) ? kText(v) : v && v.mb ? bText(v) : ds0(v); };
  const fv0 = fmtVal; fmtVal = function (n, v) { return isO(v) || isK(v) || v && v.mb ? ' ' + n + '  = \n\n' + dispStr(v) + '\n' : fv0(n, v); };
  const vv0 = varVal; varVal = function (v) { return isO(v) ? '(' + v.ob.cn + ' object)' : isK(v) ? 'classdef ' + v.cdf : vv0(v); }; const vt0 = varType; varType = function (v) { return isO(v) ? v.ob.cn : isK(v) ? 'classdef' : vt0(v); };

  /* ---- save and load ---- */
  const sv0 = serVal; serVal = function (v) { if (!isO(v)) return sv0(v); const m = load(v.ob.cn).m.get('saveobj'); return { cdobj: v.ob.cn, own: !!m, data: m ? serVal(invoke(m, v, [], 1)[0]) : [...v.ob.v].map(([k, x]) => [k, serVal(x)]) }; };
  const de0 = desVal; desVal = function (v) { if (!v || !v.cdobj) return de0(v); const C = load(v.cdobj), o = make({ cn: C.n, v: new Map(), done: new Set() }); C.p.forEach(p => { if (!p.st) o.ob.v.set(p.n, initial(C.n, p)); }); if (v.own) { const m = C.m.get('loadobj'); if (m) invoke(m, o, [desVal(v.data)], 0); } else v.data.forEach(([k, x]) => o.ob.v.set(k, desVal(x))); if (C.m.has('delete')) live.add(o.ob); return o; };
  addHelp(`cat:Programming
classdef|classdef Name < Parent1 & Parent2, properties (attributes) ... end, methods (attributes) ... end, enumeration ... end, end|Defines a class. Attributes: public, protected, private, Static. A property is written name (dims) type {validators} = default. In the methods, this is the object; the method with the name of the class is the constructor, and Parent(args) in it calls the constructor of a parent. Objects are references: use a.clone() for a copy. Special methods: disp, delete, saveobj, loadobj, extract, insert, and plus, minus, mtimes, eq, lt, horzcat ... for the operators (plus_s for an object with a number).|classdef Pt, properties, x=0, end, methods, function Pt(v), this.x=v; end, function r=plus(a,b), r=Pt(a.x+b.x); end, end, end; p=Pt(3)+Pt(4); p.x
methods|methods(object) ; m = methods(classdef)|Names of the methods that can be used from here.|classdef Hi, methods, function r=say(), r="hi"; end, end, end; methods(Hi)
enumeration|enumeration(object) ; e = enumeration(classdef)|Names of the enumeration of a class. Color.RED gives one of its objects.|classdef Side, enumeration, Left, Right, end, end; enumeration(Side), isa(Side.Left, "Side")`);
  const T1 = 'classdef TA\nproperties\n x (1,1) double {mustBePositive} = 1\nend\nproperties (Private)\n k = 7\nend\nproperties (Static)\n n = 0\nend\nmethods\nfunction TA(v)\n if argn(2)>0 then this.x = v; end\n TA.n = TA.n + 1;\nend\nfunction r = area(), r = this.x^2 + this.k; end\nfunction [a, b] = two(), a = this.x; b = -a; end\nfunction r = plus(a, b), r = TA(a.x + b.x); end\nfunction r = plus_s(a, b), if isa(a, "TA") then r = TA(a.x + b); else r = TA(a + b.x); end, end\nend\nenumeration\n ONE(1)\n TWO(2)\nend\nend\nclassdef TB < TA\nmethods\nfunction TB(v)\n TA(v * 2);\nend\nfunction r = area(), r = -1; end\nfunction r = peek(), r = this.k; end\nend\nend\n';
  [['a=TA(3); b=a; b.x=4; disp(a.x, a.area(), typeof(a)), c=a.clone(); c.x=9; disp(a.x)', '4.\n 23.\n "TA"\n 4.'], ['[p,q]=TA(5).two(); disp(p,q), d=TA(1)+TA(2); disp(d.x), d=d+10; disp(d.x), d=5+d; disp(d.x), disp(TA.n)', '5.\n -5.\n 3.\n 13.\n 18.\n 6.'], ['b=TB(3); disp(b.x, b.area(), isa(b,"TA")), b.peek()', '6.\n -1.\n T\n'], ['b=TB(3); try, b.peek(), catch, disp(lasterror()), end', 'private member of class \'TA\''], ['a=TA(); a.x=-2', "TA: Wrong value for property 'x': Positive numbers expected."], ['a=TA(); a.x=[1 2]', "TA: Wrong size of property 'x': 1 x 1 expected."], ['a=TA(); a.x="r"', "TA: Wrong type for property 'x': double expected."], ['disp(TA.TWO.x, TA.TWO==TA.TWO, enumeration(TA)), s.o=TA(2); s.o.x=8; disp(s.o.x), L=list(s.o); L(1).x+=1; disp(s.o.x), disp(properties(TB))', '2.\n T\n "ONE"\n "TWO"\n 8.\n 9.\n "x"\n "n"']].forEach(r => nlTest('~classdef', T1 + r[0], r[1]));
  [['classdef TC\nproperties (Static)\nn=0\nend\nmethods\nfunction TC(), TC.n=TC.n+1; end\nfunction delete(), TC.n=TC.n-1; end\nend\nend\na=TC(); b=TC(); disp(TC.n); clear a; disp(TC.n); b=3; disp(TC.n)', '2.\n 1.\n 0.'], ['classdef TD\nproperties\nd=[]\nend\nmethods\nfunction TD(x), this.d=x; end\nfunction r=extract(i), r=this.d(i); end\nfunction insert(i,v), this.d(i)=v; end\nfunction r=size(), r=numel(this.d); end\nfunction disp(), mprintf("<%d>\\n", numel(this.d)); end\nend\nend\nv=TD(1:4); v(2)=20; disp(v(2), size(v)), v, v.d($)=[]; disp(v), save("tc.dat","v"), clear v, load("tc.dat"); disp(v.d)', '20.\n 4.\n v = \n\n<4>\n<3>\n loaded 1 variable\n 1. 20. 3.'], ['classdef TE < TF\nend\nTE()', "'TF' does not exist"], ['x=1; classdef TG, properties, a=2, end, end; g=TG(); disp(g.a+x), g.zz', "3.\nEXC Unknown property or method: 'zz'"]].forEach(r => nlTest('~classdef', r[0], r[1]));
  window.nlClass = { DEF, load, isO, isK, reset: () => { DEF.clear(); RES = new Map(); live.clear(); OV = null; } }; (window.nlBeforeTest = window.nlBeforeTest || []).push(window.nlClass.reset);
})();
