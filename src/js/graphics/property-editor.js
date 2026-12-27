/* ===== Step 201 (3D plan VI, step 17/20): property editor – Properties button and side panel in the graphics window, propedit / inspect / ged, properties(h); edit figure, axes, lines and 3-D plot objects with checked values ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isHd=v=>!!v&&v.gh!==undefined&&v.ct==='struct';
const uniq=l=>{const s=new Set();return l.filter(n=>{const k=n.toLowerCase();if(s.has(k))return false;s.add(k);return true;});};
const CAND={
  figure:['Number','Name','Position','Color','Visible','NumberTitle','MenuBar','ToolBar','Units','Renderer','Resize','NextPlot','HandleVisibility','Tag'],
  axes:['Title','XLabel','YLabel','ZLabel','XLim','YLim','ZLim','XGrid','YGrid','ZGrid','XDir','YDir','ZDir','XScale','YScale','ZScale','FontSize','Box','CLim','Projection','View','grid','isoview','Visible','Tag'],
  entity3:['Type','FaceColor','EdgeColor','FaceAlpha','EdgeAlpha','Color','LineWidth','LineStyle','Marker','MarkerSize','DisplayName','FaceLighting','Visible','String','FontSize','FontWeight','Position','Rotation','Tag'],
  poly:['Type','thickness','foreground','line_style','mark_style','mark_mode','Visible','Tag'],
  label:['Text','Visible','Tag']};
const RO=new Set(['type','parent','children','number']);
const typeOf=h=>{try{return String(F.get([h,STR('type')]).str);}catch(e){return h.gh;}};
const fmtN=x=>{if(!isFinite(x))return isNaN(x)?'NaN':(x>0?'Inf':'-Inf');return String(parseFloat(x.toPrecision(6)));};
/* turn one property value into a row description */
const rowOf=(h,name)=>{
  let v;try{v=F.get([h,STR(name)]);}catch(e){return null;}
  const ro=RO.has(name.toLowerCase());
  if(isHd(v)){
    if(v.gh==='label'){try{return{name:name,t:'s',s:F.get([v,STR('text')]).str,ro:ro};}catch(e){return null;}}
    return{name:name,t:'x',s:'<'+typeOf(v)+'>',ro:true};}
  if(isStr(v)){return{name:name,t:/^(on|off)$/.test(v.str)?'b':'s',s:v.str,ro:ro};}
  if(num(v)){
    const n=v.d.length;
    if(n===0)return{name:name,t:'s',s:'',ro:ro,empty:true};
    if(n>12||(v.r>1&&v.c>1&&n>1))return{name:name,t:'x',s:'matrix '+v.r+'x'+v.c,ro:true};
    if(/color/i.test(name)&&n===3&&v.d.every(q=>q>=0&&q<=1)){
      const hx='#'+v.d.map(q=>('0'+Math.round(q*255).toString(16)).slice(-2)).join('');return{name:name,t:'c',s:hx,ro:ro};}
    const s=n===1?fmtN(v.d[0]):'['+Array.from(v.d).map(fmtN).join(' ')+']';
    return{name:name,t:'n',s:s,ro:ro,col:v.c===1&&v.r>1};}
  if(v&&v.ct==='list')return{name:name,t:'x',s:v.items.length+' object'+(v.items.length===1?'':'s'),ro:true};
  return{name:name,t:'x',s:'(value)',ro:true};};
const namesFor=h=>uniq(CAND[h.gh]||[]);
const readProps=h=>namesFor(h).map(n=>rowOf(h,n)).filter(Boolean);
const parseNums=txt=>{
  const parts=String(txt).replace(/[\[\],;]/g,' ').trim().split(/\s+/).filter(Boolean);
  if(!parts.length)throw Error('enter numbers, for example 1 2 3 or [1 2 3].');
  return parts.map(p=>{const q=/^[+-]?inf$/i.test(p)?(p[0]==='-'?-Infinity:Infinity):Number(p);
    if(Number.isNaN(q)&&!/^nan$/i.test(p))throw Error('"'+p+'" is not a number.');return q;});};
