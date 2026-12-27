/* ---------- Step 8: control-flow helpers ---------- */
const fmtMsg = a => (a.length > 1 && isStr(a[0])) ? sprintfJS(a[0].str, a.slice(1)) : toS(a[0]);
Object.assign(F, {
  lasterr: () => STR(lastErr),
  error: a => { if (!a.length) throw Error('error'); throw Error(fmtMsg(a)); },
  warning: a => { if (a.length) Hooks.emit(' WARNING: ' + fmtMsg(a) + '\n', 'info'); return null; },
  assert: a => {
    if (!a.length) throw Error('assert: wrong number of input arguments');
    if (a.length === 1 || isStr(a[1])) { if (!truthy(a[0])) throw Error(a.length > 1 ? a[1].str : 'assert: assertion failed'); return null; }
    const x = a[0], y = a[1], tol = a[2] ? num(a[2], 'assert') : 0;
    const same = !isStr(x) && !isStr(y) && x.r === y.r && x.c === y.c && x.d.every((v, i) => Math.abs(v - y.d[i]) <= tol || v === y.d[i]);
    if (!same) throw Error('assert: observed and expected values differ');
    return null;
  }
});

