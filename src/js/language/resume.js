/* [a, b] = resume(x, y) and [a, b] = return(x, y): leave the function and define a and b in the calling function */
(function () {
  let box = null; const cu = callUser;
  callUser = function (name, args, nout) {
    const up = box, mine = box = { names: [], vals: [] }; let r;
    try { r = cu(name, args, nout); } catch (e) { if (!mine.names.length || !/\(output of /.test(String(e && e.message))) throw e; r = []; } finally { box = up; }
    mine.names.forEach((n, k) => setVar(n, mine.vals[k])); return r;
  };
  const rs = runStatement; runStatement = function (s, sup) {
    const m = /^\s*(?:\[([^\]]*)\]|([A-Za-z_%]\w*))\s*=\s*(?:resume|return)\s*\(([\s\S]*)\)\s*$/.exec(s); if (!m) return rs(s, sup);
    const names = (m[1] === undefined ? m[2] : m[1]).split(/[\s,]+/).filter(Boolean), vals = splitTop(m[3], ',').map(p => evaluate(p[0])); if (names.length !== vals.length) throw Error('resume: Wrong number of input arguments: ' + names.length + ' expected.');
    if (!box) { names.forEach((n, k) => setVar(n, vals[k])); return; } box.names.push(...names); box.vals.push(...vals); throw RET;
  };
  addHelp('cat:Programming\nresume|[x1, x2] = resume(a1, a2)|Leaves a function and defines x1, x2 in the calling function; return(a1, a2) does the same.|function fr(), [u,v]=resume(3,4), endfunction; fr(); u+v');
  [['function fr(a), b=a+1; zz1=resume(b); disp("no"), endfunction; fr(4); disp(zz1)', '5.'], ['function fr(), [u1,v1]=return(3,"q"), endfunction; fr(); disp(u1), disp(v1)', '3.\n  "q"'], ['s=struct("q",[3 4]); disp(list(1,s)(2).q), disp((s).q(2)), disp([%t;%f]\')', '   3.   4.\n 4.\n  T  F\n'], ['function y=g1(), k1(); y=w1+1, endfunction; function k1(), w1=resume(9), endfunction; disp(g1())', '10.']].forEach(r => nlTest('resume', r[0], r[1]));
})();
