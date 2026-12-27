/* ---- panels ---- */
function updateCols() {
  ['left', 'right'].forEach(id => {
    const col = $('#' + id);
    col.classList.toggle('empty', [...col.querySelectorAll('.dock')].every(d => d.classList.contains('hide')));
  });
}
function togglePanel(id, force) {
  const el = $('#' + id);
  const hide = force === undefined ? !el.classList.contains('hide') : !force;
  el.classList.toggle('hide', hide);
  if (id === 'pEditor') $('#split').style.display = hide ? 'none' : '';
  updateCols();
}
$$('[data-close]').forEach(b => b.onclick = () => togglePanel(b.dataset.close, false));

