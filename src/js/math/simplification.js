/* rational simplification after each operation (simp_mode) and the display of exponents (polyDisplay) */
(function () {
  let on = true, uni = false; const strip = c => { c = c.slice(); while (c.length > 1 && c[c.length - 1] === 0) c.pop(); return c; };
  const isZ = c => c.every(x => x === 0);
  window.ratSimp = p => {
    if (!on || !p || !p.pl || p.dn.length < 2 || p.im) return p; const n = strip(p.pl), d = strip(p.dn); if (isZ(n)) return { ...p, pl: [0], dn: [1] };
    if (n.length < 2) return p; const g = pGcd(n, d); if (g.length < 2) return p; const q = pDiv(n, g), r = pDiv(d, g), big = (a, b) => Math.max(...a.map(Math.abs)) > 1e-9 * Math.max(...b.map(Math.abs));
    if ((q[0] && big(q[0], n)) || (r[0] && big(r[0], d))) return p; const fine = c => c.map(x => Math.abs(x - Math.round(x)) < 1e-12 * Math.max(1, Math.abs(x)) ? Math.round(x) : x), o = { ...p, pl: strip(fine(q[1])), dn: strip(fine(r[1])) }; if (o.dn.length === 1) { o.pl = o.pl.map(x => x / o.dn[0]); o.dn = [1]; } return o;
  };
  const p0 = plOp; plOp = function (o, a, b) { return ratSimp(p0(o, a, b)); };
  /* H.num, H.den and H.dt work for every rational, not only for the ones made by syslin */
  const cf = F.__cf; F.__cf = a => { const x = a[0], f = a[1].str; if (x && x.pl && !x.cs) { if (f === 'num') return PLV(x.pl, [1], x.v); if (f === 'den') return PLV(x.dn, [1], x.v); if (f === 'dt') return M(0, 0, []); } return cf(a); };
  const ev = evaluate; evaluate = function (src, c) {
    if (typeof src === 'string' && /\.(num|den|dt)(?!\w)/.test(src)) src = src.replace(/(^|[^\w.%"'])([A-Za-z_]\w*)\.(num|den|dt)(?!\w)/g, (m, p, n, f) => { const v = scope.get(n); return v && (v.pl || v.pm || v.cz) ? p + '__cf(' + n + ',"' + f + '")' : m; });
    return ev(src, c);
  };
  'list tlist mlist struct cell makecell setfield getfield isfield __cf lstcat string isreal ones zeros'.split(' ').forEach(n => { if (F[n]) CPASS.add(n); });
  /* X(k).num on an indexed matrix of rationals */
  const ev2 = evaluate; evaluate = function (src, c) {
    if (typeof src === 'string' && /\)\s*\.(num|den)(?!\w)/.test(src)) { let m; const re = /([A-Za-z_]\w*)\(([^()]*)\)\.(num|den)(?!\w)/g; src = src.replace(re, (z, n, ix, f) => { const v = scope.get(n); return v && (v.pm || v.pl) ? '__cf(' + n + '(' + ix + '),"' + f + '")' : z; }); }
    return ev2(src, c);
  };
  /* scalar^square = expm(log(scalar)*A); square^(non integer) by eigenvalues */
  const pw = power; power = function (a, b) {
    const ok = v => v && !v.fn && !isStr(v) && !v.pl && !v.pm && !v.it && v.d;
    if (ok(a) && ok(b) && !a.sp && !b.sp && !(isS(a) && isS(b))) {
      if (isS(a) && b.r === b.c && b.r > 1) return F.expm([elem(F.log([a]), b, (x, y) => x * y)].map((v, i) => a.d[0] < 0 || a.im || b.im ? matmul(F.log([CX(1, 1, a.d, a.im || [0])]), b) : v));
      if (isS(b) && a.r === a.c && a.r > 1 && (b.im || !Number.isInteger(b.d[0]))) {
        const herm = !a.im && a.d.every((x, i) => Math.abs(x - a.d[(i % a.c) * a.c + Math.floor(i / a.c)]) <= 1e-14 * Math.abs(x)), q = FM.spec([a], 2), V = q[0], n = a.r, l = Array.from({ length: n }, (_, i) => { const re = q[1].d[i * n + i], im = q[1].im ? q[1].im[i * n + i] : 0; return pw(CX(1, 1, [re], [im]), b); });
        const D = CX(n, n, new Array(n * n).fill(0), new Array(n * n).fill(0)), dr = D.d.slice(), di = D.d.slice(); l.forEach((v, i) => { dr[i * n + i] = v.d[0]; di[i * n + i] = v.im ? v.im[0] : 0; });
        const R = matmul(matmul(V, CX(n, n, dr, di)), inv(V)); if (herm && l.every(v => !v.im || Math.abs(v.im[0]) < 1e-14)) return F.real([R]); return F.clean ? (R.im && R.im.every(x => Math.abs(x) < 1e-13 * nlAbsMax(R.d, 0)) ? F.real([R]) : R) : R;
      }
    }
    return pw(a, b);
  };
  [['for a=["ab" "cd"], disp(part(a,1)), end', '"c"'], ['for z=[1+%i 2], disp(imag(z)), end', '1.\n 0.'], ['for b=[%t %f], disp(typeof(b)), end', '"boolean"'], ['for p=[%s %s^2], disp(degree(p)), end', '1.\n 2.'], ['for a="xy", disp(a), end', '"xy"'],
    ['disp([5 6 7](2)), disp([5 6 7]($)), disp([1 (2)])', '6.\n 7.\n   1.   2.'], ['disp(matrix([1 %i;2 3],1,4))', '1.'], ['A=[2 1;1 2]; disp(clean(A^0.5*A^0.5))', '2.   1.\n   1.   2.'], ['disp(2^[1 0;0 3])', '2.   0.\n   0.   8.'], ['x=[1/%s, 1/(%s+1)]; disp(x(2).den)', '1 + s'], ['A=[1 2;0 3]; disp(norm(A^(-0.5)*A^0.5-eye(2,2))<1e-10)', 'T']
  ].forEach(r => nlTest('engine-fixes', r[0], r[1]));
  /* names starting with % are ordinary variables, except the predefined constants */
  { const rc = F.rcond; F.rcond = a => { if (!a[0] || !a[0].im) return rc(a); const n1 = m => { let b = 0; for (let j = 0; j < m.c; j++) { let t = 0; for (let i = 0; i < m.r; i++) t += Math.hypot(m.d[i * m.c + j], m.im ? m.im[i * m.c + j] : 0); b = Math.max(b, t); } return b; }; let v; try { v = inv(a[0]); } catch (e) { return S(0); } const t = 1 / (n1(a[0]) * n1(v)); return S(t === t ? t : 0); }; CPASS.add('rcond'); }
  [['%x_a=3; disp(%x_a+1)', '4.'], ['%ab(2)=3; disp(%ab(2))', '3.'], ['A=[1 2;3 4]; A([],1)=[]; disp(size(A))', '2.   2.'], ['disp(abs(rcond([1 %i;0 1])-0.25)<1e-12)', 'T'], ['try, %pi=3; catch, disp(lasterror()), end', 'permanent']].forEach(r => nlTest('engine-fixes', r[0], r[1]));
  F.simp_mode = a => { const v = BOOL(on); if (a.length) { if (a[0].d.length !== 1 || !a[0].b) throw Error('simp_mode: Wrong type for input argument #1: A boolean expected.'); on = !!a[0].d[0]; return null; } return v; };
  F.polyDisplay = a => { const v = STR(uni ? 'unicode' : 'ascii'); if (!a.length) return v; const m = isStr(a[0]) ? a[0].str : ''; if (m !== 'ascii' && m !== 'unicode') throw Error('polyDisplay: Wrong value for input argument #1: Must be in the set {"ascii","unicode"}.'); uni = m === 'unicode'; return v; };
  const l0 = plLines; plLines = function (c, v) {
    if (!uni) return l0(c, v); let t = '', first = true;
    c.forEach((x, k) => { if (x === 0 && c.length > 1) return; const g = Math.abs(x); t += (first ? (x < 0 ? '-' : '') : x < 0 ? ' - ' : ' + ') + (k > 0 && g === 1 ? '' : fmtPlain(g)) + (k ? v : '') + (k > 1 ? String(k).replace(/\d/g, q => '⁰¹²³⁴⁵⁶⁷⁸⁹'[q]) : ''); first = false; });
    return { txt: t, ex: '' };
  };
  addHelp(`cat:Polynomials
simp_mode|mod = simp_mode() or simp_mode(%t|%f)|Switches the simplification of rationals after each operation on or off.|simp_mode()
polyDisplay|mod = polyDisplay() or previous = polyDisplay("ascii"|"unicode")|Shows the exponents of polynomials on a line above or as Unicode superscripts.|polyDisplay()`);
  [['disp(%s/%s), disp((%s^2-1)/(%s-1))', '1\n   1 + s'], ['simp_mode(%f); a=%s/%s; disp(degree(a.den)), simp_mode(%t); disp(simp_mode())', '1.\n T'], ['polyDisplay("unicode"); disp((1+%s)^4), m=polyDisplay("ascii"); disp(m)', '1 + 4s + 6s² + 4s³ + s⁴\n  "unicode"'], ['h=(1+%s)/(%s^2+3*%s+2); disp(h)', '2 + s'], ['h=(%s+3)/(%s^2+1); disp(coeff(h.num))', '3.   1.']].forEach(r => nlTest('simplification', r[0], r[1]));
})();
