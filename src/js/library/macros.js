/* Library functions written in the Scilab language (src/macros/*.sci). They are parsed on first use, survive
   "clear", and a user function of the same name takes priority over them. */
(function () {
  const FILES = __MACRO_FILES__;
  const LIB = new Map(), get0 = Map.prototype.get, has0 = Map.prototype.has;
  /* functions that earlier modules defined as ordinary user functions belong to the library */
  for (const [n, f] of funcs) LIB.set(n, { node: f });
  funcs.clear();
  const parse = src => parseBlock(preprocess(src), { i: 0 }, []).nodes.find(n => n.t === 'func');
  const NAME = /^function\s+(?:(?:\[[^\]]*\]|[A-Za-z_]\w*)\s*=\s*)?([A-Za-z_%]\w*)/;
  let cat = 'Library';
  for (const [file, text] of Object.entries(FILES)) {
    const help = []; let cur = null;
    for (const line of text.split('\n')) {
      let m;
      if (cur) { cur.push(line); if (/^endfunction\b/.test(line)) { const s = cur.join('\n'), n = NAME.exec(s)[1]; if (!(n in F) && !(n in FM)) LIB.set(n, { src: s, file }); cur = null; } continue; }
      if (NAME.test(line)) { cur = [line]; continue; }
      if ((m = /^\/\/@ cat:(.*)$/.exec(line))) cat = m[1].trim();
      else if ((m = /^\/\/@ (.+)$/.exec(line))) help.push(m[1]);
      else if ((m = /^\/\/! (.+) => (.*)$/.exec(line))) nlTest('macros:' + file.replace('.sci', ''), m[1], m[2].replace(/\\n/g, '\n'));
    }
    if (help.length) addHelp('cat:' + cat + '\n' + help.join('\n'));
  }
  const lib = n => { const e = LIB.get(n); if (!e) return undefined; if (!e.node) e.node = parse(e.src); return e.node; };
  funcs.get = function (n) { const f = get0.call(this, n); return f !== undefined ? f : lib(n); };
  funcs.has = function (n) { return has0.call(this, n) || LIB.has(n); };
  window.NLMACROS = { names: () => [...LIB.keys()].filter(n => n[0] !== '%'), file: n => { const e = LIB.get(n); return e && e.file ? e.file : null; }, source: n => { const e = LIB.get(n); return e ? e.src || null : null; } };
  const complete0 = window.COMPLETE_EXTRA; window.COMPLETE_EXTRA = () => [...(complete0 ? complete0() : []), ...window.NLMACROS.names()];
})();