const hexRgb=hx=>[1,3,5].map(i=>Math.round(parseInt(hx.slice(i,i+2),16)/255*1000)/1000);
/* ---- F functions that need no DOM ---- */
F.properties=a=>{
  if(a.length!==1||!isHd(a[0]))throw Error('usage: properties(h) with h a graphics handle');
  return STR(readProps(a[0]).map(r=>r.name).join(', '));};
/* ---- the panel ---- */
const gfx=document.getElementById('gfx'),wb=gfx&&gfx.querySelector('.wb'),wm=gfx&&gfx.querySelector('.wm');
let panel=null,selEl=null,bodyEl=null,statEl=null,objs=[],sel=0,busy=false,rendered='',inputs=new Map(),timer=0;
const same=(p,q)=>p.gh===q.gh&&p.id===q.id&&p.ax===q.ax&&p.p===q.p&&p.sr===q.sr&&p.which===q.which;
const enumerate=()=>{
  const o=[],f=F.gcf([]),ax=F.gca([]);
  o.push({lab:'Figure '+f.id,h:f});o.push({lab:'Axes',h:ax});
  try{const ch=F.get([ax,STR('children')]);if(ch&&(ch.gh||ch.items))(ch.gh?[ch]:ch.items).forEach((c,i)=>o.push({lab:(i+1)+': '+typeOf(c),h:c}));}catch(e){}
  return o;};
const status=(t,bad)=>{if(statEl){statEl.textContent=t||'';statEl.className='ps'+(bad?' bad':'');}};
const commit=(info,row,txt)=>{
  const h=objs[sel]&&objs[sel].h;if(!h)return;let ok=false;
  try{
    let v;
    if(info.t==='s'||info.t==='b')v=STR(txt);
    else if(info.t==='c')v=M(1,3,hexRgb(txt));
    else{const n=parseNums(txt);v=n.length===1?S(n[0]):(info.col?M(n.length,1,n):M(1,n.length,n));}
    busy=true;F.set([h,STR(info.name),v]);ok=true;status('');row.classList.remove('err');}
  catch(e){status(info.name+': '+(e&&e.message?e.message.replace(/^set:\s*/,''):String(e)),true);row.classList.add('err');}
  finally{busy=false;}
  if(ok)updateValues();};
const render=()=>{
  if(!bodyEl)return;bodyEl.textContent='';inputs.clear();
  const h=objs[sel]&&objs[sel].h,rows=h?readProps(h):[];
  rendered=rows.map(r=>r.name).join('|');
  if(!rows.length){const d=document.createElement('div');d.className='pr';d.textContent='No editable properties.';bodyEl.appendChild(d);return;}
  rows.forEach(info=>{
    const row=document.createElement('div');row.className='pr';
    const lb=document.createElement('label');lb.textContent=info.name;lb.title=info.name;row.appendChild(lb);
    let el;
    if(info.ro||info.t==='x'){el=document.createElement('div');el.className='ro';el.textContent=info.s;el.title=info.s;}
    else if(info.t==='b'){el=document.createElement('select');['on','off'].forEach(o=>{const op=document.createElement('option');op.value=o;op.textContent=o;el.appendChild(op);});el.value=info.s;
      el.onchange=()=>commit(info,row,el.value);}
    else if(info.t==='c'){el=document.createElement('input');el.type='color';el.value=info.s;el.onchange=()=>commit(info,row,el.value);}
    else{el=document.createElement('input');el.type='text';el.value=info.s;el.spellcheck=false;
      el.onchange=()=>commit(info,row,el.value);
      el.onkeydown=ev=>{if(ev.key==='Enter')el.blur();ev.stopPropagation();};}
    row.appendChild(el);bodyEl.appendChild(row);inputs.set(info.name,{el:el,info:info});});};
const updateValues=()=>{
  const h=objs[sel]&&objs[sel].h;if(!h||!bodyEl)return;
  const rows=readProps(h);
  if(rows.map(r=>r.name).join('|')!==rendered){render();return;}
  rows.forEach(info=>{const it=inputs.get(info.name);if(!it)return;
    if(it.el.tagName==='DIV'){it.el.textContent=info.s;return;}
    if(document.activeElement!==it.el&&it.el.value!==info.s)it.el.value=info.s;});};
