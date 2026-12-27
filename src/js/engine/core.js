/*ENGINE_START*/
/* ===================== NumLab Gamma engine (no DOM access) ===================== */
/* the largest absolute value, at least low. Math.max(...list) must not be used for data: long lists overflow the call stack */
function nlAbsMax(a,low){let m=low;for(let i=0,n=a.length;i<n;i++){const v=Math.abs(a[i]);if(v!==v)return NaN;if(v>m)m=v;}return m;}
function NLMXMAX(a){let m=-Infinity;for(let i=0,n=a.length;i<n;i++){const v=+a[i];if(v!==v)return NaN;if(v>m)m=v;}return m;}
function NLMXMIN(a){let m=Infinity;for(let i=0,n=a.length;i<n;i++){const v=+a[i];if(v!==v)return NaN;if(v<m)m=v;}return m;}
const VERSION = '__VERSION__'; /* from package.json, set by the build */
const LAUNCH_DATE = '31 October 2026';
const Hooks = {
  emit(){}, write(){}, clc(){}, fig(){}, help(){},
  fsGet(){ return null; }, fsList(){ return []; }, fsPut(){}, fsDel(){ return false; }, helpTopic(){}, apropos(){}
};
const fig = { rows: 1, cols: 1, cur: 0, axs: [] };
function blankAx() { return { series: [], title: '', xlabel: '', ylabel: '', legend: null, grid: false, xl: null, yl: null, logx: false, logy: false, texts: [], image: null, equal: false, view: null }; }
const AX = () => fig.axs[fig.cur] || (fig.axs[fig.cur] = blankAx());

const M = (r, c, d, b) => { const o = { r: r, c: c, d: d }; if (b) o.b = true; return o; };
const S = v => M(1, 1, [v]);
const OWN = new WeakSet(); /* step 112: matrices that exactly one variable owns (safe to mutate in place) */
const BOOL = v => M(1, 1, [v ? 1 : 0], true);
const STR = s => ({ str: String(s), r: 1, c: 1, d: [NaN] });
const isStr = v => !!v && v.str !== undefined;
const isS = m => !isStr(m) && m.r === 1 && m.c === 1;

class FScope extends Map { constructor(p) { super(); this.up = p; } has(k) { return super.has(k) || (this.up ? this.up.has(k) : false); } get(k) { return super.has(k) ? super.get(k) : (this.up ? this.up.get(k) : undefined); } }
const ownHas = (m, k) => Map.prototype.has.call(m, k);
let scope = new Map();
const globalScope = scope;
const funcs = new Map();
/* Scilab prints nothing for unsuppressed statements inside a function. The debugger prompt sets ECHO_ALL to print them. */
let ECHO_ALL = false;
let opCount = 0, callDepth = 0, tic0 = Date.now(), lastErr = '', errNum = 0, errLn = 0, lastWarn = '', warnOn = true;
function errNorm(e) { return { n: 999, msg: (e && e.message) || String(e) }; }
function elemK(msg, a, b, f) { return elem(a, b, f); }
const strLike = v => isStr(v) || (!!v && v.sm === true);
function strAdd(l, r) { return STR(toS(l) + toS(r)); }
const BRK = { brk: 1 }, CONT = { cont: 1 }, RET = { ret: 1 };

