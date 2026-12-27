/* ===== Step 165 (plan step 9/20, debugging round): live stepping – time-travel recorder. dbrecord on, run the script, then dbreplay: step forward / back / over / out through every recorded statement with the call stack and every variable (changes highlighted). Shared value-summary helper __DBG.sum for the next steps ===== */
try{(function(){
const D=window.__DBG;
/* ---- value summary (type, size, preview, signature) – also used by later steps ---- */
const num=x=>x===null||x===undefined?'NaN':(Number.isInteger(x)?String(x):(+x).toPrecision(5).replace(/\.?0+(e|$)/,'$1'));
function sum(v,deep){
  if(v==null)return{ty:'?',sz:'',pv:'',sig:'?'};
  if(v.fn&&!v.d&&!v.ct)return{ty:'function',sz:'',pv:'function',sig:'fn'};
  if(v.str!==undefined&&!v.ct){const s=String(v.str);return{ty:'string',sz:'1x1',pv:'"'+(s.length>40?s.slice(0,40)+'…':s)+'"',sig:'s:'+s};}
  if(v.ct){const n=v.items?v.items.length:0,names=v.names;
    const ty=v.ct,sz=ty==='struct'?'1x1':(v.r!==undefined?v.r+'x'+v.c:n+'x1');
    let pv=ty==='struct'&&names?'{'+names.slice(0,5).join(', ')+(names.length>5?', …':'')+'}':n+' element'+(n===1?'':'s');
    let sig=ty+':'+n+':'+(names?names.join(','):'');
    if(!deep&&v.items)sig+=':'+v.items.slice(0,30).map(x=>sum(x,true).sig).join('|');
    return{ty:ty,sz:sz,pv:pv,sig:sig};}
  if(v.d){const n=v.d.length,r=v.r!==undefined?v.r:1,c=v.c!==undefined?v.c:n;
    const ty=v.b?'boolean':v.it?v.it:(v.im?'complex':'double');
    const sz=v.dims?v.dims.join('x'):r+'x'+c;
    let pv;if(n===0)pv='[]';else if(n===1)pv=v.im?num(v.d[0])+(v.im[0]<0?'-':'+')+num(Math.abs(v.im[0]))+'i':(v.b?(v.d[0]?'%t':'%f'):num(v.d[0]));
    else pv='['+v.d.slice(0,6).map(num).join(' ')+(n>6?' …':'')+']';
    let a=0;for(let i=0;i<n;i++){const x=v.d[i];a+=(x===null||!isFinite(x))?7:x*(1+(i%13)*0.37);}
    return{ty:ty,sz:sz,pv:pv,sig:ty+':'+sz+':'+(n<=60?v.d.join(','):v.d.slice(0,30).join(',')+'..'+a)+(v.im?':'+(v.im.length<=60?v.im.join(','):v.im.slice(0,30).join(',')):'')};}
  return{ty:typeof v,sz:'',pv:'',sig:'o'};}
D.sum=sum;
function snapVars(){const o=[];scope.forEach((v,k)=>{if(v&&v.hid||k==='nargin'||k==='nargout')return;o.push([k,sum(v)]);});o.sort((a,b)=>a[0]<b[0]?-1:1);return o;}
/* ---- recorder ---- */
const R=D.rec={on:false,ev:[],max:4000,trunc:false,cur:0};
const rel=(name,ln)=>{const f=funcs.get(name);return f&&f.ln&&ln?ln-f.ln+1:ln;};
const d0=window.__dbg;
window.__dbg=function(n){
  if(R.on&&D.lvl===0&&n&&n.ln&&!/^\s*(dbrecord|dbreplay|dbtimeline|kconsole|khistory)\b/.test(n.text||'')){
    if(R.ev.length>=R.max){if(!R.trunc){R.trunc=true;}}
    else{const top=D.stack[D.stack.length-1];
      R.ev.push({ln:n.ln,fn:top?top.name:null,rl:top?rel(top.name,n.ln):n.ln,depth:D.stack.length,stack:D.stack.map(f=>f.name),text:n.text||('<'+n.t+'>'),vars:snapVars()});
      later();}}
  return d0.apply(this,arguments);};
const e0=window.__dbgErr;
window.__dbgErr=function(e,n){
  if(R.on&&R.ev.length&&!e.__rec){e.__rec=true;const l=R.ev[R.ev.length-1];if(!l.err)l.err=e.message;}
  return e0&&e0.apply(this,arguments);};
/* ---- replay panel ---- */
const sec=document.createElement('section');sec.className='dock hide';sec.id='pRp';sec.style.flex='1 1 0';
sec.innerHTML='<div class="dh"><span id="rpT">Replay</span><span class="dbtn"><button id="rpClr" title="Clear recording">Clear</button><button data-close="pRp" title="Close">×</button></span></div>'+
 '<div style="display:flex;gap:3px;align-items:center;padding:3px 6px;flex:none;flex-wrap:wrap;background:var(--chrome2)"><button id="rpF" title="First">⏮</button><button id="rpB" title="Step back">◀</button><button id="rpN" title="Step forward (into)">▶</button><button id="rpO" title="Step over">⤼</button><button id="rpU" title="Step out">⤴</button><button id="rpL" title="Last">⏭</button><button id="rpE" title="Go to the error">⚠</button><input id="rpS" type="range" min="0" max="0" value="0" style="flex:1 1 90px;min-width:70px"></div>'+
 '<div id="rpI" style="font:12px var(--mono);padding:3px 6px;flex:none"></div><div class="db" id="rpV" style="font:12px var(--mono);overflow:auto;flex:1 1 auto"></div>';
const kS=document.getElementById('pK'),bpS=document.getElementById('pBp'),hist=document.getElementById('pHist');
const anchor=kS||bpS||hist;(anchor&&anchor.parentNode?anchor.parentNode:document.body).insertBefore(sec,anchor?anchor.nextSibling:null);
const I=sec.querySelector('#rpI'),V=sec.querySelector('#rpV'),S=sec.querySelector('#rpS');
let tm=0,autoOpen=false;
function later(){if(tm)return;tm=setTimeout(()=>{tm=0;S.max=Math.max(0,R.ev.length-1);if(autoOpen&&R.ev.length){autoOpen=false;R.cur=0;show(true);}else if(!sec.classList.contains('hide'))render();},60);}
function render(){
  const n=R.ev.length;sec.querySelector('#rpT').textContent='Replay'+(n?' – '+(R.cur+1)+' / '+n+(R.trunc?' (recording stopped at '+R.max+')':''):'');
  if(!n){I.textContent=' Nothing recorded. Type dbrecord on, run your script, then dbreplay.';V.innerHTML='';return;}
  if(R.cur>=n)R.cur=n-1;if(R.cur<0)R.cur=0;S.max=n-1;S.value=R.cur;
  const e=R.ev[R.cur],p=R.cur>0?R.ev[R.cur-1]:null;
  const st=e.stack.slice().reverse().map(x=>x).concat(['top level']);
  I.innerHTML='<div><b>'+(e.fn?'line '+e.rl+' of '+esc(e.fn):'top level, row '+e.ln)+'</b> &nbsp; <code>'+esc(e.text)+'</code></div>'+
    '<div style="opacity:.75">stack: '+st.map(esc).join(' ← ')+'</div>'+(e.err?'<div style="color:#b91c1c">⚠ error here: '+esc(e.err)+'</div>':'');
  const pm=new Map(p&&p.depth===e.depth&&p.fn===e.fn?p.vars:[]);
  let h='<table style="border-collapse:collapse;width:100%"><tr style="opacity:.7"><td>name</td><td>type</td><td>size</td><td>value</td></tr>';
  e.vars.forEach(([k,s])=>{const o=pm.get(k);const cls=!p||p.fn!==e.fn||p.depth!==e.depth?'':!o?'background:#16a34a33':(o.sig!==s.sig?'background:#eab30866':'');
    h+='<tr style="'+cls+'"><td><b>'+esc(k)+'</b></td><td>'+esc(s.ty)+'</td><td>'+esc(s.sz)+'</td><td>'+esc(s.pv)+(o&&o.sig!==s.sig?' <small style="opacity:.7">(was '+esc(o.pv)+')</small>':'')+'</td></tr>';});
  V.innerHTML=h+'</table>';}
function go(i){R.cur=Math.max(0,Math.min(R.ev.length-1,i));render();}
function over(dir){const e=R.ev[R.cur];if(!e)return;let i=R.cur+dir;
  while(i>=0&&i<R.ev.length&&R.ev[i].depth>e.depth)i+=dir;go(i);}
function out(){const e=R.ev[R.cur];if(!e)return;let i=R.cur+1;while(i<R.ev.length&&R.ev[i].depth>=e.depth&&e.depth>0)i++;go(Math.min(i,R.ev.length-1));}
sec.querySelector('#rpF').onclick=()=>go(0);sec.querySelector('#rpL').onclick=()=>go(R.ev.length-1);
sec.querySelector('#rpB').onclick=()=>go(R.cur-1);sec.querySelector('#rpN').onclick=()=>go(R.cur+1);
sec.querySelector('#rpO').onclick=()=>over(1);sec.querySelector('#rpU').onclick=out;
sec.querySelector('#rpE').onclick=()=>{const i=R.ev.findIndex(x=>x.err);if(i>=0)go(i);};
S.oninput=()=>go(+S.value);
sec.querySelector('#rpClr').onclick=()=>{R.ev.length=0;R.trunc=false;R.cur=0;render();};
function show(on){sec.classList.toggle('hide',on===undefined?!sec.classList.contains('hide'):!on);if(!sec.classList.contains('hide'))render();}
/* command syntax: dbrecord on  ->  dbrecord("on") (also kconsole inline, dbreplay 3) */
window.__cmdSyntax=window.__cmdSyntax||new Set();
['dbrecord','dbreplay','kconsole'].forEach(x=>window.__cmdSyntax.add(x));
if(!window.__cmdWrapped){window.__cmdWrapped=true;
  const ev=evaluate;
  evaluate=function(s,c){
    if(typeof s==='string'){const m=s.match(/^\s*([A-Za-z_]\w*)\s+(?![=(])([^;=]*?)\s*(;?)\s*$/);
      if(m&&window.__cmdSyntax.has(m[1])){const ar=m[2].split(/[\s,]+/).filter(Boolean).map(x=>/^-?\d+(\.\d+)?$/.test(x)?x:'"'+x.replace(/"/g,'')+'"').join(',');s=m[1]+'('+ar+')'+m[3];}}
    return ev.call(this,s,c);};}
/* ---- commands ---- */
const arg=(a,i)=>a.length>i&&a[i].str!==undefined?a[i].str:null;
F.dbrecord=a=>{const m=arg(a,0)||'status';
  if(m==='on'){R.on=true;R.ev.length=0;R.trunc=false;R.cur=0;autoOpen=true;window.__dbgOn=true;Hooks.emit(' Recording on: run your script; the Replay panel opens when it finishes (max '+R.max+' statements).\n');}
  else if(m==='off'){R.on=false;autoOpen=false;Hooks.emit(' Recording off ('+R.ev.length+' statements kept – dbreplay to view).\n');}
  else if(m==='clear'){R.ev.length=0;R.trunc=false;R.cur=0;render();}
  else if(m==='status')Hooks.emit(' Recording '+(R.on?'on':'off')+': '+R.ev.length+' statements'+(R.trunc?' (full – later statements not recorded)':'')+'.\n');
  else if(m==='max'){const v=a[1]&&a[1].d?a[1].d[0]:0;if(!(v>=10&&v<=50000))throw Error('dbrecord: max must be between 10 and 50000.');R.max=v;}
  else throw Error('dbrecord: Wrong value for input argument #1: "on", "off", "clear", "status" or "max" expected.');return null;};
F.dbreplay=a=>{if(!R.ev.length)throw Error('dbreplay: nothing recorded – use dbrecord on, run a script, then dbreplay.');
  if(a.length&&a[0].d){const n=a[0].d[0];if(!Number.isInteger(n)||n<1||n>R.ev.length)throw Error('dbreplay: statement number must be between 1 and '+R.ev.length+'.');R.cur=n-1;}
  show(true);return null;};
F.dbtimeline=a=>{if(!R.ev.length){Hooks.emit(' (no recording)\n');return null;}
  const k=a.length&&a[0].d?Math.max(1,a[0].d[0]):R.ev.length;
  Hooks.emit(R.ev.slice(0,k).map((e,i)=>' '+String(i+1).padStart(4)+'  '+'  '.repeat(Math.min(e.depth,8))+(e.fn?e.fn+':'+e.rl:'top:'+e.ln)+'  '+e.text.slice(0,60)+(e.err?'   !! '+e.err:'')).join('\n')+'\n');return null;};
try{MENUS.Control.push(['Replay (time-travel debugger)','',()=>show()]);}catch(e){}
window.__RP={go:go,over:over,out:out,cur:()=>R.cur,n:()=>R.ev.length,info:()=>I.textContent,vars:()=>V.textContent,show:show};
const t=(c,e)=>nlTest('rp165',c,e);
t('dbrecord(\"status\")','Recording off');
t('dbrecord(\"on\"); x=1; y=2; dbrecord(\"off\"); dbtimeline(); dbrecord(\"clear\")','y=2');
t('try, dbreplay(), catch e, disp(e.message), end','nothing recorded');
t('try, dbrecord(\"zz\"), catch e, disp(e.message), end','expected');
addHelp(`cat:Live stepping / replay (step 165)\ndbrecord|dbrecord(\"on\"|\"off\"|\"clear\"|\"status\"|\"max\",n)|Record every statement with the call stack and all variables. Afterwards dbreplay steps forward and backward through the run.|dbrecord(\"on\")\ndbreplay|dbreplay([n])|Open the Replay panel (Control > Replay): ⏮ ◀ ▶ ⤼ over ⤴ out ⏭, ⚠ jumps to the error; changed variables are highlighted.|dbreplay()\ndbtimeline|dbtimeline([n])|Print the recorded statements as an indented timeline.|dbtimeline(20)`);
addNews('Step 165 – Live stepping (time-travel)','dbrecord on, run a script, and the Replay panel opens: step forward, back, over or out through every statement, with the call stack and all variables (changes highlighted, previous value shown). A running script cannot wait for a panel, so recording + replay is how NumLab Gamma steps live without a blocking dialog.');
})();}catch(e){console.error('step 165 failed',e);}