const fillSelect=()=>{
  if(!selEl)return;const keep=objs[sel]?objs[sel].h:null;
  objs=enumerate();sel=0;
  if(keep){const k=objs.findIndex(o=>same(o.h,keep));if(k>=0)sel=k;}
  selEl.textContent='';objs.forEach((o,i)=>{const op=document.createElement('option');op.value=String(i);op.textContent=o.lab;selEl.appendChild(op);});
  selEl.value=String(sel);};
const isOpen=()=>!!panel&&panel.classList.contains('on');
const refreshAll=()=>{if(!isOpen())return;
  const before=objs.map(o=>o.lab).join('|');const keep=objs[sel]?objs[sel].h:null;
  const fresh=enumerate();
  if(fresh.map(o=>o.lab).join('|')!==before||!keep||!same(fresh[Math.min(sel,fresh.length-1)].h,keep)){fillSelect();render();}
  else updateValues();};
const openPanel=()=>{if(!panel)throw Error('propedit: the graphics window is not available.');
  panel.classList.add('on');fillSelect();render();status('');};
const closePanel=()=>{if(panel)panel.classList.remove('on');};
if(wb&&wm){
  const st=document.createElement('style');
  st.textContent='#nlPE{display:none;position:absolute;top:0;right:0;bottom:0;width:240px;max-width:78%;background:#f7f8fa;color:#111;border-left:1px solid #b9c0cc;z-index:6;flex-direction:column;font:11.5px var(--mono,monospace)}'
   +'#nlPE.on{display:flex}#nlPE .pt{display:flex;gap:4px;padding:4px;background:#e4e8ee;border-bottom:1px solid #c4cad4}'
   +'#nlPE .pt select{flex:1;min-width:0;font:inherit}#nlPE .pt button{border:0;background:none;cursor:pointer;font-size:14px;color:#333}'
   +'#nlPE .pb{flex:1;overflow:auto;padding:2px 0}#nlPE .pr{display:flex;align-items:center;gap:4px;padding:2px 6px}'
   +'#nlPE .pr label{flex:0 0 38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
   +'#nlPE .pr input[type=text],#nlPE .pr select{flex:1;min-width:0;font:inherit;padding:1px 3px;border:1px solid #c4cad4;border-radius:3px;background:#fff;color:#111}'
   +'#nlPE .pr input[type=color]{flex:1;height:20px;padding:0}#nlPE .pr .ro{flex:1;color:#667;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
   +'#nlPE .pr.err input{border-color:#d33}#nlPE .ps{padding:3px 6px;border-top:1px solid #c4cad4;color:#555;min-height:16px}#nlPE .ps.bad{color:#c22}';
  document.head.appendChild(st);
  panel=document.createElement('div');panel.id='nlPE';panel.setAttribute('role','complementary');panel.setAttribute('aria-label','Property editor');
  const top=document.createElement('div');top.className='pt';
  selEl=document.createElement('select');selEl.title='Object to edit';
  selEl.onchange=()=>{sel=parseInt(selEl.value,10)||0;render();status('');};
  const cl=document.createElement('button');cl.textContent='×';cl.title='Close the property editor';cl.onclick=closePanel;
  top.appendChild(selEl);top.appendChild(cl);
  bodyEl=document.createElement('div');bodyEl.className='pb';
  statEl=document.createElement('div');statEl.className='ps';
  panel.appendChild(top);panel.appendChild(bodyEl);panel.appendChild(statEl);wb.appendChild(panel);
  const b=document.createElement('button');b.id='gfxProps';b.textContent='Properties';b.title='Edit the properties of the figure, axes and plot objects';
  b.onclick=()=>{try{if(isOpen())closePanel();else openPanel();}catch(e){}};
  wm.appendChild(b);
  const hf=Hooks.fig;
  Hooks.fig=function(){const r=hf.apply(this,arguments);
    if(isOpen()&&!busy){clearTimeout(timer);timer=setTimeout(()=>{try{refreshAll();}catch(e){}},80);}return r;};}
