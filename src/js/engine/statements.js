/* ---------- statements ---------- */
function wholeCall(r) {   /* true when r is one call name(...) and the parenthesis that opens it closes at the very end */
  let d = 0, q = '', prev = '';
  for (let k = 0; k < r.length; k++) {
    const c = r[k];
    if (q) { if (c === q) q = ''; continue; }
    if (c === '"' || (c === "'" && !/[\w)\]'.]/.test(prev))) { q = c; prev = c; continue; }
    if (c === '(') d++; else if (c === ')') { d--; if (d === 0 && k !== r.length - 1) return false; }
    if (c !== ' ') prev = c;
  }
  return d === 0;
}
const reSimple = /^([A-Za-z_%]\w*)\s*=(?!=)\s*([\s\S]*)$/;
/* targets of [x(:, k), s.a, y] = f(...) : split at commas and blanks outside parentheses */
function nlLhs(t) { const o = []; let d = 0, c = '', q = null; for (const ch of t) { if (q) { c += ch; if (ch === q) q = null; continue; } if (ch === '"') q = ch; if (ch === '(') d++; else if (ch === ')') d--; if (!d && /[\s,]/.test(ch)) { if (c) o.push(c); c = ''; } else c += ch; } if (c) o.push(c); return o; }
const reMulti = /^\[([^\]]*)\]\s*=(?!=)\s*([\s\S]*)$/;
function matchIdx(s) {
  const m0 = s.match(/^([A-Za-z_%]\w*)\s*\(/); if (!m0) return null;
  let depth = 0, q = null, i = m0[0].length - 1;
  for (; i < s.length; i++) {
    const ch = s[i];
    if (q) { if (ch === q) { if (s[i + 1] === q) i++; else q = null; } continue; }
    if (ch === '"' || (ch === "'" && !(i > 0 && /[A-Za-z0-9_)\]']/.test(s[i - 1])))) { q = ch; continue; }
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') { depth--; if (depth === 0) break; }
  }
  if (depth !== 0) return null;
  const m1 = s.slice(i + 1).match(/^\s*=(?!=)\s*([\s\S]*)$/); if (!m1) return null;
  return [s, m0[1], s.slice(m0[0].length, i), m1[1]];
}
const setVar = (n, v) => { if (n[0] === '%' && CONSTS[n] && n !== '%s' && n !== '%z') throw Error('Redefining permanent variable.'); scope.set(n, v); };

function assignIndex(name, argStr, rhsStr, sup) {
  const rhs = evaluate(rhsStr);
  if (rhs && isStr(rhs) && scope.has(name) && isStr(scope.get(name))) {
    const bs = scope.get(name), ps = splitTop(argStr, ',').map(q => q[0].trim());
    if (ps.length !== 1) throw Error('strings accept a single index');
    const ch = bs.str.split(''), v = ps[0] === ':' ? null : evaluate(ps[0], { m: bs, k: 0, n: 1 });
    const idx = v === null ? ch.map((_, q) => q + 1) : (isStr(v) ? [NaN] : v.b ? maskIdx(v) : v.d), rc = rhs.str.split('');
    if (rc.length !== 1 && rc.length !== idx.length) throw Error('A(I) = X: X must have the same size as I');
    idx.forEach((ix, k) => { if (!Number.isInteger(ix) || ix < 1) throw Error('Invalid index.'); while (ch.length < ix) ch.push(' '); ch[ix - 1] = rc.length === 1 ? rc[0] : rc[k]; });
    const res = STR(ch.join('')); setVar(name, res); if (!sup) Hooks.emit(fmtVal(name, res)); return;
  }
  if (rhs === null || isStr(rhs)) throw Error('invalid assignment');
  const base = scope.get(name) || M(0, 0, []);
  if (isStr(base)) throw Error('cannot index-assign a string');
  let r = base.r, c = base.c, d = base.d.slice();
  const parts = splitTop(argStr, ',').map(p => p[0].trim());
  const ev = (p, n, k, cnt) => {
    if (p === ':') return Array.from({ length: n }, (_, q) => q + 1);
    const v = evaluate(p, { m: base, k: k, n: cnt });
    if (v === null || isStr(v) || v.fn) throw Error('Invalid index.');
    return v.b ? maskIdx(v) : v.d;
  };
  const del = rhs.d.length === 0 && rhs.r === 0 && rhs.c === 0;
  if (del) {
    if (parts.length === 2 && parts.some((p, k) => { const v = p === ':' ? [1] : ev(p, k ? c : r, k, 2); return !v.length; })) return void (sup || Hooks.emit(fmtVal(name, base))); /* nothing selected: nothing to remove */
    const okIdx = (ix, n) => ix.forEach(q => { if (!Number.isInteger(q) || q < 1 || q > n) throw Error('A(I) = []: index out of range'); });
    if (parts.length === 1) {
      const cm = []; for (let j = 0; j < c; j++) for (let i = 0; i < r; i++) cm.push(d[i * c + j]);
      const ri = ev(parts[0], cm.length, 0, 1); okIdx(ri, cm.length);
      const rm = new Set(ri); d = cm.filter((_, q) => !rm.has(q + 1));
      if (c === 1 && r > 1) { r = d.length; c = 1; } else { r = 1; c = d.length; }
    } else if (parts.length === 2) {
      const ri = ev(parts[0], r, 0, 2), ci = ev(parts[1], c, 1, 2);
      const full = (ix, n) => { const s = new Set(ix); for (let q = 1; q <= n; q++) if (!s.has(q)) return false; return true; };
      const rowsA = Array.from({ length: r }, (_, i) => d.slice(i * c, i * c + c));
      if (full(ci, c)) { okIdx(ri, r); const rm = new Set(ri), keep = rowsA.filter((_, i) => !rm.has(i + 1)); r = keep.length; d = keep.flat(); }
      else if (full(ri, r)) { okIdx(ci, c); const cs = new Set(ci), kc = []; for (let j = 1; j <= c; j++) if (!cs.has(j)) kc.push(j - 1); d = rowsA.flatMap(row => kc.map(j => row[j])); c = kc.length; }
      else throw Error('a null assignment can only have one non-colon index');
    } else throw Error('only 1 or 2 indices are supported');
  } else if (parts.length === 1) {
    const idx = ev(parts[0], d.length, 0, 1);
    if (rhs.d.length !== 1 && rhs.d.length !== idx.length) throw Error('A(I) = X: X must have the same size as I');
    idx.forEach((ix, k) => {
      if (!Number.isInteger(ix) || ix < 1) throw Error('Invalid index.');
      if (ix > d.length) {
        if (d.length <= 1 && !(rhs.r === 1 && rhs.c > 1)) { while (d.length < ix) d.push(0); r = d.length; c = 1; } /* like Scilab: a new vector or a scalar grows as a column, unless a row is assigned */
        else if (r <= 1) { while (d.length < ix) d.push(0); r = 1; c = d.length; }
        else if (c === 1) { while (d.length < ix) d.push(0); r = d.length; }
        else throw Error('A(I) = X: resizing a matrix with a single index is not allowed');
      }
      const pos = (r > 1 && c > 1) ? ((ix - 1) % r) * c + Math.floor((ix - 1) / r) : ix - 1;
      d[pos] = rhs.d.length === 1 ? rhs.d[0] : rhs.d[k];
    });
  } else if (parts.length === 2) {
    const ri = ev(parts[0], r, 0, 2), ci = ev(parts[1], c, 1, 2);
    if (rhs.d.length !== 1 && rhs.d.length !== ri.length * ci.length) throw Error('A(I,J) = X: dimension mismatch');
    const nr = Math.max(r, ...ri), nc = Math.max(c, ...ci);
    if (nr !== r || nc !== c) {
      const nd = new Array(nr * nc).fill(0);
      for (let i = 0; i < r; i++) for (let j = 0; j < c; j++) nd[i * nc + j] = d[i * c + j];
      d = nd; r = nr; c = nc;
    }
    ri.forEach((i, a) => ci.forEach((j, b) => {
      if (!Number.isInteger(i) || !Number.isInteger(j) || i < 1 || j < 1) throw Error('Invalid index.');
      d[(i - 1) * c + (j - 1)] = rhs.d.length === 1 ? rhs.d[0] : rhs.d[a * ci.length + b];
    }));
  } else throw Error('only 1 or 2 indices are supported');
  const res = M(r, c, d);
  setVar(name, res);
  if (!sup) Hooks.emit(fmtVal(name, res));
}

const GLOBALS = new Map();
function linkGlobal(n) {
  const s = scope;
  if (!s.__g) {
    s.__g = new Set(); s.__r = { g: s.get.bind(s), s: s.set.bind(s), h: s.has.bind(s), d: s.delete.bind(s) };
    s.get = k => s.__g.has(k) ? GLOBALS.get(k) : s.__r.g(k);
    s.set = (k, v) => { if (s.__g.has(k)) GLOBALS.set(k, v); return s.__r.s(k, v); };
    s.delete = k => { s.__g.delete(k); return s.__r.d(k); };
  }
  if (!GLOBALS.has(n)) GLOBALS.set(n, s.__r.h(n) ? s.__r.g(n) : M(0, 0, []));
  s.__r.s(n, GLOBALS.get(n)); s.__g.add(n);
}
/* step 146: built-ins never leak raw JavaScript errors – they become Scilab-style messages */
function sciJsErr(id, a, e) {
  if (e instanceof TypeError) return Error(id + ': ' + (a.length === 0 ? 'Wrong number of input arguments.' : 'Wrong type for input argument(s).'));
  if (e instanceof RangeError) return Error(id + ': ' + (/call stack/i.test(e.message) ? 'Recursion too deep.' : 'Wrong value for input argument(s): invalid size.'));
  return e;
}
function callBuiltin(id, a) { try { return F[id](a); } catch (e) { throw sciJsErr(id, a, e); } }
function callBuiltinM(id, a, n) { try { return FM[id](a, n); } catch (e) { throw sciJsErr(id, a, e); } }
function runStatement(s, sup) {
  s = s.trim();
  if (!s) return;
  let m;
  if ((m = s.match(/^global\s+([A-Za-z_]\w*(?:[\s,]+[A-Za-z_]\w*)*)\s*$/))) { m[1].split(/[\s,]+/).forEach(linkGlobal); return; }
  if ((m = s.match(/^(help|apropos|profile|showprofile)\s+([\w%]+)\s*$/))) { F[m[1]]([STR(m[2])]); return; }
  if ((m = s.match(/^format\s+(long|short|e|v)\s*$/))) { F.format([STR(m[1])]); return; }
  if ((m = s.match(/^clear\s+([A-Za-z_][\w\s]*)$/))) { m[1].trim().split(/\s+/).forEach(n => { if (!scope.delete(n) && funcs.has(n)) funcs.delete(n); }); return; }
  if ((m = s.match(reMulti))) {
    const names = /[(.]/.test(m[1]) ? nlLhs(m[1]) : m[1].split(/[\s,]+/).filter(Boolean);
    const call = m[2].trim().match(/^([A-Za-z_%]\w*)\s*(?:\(([\s\S]*)\))?$/);
    let outs;
    if (call) {
      const nm = call[1];
      let args = (call[2] || '').trim() ? (() => { const pb = bareFn; bareFn = (FNARG.has(nm) || funcs.has(nm)) && !scope.has(nm); try { return splitTop(call[2], ',').flatMap(p => { const g = /^\s*(%?\w+)\(\s*:\s*\)\s*$/.exec(p[0]), L = g && scope.get(g[1]); return L && L.ct === 'list' && L.gh === undefined ? L.items : (kw => [kw ? { kwName: kw[1], kwVal: evaluate(kw[2]) } : evaluate(p[0])])(/^\s*([A-Za-z_]\w*)\s*=(?!=)([\s\S]*)$/.exec(p[0])); }); } finally { bareFn = pb; } })() : [];
      if (args.some(x => x && x.kwName !== undefined)) args = kwArgs(nm, args, funcs.has(nm) && !scope.has(nm));
      const fv = scope.get(nm), fn = fv && fv.fn && fv.name;
      if (fn && funcs.has(fn)) outs = callUser(fn, args, names.length);
      else if (fn && FM[fn]) outs = callBuiltinM(fn, args, names.length);
      else if (funcs.has(nm) && !scope.has(nm)) outs = callUser(nm, args, names.length);
      else if (FM[nm] && !scope.has(nm)) outs = callBuiltinM(nm, args, names.length);
      else if (fv && fv.ode && args.length) outs = window.nlOdeEval(fv, args);
      else if (names.length > 1 && window.nlListOuts && nlListOuts(fv, args)) outs = nlListOuts(fv, args);
      else outs = [evaluate(m[2])];
    } else {
      /* [a, b] = (x, y) */
      const g = m[2].trim(), inner = g[0] === '(' && g.endsWith(')') ? splitTop(g.slice(1, -1), ',') : [];
      outs = inner.length > 1 && inner.length >= names.length ? inner.map(p => evaluate(p[0])) : [evaluate(m[2])];
    }
    if (outs.length === 1 && names.length > 1 && outs[0] && outs[0].ct === 'list' && outs[0].items.length >= names.length) outs = outs[0].items;
    if (outs.length < names.length || outs.some(o => o === null)) throw Error('Wrong number of output arguments: expected ' + names.length + ', got ' + outs.length);
    names.forEach((n, k) => { if (n === '~') return; if (/[(.]/.test(n)) { const w = '__nl_o' + k; scope.set(w, outs[k]); try { runStatement(n + ' = ' + w, true); } finally { scope.delete(w); } if (!sup) { const r = /^\w+/.exec(n)[0]; Hooks.emit(fmtVal(r, scope.get(r))); } return; } setVar(n, outs[k]); if (!sup) Hooks.emit(fmtVal(n, outs[k])); });
    return;
  }
  if ((m = s.match(reSimple))) {
    /* step 204: s = icosphere(1) / s = sphere(10): a call that draws as a statement returns its data when it is the whole right-hand side */
    let pv = false; const vc = window.__VALUE_CALLS;
    if (vc && vc.size) { const rh = m[2].trim(), cm = rh.match(/^([A-Za-z_]\w*)\s*\(/); if (cm && vc.has(cm[1]) && !scope.has(cm[1]) && !funcs.has(cm[1])) pv = wholeCall(rh); }
    let v; window.__vw = pv; try { v = evaluate(m[2]); } finally { window.__vw = false; }
    if (v === null) v = nlNoVal(m[2]);
    setVar(m[1], v);
    if (!sup) Hooks.emit(fmtVal(m[1], v));
    return;
  }
  if ((m = matchIdx(s))) { assignIndex(m[1], m[2], m[3], sup); return; }
  const v = evaluate(s);
  if (v === null || (v.hid && !/^[A-Za-z_]\w*$/.test(s))) return;
  if (/^[A-Za-z_]\w*$/.test(s) && scope.has(s)) { if (!sup) Hooks.emit(fmtVal(s, v)); return; }
  setVar('ans', v);
  if (!sup) Hooks.emit(fmtVal('ans', v));
}

