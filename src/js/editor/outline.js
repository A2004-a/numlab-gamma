/* ---- Step 17 ---- */
(()=>{const sel=document.createElement('select');sel.id='outline';sel.title='Functions in this script';sel.style.cssText='max-width:180px;font:11.5px var(--mono);background:var(--chrome2);color:var(--ink);border:1px solid var(--line);border-radius:3px';$('#pos').after(sel);sel.onchange=()=>{if(sel.value){jumpTo(+sel.value);sel.value='';}};})();
let outT=0;
function updOutline(){const sel=$('#outline'),L=ta.value.split('\n'),r=[];L.forEach((t,i)=>{const m=t.match(/^\s*function\s+(?:[^=(]*=\s*)?([A-Za-z_]\w*)/);if(m)r.push([m[1],i+1]);});
 sel.innerHTML='<option value="">ƒ '+r.length+' function'+(r.length===1?'':'s')+'</option>'+r.map(x=>'<option value="'+x[1]+'">'+esc(x[0])+'  ·  line '+x[1]+'</option>').join('');sel.value='';}
const _re17=renderEditor;renderEditor=function(){_re17.apply(this,arguments);clearTimeout(outT);outT=setTimeout(updOutline,200);};
updOutline();
