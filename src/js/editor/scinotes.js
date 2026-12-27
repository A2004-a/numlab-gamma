/* ---- SciNotes editor ---- */
const ta = $('#ta'), hl = $('#hl'), gut = $('#gut'), fl = $('#fl');
let docs = [], act = -1, untitled = 0;
let hlRe = null;
function buildHL() {
  const names = Object.keys(F).filter(n => /^[A-Za-z]\w*$/.test(n)).join('|');
  const tail = '|\\b(' + names + ')\\b(?=\\s*\\()';
  const base = /(\/\/[^\n]*)|("(?:[^"\n]|"")*"|(?<![\w)\]'])'(?:[^'\n]|'')*')|\b(function|endfunction|if|then|else|elseif|end|for|while|do|break|continue|return|select|switch|case|try|catch)\b|(%[A-Za-z]+)|\b(\d+\.?\d*(?:[eE][+-]?\d+)?)\b/.source;
  try { hlRe = new RegExp(base + tail, 'g'); }
  catch (e) { hlRe = new RegExp(base.replace("(?<![\\w)\\]'])", '') + tail, 'g'); }
}
buildHL();
function highlight(src) {
  let o = '', last = 0, m;
  hlRe.lastIndex = 0;
  while ((m = hlRe.exec(src))) {
    if (m[0].length === 0) { hlRe.lastIndex++; continue; }
    o += esc(src.slice(last, m.index));
    const cls = m[1] ? 'hc' : m[2] ? 'hs' : m[3] ? 'hk' : m[4] ? 'hv' : m[5] ? 'hn' : 'hf';
    o += '<span class="' + cls + '">' + esc(m[0]) + '</span>';
    last = hlRe.lastIndex;
  }
  return o + esc(src.slice(last));
}
/* The colored text is kept in blocks of up to 60 lines. Only the blocks an edit touched are colored and laid out
   again, so typing stays fast in long scripts. Every token ends on its own line, so blocks are independent. */
