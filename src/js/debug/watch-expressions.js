/* ===== Step 166 (plan step 10/20, debugging round): watch expressions with change highlighting, and "break when a variable changes" (data breakpoints) – watch / unwatch / watchlist / dbwatch / dbunwatch, Watch panel, watch values listed at every pause prompt ===== */
try{(function(){
const D=window.__DBG,sum=D.sum;
const W=D.watch=[];            /* {expr, sig, text, prev, chg, err, brk} */
const DW=D.dw=new Map();       /* name -> {on:true, hits:0} data breakpoints */
const frames=new WeakMap();    /* frame object -> Map(name -> sig) */
const TOPF={};
const get=e=>{try{const v=evaluate(e);if(v===undefined||v===null)return{text:'(no value)',sig:'n'};const s=sum(v);return{text:s.pv+'   ['+s.ty+' '+s.sz+']',sig:s.sig};}
  catch(x){return{text:'<'+String(x.message||x).replace(/^.*?:\s*/,'').slice(0,60)+'>',sig:'e:'+x.message,err:true};}};
function refresh(){W.forEach(w=>{const g=get(w.expr);
  if(w.sig!==undefined&&g.sig!==w.sig){w.prev=w.text;w.chg=Date.now();}
  w.sig=g.sig;w.text=g.text;w.err=!!g.err;});}
const wtext=()=>{if(!W.length&&!DW.size)return '';refresh();
  return 'watch: '+W.map(w=>w.expr+' = '+w.text.replace(/\s+\[.*$/,'')+(w.chg&&Date.now()-w.chg<1500?' (changed)':'')).join('   |   ')+(DW.size?'\nbreak on change: '+[...DW.keys()].join(', '):'')+'\n';};
/* ---- data breakpoints: compare at the start of every statement ---- */
const d0=window.__dbg;
window.__dbg=function(n){
  if(D.lvl===0&&DW.size&&n&&n.ln){
    const fr=D.stack[D.stack.length-1]||TOPF;let m=frames.get(fr);if(!m){m=new Map();frames.set(fr,m);}
    const hit=[];
    DW.forEach((x,name)=>{if(x.on===false)return;const v=scope.get(name),s=v===undefined?'<undefined>':sum(v).sig;
      if(m.has(name)&&m.get(name).sig!==s){hit.push([name,m.get(name),v===undefined?'(cleared)':sum(v).pv]);x.hits++;}
      m.set(name,{sig:s,pv:v===undefined?'(undefined)':sum(v).pv,ln:n.ln});});
    if(hit.length){
      const where=fr===TOPF?'the console script':'function '+fr.name;
      window.__pauseLoop(' '+hit.map(h=>'Variable '+h[0]+' changed: '+h[1].pv+'  ->  '+h[2]).join('\n ')+'\n  (changed by the statement before row '+n.ln+' in '+where+')'+(n.text?'\n  next statement: '+n.text:''));}
    /* remember the line of the statement that is about to run */
    DW.forEach((x,name)=>{const e=m.get(name);if(e)e.ln=n.ln;});}
  return d0.apply(this,arguments);};
/* watch values + data breakpoints in the pause prompt */
const op=window.prompt;
window.prompt=function(m,d){
  if(typeof m==='string'&&/K>> \(level/.test(m)){const t=wtext();if(t)m=m.replace(/\nK>> \(level/,'\n'+t+'K>> (level');}
  return op.call(window,m,d);};
/* ---- panel ---- */
const sec=document.createElement('section');sec.className='dock hide';sec.id='pW';sec.style.flex='1 1 0';
sec.innerHTML='<div class="dh"><span>Watch</span><span class="dbtn"><button id="wRef" title="Refresh now">⟳</button><button data-close="pW" title="Close">×</button></span></div>'+
 '<div style="display:flex;gap:4px;padding:4px 6px;flex:none;background:var(--chrome2)"><input id="wIn" placeholder="expression, e.g. x(2)+1  (Enter to add)" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1 1 auto;min-width:80px"><button id="wAdd">＋ Add</button></div>'+
 '<div class="db" id="wL" style="font:12px var(--mono);overflow:auto;flex:1 1 auto"></div>';
const anchor=document.getElementById('pRp')||document.getElementById('pK')||document.getElementById('pBp')||document.getElementById('pHist');
(anchor&&anchor.parentNode?anchor.parentNode:document.body).insertBefore(sec,anchor?anchor.nextSibling:null);
const L=sec.querySelector('#wL'),IN=sec.querySelector('#wIn');
const isId=s=>/^[A-Za-z_]\w*$/.test(s);
function render(){
  if(!W.length){L.innerHTML='<div style="padding:8px;opacity:.7">No watch expressions. Add one above (or watch(\'x\')). Tick “break” on a plain variable name to stop when it changes.</div>';return;}
  L.innerHTML=W.map((w,i)=>{const hot=w.chg&&Date.now()-w.chg<6000;
    return '<div data-i="'+i+'" style="display:flex;gap:6px;align-items:baseline;padding:2px 6px;border-bottom:1px solid #8883;flex-wrap:wrap'+(hot?';background:#eab30866':'')+'">'+
    (isId(w.expr)?'<label title="Break when this variable changes"><input type="checkbox" data-a="brk"'+(DW.has(w.expr)?' checked':'')+'> break</label>':'')+
    '<b>'+esc(w.expr)+'</b><span style="flex:1 1 120px;'+(w.err?'color:#b91c1c':'')+'">= '+esc(w.text)+(hot&&w.prev?' <small style="opacity:.7">(was '+esc(w.prev.replace(/\s+\[.*$/,''))+')</small>':'')+'</span><button data-a="del" title="Remove">×</button></div>';}).join('');}
let tm=0;function later(){if(tm)return;tm=setTimeout(()=>{tm=0;if(!sec.classList.contains('hide')){refresh();render();}},120);}
const d1=window.__dbg;window.__dbg=function(n){if(!sec.classList.contains('hide')&&D.lvl===0)later();return d1.apply(this,arguments);};
function addW(e){e=(e||'').trim();if(!e)return;if(W.some(w=>w.expr===e))return;W.push({expr:e});window.__dbgOn=true;refresh();render();}
function setBrk(name,on){if(on){if(!DW.has(name))DW.set(name,{on:true,hits:0});window.__dbgOn=true;}else DW.delete(name);}
L.addEventListener('click',e=>{const r=e.target.closest('[data-i]');if(!r)return;const w=W[+r.dataset.i];
  if(e.target.dataset.a==='del'){setBrk(w.expr,false);W.splice(+r.dataset.i,1);render();}
  else if(e.target.dataset.a==='brk')setBrk(w.expr,e.target.checked);});
sec.querySelector('#wAdd').onclick=()=>{addW(IN.value);IN.value='';};
IN.addEventListener('keydown',e=>{if(e.key==='Enter'){addW(IN.value);IN.value='';}});
sec.querySelector('#wRef').onclick=()=>{refresh();render();};
function show(on){sec.classList.toggle('hide',on===undefined?!sec.classList.contains('hide'):!on);if(!sec.classList.contains('hide')){refresh();render();}}
/* ---- commands ---- */
const strs=a=>a.map(v=>v&&v.str!==undefined?v.str:null).filter(x=>x!==null);
F.watch=a=>{const t=strs(a);if(!t.length){show(true);return null;}t.forEach(addW);show(true);return null;};
F.unwatch=a=>{const t=strs(a);if(!t.length||t[0]==='all'){W.length=0;DW.clear();render();return null;}
  t.forEach(e=>{const i=W.findIndex(w=>w.expr===e);if(i<0)throw Error('unwatch: "'+e+'" is not being watched.');W.splice(i,1);DW.delete(e);});render();return null;};
F.watchlist=()=>{refresh();Hooks.emit(W.length?' Watch expressions:\n'+W.map(w=>'   '+w.expr.padEnd(18)+'= '+w.text+(DW.has(w.expr)?'   [break on change]':'')).join('\n')+'\n':' No watch expressions.\n');return null;};
F.dbwatch=a=>{const t=strs(a);if(!t.length)throw Error('dbwatch: Wrong number of input arguments: dbwatch(\"name\") expected.');
  t.forEach(n=>{if(!isId(n))throw Error('dbwatch: \"'+n+'\" is not a variable name.');setBrk(n,true);if(!W.some(w=>w.expr===n))W.push({expr:n});});refresh();render();
  Hooks.emit(' Will stop when '+t.join(', ')+' changes.\n');return null;};
F.dbunwatch=a=>{const t=strs(a);if(!t.length||t[0]==='all')DW.clear();else t.forEach(n=>DW.delete(n));render();return null;};
window.__cmdSyntax&&['watch','unwatch','dbwatch','dbunwatch'].forEach(x=>window.__cmdSyntax.add(x));
/* dbstop if changes x */
const o=F.dbstop;F.dbstop=function(a){const t=strs(a);if(t[0]==='if'&&/^changes?$/.test(t[1]||'')){if(t.length<3)throw Error('dbstop: variable name expected after \"if changes\".');return F.dbwatch(a.slice(2));}return o(a);};
const oc=F.dbclear;F.dbclear=function(a){const t=strs(a);if(t[0]==='all'||(t[0]==='if'&&/^changes?$/.test(t[1]||''))){DW.clear();render();}return oc(a);};
try{MENUS.Control.push(['Watch window','',()=>show()]);}catch(e){}
window.__W={add:addW,list:()=>W.map(w=>({e:w.expr,t:w.text})),refresh:refresh,dw:DW};
const t=(c,e)=>nlTest('w166',c,e);
t('unwatch(\"all\"); watch(\"1+2\"); watchlist(); unwatch(\"all\")','= 3');
t('watchlist()','No watch');
t('try, dbwatch(\"1x\"), catch e, disp(e.message), end','not a variable');
t('try, unwatch(\"zzq\"), catch e, disp(e.message), end','not being watched');
t('dbwatch(\"q\"); watchlist(); dbunwatch(\"all\"); unwatch(\"all\")','break on change');
addHelp(`cat:Watch expressions (step 166)\nwatch|watch('expr') / watch|Add an expression to the Watch window (Control > Watch window). Values update after every run and at every pause; changed values are highlighted and the old value is shown.|watch('x(2)+1')\nunwatch|unwatch('expr') / unwatch('all')|Remove one or all watch expressions.|unwatch('all')\nwatchlist|watchlist()|Print all watch expressions and their current values.|watchlist()\ndbwatch|dbwatch('x') / dbstop if changes x|Break whenever the variable x changes (checked before every statement, per call frame). The pause prompt shows the old and new value.|dbwatch('total')\ndbunwatch|dbunwatch('x') / dbunwatch('all')|Remove data breakpoints (dbclear all removes them too).|dbunwatch('all')`);
addNews('Step 166 – Watch expressions','New Watch window: add any expression, values refresh after each run and at every pause, changed values are highlighted with the previous value. Tick “break” (or dbwatch(\"x\") / dbstop if changes x) to stop the moment a variable changes.');
})();}catch(e){console.error('step 166 failed',e);}

