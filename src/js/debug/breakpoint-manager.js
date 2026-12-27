/* ===== Step 163 (plan step 7/20, debugging round): breakpoint manager – conditional, hit-count, log-point, enable/disable, top-level (console/script) breakpoints, Breakpoints panel ===== */
try{(function(){
const D=window.__DBG;
D.bpx=new Map();
const TOP='@top';
const isTop=n=>n===TOP||(n==='top'&&!funcs.has('top'));
const KEY=(fn,ln)=>(fn||TOP)+':'+ln;
const lab=k=>{const p=k.split(':');return (p[0]===TOP?'top level':p[0])+' line '+p[1];};
const lab2=k=>{const p=k.split(':');return (p[0]===TOP?'top':p[0])+':'+p[1];};
const truthy=v=>!!v&&(v.str!==undefined?v.str.length>0:!!(v.d&&v.d.length&&v.d.every(x=>!!x)));
const fmtV=v=>{if(!v)return '';if(v.str!==undefined)return v.str;if(v.d){if(v.d.length===1)return String(v.d[0]);return '['+v.d.slice(0,8).join(' ')+(v.d.length>8?' …':'')+']';}return '?';};
const interp=s=>String(s).replace(/\{([^{}]+)\}/g,(m,e)=>{try{return fmtV(evaluate(e));}catch(x){return '<'+x.message+'>';}});
const strs=a=>a.map(v=>v&&v.str!==undefined?v.str:(v&&v.d?v.d[0]:undefined));
let pend=0;const later=()=>{if(pend)return;pend=setTimeout(()=>{pend=0;render();},30);};
/* ---- make the breakpoint set aware of conditions, hit counts, log points ---- */
const bp=D.bp,bHas=Set.prototype.has,bDel=bp.delete.bind(bp),bClr=bp.clear.bind(bp);
bp.delete=k=>{D.bpx.delete(k);const r=bDel(k);later();return r;};
bp.clear=()=>{D.bpx.clear();bClr();later();};
bp.has=function(k){
  if(!bHas.call(this,k))return false;
  const x=D.bpx.get(k);if(!x)return true;
  if(x.on===false)return false;
  if(x.cond){let ok=true;try{ok=truthy(evaluate(x.cond));}catch(e){Hooks.emit(' breakpoint '+lab(k)+': condition error – '+e.message+' (stopping)\n');}if(!ok)return false;}
  x.hits++;later();
  if(x.log!==undefined&&x.log!==null){Hooks.emit(' [log '+lab2(k)+'] '+interp(x.log)+'\n');return false;}
  if(x.hit&&x.hits<x.hit)return false;
  return true;};
const ent=k=>{let x=D.bpx.get(k);if(!x)D.bpx.set(k,x={on:true,cond:'',hit:0,log:null,hits:0});return x;};
function add(fn,ln,opt){
  if(!isTop(fn)&&!funcs.has(fn))throw Error('function '+fn+' does not exist.');
  if(!Number.isInteger(ln)||ln<1)throw Error('line numbers must be positive integers.');
  const k=KEY(isTop(fn)?null:fn,ln);bp.add(k);window.__dbgOn=true;
  if(opt){const x=ent(k);Object.assign(x,opt);}later();return k;}
const lineArg=(a,i,fn)=>{const v=a[i];if(!v||v.d===undefined||!Number.isInteger(v.d[0])||v.d[0]<1)throw Error(fn+': Wrong value for input argument #'+(i+1)+': positive integer line expected.');return v.d[0];};
const nameArg=(a,fn)=>{if(!a.length||a[0].str===undefined)throw Error(fn+': Wrong type for input argument #1: function name (or "top") expected.');return a[0].str;};
const wrap=(fn,f)=>{F[fn]=a=>{try{return f(a);}catch(e){if(/^bp\w+:/.test(e.message))throw e;throw Error(fn+': '+e.message);}};};
wrap('bpcond',a=>{const n=nameArg(a,'bpcond'),l=lineArg(a,1,'bpcond'),c=a[2]&&a[2].str!==undefined?a[2].str:'';
  const k=add(n,l);ent(k).cond=c;Hooks.emit(c?' Breakpoint '+lab(k)+' now stops only if '+c+'\n':' Breakpoint '+lab(k)+': condition removed\n');return null;});
wrap('bphits',a=>{const n=nameArg(a,'bphits'),l=lineArg(a,1,'bphits'),h=a[2]&&a[2].d?a[2].d[0]:0;
  if(!Number.isInteger(h)||h<0)throw Error('hit count must be an integer >= 0.');
  const k=add(n,l);const x=ent(k);x.hit=h;x.hits=0;Hooks.emit(h?' Breakpoint '+lab(k)+' stops from hit '+h+' on\n':' Breakpoint '+lab(k)+': hit-count removed\n');return null;});
wrap('bplog',a=>{const n=nameArg(a,'bplog'),l=lineArg(a,1,'bplog'),m=a[2]&&a[2].str!==undefined?a[2].str:null;
  const k=add(n,l);ent(k).log=m;Hooks.emit(m!==null?' Log point '+lab(k)+': '+m+'\n':' Breakpoint '+lab(k)+': log point removed\n');return null;});
const setOn=(a,on,fn)=>{const t=strs(a),n=t[0],l=t[1];let c=0;
  [...bp].forEach(k=>{const p=k.split(':');if(!n||n==='all'||p[0]===(isTop(n)?TOP:n)&&(l===undefined||+p[1]===+l)){ent(k).on=on;c++;}});
  if(!c&&n&&n!=='all')throw Error('no such breakpoint.');later();return null;};
wrap('bpenable',a=>setOn(a,true,'bpenable'));wrap('bpdisable',a=>setOn(a,false,'bpdisable'));
function desc(k){const x=D.bpx.get(k);if(!x)return '';const o=[];
  if(x.cond)o.push('if '+x.cond);if(x.hit)o.push('hits>='+x.hit);if(x.log!==null&&x.log!==undefined)o.push('log "'+x.log+'"');if(x.on===false)o.push('disabled');
  if(x.hits)o.push(x.hits+' hit'+(x.hits>1?'s':''));return o.length?'  ['+o.join(', ')+']':'';}
function list(fn){const rows=[...bp].filter(k=>!fn||k.split(':')[0]===(isTop(fn)?TOP:fn)).sort();
  return rows.length?' Breakpoints:\n'+rows.map(k=>{const p=k.split(':');return '   '+(p[0]===TOP?'top level':p[0]).padEnd(16)+' line '+p[1]+desc(k);}).join('\n')+'\n':' No breakpoints.\n';}
F.dbstatus=a=>{const t=strs(a),fn=t[0];let s=list(fn);if(!fn)s+=' Stop if error: '+(D.stopErr?'on':'off')+'\n';Hooks.emit(s);return null;};
F.dispbpt=()=>{Hooks.emit(list());return null;};
F.bplist=F.dispbpt;
/* dbstop in f at 3 if x>2  /  dbstop in top at 5  (top = console / script level) */
const o162=F.dbstop;
F.dbstop=a=>{const t=[];a.forEach(v=>{if(!v)return;if(v.str!==undefined)t.push(v.str);else if(v.d)v.d.forEach(x=>t.push(String(x)));});
  const ii=t.indexOf('if');let cond='';let tt=t;
  if(ii>0){cond=t.slice(ii+1).join(' ').trim();tt=t.slice(0,ii);if(!cond)throw Error('dbstop: condition expected after "if".');}
  const w=tt.filter(x=>x!=='in'&&x!=='at');
  if(ii===0||(w.length&&!isTop(w[0])&&!cond))return o162(a);
  if(!w.length)return o162(a);
  const lines=w.slice(1).filter(x=>/^\d+$/.test(x)).map(Number);if(!lines.length)lines.push(1);
  if(isTop(w[0])||cond){lines.forEach(l=>{const k=add(w[0],l);if(cond)ent(k).cond=cond;});return null;}
  return o162(a);};
/* top level (console script): the engine reports every statement with no function frame */
const d1=window.__dbg;
window.__dbg=function(n){
  if(D.lvl===0&&n&&n.ln&&!D.stack.length&&bp.size&&bp.has(KEY(null,n.ln))){
    D.step=false;window.__dbgOn=true;
    window.__pauseLoop(' Stop after row '+n.ln+' in the console script'+(n.text?' :\n    '+n.text:' :'));}
  return d1.apply(this,arguments);};
/* ---- Breakpoints panel ---- */
const sec=document.createElement('section');sec.className='dock hide';sec.id='pBp';sec.style.flex='1 1 0';
sec.innerHTML='<div class="dh"><span>Breakpoints</span><span class="dbtn"><button id="bpClear" title="Remove all breakpoints">Clear</button><button data-close="pBp" title="Close">×</button></span></div>'+
 '<div style="display:flex;gap:4px;padding:4px 6px;flex:none;flex-wrap:wrap;background:var(--chrome2)"><input id="bpFn" placeholder="function or top" style="flex:1 1 90px;min-width:70px"><input id="bpLn" placeholder="line" size="4" style="width:48px"><input id="bpCd" placeholder="condition (optional)" style="flex:2 1 110px;min-width:80px"><button id="bpAdd" title="Add breakpoint">＋ Add</button></div>'+
 '<div class="db" id="bpList" style="font:12px var(--mono);padding:2px 0"></div>';
const hist=document.getElementById('pHist');(hist&&hist.parentNode?hist.parentNode:document.body).insertBefore(sec,hist?hist.nextSibling:null);
const L=sec.querySelector('#bpList');
function render(){if(!L)return;const rows=[...bp].sort();
  L.innerHTML=rows.length?rows.map(k=>{const x=D.bpx.get(k)||{on:true,cond:'',hit:0,log:null,hits:0};
    return '<div data-k="'+esc(k)+'" style="display:flex;gap:4px;align-items:center;padding:2px 6px;border-bottom:1px solid #8883;flex-wrap:wrap'+(x.on===false?';opacity:.5':'')+'">'+
    '<input type="checkbox" data-a="on" title="Enable / disable"'+(x.on!==false?' checked':'')+'><b style="flex:0 0 auto">'+esc(lab2(k))+'</b>'+
    '<input data-a="cond" placeholder="condition" value="'+esc(x.cond||'')+'" style="flex:2 1 80px;min-width:60px">'+
    '<input data-a="hit" placeholder="hits≥" value="'+(x.hit||'')+'" style="width:44px">'+
    '<input data-a="log" placeholder="log message {x}" value="'+esc(x.log||'')+'" style="flex:2 1 80px;min-width:60px">'+
    '<small title="times reached">'+(x.hits||0)+'×</small><button data-a="del" title="Remove">×</button></div>';}).join(''):'<div style="padding:8px;opacity:.7">No breakpoints. Type a function (or "top" for the console script), a line and click Add, or use dbstop / bpcond / bphits / bplog.</div>';}
L.addEventListener('change',e=>{const r=e.target.closest('[data-k]');if(!r)return;const k=r.dataset.k,a=e.target.dataset.a,x=ent(k);
  if(a==='on')x.on=e.target.checked;else if(a==='cond')x.cond=e.target.value.trim();
  else if(a==='hit'){const h=parseInt(e.target.value,10);x.hit=h>0?h:0;x.hits=0;}
  else if(a==='log')x.log=e.target.value===''?null:e.target.value;render();});
L.addEventListener('click',e=>{if(e.target.dataset.a==='del'){const r=e.target.closest('[data-k]');bp.delete(r.dataset.k);render();}});
sec.querySelector('#bpClear').onclick=()=>{bp.clear();render();};
sec.querySelector('#bpAdd').onclick=()=>{const f=sec.querySelector('#bpFn').value.trim(),l=parseInt(sec.querySelector('#bpLn').value,10),c=sec.querySelector('#bpCd').value.trim();
  try{const k=add(f,l);if(c)ent(k).cond=c;render();}catch(e){window.wr(' Breakpoints: '+e.message+'\n','err');}};
function show(on){sec.classList.toggle('hide',on===undefined?!sec.classList.contains('hide'):!on);if(!sec.classList.contains('hide'))render();}
F.bpanel=()=>{show(true);return null;};
try{MENUS.Control.push(['Breakpoint manager','',()=>show()]);}catch(e){}
window.__bpPanel=show;
/* ---- tests, help, news (only log points – a stop would open the pause prompt) ---- */
const t=(c,e)=>nlTest('db163',c,e);
const FN='function y=ff(x)\n y=x+1;\nendfunction\n';
t(FN+'bpcond("ff",2,"x>5"); dbstatus; dbclear all','if x>5');
t(FN+'bphits("ff",2,3); dbstatus; dbclear all','hits>=3');
t(FN+'bplog("ff",2,"x={x}"); y=ff(4); dbclear all','[log ff:2] x=4');
t(FN+'bpcond("ff",2,"x>5"); y=ff(1); disp(y); dbclear all','2');
t(FN+'bplog("ff",2,"hit"); bpdisable("ff"); dbstatus; y=ff(1); bpenable("ff"); dbclear all','disabled');
t(FN+'dbstop in ff at 2 if x>2; dbstatus; dbclear all','if x>2');
t('dbstop in top at 4; dbstatus; dbclear all','top level');
t('bplog("top",3,"at top {1+1}");\nx=1;\ny=2;\ndbclear all','[log top:3] at top 2');
t('try, bpcond("nofunc",1,"x"), catch e, disp(e.message), end','does not exist');
t('try, bphits("top",0,1), catch e, disp(e.message), end','positive integer');
addHelp(`cat:Breakpoint manager (step 163)
bpcond|bpcond(fname, line, "expr")|Stop at the breakpoint only when the expression is true (fname "top" = console / script level). Empty expression removes it.|function y=myf(x), y=x+1, endfunction; setbpt("myf",1); bpcond("myf",1,"x>10")
bphits|bphits(fname, line, n)|Stop only from the n-th time the line is reached on. 0 removes it.|function y=myf(x), y=x+1, endfunction; setbpt("myf",1); bphits("myf",1,5)
bplog|bplog(fname, line, "text {expr}")|Log point: print the text (with {expressions}) every time the line is reached, without stopping.|function y=myf(x), y=x+1, endfunction; setbpt("myf",1); bplog("myf",1,"x={x}")
bpenable|bpenable([fname[, line]])|Turn breakpoints on again (all when no argument).|function y=myf(x), y=x+1, endfunction; setbpt("myf",1); bpenable("myf")
bpdisable|bpdisable([fname[, line]])|Keep the breakpoints but do not stop at them.|bpdisable()
bplist|bplist()|List breakpoints with condition, hit count, log text and hit totals (same as dbstatus).|bplist()
bpanel|bpanel()|Open the Breakpoints panel (also Control > Breakpoint manager).|bpanel()
dbstop if|dbstop in f at 3 if x>2|Conditional breakpoint through command syntax; "dbstop in top at 5" stops at line 5 of the console script.|function y=myf(x), y=x+1, endfunction; dbstop in myf at 1 if x>10`);
addNews('Step 163 – Breakpoint manager','Conditional, hit-count and log-point breakpoints (bpcond, bphits, bplog), bpenable / bpdisable, breakpoints at top level of the console script (dbstop in top at N), dbstatus shows all settings, and a new Breakpoints panel (Control > Breakpoint manager).');
render();
})();}catch(e){console.error('step 163 failed',e);}

