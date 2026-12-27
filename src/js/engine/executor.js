/* ---------- block structure ---------- */
const KW = new Set(['for', 'while', 'if', 'elseif', 'else', 'end', 'endfunction', 'function', 'break', 'continue', 'return', 'select', 'switch', 'case', 'try', 'catch']);
function kwOf(text) { const m = text.match(/^[A-Za-z_]\w*/); return m && KW.has(m[0]) ? m[0] : null; }
function parseBlock(st, pos, stops) {
  const nodes = [];
  while (pos.i < st.length) {
    const s = st[pos.i], w = kwOf(s.text);
    if (w && stops.includes(w)) return { nodes: nodes, stop: w };
    pos.i++;
    const splice = rest => { if (rest && rest.trim()) st.splice(pos.i, 0, { text: rest.trim(), sup: s.sup, ln: s.ln }); };
    if (!w) { nodes.push({ t: 'stmt', text: s.text, sup: s.sup, ln: s.ln }); continue; }
    if (w === 'break' || w === 'continue' || w === 'return') { nodes.push({ t: w, ln: s.ln }); continue; }
    if (w === 'for') {
      const m = s.text.match(/^for\s+([A-Za-z_]\w*)\s*=\s*([\s\S]*?)\s*(?:\bdo\b\s*([\s\S]*))?$/);
      if (!m) throw Error('syntax error in for statement');
      splice(m[3]);
      const r = parseBlock(st, pos, ['end']);
      if (r.stop !== 'end') throw Error("syntax error: missing 'end' for 'for'");
      pos.i++;
      nodes.push({ t: 'for', v: m[1], expr: m[2], body: r.nodes, ln: s.ln });
    } else if (w === 'while') {
      const m = s.text.match(/^while\s+([\s\S]*?)\s*(?:\bdo\b\s*([\s\S]*))?$/);
      if (!m) throw Error('syntax error in while statement');
      splice(m[2]);
      const r = parseBlock(st, pos, ['end']);
      if (r.stop !== 'end') throw Error("syntax error: missing 'end' for 'while'");
      pos.i++;
      nodes.push({ t: 'while', cond: m[1], body: r.nodes, ln: s.ln });
    } else if (w === 'if') {
      const branches = []; let elseBody = null;
      const hdr = txt => { const m = txt.match(/^(?:if|elseif)\s+([\s\S]*?)\s*(?:\bthen\b\s*([\s\S]*))?$/); if (!m) throw Error('syntax error in if statement'); return m; };
      let m = hdr(s.text);
      splice(m[2]);
      let cond = m[1];
      let r = parseBlock(st, pos, ['elseif', 'else', 'end']);
      branches.push({ cond: cond, body: r.nodes });
      for (;;) {
        if (r.stop === 'elseif') {
          const hs = st[pos.i++];
          m = hdr(hs.text);
          if (m[2] && m[2].trim()) st.splice(pos.i, 0, { text: m[2].trim(), sup: hs.sup, ln: hs.ln });
          cond = m[1];
          r = parseBlock(st, pos, ['elseif', 'else', 'end']);
          branches.push({ cond: cond, body: r.nodes });
        } else if (r.stop === 'else') {
          const hs = st[pos.i++];
          const rest = hs.text.replace(/^else\b/, '').trim();
          if (rest) st.splice(pos.i, 0, { text: rest, sup: hs.sup, ln: hs.ln });
          r = parseBlock(st, pos, ['end']);
          elseBody = r.nodes;
        } else if (r.stop === 'end') { pos.i++; break; }
        else throw Error("syntax error: missing 'end' for 'if'");
      }
      nodes.push({ t: 'if', branches: branches, else: elseBody, ln: s.ln });
    } else if (w === 'select' || w === 'switch') {
      const m = s.text.match(/^(?:select|switch)\s+([\s\S]+)$/);
      if (!m) throw Error('syntax error in select statement');
      const cases = []; let elseBody = null;
      let r = parseBlock(st, pos, ['case', 'else', 'end']);
      for (;;) {
        if (r.stop === 'case') {
          const hs = st[pos.i++];
          const cm = hs.text.match(/^case\s+([\s\S]*?)\s*(?:\bthen\b\s*([\s\S]*))?$/);
          if (!cm) throw Error('syntax error in case statement');
          if (cm[2] && cm[2].trim()) st.splice(pos.i, 0, { text: cm[2].trim(), sup: hs.sup, ln: hs.ln });
          r = parseBlock(st, pos, ['case', 'else', 'end']);
          cases.push({ val: cm[1], body: r.nodes });
        } else if (r.stop === 'else') {
          const hs = st[pos.i++];
          const rest = hs.text.replace(/^else\b/, '').trim();
          if (rest) st.splice(pos.i, 0, { text: rest, sup: hs.sup, ln: hs.ln });
          r = parseBlock(st, pos, ['end']);
          elseBody = r.nodes;
        } else if (r.stop === 'end') { pos.i++; break; }
        else throw Error("syntax error: missing 'end' for 'select'");
      }
      nodes.push({ t: 'select', expr: m[1], cases: cases, else: elseBody, ln: s.ln });
    } else if (w === 'try') {
      const rest0 = s.text.replace(/^try\b/, '').trim();
      if (rest0) splice(rest0);
      let r = parseBlock(st, pos, ['catch', 'end']);
      const tryBody = r.nodes; let catchBody = null, cv = null;
      if (r.stop === 'catch') {
        const hs = st[pos.i++];
        let rest = hs.text.replace(/^catch\b/, '').trim();
        { const mc = rest.match(/^([A-Za-z_]\w*)\s*(?:[,;]\s*([\s\S]*))?$/); if (mc && !F[mc[1]] && !funcs.has(mc[1])) { cv = mc[1]; rest = (mc[2] || '').trim(); } }
        if (rest) st.splice(pos.i, 0, { text: rest, sup: hs.sup, ln: hs.ln });
        r = parseBlock(st, pos, ['end']);
        catchBody = r.nodes;
      }
      if (r.stop !== 'end') throw Error("syntax error: missing 'end' for 'try'");
      pos.i++;
      nodes.push({ t: 'try', body: tryBody, cv: cv, cbody: catchBody, ln: s.ln });
    } else if (w === 'function') {
      const FRE = /^function\s+(?:(?:\[([^\]]*)\]|([A-Za-z_]\w*))\s*=\s*)?([A-Za-z_%]\w*)\s*(?:\(([^)]*)\))?\s*$/;
      let m = s.text.match(FRE);
      if (!m) { const m2 = s.text.match(/^(function\s+(?:(?:\[[^\]]*\]|[A-Za-z_]\w*)\s*=\s*)?[A-Za-z_%]\w*\s*\([^)]*\))\s+(\S[\s\S]*)$/); if (m2) { m = m2[1].match(FRE); if (m) splice(m2[2]); } }
      if (!m) throw Error('syntax error in function definition');
      const outs = m[1] !== undefined ? m[1].split(/[\s,]+/).filter(Boolean) : (m[2] ? [m[2]] : []);
      const params = m[4] ? m[4].split(',').map(x => x.trim()).filter(Boolean) : [];
      const r = parseBlock(st, pos, ['endfunction', 'end']);
      if (!r.stop) throw Error("syntax error: missing 'endfunction'");
      pos.i++;
      nodes.push({ t: 'func', name: m[3], outs: outs, params: params, body: r.nodes, ln: s.ln });
    } else throw Error("syntax error: unexpected '" + w + "'");
  }
  return { nodes: nodes, stop: null };
}
function blockDepth(text) {
  let depth = 0;
  for (const s of preprocess(text)) {
    const w = kwOf(s.text);
    if (w === 'for' || w === 'while' || w === 'if' || w === 'function' || w === 'select' || w === 'switch' || w === 'try') depth++;
    else if (w === 'end' || w === 'endfunction') depth--;
  }
  return depth;
}
let RUN_T0 = Date.now(), TIME_LIMIT = 10000; /* step 114: time-based guard (ms), see setlimit() */
function tick() {
  if (++opCount > 5e8) throw Error('Execution aborted: too many operations (possible infinite loop).');
  if ((opCount & 2047) !== 0) return;
  if (window.nlStop && window.nlStop()) throw Error('Execution aborted: the agent stopped this run.');
  if (Date.now() - RUN_T0 > TIME_LIMIT) throw Error('Execution aborted: the time limit of ' + (TIME_LIMIT / 1000) + ' s was exceeded (possible infinite loop). Raise it with setlimit(seconds).');
}
function caseMatch(sv, cv) {
  if (cv && cv.ct === 'cell' && !cv.sm) return cv.items.some(x => caseMatch(sv, x)); /* case {1, 3} */
  if (isStr(sv)) return isStr(cv) && cv.str === sv.str;
  if (isStr(cv) || cv.fn || sv.fn) return false;
  if (!sv.d.length) return false;
  return cv.d.some(x => x === sv.d[0]);
}
function execNodes(nodes) {
  for (const n of nodes) {
    tick();
    if (window.__dbgOn) window.__dbg(n);
    try {
      switch (n.t) {
        case 'stmt': runStatement(n.text, n.sup || (callDepth > 0 && !ECHO_ALL)); break;
        case 'if': {
          let done = false;
          for (const b of n.branches) if (window.__cond(b.cond)) { execNodes(b.body); done = true; break; }
          if (!done && n.else) execNodes(n.else);
          break;
        }
        case 'for': {
          const v = evaluate(n.expr);
          if (v && v.ct === 'list') { /* for x = list(...): x takes each element in turn */
            for (const item of v.items) { tick(); scope.set(n.v, item); try { execNodes(n.body); } catch (e) { if (e === BRK) break; if (e === CONT) continue; throw e; } }
            break;
          }
          if (v === null) throw Error('for: invalid range');
          if (isStr(v) || v.sm || v.im || v.b || v.pm || v.cz || v.pl || v.fn) { /* strings, complex numbers, booleans and polynomials keep their type */
            const nc = isStr(v) && !v.sm || v.pl || v.fn ? 1 : v.c;
            for (let q = 0; q < nc; q++) {
              tick(); scope.set(n.v, nc === 1 && v.r <= 1 ? v : indexM(v, ['all', S(q + 1)]));
              try { execNodes(n.body); } catch (e) { if (e === BRK) break; if (e === CONT) continue; throw e; }
            }
            break;
          }
          const ncol = v.r === 1 ? v.d.length : v.c;
          for (let q = 0; q < ncol; q++) {
            const cval = v.r === 1 ? S(v.d[q]) : M(v.r, 1, Array.from({ length: v.r }, (_, i) => v.d[i * v.c + q]));
            if (v.it) cval.it = v.it;
            tick(); scope.set(n.v, cval);
            try { execNodes(n.body); } catch (e) { if (e === BRK) break; if (e === CONT) continue; throw e; }
          }
          break;
        }
        case 'while': {
          while (window.__cond(n.cond)) {
            tick();
            try { execNodes(n.body); } catch (e) { if (e === BRK) break; if (e === CONT) continue; throw e; }
          }
          break;
        }
        case 'select': {
          const sv = evaluate(n.expr);
          if (sv === null) throw Error('select: invalid expression');
          let hit = false;
          for (const c of n.cases) {
            const cv = evaluate(c.val);
            if (cv !== null && caseMatch(sv, cv)) { execNodes(c.body); hit = true; break; }
          }
          if (!hit && n.else) execNodes(n.else);
          break;
        }
        case 'try': {
          try { execNodes(n.body); }
          catch (e) {
            if (e === BRK || e === CONT || e === RET || !(e instanceof Error)) throw e;
            const q = errNorm(e); lastErr = q.msg; errNum = q.n; errLn = e.ln || 0;
            const eo0 = window.__errEo ? window.__errEo(e, q) : { message: lastErr, identifier: '', number: errNum, line: e.ln || 0, func: '', stack: [] }; window.__lastEo = eo0; if (n.cv) { const sv = STR(lastErr); sv.eo = eo0; scope.set(n.cv, sv); }
            if (n.cbody) execNodes(n.cbody);
          }
          break;
        }
        case 'break': throw BRK;
        case 'continue': throw CONT;
        case 'return': throw RET;
        case 'func': funcs.set(n.name, n); break;
      }
    } catch (e) { if (e instanceof Error && e.ln === undefined) e.ln = n.ln; if (e instanceof Error && e.stk === undefined && window.__DBG) e.stk = window.__DBG.stack.map(f => ({ name: f.name, line: f.line })); if (e instanceof Error && e.top === undefined && window.__DBG && window.__DBG.stack.length === 0) e.top = n.ln; if (e instanceof Error && window.__dbgErr) window.__dbgErr(e, n); throw e; }
  }
}
function callUser(name, args, nargout) {
  const f = funcs.get(name);
  const saved = scope;
  try {
    if (++callDepth > (window.nlDepth ? window.nlDepth.max : 150)) throw Error('Recursion too deep in function ' + name);
    if (args.length > f.params.length) throw Error('Wrong number of input arguments in ' + name);
    scope = new Map();
    scope.set('nargin', S(args.length)); scope.set('nargout', S(nargout));
    f.params.forEach((p, k) => { if (args[k] !== undefined) scope.set(p, args[k]); });
    try { execNodes(f.body); } catch (e) { if (e !== RET) throw e; }
    return f.outs.slice(0, Math.max(nargout, 1)).map(o => {
      if (!scope.has(o)) throw Error('Undefined variable: ' + o + ' (output of ' + name + ')');
      return scope.get(o);
    });
  } finally { scope = saved; callDepth--; }
}
function execText(text) {
  const st = preprocess(text);
  const r = parseBlock(st, { i: 0 }, []);
  try { execNodes(r.nodes); } catch (e) { if (e !== RET) throw e; }
}
function runScript(text) { opCount = 0; callDepth = 0; RUN_T0 = Date.now(); scope = globalScope; execText(text); }
/*ENGINE_END*/

