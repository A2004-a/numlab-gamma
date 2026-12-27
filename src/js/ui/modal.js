/* ---- modal ---- */
function modal(title, html, buttons, onClose) {
  $('#mt').textContent = title;
  $('#mbody').innerHTML = html;
  const foot = $('#mfoot'); foot.innerHTML = '';
  buttons.forEach((b, k) => {
    const el = document.createElement('button');
    el.textContent = b[0];
    if (b[1] === 'pri' || (k === buttons.length - 1 && buttons.length > 1)) el.className = 'pri';
    el.onclick = () => { const keep = onClose ? onClose(b[0]) === false : false; if (!keep) $('#mask').classList.remove('on'); };
    foot.appendChild(el);
  });
  $('#mask').classList.add('on');
  const inp = $('#mbody input'); if (inp) { inp.focus(); inp.select(); }
}
function askName(title, def, cb) {
  modal(title, '<input id="nameIn" value="' + esc(def) + '" spellcheck="false">', [['Cancel'], ['OK', 'pri']], b => { if (b === 'OK') { const v = $('#nameIn').value.trim(); if (v) cb(v); } });
  $('#nameIn').addEventListener('keydown', e => { if (e.key === 'Enter') $('#mfoot .pri').click(); });
}
$('#mask').addEventListener('mousedown', e => { if (e.target.id === 'mask') $('#mask').classList.remove('on'); });

