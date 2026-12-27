/* ---------- number / matrix formatting (Scilab style) ---------- */
let FMT_DIGITS = 5;
function fmtNum(x) {
  if (Number.isNaN(x)) return 'Nan';
  if (!isFinite(x)) return x < 0 ? '-Inf' : 'Inf';
  if (Number.isInteger(x) && Math.abs(x) < 1e10) return x + '.';
  const ax = Math.abs(x), big = ax >= 1e5 && ax < 1e10;
  const s = parseFloat(x.toPrecision(big ? Math.max(FMT_DIGITS, Math.floor(Math.log10(ax)) + 3) : FMT_DIGITS));
  if (ax >= 1e10 || (Math.abs(s) < 1e-4 && s !== 0)) return s.toExponential(FMT_DIGITS - 1);
  if (Number.isInteger(s)) return s + '.';
  return String(s);
}
function fmtPlain(x) {
  if (Number.isNaN(x)) return 'Nan';
  if (!isFinite(x)) return x < 0 ? '-Inf' : 'Inf';
  return String(parseFloat(x.toPrecision(10)));
}
function fmtBody(m) {
  let cell = m.b ? (x => x ? 'T' : 'F') : fmtNum;
  if (!m.b && m.d.length > 1) {
    const mx = NLMXMAX(m.d.map(x => isFinite(x) ? Math.abs(x) : 0)), eps = mx * 1e-14;
    if (mx > 0) cell = x => (x !== 0 && Math.abs(x) < eps) ? '0.' : fmtNum(x);
  }
  const strs = m.d.map(cell), w = NLMXMAX(strs.map(s => s.length)), lines = [];
  if (!m.b && strs.every(s => /^-?\d+\.\d*$/.test(s) || s==='Inf'||s==='-Inf'||s==='Nan')) {
    const P = strs.map(s => { const n = s[0]==='-'; const t = n ? s.slice(1) : s; const k = t.indexOf('.'); return k<0 ? [n,t,''] : [n,t.slice(0,k),t.slice(k+1)]; });
    const wi = NLMXMAX(P.map(q => q[1].length)) + 1, wf = NLMXMAX(P.map(q => q[2].length)), W = wi + (wf ? wf + 1 : 1);
    const cs = P.map((q, i) => /^[-]?\d/.test(strs[i]) ? ((q[0] ? '-' : '') + q[1]).padStart(wi) + '.' + q[2].padEnd(wf) : strs[i].padStart(W));
    for (let i = 0; i < m.r; i++) lines.push(cs.slice(i * m.c, i * m.c + m.c).map(x => '  ' + x).join(''));
    return lines.join('\n');
  }
  const sp = m.b ? '  ' : '   ';
  for (let i = 0; i < m.r; i++) lines.push(sp + strs.slice(i * m.c, i * m.c + m.c).map(s => s.padStart(w)).join(sp));
  return lines.join('\n');
}
function fmtVal(name, v) {
  if (v.fn) return ' ' + name + '  =\n\n  ' + hdesc(v) + '\n';
  if (isStr(v)) return ' ' + name + '  =\n\n  "' + v.str + '"\n';
  if (!v.d.length) return ' ' + name + '  =\n\n    []\n';
  return ' ' + name + '  =\n\n' + fmtBody(v) + '\n';
}
function dispStr(v) {
  if (v.fn) return hdesc(v);
  if (isStr(v)) return '  "' + v.str + '"';
  if (!v.d.length) return '    []';
  if (isS(v)) return ' ' + (v.b ? (v.d[0] ? 'T' : 'F') : fmtNum(v.d[0]));
  return fmtBody(v);
}
const toS = v => { if (v.fn) return hdesc(v); if (isStr(v)) return v.str; if (isS(v)) return fmtPlain(v.d[0]); throw Error('cannot convert matrix to string'); };

