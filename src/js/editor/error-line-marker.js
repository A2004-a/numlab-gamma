/* ===== Step 115 (plan step 5/20): error line highlight – failed script marks its line (red band + ✖ in the gutter) in SciNotes ===== */
(function(){
let ERR=null;
const code=$('#code'),band=document.createElement('div');band.id='errline';code.insertBefore(band,$('#curline'));
function paintErr(){
  const on=ERR&&act>=0&&docs[act]&&docs[act].name===ERR.name;
  if(!on){band.style.display='none';return;}
  const lh=lineH();band.style.display='block';band.style.height=lh+'px';band.style.top=(8+(ERR.ln-1)*lh-ta.scrollTop)+'px';band.title=ERR.msg;
}
function paintGut(){
  if(!(ERR&&act>=0&&docs[act]&&docs[act].name===ERR.name))return;
  const L=gut.textContent.split('\n');if(L[ERR.ln-1]!==undefined){L[ERR.ln-1]='✖'+ERR.ln;gut.textContent=L.join('\n');}
}
const re0=renderEditor;renderEditor=function(){re0();paintGut();paintErr();};
const uc0=updateCurLine;updateCurLine=function(){uc0();paintErr();};
const rp0=reportError;reportError=function(e,isScript,name){
  rp0(e,isScript,name);
  if(isScript&&e&&e.ln&&name){ERR={name:name,ln:e.ln,msg:(e.message||String(e))};}
  else ERR=null;
  const i=docs.findIndex(d=>d.name===name);
  if(ERR&&i>=0){if(i!==act)switchDoc(i);renderEditor();const Ls=ta.value.split('\n');let p=0;for(let k=0;k<ERR.ln-1&&k<Ls.length;k++)p+=Ls[k].length+1;ta.focus();ta.setSelectionRange(p,p);scrollToPos(p);updatePos();}
};
const eu0=execUI;execUI=function(t,s,n){if(ERR){ERR=null;paintErr();renderEditor();}return eu0(t,s,n);};
ta.addEventListener('input',()=>{if(ERR){ERR=null;paintErr();}});
window.__errMark=()=>ERR;
addNews('Step 115 – Error line marker','When a script fails, SciNotes jumps to the faulty line and marks it with a red band and ✖ in the gutter. It clears when you edit or run again.');
nlTest('step115','disp(1)','1');
})();


