/* ---- console ---- */
const out = $('#out'), cmd = $('#cmd'), conScroll = $('#conScroll'), prm = $('#prm');
let atStart = true;
function scrollEnd() { conScroll.scrollTop = conScroll.scrollHeight; }
function wr(text, cls) {
  if (!text) return;
  const s = document.createElement('span');
  if (cls) s.className = cls;
  s.textContent = text;
  out.appendChild(s);
  atStart = text.endsWith('\n');
  /* keep the newest 4000 pieces; dropping them in groups and scrolling once per frame keeps long outputs fast */
  if (out.childNodes.length > 5000) for (let n = out.childNodes.length - 4000; n > 0; n--) out.removeChild(out.firstChild);
  scrollSoon();
}
let scrollWait = false;
function scrollSoon() {
  if (scrollWait) return;
  scrollWait = true;
  const go = () => { if (!scrollWait) return; scrollWait = false; scrollEnd(); };
  if (window.requestAnimationFrame) requestAnimationFrame(go);
  setTimeout(go, 60); /* a hidden tab gets no animation frames */
}
Hooks.write = t => wr(t);
Hooks.emit = (t, cls) => { if (!atStart) wr('\n'); wr(t.endsWith('\n') ? t : t + '\n', cls); };
Hooks.clc = () => { out.textContent = ''; atStart = true; };
Hooks.help = () => Hooks.emit(
  ' NumLab Gamma quick reference\n' +
  '   Operators : + - * / \\ ^  .* ./ .^  \'  == ~= < > <= >=  & | ~   a:b  a:s:b\n' +
  '   Matrices  : [1 2; 3 4]   A(2,1)   A(:,2)   A(2,2) = 9   A(end)   A(A>2)   A(2,:) = []   x(end+1) = 5\n' +
  '   Control   : if/elseif/else/end   for/while/end   break continue\n' +
  '               function ... endfunction   select/switch ... case v then ... else ... end   try ... catch err ... end\n' +
  '   Output    : disp(x)   printf(\'%d\\n\', x)   sprintf(...)\n' +
  '   Strings   : \'text\'  s(2:end)  [a b]  strrep strtrim strfind strcmp strtok regexprep regexp num2str str2double mat2str upper lower strrev double char\n' +
  '   Random    : rng(seed) rand randn randi randperm normrnd   Stats: mode quantile iqr zscore cov corr histc movmean summary   Special: erf gamma normcdf norminv binopdf\n' +
  '   Graphics  : plot(x,y,\'r--\')  clf  title  xlabel  ylabel  legend  xgrid\n' +
  '   Files     : ls   pwd   exec(\'demo_loops.sce\')\n' +
  '   Lin. alg. : det inv rank eig lu qr norm cond kron cross triu tril   A\\b (least squares)   svd pinv null orth chol expm rref poly magic linsolve\n' +
  '   Stats/num : sum prod mean median variance stdev max min (dim: 1/2/\'r\'/\'c\')  trapz polyfit polyval roots conv\n' +
  '   Handles   : f = @(x) x.^2;  f(3)  @sin  feval  arrayfun  func2str  str2func\n' +
  '   Numerics  : integral fzero fsolve fminsearch fminbnd interp1 fplot   [t,y]=ode45(@(t,y) ..., [t0 tf], y0)\n' +
  '   Graphics+ : subplot(m,n,k) bar hist scatter semilogx semilogy loglog imagesc meshgrid axis([x0 x1 y0 y1]) axis(\'equal\') xlim ylim text   (wheel = zoom, drag = pan)\n' +
  '   Editor    : Ctrl+F find · Ctrl+H replace · Ctrl+G go to line · Ctrl+/ comment · Tab/Shift+Tab indent · Ctrl+Space complete · Ctrl+Enter run\n' +
  '   Workspace : format long|short  whos  exists(\'x\')  clear x y  save(\'f.json\',\'x\')  load(\'f.json\')   Ctrl+L clears console\n' +
  '   Files+    : csvRead(\'f.csv\')  csvWrite(A,\'f.csv\')  fileread  mputl(text,\'f\')  isfile  deletefile   folders: name files like lib/util.sce\n' +
  '   Help      : help sin   apropos root   F1 = Help Browser (searchable, with runnable examples)   Snippets menu inserts templates\n' +
  '   Misc      : clc   clear   who   ver   tic/toc\n\n' +
  ' Functions: ' + Object.keys(F).sort().join(', ') + '\n', 'info');

