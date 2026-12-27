/* ---------- Step 6: file & CSV functions ---------- */
const needFile = (n, fn) => { const t = Hooks.fsGet(n); if (t === null || t === undefined) throw Error(fn + ': file not found: ' + n); return t; };
Object.assign(F, {
  help: a => { if (a.length) Hooks.helpTopic(toS(a[0])); else Hooks.help(); return null; },
  apropos: a => { Hooks.apropos(toS(a[0])); return null; },
  csvRead: a => {
    const txt = needFile(toS(a[0]), 'csvRead'), sep = a[1] ? toS(a[1]) : null, rows = [];
    txt.split(/\r?\n/).forEach(line => {
      line = line.trim(); if (!line) return;
      const toks = (sep ? line.split(sep) : line.split(/[,;\t ]+/)).map(t => t.trim());
      if (!rows.length && toks.some(t => t !== '' && Number.isNaN(Number(t)))) return;
      rows.push(toks.map(t => t === '' ? NaN : Number(t)));
    });
    if (!rows.length) return M(0, 0, []);
    const c = rows[0].length; rows.forEach((r, i) => { if (r.length !== c) throw Error('csvRead: inconsistent column count at row ' + (i + 1)); });
    return fromRows(rows);
  },
  csvWrite: a => { const m = a[0]; if (isStr(m) || m.fn) throw Error('csvWrite: numeric matrix expected'); Hooks.fsPut(toS(a[1]), rowsOf(m).map(r => r.map(fmtPlain).join(',')).join('\n') + '\n'); return null; },
  fileread: a => STR(needFile(toS(a[0]), 'fileread')),
  mputl: a => { Hooks.fsPut(toS(a[1]), toS(a[0])); return null; },
  isfile: a => BOOL(Hooks.fsGet(toS(a[0])) !== null && Hooks.fsGet(toS(a[0])) !== undefined),
  deletefile: a => BOOL(Hooks.fsDel(toS(a[0])))
});

