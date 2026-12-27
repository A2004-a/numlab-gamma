/* ---------- Step 5: workspace & console tools ---------- */
const encNum = x => Number.isFinite(x) ? x : String(x);
const decNum = x => typeof x === 'string' ? Number(x) : x;
function serVal(v) {
  if (v.fn) return v.name ? { t: 'f', name: v.name } : { t: 'f', params: v.params, body: v.body, cap: Object.fromEntries([...v.cap].filter(kv => !kv[1].fn).map(kv => [kv[0], serVal(kv[1])])) };
  if (isStr(v)) return { t: 's', str: v.str };
  return { t: 'm', r: v.r, c: v.c, d: v.d.map(encNum), b: !!v.b };
}
function desVal(o) {
  if (o.t === 's') return STR(o.str);
  if (o.t === 'f') return o.name ? { r: 1, c: 1, d: [NaN], fn: true, name: o.name } : { r: 1, c: 1, d: [NaN], fn: true, params: o.params, body: o.body, cap: new Map(Object.entries(o.cap || {}).map(kv => [kv[0], desVal(kv[1])])) };
  const m = M(o.r, o.c, o.d.map(decNum)); if (o.b) m.b = true; return m;
}
function wsSave(names) {
  const o = { numlab: 1, vars: {}, funcs: {} }, list = names && names.length ? names : [...globalScope.keys()];
  list.forEach(n => { if (!globalScope.has(n)) throw Error('save: variable not found: ' + n); o.vars[n] = serVal(globalScope.get(n)); });
  if (!names || !names.length) funcs.forEach((f, n) => { o.funcs[n] = f; });
  return JSON.stringify(o);
}
function wsLoad(txt) {
  let o; try { o = JSON.parse(txt); } catch (e) { throw Error('load: not a NumLab Gamma workspace file'); }
  if (!o || !o.vars) throw Error('load: not a NumLab Gamma workspace file');
  Object.entries(o.vars).forEach(kv => globalScope.set(kv[0], desVal(kv[1])));
  Object.entries(o.funcs || {}).forEach(kv => funcs.set(kv[0], kv[1]));
  return Object.keys(o.vars).length;
}
const clsOf = v => v.fn ? 'function' : isStr(v) ? 'string' : v.b ? 'boolean' : 'double';
Object.assign(F, {
  format: a => { const v = a[0]; if (!v) { Hooks.emit(' format: ' + (FMT_DIGITS > 5 ? 'long' : 'short') + ' (' + FMT_DIGITS + ' significant digits)'); return null; } FMT_DIGITS = isStr(v) ? (v.str === 'long' ? 15 : 5) : Math.max(2, Math.min(17, num(v, 'format'))); return null; },
  clear: a => { if (!a.length) scope.clear(); else a.forEach(v => { const n = toS(v); if (!scope.delete(n) && funcs.has(n)) funcs.delete(n); }); return null; },
  whos: () => {
    const rows = [...scope.entries()].sort((p, q) => p[0].localeCompare(q[0]));
    if (!rows.length) { Hooks.emit(' No variables defined.'); return null; }
    let t = ' Name'.padEnd(16) + 'Size'.padEnd(12) + 'Bytes'.padStart(8) + '  Class\n';
    rows.forEach(kv => { const v = kv[1]; t += (' ' + kv[0]).padEnd(16) + (v.r + 'x' + v.c).padEnd(12) + String(isStr(v) ? v.str.length : v.fn ? 0 : v.d.length * 8).padStart(8) + '  ' + clsOf(v) + '\n'; });
    Hooks.emit(t); return null;
  },
  exists: a => { const n = toS(a[0]); return S(scope.has(n) ? 1 : (funcs.has(n) || F[n]) ? 2 : 0); },
  isdef: a => BOOL(scope.has(toS(a[0]))),
  save: a => { if (!a.length) throw Error('save: file name expected'); Hooks.fsPut(toS(a[0]), wsSave(a.slice(1).map(toS))); return null; },
  load: a => { const txt = Hooks.fsGet(toS(a[0])); if (txt === null || txt === undefined) throw Error('load: file not found: ' + toS(a[0])); const n = wsLoad(txt); Hooks.emit(' loaded ' + n + ' variable' + (n === 1 ? '' : 's')); return null; }
});

