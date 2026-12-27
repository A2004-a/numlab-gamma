/* ---- Step 33 ---- */
function bmList(){const d=docs[act];if(!d)return[];if(!d.bm)d.bm=[];return d.bm;}
function paintBm(){const g=$('#gut');if(!g||act<0)return;const b=bmList();if(!b.length)return;const L=g.textContent.split('\n');b.forEach(n=>{if(L[n-1]!==undefined)L[n-1]='●'+n;});g.textContent=L.join('\n');}
const _re33=renderEditor;renderEditor=function(){_re33.apply(this,arguments);paintBm();};
function curLn(){return ta.value.slice(0,ta.selectionStart).split('\n').length;}
function toggleBm(){if(act<0)return;const b=bmList(),n=curLn(),i=b.indexOf(n);if(i>=0)b.splice(i,1);else b.push(n);b.sort((x,y)=>x-y);renderEditor();$('#stState').textContent=(i>=0?'Bookmark removed: line ':'Bookmark set: line ')+n;}
function nextBm(dir){if(act<0)return;const b=bmList();if(!b.length){$('#stState').textContent='No bookmarks';return;}const n=curLn();let t=dir>0?b.find(x=>x>n):[...b].reverse().find(x=>x<n);if(t===undefined)t=dir>0?b[0]:b[b.length-1];jumpTo(t);}
function clearBm(){if(act>=0){docs[act].bm=[];renderEditor();}}
ta.addEventListener('keydown',e=>{const m=e.ctrlKey||e.metaKey;if(m&&!e.shiftKey&&e.key.toLowerCase()==='b'){e.preventDefault();toggleBm();}else if(e.key==='F4'){e.preventDefault();nextBm(e.shiftKey?-1:1);}},true);
MENUS.Edit.splice(6,0,['Toggle bookmark','Ctrl+B',toggleBm],['Next bookmark','F4',()=>nextBm(1)],['Previous bookmark','Shift+F4',()=>nextBm(-1)],['Clear bookmarks','',clearBm],'-');