/* step 150: C-exact %g / %G (switches to exponent form when exp < -4 or exp >= precision; trailing zeros dropped unless '#') */
function cG(x, P, up, alt) {
  if (Number.isNaN(x)) return up ? 'NAN' : 'nan';
  if (!isFinite(x)) return (x < 0 ? '-' : '') + (up ? 'INF' : 'inf');
  if (P === 0) P = 1;
  if (x === 0) return alt ? (0).toFixed(P - 1) : '0';
  const ex = Number(x.toExponential(P - 1).split('e')[1]);
  let s;
  if (ex < -4 || ex >= P) {
    let [m, e] = x.toExponential(P - 1).split('e');
    if (!alt && m.indexOf('.') >= 0) m = m.replace(/0+$/, '').replace(/\.$/, '');
    const en = Number(e); s = m + 'e' + (en < 0 ? '-' : '+') + String(Math.abs(en)).padStart(2, '0');
  } else {
    s = x.toFixed(Math.max(0, P - 1 - ex));
    if (!alt && s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
  }
  return up ? s.toUpperCase() : s;
}
function sprintfJS(fmt, args) {
  fmt = fmt.replace(/\\n/g, '\n').replace(/\\t/g, '\t');
  const vals = [];
  args.forEach(a => { if (isStr(a)) vals.push(a.str); else a.d.forEach(x => vals.push(x)); });
  const specRe = /%([-+0 #]*)(\d*|\*)(?:\.(\d+|\*))?(?:hh|h|ll|l|L|z)?([dfisgeEGxXcou%])/g;
  const nspec = (fmt.match(specRe) || []).filter(s => s !== '%%').length;
  let vi = 0, out = '';
  do {
    out += fmt.replace(specRe, (m, fl, w, p, t) => {
      if (t === '%') return '%';
      if (w === '*') { w = String(Math.trunc(Number(vals[vi++]) || 0)); if (+w < 0) { fl += '-'; w = String(-w); } }
      if (p === '*') { p = String(Math.max(0, Math.trunc(Number(vals[vi++]) || 0))); }
      const v = vi < vals.length ? vals[vi++] : '';
      const left = fl.includes('-'), zero = fl.includes('0') && !left, plus = fl.includes('+'), space = fl.includes(' '), isn = typeof v === 'number';
      let s;
      if (t === 'd' || t === 'i' || t === 'u') s = isn ? (Number.isInteger(v) ? String(v) : fmtPlain(v)) : String(v);
      else if (t === 'f') s = Number(v).toFixed(p !== undefined ? +p : 6);
      else if (t === 'e' || t === 'E') { s = Number(v).toExponential(p !== undefined ? +p : 6).replace(/e([+-])(\d)$/, 'e$10$2'); if (t === 'E') s = s.toUpperCase(); }
      else if (t === 'g' || t === 'G') s = cG(Number(v), p !== undefined ? +p : 6, t === 'G', fl.includes('#'));
      else if (t === 'x') s = Math.trunc(Number(v)).toString(16);
      else if (t === 'X') s = Math.trunc(Number(v)).toString(16).toUpperCase();
      else if (t === 'o') s = Math.trunc(Number(v)).toString(8);
      else if (t === 'c') s = isn ? String.fromCharCode(v) : String(v);
      else { s = isn ? fmtPlain(v) : String(v); if (p !== undefined && !isn) s = s.slice(0, +p); }
      const isNumFmt = isn && t !== 's' && t !== 'c';
      if (isNumFmt && !s.startsWith('-')) { if (plus) s = '+' + s; else if (space) s = ' ' + s; }
      if (w && s.length < +w) {
        if (left) s = s.padEnd(+w);
        else if (zero && isNumFmt) { const sg = /^[+\- ]/.test(s) ? s[0] : ''; s = sg + s.slice(sg.length).padStart(+w - sg.length, '0'); }
        else s = s.padStart(+w);
      }
      return s;
    });
  } while (nspec > 0 && vi < vals.length);
  return out;
}

