/* ---- menus, toolbar, shortcuts ---- */
function clearVars() { globalScope.clear(); refreshVars(); }
function toggleTheme() {
  const dark = document.documentElement.dataset.theme !== 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  store.set('numlab_theme', dark ? 'dark' : 'light');
}
let fsize = 13;
function fontSize(d) { fsize = Math.max(10, Math.min(20, fsize + d)); document.documentElement.style.setProperty('--fs', fsize + 'px'); }
function about() {
  modal('About NumLab Gamma', '<b>NumLab Gamma ' + VERSION + '</b> <small>by amiyo</small><br>Launched: ' + LAUNCH_DATE + '<br>An in-browser numerical computing environment.<br><br>Everything runs locally in your browser — scripts you save are stored in this browser only.<br><br><small>Demo project – not affiliated with any existing software.</small>', [['Close']]);
}
const MENUS = {
  File: [['New script', '', newDoc], ['Open from computer…', '', openFromDisk], ['Save', 'Ctrl+S', saveDoc], ['Save as…', '', saveAs], ['Download .sce', '', downloadDoc], ['Rename…', '', () => { if (act >= 0) { if (docs[act].name in files) renameFile(docs[act].name); else saveAs(); } }], ['Export all files (backup)…', '', fileExport], '-', ['Save workspace…', '', wsDownload], ['Load workspace…', '', wsUpload], '-', ['Close tab', '', () => closeDoc(act)]],
  Edit: [['Find…', 'Ctrl+F', () => openFind(false)], ['Replace…', 'Ctrl+H', () => openFind(true)], ['Go to line…', 'Ctrl+G', gotoLine], ['Toggle comment', 'Ctrl+/', toggleComment], ['Indent selection', 'Tab', indentSel], ['Outdent selection', 'Shift+Tab', outdentSel], '-', ['Clear console', 'F2', () => Hooks.clc()], ['Copy console output', '', conCopy], ['Save console log…', '', conSave], ['Clear variables', '', clearVars], ['Clear command history', '', () => $('#histClear').click()]],
  Control: [['Run script', 'F5', runDoc], ['Run selection', 'F6', runSel], '-', ['Open graphic window', '', openGfx]],
  Snippets: SNIP_MENU,
  Preferences: [['Toggle dark theme', '', toggleTheme], ['Larger font', '', () => fontSize(1)], ['Smaller font', '', () => fontSize(-1)]],
  Applications: [['SciNotes', '', () => togglePanel('pEditor')], ['Help browser', 'F1', () => openHelp()], ['File browser', '', () => togglePanel('pFiles')], ['Variable browser', '', () => togglePanel('pVars')], ['Command history', '', () => togglePanel('pHist')], ['News feed', '', () => togglePanel('pNews')]],
  '?': [['Help browser', 'F1', () => openHelp()], ['Quick reference (console)', '', () => { F.help([]); cmd.focus(); }], ['Keyboard shortcuts', '', shortcuts], ['About NumLab Gamma', '', about]]
};
