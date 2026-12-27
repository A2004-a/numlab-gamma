/* ===== Step 135 (plan step 5/20): Visual debugger ===== */
try{(function(){
/* Step 5: Visual debugger – gutter/F9 breakpoints, record-and-replay stepping (step in/over/out/back, continue), variables, watches, call stack, output */
const VD={rec:false,busy:false,steps:[],i:0,watch:[],out:'',err:null,doc:null,max:12000,trunc:false};
const bpOf=()=>{if(act<0)return new Set();const d=docs[act];if(!d.dbp)d.dbp=[];return new Set(d.dbp);};
function bpSet(s){if(act>=0)docs[act].dbp=[...s].sort((a,b)=>a-b);}
function toggleBp(ln){if(act<0)return;const s=bpOf();s.has(ln)?s.delete(ln):s.add(ln);bpSet(s);renderEditor();if(VD.steps.length)dbgShow();$('#stState').textContent=(s.has(ln)?'Breakpoint set: line ':'Breakpoint removed: line ')+ln;}
function sumVal(v){
  try{
    if(!v)return'?';if(v.fn)return'function handle';if(isStr(v))return'"'+(v.str.length>40?v.str.slice(0,40)+'…':v.str)+'"';
    if(Array.isArray(v.d)&&v.str===undefined&&v.items===undefined&&!v.sp){
      const cell=k=>v.b?(v.d[k]?'T':'F'):v.im?fmtPlain(v.d[k])+(v.im[k]<0?'-':'+')+fmtPlain(Math.abs(v.im[k]))+'i':fmtPlain(v.d[k]);
      if(v.d.length===0)return'[]';if(v.d.length===1)return cell(0);
      const n=Math.min(v.d.length,6);let t=[];for(let k=0;k<n;k++)t.push(cell(k));
      return v.r+'×'+v.c+(v.b?' bool ':' ')+'['+t.join(' ')+(v.d.length>n?' …':'')+']';
    }
    const ty=F.typeof([v]);return ty&&ty.str?ty.str:'object';
  }catch(e){return'?';}
}
function snapVars(){const o=[];Map.prototype.forEach.call(scope,(v,k)=>{if(o.length<60&&!(v&&v.hid)&&!/^%/.test(k))o.push([k,sumVal(v)]);});return o;}
function record(n){
  if(VD.steps.length>=VD.max){VD.trunc=true;return;}
  VD.busy=true;
  try{
    const st=window.__DBG.stack,wv=VD.watch.map(w=>{try{return sumVal(F.evstr([STR(w)]));}catch(e){return'—';}});
    VD.steps.push({ln:n.ln,t:n.t,txt:n.text||'',depth:st.length,stack:st.map(f=>f.name),vars:snapVars(),w:wv,out:VD.out.length});
  }finally{VD.busy=false;}
}
const dbg0=window.__dbg;
window.__dbg=function(n){if(VD.rec&&!VD.busy&&n&&n.ln)record(n);return dbg0.apply(this,arguments);};
function debugRecord(){
  if(act<0)return false;
  const text=ta.value;VD.steps=[];VD.out='';VD.err=null;VD.trunc=false;VD.doc=docs[act].name;
  const hw=Hooks.write,he=Hooks.emit,wasOn=window.__dbgOn;
  Hooks.write=t=>{VD.out+=t;};Hooks.emit=t=>{VD.out+=t.endsWith('\n')?t:t+'\n';};
  window.__dbgOn=true;VD.rec=true;
  try{runScript(text);}catch(e){VD.err=(e&&e.message)||String(e);}
  VD.rec=false;
  if(VD.steps.length&&!VD.trunc){VD.busy=true;try{const st=window.__DBG.stack,wv=VD.watch.map(w=>{try{return sumVal(F.evstr([STR(w)]));}catch(e){return'—';}});
    VD.steps.push({ln:0,t:'end',txt:VD.err?'(stopped by an error)':'(end of script)',depth:0,stack:[],vars:snapVars(),w:wv,out:VD.out.length});}finally{VD.busy=false;}}
  Hooks.write=hw;Hooks.emit=he;window.__dbgOn=wasOn||true;
  return true;
}
function startDebug(keepPos){
  if(act<0)return;
  const pos=keepPos?VD.i:0;
  debugRecord();refreshVars();
  if(!VD.steps.length){Hooks.emit('Debugger: no executable statements recorded.','info');return;}
  const b=bpOf();let i=Math.min(pos,VD.steps.length-1);
  if(!keepPos){const j=VD.steps.findIndex(s=>b.has(s.ln));i=j>=0?j:0;}
  VD.i=i;pOpen(true);dbgShow();
}
function dbgGo(i){VD.i=Math.max(0,Math.min(VD.steps.length-1,i));dbgShow();}
function stepNext(kind){
  const S=VD.steps,c=S[VD.i];if(!c)return;let j=VD.i;
  if(kind==='in')j=VD.i+1;
  else if(kind==='over'){j=VD.i+1;while(j<S.length&&S[j].depth>c.depth)j++;}
  else if(kind==='out'){j=VD.i+1;while(j<S.length&&S[j].depth>=c.depth&&c.depth>0)j++;if(c.depth===0)j=S.length-1;}
  else if(kind==='back')j=VD.i-1;
  else if(kind==='cont'){const b=bpOf();j=VD.i+1;while(j<S.length&&!b.has(S[j].ln))j++;if(j>=S.length)j=S.length-1;}
  else if(kind==='contback'){const b=bpOf();j=VD.i-1;while(j>0&&!b.has(S[j].ln))j--;}
  else if(kind==='start')j=0;else if(kind==='end')j=S.length-1;
  dbgGo(j);
}
/* ---- panel ---- */
const sec=document.createElement('section');sec.className='dock hide';sec.id='pDebug';sec.style.flex='0 0 auto';sec.style.maxHeight='42%';
sec.innerHTML='<div class="dh"><span>Debugger <small id="dbgInfo" style="font-weight:400;opacity:.8"></small></span><span class="dbtn">'+
 [['start','⏮','First step'],['contback','⏪','Previous breakpoint'],['back','◀','Step back'],['in','↧','Step into (F11)'],['over','↷','Step over (F10)'],['out','↥','Step out (Shift+F11)'],['cont','⏩','Continue to next breakpoint (F8)'],['end','⏭','Last step']].map(b=>'<button data-dg="'+b[0]+'" title="'+b[2]+'">'+b[1]+'</button>').join('')+
 '<button data-dg="rerun" title="Run again from the current script">↻</button><button data-dg="close" title="Close debugger">×</button></span></div>'+
 '<div style="padding:3px 8px;background:var(--chrome2);flex:none"><input id="dbgSlide" type="range" min="0" max="0" value="0" style="width:100%"></div>'+
 '<div class="db" id="dbgBody" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:1px;font:12px var(--mono);max-height:240px"></div>';
$('#center').insertBefore(sec,$('#split'));
function pOpen(on){sec.classList.toggle('hide',!on);}
const eh=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function dbgShow(){
  const S=VD.steps,s=S[VD.i];if(!s)return;
  $('#dbgInfo').textContent='· step '+(VD.i+1)+'/'+S.length+' · '+(s.ln?'line '+s.ln:'end')+(s.stack.length?' · in '+s.stack[s.stack.length-1]:' · top level')+(VD.i===S.length-1?(VD.err?' · ERROR':' · finished'):'')+(VD.trunc?' · trace truncated':'');
  const sl=$('#dbgSlide');sl.max=S.length-1;sl.value=VD.i;
  const sty='style="padding:4px 8px;overflow:auto;background:var(--con-bg)"',hd=t=>'<div style="font-weight:700;margin-bottom:3px;opacity:.8">'+t+'</div>';
  const vars='<div '+sty+'>'+hd('Variables')+(s.vars.length?'<table style="border-collapse:collapse">'+s.vars.map(v=>'<tr><td style="padding:0 8px 0 0;color:var(--muted)">'+eh(v[0])+'</td><td>'+eh(v[1])+'</td></tr>').join('')+'</table>':'<i>none</i>')+'</div>';
  const w='<div '+sty+'>'+hd('Watch')+VD.watch.map((x,k)=>'<div><b>'+eh(x)+'</b> = '+eh(s.w[k]===undefined?'(re-run)':s.w[k])+' <a href="#" data-dw="'+k+'" title="Remove">×</a></div>').join('')+'<input id="dbgW" placeholder="add expression + Enter" style="width:100%;box-sizing:border-box;margin-top:3px;font:12px var(--mono)"></div>';
  const cs='<div '+sty+'>'+hd('Call stack')+[...s.stack].reverse().map(n=>'<div>'+eh(n)+'</div>').join('')+'<div>(top level)</div>'+hd('Next statement')+'<div>'+eh(s.txt||'<'+s.t+'>')+'</div></div>';
  const o=VD.out.slice(0,s.out).split('\n').slice(-8).join('\n');
  const out='<div '+sty+'>'+hd('Output so far')+'<pre style="margin:0;white-space:pre-wrap">'+eh(o)+'</pre>'+(VD.i===S.length-1&&VD.err?'<div style="color:#c0392b">!--error '+eh(VD.err)+'</div>':'')+'</div>';
  const keep=document.activeElement&&document.activeElement.id==='dbgW'?$('#dbgW').value:'';
  $('#dbgBody').innerHTML=vars+w+cs+out;if(keep){$('#dbgW').value=keep;$('#dbgW').focus();}
  renderEditor();
}
sec.addEventListener('click',e=>{
  const b=e.target.closest('button[data-dg]');
  if(b){const k=b.dataset.dg;if(k==='close')pOpen(false),renderEditor();else if(k==='rerun')startDebug(true);else stepNext(k);return;}
  const a=e.target.closest('a[data-dw]');if(a){e.preventDefault();VD.watch.splice(+a.dataset.dw,1);startDebug(true);}
});
sec.addEventListener('input',e=>{if(e.target.id==='dbgSlide')dbgGo(+e.target.value);});
sec.addEventListener('keydown',e=>{if(e.target.id==='dbgW'&&e.key==='Enter'){const t=e.target.value.trim();if(t){VD.watch.push(t);startDebug(true);}}});
/* ---- editor decorations ---- */
const dl=document.createElement('div');dl.id='dbgline';dl.style.cssText='position:absolute;left:0;right:0;height:1.55em;background:rgba(250,204,21,.28);border-left:3px solid #eab308;pointer-events:none;display:none;z-index:0';
$('#code').insertBefore(dl,$('#code').firstChild);
function posDbg(){
  const open=!sec.classList.contains('hide')&&VD.steps[VD.i]&&docs[act]&&docs[act].name===VD.doc;
  if(!open){dl.style.display='none';return;}
  const ln=VD.steps[VD.i].ln;if(!ln){dl.style.display='none';return;}const row=(typeof active!=='undefined'&&active)?core.inv[ln-1]:ln-1;
  if(row===undefined||row<0){dl.style.display='none';return;}
  dl.style.display='block';dl.style.top=(8+row*lineH()-ta.scrollTop)+'px';dl.style.height=lineH()+'px';
}
const re5=renderEditor;renderEditor=function(){re5.apply(this,arguments);
  if(act<0)return;const b=bpOf();
  const rows=gut.textContent.split('\n'),list=(typeof active!=='undefined'&&active)?core.vis:null;
  if(b.size){for(let k=0;k<rows.length;k++){const ln=(list?list[k]:k)+1;if(b.has(ln))rows[k]='◉'+rows[k].replace(/^[●✖]/,'');}gut.textContent=rows.join('\n');}
  posDbg();};
const ss5=syncScroll;syncScroll=function(){ss5.apply(this,arguments);posDbg();};
gut.addEventListener('dblclick',e=>{if(act<0)return;const r=gut.getBoundingClientRect(),y=e.clientY-r.top+gut.scrollTop-8,row=Math.floor(y/lineH());
  const ln=((typeof active!=='undefined'&&active)?core.vis[row]:row)+1;if(ln>=1&&!isNaN(ln))toggleBp(ln);});
gut.title='Click ▾ / ▸ to fold · double-click (or F9) to set a breakpoint';
document.addEventListener('keydown',e=>{
  if(e.key==='F9'&&!e.ctrlKey){e.preventDefault();if(act>=0)toggleBp(ta.value.slice(0,ta.selectionStart).split('\n').length);}
  else if(e.key==='F5'&&e.ctrlKey){e.preventDefault();startDebug(false);}
  else if(!sec.classList.contains('hide')&&VD.steps.length){
    if(e.key==='F10'){e.preventDefault();stepNext('over');}else if(e.key==='F11'){e.preventDefault();stepNext(e.shiftKey?'out':'in');}else if(e.key==='F8'){e.preventDefault();stepNext('cont');}}
},true);
/* ---- menu + toolbar ---- */
(()=>{
  const items=[['Debug script (record & step)','Ctrl+F5',()=>startDebug(false)],['Toggle breakpoint','F9',()=>{if(act>=0)toggleBp(ta.value.slice(0,ta.selectionStart).split('\n').length);}],['Clear all breakpoints','',()=>{bpSet(new Set());renderEditor();}],['Show / hide debugger','',()=>pOpen(sec.classList.contains('hide'))]];
  const mi=[...document.querySelectorAll('#menus .mi')].find(m=>m.firstChild.textContent==='Control'),dd=mi&&mi.querySelector('.dd');
  if(dd){dd.appendChild(document.createElement('hr'));items.forEach(it=>{const x=document.createElement('button');x.innerHTML='<span>'+it[0]+'</span><small>'+it[1]+'</small>';x.onclick=()=>{mi.classList.remove('open');it[2]();};dd.appendChild(x);});}
  const tb=document.querySelector('#toolbar [data-act="sel"]');
  if(tb){const x=document.createElement('button');x.className='tb';x.title='Debug: record the run, then step through it (Ctrl+F5)';x.textContent='🐞 Debug';x.onclick=()=>startDebug(false);tb.after(x);}
})();
window.__VD=VD;window.__startDebug=startDebug;window.__toggleBp=toggleBp;
addNews('Step 5 – Visual debugger','F9 / double-click the gutter toggles a breakpoint. 🐞 Debug (Ctrl+F5) records the run, then step in/over/out, step BACK, continue to breakpoints; variables, watches, call stack and output at every step.');

})();}catch(e){console.error('patch failed',e);}
