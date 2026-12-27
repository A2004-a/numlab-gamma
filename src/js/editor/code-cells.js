/* ---- Step 18 ---- */
const CELL=/^\s*\/\/\s*%%/;
function cellBounds(){const L=ta.value.split('\n'),cl=ta.value.slice(0,ta.selectionStart).split('\n').length-1;let a=cl;while(a>0&&!CELL.test(L[a]))a--;let b=cl+1;while(b<L.length&&!CELL.test(L[b]))b++;return{L:L,a:a,b:b};}
function runCell(adv){if(act<0)return;const c=cellBounds(),txt=c.L.slice(c.a,c.b).join('\n');if(!txt.trim())return;if(!atStart)wr('\n');wr('--> cell: '+(c.L[c.a].replace(/^\s*\/\/\s*%%\s*/,'').trim()||'line '+(c.a+1))+'\n','in');execUI('\n'.repeat(c.a)+txt,true,docs[act].name);
 if(adv&&!(window.__errMark&&window.__errMark())&&c.b<c.L.length){let p=0;for(let i=0;i<c.b;i++)p+=c.L[i].length+1;ta.focus();ta.setSelectionRange(p,p);scrollToPos(p);}}
function insCell(){const p=ta.selectionStart,v=ta.value,a=v.lastIndexOf('\n',p-1)+1;ins('//%% New cell\n',a,a);}
ta.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();runCell(false);}},true);
MENUS.Control.splice(2,0,['Run current cell','Ctrl+Shift+Enter',()=>runCell(false)],['Run cell and advance','',()=>runCell(true)],['Insert cell marker (//%%)','',insCell]);
