/* ---- command history & news ---- */
function renderHist() {
  const box = $('#histList');
  if (!cmdHist.length) { box.innerHTML = '<div class="empty-msg">No commands yet.</div>'; return; }
  box.innerHTML = cmdHist.slice().reverse().map((c, k) => '<div class="hi" data-i="' + (cmdHist.length - 1 - k) + '" title="Click: edit · Double-click: run">' + esc(c) + '</div>').join('');
}
$('#histList').addEventListener('click', e => { const el = e.target.closest('.hi'); if (el) { cmd.value = cmdHist[+el.dataset.i]; cmd.focus(); } });
$('#histList').addEventListener('dblclick', e => { const el = e.target.closest('.hi'); if (el) submit(cmdHist[+el.dataset.i]); });
$('#histClear').onclick = () => { cmdHist.length = 0; store.set('numlab_hist', []); hpos = 0; renderHist(); $('#stState').textContent = 'Command history cleared'; };
$('#newsList').innerHTML = [
  ['Step 12 – Linear algebra', 'svd, pinv, null, orth, chol, expm, rref, poly, magic, linsolve, eigenvectors of non-symmetric matrices, more accurate rank/cond and a QR-free solver for A\\b. See demo_linalg.sce.', 'Today'],
  ['Step 11 – Statistics & random', 'Seedable random numbers (rng), randi/randperm/normrnd, quantile/iqr/zscore/cov/corr/histc/movmean, summary, and special functions erf, gamma, normcdf, norminv, binopdf. See demo_statistics.sce.', 'Today'],
  ['Step 10 – Text processing', 'String indexing and joining, strrep/strfind/strtok/strtrim, regexp/regexprep, num2str with formats, str2double, mat2str, base conversion, richer printf flags (%05d %-8s %+f %c). See demo_strings.sce.', 'Today'],
  ['Step 9 – Indexing', 'end inside indices, logical masks A(A>2) (also on the left of =), deleting with A(i) = [], column-wise linear indexing, [i,j] = find, ismember/union/intersect/setdiff. See demo_indexing.sce.', 'Today'],
  ['Step 8 – Control flow', 'select/switch with case lists and strings, try/catch with lasterr, nargin/nargout, warning, assert and formatted error(). See demo_control.sce.', 'Today'],
  ['Step 7 – Help system', 'Help Browser with runnable examples, help/apropos in the console, signature hints while typing and a Snippets menu. Press F1 on any function.', 'Today'],
  ['Step 6 – Files', 'Rename, duplicate, folders, content search, import/export backup, drag-and-drop, csvRead/csvWrite and an unsaved-changes prompt.', 'Today'],
  ['Step 5 – Console & workspace', 'format long, whos, save/load, workspace files, sortable variable browser, prefix history search and multi-line paste.', 'Today'],
  ['Step 4 – Editor', 'Find & replace, comment toggle, block indent, auto-closing brackets and end, bracket matching, autocomplete and real undo.', 'Today'],
  ['Step 3 – Graphics', 'Subplots, bar, hist, scatter, log axes, imagesc heat-maps, axis limits, mouse zoom/pan and Copy image. See demo_graphics.sce.', 'Today'],
  ['Step 2 – Function handles', 'Anonymous functions @(x) ..., integral, fzero, fsolve, fminsearch, ode45, interp1 and fplot. See demo_numerics.sce.', 'Today'],
  ['Step 1 – Math library', 'eig, lu, qr, rank, norm, cond, polyfit, roots, kron, reshape, primes and dimension-aware sum/mean/max.', 'Today'],
  ['NumLab Gamma 0.0.1 launched', 'Scripting engine with for / while / if, user functions and printf.', '31 Oct 2026'],
  ['SciNotes gets syntax highlighting', 'Keywords, strings, comments and built-ins are now colour-coded.', 'Oct 2026'],
  ['New graphics options', 'Line styles, markers, legends, titles, grid and PNG export.', 'Sep 2026'],
  ['Tip: Tab completion', 'Press Tab in the console to complete function and variable names.', 'Sep 2026'],
  ['Community toolboxes', 'Over 1,200 add-on packages are now available.', 'Aug 2026']
].map(n => '<div class="news"><b>' + n[0] + '</b>' + n[1] + '<br><small>' + n[2] + '</small></div>').join('');

