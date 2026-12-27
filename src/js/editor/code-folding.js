/* ===== Step 130 (plan step 12/20): SciNotes – code folding (function/if/for/while/select/try blocks and //%% cells, gutter ▾/▸, fold all/unfold all/fold functions), Outline panel (functions, cells, bookmarks, filter), goto-line reveal ===== */
(function(){
const MARK=n=>' ⋯ ('+n+' line'+(n===1?'':'s')+')';
/* ---------- pure fold core (no DOM) ---------- */
function parse(text){
  const L=text.split('\n'),R=new Map(),st=[],cells=[];
  if(L.length>30000)return R;
  for(let i=0;i<L.length;i++){
    const line=L[i];if(/^\s*\/\/%%/.test(line))cells.push(i);
    let s='',q=null;
    for(let j=0;j<line.length;j++){const c=line[j];
      if(q){if(c===q){if(line[j+1]===q){j++;continue;}q=null;}continue;}
      if(c==='/'&&line[j+1]==='/')break;
      if(c==='"'||(c==="'"&&!/[\w)\]'.]/.test(line[j-1]||' '))){q=c;s+=' ';continue;}
      s+=c;}
    let depth=0;const re=/[()\[\]{}]|\b[A-Za-z_]\w*\b/g;let m;
    while((m=re.exec(s))){const t=m[0];
      if('([{'.indexOf(t)>=0&&t.length===1){depth++;continue;}
      if(')]}'.indexOf(t)>=0&&t.length===1){depth=Math.max(0,depth-1);continue;}
      if(depth>0)continue;
      if(t==='function'||t==='if'||t==='for'||t==='while'||t==='select'||t==='switch'||t==='try')st.push({t:t,i:i});
      else if(t==='end'||t==='endfunction'){const o=st.pop();if(o&&i-o.i>=2&&!R.has(o.i))R.set(o.i,i-1);}
    }
  }
  cells.forEach((c,k)=>{let e=(k+1<cells.length?cells[k+1]:L.length)-1;while(e>c&&/^\s*$/.test(L[e]))e--;if(e>c&&!R.has(c))R.set(c,e);});
  return R;}
const lineStarts=t=>{const a=[0];for(let i=0;i<t.length;i++)if(t.charCodeAt(i)===10)a.push(i+1);return a;};
const ub=(a,x)=>{let lo=0,hi=a.length;while(lo<hi){const m=(lo+hi)>>1;if(a[m]<=x)lo=m+1;else hi=m;}return lo;};
const core={text:'',R:new Map(),folded:new Set(),vis:[],inv:[],hid:[],owner:[],marks:new Map(),disp:'',dS:[0],eS:[0]};
core.load=t=>{core.text=t;core.R=parse(t);core.folded=new Set([...core.folded].filter(s=>core.R.has(s)));core.rebuild();};
core.rebuild=()=>{
  const t=core.text,L=t.split('\n'),hid=new Array(L.length).fill(false),owner=new Array(L.length).fill(-1),marks=new Map();
  [...core.folded].sort((a,b)=>a-b).forEach(s=>{if(hid[s])return;const e=core.R.get(s);if(e===undefined)return;for(let i=s+1;i<=e&&i<L.length;i++){hid[i]=true;owner[i]=s;}marks.set(s,e-s);});
  const vis=[],inv=new Array(L.length).fill(-1),dl=[];
  for(let i=0;i<L.length;i++)if(!hid[i]){inv[i]=vis.length;vis.push(i);dl.push(L[i]+(marks.has(i)?MARK(marks.get(i)):''));}
  core.hid=hid;core.owner=owner;core.marks=marks;core.vis=vis;core.inv=inv;core.disp=dl.join('\n');core.dS=lineStarts(core.disp);core.eS=lineStarts(t);};
const eLen=el=>(core.eS[el+1]!==undefined?core.eS[el+1]-1:core.text.length)-core.eS[el];
core.d2e=off=>{const dl=Math.max(0,Math.min(core.vis.length-1,ub(core.dS,off)-1)),el=core.vis[dl];return core.eS[el]+Math.min(off-core.dS[dl],eLen(el));};
core.e2d=off=>{let el=ub(core.eS,off)-1;let col=off-core.eS[el];if(core.hid[el]){el=core.owner[el];col=eLen(el);}return core.dS[core.inv[el]]+Math.min(col,eLen(el));};
core.lineOf=off=>ub(core.eS,off)-1;
core.parse=parse;window.NLFold=core;
/* ---------- DOM glue ---------- */
const proto=typeof HTMLTextAreaElement!=='undefined'?HTMLTextAreaElement.prototype:null;
if(!proto||!proto.setSelectionRange){return;}
const dv=Object.getOwnPropertyDescriptor(proto,'value'),ds=Object.getOwnPropertyDescriptor(proto,'selectionStart'),de=Object.getOwnPropertyDescriptor(proto,'selectionEnd');
const nSSR=proto.setSelectionRange,nSRT=proto.setRangeText;
let active=false;
const nv=()=>dv.get.call(ta);
const st=document.createElement('style');
st.textContent='#gut{min-width:50px;cursor:default}#olp{flex:none;width:190px;overflow:auto;border-left:1px solid var(--line);background:var(--chrome);font:12px var(--mono);padding:4px 0}#olp[hidden]{display:none}'
+'#olp h4{margin:6px 8px 2px;font:600 11px system-ui;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}#olp .it{padding:2px 8px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#olp .it:hover{background:var(--chrome2,#ddd)}#olp small{color:var(--muted)}'
+'#olp input{width:calc(100% - 16px);margin:2px 8px 4px;box-sizing:border-box;font:12px var(--mono)}';
document.head.appendChild(st);
Object.defineProperty(ta,'value',{configurable:true,get(){return active?core.text:nv();},set(v){if(active){core.folded.clear();active=false;ta.readOnly=false;}dv.set.call(ta,v);}});
Object.defineProperty(ta,'selectionStart',{configurable:true,get(){const v=ds.get.call(ta);return active?core.d2e(v):v;},set(v){if(active&&hiddenAt(v))unfoldAll();ds.set.call(ta,active?core.e2d(v):v);}});
Object.defineProperty(ta,'selectionEnd',{configurable:true,get(){const v=de.get.call(ta);return active?core.d2e(v):v;},set(v){if(active&&hiddenAt(v))unfoldAll();de.set.call(ta,active?core.e2d(v):v);}});
const hiddenAt=off=>{const el=core.lineOf(off);return !!core.hid[el];};
ta.setSelectionRange=function(s,e,d){if(active){if(hiddenAt(s)||hiddenAt(e))unfoldAll();else{s=core.e2d(s);e=core.e2d(e);}}return nSSR.call(ta,s,e,d);};
ta.setRangeText=function(){if(active)unfoldAll();return nSRT.apply(ta,arguments);};
const ex0=document.execCommand;document.execCommand=function(){if(active&&document.activeElement===ta)unfoldAll();return ex0.apply(document,arguments);};
/* apply a change to the fold set; keeps caret and scroll */
function applyFold(change){
  const exp=ta.value;let s0=ta.selectionStart,e0=ta.selectionEnd;const sc=ta.scrollTop;
  if(!active||core.text!==exp)core.load(exp);
  change();core.rebuild();const on=core.marks.size>0;
  active=false;dv.set.call(ta,on?core.disp:core.text);active=on;ta.readOnly=on;
  const a=on?core.e2d(s0):s0,b=on?core.e2d(e0):e0;nSSR.call(ta,a,b);ta.scrollTop=sc;
  renderEditor();updatePos();}
function unfoldAll(){if(!active)return;applyFold(()=>core.folded.clear());}
function foldable(){const t=ta.value;return active&&core.text===t?core.R:parse(t);}
function curExpLine(){const t=ta.value,p=ta.selectionStart;let n=0;for(let i=0;i<p;i++)if(t.charCodeAt(i)===10)n++;return n;}
function foldHere(want){const R=foldable(),el=curExpLine();let s=null;
  if(R.has(el))s=el;else{let best=-1;R.forEach((e,k)=>{if(k<el&&e>=el&&k>best)best=k;});if(best>=0)s=best;}
  if(s===null){$('#stState').textContent='No foldable block at the cursor';return;}
  applyFold(()=>{if(!active&&!core.R.has(s))core.load(ta.value);const has=core.folded.has(s);if(want===undefined?!has:want){core.folded.add(s);}else core.folded.delete(s);});}
function foldAll(onlyFn){const t=ta.value;if(!active||core.text!==t)core.load(t);const L=t.split('\n');
  applyFold(()=>{core.folded.clear();core.R.forEach((e,s)=>{if(!onlyFn||/^\s*function\b/.test(L[s]))core.folded.add(s);});});
  $('#stState').textContent=core.marks.size?core.marks.size+' block(s) folded':'Nothing to fold';}
/* guard: any edit while folded first unfolds (then the browser performs the edit on the real text) */
const NAV=new Set(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','PageUp','PageDown','Shift','Control','Alt','Meta','CapsLock','Escape','ContextMenu']);
ta.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='['||e.key==='{')){e.preventDefault();e.stopImmediatePropagation();foldHere(true);return;}
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key===']'||e.key==='}')){e.preventDefault();e.stopImmediatePropagation();foldHere(false);return;}
  if(!active)return;
  if(NAV.has(e.key)||/^F\d+$/.test(e.key))return;
  if((e.ctrlKey||e.metaKey)&&['c','a','f','s','b','p','Enter','g','h','r','k','n','o'].includes(e.key.length===1?e.key.toLowerCase():e.key))return;
  unfoldAll();},true);