let hlBlocks = [];
function paintHighlight(text) {
  const src = text + '\n';
  let a = 0, pos = 0, b = hlBlocks.length, end = src.length;
  if (hl.childNodes.length !== b) { hl.textContent = ''; hlBlocks = []; b = 0; }
  while (a < b && src.startsWith(hlBlocks[a], pos)) pos += hlBlocks[a++].length;
  while (b > a && end - hlBlocks[b - 1].length >= pos && src.endsWith(hlBlocks[b - 1], end) && (end - hlBlocks[b - 1].length === 0 || src[end - hlBlocks[b - 1].length - 1] === '\n')) end -= hlBlocks[--b].length;
  const fresh = [];
  while (pos < end) {
    let q = pos; for (let k = 0; k < 60 && q < end; k++) q = src.indexOf('\n', q) + 1;
    fresh.push(src.slice(pos, q)); pos = q;
  }
  for (let k = a; k < b; k++) hl.removeChild(hl.childNodes[a]);
  const at = hl.childNodes[a] || null;
  fresh.forEach(t => { const d = document.createElement('div'); d.innerHTML = highlight(t); hl.insertBefore(d, at); });
  hlBlocks.splice(a, b - a, ...fresh);
}
function renderEditor() {
  paintHighlight(ta.value);
  const n = ta.value.split('\n').length;
  gut.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
  refreshFind();
  syncScroll();
}
let _edQ = 0, _edScroll = false;
function schedEd() { if (_edQ) return; _edQ = requestAnimationFrame(() => { _edQ = 0; if (_edScroll) { _edScroll = false; const st = ta.scrollTop, sl = ta.scrollLeft; hl.scrollTop = st; hl.scrollLeft = sl; fl.scrollTop = st; fl.scrollLeft = sl; gut.scrollTop = st; } updateCurLineNow(); }); }
function syncScroll() { _edScroll = true; schedEd(); if (ac.open) acHide(); }
function updatePos() {
  const v = ta.value.slice(0, ta.selectionStart), ln = v.split('\n').length, col = v.length - v.lastIndexOf('\n');
  const sl = ta.selectionEnd - ta.selectionStart;
  $('#pos').textContent = 'Ln ' + ln + ', Col ' + col + (sl ? '  (' + sl + ' selected)' : '');
  updateCurLine(); renderFL(); updateHint();
}
function renderTabs() {
  $('#tabs').innerHTML = docs.map((d, i) => '<div class="tab' + (i === act ? ' act' : '') + '" data-i="' + i + '">' + esc(d.name) + (d.dirty ? ' ●' : '') + ' <span class="x" data-x="' + i + '">×</span></div>').join('');
  $('#edname').textContent = act >= 0 ? docs[act].name : '';
}
function openDoc(name, text) {
  let i = docs.findIndex(d => d.name === name);
  if (i < 0) { docs.push({ name: name, text: text !== undefined ? text : (files[name] || ''), dirty: false }); i = docs.length - 1; }
  togglePanel('pEditor', true);
  switchDoc(i);
}
function switchDoc(i) {
  if (act >= 0 && docs[act]) docs[act].text = ta.value;
  act = i;
  ta.value = docs[i] ? docs[i].text : '';
  ta.disabled = !docs[i];
  renderTabs(); renderEditor(); updatePos(); renderFiles();
}
/* the file changed outside the editor: show the new text in its open tab, unless the tab has unsaved changes (force: also then) */
function syncDoc(n, force) {
  let i; try { i = docs.findIndex(d => d.name === n); } catch (e) { return; }
  const t = files[n]; if (i < 0 || typeof t !== 'string' || (docs[i].dirty && !force) || (i === act ? ta.value : docs[i].text) === t) return;
  docs[i].text = t; docs[i].dirty = false; if (i === act) { ta.value = t; renderEditor(); updatePos(); } renderTabs();
}
function newDoc() {
  let name; do { untitled++; name = 'Untitled' + untitled + '.sce'; } while (docs.some(d => d.name === name) || name in files);
  docs.push({ name: name, text: '// New script\n', dirty: true });
  togglePanel('pEditor', true);
  switchDoc(docs.length - 1);
  ta.focus();
}
function saveTo(name) {
  const d = docs[act];
  if (!/\.[A-Za-z]+$/.test(name)) name += '.sce';
  d.text = ta.value; d.name = name;
  for (let i = docs.length - 1; i >= 0; i--) if (i !== act && docs[i].name === name) { docs.splice(i, 1); if (i < act) act--; } // replaced: its old tab goes
  files[name] = d.text; const ok = saveFS(); d.dirty = !ok; renderTabs(); renderFiles();
  $('#stState').textContent = ok ? 'Saved ' + name : name + ' is not saved: the browser storage is full';
}
/* saves under a name that was typed; asks before another file is replaced */
function saveNamed(name, then) {
  if (!/\.[A-Za-z]+$/.test(name)) name += '.sce';
  const go = () => { saveTo(name); if (then) then(); };
  if (!(name in files) || (docs[act] && docs[act].name === name)) { go(); return; }
  setTimeout(() => modal('File exists', 'A file named <b>' + esc(name) + '</b> already exists. Replace it?', [['Cancel'], ['Replace', 'pri']], b => { if (b === 'Replace') go(); }), 0);
}
function saveDoc() {
  if (act < 0) return;
  const d = docs[act];
  if (/^Untitled\d+\.sce$/.test(d.name) && !(d.name in files)) askName('Save script as', d.name, n => saveNamed(n));
  else saveTo(d.name);
}
function saveAs() { if (act >= 0) askName('Save script as', docs[act].name, n => saveNamed(n)); }
function closeDoc(i, force) {
  if (i < 0) return;
  const d0 = docs[i], cur0 = i === act ? ta.value : d0.text;
  if (!force && d0.dirty && cur0 !== (d0.name in files ? files[d0.name] : '')) {
    modal('Unsaved changes', 'Save changes to <b>' + esc(d0.name) + '</b> before closing?', [['Cancel'], ["Don't save"], ['Save', 'pri']], b => {
      if (b === "Don't save") closeDoc(i, true);
      else if (b === 'Save') {
        switchDoc(i);
        if (/^Untitled\d+\.sce$/.test(d0.name) && !(d0.name in files)) { askName('Save script as', d0.name, nm => saveNamed(nm, () => closeDoc(act, true))); return false; }
        saveTo(d0.name); closeDoc(i, true);
      }
    });
    return;
  }
  if (i === act) docs[act].text = ta.value;
  docs.splice(i, 1);
  if (!docs.length) { act = -1; ta.value = ''; ta.disabled = true; renderTabs(); renderEditor(); renderFiles(); return; }
  switchDoc(Math.min(i, docs.length - 1));
}
function downloadDoc() {
  if (act < 0) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ta.value], { type: 'text/plain' }));
  a.download = docs[act].name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function runDoc() {
  if (act < 0) { newDoc(); return; }
  docs[act].text = ta.value;
  if (!atStart) wr('\n');
  wr("--> exec('" + docs[act].name + "', -1)\n", 'in');
  execUI(ta.value, true, docs[act].name);
}
function runSel() {
  if (act < 0) return;
  const s = ta.value.slice(ta.selectionStart, ta.selectionEnd);
  if (!s.trim()) { Hooks.emit('Select some text in SciNotes first, then press F6.', 'info'); return; }
  if (!atStart) wr('\n');
  wr('--> ' + s.split('\n')[0] + (s.includes('\n') ? ' …' : '') + '\n', 'in');
  execUI(padTo(ta.selectionStart) + s, true, docs[act].name);
}
/* empty lines in front of a part of a script, so that errors and breakpoints keep the line numbers of the whole script */
function padTo(pos) { return '\n'.repeat(ta.value.slice(0, pos).split('\n').length - 1); }
ta.addEventListener('input', e => { if (act >= 0) { docs[act].dirty = true; docs[act].text = ta.value; renderTabs(); } renderEditor(); updatePos(); if (e && e.inputType === 'insertText') acShow(false); else acHide(); });
document.addEventListener('selectionchange', () => { if (document.activeElement === ta) updatePos(); });
ta.addEventListener('blur', () => setTimeout(acHide, 120));
ta.addEventListener('scroll', syncScroll);
ta.addEventListener('keyup', updatePos); ta.addEventListener('click', updatePos);
