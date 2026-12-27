/* ===== Step 159 (plan step 3/20, debugging round): Scilab-style error display – "at line N of function f called by :" for every frame, clickable frames that open the right file, red marker placed in the file that really holds the failing function ===== */
try{(function(){
const findDoc=name=>{ /* which open file / stored file defines function `name` ? */
  const re=new RegExp('^\\s*function\\b[^\\n]*?(?:=\\s*|\\s)'+name.replace(/[^\w]/g,'')+'\\s*(\\(|$|\\n|,|;)','m');
  for(let i=0;i<docs.length;i++){const tx=(i===act?ta.value:docs[i].text)||'';if(re.test(tx))return{doc:docs[i].name};}
  for(const k of Object.keys(files||{})){if(re.test(files[k]||''))return{doc:k};}
  return null;};
const relOf=(name,ln)=>{const f=funcs.get(name);return f&&f.ln&&ln?ln-f.ln+1:ln;};
const goto=(doc,ln)=>{let i=docs.findIndex(d=>d.name===doc);if(i<0&&typeof openDoc==='function'){openDoc(doc);i=docs.findIndex(d=>d.name===doc);}
  if(i>=0){if(i!==act)switchDoc(i);jumpTo(ln);}};
function link(txt,doc,ln){
  if(!doc){Hooks.emit(txt+'\n','err');return;}
  const a=document.createElement('a');a.textContent=txt+'\n';a.className='err';a.style.cssText='cursor:pointer;text-decoration:underline';
  a.title='Open '+doc+' at line '+ln;a.onclick=()=>goto(doc,ln);out.appendChild(a);}
const rp1=reportError;
reportError=function(e,isScript,name){
  const stk=e&&e.stk||[];
  if(!(e instanceof Error)||!stk.length)return rp1(e,isScript,name);
  /* let the older layers do the bookkeeping (lasterr, red marker) but keep their text off screen */
  const oe=Hooks.emit,oa=out.appendChild;Hooks.emit=()=>{};out.appendChild=function(x){return x;};
  let marker=null;
  try{rp1(e,isScript,name);}finally{Hooks.emit=oe;out.appendChild=oa;}
  const q=errNorm(e);
  Hooks.emit('!--error '+q.n+'\n'+q.msg+'\n','err');
  const frames=stk.slice().reverse();
  let topFile=null;
  frames.forEach((f,k)=>{
    const loc=findDoc(f.name);if(k===0)topFile=loc;
    link('at line '+(f.line?relOf(f.name,f.line):'?')+' of function '+f.name+' called by :',loc&&loc.doc,f.line);
  });
  if(isScript&&name&&e.top)link('at line '+e.top+' of '+name,name,e.top);
  else if(!isScript)Hooks.emit('(console)\n','err');
  /* the red band belongs in the file that holds the failing function */
  if(topFile&&stk[stk.length-1].line&&window.__errMark){
    const m=window.__errMark();
    if(m&&m.name!==topFile.doc){m.name=topFile.doc;m.ln=stk[stk.length-1].line;
      const i=docs.findIndex(d=>d.name===topFile.doc);if(i>=0){if(i!==act)switchDoc(i);renderEditor();jumpTo(m.ln);}}
    else if(!m){/* console call into a file's function: no marker was set; set one through a fresh report */
      const e2=Object.assign(Error(e.message),{ln:stk[stk.length-1].line,stk:[]});rp1(e2,true,topFile.doc);
    }
  }
};
const t=(c,e)=>nlTest('err159',c,e);
/* run through the real console path and read the screen text */
window.__errText=function(code,isScript,name){
  let txt='';const oe=Hooks.emit,oa=out.appendChild;
  Hooks.emit=(s)=>{txt+=s;};out.appendChild=function(x){txt+=x.textContent||'';return x;};
  try{try{runScript(code);}catch(e){reportError(e,isScript,name);}}finally{Hooks.emit=oe;out.appendChild=oa;}
  return txt;};
nlTest('err159','disp(1)','1');
addHelp(`cat:Error handling (step 159)\nerror report|(automatic)|A failing call chain prints Scilab-style lines: \"at line N of function f called by :\" – each frame is a link that opens the file at that line; the red band is placed in the file that holds the failing function.|function y=h(x), error(\"boom\"); endfunction; function y=g(x), y=h(x); endfunction; g(1)`);
addNews('Step 159 – Scilab-style error report','Errors inside functions now list every frame (at line N of function f called by :) and the calling script line; each line is a link that opens the right file. The red marker lands in the file containing the failing function.');
})();}catch(e){console.error('step 159 failed',e);}

