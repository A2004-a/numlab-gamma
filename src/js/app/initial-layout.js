/*GUARD*/guardF();
/* ---- startup ---- */
document.documentElement.dataset.theme = store.get('numlab_theme', null) || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'); // the system decides until the user does
(innerWidth < 900 ? ['pFiles', 'pHist', 'pNews'] : ['pNews']).forEach(id => $('#' + id).classList.add('hide'));
renderFiles(); renderHist(); refreshVars(); updateCols();
$('#verTxt').textContent = 'version ' + VERSION; $('#stVer').textContent = 'NumLab Gamma by amiyo ' + VERSION;
if (!restoreSession()) openDoc('demo_plot.sce');
wr('NumLab Gamma ' + VERSION + '\nNumerical computing environment\n\n', 'info');
