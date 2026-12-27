/* Everything an AI agent can do with NumLab Gamma, as plain functions with JSON in and JSON out.
   The live window (agent/agent-bridge.js) and the headless engine (server/headless-worker.mjs) both call NLagent.call(). */
(function () {
  const live = !window.__NUMLAB_HEADLESS;
  const fail = m => { throw Error(m); };
  const str = (v, n) => (typeof v === 'string' ? v : fail(n + ' must be a string'));
  const varName = n => (/^[A-Za-z_%][\w%]*$/.test(n) ? n : fail('Not a valid variable name: ' + n));
  const fileName = n => { str(n, 'name'); if (!n.trim() || n.length > 200 || /[\0\n\r]/.test(n)) fail('Not a valid file name.'); return n.replace(/^\/home\/user\/numlab-gamma\//, ''); };
  const findFile = n => { n = fileName(n); return Object.hasOwn(files, n) ? n : Object.hasOwn(files, n + '.sce') ? n + '.sce' : fail('No such file: ' + n + '. Use list_files to see the names.'); };
  const needWindow = () => { if (!live) fail('This needs the NumLab Gamma window. Call open_app first.'); };
  const cap = (t, max) => { max = Math.min(Math.max(+max || 20000, 200), 200000); return t.length <= max ? t : t.slice(0, max >> 1) + '\n… ' + (t.length - max) + ' characters left out …\n' + t.slice(-(max >> 1)); };

  let failure = null;
  { const o = reportError; reportError = function (e, isScript, name) { failure = { message: String(errNorm(e).msg), line: (e && e.ln) || undefined, file: isScript ? name : undefined }; return o.apply(this, arguments); }; }

  /* ---- values as JSON ---- */
  const num = x => (Number.isFinite(x) ? x : String(x).replace('Infinity', 'Inf'));
  function toJSON(v, left = { n: 2000 }) {
    if (!v) return undefined;
    if (v.fn) return undefined;
    if (isStr(v)) return v.str;
    if (v.sm) return Array.from({ length: v.r }, (_, i) => v.items.slice(i * v.c, (i + 1) * v.c).map(x => x.str));
    if (v.ct === 'struct' && v.names && v.gh === undefined && !v.xml) { const o = {}; v.names.forEach((n, k) => { o[n] = toJSON(v.items[k], left); }); return o; }
    if (v.ct === 'list' && v.items) return v.items.map(x => toJSON(x, left));
    if (v.im && v.d && v.im.length === v.d.length && !v.dims && v.ct === undefined && !v.pl && !v.pm && !v.ss) { const p = d => toJSON({ r: v.r, c: v.c, d }, left), real = p(v.d), imag = p(v.im); return real === undefined || imag === undefined ? undefined : { real, imag }; }
    if (v.ct === 'cell' && v.items && v.items.length === v.r * v.c) return Array.from({ length: v.r }, (_, i) => v.items.slice(i * v.c, (i + 1) * v.c).map(x => { const j = toJSON(x, left); return j === undefined ? null : j; }));
    if (v.pl && !v.pm && !v.im && !v.pli && v.pl.every(x => typeof x === 'number')) { const den = v.dn && v.dn.every(x => typeof x === 'number') ? v.dn : null; if (!v.dn || den) return den && !(den.length === 1 && den[0] === 1) ? { numerator_coefficients: v.pl.map(num), denominator_coefficients: den.map(num) } : { coefficients: v.pl.map(num) }; } /* lowest power first */
    if (v.ct !== undefined || v.pl || v.pm || v.ss || v.cs || v.im || v.dims || !v.d) return undefined;
    if ((left.n -= v.d.length) < 0) return undefined;
    const f = v.b ? x => x !== 0 : num;
    if (v.d.length === 1) return f(v.d[0]);
    return Array.from({ length: v.r }, (_, i) => Array.from(v.d.slice(i * v.c, (i + 1) * v.c), f));
  }
  const SPECIAL = Object.assign(Object.create(null), { Inf: Infinity, '-Inf': -Infinity, NaN: NaN });
  function fromJSON(x) {
    if (x && typeof x === 'object' && !Array.isArray(x)) { const names = Object.keys(x); names.forEach(n => (/^[A-Za-z_]\w*$/.test(n) ? n : fail('Not a valid field name: ' + n))); return { ct: 'struct', r: 1, c: 1, items: names.map(n => fromJSON(x[n])), names, d: [NaN] }; }
    if (typeof x === 'number') return S(x);
    if (typeof x === 'boolean') return BOOL(x);
    if (typeof x === 'string') return x in SPECIAL ? S(SPECIAL[x]) : STR(x);
    if (Array.isArray(x)) {
      const rows = x.length && Array.isArray(x[0]) ? x : [x], c = rows[0].length;
      if (!rows.every(r => Array.isArray(r) && r.length === c)) fail('Every row of a matrix must have the same length.');
      const all = rows.flat();
      if (!all.length) return M(0, 0, []);
      if (all.every(v => typeof v === 'string') && !all.every(v => v in SPECIAL)) return all.length === 1 ? STR(all[0]) : { ct: 'cell', sm: true, r: rows.length, c, items: all.map(STR), names: null, d: [NaN] };
      if (all.every(v => typeof v === 'boolean')) return M(rows.length, c, all.map(Number), true);
      const nums = all.map(v => (typeof v === 'number' ? v : SPECIAL[v])); if (nums.every(v => v !== undefined)) return M(rows.length, c, nums);
      fail('A matrix must hold only numbers, only strings or only booleans.');
    }
    fail('value must be a number, a string, a boolean, a matrix (array of rows) or an object.');
  }
  const describe = (n, v) => ({ name: n, type: v.sp ? 'sparse' : v.dims ? 'hypermat' : varType(v), ...(v.dims ? { size: Array.from(v.dims) } : { rows: v.r, columns: v.c }), value: String(varVal(v)).slice(0, 120) });
  const vars = () => [...globalScope].map(([n, v]) => describe(n, v));

  /* ---- running code ---- */
  /* A dialog of the browser locks the window until somebody clicks. While an agent works, questions are answered from its list, or stop the run at once. */
  function answering(list, f) {
    const old = [window.prompt, window.confirm, window.alert], left = [...(list || [])], note = t => wr(t + '\n', 'info');
    const next = q => { if (!left.length) throw Error('The code asks the user a question and has no answer: ' + String(q).trim().replace(/\s+/g, ' ').slice(0, 200) + '. Pass the replies in answers, one text for each question.'); const w = left.shift(); if (w === null) return null; /* Cancel; the example test uses it */ const v = String(w); note(String(q).trim().split('\n').pop() + ' ' + v); return v; };
    window.prompt = q => { const v = next(q), b = v !== null && String(q).split('\n').map(l => /^(\d+) = (.*)$/.exec(l)).find(m => m && m[2].toLowerCase() === v.trim().toLowerCase()); return b ? b[1] : v; };
    window.confirm = q => { const v = String(next(q)).trim().toLowerCase(), b = /OK = (.*?) {3}Cancel = (.*)$/.exec(String(q)); return b && b[1].toLowerCase() === v ? true : b && b[2].toLowerCase() === v ? false : /^(y|yes|ok|1|true|%t)$/.test(v); };
    window.alert = q => note(String(q));
    try { const r = f(); return left.length && r ? { ...r, unused_answers: left.length } : r; } finally { [window.prompt, window.confirm, window.alert] = old; }
  }
  const run = (code, o = {}) => answering(o.answers, () => runNow(code, o));
  function runNow(code, { timeout_seconds, show = true, max_chars, file } = {}) {
    str(code, 'code');
    const limit = TIME_LIMIT, before = new Map(globalScope), w0 = wr, t0 = performance.now(); let text = '';
    if (timeout_seconds !== undefined) { if (!(timeout_seconds >= 1 && timeout_seconds <= 600)) fail('timeout_seconds must be between 1 and 600.'); TIME_LIMIT = timeout_seconds * 1000; }
    if (live && show) { if (!atStart) wr('\n'); wr('agent --> ' + (file ? "exec('" + file + "', -1)" : code) + '\n', 'in'); }
    failure = null;
    const o = live && show ? w0 : () => {}, start = atStart; atStart = true;
    wr = function (t, c) { if (t) { text += t; o.call(this, t, c); atStart = String(t).endsWith('\n'); } };
    try { execUI(code, !!file, file); } finally { wr = w0; TIME_LIMIT = limit; if (!show) atStart = start; }
    const changed = [...globalScope].filter(([n, v]) => before.get(n) !== v).map(([n]) => n), removed = [...before.keys()].filter(n => !globalScope.has(n));
    return { ok: !failure, output: cap(text.replace(/^\n+|\s+$/g, '').replace(/^(at line .*\n)\1{3,}/gm, (all, l) => l + '… the same line ' + (all.length / l.length - 1) + ' more times …\n'), max_chars), ...(failure && { error: failure }), changed_variables: changed, ...(removed.length && { removed_variables: removed }), figure_has_content: hasFigure(), milliseconds: Math.round(performance.now() - t0) };
  }
  const hasFigure = () => !!(fig && fig.axs && fig.axs.some(a => a && ((a.series && a.series.length) || a.image || (a.sc3 && a.sc3.length))));

  /** Shows figure n for the time of f, then the figure the user had. */
  function onFigure(n, f) {
    const drawn = () => nlFigs.ids().filter(k => { nlFigs.sel(k); return hasFigure(); }), cur = nlFigs.cur();
    try {
      if (n !== undefined) { if (!nlFigs.ids().includes(n)) fail('There is no figure ' + n + '. Figures: ' + (nlFigs.ids().join(', ') || 'none') + '.'); nlFigs.sel(n); }
      if (!hasFigure()) { const l = drawn(); fail((n === undefined ? 'The current figure' : 'Figure ' + n) + ' is empty. ' + (l.length ? 'Pass figure: ' + l[l.length - 1] + ' for one with a plot (' + l.join(', ') + ').' : 'Draw something first, for example plot(1:10).')); }
      return f();
    } finally { if (nlFigs.cur() !== cur) nlFigs.sel(cur); }
  }

  /* ---- files ---- */
  const docOf = n => docs.findIndex(d => d.name === n);
  const docText = i => (i === act ? ta.value : docs[i].text), unsaved = i => docText(i) !== lf(String(files[docs[i].name] ?? ''));
  const lf = t => t.replace(/\r\n?/g, '\n'); /* the editor keeps only \n, so files do too */
  function put(n, text, force) {
    text = lf(text);
    const i = docOf(n);
    if (i >= 0 && unsaved(i) && docText(i) !== text && !force) fail(n + ' has unsaved changes in the editor. Ask the user to save it, or pass overwrite_unsaved: true to replace them.');
    files[n] = text; saveFS();
    if (i >= 0) { docs[i].text = text; docs[i].dirty = false; if (i === act) { const p = ta.selectionStart, s = ta.scrollTop; ta.value = text; ta.selectionStart = ta.selectionEnd = Math.min(p, text.length); renderEditor(); updatePos(); ta.scrollTop = s; } renderTabs(); }
    renderFiles();
  }
  const isDemo = n => [DEFAULT_FILES, window.NLDEMOS || {}].some(l => Object.hasOwn(l, n) && files[n] === l[n]);

  const commands = () => Object.entries(MENUS).flatMap(([m, list]) => list.filter(x => Array.isArray(x)).map(x => ({ command: m + ' > ' + x[0], shortcut: (x[1] || '').trim() || undefined, go: x[2] })));
  const PANELS = { files: 'pFiles', editor: 'pEditor', console: 'pConsole', variables: 'pVars', history: 'pHist', news: 'pNews', help: 'pHelp' };

  const OPS = {
    info: () => ({ app: 'NumLab Gamma', version: VERSION, functions: Object.keys(F).length + NLMACROS.names().length, variables: globalScope.size, files: Object.keys(files).length }),
    run_code: a => run(a.code, a),
    run_file: a => { const n = findFile(a.name), i = docOf(n); return run(i >= 0 ? docText(i) : files[n], { ...a, file: n }); },
    check_code: a => { if ((a.code === undefined) === (a.name === undefined)) fail('Pass either code or name.'); const code = a.name ? (docOf(findFile(a.name)) >= 0 ? docText(docOf(findFile(a.name))) : files[findFile(a.name)]) : str(a.code, 'code'); const l = nlCheck(code); return { ok: !l.some(x => x.sev === 'error'), problems: l.slice(0, 100).map(x => ({ line: x.ln, column: x.col, severity: x.sev, message: x.msg })) }; },
    list_variables: () => ({ variables: vars() }),
    get_variable: a => { const n = varName(a.name), v = globalScope.get(n); if (!v) fail('Undefined variable: ' + n); return { ...describe(n, v), json: toJSON(v), text: cap(fmtVal(n, v), a.max_chars) }; },
    set_variable: a => { const n = varName(a.name); if (n[0] === '%') fail('Names that start with % are reserved.'); globalScope.set(n, fromJSON(a.value)); refreshVars(); return describe(n, globalScope.get(n)); },
    clear_variables: a => { const l = a.names && a.names.length ? a.names.map(varName) : [...globalScope.keys()], gone = l.filter(n => globalScope.delete(n)); refreshVars(); return { cleared: gone }; },
    list_files: a => ({ files: Object.keys(files).filter(n => a.include_demos || !isDemo(n)).sort().map(n => ({ name: n, characters: String(files[n]).length, ...(docOf(n) >= 0 && { open_in_editor: true, unsaved_changes: unsaved(docOf(n)) }) })), demo_files_hidden: a.include_demos ? 0 : Object.keys(files).filter(isDemo).length }),
    read_file: a => { const n = findFile(a.name), t = String(files[n]), l = t.split('\n'), s = Math.max(1, a.start_line || 1), i = docOf(n); return { name: n, lines: l.length, content: cap(a.start_line || a.line_count ? l.slice(s - 1, a.line_count ? s - 1 + a.line_count : undefined).join('\n') : t, a.max_chars || 100000), ...(i >= 0 && unsaved(i) && { unsaved_editor_content: cap(docText(i), 100000) }) }; },
    file_text: a => { const n = a.exact ? (Object.hasOwn(files, a.name) ? a.name : fail('No such file.')) : findFile(a.name); return { name: n, content: String(files[n]) }; },
    new_files: () => { const l = Object.keys(files).filter(n => files[n] !== base[n]).map(name => ({ name, content: String(files[name]) })); base = { ...files }; return { files: l }; },
    write_file: a => { const n = fileName(a.name), had = Object.hasOwn(files, n); put(n, str(a.content, 'content'), a.overwrite_unsaved); if (a.open && live) openDoc(n); return { name: n, created: !had, characters: files[n].length }; },
    edit_file: a => { const n = findFile(a.name), t = lf(String(files[n])), o = lf(str(a.old_text, 'old_text')); if (!o) fail('old_text is empty.'); const k = t.split(o).length - 1; if (!k) fail('old_text was not found in ' + n + '.'); if (k > 1 && !a.replace_all) fail('old_text occurs ' + k + ' times in ' + n + '. Add more context, or pass replace_all: true.'); put(n, t.split(o).join(str(a.new_text, 'new_text')), a.overwrite_unsaved); return { name: n, replacements: k }; },
    rename_file: a => { const n = findFile(a.name), m = fileName(a.new_name); if (Object.hasOwn(files, m)) fail(m + ' already exists.'); files[m] = files[n]; delete files[n]; const i = docOf(n); if (i >= 0) docs[i].name = m; saveFS(); renderTabs(); renderFiles(); return { name: m }; },
    delete_file: a => { const n = findFile(a.name), i = docOf(n); if (i >= 0 && unsaved(i) && !a.overwrite_unsaved) fail(n + ' has unsaved changes in the editor.'); delete files[n]; saveFS(); if (i >= 0) closeDoc(i, true); renderFiles(); return { deleted: n }; },
    get_figure: a => onFigure(a.figure, () => {
      if (a.format === 'svg' || !live) return { svg: NLsvg() };
      const o = NLexp.big(Math.min(3, Math.max(1, a.scale || 1.5))); return { png: o.c.toDataURL('image/png').split(',')[1], width: o.c.width, height: o.c.height };
    }),
    search_help: a => {
      const q = str(a.query, 'query').toLowerCase().split(/\s+/).filter(Boolean), seen = new Set(); if (!q.length) fail('query is empty.');
      /* all words must match; when no page has them all, pages with some of them are listed */
      let miss = -1; const score = d => q.reduce((s, w) => { const n = d.name.toLowerCase(); return s < 0 ? s : n === w ? s + 100 : n.startsWith(w) ? s + 40 : n.includes(w) ? s + 20 : (d.desc + ' ' + d.cat + ' ' + d.sig).toLowerCase().includes(w) ? s + 5 : miss < 0 ? -1 : s; }, 0);
      const hits = () => Object.values(DOC).map(d => [score(d), d]).filter(x => x[0] >= miss + 1); let list = hits(); if (!list.length && q.length > 1) { miss = 0; list = hits(); }
      return { ...(miss === 0 && list.length && { note: 'No page has all the words. These have some of them.' }), results: list.sort((x, y) => y[0] - x[0] || x[1].name.localeCompare(y[1].name)).filter(x => { const k = x[1].sig + x[1].desc; return !seen.has(k) && seen.add(k); }).slice(0, Math.min(a.limit || 20, 100)).map(x => ({ name: x[1].name, signature: x[1].sig, description: x[1].desc })) };
    },
    get_help: a => { const n = str(a.name, 'name').trim(), d = Object.hasOwn(DOC, n) ? DOC[n] : null, src = NLMACROS.source(n); if (!d && !src && !F[n] && !FM[n]) { const near = OPS.search_help({ query: n.slice(0, Math.max(3, n.length - 1)), limit: 5 }).results.map(r => r.name); fail('No function named ' + n + '.' + (near.length ? ' Similar: ' + near.join(', ') + '.' : '') + ' Try search_help.'); } return { name: n, ...(d ? { category: d.cat, signature: d.sig, description: d.desc, example: d.ex } : { description: 'This function exists but has no help page.' }), ...(src && { scilab_source: src }) }; },
    get_app_state: a => {
      needWindow(); const t = out.textContent;
      return { ...OPS.info(), theme: document.documentElement.dataset.theme || document.body.dataset.theme || undefined, status: $('#stState').textContent, panels: Object.fromEntries(Object.entries(PANELS).map(([k, id]) => [k, !$('#' + id).classList.contains('hide')])),
        editor: { tabs: docs.map((d, i) => ({ name: d.name, active: i === act, unsaved_changes: unsaved(i) })), ...(act >= 0 && { cursor_line: ta.value.slice(0, ta.selectionStart).split('\n').length, selection: cap(ta.value.slice(ta.selectionStart, ta.selectionEnd), 4000) }) },
        figure_has_content: hasFigure(), console_tail: t.slice(-(Math.min(a.console_chars || 3000, 50000))) };
    },
    open_in_editor: a => { needWindow(); const n = findFile(a.name); openDoc(n); if (a.line) nlGoTo(a.line, 1); return { opened: n }; },
    set_panel: a => { needWindow(); const id = PANELS[a.panel]; if (!id) fail('panel must be one of ' + Object.keys(PANELS).join(', ')); togglePanel(id, !!a.visible); return { panel: a.panel, visible: !!a.visible }; },
    list_commands: a => { needWindow(); const q = (a.query || '').toLowerCase(); return { commands: commands().filter(c => c.command.toLowerCase().includes(q)).map(({ command, shortcut }) => ({ command, shortcut })) }; },
    run_command: a => { needWindow(); const c = commands().find(x => x.command === a.command); if (!c) fail('No such command: ' + a.command + '. Use list_commands for the exact names.'); answering([], c.go); return { ran: a.command }; }
  };
  let base = null; /* the files a fresh engine starts with */
  window.NLagent = { ops: Object.keys(OPS), call: (op, args) => { base ||= live ? {} : { ...files }; return Object.hasOwn(OPS, op) ? OPS[op](args || {}) : fail('Unknown operation: ' + op); } };
})();
addNews('NumLab Gamma 0.0.1','New name and a new engine room: closer Scilab behavior (operator ^, sizes, strings, struct arrays, polynomial matrices, function values), 223 more Scilab functions with help pages, much faster console output and typing in long scripts, and agent control: Claude Code, Codex and OpenCode can run code, edit files and look at figures in this window through MCP. Start it with "npm start"; the chip in the status bar shows the link and pauses it.');