['paste','cut','drop','compositionstart'].forEach(n=>ta.addEventListener(n,()=>{if(active)unfoldAll();},true));
ta.addEventListener('copy',e=>{if(!active||!e.clipboardData)return;const s=ta.selectionStart,en=ta.selectionEnd;if(s===en)return;e.clipboardData.setData('text/plain',core.text.slice(s,en));e.preventDefault();},true);
ta.addEventListener('beforeinput',e=>{if(active){unfoldAll();}},true);
/* highlight and gutter follow the folded view */
const hi0=highlight;highlight=function(src){
  if(active&&src===core.text){const h=hi0(nv());return h.replace(/⋯ \((\d+) lines?\)/g,'<span class="hc">$&</span>');}
  return hi0(src);};
const re0=renderEditor;renderEditor=function(){re0.apply(this,arguments);paintFold();};
let pt='',pR=new Map();
function paintFold(){
  const t=ta.value;if(t!==pt){pt=t;pR=active&&core.text===t?core.R:parse(t);}
  const rows=gut.textContent.split('\n'),out=[],list=active?core.vis:null,n=list?list.length:rows.length;
  for(let k=0;k<n;k++){const i=list?list[k]:k;let r=rows[i]===undefined?String(i+1):rows[i];
    if(pR.has(i)&&/^\d/.test(r))r=(active&&core.marks.has(i)?'▸ ':'▾ ')+r;out.push(r);}
  gut.textContent=out.join('\n');
  fl.style.visibility=active?'hidden':'';
  const eb=$('#errline');if(eb&&active)eb.style.display='none';
  const cl=$('#curline');if(cl&&active){const lh=lineH(),row=core.inv[curExpLine()];if(row>=0){cl.style.top=(8+row*lh-ta.scrollTop)+'px';}}}
