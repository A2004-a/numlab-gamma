/* ---- file browser ---- */
function fileRow(n, indent) {
  const base = n.slice(n.lastIndexOf('/') + 1), cur = act >= 0 && docs[act] ? docs[act].name : '';
  return '<div class="fi' + (n === cur ? ' sel' : '') + (indent ? ' in' : '') + '" data-n="' + esc(n) + '" title="' + esc(n) + ' — double-click to open"><span class="ic ic-' + (/\.(csv|json)$/.test(n) ? 'data' : 'file') + '"></span><span class="nm">' + esc(base) + '</span><span class="a" data-ren="' + esc(n) + '" title="Rename">✎</span><span class="a" data-dup="' + esc(n) + '" title="Duplicate">⧉</span><span class="a del" data-del="' + esc(n) + '" title="Delete">✕</span></div>';
}
const folderState = store.get('numlab_folders', {});
function renderFiles() {
  const box = $('#fileList'), q = ($('#fsq').value || '').trim().toLowerCase(); let names = Object.keys(files).sort();
  if (q) {
    let h = '', hits = 0;
    names.forEach(n => {
      const m = [];
      String(files[n]).split('\n').forEach((l, i) => { if (m.length < 4 && l.toLowerCase().includes(q)) m.push([i + 1, l]); });
      if (!n.toLowerCase().includes(q) && !m.length) return;
      hits++; h += fileRow(n, false) + m.map(x => '<div class="fh" data-at="' + esc(n) + '" data-ln="' + x[0] + '" title="Open at line ' + x[0] + '"><b>' + x[0] + '</b>  ' + esc(x[1].trim()) + '</div>').join('');
    });
    box.innerHTML = '<div class="ftitle">' + hits + ' file' + (hits === 1 ? '' : 's') + ' match “' + esc(q) + '”</div>' + (h || '<div class="empty-msg">No matches.</div>');
    return;
  }
  const folders = {}, root = [];
  const isDemoFile = n => /^demo_/i.test(n.slice(n.lastIndexOf('/') + 1));
  const hideDemos = store.get('numlab_hide_demos', false), nHidden = hideDemos ? names.filter(isDemoFile).length : 0;
  if (hideDemos) names = names.filter(n => !isDemoFile(n));
  names.forEach(n => { const k = n.lastIndexOf('/'); if (k < 0) root.push(n); else (folders[n.slice(0, k)] = folders[n.slice(0, k)] || []).push(n); });
  let h = '<div class="ftitle"><span class="ic ic-folder"></span> /home/user/numlab-gamma</div>' + (nHidden ? '<div class="fo" onclick="toggleDemos()" title="Show the demo files again">' + nHidden + ' demo file' + (nHidden === 1 ? '' : 's') + ' hidden – click to show</div>' : '');
  Object.keys(folders).sort().forEach(f => {
    const open = folderState[f] !== false;
    h += '<div class="fo" data-fold="' + esc(f) + '">' + (open ? '▾' : '▸') + ' <span class="ic ic-folder"></span> ' + esc(f) + ' <small>(' + folders[f].length + ')</small></div>' + (open ? folders[f].map(n => fileRow(n, true)).join('') : '');
  });
  box.innerHTML = h + root.map(n => fileRow(n, false)).join('');
}
function toggleDemos() {
  const now = !store.get('numlab_hide_demos', false); store.set('numlab_hide_demos', now);
  const b = $('#demoToggle'); if (b) { b.innerHTML = '<span class="ic ic-' + (now ? 'eyeoff' : 'eye') + '"></span>'; b.title = now ? 'Show demo files (demo_*.sce)' : 'Hide demo files (demo_*.sce)'; }
  renderFiles(); $('#stState').textContent = now ? 'Demo files hidden' : 'Demo files shown';
}
function openAt(name, ln) {
  openDoc(name);
  const lines = ta.value.split('\n'), pos = lines.slice(0, ln - 1).reduce((s0, l) => s0 + l.length + 1, 0);
  ta.focus(); ta.setSelectionRange(pos, pos + (lines[ln - 1] || '').length); scrollToPos(pos); syncScroll(); updatePos();
}
function uniqueName(n) {
  const k = n.lastIndexOf('.'), base = k > 0 ? n.slice(0, k) : n, ext = k > 0 ? n.slice(k) : '';
  let c = base + '_copy' + ext, i = 2; while (c in files || docs.some(d => d.name === c)) c = base + '_copy' + (i++) + ext;
  return c;
}
function duplicateFile(n) { const c = uniqueName(n); files[c] = files[n]; saveFS(); renderFiles(); $('#stState').textContent = 'Created ' + c; }
function renameFile(n) {
  askName('Rename file', n, nn => {
    nn = nn.replace(/^\/+/, '');
    if (!/\.[A-Za-z0-9]+$/.test(nn)) nn += '.sce';
    if (nn === n) return;
    if (nn in files) { setTimeout(() => modal('Rename file', 'A file named <b>' + esc(nn) + '</b> already exists.', [['Close']]), 0); return; }
    files[nn] = files[n]; delete files[n];
    docs.forEach(d => { if (d.name === n) d.name = nn; });
    saveFS(); renderTabs(); renderFiles();
  });
}
function fileExport() { dl('numlab-gamma-files.json', JSON.stringify({ numlabFiles: 1, files: files }), 'application/json'); }
async function importFiles(list) {
  const arr = [...list], got = {}; if (!arr.length) return;
  for (const f of arr) {
    let t; try { const u = new Uint8Array(await f.arrayBuffer()); t = window.nlBytes ? window.nlBytes.dec(u) : new TextDecoder().decode(u); } /* binary files (.xlsx, .mat, .wav, .zip) keep their bytes */
    catch (e) { Hooks.emit('Could not read ' + f.name + ': ' + e.message, 'err'); continue; }
    let o = null; if (/\.json$/i.test(f.name)) { try { o = JSON.parse(t); } catch (e) { o = null; } }
    if (o && o.numlabFiles && o.files) Object.assign(got, o.files); else got[f.name] = t;
  }
  const names = Object.keys(got), clash = names.filter(n => n in files && files[n] !== got[n]); if (!names.length) return;
  const put = both => {
    let last = ''; names.forEach(n => { const m = both && clash.includes(n) ? uniqueName(n) : n; files[m] = got[n]; last = m; syncDoc(m, true); });
    const ok = saveFS(); renderFiles(); if (ok) $('#stState').textContent = 'Imported ' + names.length + ' file' + (names.length === 1 ? '' : 's');
    if (arr.length === 1 && names.length === 1 && /\.(sce|sci|m|txt)$/i.test(last)) openDoc(last);
  };
  if (!clash.length) { put(false); return; }
  modal(clash.length === 1 ? 'File exists' : clash.length + ' files exist', 'Already in the workspace, with other contents:\n<b>' + clash.slice(0, 12).map(esc).join('\n') + '</b>' + (clash.length > 12 ? '\n… and ' + (clash.length - 12) + ' more' : ''), [['Cancel'], ['Replace'], ['Keep both', 'pri']], b => { if (b !== 'Cancel') put(b === 'Keep both'); });
}
function openFromDisk() { const inp = document.createElement('input'); inp.type = 'file'; inp.multiple = true; inp.accept = '.sce,.sci,.txt,.m,.csv,.json,.dat,.xlsx,.mat,.wav,.au,.zip,.tar,.gz,.xml,.html'; inp.onchange = () => importFiles(inp.files); inp.click(); }
$('#fsq').addEventListener('input', renderFiles);
$('#fileList').addEventListener('dblclick', e => { const f = e.target.closest('.fi'); if (f && !e.target.closest('.a')) openDoc(f.dataset.n); });
$('#fileList').addEventListener('click', e => {
  const ren = e.target.closest('[data-ren]'); if (ren) { renameFile(ren.dataset.ren); return; }
  const dup = e.target.closest('[data-dup]'); if (dup) { duplicateFile(dup.dataset.dup); return; }
  const del = e.target.closest('[data-del]');
  if (del) {
    const n = del.dataset.del;
    modal('Delete file', 'Delete <b>' + esc(n) + '</b> from the workspace?', [['Cancel'], ['Delete', 'pri']], b => {
      if (b === 'Delete') { delete files[n]; saveFS(); const i = docs.findIndex(d => d.name === n); if (i >= 0) closeDoc(i, true); renderFiles(); }
    });
    return;
  }
  const fo = e.target.closest('[data-fold]'); if (fo) { const k = fo.dataset.fold; folderState[k] = folderState[k] === false; store.set('numlab_folders', folderState); renderFiles(); return; }
  const at = e.target.closest('[data-at]'); if (at) { openAt(at.dataset.at, +at.dataset.ln); return; }
  const f = e.target.closest('.fi'); if (f) { $$('#fileList .fi').forEach(x => x.classList.remove('sel')); f.classList.add('sel'); }
});
$('#demoToggle').onclick = toggleDemos; { const hd = store.get('numlab_hide_demos', false), b = $('#demoToggle'); b.innerHTML = '<span class="ic ic-' + (hd ? 'eyeoff' : 'eye') + '"></span>'; b.title = hd ? 'Show demo files (demo_*.sce)' : 'Hide demo files (demo_*.sce)'; }
$('#newFileBtn').onclick = newDoc; $('#fileImport').onclick = openFromDisk; $('#fileExport').onclick = fileExport;
let dragN = 0;
document.addEventListener('dragenter', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) { dragN++; document.body.classList.add('dragging'); } });
document.addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) document.body.classList.remove('dragging'); });
document.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.types].includes('Files')) e.preventDefault(); });
document.addEventListener('drop', e => { dragN = 0; document.body.classList.remove('dragging'); if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); importFiles(e.dataTransfer.files); } });
window.addEventListener('beforeunload', e => { if (!window.nlRestoring && docs.some(d => d.dirty)) { e.preventDefault(); e.returnValue = ''; } });

