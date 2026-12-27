/* ===== Step 160 (plan step 4/20, debugging round): syntax diagnostics with line and column, live Problems panel under the editor, gutter marks, console report for syntax errors ===== */
try{(function(){
const OPEN={if:'if',for:'for',while:'while',function:'function',select:'select',switch:'select',try:'try'};
const CLOSE=new Set(['end','endif','endfor','endwhile','endfunction','endselect','endswitch','end_try_catch']);
const NEED={endif:'if',endfor:'for',endwhile:'while',endfunction:'function',endselect:'select',endswitch:'select',end_try_catch:'try'};
const MID={else:['if','select'],elseif:['if'],case:['select'],otherwise:['select'],catch:['try']};
const CL={'(':')','[':']','{':'}'};
window.nlCheck=check160;window.nlGoTo=(l,c)=>goPos(l,c);
function check160(text){
  const out=[],lines=String(text).split(/\r?\n/),br=[],blk=[];
  const add=(ln,col,len,sev,msg)=>out.push({ln,col,len:len||1,sev,msg});
  for(let i=0;i<lines.length;i++){
    const L=lines[i];let k=0;
    while(k<L.length){
      const c=L[k],p=k?L[k-1]:'';
      if(c==='/'&&L[k+1]==='/')break;
      if(c==='.'&&L.substr(k,3)==='...')break;
      if(c==='"'||(c==="'"&&!(p&&/[\w)\]}'.]/.test(p)))){
        const q=c,s=k;k++;let ok=false;
        while(k<L.length){if(L[k]===q){if(L[k+1]===q){k+=2;continue;}ok=true;break;}k++;}
        if(!ok){add(i+1,s+1,L.length-s,'error','unterminated string');break;}
        k++;continue;}
      if(c==='('||c==='['||c==='{'){br.push({c:c,ln:i+1,col:k+1});k++;continue;}
      if(c===')'||c===']'||c==='}'){
        const t=br.pop(),want=c===')'?'(':c===']'?'[':'{';
        if(!t)add(i+1,k+1,1,'error',"unmatched '"+c+"'");
        else if(t.c!==want)add(i+1,k+1,1,'error',"expected '"+CL[t.c]+"' to close '"+t.c+"' from line "+t.ln+", column "+t.col+", found '"+c+"'");
        k++;continue;}
      if(/[A-Za-z_]/.test(c)&&!/[\w%$]/.test(p)){
        let e=k;while(e<L.length&&/\w/.test(L[e]))e++;
        const w=L.slice(k,e);
        if(!br.length&&p!=='.'&&!/^\s*=(?!=)/.test(L.slice(e))){
          const top=blk[blk.length-1];
          if(OPEN[w]){
            if(w==='function'&&top&&top.k==='function')blk.pop();
            blk.push({k:OPEN[w],w:w,ln:i+1,col:k+1});}
          else if(CLOSE.has(w)){
            if(!top)add(i+1,k+1,w.length,'error',"unexpected '"+w+"': no block is open");
            else{if(NEED[w]&&top.k!==NEED[w])add(i+1,k+1,w.length,'error',"'"+w+"' does not match '"+top.w+"' opened at line "+top.ln);
              blk.pop();}}
          else if(MID[w]&&(!top||!MID[w].includes(top.k)))
            add(i+1,k+1,w.length,'error',"'"+w+"' used outside of a "+MID[w].join('/')+" block");}
        k=e;continue;}
      k++;}
  }
  br.forEach(t=>add(t.ln,t.col,1,'error',"missing '"+CL[t.c]+"' for '"+t.c+"'"));
  blk.forEach(t=>t.k==='function'?add(t.ln,t.col,8,'warning',"function has no 'endfunction'"):add(t.ln,t.col,t.w.length,'error',"missing 'end' for '"+t.w+"'"));
  out.sort((a,b)=>a.ln-b.ln||a.col-b.col);
  return out;}

window.__syntaxCheck=check160;
const bar=$('#edstat'),pan=document.createElement('div');pan.id='problems';pan.hidden=true;
pan.style.cssText='max-height:28%;overflow:auto;font:12px/1.6 var(--mono);border-top:1px solid var(--line);padding:4px 0;flex:none';
bar.parentNode.insertBefore(pan,bar);
const badge=document.createElement('span');badge.id='edprob';badge.style.cssText='cursor:pointer;margin-left:8px';badge.title='Show / hide the Problems panel';bar.insertBefore(badge,$('#edname'));
let list=[],open=false;
const curText=()=>ta.value;
function goPos(ln,col){const L=ta.value.split('\n');let p=0;for(let i=0;i<ln-1&&i<L.length;i++)p+=L[i].length+1;p+=Math.max(0,(col||1)-1);ta.focus();ta.setSelectionRange(p,p);if(typeof scrollToPos==='function')scrollToPos(p);if(typeof updatePos==='function')updatePos();}
function paint(){
  const e=list.filter(x=>x.sev==='error').length,w=list.length-e;
  badge.textContent=list.length?('✖ '+e+'  ⚠ '+w):'✔ no problems';badge.style.color=e?'var(--err)':w?'var(--hn)':'var(--ok)';
  pan.hidden=!(open&&list.length);pan.innerHTML='';
  list.forEach(x=>{const d=document.createElement('div');d.style.cssText='padding:1px 8px;cursor:pointer;white-space:nowrap';
    d.textContent=(x.sev==='error'?'✖ ':'⚠ ')+'Line '+x.ln+', col '+x.col+': '+x.msg;d.style.color=x.sev==='error'?'var(--err)':'var(--hn)';
    d.onclick=()=>goPos(x.ln,x.col);pan.appendChild(d);});
  const L=gut.textContent.split('\n');
  list.forEach(x=>{if(L[x.ln-1]!==undefined&&!/^[✖⚠]/.test(L[x.ln-1]))L[x.ln-1]=(x.sev==='error'?'✖':'⚠')+x.ln;});
  if(list.length)gut.textContent=L.join('\n');
}
function run(){try{list=check160(curText());if(window.__lintHook)list=list.concat(window.__lintHook(curText(),list)).sort((a,b)=>a.ln-b.ln||a.col-b.col);}catch(e){list=[];}paint();}
let tm=0;const later=()=>{clearTimeout(tm);tm=setTimeout(run,350);};
badge.onclick=()=>{open=!open;paint();};
ta.addEventListener('input',later);
const re1=renderEditor;renderEditor=function(){re1.apply(this,arguments);if(ta.value.length>20000){paint();later();}else run();};
run();
/* console report: when a run fails with a syntax-type error, say where */
const rp=reportError;
reportError=function(e,isScript,name){
  rp(e,isScript,name);
  const m=String((e&&e.message)||e);
  if(!isScript||!name||!/syntax|missing 'end'|unexpected|unmatched/i.test(m))return;
  const d=docs.find(x=>x.name===name);if(!d)return;
  const txt=docs.indexOf(d)===act?ta.value:d.text;
  let r;try{r=check160(txt).filter(x=>x.sev==='error')[0];}catch(_){return;}
  if(!r)return;
  const a=document.createElement('a');a.className='err';a.style.cssText='cursor:pointer;text-decoration:underline';
  a.textContent='Syntax error at line '+r.ln+', column '+r.col+': '+r.msg+'\n';a.title='Jump to the problem';
  a.onclick=()=>{const i=docs.indexOf(d);if(i!==act)switchDoc(i);goPos(r.ln,r.col);};out.appendChild(a);
};
nlTest('syn160','disp(1)','1');
addHelp(`cat:Diagnostics (step 160)\nproblems panel|(automatic)|SciNotes checks the file while you type: unmatched brackets, unterminated strings, missing or wrong end keywords. The badge ✖/⚠ under the editor opens the Problems list; click an entry to jump to line and column. Failed runs also print \"Syntax error at line L, column C\".|if x, disp(1)`);
addNews('Step 160 – Syntax diagnostics','SciNotes now checks your code live: unmatched ( [ {, unterminated strings and missing/misplaced end keywords are reported with line and column in a Problems panel and marked ✖ in the gutter. Click an entry to jump there.');
})();}catch(e){console.error('step 160 failed',e);}


