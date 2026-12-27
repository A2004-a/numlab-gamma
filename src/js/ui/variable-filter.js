/* ---- Step 19 ---- */
function applyVF(){const q=($('#vq').value||'').toLowerCase();$$('#varList tr[data-v]').forEach(tr=>{tr.style.display=!q||tr.dataset.v.toLowerCase().includes(q)?'':'none';});}
const _rv19=refreshVars;refreshVars=function(){_rv19.apply(this,arguments);applyVF();};
$('#vq').addEventListener('input',applyVF);
$('#varList').addEventListener('contextmenu',e=>{const tr=e.target.closest('tr[data-v]');if(!tr)return;const n=tr.dataset.v,v=globalScope.get(n);if(!v||v.fn||isStr(v)||v.d.length<2)return;e.preventDefault();
 submit('clf(); '+((v.r===1||v.c===1)?'plot('+n+')':'imagesc('+n+')'));openGfx();drawFig();});
refreshVars();
