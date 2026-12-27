/* ---- Step 22 ---- */
let rs=null;
function rsFind(from){for(let i=from;i>=0;i--)if(rs.q&&cmdHist[i].includes(rs.q)){rs.i=i;return cmdHist[i];}rs.i=-1;return '';}
function rsShow(){cmd.value=rs.i>=0?cmdHist[rs.i]:'';setPrompt("(reverse-search)`"+rs.q+"': ");}
function rsEnd(accept){const v=cmd.value;setPrompt(rs.p);rs=null;cmd.value=accept?v:'';}
cmd.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='r'){e.preventDefault();e.stopImmediatePropagation();if(!rs){rs={q:'',i:cmdHist.length,p:prm.textContent};}else rsFind(rs.i-1);rsShow();return;}
 if(!rs)return;
 e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();rsEnd(false);}
 else if(e.key==='Enter'||e.key==='Tab'||e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();rsEnd(true);}
 else if(e.key==='Backspace'){e.preventDefault();rs.q=rs.q.slice(0,-1);rsFind(cmdHist.length-1);rsShow();}
 else if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){e.preventDefault();rs.q+=e.key;rsFind(cmdHist.length-1);rsShow();}
 else e.preventDefault();},true);
MENUS.Edit.push(['Search command history','Ctrl+R (console)',()=>{cmd.focus();cmd.dispatchEvent(new KeyboardEvent('keydown',{key:'r',ctrlKey:true,bubbles:true,cancelable:true}));}]);