function elem(a, b, f) {
  if (isStr(a) || isStr(b) || a.fn || b.fn) throw Error('operation not defined for strings or function handles');
  if (isS(a) && isS(b)) return S(f(a.d[0], b.d[0]));
  if (isS(a)) return M(b.r, b.c, b.d.map(x => f(a.d[0], x)));
  if (isS(b)) return M(a.r, a.c, a.d.map(x => f(x, b.d[0])));
  if (a.r !== b.r || a.c !== b.c) throw Error('Inconsistent dimensions: ' + a.r + 'x' + a.c + ' vs ' + b.r + 'x' + b.c);
  return M(a.r, a.c, a.d.map((x, i) => f(x, b.d[i])));
}
const map = (a, f) => { if (isStr(a)) throw Error('wrong type of argument (string)'); return M(a.r, a.c, a.d.map(f)); };
function matmul(a, b) {
  if (isStr(a) || isStr(b) || a.fn || b.fn) throw Error('operation not defined for strings or function handles');
  if (isS(a) || isS(b)) return elem(a, b, (x, y) => x * y);
  if (a.c !== b.r) throw Error('Inconsistent multiplication: ' + a.r + 'x' + a.c + ' * ' + b.r + 'x' + b.c);
  const d = new Array(a.r * b.c).fill(0);
  for (let i = 0; i < a.r; i++) for (let j = 0; j < b.c; j++) {
    let s = 0; for (let k = 0; k < a.c; k++) s += a.d[i * a.c + k] * b.d[k * b.c + j];
    d[i * b.c + j] = s;
  }
  return M(a.r, b.c, d);
}
function transpose(a) {
  if (isStr(a)) return a;
  const d = [];
  for (let j = 0; j < a.c; j++) for (let i = 0; i < a.r; i++) d.push(a.d[i * a.c + j]);
  return M(a.c, a.r, d);
}
function inv(a) {
  if (a.r !== a.c) throw Error('inv: matrix must be square');
  const n = a.r, A = [];
  for (let i = 0; i < n; i++) A.push([...a.d.slice(i * n, i * n + n), ...Array.from({ length: n }, (_, j) => i === j ? 1 : 0)]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-12) throw Error('inv: matrix is singular to working precision');
    [A[c], A[p]] = [A[p], A[c]];
    const pv = A[c][c];
    for (let j = 0; j < 2 * n; j++) A[c][j] /= pv;
    for (let r = 0; r < n; r++) if (r !== c) {
      const f = A[r][c];
      if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j];
    }
  }
  return M(n, n, A.flatMap(r => r.slice(n)));
}
function det(a) {
  if (a.r !== a.c) throw Error('det: matrix must be square');
  const n = a.r, A = [];
  for (let i = 0; i < n; i++) A.push(a.d.slice(i * n, i * n + n));
  let d = 1;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-14) return 0;
    if (p !== c) { [A[c], A[p]] = [A[p], A[c]]; d = -d; }
    d *= A[c][c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / A[c][c];
      for (let j = c; j < n; j++) A[r][j] -= f * A[c][j];
    }
  }
  return d;
}
function power(a, b) {
  if (isStr(a) || isStr(b) || a.fn || b.fn) throw Error('operation not defined for strings or function handles');
  if (isS(a) && isS(b)) return S(Math.pow(a.d[0], b.d[0]));
  if (isS(b) && a.r === a.c && Number.isInteger(b.d[0])) {
    let n = b.d[0];
    if (n < 0) { a = inv(a); n = -n; }
    let res = M(a.r, a.c, Array.from({ length: a.r * a.c }, (_, i) => (Math.floor(i / a.c) === i % a.c ? 1 : 0)));
    for (let k = 0; k < n; k++) res = matmul(res, a);
    return res;
  }
  throw Error('^: use .^ for element-wise power, or an integer exponent on a square matrix');
}
function range(a, s, b) {
  const lo = a.d[0], st = s.d[0], hi = b.d[0];
  if (st === 0) throw Error('range: step cannot be zero');
  const n = Math.floor((hi - lo) / st + 1e-10), d = [];
  if (n > 5e7) throw Error('Range with too many elements: ' + (Number.isFinite(n) ? n + 1 : 'an endless range') + '.');
  for (let k = 0; k <= n; k++) d.push(lo + k * st);
  const rm = M(1, d.length, d), itp = a.it || b.it || (s.it && s.it); if (itp) rm.it = itp;
  return rm;
}
/* a plotting function has no value as a statement; after x = plot(...) its new handles are the value */
function nlNoVal(t) { const g = window.nlGfx; if (g && new RegExp('^\\s*' + g.name + '\\b').test(t)) return g.h; throw Error('Expression has no value'); }
function hcat(list) {
  if (list.length === 1) return list[0];
  if (list.every(isStr)) return STR(list.map(x => x.str).join(''));
  if (list.some(isStr)) throw Error('cannot mix strings and numbers in a matrix');
  const r = list[0].r;
  list.forEach(m => { if (m.r !== r) throw Error('inconsistent row dimensions in [ ]'); });
  const c = list.reduce((s, m) => s + m.c, 0), d = [];
  for (let i = 0; i < r; i++) for (const m of list) for (let k = i * m.c, e = k + m.c; k < e; k++) d.push(m.d[k]);
  return M(r, c, d);
}
function vcat(list) {
  if (list.length === 1) return list[0];
  const c = list[0].c;
  list.forEach(m => { if (m.c !== c) throw Error('inconsistent column dimensions in [ ]'); });
  return M(list.reduce((s, m) => s + m.r, 0), c, list.flatMap(m => m.d));
}
/* positions of the true elements, counted down the columns as every linear index is */
const maskIdx = v => {
  const o = [];
  if (v.r < 2 || v.c < 2) v.d.forEach((x, q) => { if (x !== 0) o.push(q + 1); });
  else for (let j = 0; j < v.c; j++) for (let i = 0; i < v.r; i++) if (v.d[i * v.c + j] !== 0) o.push(j * v.r + i + 1);
  return o;
};
const lin2d = (m, k) => (m.r > 1 && m.c > 1) ? (k % m.r) * m.c + Math.floor(k / m.r) : k;
function indexM(m, args) {
  if (isStr(m)) {
    /* a text is one element, as in Scilab: s(1), s(:), s($), s(1,:) are s; s([1 1]) repeats it */
    if (!args.length) return m; if (args.length > 2 && args.slice(2).some(a => a !== 'all' && !(a.d && a.d.length === 1 && a.d[0] === 1))) throw Error('Invalid index.');
    const ks = args.slice(0, 2).map(a => { if (a === 'all') return 1; if (isStr(a) || !a.d) throw Error('Invalid index.'); const v = a.b ? maskIdx(a) : a.d; if (v.some(x => x !== 1)) throw Error('Invalid index.'); return v.length; });
    const r = args.length > 1 ? ks[0] : args[0] !== 'all' && args[0].c === 1 && args[0].r > 1 ? ks[0] : 1, c = args.length > 1 ? ks[1] : args[0] !== 'all' && args[0].c === 1 && args[0].r > 1 ? 1 : ks[0];
    if (r * c === 1) return m; if (!r || !c) return M(0, 0, []); return { ct: 'cell', sm: true, r, c, items: Array.from({ length: r * c }, () => STR(m.str)), names: null, d: [NaN] };
  }
  const allIdx = n => Array.from({ length: n }, (_, i) => i + 1);
  const chk = (i, n) => { if (!Number.isInteger(i) || i < 1 || i > n) throw Error('Index out of bounds: ' + i); return i - 1; };
  if (args.length === 0) return m;
  if (args.length === 1) {
    const a0 = args[0];
    if (a0 !== 'all' && isStr(a0)) throw Error('Invalid index.');
    const idx = a0 === 'all' ? allIdx(m.d.length) : a0.b ? maskIdx(a0) : a0.d;
    const n = m.d.length, d = idx.map(i => m.d[lin2d(m, chk(i, n))]);
    if (a0 === 'all') return M(d.length, 1, d, m.b);
    if (!d.length) return M(0, 0, []);
    const mask = a0.b && a0.r > 1 && a0.c > 1 && m.r > 1 && m.c > 1;
    return (m.c === 1 && m.r > 1) || mask ? M(d.length, 1, d, m.b) : M(1, d.length, d, m.b);
  }
  if (args.length === 2) {
    const rs = args[0] === 'all' ? allIdx(m.r) : args[0].b ? maskIdx(args[0]) : args[0].d, cs = args[1] === 'all' ? allIdx(m.c) : args[1].b ? maskIdx(args[1]) : args[1].d, d = [];
    rs.forEach(i => cs.forEach(j => d.push(m.d[chk(i, m.r) * m.c + chk(j, m.c)])));
    return M(rs.length, cs.length, d, m.b);
  }
  throw Error('only 1 or 2 indices are supported');
}
function compare(op, l, r) {
  if (isStr(l) || isStr(r)) {
    if (isStr(l) && isStr(r)) {
      const eq = l.str === r.str;
      if (op === '==') return BOOL(eq);
      if (op === '~=' || op === '<>') return BOOL(!eq);
    }
    if (op === '==') return BOOL(false);
    if (op === '~=' || op === '<>') return BOOL(true);
    throw Error('comparison not defined for these operands');
  }
  const fs = { '==': (x, y) => x === y, '~=': (x, y) => x !== y, '<>': (x, y) => x !== y, '<': (x, y) => x < y, '>': (x, y) => x > y, '<=': (x, y) => x <= y, '>=': (x, y) => x >= y };
  const res = elem(l, r, (x, y) => fs[op](x, y) ? 1 : 0);
  res.b = true; return res;
}
const truthy = v => isStr(v) ? true : v.d.length > 0 && v.d.every(x => x !== 0 && !Number.isNaN(x));

