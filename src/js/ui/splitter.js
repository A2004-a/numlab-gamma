/* ---- splitter ---- */
(() => {
  const sp = $('#split'), ed = $('#pEditor'), ctr = $('#center');
  sp.addEventListener('pointerdown', e => {
    sp.setPointerCapture(e.pointerId); sp.classList.add('drag');
    const grab = e.clientY - ed.getBoundingClientRect().bottom; // where the bar was taken hold of
    const move = ev => {
      const r = ctr.getBoundingClientRect();
      const h = Math.max(90, Math.min(r.height - 130, ev.clientY - grab - r.top));
      ed.style.flex = '0 0 ' + h + 'px';
    };
    const up = () => { sp.classList.remove('drag'); sp.removeEventListener('pointermove', move); sp.removeEventListener('pointerup', up); };
    sp.addEventListener('pointermove', move); sp.addEventListener('pointerup', up);
  });
})();

