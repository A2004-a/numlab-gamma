/* ---- editor tools: find/replace, comment, indent, pairs, autocomplete ---- */
const ac = { open: false, items: [], sel: 0, start: 0 };
let fmatches = [], fidx = -1;
function ins(text, s0, e0) {
  ta.focus(); ta.setSelectionRange(s0, e0);
  const ok = document.execCommand && (text === '' ? document.execCommand('delete') : document.execCommand('insertText', false, text));
  if (!ok) { ta.setRangeText(text, s0, e0, 'end'); ta.dispatchEvent(new Event('input')); }
}
let _lh = 0, _lhT = 0;
const lineH = () => { const t = performance.now(); if (!_lh || t - _lhT > 1500) { _lh = parseFloat(getComputedStyle(ta).lineHeight) || 20; _lhT = t; } return _lh; };
function updateCurLine() { schedEd(); }
function updateCurLineNow() {
  const el = $('#curline'); if (!el) return;
  if (act < 0) { el.style.display = 'none'; return; }
  const ln = ta.value.slice(0, ta.selectionStart).split('\n').length - 1, lh = lineH();
  el.style.display = 'block'; el.style.height = lh + 'px'; el.style.top = (8 + ln * lh - ta.scrollTop) + 'px';
}
function bracketPair() {
  const v = ta.value, p = ta.selectionStart; if (ta.selectionEnd !== p || v.length > 150000) return null;
  const OPEN = '([', CLOSE = ')]';
  for (const q of [p - 1, p]) {
    const ch = v[q]; if (ch === undefined) continue;
    const oi = OPEN.indexOf(ch), ci = CLOSE.indexOf(ch);
    if (oi >= 0) { let d = 0; for (let i = q; i < v.length && i < q + 20000; i++) { const c = v[i]; if (c === ch) d++; else if (c === CLOSE[oi]) { d--; if (d === 0) return [q, i]; } } }
    else if (ci >= 0) { let d = 0; for (let i = q; i >= 0 && i > q - 20000; i--) { const c = v[i]; if (c === ch) d++; else if (c === OPEN[ci]) { d--; if (d === 0) return [i, q]; } } }
  }
  return null;
}
function renderFL() {
  const v = ta.value, marks = [];
  fmatches.slice(0, 3000).forEach((m, k) => marks.push({ i: m.i, l: m.len, c: k === fidx ? 'cur' : 'm' }));
  const bp = act >= 0 ? bracketPair() : null; if (bp) bp.forEach(q => marks.push({ i: q, l: 1, c: 'bm' }));
  if (!marks.length) { fl.innerHTML = ''; return; }
  marks.sort((a, b) => a.i - b.i);
  let o = '', last = 0;
  for (const mk of marks) { if (mk.i < last) continue; o += esc(v.slice(last, mk.i)) + '<mark class="' + mk.c + '">' + esc(v.slice(mk.i, mk.i + mk.l)) + '</mark>'; last = mk.i + mk.l; }
  fl.innerHTML = o + esc(v.slice(last)) + '\n';
}
function fRegex() {
  const q = $('#fq').value; if (!q) return null;
  try { return new RegExp($('#fre').checked ? q : q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $('#fcase').checked ? 'g' : 'gi'); } catch (e) { return null; }
}
function refreshFind() {
  if ($('#fbar').hidden) { if (fmatches.length) { fmatches = []; fidx = -1; } renderFL(); return; }
  const re = fRegex(); fmatches = [];
  if (re) { let m; const v = ta.value; while ((m = re.exec(v)) && fmatches.length < 5000) { if (!m[0].length) { re.lastIndex++; continue; } fmatches.push({ i: m.index, len: m[0].length }); } }
  const p = ta.selectionStart; fidx = fmatches.findIndex(m => m.i >= p); if (fidx < 0 && fmatches.length) fidx = 0;
  $('#fcount').textContent = $('#fq').value ? (fmatches.length ? (fidx + 1) + ' of ' + fmatches.length : 'No results') : '';
  renderFL();
}
function scrollToPos(pos) {
  const ln = ta.value.slice(0, pos).split('\n').length - 1, lh = lineH(), top = ln * lh;
  if (top < ta.scrollTop + lh || top > ta.scrollTop + ta.clientHeight - 3 * lh) ta.scrollTop = Math.max(0, top - ta.clientHeight / 2);
}
function findStep(dir) {
  if (!fmatches.length) return;
  fidx = (fidx + dir + fmatches.length) % fmatches.length;
  const m = fmatches[fidx]; ta.setSelectionRange(m.i, m.i + m.len); scrollToPos(m.i); syncScroll();
  $('#fcount').textContent = (fidx + 1) + ' of ' + fmatches.length; renderFL();
}
function openFind(rep) {
  if (act < 0) return;
  $('#fbar').hidden = false; $('#frow2').hidden = !rep;
  const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  if (sel && !sel.includes('\n')) $('#fq').value = sel;
  $('#fq').focus(); $('#fq').select(); refreshFind();
}
function closeFind() { $('#fbar').hidden = true; refreshFind(); ta.focus(); }
function replaceOne() {
  if (fidx < 0 || !fmatches.length) return;
  const m = fmatches[fidx], re = fRegex(); let rep = $('#frep').value;
  if ($('#fre').checked && re) { re.lastIndex = 0; const r = new RegExp(re.source, re.flags.replace('g', '')); rep = ta.value.slice(m.i, m.i + m.len).replace(r, rep); }
  ins(rep, m.i, m.i + m.len);
  $('#fq').focus();
  const at = m.i + rep.length; refreshFind(); fidx = fmatches.findIndex(x => x.i >= at); if (fidx < 0 && fmatches.length) fidx = 0;
  if (fmatches.length) findStep(0);
}
function replaceAll() {
  const re = fRegex(); if (!re || !fmatches.length) return;
  const rep = $('#frep').value, n = fmatches.length, v = ta.value;
  const out = $('#fre').checked ? v.replace(re, rep) : v.replace(re, () => rep);
  ins(out, 0, v.length); $('#fq').focus(); refreshFind();
  $('#fcount').textContent = n + ' replaced';
}
$('#fq').addEventListener('input', () => { refreshFind(); findStep(0); });
$('#fq').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); } else if (e.key === 'Escape') closeFind(); });
$('#frep').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); replaceOne(); } else if (e.key === 'Escape') closeFind(); });
$('#fcase').onchange = $('#fre').onchange = () => { refreshFind(); findStep(0); };
$('#fnext').onclick = () => findStep(1); $('#fprev').onclick = () => findStep(-1);
$('#fclose').onclick = closeFind; $('#frone').onclick = replaceOne; $('#frall').onclick = replaceAll;

