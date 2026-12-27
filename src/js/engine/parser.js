/* ---------- tokenizer + expression parser ---------- */
const isValEnd = tk => tk.k === 'num' || tk.k === 'id' || tk.k === 'str' || (tk.k === 'op' && (tk.v === ')' || tk.v === ']' || tk.v === "'" || tk.v === ".'"));
function tokenize(s) {
  const toks = [];
  let i = 0, sp = false;
  const reNum = /^(?:\d+(?:\.(?![*\/^])\d*)?(?:[eEdD][+-]?\d+)?|\.\d+(?:[eEdD][+-]?\d+)?)/; /* 1.5d-3 is 1.5e-3 */
  const reId = /^(?:[A-Za-z_%\u00aa-\u00d6\u00d8-\u00f6\u00f8-\u024f\u0370-\u1fff\u2c00-\ud7ff]|#(?=[A-Za-z]))[A-Za-z_0-9\u00aa-\u00d6\u00d8-\u00f6\u00f8-\u024f\u0370-\u1fff\u2c00-\ud7ff]*/;
  const reOp = /^(?:!=|&&|\|\||\*\*|\/\.(?!\d)|\.\*\.(?!\d)|\.\/\.(?!\d)|\.\\\.(?!\d)|\.\\|\.'|\.\*|\.\/|\.\^|==|~=|<>|<=|>=|=|[-+*\/\\^'()\[\],;:<>&|~!@])/;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) { sp = true; i++; continue; }
    if (ch === '"' || (ch === "'" && !(toks.length && !sp && isValEnd(toks[toks.length - 1])))) {
      let j = i + 1, str = '';
      for (;;) {
        if (j >= s.length) throw Error('unterminated string');
        const c = s[j];
        if ((c === "'" || c === '"') && s[j + 1] === c) { str += c; j += 2; continue; }
        if (c === ch) break;
        str += c; j++;
      }
      toks.push({ k: 'str', v: str, sb: sp }); sp = false; i = j + 1; continue;
    }
    if (ch === '$') { toks.push({ k: 'id', v: 'end', sb: sp }); sp = false; i++; continue; }
    const rest = s.slice(i);
    let m;
    if ((m = reNum.exec(rest))) toks.push({ k: 'num', v: m[0].replace(/[dD]/, 'e'), sb: sp });
    else if ((m = reId.exec(rest))) toks.push({ k: 'id', v: m[0], sb: sp });
    else if ((m = reOp.exec(rest))) toks.push({ k: 'op', v: m[0] === '**' ? '^' : m[0] === '!=' ? '~=' : m[0], sb: sp });
    else if (ch === '#' && /^#\s*\([^()]*\)\s*->/.test(rest)) { toks.push({ k: 'op', v: '@', sb: sp }); sp = false; i++; continue; }
    else throw Error("invalid character '" + ch + "'");
    sp = false; i += m[0].length;
  }
  toks.forEach((t, j) => { t.sa = toks[j + 1] ? toks[j + 1].sb : false; });
  return toks;
}
const CONSTS = Object.assign(Object.create(null), {
  '%pi': () => S(Math.PI), 'pi': () => S(Math.PI), '%e': () => S(Math.E), '%eps': () => S(2.220446049250313e-16),
  '%inf': () => S(Infinity), '%nan': () => S(NaN), '%t': () => BOOL(1), '%f': () => BOOL(0), '%T': () => BOOL(1), '%F': () => BOOL(0)
});