const uc0=updateCurLine;updateCurLine=function(){uc0();if(active){const cl=$('#curline'),lh=lineH(),row=core.inv[curExpLine()];if(cl&&row>=0)cl.style.top=(8+row*lh-ta.scrollTop)+'px';const eb=$('#errline');if(eb)eb.style.display='none';}};
gut.addEventListener('click',e=>{if(act<0)return;const r=gut.getBoundingClientRect(),lh=lineH(),y=e.clientY-r.top+gut.scrollTop-8,row=Math.floor(y/lh);
  const el=active?core.vis[row]:row;if(el===undefined||el<0)return;const R=foldable();if(!R.has(el))return;
  applyFold(()=>{if(!active&&!core.R.has(el))core.load(ta.value);core.folded.has(el)?core.folded.delete(el):core.folded.add(el);});});
gut.title='Click ▾ / ▸ to fold or unfold a block';
const sw0=switchDoc;switchDoc=function(i){if(active)unfoldAll();return sw0.apply(this,arguments);};
const nb0=nextBm;nextBm=function(d){unfoldAll();return nb0(d);};
/* ---------- goto line (reveals folded code) ---------- */
function goLine(n){unfoldAll();const L=ta.value.split('\n');n=Math.max(1,Math.min(n,L.length));let off=0;for(let i=0;i<n-1;i++)off+=L[i].length+1;
  ta.focus();ta.setSelectionRange(off,off);ta.scrollTop=Math.max(0,(n-1)*lineH()-ta.clientHeight/3);syncScroll();updatePos();}