function gotoLine() {
  if (act < 0) return;
  askName('Go to line', '1', v => {
    const n = Math.max(1, parseInt(v, 10) || 1), lines = ta.value.split('\n'), ln = Math.min(n, lines.length);
    const pos = lines.slice(0, ln - 1).reduce((s, l) => s + l.length + 1, 0);
    setTimeout(() => { ta.focus(); ta.setSelectionRange(pos, pos); scrollToPos(pos); syncScroll(); updatePos(); }, 0);
  });
}
function selLines() {
  const v = ta.value, s0 = ta.selectionStart, e0 = ta.selectionEnd, ls = v.lastIndexOf('\n', s0 - 1) + 1;
  let le = v.indexOf('\n', e0 > s0 && v[e0 - 1] === '\n' ? e0 - 1 : e0); if (le < 0) le = v.length;
  return { ls: ls, le: le, text: v.slice(ls, le) };
}
function replaceLines(f) {
  const r = selLines(), out = r.text.split('\n').map(f).join('\n');
  ins(out, r.ls, r.le); ta.setSelectionRange(r.ls, r.ls + out.length);
}
function toggleComment() {
  if (act < 0) return;
  const r = selLines(), lines = r.text.split('\n'), body = lines.filter(l => l.trim());
  const allC = body.length && body.every(l => /^\s*\/\//.test(l));
  const minInd = Math.min(...body.map(l => l.match(/^\s*/)[0].length), 1e9);
  replaceLines(l => !l.trim() ? l : allC ? l.replace(/^(\s*)\/\/ ?/, '$1') : l.slice(0, minInd) + '// ' + l.slice(minInd));
}
const indentSel = () => replaceLines(l => '    ' + l);
const outdentSel = () => replaceLines(l => l.replace(/^(?: {1,4}|\t)/, ''));

function acWord() { const p = ta.selectionStart, m = ta.value.slice(0, p).match(/[A-Za-z_%][\w]*$/); return m ? { w: m[0], start: p - m[0].length } : null; }
function acHide() { ac.open = false; $('#acpop').hidden = true; }
function acRender() {
  const pop = $('#acpop');
  pop.innerHTML = ac.items.map((n, k) => '<div data-k="' + k + '"' + (k === ac.sel ? ' class="on"' : '') + '>' + esc(n) + '</div>').join('');
  const on = pop.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
}
function acShow(force) {
  const w = acWord();
  if (!w || (!force && w.w.length < 2)) { acHide(); return; }
  const opts = COMPLETE().filter(n => n.startsWith(w.w) && n !== w.w).slice(0, 40);
  if (!opts.length) { acHide(); return; }
  ac.items = opts; ac.sel = 0; ac.start = w.start; ac.open = true;
  const pop = $('#acpop'); pop.hidden = false; acRender();
  const cs = getComputedStyle(ta), lh = lineH(), c2 = document.createElement('canvas').getContext('2d');
  c2.font = cs.fontSize + ' ' + cs.fontFamily;
  const pre = ta.value.slice(0, ta.selectionStart), ln = pre.split('\n').length - 1, col = w.start - (pre.lastIndexOf('\n') + 1);
  pop.style.left = Math.max(0, 10 + col * c2.measureText('M').width - ta.scrollLeft) + 'px';
  let top = 8 + (ln + 1) * lh - ta.scrollTop;
  if (top + pop.offsetHeight > $('#code').clientHeight) top = Math.max(0, 8 + ln * lh - ta.scrollTop - pop.offsetHeight);
  pop.style.top = top + 'px';
}
function acAccept() {
  const w = acWord(), item = ac.items[ac.sel]; if (!w || !item) { acHide(); return; }
  acHide(); ins(item, w.start, ta.selectionStart);
}
$('#acpop').addEventListener('mousedown', e => { const d = e.target.closest('[data-k]'); if (d) { e.preventDefault(); ac.sel = +d.dataset.k; acAccept(); } });

const PAIRS = { '(': ')', '[': ']', '"': '"' };
ta.addEventListener('keydown', e => {
  const k = e.key, mod = e.ctrlKey || e.metaKey, v = ta.value, s0 = ta.selectionStart, e0 = ta.selectionEnd;
  if (ac.open) {
    if (k === 'ArrowDown') { e.preventDefault(); ac.sel = (ac.sel + 1) % ac.items.length; acRender(); return; }
    if (k === 'ArrowUp') { e.preventDefault(); ac.sel = (ac.sel - 1 + ac.items.length) % ac.items.length; acRender(); return; }
    if (k === 'Enter' || k === 'Tab') { e.preventDefault(); acAccept(); return; }
    if (k === 'Escape') { e.preventDefault(); acHide(); return; }
  }
  if (mod && k.toLowerCase() === 'f') { e.preventDefault(); openFind(false); return; }
  if (mod && k.toLowerCase() === 'h') { e.preventDefault(); openFind(true); return; }
  if (mod && k.toLowerCase() === 'g') { e.preventDefault(); gotoLine(); return; }
  if (mod && k === '/') { e.preventDefault(); toggleComment(); return; }
  if (mod && k === ' ') { e.preventDefault(); acShow(true); return; }
  if (mod && k === 'Enter') { e.preventDefault(); runDoc(); return; }
  if (k === 'Escape' && !$('#fbar').hidden) { closeFind(); return; }
  if (k === 'Tab') {
    e.preventDefault();
    if (e.shiftKey) outdentSel();
    else if (selLines().text.includes('\n') && e0 > s0) indentSel();
    else ins(' '.repeat(window.TABW || 4), s0, e0);
    return;
  }
  if (k === 'Enter') {
    e.preventDefault();
    const line = v.slice(v.lastIndexOf('\n', s0 - 1) + 1, s0), base = line.match(/^\s*/)[0];
    const opens = /^\s*(if|for|while|function|else|elseif|select|switch|try|case|catch)\b/.test(line) && !/\bend(function)?\s*$/.test(line);
    const ind = opens ? base + '    ' : base, kw = line.match(/^\s*(if|for|while|function|select|switch|try)\b/);
    let depth = 0; try { depth = blockDepth(v); } catch (er) { depth = 0; }
    if (kw && opens && s0 === e0 && v.slice(s0).split('\n')[0].trim() === '' && depth > 0) {
      ins('\n' + ind + '\n' + base + (kw[1] === 'function' ? 'endfunction' : 'end'), s0, e0);
      const p = s0 + 1 + ind.length; ta.setSelectionRange(p, p);
    } else ins('\n' + ind, s0, e0);
    return;
  }
  if (k === 'Backspace' && s0 === e0 && s0 > 0 && PAIRS[v[s0 - 1]] === v[s0] && !mod) { e.preventDefault(); ins('', s0 - 1, s0 + 1); return; }
  if (!mod && !e.altKey && s0 === e0) {
    if ((k === ')' || k === ']' || k === '"') && v[s0] === k) { e.preventDefault(); ta.setSelectionRange(s0 + 1, s0 + 1); return; }
    if (PAIRS[k] && (k !== '"' || !/[\w"]/.test(v[s0 - 1] || ' ')) && !/[\w]/.test(v[s0] || ' ')) { e.preventDefault(); ins(k + PAIRS[k], s0, s0); ta.setSelectionRange(s0 + 1, s0 + 1); return; }
  }
});
$('#tabs').addEventListener('click', e => {
  const x = e.target.closest('[data-x]');
  if (x) { closeDoc(+x.dataset.x); return; }
  const t = e.target.closest('.tab'); if (t) switchDoc(+t.dataset.i);
});
$('#edRun').onclick = runDoc; $('#edSave').onclick = saveDoc;

