/* arguments ... end: checks, converts and completes the input arguments of a function */
(function () {
  const BL = [], TY = /^(double|bool|boolean|string|int|uint|u?int(8|16|32|64))$/, txt = v => (isStr(v) || v && v.sm);
  const SRC = window.nlSrc = new Map(), keep = s => { /* source text of the user functions, with comments and layout */ const L = s.split('\n'); for (let i = 0; i < L.length; i++) { const m = /^\s*function\s+(?:(?:\[[^\]]*\]|[\w%]+)\s*=\s*)?([A-Za-z_%][\w%]*)/.exec(L[i]); if (!m) continue; let j = i, d = 0; for (; j < L.length; j++) { if (/^\s*function\b/.test(L[j])) d++; if (/\bendfunction\s*[;,]?\s*(\/\/.*)?$/.test(L[j]) && !--d) break; } if (j < L.length) SRC.set(m[1], L.slice(i, j + 1).join('\n')); } };
  const ex = execText; execText = function (s) { if (typeof s === 'string' && /\bfunction\b/.test(s)) keep(s); if (typeof s === 'string' && /^\s*arguments\b/m.test(s) && /\bfunction\b/.test(s)) s = s.replace(/^([ \t]*)arguments[ \t]*(?:\/\/[^\n]*)?\n([\s\S]*?)^[ \t]*end[ \t]*(?:\/\/[^\n]*)?$/gm, (m, sp, body, at) => { BL.push(compile(body, s.slice(0, at), s)); return sp + '__argblk(' + BL.length + ')' + '\n'.repeat(m.split('\n').length - 1); }); return ex(s); };
  const bd = blockDepth; blockDepth = function (s) { return bd(s) + ((s.match(/^\s*arguments\s*(\/\/.*)?$/gm) || []).length && /\bfunction\b/.test(s) ? (s.match(/^\s*arguments\s*(\/\/.*)?$/gm) || []).length : 0); };
  const decl = l => { l = l.replace(/\/\/.*$/, '').replace(/[;,]\s*$/, '').trim(); const m = /^([A-Za-z_%]\w*)\s*([\s\S]*)$/.exec(l); if (!m) return null; let r = m[2], dims = null, val = [], def = null, ty = null; const grab = (o, c) => { let d = 0, q = null; for (let i = 0; i < r.length; i++) { const x = r[i]; if (q) { if (x === q) q = null; } else if (x === '"' || x === "'") q = x; else if (x === o) d++; else if (x === c && !--d) { const s = r.slice(1, i); r = r.slice(i + 1).trim(); return s; } } throw Error('arguments: missing "' + c + '" in: ' + l); }; if (r[0] === '(') dims = splitTop(grab('(', ')'), ',').map(p => p[0].trim()); const t = /^[A-Za-z_]\w*/.exec(r); if (t) { ty = t[0]; r = r.slice(ty.length).trim(); } if (r[0] === '{') val = splitTop(grab('{', '}'), ',').map(p => p[0].trim()).filter(Boolean); if (r[0] === '=') def = r.slice(1).trim(); else if (r) throw Error('arguments: syntax error in: ' + l); return { n: m[1], dims, ty, val, def }; };
  window.nlDecl = decl;
  /* the block is checked when the function is defined */
  function compile(body, before, whole) {
    const H = [...before.matchAll(/^[^\n/"]*\bfunction\s+(?:(?:\[[^\]]*\]|[\w%]+)\s*=\s*)?([A-Za-z_%]\w*)[ \t]*(?:\(([^)]*)\))?/gm)].pop(), f = H ? H[1] : 'arguments', par = H && H[2] ? H[2].split(',').map(x => x.trim()).filter(Boolean) : [], bad = m => { throw Error(f + ': ' + m); };
    const L = body.split('\n').map(decl).filter(Boolean); if (!L.length) bad('the arguments block is empty.');
    L.forEach((d, i) => {
      if (!par.includes(d.n)) bad("Identifier '" + d.n + "' must be an input argument."); if (d.n !== par[i]) bad("Wrong order of the arguments block: '" + par[i] + "' expected instead of '" + d.n + "'.");
      if (d.n === 'varargin' && (d.dims || d.ty || d.val.length || d.def !== null)) bad("'varargin' can not have a size, a type, a validator or a default value.");
      if (d.def === null && d.n !== 'varargin' && L.slice(0, i).some(q => q.def !== null)) bad("Default value expected for argument '" + d.n + "'.");
      (d.dims || []).forEach(q => { if (!/^(:|\d+)$/.test(q) && !par.includes(q)) { let v; try { v = evaluate(q); } catch (e) { bad("Wrong size '" + q + "' of argument '" + d.n + "'."); } if (!v || v.b || isStr(v) || !v.d.length) bad("Wrong size '" + q + "' of argument '" + d.n + "'."); } });
      d.val.forEach(q => rule(f, q, d.n, whole, par));
    });
    if (L.length < par.length) bad("Argument '" + par[L.length] + "' is missing in the arguments block.");
    return L;
  }
  const callOf = q => { const m = /^([A-Za-z_%]\w*)\s*(?:\(([\s\S]*)\))?\s*$/.exec(q); return m && { w: m[1], a: m[2] === undefined ? null : splitTop(m[2], ',').map(p => p[0].trim()) }; };
  function rule(f, q, self, text, par) {
    const c = callOf(q); if (!c) throw Error(f + ": syntax error in the validator '" + q + "'.");
    if (!F[c.w] && !FM[c.w] && !funcs.has(c.w) && !new RegExp('\\bfunction\\b[^\\n]*\\b' + c.w + '\\b').test(text || '')) throw Error(f + ": Unknown validation function '" + c.w + "'");
    const R = RULE[c.w]; if (!R) return; const n = c.a ? c.a.length : 1, [lo, hi] = R.n;
    if (n < lo || n > hi) throw Error(f + ': Wrong number of input argument(s): ' + (lo === hi ? lo : 'between ' + lo + ' and ' + hi) + ' expected.');
    (c.a || []).slice(1).forEach(t => { const bare = t.replace(/"[^"]*"|'[^']*'/g, '""'); if ([...bare.matchAll(/(^|[^\w.%])([A-Za-z_%]\w*)\s*\(/g)].some(m => !(par || []).includes(m[2]) && m[2] !== 'this' && (F[m[2]] || FM[m[2]]))) throw Error(f + ': argument must be constant expression.'); if (!/[A-Za-z_]/.test(bare)) { try { evaluate(t); } catch (e) { throw Error(f + ': argument must be constant expression.'); } } });
  }
  window.nlRule = rule;
  /* runs a validator; at(kind) is the start of the message */
  window.nlValid = (q, self, f, at) => {
    const c = callOf(q), t = c.a || [self]; let a; try { a = t.map(x => { const v = evaluate(x); if (v === null) throw Error('no value'); return v; }); } catch (e) { throw Error(f + ': Unable to evaluate argument.\n' + e.message); }
    const R = RULE[c.w]; if (R) { let ok; try { ok = R.t(...a); } catch (e) { ok = false; } if (!ok) throw Error(at(R.k) + R.m(a, t)); return; }
    try { if (funcs.has(c.w)) callUser(c.w, a, 0); else F[c.w](a); } catch (e) { throw Error(at('value') + e.message); }
  };
  const fname = () => { const D = window.__DBG && window.__DBG.stack; return D && D.length ? D[D.length - 1].name : 'arguments'; };
  const tof = v => toS(F.typeof([v])), sizeOf = v => (isStr(v) ? [1, 1] : v.ct === 'list' ? [v.items.length, 1] : v.ty && !v.kind ? F.size([v]).d : [v.r, v.c]);
  window.nlArg = { sizeOf, conv: (v, ty, f) => {
    const T = ty === 'bool' ? 'boolean' : ty === 'int' ? 'int32' : ty === 'uint' ? 'uint32' : ty, no = (x, k) => Error(f + ': Unable to convert ' + (x === undefined ? "'" + tof(v) + "'" : '"' + x + '"') + ' to ' + k + '.'), t = tof(v), k = T === 'boolean' ? 'boolean' : T === 'double' ? 'double' : T === 'string' ? 'string' : 'int';
    if (t === (T === 'double' ? 'constant' : T)) return v; if (v.ct !== undefined && !v.sm || v.fn || v.pl || v.pm || v.cz || v.tm || v.gh !== undefined || v.ty) throw no(undefined, k);
    if (T === 'string') return F.string([v]);
    if (txt(v)) { if (T === 'boolean') throw no(undefined, k); const l = (isStr(v) ? [v.str] : v.items.map(x => x.str)).map(s => { const z = s.trim().replace(/[dD]/, 'e'), x = /^[+-]?%?inf$/i.test(z) ? (z[0] === '-' ? -Infinity : Infinity) : /^%?nan$/i.test(z) ? NaN : Number(z); if (!z || Number.isNaN(x) && !/^%?nan$/i.test(z)) throw no(s, k); return x; }); v = M(isStr(v) ? 1 : v.r, isStr(v) ? 1 : v.c, l); if (T === 'double') return v; }
    if (T === 'boolean') { const l = Array.from(v.d, Number); if (l.some(Number.isNaN)) throw Error(f + ': Unable to convert NaN to boolean.'); return { ...M(v.r, v.c, l.map((x, i) => (x || v.im && v.im[i] ? 1 : 0)), true) }; }
    return F[T]([v]); } };
  F.__argblk = a => {
    const f = fname(), L = BL[a[0].d[0] - 1], at = k => w => f + ': Wrong ' + w + ' for input argument #' + k + ': ';
    L.forEach((d, i) => {
      if (d.n === 'varargin') return; const k = i + 1;
      if (!(ownHas(scope, d.n))) { if (d.def === null) throw Error(f + ': Input argument #' + k + ' (' + d.n + ') is required.'); scope.set(d.n, evaluate(d.def)); }
      let v = scope.get(d.n);
      if (d.ty) { if (TY.test(d.ty)) v = nlArg.conv(v, d.ty, f); else if (window.nlIsa ? !nlIsa(v, d.ty, f) : tof(v) !== d.ty) throw Error(at(k)('type') + d.ty + ' expected.'); }
      if (d.dims) {
        const D = d.dims.map(s => (s === ':' ? null : Array.from(evaluate(s).d))); if (D.length === 1) D.push([1]);
        let [r, c] = sizeOf(v); const ok = (q, n) => q === null || q.includes(n), good = () => ok(D[0], r) && ok(D[1], c), one = q => (q ? q[0] : 1);
        if (!good() && r * c === 1) { v = indexM(v, [M(one(D[0]), 1, Array(one(D[0])).fill(1)), M(1, one(D[1]), Array(one(D[1])).fill(1))]); [r, c] = sizeOf(v); }
        if (!good() && (r === 1 || c === 1) && ok(D[0], c) && ok(D[1], r)) { v = transpose(v); [r, c] = [c, r]; }
        if (!good()) throw Error(f + ': Wrong size of input argument #' + k + ': ' + D.map((q, j) => (q === null ? 'mn'[j] : q.join('|'))).join(' x ') + ' expected.');
      }
      scope.set(d.n, v);
    });
    L.forEach((d, i) => d.val.forEach(q => nlValid(q, d.n, f, at(i + 1)))); return null;
  };
  F.__argblk.__w = 1;
  F.deff = a => { if (a.length < 2 || !isStr(a[0]) || !txt(a[1])) throw Error('deff: Wrong type for input arguments: deff("y=f(x)", "y=x^2") expected.'); execText('function ' + a[0].str.trim() + '\n' + (isStr(a[1]) ? a[1].str : a[1].items.map(x => x.str).join('\n')) + '\nendfunction'); return null; };
  const f2s = F.fun2string; F.fun2string = a => { const v = a[0], n = v && (isStr(v) ? v.str : typeof v.fn === 'object' ? v.fn.name : v.name), s = n && Map.prototype.has.call(funcs, n) && SRC.get(n); if (!s) return f2s(a); const L = s.split('\n').map(STR); return L.length > 1 ? { ct: 'cell', sm: true, r: L.length, c: 1, items: L, names: null, d: [NaN] } : f2s(a); };
  /* validators */
  const RULE = {}, sx = v => (v && v.ob ? v.ty : toS(F.sci2exp([v])));
  const nm = v => (txt(v) ? null : v.d), P = (n, t, m, k = 'value', lo = 1, hi = lo) => { const mm = typeof m === 'function' ? m : () => m; RULE['mustBe' + n] = { t, m: mm, k, n: [lo, hi] }; F['mustBe' + n] = a => { nlValidNow('mustBe' + n, a); return null; }; F['mustBe' + n].__w = 1; };
  const nlValidNow = (n, a) => { const R = RULE[n]; let ok; try { ok = R.t(a[0], a[1], a[2], a[3]); } catch (e) { ok = false; } if (!ok) throw Error(n + ': Wrong ' + R.k + ' for input argument #1: ' + R.m(a, a.map((_, i) => String(i + 1)))); };
  const all = f => v => !!nm(v) && v.ct === undefined && nm(v).every(f), num = v => !txt(v) && v.ct === undefined && !v.fn && !v.b, R = v => (isStr(v) ? 1 : v.r), K = v => (isStr(v) ? 1 : v.c), cmp = f => (v, w) => num(v) && v.d.every((x, i) => f(x, w.d[w.d.length === 1 ? 0 : i])), has = p => { const t = Hooks.fsGet(p); return t !== null && t !== undefined; };
  P('Real', v => num(v) && (!v.im || v.im.every(x => x === 0)), 'Real numbers expected.'); P('Positive', all(x => x > 0), 'Positive numbers expected.'); P('Nonpositive', all(x => x <= 0), 'Non positive numbers expected.'); P('Nonnegative', all(x => x >= 0), 'Non negative numbers expected.'); P('Negative', all(x => x < 0), 'Negative numbers expected.'); P('Nonzero', all(x => x !== 0), 'Zero are not allowed.'); P('Finite', all(Number.isFinite), 'Finite numbers expected.'); P('NonNan', all(x => !Number.isNaN(x)), 'Nan are not allowed.'); P('Integer', all(Number.isInteger), 'Integer numbers expected.'); P('Numeric', num, 'Must be numeric values.', 'type'); P('NumericOrBoolean', v => num(v) || !!v.b, 'Must be numeric values or boolean.', 'type');
  P('Nonempty', v => R(v) * K(v) > 0, 'Must not be empty.', 'type'); P('Nonsparse', v => !v.sp, 'Sparse are not allowed.'); P('Scalar', v => R(v) * K(v) === 1, 'Must be a scalar.', 'type'); P('ScalarOrEmpty', v => R(v) * K(v) <= 1, 'Must be a scalar or empty.', 'type'); P('Vector', v => R(v) === 1 || K(v) === 1, 'Must be a vector.', 'type'); P('Row', v => R(v) === 1, 'Must be a row vector.', 'type'); P('Column', v => K(v) === 1, 'Must be a column vector.', 'type'); P('Square', v => R(v) === K(v), 'Must be a square matrix.', 'type'); P('Text', txt, 'Must be a text.', 'type'); P('TextScalar', v => isStr(v), 'Must be a single text.', 'type'); P('NonzeroLengthText', v => txt(v) && (isStr(v) ? [v] : v.items).every(s => s.str.length), 'Must not be an empty string.', 'type'); P('ValidVariableName', v => isStr(v) && /^[A-Za-z_%#!?$][\w#!?$]*$/.test(v.str), 'Must be a valid variable name.', 'type'); P('File', v => has(v.str), 'Must be a file.', 'type'); P('Folder', v => F.isdir([v]).d[0], 'Must be a folder.', 'type');
  P('GreaterThan', cmp((x, y) => x > y), a => 'Must be > ' + sx(a[1]) + '.', 'value', 2); P('GreaterThanOrEqual', cmp((x, y) => x >= y), a => 'Must be >= ' + sx(a[1]) + '.', 'value', 2); P('LessThan', cmp((x, y) => x < y), a => 'Must be < ' + sx(a[1]) + '.', 'value', 2); P('LessThanOrEqual', cmp((x, y) => x <= y), a => 'Must be <= ' + sx(a[1]) + '.', 'value', 2);
  P('InRange', (v, l, u, o) => { const s = o ? toS(o) : 'inclusive', eL = /^(exclusive|exclude-lower)$/.test(s), eU = /^(exclusive|exclude-upper)$/.test(s); return num(v) && v.d.every(x => (eL ? x > l.d[0] : x >= l.d[0]) && (eU ? x < u.d[0] : x <= u.d[0])); }, a => 'Must be in range [' + sx(a[1]) + ', ' + sx(a[2]) + '].', 'value', 3, 4);
  P('Member', (v, s) => { const l = w => (isStr(w) ? [w.str] : w.items ? w.items.map(x => (x.str !== undefined ? x.str : x.d[0])) : Array.from(w.d)), q = l(s); return l(v).every(x => q.includes(x)); }, a => 'Must be in ' + sx(a[1]) + '.', 'value', 2);
  const isA = (v, t) => { const y = tof(v); return y === t || (t === 'double' && y === 'constant') || (t === 'bool' && y === 'boolean') || (t === 'int' && !!v.it && /^int/.test(y)) || (t === 'uint' && /^uint/.test(y)) || (t === 'struct' && y === 'st') || (t === 'cell' && y === 'ce') || (t === 'function' && (!!v.fn || y === 'fptr')) || (t === 'empty' && v.d && !v.d.length) || (t === 'numeric' && num(v)) || (window.nlIsa && v.ob ? toS(STR(v.ty)) === t || F.isa([v, STR(t)]).d[0] === 1 : false); };
  P('A', (v, t) => (isStr(t) ? [t] : t.items).some(q => isA(v, q.str)), a => 'Must be in ' + sx(a[1]) + '.', 'type', 2); P('SameType', (v, w) => tof(v) === tof(w), (a, t) => 'Must be same type of #' + t[1] + '.', 'type', 2);
  const eqD = (v, w) => { const p = sizeOf(v), q = v === w ? p : txt(w) || w.r !== undefined ? sizeOf(w) : []; return p[0] === q[0] && p[1] === q[1]; }; P('EqualDims', eqD, (a, t) => 'Must be of the same dimensions of #' + t[1] + '.', 'size', 2); P('EqualDimsOrEmpty', (v, w) => R(v) * K(v) === 0 || eqD(v, w), (a, t) => 'Must be of the same dimensions of #' + t[1] + ' or empty.', 'size', 2); P('EqualDimsOrScalar', (v, w) => R(v) * K(v) === 1 || eqD(v, w), (a, t) => 'Must be of the same dimensions of #' + t[1] + ' or scalar.', 'size', 2);
  addHelp(`cat:Programming
arguments|arguments, name (dims) type {validators} = default, ..., end|First block of a function: checks the size, the type and the values of the inputs, converts them and gives default values. One argument on each line.|`);
  addHelp('cat:Programming\n' + [['mustBeReal/mustBeInteger/mustBeFinite/mustBeNonNan/mustBeNumeric/mustBeNumericOrBoolean', 'mustBeInteger(x)', 'Error unless all the values are real, integer, finite...', 'mustBeInteger(3)'], ['mustBePositive/mustBeNonpositive/mustBeNonnegative/mustBeNegative/mustBeNonzero', 'mustBePositive(x)', 'Error unless all the values have this sign.', 'mustBePositive([1 2])'], ['mustBeGreaterThan/mustBeGreaterThanOrEqual/mustBeLessThan/mustBeLessThanOrEqual/mustBeInRange/mustBeMember', 'mustBeGreaterThan(x, a) ; mustBeInRange(x, a, b [, "exclusive"]) ; mustBeMember(x, set)', 'Error unless the values are in the limits or in the set.', 'mustBeInRange(3,1,5)'], ['mustBeNonempty/mustBeScalar/mustBeScalarOrEmpty/mustBeVector/mustBeRow/mustBeColumn/mustBeSquare/mustBeNonsparse', 'mustBeVector(x)', 'Error unless x has this shape.', 'mustBeVector(1:3)'], ['mustBeText/mustBeTextScalar/mustBeNonzeroLengthText/mustBeValidVariableName/mustBeFile/mustBeFolder', 'mustBeText(x)', 'Error unless x is such a text.', 'mustBeText("a")'], ['mustBeA/mustBeSameType/mustBeEqualDims/mustBeEqualDimsOrEmpty/mustBeEqualDimsOrScalar', 'mustBeA(x, types) ; mustBeEqualDims(x, y)', 'Error unless x has one of the types, or the type or size of y.', 'mustBeA(1,"constant")']].map(l => l.join('|')).join('\n'));
  [['mustBeInteger([1 2.5])', 'Integer numbers expected'], ['mustBeInRange([1 5],1,5), mustBeMember("a",["a" "b"]), mustBeA("t",["double" "string"]), mustBeEqualDims([1 2],[3 4]), disp("ok"), mustBeLessThan([1 5],4)', '"ok"\n']].forEach(r => nlTest('~validators', r[0], r[1]));
  const f1 = 'function test(x, y)\narguments\n x (1,10) double {mustBeReal, mustBePositive}\n y double = 1\nend\n disp(size(x), y)\nendfunction\n';
  [[f1 + 'test((1:10)\'), test(42,2)', '1.   10.\n   1.\n   1.   10.\n   2.'], [f1 + 'test()', 'is required'], [f1 + 'test(0:9)', 'argument #1: Positive'], [f1 + 'test(1:10,list(1))', 'Unable to convert'], ['function r=g(a, b)\narguments\n a (:,2) double\n b string {mustBeMember(b, ["u" "v"])} = "v"\nend\n r=b+string(size(a,1))\nendfunction\ndisp(g([1 2;3 4])), disp(g([1 2],"u")), g(1:3)', '"v2"\n  "u1"\n']].forEach(r => nlTest('~arguments', r[0], r[1]));
})();
