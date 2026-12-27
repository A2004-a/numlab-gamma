/* ===== Step 129 (plan step 11/20): GUI functions – uicontrol (pushbutton, checkbox, radiobutton, edit, text, slider, listbox, popupmenu, frame), uimenu, set/get/dot access, findobj, gcbo, uitrigger ===== */
(function(){
const W=new Map(),GW=new Map();let NID=1000,GCBO=null;
const st=document.createElement('style');
st.textContent='.nlgui{position:fixed;z-index:900;min-width:240px;background:var(--bg,#fff);color:var(--fg,#111);border:1px solid #888;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.28);display:flex;flex-direction:column;font:13px system-ui,sans-serif}'
+'.nlgui .gh{cursor:move;padding:5px 8px;background:#0f766e;color:#fff;border-radius:6px 6px 0 0;display:flex;justify-content:space-between;align-items:center;user-select:none}'
+'.nlgui .gh button{background:none;border:0;color:#fff;font-size:16px;cursor:pointer}'
+'.nlgui .gm{display:flex;background:#eee;border-bottom:1px solid #ccc;position:relative}.nlgui .gm:empty{display:none}'
+'.nlgui .gb{position:relative;padding:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:flex-start;min-height:40px}'
+'.nlgui .gb>.abs,.nlgui .fr>.abs{position:absolute}.nlgui .gb.pos{display:block}'
+'.nlgui .fr{position:relative;border:1px solid #999;border-radius:4px;padding:6px;display:flex;flex-wrap:wrap;gap:6px}.nlgui .fr legend{font-size:12px}'
+'.nlgui .nlmenu{position:relative;color:#111}.nlgui .nlmenu>.lbl{display:block;padding:4px 10px;cursor:pointer;white-space:nowrap}.nlgui .nlmenu>.lbl:hover{background:#cde}'
+'.nlgui .nlmenu>.dd{display:none;position:absolute;left:0;top:100%;background:#fff;border:1px solid #888;box-shadow:0 4px 12px rgba(0,0,0,.25);z-index:5;min-width:140px}.nlgui .nlmenu.open>.dd{display:block}'
+'.nlgui .dd .nlmenu>.dd{left:100%;top:0}.nlgui .nlmenu.sep{border-top:1px solid #bbb}.nlgui .nlmenu.dis>.lbl{color:#999;cursor:default}.nlgui .nlmenu.has>.lbl:after{content:" ▸";float:right;margin-left:10px}.nlgui .gm>.nlmenu.has>.lbl:after{content:""}';
document.head.appendChild(st);
const toArr=v=>{if(!v)return[];if(isStr(v))return[v.str];if(v.ct==='cell'&&v.items)return v.items.map(x=>isStr(x)?x.str:String(x.d&&x.d[0]));return[];};
const nums=v=>v&&!isStr(v)&&v.d?v.d.slice():[];
const css=v=>{if(isStr(v)){const s=v.str.toLowerCase();return s.startsWith('#')?s:s;}const q=v.d.slice(0,3).map(x=>Math.round(255*Math.max(0,Math.min(1,x))));return'rgb('+q.join(',')+')';};
const hv=w=>({r:1,c:1,d:[w.id],uih:w.id});
const wid=h=>h&&h.cz?undefined:h&&h.uih!==undefined?h.uih:(h&&!isStr(h)&&h.d&&h.d.length===1&&h.d[0]>1000&&W.has(h.d[0])?h.d[0]:undefined);
const isW=h=>wid(h)!==undefined;
const getW=h=>{const w=isW(h)?W.get(wid(h)):null;if(!w)throw Error('Invalid or deleted GUI handle');return w;};
const STYLES=['pushbutton','checkbox','radiobutton','edit','text','slider','listbox','popupmenu','frame'];
const curFig=()=>{const h=F.gcf([]);return h.id;};
/* ---- windows ---- */
function win(fid){let g=GW.get(fid);if(g){g.root.style.display='flex';return g;}
  const root=document.createElement('div');root.className='nlgui';const n=GW.size;root.style.left=(110+n*28)+'px';root.style.top=(80+n*28)+'px';
  const head=document.createElement('div');head.className='gh';const t=document.createElement('span');t.textContent='Figure '+fid;const x=document.createElement('button');x.textContent='×';x.title='Close';
  x.onclick=()=>{root.style.display='none';};head.appendChild(t);head.appendChild(x);
  const mb=document.createElement('div');mb.className='gm';const body=document.createElement('div');body.className='gb';
  root.appendChild(head);root.appendChild(mb);root.appendChild(body);document.body.appendChild(root);
  head.addEventListener('pointerdown',e=>{if(e.target.tagName==='BUTTON')return;const r=root.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;head.setPointerCapture(e.pointerId);
    const mv=ev=>{root.style.left=Math.max(0,Math.min(innerWidth-80,ev.clientX-dx))+'px';root.style.top=Math.max(0,Math.min(innerHeight-40,ev.clientY-dy))+'px';};
    const up=()=>{head.removeEventListener('pointermove',mv);head.removeEventListener('pointerup',up);};head.addEventListener('pointermove',mv);head.addEventListener('pointerup',up);});
  g={root,title:t,menubar:mb,body,maxW:0,maxH:0};GW.set(fid,g);
  /* the controls have a window of their own, so an empty plot window behind them is only in the way */
  if(!window.nlHeadless&&!(fig&&fig.axs&&fig.axs.some(a=>a&&((a.series&&a.series.length)||a.image||(a.sc3&&a.sc3.length)))))setTimeout(()=>{if(!(fig.axs||[]).some(a=>a&&((a.series&&a.series.length)||a.image||(a.sc3&&a.sc3.length))))$('#gfx').style.display='none';},0);
  return g;}
document.addEventListener('click',e=>{document.querySelectorAll('.nlgui .nlmenu.open').forEach(m=>{if(m.classList)m.classList.remove('open');});});
/* ---- callbacks ---- */
function runCb(w,extra){
  const cb=w.p.callback;if(!cb)return;const prev=GCBO;GCBO=w;
  try{if(cb.fn){callFn(cb,[hv(w)]);}else{const t=toS(cb);if(t.trim()){opCount=0;callDepth=0;RUN_T0=Date.now();scope=globalScope;execText(t);}}}
  catch(e){const q=errNorm(e);Hooks.emit('!--error '+q.n+'\n'+q.msg+'\n');}
  finally{GCBO=prev;try{refreshVars();}catch(_){}}}
/* ---- property store and DOM sync ---- */
const defs=(style)=>({style,string:[],value:style==='slider'?[0]:style==='popupmenu'||style==='listbox'?[1]:[0],min:0,max:style==='slider'?1:1,position:null,callback:null,enable:'on',visible:'on',tooltipstring:'',backgroundcolor:null,foregroundcolor:null,fontsize:null,tag:'',userdata:null,horizontalalignment:'left',sliderstep:[0.01,0.1],label:'',checked:'off',separator:'off'});
function layoutAbs(w){const p=w.p.position,el=w.el;if(!el)return;if(window.nlLayout&&nlLayout(w))return;
  if(p&&p.length>=4&&w.p.units==='normalized'){el.classList.add('abs');el.style.left=p[0]*100+'%';el.style.bottom=p[1]*100+'%';el.style.width=p[2]*100+'%';el.style.height=p[3]*100+'%';el.style.boxSizing='border-box';
    const g=GW.get(w.fid);if(g&&w.parent==null){const z=window.nlFigSize?nlFigSize(w.fid):[400,300];g.maxW=Math.max(g.maxW,z[0]);g.maxH=Math.max(g.maxH,z[1]);g.body.classList.add('pos');g.body.style.width=g.maxW+'px';g.body.style.height=g.maxH+'px';}return;}
  if(p&&p.length>=4){el.classList.add('abs');el.style.left=p[0]+'px';el.style.bottom=p[1]+'px';el.style.width=p[2]+'px';el.style.height=p[3]+'px';
    const g=GW.get(w.fid);if(g&&w.parent==null){g.maxW=Math.max(g.maxW,p[0]+p[2]+8);g.maxH=Math.max(g.maxH,p[1]+p[3]+8);g.body.classList.add('pos');g.body.style.width=g.maxW+'px';g.body.style.height=g.maxH+'px';}}}
function build(w){const p=w.p,s=p.style;let el,ctl;
  if(s==='frame'){el=document.createElement('fieldset');el.className='fr';const lg=document.createElement('legend');el.appendChild(lg);w.lg=lg;w.box=el;}
  else if(s==='pushbutton'){el=ctl=document.createElement('button');ctl.onclick=()=>runCb(w);}
  else if(s==='checkbox'||s==='radiobutton'){el=document.createElement('label');ctl=document.createElement('input');ctl.type=s==='checkbox'?'checkbox':'radio';if(s==='radiobutton')ctl.name='nlrg'+(p.groupname&&toS(p.groupname)?toS(p.groupname):w.parent==null?'f'+w.fid:w.parent);
    const sp=document.createElement('span');el.appendChild(ctl);el.appendChild(sp);w.sp=sp;
    ctl.onchange=()=>{if(s==='radiobutton'&&ctl.checked){for(const o of W.values())if(o!==w&&o.p.style==='radiobutton'&&o.parent===w.parent&&o.fid===w.fid)o.p.value=[o.p.min];}
      p.value=[ctl.checked?p.max:p.min];runCb(w);};}
  else if(s==='edit'){const multi=(p.max-p.min)>1;el=ctl=document.createElement(multi?'textarea':'input');if(!multi)ctl.type='text';ctl.onchange=()=>{p.string=multi?ctl.value.split('\n'):[ctl.value];runCb(w);};}
  else if(s==='text'){el=document.createElement('span');w.sp=el;}
  else if(s==='slider'){el=ctl=document.createElement('input');ctl.type='range';ctl.oninput=()=>{p.value=[parseFloat(ctl.value)];runCb(w);};}
  else if(s==='listbox'||s==='popupmenu'){el=ctl=document.createElement('select');if(s==='listbox'){ctl.multiple=(p.max-p.min)>1;ctl.size=6;}
    ctl.onchange=()=>{const v=[];[].forEach.call(ctl.options||[],(o,i)=>{if(o.selected)v.push(i+1);});p.value=v.length?v:[1];runCb(w);};}
  else throw Error('uicontrol: style "'+s+'" is not supported (use '+STYLES.join(', ')+')');
  w.el=el;w.ctl=ctl;}
function sync(w){const p=w.p,s=p.style,el=w.el;if(!el)return;
  if(w.kind==='menu'){syncMenu(w);return;}
  const txt=p.string.join(p.style==='edit'?'\n':' ');
  if(s==='pushbutton')el.textContent=txt;else if(s==='text'||s==='checkbox'||s==='radiobutton')w.sp.textContent=txt;else if(s==='frame')w.lg.textContent=txt;
  else if(s==='edit')w.ctl.value=p.string.join('\n');
  else if(s==='slider'){const c=w.ctl;c.min=p.min;c.max=p.max;c.step=Math.max((p.max-p.min)*(p.sliderstep[0]||0.01),1e-12);c.value=p.value[0];}
  else if(s==='listbox'||s==='popupmenu'){let items=p.string.length===1&&p.string[0].indexOf('|')>=0?p.string[0].split('|'):p.string;const c=w.ctl;c.innerHTML='';
    items.forEach((t,i)=>{const o=document.createElement('option');o.textContent=t;o.value=String(i+1);o.selected=p.value.includes(i+1);c.appendChild(o);});}
  if(w.ctl&&(s==='checkbox'||s==='radiobutton'))w.ctl.checked=p.value[0]===p.max;
  const c=w.ctl||el;if(c.disabled!==undefined)c.disabled=p.enable==='off'||p.enable==='inactive';
  el.style.display=p.visible==='off'?'none':'';el.title=p.tooltipstring||'';
  if(p.backgroundcolor)el.style.background=css(p.backgroundcolor);if(p.foregroundcolor)el.style.color=css(p.foregroundcolor);
  if(p.fontsize)el.style.fontSize=p.fontsize+'px';
  if(s==='text'||s==='edit')el.style.textAlign=p.horizontalalignment;
  layoutAbs(w);}
function syncMenu(w){const p=w.p;w.lbl.textContent=(p.checked==='on'?'✓ ':'')+p.label;w.el.classList.toggle('dis',p.enable==='off');w.el.classList.toggle('sep',p.separator==='on');w.el.style.display=p.visible==='off'?'none':'';}
/* ---- creation ---- */
function parseArgs(a,fname){let i=0,parent=null,fid=null;
  if(a.length&&!isStr(a[0])){const h=a[0];if(isW(h)){parent=getW(h);fid=parent.fid;}else if(h.gh==='figure'){fid=h.id;}else if(h.d&&h.d.length===1){fid=Math.round(h.d[0]);}else throw Error(fname+': invalid parent handle');i=1;}
  if((a.length-i)%2)throw Error(fname+': properties must come in "name", value pairs');
  const kv=[];for(;i<a.length;i+=2){if(!isStr(a[i]))throw Error(fname+': property names must be strings');kv.push([a[i].str.toLowerCase(),a[i+1]]);}
  const pk=kv.find(q=>q[0]==='parent');if(pk){const h=pk[1];if(isW(h)){parent=getW(h);fid=parent.fid;}else if(h.gh==='figure')fid=h.id;}
  if(fid===null)fid=curFig();return{parent,fid,kv};}
function setProp(w,k,v){const p=w.p;k=k.toLowerCase();
  switch(k){
    case'string':{let l=toArr(v);if(!l.length&&v&&!isStr(v)&&v.d&&v.d.length&&!v.sm)l=v.d.map(String);p.string=l;break;}
    case'label':p.label=toS(v);break;
    case'value':p.value=nums(v);if(!p.value.length)p.value=[0];break;
    case'min':case'max':p[k]=v.d[0];break;
    case'sliderstep':p.sliderstep=nums(v);break;
    case'position':case'relief':{if(k==='position'){const q=nums(v);if(q.length<4)throw Error('Position must be [x y width height]');p.position=q;}break;}
    case'callback':case'userdata':p[k]=v;break;
    case'style':if(w.built&&toS(v).toLowerCase()!==p.style)throw Error('The Style property can only be set at creation');p.style=toS(v).toLowerCase();break;
    case'enable':case'visible':case'tooltipstring':case'tag':case'horizontalalignment':case'checked':case'separator':p[k]=toS(v).toLowerCase()===v.str&&k!=='tooltipstring'&&k!=='tag'?toS(v).toLowerCase():toS(v);if(k==='enable'||k==='visible'||k==='checked'||k==='separator'||k==='horizontalalignment')p[k]=toS(v).toLowerCase();break;
    case'backgroundcolor':case'foregroundcolor':p[k]=v;break;
    case'fontsize':p.fontsize=v.d[0];break;
    case'units':p.units=toS(v).toLowerCase();break;
    case'layout':case'layout_options':case'constraints':case'border':case'groupname':case'margins':case'scrollable':case'icon':case'tooltip':case'fractionalfont':p[k]=v;if(k==='tooltip')p.tooltipstring=toS(v);break;
    case'parent':case'fontname':case'fontweight':case'fontangle':case'listboxtop':case'verticalalignment':case'interruptible':case'busyaction':case'handlevisibility':case'keypressfcn':break;
    default:throw Error('set: unknown property "'+k+'" for a '+(w.kind==='menu'?'uimenu':'uicontrol')+' handle');}}
F.uicontrol=a=>{const{parent,fid,kv}=parseArgs(a,'uicontrol');const w={id:++NID,kind:'ui',fid,parent:parent?parent.id:null,p:defs('pushbutton'),kids:[]};
  kv.forEach(([k,v])=>{if(k==='style')w.p.style=toS(v).toLowerCase();});
  if(!STYLES.includes(w.p.style))throw Error('uicontrol: style "'+w.p.style+'" is not supported (use '+STYLES.join(', ')+')');
  Object.assign(w.p,defs(w.p.style));kv.forEach(([k,v])=>{if(k!=='style')setProp(w,k,v);});
  build(w);w.built=true;const g=win(fid);
  if(parent){if(parent.p.style!=='frame')throw Error('uicontrol: only a frame can be the parent of a uicontrol');parent.box.appendChild(w.el);parent.kids.push(w.id);}else g.body.appendChild(w.el);
  W.set(w.id,w);sync(w);return hv(w);};
F.uimenu=a=>{const{parent,fid,kv}=parseArgs(a,'uimenu');const w={id:++NID,kind:'menu',fid,parent:parent?parent.id:null,p:defs('menu'),kids:[]};
  kv.forEach(([k,v])=>setProp(w,k,v));if(!w.p.label)w.p.label=w.p.string.join(' ');
  const g=win(fid),el=document.createElement('div');el.className='nlmenu';const lbl=document.createElement('span');lbl.className='lbl';el.appendChild(lbl);const dd=document.createElement('div');dd.className='dd';el.appendChild(dd);
  w.el=el;w.lbl=lbl;w.dd=dd;w.built=true;
  lbl.onclick=e=>{e.stopPropagation();if(w.p.enable==='off')return;if(w.kids.length){const was=el.classList.contains('open');
      document.querySelectorAll('.nlgui .nlmenu.open').forEach(m=>{if(!m.contains||!m.contains(el)||m===el)m.classList.remove('open');});el.classList.toggle('open',!was);}
    else{document.querySelectorAll('.nlgui .nlmenu.open').forEach(m=>m.classList.remove('open'));runCb(w);}};
  if(parent&&parent.kind==='menu'){parent.dd.appendChild(el);parent.kids.push(w.id);parent.el.classList.add('has');}else g.menubar.appendChild(el);
  W.set(w.id,w);syncMenu(w);return hv(w);};
/* ---- get / set ---- */
function getWP(w,k){const p=w.p;k=k.toLowerCase();
  switch(k){case'string':return p.string.length===1?STR(p.string[0]):p.string.length?{ct:"cell",sm:true,r:p.string.length,c:1,items:p.string.map(STR),names:null,d:[NaN]}:STR('');
    case'label':return STR(p.label);case'value':return p.value.length===1?S(p.value[0]):M(1,p.value.length,p.value);
    case'min':return S(p.min);case'max':return S(p.max);case'sliderstep':return M(1,2,p.sliderstep);
    case'position':return p.position?M(1,4,p.position):M(0,0,[]);case'callback':return p.callback||STR('');case'userdata':return p.userdata||M(0,0,[]);
    case'units':return STR(p.units||'pixels');case'layout':case'layout_options':case'constraints':case'border':case'groupname':case'margins':case'scrollable':case'icon':return p[k]||STR(k==='layout'?'none':'');
    case'style':return STR(w.kind==='menu'?'menu':p.style);case'type':return STR(w.kind==='menu'?'uimenu':'uicontrol');
    case'enable':case'visible':case'tooltipstring':case'tag':case'horizontalalignment':case'checked':case'separator':return STR(p[k]);
    case'fontsize':return S(p.fontsize||10);case'backgroundcolor':case'foregroundcolor':return p[k]||M(0,0,[]);
    case'parent':return w.parent?hv(W.get(w.parent)):S(w.fid);case'children':return w.kids.length?M(1,w.kids.length,w.kids.map(i=>i)):M(0,0,[]);
    default:throw Error('get: unknown property "'+k+'" for a '+(w.kind==='menu'?'uimenu':'uicontrol')+' handle');}}
const PL=['style','string','value','min','max','position','callback','enable','visible','tag','userdata','tooltipstring'];
const g0=F.get;F.get=a=>{if(a.length&&isW(a[0])){const w=getW(a[0]);
    if(a.length===1){const lines=['Handle of type "'+(w.kind==='menu'?'uimenu':'uicontrol')+'" with properties:','======================================='];
      (w.kind==='menu'?['label','callback','enable','checked','separator','tag','visible']:PL).forEach(k=>{lines.push(k+' = '+dispStr(getWP(w,k)).replace(/\s+/g,' ').trim());});Hooks.emit(lines.join('\n')+'\n');return null;}
    if(!isStr(a[1]))throw Error('get: get(h, "property")');return getWP(w,a[1].str);}
  return g0(a);};
const s0=F.set;F.set=a=>{if(a.length&&isW(a[0])){const w=getW(a[0]);if((a.length-1)%2)throw Error('set: wrong number of input arguments');
    for(let i=1;i<a.length;i+=2){if(!isStr(a[i]))throw Error('set: property name must be a string');setProp(w,a[i].str,a[i+1]);}sync(w);return null;}
  return s0(a);};
/* dot access: h.String = "x" and v = h.Value */
const NAMEOK=/^[A-Za-z_]\w*$/;
F.__uig=a=>getWP(getW(a[0]),a[1].str);
const rs1=runStatement;runStatement=function(s,sup){const t=s.trim();let m;
  if((m=t.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)\s*=(?!=)\s*([\s\S]+)$/))&&scope.has(m[1])&&isW(scope.get(m[1]))){
    const rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');const w=getW(scope.get(m[1]));setProp(w,m[2],rhs);sync(w);return;}
  return rs1(s,sup);};
const ev2=evaluate;evaluate=function(s,c){
  if(s.indexOf('.')<0)return ev2(s,c);
  let o='',i=0,q=null,chg=false;
  while(i<s.length){const ch=s[i];
    if(q){o+=ch;if(ch===q){if(s[i+1]===q){o+=q;i+=2;continue;}q=null;}i++;continue;}
    if(ch==='"'||(ch==="'"&&!(i>0&&/[\w)\]'.]/.test(s[i-1])))){q=ch;o+=ch;i++;continue;}
    if(/[A-Za-z_]/.test(ch)&&!(i>0&&/[\w.%]/.test(s[i-1]))){const wd=s.slice(i).match(/^[A-Za-z_]\w*/)[0];
      const v=s[i+wd.length]==='.'?scope.get(wd):null;
      if(v&&isW(v)){const pm=s.slice(i+wd.length+1).match(/^[A-Za-z_]\w*/);if(pm&&s[i+wd.length+1+pm[0].length]!=='('){o+='__uig('+wd+',"'+pm[0]+'")';i+=wd.length+1+pm[0].length;chg=true;continue;}}
      o+=wd;i+=wd.length;continue;}
    o+=ch;i++;}
  return ev2(chg?o:s,c);};
/* ---- helpers ---- */
const dead=w=>{w.kids.slice().forEach(k=>{const c=W.get(k);if(c)dead(c);});if(w.el&&w.el.remove)w.el.remove();W.delete(w.id);
  if(w.parent){const pw=W.get(w.parent);if(pw)pw.kids=pw.kids.filter(k=>k!==w.id);}};
const d0=F.delete;F.delete=a=>{if(a.length&&isW(a[0])){const w=getW(a[0]);dead(w);return null;}return d0(a);};
const c0=F.close;F.close=a=>{const r=c0(a);
  const kill=fid=>{const g=GW.get(fid);if(!g)return;for(const w of [...W.values()])if(w.fid===fid)W.delete(w.id);if(g.root.remove)g.root.remove();GW.delete(fid);};
  if(a.length&&isStr(a[0])&&/^all$/i.test(a[0].str)){[...GW.keys()].forEach(kill);}
  else if(a.length&&a[0]&&a[0].gh==='figure')kill(a[0].id);else if(a.length&&a[0]&&!isStr(a[0])&&a[0].d&&a[0].d.length===1)kill(Math.round(a[0].d[0]));
  return r;};
F.findobj=a=>{let fid=null,i=0;if(a.length&&!isStr(a[0])){fid=a[0].gh==='figure'?a[0].id:null;i=1;}
  let pairs=[];if(a.length-i===1&&isStr(a[i]))pairs=[['tag',a[i]]];else for(;i+1<a.length;i+=2)pairs.push([a[i].str.toLowerCase(),a[i+1]]);
  const out=[];for(const w of W.values()){if(fid!==null&&w.fid!==fid)continue;
    if(pairs.every(([k,v])=>{try{const g=getWP(w,k);return isStr(v)&&isStr(g)?g.str===v.str:(g.d&&v.d&&g.d[0]===v.d[0]);}catch(e){return false;}}))out.push(w.id);}
  return out.length===1?hv(W.get(out[0])):out.length?M(1,out.length,out):M(0,0,[]);};
window.nlUI={W,GW,win,sync,setProp,hv,isW,getW,dead,defs,runText:t=>runCb({p:{callback:STR(t)},id:0})};
F.gcbo=a=>GCBO?hv(GCBO):M(0,0,[]);
F.uiwait=a=>null;F.uiresume=a=>null;
F.uitrigger=a=>{if(!a.length||!isW(a[0]))throw Error('uitrigger: usage uitrigger(h [, value])  – simulate a user action on a control and run its callback');
  const w=getW(a[0]);if(a.length>1){const v=a[1];if(isStr(v))w.p.string=[v.str];else w.p.value=nums(v);}sync(w);runCb(w);return null;};
F.isuicontrol=a=>BOOL(!!(a.length&&a[0]&&isW(a[0])));
/* handles print as numbers; show their kind in typeof */
const to0=F.typeof;F.typeof=a=>a.length&&a[0]&&a[0].uih!==undefined?STR('handle'):to0(a);
addHelp(String.raw`cat:GUI controls and menus (step 129)
uicontrol|h = uicontrol(f, "style","pushbutton", "string","Go", "callback","disp(1)", "position",[x y w h])|Creates a control in a floating GUI window. Styles: pushbutton, checkbox, radiobutton, edit, text, slider, listbox, popupmenu, frame. A callback is a string or a function handle.|f=figure(); b=uicontrol(f,"style","pushbutton","string","Hi","callback","disp(""hello"")")
uimenu|m = uimenu(f, "label","File") / uimenu(m, "label","Open", "callback","...")|Adds a menu to the GUI window of a figure, or a sub-item to a menu. Properties: label, callback, enable, checked, separator.|f=figure(); m=uimenu(f,"label","Tools"); uimenu(m,"label","Say hi","callback","disp(""hi"")")
set|set(h, "string","New", "enable","off")|Sets properties of a control or menu handle. h.String = "x" works too.|set(b,"string","Stop")
get|get(h, "value")|Reads a property of a control or menu. get(h) lists the main properties. v = h.Value works too.|b=uicontrol("style","edit","string","5","tag","e1"); get(b,"string")
findobj|h = findobj("tag","name")|Finds GUI controls by tag or by property/value pairs. Returns an empty matrix when nothing matches.|findobj("tag","ok")
gcbo|h = gcbo|Inside a callback, returns the handle of the control or menu that fired it.|b=uicontrol("style","pushbutton","string","Go","tag","go","callback","disp(get(gcbo,""tag""))"); uitrigger(b)
uitrigger|uitrigger(h [, value])|Simulates a user action: optionally sets the value (or string) and runs the callback. Handy for testing a GUI from a script.|sl=uicontrol("style","slider","min",0,"max",1,"callback","disp(get(gcbo,""value""))"); uitrigger(sl,0.5)
isuicontrol|isuicontrol(h)|True if h is a live uicontrol/uimenu handle.|b=uicontrol("style","edit","string","5","tag","e1"); isuicontrol(b)`);
addDemo('demo_step129_gui.sce',String.raw`// Step 129: GUI with uicontrol and uimenu
f = figure("figure_name","Converter");
uicontrol(f,"style","text","string","Celsius:","position",[10 120 70 22]);
e = uicontrol(f,"style","edit","string","25","position",[85 120 80 24],"tag","c");
r = uicontrol(f,"style","text","string","","position",[10 40 220 22],"tag","res");
function convert()
  c = evstr(get(findobj("tag","c"),"string"));
  set(findobj("tag","res"),"string",msprintf("%g C = %g F",c,c*9/5+32));
endfunction
uicontrol(f,"style","pushbutton","string","Convert","position",[10 80 100 28],"callback","convert()");
s = uicontrol(f,"style","slider","min",-40,"max",100,"value",25,"position",[120 82 120 22],"callback","set(findobj(""tag"",""c""),""string"",string(round(get(gcbo,""value""))));convert()");
m = uimenu(f,"label","File"); uimenu(m,"label","Reset","callback","set(findobj(""tag"",""c""),""string"",""25"");convert()");
uimenu(m,"label","About","separator","on","callback","messagebox(""NumLab Gamma GUI demo"")");
convert();
`);
addNews('Step 129 – GUI functions','uicontrol (pushbutton, checkbox, radiobutton, edit, text, slider, listbox, popupmenu, frame) and uimenu in floating GUI windows; set/get, h.String = ... dot access, findobj, gcbo, uitrigger, delete, close(f).');
})();
