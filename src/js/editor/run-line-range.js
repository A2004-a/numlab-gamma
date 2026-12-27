/* ---- Step 44 ---- */
function runRange(txt,label,pos){if(act<0||!txt.trim()){Hooks.emit('Nothing to run here.','info');return false;}if(!atStart)wr('\n');wr('--> '+label+'\n','in');execUI(padTo(pos||0)+txt,true,docs[act].name);return !(window.__errMark&&window.__errMark());}
function lineBounds(){const v=ta.value,p=ta.selectionStart,a=v.lastIndexOf('\n',p-1)+1;let b=v.indexOf('\n',p);if(b<0)b=v.length;return{a:a,b:b,v:v};}
function runLine(){if(act<0)return;const l=lineBounds(),t=l.v.slice(l.a,l.b);if(!t.trim()||runRange(t,t.trim().slice(0,60),l.a)){const n=Math.min(l.b+1,l.v.length);ta.focus();ta.setSelectionRange(n,n);}}
function runToCaret(){if(act<0)return;const l=lineBounds();runRange(l.v.slice(0,l.b),'run lines 1–'+(l.v.slice(0,l.b).split('\n').length));}
function runFromCaret(){if(act<0)return;const l=lineBounds();runRange(l.v.slice(l.a),'run from line '+(l.v.slice(0,l.a).split('\n').length+1)+' to end',l.a);}
document.addEventListener('keydown',e=>{if(e.key==='F7'&&!e.shiftKey){e.preventDefault();runLine();}else if(e.key==='F7'&&e.shiftKey){e.preventDefault();runToCaret();}},true);
MENUS.Control.splice(2,0,['Run current line and advance','F7',runLine],['Run to caret (lines above)','Shift+F7',runToCaret],['Run from caret to end','',runFromCaret]);
