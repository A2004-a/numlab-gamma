/* ===== Step 161 (plan step 5/20, debugging round): static linter – variables never used, names not defined, unreachable code after return / break / continue / error; results join the Problems panel as warnings ===== */
try{(function(){
const LKW=new Set('if then else elseif end for while do select switch case otherwise try catch function endfunction endif endfor endwhile endselect endswitch end_try_catch return break continue global persistent clear clc'.split(' '));
const LOPEN=new Set(['if','for','while','function','select','switch','try']);
const LCLOSE=new Set(['end','endif','endfor','endwhile','endfunction','endselect','endswitch','end_try_catch']);
const LDYN=/\b(eval|evalin|exec|execstr|load|assignin|clearvars)\s*\(/;
function lint160(text,known){
  known=known||(()=>false);
  const out=[],lines=String(text).split(/\r?\n/);
  const add=(ln,col,len,msg)=>out.push({ln,col,len:len||1,sev:'warning',msg});
  const dyn=LDYN.test(text);
  const scopes=[],fnames=new Set();let cur={top:true,defs:new Map(),uses:new Map(),out:[],ln:1};scopes.push(cur);
  const stack=[];let depth=0,dead=null;
  const def=(n,ln,col,kind,disp)=>{if(!cur.defs.has(n))cur.defs.set(n,{ln,col,kind,disp,used:false});else if(disp)cur.defs.get(n).disp=true;};
  const use=(n,ln,col)=>{if(!cur.uses.has(n))cur.uses.set(n,{ln,col});const d=cur.defs.get(n);if(d)d.used=true;};
  const idsIn=(s,base,ln,fn)=>{const re=/[A-Za-z_]\w*/g;let m;while((m=re.exec(s))){const p=m.index?s[m.index-1]:'';if(p==='.'||p==='%'||p==='$')continue;
    if(/\d/.test(p)&&/^\d/.test(s.slice(m.index-1)))continue;if(LKW.has(m[0]))continue;fn(m[0],base+m.index+1);}};
  for(let i=0;i<lines.length;i++){
    let L=lines[i],q='',s='';
    for(let k=0;k<L.length;k++){const c=L[k],p=k?L[k-1]:'';
      if(q){if(c===q){if(L[k+1]===q){s+='  ';k++;continue;}q='';s+=c;}else s+=' ';continue;}
      if(c==='/'&&L[k+1]==='/')break;
      if(c==='"'||(c==="'"&&!(p&&/[\w)\]}'.]/.test(p)))){q=c;s+=c;continue;}
      s+=c;}
    const ln=i+1,t=s.trim();if(!t){continue;}
    /* split into statements at depth 0 */
    const segs=[];let st=0,d=depth;
    for(let k=0;k<s.length;k++){const c=s[k];
      if(c==='('||c==='['||c==='{')d++;else if(c===')'||c===']'||c==='}')d=Math.max(0,d-1);
      else if((c===';'||c===',')&&d===0){segs.push([st,k,c]);st=k+1;}}
    segs.push([st,s.length,'']);depth=d;
    for(const [a,b,sep] of segs){
      let seg=s.slice(a,b),lead=seg.length-seg.trimStart().length;seg=seg.trim();if(!seg)continue;const base=a+lead;
      const w=(seg.match(/^[A-Za-z_]\w*/)||[''])[0];
      /* unreachable code */
      if(dead&&!LCLOSE.has(w)&&!/^(else|elseif|case|otherwise|catch)$/.test(w)&&!dead.done){add(ln,base+1,seg.length,'unreachable code after \''+dead.w+'\' (line '+dead.ln+')');dead.done=true;}
      if(LCLOSE.has(w)||/^(else|elseif|case|otherwise|catch)$/.test(w))dead=null;
      if(LOPEN.has(w))stack.push(w);
      if(LCLOSE.has(w)){const o=stack.pop();if(o==='function'||w==='endfunction'){cur=scopes[0];}}
      if(/^(return|break|continue)$/.test(w)&&seg===w)dead={w,ln};
      else if(/^error\s*\(/.test(seg)&&stack.length>=0&&!/^error\s*\([^)]*\)\s*\S/.test(seg))dead={w:'error',ln};
      if(w==='function'){
        const m=seg.match(/^function\s+(?:(\[[^\]]*\]|[A-Za-z_]\w*)\s*=\s*)?([A-Za-z_]\w*)\s*(?:\(([^)]*)\))?/);
        if(m){fnames.add(m[2]);cur={top:false,name:m[2],defs:new Map(),uses:new Map(),out:[],ln};scopes.push(cur);
          (m[3]||'').split(',').map(x=>x.trim().replace(/=.*/,'')).filter(Boolean).forEach(n=>def(n,ln,base+1,'param'));
          if(m[1])m[1].replace(/[\[\]]/g,'').split(',').map(x=>x.trim()).filter(Boolean).forEach(n=>{def(n,ln,base+1,'out');cur.out.push(n);});}
        continue;}
      if(w==='global'||w==='persistent'){idsIn(seg,base,ln,(n,c)=>{def(n,ln,c,'param');});continue;}
      if(w==='clear'||w==='clc')continue;
      if(w==='catch'){const m=seg.match(/^catch\s+([A-Za-z_]\w*)/);if(m)def(m[1],ln,base+7,'param');continue;}
      let m;const disp=sep!==';';
      if(w==='for'&&(m=seg.match(/^for\s+\(?\s*([A-Za-z_]\w*)\s*=/))){def(m[1],ln,base+5,'loop');idsIn(seg.slice(m[0].length),base+m[0].length,ln,(n,c)=>use(n,ln,c));continue;}
      if((m=seg.match(/^\[([^\]=]*)\]\s*=(?!=)/))){
        m[1].split(/[,\s]+/).filter(x=>/^[A-Za-z_]\w*$/.test(x)).forEach(n=>def(n,ln,base+1,'var',disp));
        idsIn(seg.slice(m[0].length),base+m[0].length,ln,(n,c)=>use(n,ln,c));continue;}
      if((m=seg.match(/^([A-Za-z_]\w*)\s*((?:\([^=]*?\)|\{[^=]*?\}|\.\w+)*)\s*([+\-*\/]?)=(?!=)/))&&!LKW.has(m[1])){
        const idx=m[2];
        if(idx||m[3]){def(m[1],ln,base+1,'var',true);use(m[1],ln,base+1);}else def(m[1],ln,base+1,'var',disp);
        idsIn(seg.slice(m[1].length),base+m[1].length,ln,(n,c)=>use(n,ln,c));continue;}
      idsIn(seg,base,ln,(n,c)=>use(n,ln,c));
    }
  }
  /* report */
  const all=new Set();scopes.forEach(sc=>sc.defs.forEach((v,n)=>all.add(n)));
  const usedAnywhere=new Set();scopes.forEach(sc=>sc.uses.forEach((v,n)=>usedAnywhere.add(n)));
  scopes.forEach(sc=>{
    sc.defs.forEach((v,n)=>{
      if(n==='_'||n==='ans')return;
      if(sc.top){if(v.kind==='var'&&!v.disp&&!usedAnywhere.has(n)&&!dyn)add(v.ln,v.col,n.length,"variable '"+n+"' is assigned but never used");}
      else if(v.kind==='var'&&!v.used&&!v.disp&&!usedAnywhere.has(n)&&!dyn)add(v.ln,v.col,n.length,"variable '"+n+"' is assigned but never used in function "+sc.name);
      else if(v.kind==='out'&&!sc.assigned){}});
    if(!sc.top&&!dyn)sc.out.forEach(o=>{ if(![...sc.uses.keys()].includes(o)&&!sc.defsAssigned)void 0;});
    if(!dyn)sc.uses.forEach((p,n)=>{if(sc.defs.has(n)||all.has(n)||fnames.has(n)||known(n))return;add(p.ln,p.col,n.length,"'"+n+"' is not defined (no assignment, function or workspace variable)");});
  });
  out.sort((a,b)=>a.ln-b.ln||a.col-b.col);return out;}

const fnOther=()=>{const s=new Set(),re=/^\s*function\b[^\n]*?(?:=\s*|\s)([A-Za-z_]\w*)\s*(?:\(|$|\n|,|;)/gm;
  const add=tx=>{let m;re.lastIndex=0;while((m=re.exec(tx||'')))s.add(m[1]);};
  docs.forEach(d=>add(d.text));Object.keys(files||{}).forEach(k=>add(files[k]));return s;};
const known=o=>n=>{try{return scope.has(n)||funcs.has(n)||!!F[n]||(typeof CONSTS!=='undefined'&&!!CONSTS[n])||o.has(n);}catch(e){return false;}};
window.__lint=lint160;
window.__lintHook=(text,syn)=>{
  if(syn.some(x=>x.sev==='error'))return[];
  try{return lint160(text,known(fnOther()));}catch(e){return[];}};
window.__lintHook.on=true;
nlTest('lint161','disp(1)','1');
addHelp(`cat:Diagnostics (step 161)\nlinter|(automatic)|The Problems panel also lists warnings: variables assigned but never used, names that are not defined anywhere, and code after return / break / continue / error that can never run. Click a warning to jump to it. Warnings are skipped while syntax errors exist and when the file uses eval/exec/load.|function y=f(x), t=1; y=x; return; disp(1); endfunction`);
addNews('Step 161 – Static linter','The Problems panel now warns about unused variables, undefined names and unreachable code (⚠ in the gutter). It stays quiet while there are syntax errors and in files that use eval/exec/load.');
})();}catch(e){console.error('step 161 failed',e);}


