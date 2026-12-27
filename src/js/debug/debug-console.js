/* ===== Step 164 (plan step 8/20, debugging round): K>> debug console – inline panel with its own prompt, history (up/down), frame navigation; "dbstop if error" now stops post-mortem inside the panel (no browser dialog); the blocking pause prompt is labelled K>> and lists recent commands ===== */
try{(function(){
const D=window.__DBG;D.inline=true;D.hist=D.hist||[];
/* 1) pause dialog (used for breakpoints, which must block the running script): K>> label + recent commands */
const op=window.prompt;
window.prompt=function(m,d){
  if(typeof m==='string'&&/\n-\d+->\s+resume = continue/.test(m)){
    const h=D.hist.slice(-3);
    m=m.replace(/\n-(\d+)->\s+resume = continue/,(x,l)=>'\n'+(h.length?'recent: '+h.join('   |   ')+'\n':'')+'K>> (level '+l+')  resume = continue');
    const r=op.call(window,m,d);if(r!==null&&r.trim())D.hist.push(r.trim());return r;}
  return op.call(window,m,d);};
/* 2) inline K>> panel */
const sec=document.createElement('section');sec.className='dock hide';sec.id='pK';sec.style.flex='1 1 0';
sec.innerHTML='<div class="dh"><span id="kTitle">Debug console K>></span><span class="dbtn"><button id="kUp" title="Caller frame (dbup)">▲</button><button id="kDn" title="Callee frame (dbdown)">▼</button><button id="kClr" title="Clear output">Clear</button><button data-close="pK" title="Close">×</button></span></div>'+
 '<div class="db" id="kOut" style="font:12px var(--mono);padding:4px 6px;white-space:pre-wrap;overflow:auto;flex:1 1 auto;min-height:40px"></div>'+
 '<div style="display:flex;gap:4px;align-items:center;padding:4px 6px;flex:none;background:var(--chrome2)"><b style="font-family:var(--mono)">K&gt;&gt;</b><input id="kIn" placeholder="expression or command – whos, dbstack, dbup, dbdown, resume" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1 1 auto;min-width:60px"></div>';
const bpS=document.getElementById('pBp'),hist=document.getElementById('pHist');
(bpS&&bpS.parentNode?bpS.parentNode:(hist&&hist.parentNode?hist.parentNode:document.body)).insertBefore(sec,bpS?bpS.nextSibling:(hist?hist.nextSibling:null));
const O=sec.querySelector('#kOut'),I=sec.querySelector('#kIn');
let snap=null,hp=0;
const put=(s,c)=>{const d=document.createElement('div');if(c)d.style.color=c;d.textContent=s;O.appendChild(d);O.scrollTop=O.scrollHeight;};
const rel=(name,ln)=>{const f=funcs.get(name);return f&&f.ln&&ln?ln-f.ln+1:ln;};
function frameLabel(sel){const n=snap.frames.length;if(sel>=n)return 'top level (console / script)';const f=snap.frames[n-1-sel];return 'function '+f.name+(f.line?' (line '+rel(f.name,f.line)+')':'');}
function applySel(){const n=snap.frames.length,s=snap.sel;
  if(s>=n)scope=globalScope;else{const f=snap.frames[n-1-s];scope=(s===0?snap.cur:f.scope)||snap.cur;}}
function title(){sec.querySelector('#kTitle').textContent=snap?'K>>  frame '+snap.sel+': '+frameLabel(snap.sel):'Debug console K>>';}
function show(on){sec.classList.toggle('hide',on===undefined?!sec.classList.contains('hide'):!on);if(!sec.classList.contains('hide')){title();setTimeout(()=>{try{I.focus();}catch(e){}},0);}}
function close(){snap=null;title();put(' (session ended – no active stop)','#888');}
function run(txt){
  txt=(txt||'').trim();if(!txt)return '';
  put('K>> '+txt,'#0f766e');D.hist.push(txt);hp=D.hist.length;
  if(!snap){
    if(/^(resume|dbcont|dbquit|c|exit)$/.test(txt)){put(' not stopped.','#888');return '';}
    let out='';const w=window.wr;window.wr=s=>{out+=s;};try{ECHO_ALL=true;execText(txt);}catch(e){out+=' !--error '+(e&&e.message||e)+'\n';}ECHO_ALL=false;window.wr=w;
    if(out)put(out.replace(/\s+$/,''));return out;}
  if(/^(resume|dbcont|dbquit|dbstep.*|c|exit)$/.test(txt)){
    put(/^dbstep/.test(txt)?' (the run has already ended – stepping is only possible at a breakpoint; use dbstop in f at N)':' Left debug mode.','#888');
    if(!/^dbstep/.test(txt)){snap=null;title();}return '';}
  const real=scope,fr=snap.frames;let out='';const w=window.wr;window.wr=s=>{out+=s;};
  D.stack.length=0;fr.forEach(f=>D.stack.push(f));D.lvl=1;D.real=real;D.sel=snap.sel;D.cmd=null;
  try{applySel();ECHO_ALL=true;try{execText(txt);}finally{ECHO_ALL=false;}snap.sel=D.sel;
    if(D.cmd==='quit'||D.cmd==='cont'){D.cmd=null;snap=null;}}
  catch(e){out+=' !--error '+(e&&e.message||e)+'\n';}
  finally{window.wr=w;D.stack.length=0;D.lvl=0;D.cmd=null;D.real=null;D.sel=0;scope=real;}
  if(out)put(out.replace(/\s+$/,''));title();return out;}
I.addEventListener('keydown',e=>{
  if(e.key==='Enter'){e.preventDefault();const v=I.value;I.value='';run(v);}
  else if(e.key==='ArrowUp'){e.preventDefault();if(D.hist.length){hp=Math.max(0,hp-1);I.value=D.hist[hp]||'';}}
  else if(e.key==='ArrowDown'){e.preventDefault();hp=Math.min(D.hist.length,hp+1);I.value=D.hist[hp]||'';}});
sec.querySelector('#kUp').onclick=()=>run('dbup');sec.querySelector('#kDn').onclick=()=>run('dbdown');
sec.querySelector('#kClr').onclick=()=>{O.textContent='';};
/* 3) dbstop if error -> post-mortem stop shown in the panel (the run unwinds normally, frames are kept) */
const e0=window.__dbgErr;
window.__dbgErr=function(e,n){
  if(!D.inline||!D.stopErr||D.lvl>0||e.__dbs||/Execution aborted/.test(e.message))return e0.apply(this,arguments);
  e.__dbs=true;const top=D.stack[D.stack.length-1];if(top){top.scope=scope;top.line=n.ln||top.line;}
  snap={frames:D.stack.map(f=>({name:f.name,line:f.line,scope:f.scope||null})),cur:scope,sel:0,msg:e.message,ln:n.ln};
  const t=snap.frames[snap.frames.length-1];
  O.textContent='';put(' Stopped at error in '+(t?'function '+t.name+' (line '+(t.line?rel(t.name,t.line):'?')+')':'the console script (line '+(n.ln||'?')+')')+' :','#b45309');
  put('    '+e.message,'#b91c1c');
  const L=[];const nf=snap.frames.length;for(let s=0;s<=nf;s++)L.push((s===0?' > ':'   ')+'frame '+s+': '+frameLabel(s));
  put(' Call stack (innermost first):\n'+L.join('\n'));put(' Inspect variables, change them, use dbup / dbdown, or type resume.','#888');
  show(true);};
/* 4) commands */
F.kconsole=a=>{const m=a.length&&a[0].str!==undefined?a[0].str:'open';
  if(m==='open')show(true);else if(m==='close')show(false);
  else if(m==='inline'){D.inline=true;Hooks.emit(' K>> console: errors stop inside the panel (inline).\n');}
  else if(m==='dialog'){D.inline=false;Hooks.emit(' K>> console: errors stop in the blocking dialog.\n');}
  else if(m==='status')Hooks.emit(' K>> console: '+(D.inline?'inline':'dialog')+' mode, '+(snap?'stopped in '+frameLabel(snap.sel):'no active stop')+', '+D.hist.length+' commands in history.\n');
  else throw Error('kconsole: Wrong value for input argument #1: "open", "close", "inline", "dialog" or "status" expected.');return null;};
F.khistory=()=>{Hooks.emit(D.hist.length?D.hist.map((h,i)=>' '+String(i+1).padStart(3)+'  '+h).join('\n')+'\n':' (K>> history is empty)\n');return null;};
try{MENUS.Control.push(['Debug console (K>>)','',()=>show()]);}catch(e){}
window.__K={run:run,snap:()=>snap,out:()=>O.textContent};
const t=(c,e)=>nlTest('k164',c,e);
t('kconsole("status")','inline mode');
t('kconsole("dialog"); kconsole("status"); kconsole("inline")','dialog mode');
t('try, kconsole("zzz"), catch e, disp(e.message), end','expected');
addHelp(`cat:Debug console K>> (step 164)\nkconsole|kconsole(\"open\"|\"close\"|\"inline\"|\"dialog\"|\"status\")|Open the inline K>> debug console. In inline mode (default) \"dbstop if error\" stops after the failing statement and the panel keeps every frame so you can inspect variables with whos, dbup and dbdown. \"dialog\" returns to the blocking prompt.|kconsole(\"open\")\nkhistory|khistory()|List the commands typed at the K>> prompt (Up / Down recall them in the panel).|khistory()`);
addNews('Step 164 – K>> debug console','New inline K>> panel (Control > Debug console): type any expression or command, Up/Down recalls history, ▲ ▼ switch frames. dbstop if error now stops inside the panel instead of a browser dialog. Breakpoints still use the blocking prompt (labelled K>>) because the script has to wait for you.');
})();}catch(e){console.error('step 164 failed',e);}

