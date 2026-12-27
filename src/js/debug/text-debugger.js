/* debug: the command line debugger. After the word debug, every line is a debugger command until quit.
   A program cannot wait for the console while it is stopped, so the commands of a stop are the next lines of the same text; when there are none, a dialog asks for them. */
(function () {
  const D = window.__DBG, B = []; let on = false, busy = false, queue = [], step = null, num = 0;
  const QUIT = { q: 1 }, say = t => Hooks.emit(t + '\n'), rel = (n, l) => { const f = funcs.get(n); return f && f.ln && l ? l - f.ln + 1 : l; };
  const HELP = ' h, help                      this list\n quit, q                      leaves the debugger, and aborts a stopped execution\n where, w, bt                 call stack\n exec, run, e, r COMMAND      executes a command\n disp, print, d, p VAR        value of a variable or an expression\n continue, c                  continues\n abort, a                     aborts the execution\n stepnext, next, sn, n        next instruction of this function\n stepin, in, si               next instruction, also in a called function\n stepout, out, so             back to the calling function\n breakpoint, break, b FUNCTION [LINE ["CONDITION"]]\n delete, del [N]              removes the breakpoints (or number N)\n enable [N], disable [N]\n show, s [N]                  list of the breakpoints';
  const word = t => { const m = /^(\w+)\s*([\s\S]*)$/.exec(t.trim().replace(/[;,]\s*$/, '')); return m ? [m[1], m[2].trim()] : ['', t]; };
  const line = (b, i) => ' ' + String(i + 1).padStart(3) + '  ' + (b.on ? 'enabled ' : 'disabled') + '  ' + b.fn + (b.line ? '  line ' + b.line : '') + (b.cond ? '  if ' + b.cond : '');
  const which = (a, f) => { if (!a) return B.slice().forEach(f); const k = Number(a); if (!Number.isInteger(k) || !B[k - 1]) return say(' There is no breakpoint number ' + a + '.'); f(B[k - 1], k - 1); };
  const stack = () => { const L = []; for (let i = D.stack.length - 1; i >= 0; i--) { const f = D.stack[i]; L.push(' in ' + f.name.padEnd(16) + ' line ' + (f.line ? rel(f.name, f.line) : '?')); } return L.length ? L.join('\n') : ' No execution is stopped.'; };
  const shown = t => { const e0 = ECHO_ALL; ECHO_ALL = true; busy = true; try { execText(t); } finally { ECHO_ALL = e0; busy = false; } };
  /* one command; returns 'go' when the stopped program must go on */
  function command(txt, stopped) {
    const [w, a] = word(txt); if (!w && !txt.trim() || /^\/\//.test(txt.trim())) return;
    say((stopped ? '(break) ' : '(debug) ') + txt.trim());
    const need = () => { if (stopped) return true; say(' No execution is stopped.'); return false; };
    switch (w) {
      case 'h': case 'help': return say(HELP);
      case 'debug': return;
      case 'q': case 'quit': on = false; step = null; if (stopped) throw QUIT; return;
      case 'w': case 'where': case 'bt': return say(stack());
      case 'e': case 'exec': case 'r': case 'run': {
        if (!a) return say(' exec: a command is expected.');
        if (stopped) { try { shown(a); } catch (e) { say(' !--error ' + (e.message || e)); } return; }
        const sc = scope, st = D.stack.length, cd = callDepth; step = null; try { shown(a); } catch (e) { scope = sc; callDepth = cd; D.stack.length = st; if (e === QUIT) say(' Execution aborted.'); else if (e instanceof Error) say(' !--error ' + e.message); else throw e; } finally { step = null; } return;
      }
      case 'd': case 'disp': case 'p': case 'print': try { const v = evaluate(a); say(fmtVal(/^[A-Za-z_%]\w*$/.test(a) ? a : 'ans', v).replace(/\n+$/, '')); } catch (e) { say(' ' + e.message); } return;
      case 'c': case 'continue': return need() ? 'go' : undefined;
      case 'a': case 'abort': if (need()) throw QUIT; return;
      case 'n': case 'sn': case 'next': case 'stepnext': if (need()) { step = { d: D.stack.length }; return 'go'; } return;
      case 'i': case 'in': case 'si': case 'stepin': if (need()) { step = { d: Infinity }; return 'go'; } return;
      case 'o': case 'out': case 'so': case 'stepout': if (need()) { step = { d: D.stack.length - 1 }; return 'go'; } return;
      case 'b': case 'break': case 'breakpoint': {
        const m = /^([A-Za-z_%][\w.]*)(?:\s+(\d+)(?:\s+(.+))?)?$/.exec(a); if (!m) return say(' break: a function name is expected: break function [line ["condition"]]');
        const c = m[3] && m[3].replace(/^(["'])([\s\S]*)\1$/, '$2').replace(/""/g, '"'); B.push({ id: ++num, fn: m[1], line: m[2] ? +m[2] : 0, cond: c || '', on: true }); if (!funcs.has(m[1])) say(' Function ' + m[1] + ' is not defined yet.'); return say(line(B[B.length - 1], B.length - 1));
      }
      case 'del': case 'delete': { if (!a) B.length = 0; else which(a, (b, i) => B.splice(i, 1)); return; }
      case 'enable': return which(a, b => { b.on = true; }); case 'disable': return which(a, b => { b.on = false; });
      case 's': case 'show': if (!B.length) return say(' No breakpoints.'); return which(a, (b, i) => say(line(b, i)));
      default: return say(' Unknown command: ' + w + '. Type h for the list of commands.');
    }
  }
  function stop(why) {
    step = null; const lvl = D.lvl; D.lvl++; let last = why, tr = false; say(why);
    try {
      for (;;) {
        let c; if (queue.length) c = queue.shift();
        else { let q = null; const w = window.wr; try { q = typeof window.prompt === 'function' ? window.prompt(last + '\n(break)  continue, next, in, out, where, disp x, quit', '') : null; } catch (e) { q = null; } if (q === null || q === undefined) { say(' (no more commands: the execution continues)'); return; } c = q; tr = true; void w; }
        let out = ''; const e0 = Hooks.emit; Hooks.emit = t => { out += t; e0(t); }; let r; try { r = command(c, true); } finally { Hooks.emit = e0; } last = out; if (r === 'go') return;
      }
    } finally { D.lvl = lvl; RUN_T0 = Date.now(); void tr; }
  }
  const dbg0 = window.__dbg; window.__dbg = function (n) {
    const r = dbg0.apply(this, arguments); if (!on || D.lvl > 0 || !n.ln || !D.stack.length || n.text === '__cdthis()') return r;
    const f = D.stack[D.stack.length - 1], l = rel(f.name, n.ln), d = D.stack.length;
    let hit = step && d <= step.d; const e = !f.seen; f.seen = true;
    if (!hit) for (const b of B) if (b.on && b.fn === f.name && (b.line ? b.line === l : e)) { let ok = true; if (b.cond) { D.lvl++; try { const v = evaluate(b.cond); ok = !!v && !!v.d && v.d.length > 0 && Array.from(v.d).every(x => x); } catch (x) { ok = false; } finally { D.lvl--; } } if (ok) { hit = true; break; } }
    if (hit) stop(' Stopped in ' + f.name + ', line ' + l + (n.text ? ':  ' + n.text : '')); return r;
  };
  const ex0 = execText; execText = function (s) {
    if (busy || callDepth > 0 || typeof s !== 'string' || !on && !/(^|\n)[ \t]*debug[ \t]*(\n|$)/.test(s)) return ex0(s);
    let L = s.split('\n'); if (!on) { const k = L.findIndex(l => /^\s*debug\s*$/.test(l)); if (blockDepth(L.slice(0, k).join('\n')) > 0) return ex0(s); if (k) ex0(L.slice(0, k).join('\n')); on = true; window.__dbgOn = true; L = L.slice(k + 1); }
    const q0 = queue; queue = L; try { while (on && queue.length) command(queue.shift(), false); const rest = queue; if (!on && rest.length) ex0(rest.join('\n')); } catch (e) { if (e !== QUIT) throw e; } finally { queue = q0; }
  };
  const bd0 = blockDepth; blockDepth = function (s) { return on ? 0 : bd0(s); };
  F.debug = () => { on = true; window.__dbgOn = true; return null; }; F.debug.__w = 1;
  window.nlDebug = { on: () => on, reset: () => { on = false; step = null; B.length = 0; queue = []; } }; (window.nlBeforeTest = window.nlBeforeTest || []).push(window.nlDebug.reset);
  addHelp(`cat:Programming
debug|debug|Text debugger: each following line is one of its commands until quit. break function [line ["condition"]], exec command, where, disp x, next, in, out, continue, abort, show, delete, enable, disable, h. The commands after a stop are the next lines of the same program; typed in the console one by one, a dialog asks for them. The visual debugger is in the Control menu.|`);
  [['function v=%c_cos(val)\n    printf("val : %s\\n", val);\n    v = cos(evstr(val));\nendfunction\nfunction a=test_debug()\n    b = cos("%pi");\n    a = b * 3;\nendfunction\ndebug\ndel\nbreak test_debug\nexec test_debug\nwhere\nstepin\ndisp val\ncontinue\nquit\ndisp("end")', 'Stopped in test_debug, line 2:  b = cos("%pi")\n(break) where\n in test_debug       line 2\n(break) stepin\n Stopped in %c_cos, line 2:  printf("val : %s\\n", val)\n(break) disp val\n val  = \n\n  "%pi"\n(break) continue\nval : %pi\n ans  =\n\n  -3.\n(debug) quit\n  "end"'],
    ['function v=compute(val)\n    v = 1;\n    for i=1:val\nv = v * i;\n    end\nendfunction\ndebug\ndel\nbreak compute 4 "i == 5"\nexec compute(10)\ndisp val\ndisp i\ndisp v\ncontinue\nshow\ndel 1\nshow\nquit', 'val  =\n\n   10.\n(break) disp i\n i  =\n\n   5.\n(break) disp v\n v  =\n\n   24.\n(break) continue\n ans  =\n\n   3628800.\n(debug) show\n   1  enabled   compute  line 4  if i == 5\n(debug) del 1\n(debug) show\n No breakpoints.'],
    ['function b=g(x)\n b=x+1;\nendfunction\nfunction a=f()\n a=g(1);\n a=a*2;\nendfunction\ndebug\ndel\nb f\nr y=f()\nnext\nd a\nabort\nd 1+1\nb g\nr y=f()\nout\nw\nq\ndisp(isdef("y"))', 'Stopped in f, line 3:  a=a*2\n(break) d a\n a  =\n\n   2.\n(break) abort\n Execution aborted.\n(debug) d 1+1\n ans  =\n\n   2.']].forEach(r => nlTest('~debug', r[0], r[1]));
})();
