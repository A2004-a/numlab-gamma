/* ---- Step 14 ---- */
function lineOp(kind){const v=ta.value,s0=ta.selectionStart,e0=ta.selectionEnd,a=v.lastIndexOf('\n',s0-1)+1;let b=v.indexOf('\n',e0>s0&&v[e0-1]==='\n'?e0-1:e0);if(b<0)b=v.length;const blk=v.slice(a,b);
 if(kind==='dup'){ins(blk+'\n'+blk,a,b);ta.setSelectionRange(s0+blk.length+1,e0+blk.length+1);}
 else if(kind==='del'){const end=b<v.length?b+1:b,st=end===b&&a>0?a-1:a;ins('',st,end);}
 else if(kind==='up'&&a>0){const pa=v.lastIndexOf('\n',a-2)+1,prev=v.slice(pa,a-1);ins(blk+'\n'+prev,pa,b);ta.setSelectionRange(s0-prev.length-1,e0-prev.length-1);}
 else if(kind==='down'&&b<v.length){let nb=v.indexOf('\n',b+1);if(nb<0)nb=v.length;const nx=v.slice(b+1,nb);ins(nx+'\n'+blk,a,nb);ta.setSelectionRange(s0+nx.length+1,e0+nx.length+1);}}
ta.addEventListener('keydown',e=>{const m=e.ctrlKey||e.metaKey,k=e.key.toLowerCase();let o=null;
 if(m&&!e.shiftKey&&k==='d')o='dup';else if(m&&e.shiftKey&&k==='k')o='del';else if(e.altKey&&e.key==='ArrowUp')o='up';else if(e.altKey&&e.key==='ArrowDown')o='down';
 if(o){e.preventDefault();lineOp(o);}},true);
MENUS.Edit.splice(6,0,['Duplicate line','Ctrl+D',()=>lineOp('dup')],['Delete line','Ctrl+Shift+K',()=>lineOp('del')],['Move line up','Alt+↑',()=>lineOp('up')],['Move line down','Alt+↓',()=>lineOp('down')]);