const NOBARE = new Set('rand grand clock tic toc getdate date time cputime timer input getenv pwd'.split(' '));
const FNARG = new Set('ode ode45 ode23 ode23s ode15s ode113 ode78 ode23t ode23tb lsode fsolve fzero fminsearch fminbnd integral integral2 integral3 dblquad quad quad2d quadgk quadl quadv intg feval arrayfun cellfun optim derivative numderivative list fplot bvode interp1 lsqnonneg'.split(' '));
let bareFn = false;
const TOKC = new Map(); /* step 113: token cache – loops re-evaluate the same expression text thousands of times */
function tokenizeC(src) { let t = TOKC.get(src); if (t === undefined) { t = tokenize(src); if (TOKC.size > 4000) TOKC.clear(); TOKC.set(src, t); } return t; }
let OV = null; /* operators of objects, set by language/classdef.js */
const MULOP = new Set(['*', '.*', './', '/', '\\', '.\\', '.*.', './.', '.\\.', '/.']);
function evaluate(src, endCtx) {
  const t = tokenizeC(src);
  let i = 0, mat = 0;
  const endStack = endCtx ? [endCtx] : [];
  const endVal = c => isStr(c.m) ? S(c.txt ? c.m.str.length : 1) : S(c.n === 1 ? (c.m.items && c.m.ct !== undefined ? c.m.items.length : c.m.pm ? c.m.pm.length : c.m.d.length) : c.m.dims ? (c.k < c.n - 1 ? (c.m.dims[c.k] || 1) : c.m.dims.slice(c.n - 1).reduce((p, x) => p * x, 1)) : c.k === 0 ? c.m.r : c.k === 1 ? c.m.c : 1);
  function countArgs() {
    let d = 1, c = 0;
    for (let j = i; j < t.length; j++) {
      const q = t[j]; if (q.k !== 'op') continue;
      if (q.v === '(' || q.v === '[') d++;
      else if (q.v === ')' || q.v === ']') { d--; if (d === 0) break; }
      else if (q.v === ',' && d === 1) c++;
    }
    return c + 1;
  }
  const peek = () => t[i];
  const isOp = v => { const x = t[i]; return x !== undefined && x.v === v && x.k === 'op'; };
  const expect = v => { if (!isOp(v)) throw Error("syntax error: expected '" + v + "'"); i++; };
  const noAll = x => { if (x === 'all') throw Error('invalid argument ":"'); return x; };

  /* step 204: short-circuit && and || (Scilab 6 / MATLAB): the right operand is skipped, not evaluated, when the left one decides */
  const truthy = v => { if (isStr(v) || !v || !v.d) throw Error("&& / ||: invalid operand - a boolean or a number is expected"); if (!v.d.length) return false; for (let q = 0; q < v.d.length; q++) if (v.d[q] === 0) return false; return true; };
  const boolS = x => { const v = S(x); v.b = true; return v; };
  function skipOperand(stopAnd) {
    let d = 0;
    while (i < t.length) {
      const q = t[i];
      if (q.k === 'op') {
        if (q.v === '(' || q.v === '[') d++;
        else if (q.v === ')' || q.v === ']') { if (d === 0) break; d--; }
        else if (d === 0 && (q.v === ',' || q.v === ';' || q.v === '||' || (stopAnd && q.v === '&&'))) break;
      }
      i++;
    }
  }
  function parseAA() {
    let l = parseOr();
    while (isOp('&&')) { i++; if (OV && l && l.ob) { l = OV('&&', l, parseOr()); } else if (!truthy(l)) { skipOperand(true); l = boolS(0); } else { const r = parseOr(); l = OV && r && r.ob ? OV('&&', l, r) : boolS(truthy(r) ? 1 : 0); } }
    return l;
  }
  function parseOO() {
    let l = parseAA();
    while (isOp('||')) { i++; if (OV && l && l.ob) { l = OV('||', l, parseAA()); } else if (truthy(l)) { skipOperand(false); l = boolS(1); } else { const r = parseAA(); l = OV && r && r.ob ? OV('||', l, r) : boolS(truthy(r) ? 1 : 0); } }
    return l;
  }
  function parseOr() {
    let l = parseAnd();
    while (isOp('|')) { i++; const r = parseAnd(); if (OV && (l.ob || r.ob)) { l = OV('|', l, r); continue; } l = elem(l, r, (x, y) => (x !== 0 || y !== 0) ? 1 : 0); l.b = true; }
    return l;
  }
  function parseAnd() {
    let l = parseCmp();
    while (isOp('&')) { i++; const r = parseCmp(); if (OV && (l.ob || r.ob)) { l = OV('&', l, r); continue; } l = elem(l, r, (x, y) => (x !== 0 && y !== 0) ? 1 : 0); l.b = true; }
    return l;
  }
  function parseCmp() {
    let l = parseRange();
    for (;;) {
      const tk = peek();
      if (!tk || tk.k !== 'op' || !['==', '~=', '<>', '<', '>', '<=', '>='].includes(tk.v)) break;
      i++; { const r = parseRange(); l = OV && (l && l.ob || r && r.ob) ? OV(tk.v, l, r) : compare(tk.v, l, r); }
    }
    return l;
  }
  function parseRange() {
    const a = parseAdd();
    if (isOp(':')) {
      i++; const b = parseAdd();
      if (isOp(':')) { i++; const c = parseAdd(); return range(a, b, c); }
      return range(a, S(1), b);
    }
    return a;
  }
  function parseAdd() {
    let l = parseMul();
    while (isOp('+') || isOp('-')) {
      const tk = peek();
      if (mat > 0 && tk.sb && !tk.sa) break;
      i++;
      const r = parseMul();
      if (OV && (l && l.ob || r && r.ob)) { l = OV(tk.v, l, r); continue; }
      if (tk.v === '+') {
        if (strLike(l) && strLike(r)) l = strAdd(l, r);
        else if ((isStr(l) || isStr(r) || strLike(l) || strLike(r)) && !(l && r && (l.d && !l.d.length || r.d && !r.d.length))) throw Error('operation not defined for strings or function handles');
        else l = elemK('Inconsistent addition.', l, r, (x, y) => x + y);
      } else l = elemK('Inconsistent subtraction.', l, r, (x, y) => x - y);
    }
    return l;
  }
  function parseMul() {
    let l = parseUnary();
    for (;;) {
      const tk = t[i];
      if (tk === undefined || tk.k !== 'op' || !MULOP.has(tk.v)) break;
      i++; const r = parseUnary();
      if (OV && (l && l.ob || r && r.ob)) { l = OV(tk.v, l, r); continue; }
      switch (tk.v) {
        case '*': l = matmul(l, r); break;
        case '.*': l = elem(l, r, (x, y) => x * y); break;
        case './': l = elem(l, r, (x, y) => x / y); break;
        case '/': l = isS(r) ? elem(l, r, (x, y) => x / y) : (r.r !== r.c && !isStr(l) && !isStr(r) && window.nlRdiv) ? nlRdiv(l, r) : matmul(l, inv(r)); break;
        case '\\': l = isS(l) ? elem(r, l, (x, y) => x / y) : solveLin(l, r); break;
        case '.\\': l = elem(r, l, (x, y) => x / y); break;
        case '.*.': l = F.kron([l, r]); break;
        case './.': l = F.kron([l, elem(S(1), r, (x, y) => x / y)]); break;
        case '.\\.': l = F.kron([elem(S(1), l, (x, y) => x / y), r]); break;
        case '/.': l = window.feedbackOp(l, r); break;
      }
    }
    return l;
  }
  function parseUnary() {
    if (isOp('-')) { i++; const v = parseUnary(); return OV && v && v.ob ? OV('u-', v) : neg(v); }
    if (isOp('+')) { i++; const v = parseUnary(); return OV && v && v.ob ? OV('u+', v) : v; }
    if (isOp('~') || isOp('!')) { i++; const q = parseUnary(); if (OV && q && q.ob) return OV('~', q); const v = map(q, x => x === 0 ? 1 : 0); v.b = true; return v; }
    return parsePow();
  }
  function parsePow() {
    /* right-associative as in Scilab: 2^3^2 is 2^(3^2) = 512 */
    let base = parsePostfix();
    if (isOp('^') || isOp('.^')) {
      const op = peek().v; i++;
      let ng = false;
      if (isOp('-')) { ng = true; i++; } else if (isOp('+')) i++;
      let e = parsePow();
      if (ng) e = neg(e);
      if (OV && (base && base.ob || e && e.ob)) return OV(op, base, e);
      base = op === '^' ? power(base, e) : elem(base, e, Math.pow);
    }
    return base;
  }
  function parsePostfix() {
    let v = parsePrimary();
    while (isOp('(') && !peek().sb && v && t[i - 1].k === 'op' && (t[i - 1].v === ')' || t[i - 1].v === ']')) { i++; const g = parseArgs(v.fn ? null : { m: v, k: 0, n: countArgs() }); v = v.fn ? callFn(v, g) : indexM(v, g); } /* [1 2 3](2), f(x)(2) */
    while (isOp("'") || isOp(".'")) { const nc = isOp(".'"); i++; if (OV && v && v.ob) { v = OV(nc ? ".'" : "'", v); continue; } v = transpose(v); if (nc && v && v.im !== undefined && F.conj) v = F.conj([v]); }
    return v;
  }
  function parseArgs(ctx, ofPart, ofIx) {
    let pushed = false, ixc = null; const nIx = ofIx ? countArgs() - 1 : 0;
    const saved = mat; mat = 0;
    if (ctx) endStack.push(ctx);
    const args = [];
    try {
      while (!isOp(')')) {
        if (!peek()) throw Error("syntax error: missing ')'");
        if (ctx) ctx.k = args.length; if (ixc) ixc.k = args.length - 1;
        if (isOp(',') && !ctx) { const e = M(0, 0, []); e.sk = true; args.push(e); } /* f(a, , c): the default value */
        else if (isOp(':') && t[i + 1] && t[i + 1].k === 'op' && (t[i + 1].v === ',' || t[i + 1].v === ')')) { i++; args.push('all'); }
        else if (peek() && peek().k === 'id' && t[i + 1] && t[i + 1].k === 'op' && t[i + 1].v === '=') { const kn = peek().v; i += 2; const kv = parseOO(); args.push({ kwName: kn, kwVal: kv }); }
        else {
          /* f(L(:)) passes every element of the list L as its own argument */
          const lv = peek().k === 'id' && t[i + 1] && t[i + 1].v === '(' && t[i + 2] && t[i + 2].v === ':' && t[i + 2].k === 'op' && t[i + 3] && t[i + 3].v === ')' && t[i + 4] && (t[i + 4].v === ',' || t[i + 4].v === ')') ? scope.get(peek().v) : null;
          if (lv && lv.ct === 'list' && lv.items && lv.gh === undefined) { i += 4; args.push(...lv.items); } else args.push(parseOO());
        }
        if (ofPart && args.length === 1 && args[0] && args[0].sm && isOp(',')) { /* part(texts, $): one $ for each text */ const j0 = i + 1, L = args[0].items; let R = null; for (const q of L) { i = j0; endStack.push({ m: q, k: 0, n: 1, txt: true }); try { const v = parseOO(); (R || (R = [])).push(v); } finally { endStack.pop(); } } if (R && R.some(v => String(v.d) !== String(R[0].d))) { const e = M(0, 0, []); e.each = R; args.push(e); } else if (R) args.push(R[0]); break; }
        if (ofPart && args.length === 1 && isStr(args[0])) { endStack.push({ m: args[0], k: 0, n: 1, txt: true }); pushed = true; } /* part("abc", $) */
        if (ofIx && args.length === 1 && args[0] && !args[0].fn && args[0].d) { ixc = { m: args[0], k: 0, n: nIx }; endStack.push(ixc); } /* s.field($) */
        if (isOp(',')) i++; else break;
      }
      expect(')');
    } finally { if (pushed) endStack.pop(); if (ixc) endStack.pop(); if (ctx) endStack.pop(); mat = saved; }
    return args;
  }
  function parsePrimary() {
    const tk = peek();
    if (!tk) throw Error('syntax error: unexpected end of expression');
    if (tk.k === 'num') { i++; const q = t[i]; if (q && q.k === 'id' && !q.sb && (q.v === 'i' || q.v === 'j') && F.complex) { i++; return F.complex([S(0), S(parseFloat(tk.v))]); } return S(parseFloat(tk.v)); } /* 2i */
    if (tk.k === 'str') { i++; return STR(tk.v); }
    if (tk.k === 'id') {
      i++;
      const id = tk.v;
      if (id === 'end' && endStack.length) return endVal(endStack[endStack.length - 1]);
      if (id === 'end' && F.poly && !scope.has('end')) return F.poly([S(0), STR('$')]);
      if (isOp('(') && !(mat > 0 && peek().sb && (scope.has(id) || CONSTS[id] && !F[id] && !funcs.has(id)))) { /* [a (1)] has two elements */
        i++;
        const sv0 = scope.get(id);
        const prevBF = bareFn; bareFn = (FNARG.has(id) || funcs.has(id)) && !scope.has(id);
        let args; try { args = parseArgs(sv0 && !sv0.fn ? { m: sv0, k: 0, n: countArgs() } : null, id === 'part' && !sv0, id === '__ix' || id === '__cdx'); } finally { bareFn = prevBF; }
        if (scope.has(id)) { const sv = scope.get(id); return sv.fn ? callFn(sv, args) : indexM(sv, args); }
        if (funcs.has(id)) { const r = callUser(id, kwArgs(id, args, true), 1); return r.length ? r[0] : null; }
        if (F[id]) return callBuiltin(id, kwArgs(id, args, false));
        if (CONSTS[id]) return indexM(CONSTS[id](), args); /* %io(2) */
        throw Error('Undefined variable: ' + id);
      }
      if (scope.has(id)) { const v0 = scope.get(id); OWN.delete(v0); return v0; }
      if (CONSTS[id]) return CONSTS[id]();
      if (bareFn && funcs.has(id) && funcs.get(id).params.length) return { r: 1, c: 1, d: [NaN], fn: true, name: id };
      if (bareFn && !funcs.has(id) && F[id] && !NOBARE.has(id) && (!peek() || isOp(',') || isOp(')'))) return { r: 1, c: 1, d: [NaN], fn: true, name: id };
      if (funcs.has(id)) { const r = callUser(id, [], 1); return r.length ? r[0] : null; }
      if (F[id]) return callBuiltin(id, []);
      throw Error('Undefined variable: ' + id);
    }
    if (isOp('@')) {
      i++;
      if (isOp('(')) {
        i++;
        const params = [];
        while (!isOp(')')) {
          const p = peek();
          if (!p || p.k !== 'id') throw Error('syntax error in anonymous function parameters');
          params.push(p.v); i++;
          if (isOp(',')) i++;
        }
        i++; if (isOp('-') && t[i + 1] && t[i + 1].v === '>') i += 2;
        const start = i; let depth = 0;
        while (i < t.length) {
          const tk = t[i];
          if (tk.k === 'op') {
            if (tk.v === '(' || tk.v === '[') depth++;
            else if (tk.v === ')' || tk.v === ']') { if (depth === 0) break; depth--; }
            else if ((tk.v === ',' || tk.v === ';') && depth === 0) break;
          }
          i++;
        }
        const toks = t.slice(start, i);
        if (!toks.length) throw Error('syntax error: empty anonymous function body');
        const body = toks.map((tk, j) => (j && tk.sb ? ' ' : '') + (tk.k === 'str' ? '"' + tk.v.replace(/"/g, '""') + '"' : tk.v)).join('');
        return { r: 1, c: 1, d: [NaN], fn: true, params: params, body: body, cap: (() => { scope.forEach(v => OWN.delete(v)); return new Map(scope); })() };
      }
      const nt = peek();
      if (!nt || nt.k !== 'id') throw Error("syntax error after '@'");
      i++;
      return { r: 1, c: 1, d: [NaN], fn: true, name: nt.v };
    }
    if (isOp('(')) { i++; const saved = mat; mat = 0; const v = parseOO(); mat = saved; expect(')'); return v; }
    if (isOp('[')) {
      i++; mat++;
      const rows = []; let row = [];
      const flush = () => { if (row.length) rows.push(hcat(row)); row = []; };
      while (!isOp(']')) {
        if (!peek()) throw Error("syntax error: missing ']'");
        if (isOp(';')) { i++; flush(); }
        else if (isOp(',')) i++;
        else row.push(parseOO());
      }
      i++; mat--; flush();
      return rows.length ? vcat(rows) : M(0, 0, []);
    }
    throw Error("syntax error near '" + tk.v + "'");
  }
  const result = parseOO();
  if (i < t.length) throw Error("syntax error near '" + t[i].v + "'");
  return result;
}