const selectHandle=h=>{
  fillSelect();let k=objs.findIndex(o=>same(o.h,h));
  if(k<0)throw Error('propedit: that handle is not part of the current figure.');
  sel=k;selEl.value=String(k);render();status('');};
F.propedit=a=>{
  if(a.length&&isStr(a[0])){
    const s=a[0].str.toLowerCase();
    if(s==='close'||s==='off'){closePanel();return null;}
    if(s==='on'||s==='open'||s==='refresh'){Hooks.fig();openPanel();return null;}
    throw Error('propedit: use propedit(), propedit(h) or propedit("close").');}
  if(a.length&&!isHd(a[0]))throw Error('propedit: give a graphics handle (figure, axes, line or plot object), for example propedit(gca()).');
  if(a.length>1)throw Error('propedit: usage propedit() or propedit(h).');
  Hooks.fig();openPanel();
  if(a.length)selectHandle(a[0]);
  return null;};
F.inspect=F.propedit;if(!F.ged)F.ged=F.propedit;F.propertyeditor=F.propedit;
window.NLPE={open:openPanel,close:closePanel,isOpen:isOpen,rows:readProps,refresh:refreshAll};
if(window.nlTest){[
 ['disp(properties(gcf()))','Position'],
 ['clf(); plot(1:3); disp(properties(gca()))','Title'],
 ['clf(); [X,Y,Z]=peaks(10); h=surf(X,Y,Z); disp(properties(h))','FaceColor'],
 ['clf(); plot(1:3); h=gce(); disp(properties(h))','thickness'],
 ['try, properties(5); catch, disp(lasterror()); end','graphics handle'],
 ['plot(1:3); propedit(); propedit("close"); disp(1)','1'],
 ['plot(1:3); propedit(gca()); disp(1)','1'],
 ['clf(); plot(1:3); h=gce(); propedit(h); propedit("close"); disp(1)','1'],
 ['clf(); [X,Y,Z]=peaks(10); h=surf(X,Y,Z); propedit(h); propedit("off"); disp(1)','1'],
 ['try, propedit(5); catch, disp(lasterror()); end','graphics handle'],
 ['try, propedit("bogus"); catch, disp(lasterror()); end','use propedit'],
 ['inspect(gcf()); propedit("close"); disp(1)','1'],
].forEach(r=>nlTest('3d-step201',r[0],r[1]));}
addHelp(`cat:Property editor
propedit|propedit() / propedit(h) / propedit("close")|Opens the property editor, a panel on the right of the graphics window (also the Properties button). The drop-down chooses the figure, the axes or one plot object. Edit a value and press Enter or leave the field: it is checked and applied with set(); wrong values show the error under the list and nothing changes. On/off values are drop-downs, colours open a colour picker, numbers and vectors are typed as 1 2 3 or [1 2 3]. The list follows the figure: it updates when you plot, clear or change things from the console.|surf(peaks(20)); h=gce(); propedit(h)
inspect / ged|inspect(h) / ged(h)|Same as propedit.|inspect(gcf())
properties|s = properties(h)|The names of the readable properties of a figure, axes, line or 3-D plot handle as one text.|plot(1:3); properties(gca())`);
addDemo('demo_step201_property_editor.sce',`// Step 201: property editor
clf();
[X,Y,Z] = peaks(30);
h = surf(X,Y,Z);
title("Edit me");
propedit(h);                  // panel opens with the surface selected
disp(properties(h));
// Try in the panel: FaceAlpha 0.6, EdgeColor with the colour picker, Visible off/on
// Choose "Axes" in the drop-down: Title, XLim, XGrid, ...
// Choose "Figure": Name, Position, Color ...
// propedit("close")           // closes it again
`);
addNews('Step 201 – 3D plan VI 17/20: property editor','New Properties button and side panel in the graphics window: pick the figure, the axes or any plot object and edit its properties with checked values (on/off drop-downs, colour picker, number vectors). Commands propedit(h), inspect(h), ged(h) and properties(h). The panel follows changes made from the console. See demo_step201_property_editor.sce.');
}catch(err){console.error('step201 property editor',err);}
})();

