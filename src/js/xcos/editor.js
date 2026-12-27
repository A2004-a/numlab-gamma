/* ===== Step 140 (plan step 4/20): Xcos-lite visual editor – palette, drag blocks, drag-to-connect wires, parameter dialog, run + scope plot, save/load, export to script (menu Applications > Xcos-lite, or xcos()) ===== */
try{(function(){
const XC=window.XC,BL=XC.BL,KEY='numlab_xcos';
const css=document.createElement('style');css.textContent=`
#xcWin{position:fixed;inset:0;z-index:1500;background:var(--chrome);color:var(--ink);display:none;flex-direction:column;font:13px system-ui,sans-serif;padding-top:env(safe-area-inset-top,0)}
#xcWin.on{display:flex}
#xcWin .xb{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 8px;background:var(--chrome2);border-bottom:1px solid var(--line)}
#xcWin button{font:inherit;padding:5px 10px;border:1px solid var(--line);background:var(--chrome);color:var(--ink);border-radius:5px;cursor:pointer}
#xcWin button:hover{background:var(--hover)}#xcWin button.pri{background:var(--accent);color:var(--on-accent);border-color:var(--accent)}
#xcWin input[type=number],#xcWin input[type=text]{font:inherit;width:70px;padding:4px;border:1px solid var(--line);background:var(--con-bg);color:var(--con-ink);border-radius:4px}
#xcMain{flex:1;display:flex;min-height:0}
#xcPal{width:150px;overflow:auto;border-right:1px solid var(--line);background:var(--chrome2);padding:4px;flex:none}
#xcPal h4{margin:8px 2px 3px;font-size:11px;color:var(--muted);text-transform:uppercase}
#xcPal button{display:block;width:100%;text-align:left;margin:2px 0;padding:4px 6px;font-size:12px}
#xcCol{flex:1;display:flex;flex-direction:column;min-width:0}
#xcCan{flex:1;overflow:auto;background:var(--con-bg);min-height:120px;touch-action:none}
#xcRes{height:34%;min-height:90px;border-top:2px solid var(--line);overflow:auto;background:var(--con-bg);position:relative}
#xcRes .msg{padding:8px;color:var(--muted)}#xcRes .err{padding:8px;color:var(--err)}
.xcb rect{fill:var(--tbl);stroke:var(--line);stroke-width:1.5;rx:6}.xcb.sel rect{stroke:var(--accent);stroke-width:3}
.xcb text{fill:var(--ink);font:600 12px system-ui;pointer-events:none}.xcb .sub{font:10px var(--mono);fill:var(--muted)}
.xcp{fill:var(--accent);stroke:var(--con-bg);stroke-width:1.5;cursor:crosshair}.xcp.in{fill:var(--hs)}
.xcl{fill:none;stroke:var(--ink);stroke-width:2}.xcl.sel{stroke:var(--accent);stroke-width:3.5}.xch{fill:none;stroke:transparent;stroke-width:14;cursor:pointer}
@media(max-width:700px){#xcMain{flex-direction:column}#xcPal{width:auto;height:84px;border-right:0;border-bottom:1px solid var(--line);display:flex;flex-wrap:wrap;gap:4px;align-content:flex-start}#xcPal h4{width:100%;margin:2px}#xcPal button{width:auto;display:inline-block}}
`;document.head.appendChild(css);
const win=document.createElement('div');win.id='xcWin';
win.innerHTML='<div class="xb"><b>Xcos-lite</b><button data-a="run" class="pri">▶ Run</button>tf <input type="number" id="xcTf" value="10" min="0.001" step="any"> dt <input type="number" id="xcDt" value="0.01" min="0.0001" step="any">'+
 '<button data-a="del">Delete</button><button data-a="clear">New</button><button data-a="save">Save</button><button data-a="load">Load</button><button data-a="exp">Export script</button><button data-a="close">✕ Close</button></div>'+
 '<div id="xcMain"><div id="xcPal"></div><div id="xcCol"><div id="xcCan"></div><div id="xcRes"><div class="msg">Tap a block to add it, drag from a green/blue port to connect, double-tap a block to edit parameters, then Run.</div></div></div></div>';
document.body.appendChild(win);
const $x=s=>win.querySelector(s),NS='http://www.w3.org/2000/svg';
const W=116,H0=44;let sel=null,drag=null,link=null;
const nOut=b=>BL[b.type].nout,nIn=b=>XC.nIn(b),bh=b=>Math.max(H0,16*Math.max(nIn(b),nOut(b))+16);
const portY=(b,k,n)=>b.y+bh(b)*(k+1)/(n+1);
const fmtP=p=>p.map(v=>Array.isArray(v)?v.join(' '):String(v)).join(' ; ');
function parseP(txt){return txt.split(';').map(s=>s.trim()).filter(s=>s!=='').map(s=>{const t=s.replace(/[\[\],]/g,' ').trim().split(/\s+/).map(Number);return t.length&&t.every(v=>!isNaN(v))?t:s;});}
function save(){try{store.set(KEY,{blocks:XC.blocks.map(b=>({id:b.id,type:b.type,p:b.p,x:b.x,y:b.y})),links:XC.links,nid:XC.nid});}catch(e){}}
function restore(o){XC.clear();if(!o)return;XC.nid=o.nid||0;o.blocks.forEach(b=>XC.blocks.push({id:b.id,type:b.type,p:b.p||[],x:b.x,y:b.y}));o.links.forEach(l=>XC.links.push(l));}
const el=(n,a,par)=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);if(par)par.appendChild(e);return e;};
let svg;
function path(l){const s=XC.byId(l.from),d=XC.byId(l.to);if(!s||!d)return null;const x1=s.x+W,y1=portY(s,l.sp-1,nOut(s)),x2=d.x,y2=portY(d,l.dp-1,nIn(d)),c=Math.max(40,Math.abs(x2-x1)/2);return 'M'+x1+' '+y1+' C'+(x1+c)+' '+y1+' '+(x2-c)+' '+y2+' '+x2+' '+y2;}
function render(){
  const can=$x('#xcCan');can.innerHTML='';svg=el('svg',{width:2400,height:1500});can.appendChild(svg);
  const gl=el('g',{},svg);
  XC.links.forEach((l,i)=>{const d=path(l);if(!d)return;el('path',{d,class:'xcl'+(sel&&sel.k==='l'&&sel.i===i?' sel':''),'marker-end':''},gl);const h=el('path',{d,class:'xch','data-l':i},gl);});
  XC.blocks.forEach(b=>{const g=el('g',{class:'xcb'+(sel&&sel.k==='b'&&sel.id===b.id?' sel':''),'data-b':b.id,transform:'translate('+b.x+','+b.y+')'},svg),h=bh(b);
    el('rect',{width:W,height:h},g);const t=el('text',{x:W/2,y:h/2-(b.p.length?2:-4),'text-anchor':'middle'},g);t.textContent=b.type;
    if(b.p.length){const s=el('text',{x:W/2,y:h/2+12,'text-anchor':'middle',class:'sub'},g);const f=fmtP(b.p);s.textContent=f.length>16?f.slice(0,15)+'…':f;}
    for(let k=0;k<nIn(b);k++){const c=el('circle',{cx:0,cy:portY(b,k,nIn(b))-b.y,r:6,class:'xcp in','data-in':b.id+':'+(k+1)},g);}
    for(let k=0;k<nOut(b);k++){el('circle',{cx:W,cy:portY(b,k,nOut(b))-b.y,r:6,class:'xcp','data-out':b.id+':'+(k+1)},g);}});
  link=el('path',{class:'xcl',d:'','stroke-dasharray':'5 4'},svg);link.style.display='none';
}
const pt=e=>{const r=svg.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
let lastTap=0,lastTapId=null;
$x('#xcCan').addEventListener('pointerdown',e=>{
  const t=e.target,out=t.getAttribute&&t.getAttribute('data-out');
  if(out){const[id,sp]=out.split(':').map(Number);drag={k:'link',id,sp};e.preventDefault();return;}
  const lk=t.getAttribute&&t.getAttribute('data-l');if(lk!==null&&lk!==undefined&&lk!==''){sel={k:'l',i:+lk};render();return;}
  const g=t.closest&&t.closest('[data-b]');
  if(g){const id=+g.getAttribute('data-b'),b=XC.byId(id),p=pt(e);
    const now=Date.now();if(lastTapId===id&&now-lastTap<400){lastTap=0;editP(b);return;}lastTap=now;lastTapId=id;
    sel={k:'b',id};drag={k:'move',id,dx:p.x-b.x,dy:p.y-b.y};render();e.preventDefault();return;}
  sel=null;render();});
window.addEventListener('pointermove',e=>{if(!drag||!win.classList.contains('on'))return;const p=pt(e);
  if(drag.k==='move'){const b=XC.byId(drag.id);b.x=Math.max(0,Math.round((p.x-drag.dx)/10)*10);b.y=Math.max(0,Math.round((p.y-drag.dy)/10)*10);
    const g=svg.querySelector('[data-b="'+b.id+'"]');if(g)g.setAttribute('transform','translate('+b.x+','+b.y+')');
    svg.querySelectorAll('.xcl,.xch').forEach(n=>n.remove());const gl=svg.querySelector('g');XC.links.forEach((l,i)=>{const d=path(l);if(d){el('path',{d,class:'xcl'},gl);el('path',{d,class:'xch','data-l':i},gl);}});}
  else if(drag.k==='link'){const s=XC.byId(drag.id);link.style.display='';const x1=s.x+W,y1=portY(s,drag.sp-1,nOut(s));link.setAttribute('d','M'+x1+' '+y1+' L'+p.x+' '+p.y);}});
window.addEventListener('pointerup',e=>{if(!drag)return;const d=drag;drag=null;
  if(d.k==='move'){save();return;}
  if(d.k==='link'){let t=document.elementFromPoint?document.elementFromPoint(e.clientX,e.clientY):null;t=t||e.target;const inn=t&&t.getAttribute&&t.getAttribute('data-in');
    if(inn){const[tid,dp]=inn.split(':').map(Number);XC.ui.connect(d.id,d.sp,tid,dp);}else render();}});
window.addEventListener('keydown',e=>{if(!win.classList.contains('on'))return;if((e.key==='Delete'||e.key==='Backspace')&&!/INPUT|TEXTAREA/.test((e.target||{}).tagName||'')){delSel();e.preventDefault();}});
function status(h,cls){$x('#xcRes').innerHTML='<div class="'+(cls||'msg')+'">'+h+'</div>';}
const U=XC.ui={
  connect(from,sp,to,dp){try{XC.link(from,to,dp,sp);save();render();}catch(er){render();status(String(er.message).replace(/^xc_link: /,''),'err');}},
  add(type){const b=XC.add(type,null);const c=$x('#xcCan');let n=XC.blocks.length-1;b.x=Math.round((c.scrollLeft+30+(n%5)*140)/10)*10;b.y=Math.round((c.scrollTop+30+Math.floor(n/5)%8*90)/10)*10;sel={k:'b',id:b.id};save();render();return b;},
  del:delSel,run,params(id,txt){const b=XC.byId(id);b.p=parseP(txt);prune(b);save();render();},
  open(){win.classList.add('on');if(!XC.blocks.length){const o=store.get(KEY,null);if(o)restore(o);}render();},
  close(){win.classList.remove('on');}};
function prune(b){const n=nIn(b);for(let i=XC.links.length-1;i>=0;i--){const l=XC.links[i];if(l.to===b.id&&l.dp>n)XC.links.splice(i,1);}}
function delSel(){if(!sel)return;if(sel.k==='b'){XC.blocks.splice(XC.blocks.findIndex(b=>b.id===sel.id),1);for(let i=XC.links.length-1;i>=0;i--)if(XC.links[i].from===sel.id||XC.links[i].to===sel.id)XC.links.splice(i,1);}else XC.links.splice(sel.i,1);sel=null;save();render();}
function editP(b){const d=BL[b.type];modal('Parameters: '+b.type+' (block '+b.id+')','<div style="font-size:12px;color:var(--muted);margin-bottom:6px">'+esc(d.desc)+'<br>Separate parameters with <b>;</b> — numbers by spaces.</div><input id="xcPin" value="'+esc(fmtP(b.p))+'" spellcheck="false">',[['Cancel'],['OK','pri']],bt=>{if(bt==='OK'){U.params(b.id,$('#xcPin').value);}});const i=$('#xcPin');if(i)i.addEventListener('keydown',e=>{if(e.key==='Enter')$('#mfoot .pri').click();});}
const COL=['#2a6fdb','#d62728','#2ca02c','#ff7f0e','#9467bd','#8c564b'];
function plot(r){const pane=$x('#xcRes');const cols=r.cols;if(!cols.length){status('Simulation finished ('+r.N+' steps) — add a SCOPE block to see signals.');return;}
  const w=Math.max(pane.clientWidth,360),h=Math.max(pane.clientHeight,160),L=48,B=24,T=10,R=10;
  let lo=Infinity,hi=-Infinity;cols.forEach(c=>c.forEach(v=>{if(isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}));if(!(hi>lo)){lo-=1;hi+=1;}const pad=(hi-lo)*0.05;lo-=pad;hi+=pad;
  const t0=r.t[0],t1=r.t[r.N-1],X=t=>L+(t-t0)/(t1-t0||1)*(w-L-R),Y=v=>T+(hi-v)/(hi-lo)*(h-T-B);
  let s='<svg width="'+w+'" height="'+h+'" style="display:block"><rect x="'+L+'" y="'+T+'" width="'+(w-L-R)+'" height="'+(h-T-B)+'" fill="none" stroke="var(--line)"/>';
  for(let i=0;i<=4;i++){const v=lo+(hi-lo)*i/4,y=Y(v);s+='<line x1="'+L+'" x2="'+(w-R)+'" y1="'+y+'" y2="'+y+'" stroke="var(--line)" stroke-dasharray="2 4"/><text x="'+(L-4)+'" y="'+(y+4)+'" text-anchor="end" font-size="10" fill="var(--muted)">'+(+v.toPrecision(3))+'</text>';}
  for(let i=0;i<=5;i++){const t=t0+(t1-t0)*i/5;s+='<text x="'+X(t)+'" y="'+(h-8)+'" text-anchor="middle" font-size="10" fill="var(--muted)">'+(+t.toPrecision(3))+'</text>';}
  const step=Math.max(1,Math.floor(r.N/1500));
  cols.forEach((c,j)=>{let d='';for(let i=0;i<r.N;i+=step)d+=(d?'L':'M')+X(r.t[i]).toFixed(1)+' '+Y(c[i]).toFixed(1);s+='<path d="'+d+'" fill="none" stroke="'+COL[j%COL.length]+'" stroke-width="2"/>';});
  cols.forEach((c,j)=>{s+='<text x="'+(L+8+j*60)+'" y="'+(T+14)+'" font-size="11" fill="'+COL[j%COL.length]+'">▬ y'+(j+1)+'</text>';});
  pane.innerHTML=s+'</svg>';}
function run(){const tf=parseFloat($x('#xcTf').value)||10,dt=parseFloat($x('#xcDt').value)||0.01;
  try{const r=XC.sim(tf,dt);XC.blocks.forEach(b=>{});r.scopes.forEach(s=>{if(s.type==='TOWS'){const nm=String(s.p[0]===undefined?'simout':s.p[0]),d=new Array(r.N*2);for(let i=0;i<r.N;i++){d[i]=r.t[i];d[r.N+i]=s.data[i][0];}scope.set(nm,M(r.N,2,d));}});if(typeof refreshVars==='function')refreshVars();plot(r);}
  catch(er){status(esc(String(er.message).replace(/^xc_sim: /,'')),'err');}}
function exportScript(){const ids=new Map(),L=['// Xcos-lite diagram exported from the visual editor','xc_new();'];
  XC.blocks.forEach((b,i)=>{ids.set(b.id,'b'+(i+1));const ps=b.p.map(v=>Array.isArray(v)?'['+v.join(' ')+']':'"'+String(v).replace(/"/g,'""')+'"');L.push('b'+(i+1)+' = xc_block("'+b.type+'"'+(ps.length?', '+ps.join(', '):'')+');');});
  XC.links.forEach(l=>{if(ids.has(l.from)&&ids.has(l.to))L.push('xc_link('+ids.get(l.from)+', '+ids.get(l.to)+(l.dp>1||l.sp>1?', '+l.dp+(l.sp>1?', '+l.sp:''):'')+');');});
  L.push('[t, y] = xc_sim('+($x('#xcTf').value||10)+', '+($x('#xcDt').value||0.01)+');','plot(t, y);');return L.join('\n')+'\n';}
win.addEventListener('click',e=>{const a=e.target.getAttribute&&e.target.getAttribute('data-a');if(!a)return;
  if(a==='run')run();else if(a==='del')delSel();else if(a==='close')U.close();
  else if(a==='clear'){XC.clear();sel=null;save();render();status('New empty diagram.');}
  else if(a==='save'){save();status('Diagram saved in this browser ('+XC.blocks.length+' blocks).');}
  else if(a==='load'){restore(store.get(KEY,null));render();status('Diagram loaded.');}
  else if(a==='exp'){const nm='xcos_diagram.sce';files[nm]=exportScript();U.close();if(typeof openDoc==='function')openDoc(nm);}
  const p=e.target.getAttribute('data-p');});
const pal=$x('#xcPal');Object.keys(XC.CATS).forEach(c=>{pal.insertAdjacentHTML('beforeend','<h4>'+c+'</h4>');XC.CATS[c].forEach(n=>{if(!BL[n])return;pal.insertAdjacentHTML('beforeend','<button data-add="'+n+'" title="'+esc(BL[n].desc)+'">'+n+'</button>');});});
pal.addEventListener('click',e=>{const n=e.target.getAttribute&&e.target.getAttribute('data-add');if(n)U.add(n);});
MENUS.Applications.push(['Xcos-lite diagram editor','',()=>U.open()]);
addHelp(String.raw`cat:Xcos (modeling and simulation)
xcos|xcos() ; xcos(filename) ; xcos(scs_m)|Opens the Xcos block diagram editor: palettes with all the blocks, regular, implicit and activation links, super blocks, simulation with scopes. Files: .zcos and .xcos.|xcos()`);
addNews('Step 4 – Xcos-lite editor','Applications ▸ Xcos-lite (or xcos()): tap blocks in the palette, drag from a port to connect, double-tap to edit parameters, ▶ Run to see the scope, Export script to turn the diagram into xc_ commands.');
})();}catch(e){console.error('step 140 failed',e);}