const cmdHist = store.get('numlab_hist', []);
let hpos = cmdHist.length, pending = [], hpre = '';
function setPrompt(p) { prm.textContent = p; }
function reportError(e, isScript, name) {
  const q = errNorm(e); lastErr = q.msg; errNum = q.n; errLn = (e && e.ln) || 0;
  let t = '!--error ' + q.n + '\n' + q.msg + '\n';
  if (isScript && e && e.ln) t += 'at line ' + e.ln + ' of ' + (name || 'script') + '\n';
  Hooks.emit(t, 'err');
  if (isScript && e && e.ln && name) errLink(name, e.ln);
}
function execUI(text, isScript, name) {
  $('#stState').textContent = 'Running…';
  const t0 = performance.now(); let bad = false;
  try { runScript(text); } catch (e) { bad = true; reportError(e, isScript, name); }
  const ms = performance.now() - t0;
  $('#stState').textContent = (bad ? 'Failed after ' : 'Done in ') + (ms < 1000 ? ms.toFixed(ms < 10 ? 1 : 0) + ' ms' : (ms / 1000).toFixed(2) + ' s');
  refreshVars();
}
function submit(line) {
  if (!atStart) wr('\n');
  wr(prm.textContent + line + '\n', 'in');
  if (line.trim() && cmdHist[cmdHist.length - 1] !== line) { cmdHist.push(line); if (cmdHist.length > 200) cmdHist.shift(); store.set('numlab_hist', cmdHist); renderHist(); }
  hpos = cmdHist.length;
  pending.push(line);
  const text = pending.join('\n');
  let depth = 0;
  try { depth = blockDepth(text); } catch (e) { depth = 0; }
  if (depth > 0) { setPrompt('  > '); return; }
  pending = []; setPrompt('--> ');
  if (text.trim()) execUI(text, false);
}
const COMPLETE = () => [...new Set([...Object.keys(F), ...KW, ...funcs.keys(), ...scope.keys()])].sort();
cmd.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') { e.preventDefault(); Hooks.clc(); }
  else if (e.key === 'Enter') { const v = cmd.value; cmd.value = ''; hpre = ''; submit(v); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); if (hpos === cmdHist.length) hpre = cmd.value; for (let q = hpos - 1; q >= 0; q--) if (cmdHist[q].startsWith(hpre)) { hpos = q; cmd.value = cmdHist[q]; break; } }
  else if (e.key === 'ArrowDown') { e.preventDefault(); let q = hpos + 1; while (q < cmdHist.length && !cmdHist[q].startsWith(hpre)) q++; if (q < cmdHist.length) { hpos = q; cmd.value = cmdHist[q]; } else { hpos = cmdHist.length; cmd.value = hpre; } }
  else if (e.key === 'Tab') {
    e.preventDefault();
    const pre = cmd.value.slice(0, cmd.selectionStart), m = pre.match(/[A-Za-z_%][\w]*$/);
    if (!m) return;
    const opts = COMPLETE().filter(n => n.startsWith(m[0]));
    if (opts.length === 1) { cmd.value = pre.slice(0, -m[0].length) + opts[0] + cmd.value.slice(cmd.selectionStart); }
    else if (opts.length > 1) { Hooks.emit(prm.textContent + cmd.value + '\n' + opts.join('  ') + '\n', 'info'); }
  }
});
conScroll.addEventListener('click', e => { if (!getSelection().toString()) cmd.focus(); });
$('#conClear').onclick = () => Hooks.clc();
cmd.addEventListener('input', () => { hpos = cmdHist.length; hpre = cmd.value; });
cmd.addEventListener('paste', e => {
  const t = ((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\r?\n$/, '');
  if (!/\n/.test(t)) return;
  e.preventDefault();
  const lines = t.split(/\r?\n/); lines[0] = cmd.value + lines[0]; cmd.value = '';
  lines.forEach(l => submit(l));
});
function dl(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
function wsDownload() { try { dl('workspace.nlw.json', wsSave([]), 'application/json'); } catch (e) { reportError(e, false); } }
function wsUpload() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,.nlw';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => { try { const n = wsLoad(String(r.result)); Hooks.emit(' Loaded ' + n + ' variable' + (n === 1 ? '' : 's') + ' from ' + f.name + '\n', 'info'); } catch (e) { reportError(e, false); } refreshVars(); };
    r.readAsText(f);
  };
  inp.click();
}
function conCopy() { if (navigator.clipboard) navigator.clipboard.writeText(out.textContent).then(() => { $('#stState').textContent = 'Console copied'; }).catch(() => { $('#stState').textContent = 'Copy blocked by the browser'; }); }
function conSave() { dl('console.log.txt', out.textContent); }
$('#conCopy').onclick = conCopy; $('#conSave').onclick = conSave;
$('#varSave').onclick = wsDownload; $('#varLoad').onclick = wsUpload; $('#varClear').onclick = () => clearVars();

