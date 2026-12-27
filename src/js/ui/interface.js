/* ===== Step 168: interface pass – drawn icons, keyboard menus that always fit, column widths, plot-window menus, phone tabs ===== */
(function () {
  if (window.nlHeadless) return;
  const ic = n => '<span class="ic ic-' + n + '" aria-hidden="true"></span>', wide = () => innerWidth > 900;
  const face = (b, icon, text) => { if (!b) return; if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', b.title || text); b.innerHTML = ic(icon) + (text ? '<span class="lb">' + text + '</span>' : ''); };

  /* line markers live in a clipped layer, so that they cannot show outside the editor */
  { const m = document.createElement('div'); m.id = 'marks'; $('#code').prepend(m); ['#curline', '#errline', '#dbgline'].forEach(s => { const e = $(s); if (e) m.appendChild(e); }); }

  /* a panel that opens is brought into view, whoever opens it: its column appears, on a phone its tab is chosen, and the column scrolls to it */
  const tabOf = d => d.parentElement && { left: 'files', right: 'vars' }[d.parentElement.id];
  const reveal = d => {
    const v = tabOf(d); if (!v) return; updateCols(); if (!wide() && document.body.dataset.mv !== v && window.nlSetView) window.nlSetView(v);
    const c = d.parentElement, a = d.getBoundingClientRect(), b = c.getBoundingClientRect(); if (!wide() || a.top < b.top || a.bottom > b.bottom) c.scrollTop += a.top - b.top;
  };
  ['#left', '#right'].forEach(s => $$(s + '>.dock').forEach(d => { let was = d.classList.contains('hide'); new MutationObserver(() => { const now = d.classList.contains('hide'); if (now === was) return; was = now; if (now) updateCols(); else reveal(d); }).observe(d, { attributes: true, attributeFilter: ['class'] }); }));
  const toggle0 = togglePanel;
  togglePanel = function (id, force) { const d = $('#' + id), v = d && tabOf(d); if (force === undefined && v && !wide() && document.body.dataset.mv !== v) force = true; toggle0(id, force); if (force && v) reveal(d); };

  /* debugger buttons: drawn, because some systems show these characters as colored emoji */
  Object.entries({ start: 'M6 5v14M19 5 9 12l10 7z', contback: 'M12 5 3 12l9 7zM21 5l-9 7 9 7z', back: 'M17 5 7 12l10 7z', in: 'M12 3v11M7 10l5 5 5-5M5 20h14', over: 'M4 15a8 8 0 0 1 15-3M20 6v6h-6M12 19h.01', out: 'M12 15V4M7 8l5-5 5 5M5 20h14', cont: 'M12 5l9 7-9 7zM3 5l9 7-9 7z', end: 'M18 5v14M5 5l10 7-10 7z', rerun: 'M19 12a7 7 0 1 1-2-5M19 3v5h-5' })
    .forEach(([k, d]) => { const b = $('[data-dg=' + k + ']'); if (!b) return; b.setAttribute('aria-label', b.title); b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="' + (/z/.test(d) ? 'currentColor' : 'none') + '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>'; });

  /* icons */
  [['new'], ['open'], ['save'], ['run', 'Run'], ['sel', 'Selection'], ['clc'], ['gfx'], ['theme']].forEach(([a, t]) => face($('#toolbar [data-act=' + a + ']'), a, t));
  $$('#toolbar .tb').forEach(b => { if (/^Debug/.test(b.title)) face(b, 'bug', 'Debug'); else if (/^Command palette/.test(b.title)) face(b, 'pal'); });
  face($('#newFileBtn'), 'plus'); face($('#fileImport'), 'up'); face($('#fileExport'), 'down');
  [['code', 'pen'], ['console', 'term'], ['files', 'folder'], ['vars', 'vars']].forEach(([v, i]) => { const b = $('#bnav [data-v=' + v + '] b'); if (b) { b.innerHTML = ic(i); b.parentNode.setAttribute('aria-label', b.nextElementSibling.textContent); } });

  /* menus: position, scrolling, keyboard */
  const mis = () => $$('#menus .mi'), items = m => [...m.querySelectorAll('.dd button')];
  const place = m => {
    const d = m.querySelector('.dd'), r = m.getBoundingClientRect(), top = Math.round(r.bottom);
    d.style.top = top + 'px'; d.style.maxHeight = Math.max(120, innerHeight - top - 8) + 'px';
    d.style.left = Math.max(4, Math.min(r.left, innerWidth - d.offsetWidth - 4)) + 'px';
  };
  const state = m => { const o = m.classList.contains('open'); m.firstChild.setAttribute('aria-expanded', String(o)); if (o) place(m); };
  const closeAll = () => mis().forEach(m => m.classList.remove('open'));
  const watch = new MutationObserver(l => l.forEach(x => state(x.target)));
  const setup = m => {
    m.firstChild.setAttribute('role', 'menuitem'); m.firstChild.setAttribute('aria-haspopup', 'menu'); m.firstChild.setAttribute('aria-expanded', 'false');
    m.querySelector('.dd').setAttribute('role', 'menu'); items(m).forEach(b => { b.setAttribute('role', 'menuitem'); b.tabIndex = -1; });
    watch.observe(m, { attributes: true, attributeFilter: ['class'] });
  };
  /* entries that modules added to MENUS after the menu bar was drawn */
  Object.keys(MENUS).forEach(n => {
    const m = mis().find(x => x.firstChild.textContent === n); if (!m) { if (window.nlMenuAdd) window.nlMenuAdd(n); return; }
    const d = m.querySelector('.dd'), have = new Map([...d.querySelectorAll('button')].map(b => [b.firstChild.textContent, b])); let last = null, line = false;
    MENUS[n].forEach(it => {
      if (it === '-') { line = true; return; }
      let b = have.get(it[0]);
      if (!b) {
        b = document.createElement('button'); b.innerHTML = '<span></span><small></small>'; b.firstChild.textContent = it[0]; b.lastChild.textContent = String(it[1] || '').trim();
        b.onclick = () => { m.classList.remove('open'); it[2](); };
        if (last) last.after(b); else d.prepend(b); if (line && last) last.after(document.createElement('hr'));
      }
      last = b; line = false;
    });
  });
  mis().forEach(setup);
  if (window.nlMenuAdd) { const add = window.nlMenuAdd; window.nlMenuAdd = n => { const m = add(n); setup(m); return m; }; }
  $('#menus').addEventListener('scroll', closeAll); addEventListener('resize', closeAll);
  $('#menus').addEventListener('keydown', e => {
    const m = e.target.closest('.mi'); if (!m) return;
    const all = mis(), k = all.indexOf(m), its = items(m), at = its.indexOf(document.activeElement), open = m.classList.contains('open');
    const go = (n, enter) => { closeAll(); const t = all[(n + all.length) % all.length]; if (enter) { t.classList.add('open'); place(t); items(t)[0].focus(); } else t.firstChild.focus(); };
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!open) go(k, true); else its[(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + its.length) % its.length].focus(); }
    else if (e.key === 'ArrowRight') go(k + 1, open); else if (e.key === 'ArrowLeft') go(k - 1, open);
    else if (e.key === 'Home' && open) its[0].focus(); else if (e.key === 'End' && open) its[its.length - 1].focus();
    else if (e.key === 'Escape' && open) { closeAll(); m.firstChild.focus(); }
    else if (e.key === 'Tab') { closeAll(); return; }
    else if (open && e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const t = its.slice(at + 1).concat(its.slice(0, at + 1)).find(b => b.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (t) t.focus();
    } else return;
    e.preventDefault(); e.stopPropagation();
  });

  /* column widths: drag, arrow keys, double-click for the original width */
  const root = document.documentElement, want = Object.assign({ l: 232, r: 330 }, store.get('numlab_columns', {})), W = Object.assign({}, want);
  const limit = (s, v) => Math.round(Math.max(s === 'l' ? 170 : 230, Math.min(v, innerWidth - (s === 'l' ? W.r : W.l) - 380)));
  const width = (s, v, keep) => { W[s] = limit(s, v); root.style.setProperty(s === 'l' ? '--lw' : '--rw', W[s] + 'px'); if (keep) { want[s] = W[s]; store.set('numlab_columns', want); } };
  [['l', 'szL', 'Width of the file browser', 232], ['r', 'szR', 'Width of the variable browser', 330]].forEach(([s, id, name, std]) => {
    const h = document.createElement('div'); h.id = id; h.className = 'colsz'; h.tabIndex = 0; h.title = 'Drag to resize, double-click to reset';
    h.setAttribute('role', 'separator'); h.setAttribute('aria-orientation', 'vertical'); h.setAttribute('aria-label', name); $('#main').appendChild(h);
    let x0 = 0, w0 = 0, on = false;
    h.addEventListener('pointerdown', e => { on = true; x0 = e.clientX; w0 = W[s]; h.classList.add('drag'); try { h.setPointerCapture(e.pointerId); } catch (_) {} e.preventDefault(); });
    h.addEventListener('pointermove', e => { if (on) width(s, w0 + (s === 'l' ? 1 : -1) * (e.clientX - x0)); });
    const end = () => { if (on) { on = false; h.classList.remove('drag'); width(s, W[s], true); } };
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    h.addEventListener('dblclick', () => width(s, std, true));
    h.addEventListener('keydown', e => { const d = { ArrowLeft: -16, ArrowRight: 16 }[e.key]; if (d) { e.preventDefault(); width(s, W[s] + (s === 'l' ? d : -d), true); } });
  });
  /* a narrow window takes from the right column first; the chosen widths come back when there is room again */
  const fit = () => { if (!wide()) return; const over = Math.max(0, want.l + want.r + 380 - innerWidth), r = Math.max(Math.min(250, want.r), want.r - over); W.l = Math.max(170, want.l - (over - (want.r - r))); W.r = r; width('l', W.l); width('r', W.r); }; fit(); addEventListener('resize', fit);

  /* file list with the keyboard */
  const fl = $('#fileList'); let kb = ''; fl.tabIndex = 0; fl.setAttribute('aria-label', 'Files: arrow keys to choose, Enter to open');
  fl.addEventListener('keydown', e => {
    const rows = [...fl.querySelectorAll('.fi')]; if (!rows.length || e.target !== fl) return;
    let i = rows.findIndex(r => r.dataset.n === kb); if (i < 0) i = rows.findIndex(r => r.classList.contains('sel'));
    if (e.key === 'Enter' && i >= 0) { e.preventDefault(); openDoc(rows[i].dataset.n); return; }
    const n = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: rows.length - 1 }[e.key]; if (n === undefined) return; e.preventDefault();
    const t = rows[Math.max(0, Math.min(rows.length - 1, n))]; rows.forEach(r => r.classList.remove('kb')); t.classList.add('kb'); kb = t.dataset.n; t.scrollIntoView({ block: 'nearest' });
  });
  $('#vq').placeholder = 'Filter variables…'; $('#vq').title = 'Right-click a vector or matrix in the list to plot it';

  /* plot window: tools first, exports and views in two menus */
  const wm = $('#gfx .wm'), by = t => [...wm.children].find(b => b.textContent.trim() === t);
  const group = (name, list) => {
    list = list.filter(Boolean); const g = document.createElement('div'), b = document.createElement('button'), p = document.createElement('div');
    g.className = 'gm'; p.className = 'gp'; b.textContent = name + ' ▾'; b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); p.append(...list); g.append(b, p);
    const show = o => { g.classList.toggle('open', o); b.setAttribute('aria-expanded', String(o)); if (o) { p.style.left = '0'; const r = p.getBoundingClientRect(), w = $('#gfx').getBoundingClientRect(); if (r.right > w.right - 4) p.style.left = Math.round(w.right - 4 - r.right) + 'px'; } };
    b.onclick = () => show(!g.classList.contains('open')); p.addEventListener('click', () => show(false));
    g.addEventListener('keydown', e => { if (e.key === 'Escape' && g.classList.contains('open')) { e.stopPropagation(); show(false); b.focus(); } });
    document.addEventListener('pointerdown', e => { if (!g.contains(e.target)) show(false); }, true); return g;
  };
  const views = group('View', [$('#gfxGrid'), by('⤒ Top'), by('Side'), by('Iso'), by('Clear tips'), $('#gfxClear')]);
  const exps = group('Export', [$('#gfxPng'), by('Export SVG'), by('Export PDF'), $('#gfxCsv'), $('#gfxCopy')]);
  const tools = $$('#gfx .wm .tool'); wm.prepend(...tools, $('#gfxReset'), views, exps, $('#gfxProps'));

  /* dialogs: focus goes in, stays in */
  const mask = $('#mask'), box = $('#modal'); box.tabIndex = -1;
  new MutationObserver(() => { if (mask.classList.contains('on')) setTimeout(() => { if (mask.classList.contains('on') && !box.contains(document.activeElement)) box.focus(); }, 0); }).observe(mask, { attributes: true, attributeFilter: ['class'] });
  mask.addEventListener('keydown', e => {
    if (e.key !== 'Tab') return; const f = [...box.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(x => x.offsetWidth && !x.disabled); if (!f.length) return;
    const a = document.activeElement, first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (a === first || a === box)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });

  /* phone: the Files and Variables tabs always show their panel, also after a start on a narrow screen */
  const panels = { files: 'pFiles', vars: 'pVars' }, sv = window.nlSetView;
  const ensure = v => { const id = panels[v]; if (!wide() && id && $('#' + id).classList.contains('hide')) togglePanel(id, true); };
  if (sv) window.nlSetView = v => { ensure(v); sv(v); };
  $('#bnav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ensure(b.dataset.v); }); ensure(document.body.dataset.mv);
  addNews('Step 172 – Large data and agents', 'Solving, joining and repeating large matrices no longer fails, and norm, rank, cond and svd of large matrices are many times faster. Agents: a cancelled call that was still waiting changes nothing, files made without a window all come along when it opens, and imported files may use old Windows encodings.');
  addNews('Step 171 – Every panel checked', 'Breakpoints, Watch and Debug console also open when the right column was closed. Help pages are easier to read and get more room. Plot properties sit beside the plot. On phones, a panel you open from a menu now comes into view. Script windows, the variable editor, the find bar and the debugger have the new look too.');
  addNews('Step 170 – A new look', 'Calm rounded panels, one accent color taken from the logo, flat toolbar buttons, type labels in the Variable Browser and a cleaner plot window, in light and dark. Without a choice of your own, the theme follows your system. This news panel is now closed at the start: open it under Applications.');
  addNews('Step 169 – Safer files', 'NumLab asks before Import, Save as or Restore backup replaces something, and says so when the browser storage is full. The variable editor keeps integer types and marks wrong cells. CSV import reads quoted cells and decimal commas.');
  addNews('Step 168 – Interface', 'New icons and clearer text. Menus fit any window and work with the arrow keys. Drag the edges of the side columns to resize them. In the plot window, exports and views are in two menus. On phones the Files tab works from the start.');
})();