/* ---------- outline panel ---------- */
const wrap=$('#edwrap'),pan=document.createElement('div');pan.id='olp';pan.hidden=true;wrap.appendChild(pan);
const ob=document.createElement('button');ob.textContent='☰ Outline';ob.title='Show functions, cells and bookmarks of this script';$('#edRun').parentNode.insertBefore(ob,$('#edRun'));
let filt='',ot=0;
function updPanel(){if(pan.hidden)return;const L=ta.value.split('\n'),fn=[],ce=[];
  L.forEach((t,i)=>{let m=t.match(/^\s*function\s+(.*)$/);if(m)fn.push([m[1].replace(/\s*(\/\/.*)?$/,'').slice(0,60),i+1]);m=t.match(/^\s*\/\/%%\s*(.*)$/);if(m)ce.push([m[1]||'cell',i+1]);});
  const bm=(act>=0?bmList():[]).map(n=>[(L[n-1]||'').trim().slice(0,40),n]);
  const f=filt.toLowerCase(),sec=(h,a)=>{const x=a.filter(q=>!f||q[0].toLowerCase().includes(f));return x.length?'<h4>'+h+' ('+x.length+')</h4>'+x.map(q=>'<div class="it" data-l="'+q[1]+'" title="Line '+q[1]+'">'+esc(q[0])+' <small>:'+q[1]+'</small></div>').join(''):'';};
  pan.innerHTML='<input id="olf" placeholder="filter…" value="'+esc(filt)+'">'+(sec('Functions',fn)+sec('Cells',ce)+sec('Bookmarks',bm)||'<h4>Nothing to show</h4>');
  const inp=$('#olf');if(inp){inp.oninput=()=>{filt=inp.value;const p=inp.selectionStart;updPanel();const n=$('#olf');if(n){n.focus();n.setSelectionRange(p,p);}};}}
ob.onclick=()=>{pan.hidden=!pan.hidden;updPanel();};
pan.addEventListener('click',e=>{const it=e.target.closest&&e.target.closest('.it');if(it)goLine(parseInt(it.dataset.l,10));});
const re1=renderEditor;renderEditor=function(){re1.apply(this,arguments);clearTimeout(ot);ot=setTimeout(updPanel,250);};
/* menus and keys */
MENUS.Edit.push('-',['Fold / unfold block at cursor','Ctrl+Shift+[',()=>foldHere()],['Fold all blocks','',()=>foldAll(false)],['Fold all functions','',()=>foldAll(true)],['Unfold all','',unfoldAll],['Toggle Outline panel','',()=>ob.onclick()]);
if(typeof EXTRA_KEYS!=='undefined')EXTRA_KEYS.push(['Ctrl+Shift+[ / ]','Fold / unfold the block at the cursor (also click ▾ ▸ in the gutter)']);
addHelp(String.raw`cat:SciNotes folding and outline (step 130)
folding|Ctrl+Shift+[ , Ctrl+Shift+] , click ▾ / ▸ in the gutter|SciNotes folds function, if, for, while, select/switch and try blocks and //%% cells. Edit > Fold all functions collapses every function. Typing or editing automatically unfolds first, Run and Save always use the full text.|// open a script with several functions and press Fold all functions
outline|Edit > Toggle Outline panel (☰ Outline button)|Side list of the functions, //%% cells and bookmarks of the open script with a filter box; click an entry to jump to its line (folded code is revealed).|// ☰ Outline`);
addDemo('demo_step130_folding.sce',String.raw`// Step 130: code folding and outline
//%% Section 1 – helpers
function y = sq(x)
  y = x.^2;
endfunction

function r = fact(n)
  if n <= 1 then
    r = 1;
  else
    r = n * fact(n-1);
  end
endfunction

//%% Section 2 – use them
for k = 1:3
  printf("%d! = %d, %d^2 = %d\n", k, fact(k), k, sq(k));
end
// Try: Edit > Fold all functions, click the ▾ marks in the gutter, ☰ Outline
`);
addNews('Step 130 – SciNotes','Code folding for functions, if/for/while/select/try blocks and //%% cells (gutter ▾ ▸, Ctrl+Shift+[ ], Fold all / Unfold all / Fold functions) plus an Outline panel listing functions, cells and bookmarks with a filter. Run, Save and Find always use the full text.');
})();
