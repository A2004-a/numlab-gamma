/* ===== Step 95 (plan step 3/20): graphics handles – multi-figure scf/figure/close, gca/gcf/gce, get/set, a.title.text=..., a.children(1).thickness=..., plot2d(style=,leg=,rect=,logflag=), named arguments f(x,name=value) ===== */
function kwArgs(id,args,isUser){
  const has=x=>x&&x.kwName!==undefined;
  if(!args.some(has)){if(id!=='__ix')args.forEach(x=>{if(x==='all')throw Error('invalid argument ":"');});return args.slice();}
  const pos=[],kws=[];args.forEach(x=>{if(has(x))kws.push(x);else{if(x==='all')throw Error('invalid argument ":"');pos.push(x);}});
  /* a positional argument after a named one that sits in its own place simply continues: f(1, b = 2, 3) */
  if(isUser&&args.some((x,i)=>has(x)&&i+1<args.length&&!has(args[i+1]))){const f=funcs.get(id);if(args.every((x,i)=>!has(x)||f.params.indexOf(x.kwName)===i))return args.map(x=>has(x)?x.kwVal:x);}
  if(isUser){const f=funcs.get(id),out=pos.slice();
    kws.forEach(k=>{const j=f.params.indexOf(k.kwName);if(j<0)throw Error('Wrong named argument: '+k.kwName+' (function '+id+')');
      if(j<pos.length)throw Error('Argument '+k.kwName+' given twice in call to '+id);out[j]=k.kwVal;});return out;}
  const out=pos.slice();kws.forEach(k=>{const s=STR(k.kwName);s.kw=true;out.push(s,k.kwVal);});return out;}
(function(){
const isC=v=>!!v&&v.ct!==undefined;
const isH=v=>isC(v)&&v.gh!==undefined;
const COLS=['#000000','#0000ff','#00a000','#00c8ff','#ff0000','#ff00ff','#e0a000','#ffffff'];
const NAMES={black:1,blue:2,green:3,cyan:4,red:5,magenta:6,yellow:7,brown:7,white:8};
const colIdx=i=>(i>32&&!window.nlCmSet&&window.nlXCol&&nlXCol[i-33])||COLS[i-1]||PALETTE[(i-9+PALETTE.length*8)%PALETTE.length];
const colOf=v=>{
  if(isStr(v)){const s=v.str.toLowerCase();if(NAMES[s]&&s!=='brown')return COLS[NAMES[s]-1];{const h=window.nlColorName&&s.length>1?nlColorName(s):null;if(h)return h;}if(/^#[0-9a-f]{6}$/.test(s))return s;
    const m=parseStyle(s);if(m.color)return m.color;throw Error('Unknown color: '+v.str);}
  if(v.d.length>=3&&!isStr(v)){const q=v.d.slice(0,3).map(x=>Math.max(0,Math.min(255,Math.round(x<=1&&v.d.every(y=>y<=1)?x*255:x))));return '#'+q.map(x=>x.toString(16).padStart(2,'0')).join('');}
  return colIdx(v.d[0]);};
const hexIdx=h=>{const k=COLS.indexOf(h);if(k>=0)return k+1;const j=window.nlXCol?nlXCol.indexOf(h):-1;return j>=0?33+j:null;};
// ---------- multi-figure state ----------
const FIGS=new Map();let curId=0,opened=false;
const snap=()=>({rows:fig.rows,cols:fig.cols,cur:fig.cur,axs:fig.axs,sup:fig.sup,name:fig.name||''});
const load=s=>{fig.rows=s.rows;fig.cols=s.cols;fig.cur=s.cur;fig.axs=s.axs;fig.sup=s.sup;fig.name=s.name;};
const blankFig=()=>({rows:1,cols:1,cur:0,axs:[],sup:undefined,name:''});
const hasContent=()=>fig.axs.some(x=>x&&(x.series.length||x.image||x.title||x.texts&&x.texts.length||x.is3d));
const touch=()=>{if(!opened&&hasContent())opened=true;if(opened)FIGS.set(curId,snap());};
const select=n=>{
  touch();
  if(n===curId){opened=true;FIGS.set(curId,snap());return;}
  const t=FIGS.get(n)||blankFig();load(t);opened=true;curId=n;FIGS.set(n,snap());};
const sync=touch;
const figIds=()=>{touch();return [...FIGS.keys()].sort((a,b)=>a-b);};
const closeFig=n=>{
  touch();
  if(n!==curId){FIGS.delete(n);return;}
  FIGS.delete(n);
  const ids=[...FIGS.keys()].sort((a,b)=>a-b);
  if(ids.length){curId=ids[ids.length-1];load(FIGS.get(curId));}else{opened=false;curId=0;load(blankFig());}};
// ---------- handles ----------
const mkH=(kind,o)=>Object.assign({ct:'struct',items:[],names:[],r:1,c:1,d:[NaN],gh:kind,extra:{}},o);
const figH=id=>mkH('figure',{id:id});
const axH=ax=>mkH('axes',{ax:ax});
const labH=(ax,w)=>mkH('label',{ax:ax,which:w,extra:{}});
const polyH=(ax,sr)=>mkH('poly',{ax:ax,sr:sr});
window.nlFigs={ids:()=>figIds(),of:n=>{touch();return n===curId?snap():FIGS.get(n);},cur:()=>curId,sel:n=>select(n),names:typeName0=>Object.assign(typeName,typeName0),P:p=>Object.assign(PROPS,p),getP:(h,k)=>getP(h,k),setP:(h,k,v)=>setP(h,k,v)};
const lst=items=>({ct:'list',items:items,names:null,r:1,c:1,d:[NaN]});
const curAx=()=>{if(!fig.axs[fig.cur])fig.axs[fig.cur]=blankAx();return fig.axs[fig.cur];};
const typeName={figure:'Figure',axes:'Axes',label:'Label',poly:'Polyline',entity3:'Entity3D'};
const mat=(r,c,d)=>M(r,c,d);
const boundsOf=ax=>{let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;ax.series.forEach(s=>{s.x.forEach(v=>{if(isFinite(v)){x0=Math.min(x0,v);x1=Math.max(x1,v);}});s.y.forEach(v=>{if(isFinite(v)){y0=Math.min(y0,v);y1=Math.max(y1,v);}});});
  if(!isFinite(x0)){x0=0;x1=1;y0=0;y1=1;}return [x0,y0,x1,y1];};
const lineStyleCode={'-':1,'--':2,':':3,'-.':4};
const lineStyleOf=['-','--',':','-.'];
function getP(h,k){
  const key=k.toLowerCase();if(window.nlEnt){const r=nlEnt.get(h,key);if(r!==undefined)return r;}
  if(h.gh==='figure'){
    if(key==='figure_id')return S(h.id);
    if(key==='figure_name')return STR((FIGS.get(h.id)||snap()).name||'');
    if(key==='children'){const f=h.id===curId?snap():(FIGS.get(h.id)||blankFig());return lst(f.axs.filter(Boolean).map(axH));}
    if(key==='color_map'&&window.NLCM)return NLCM.get();
    if(key==='type')return STR('Figure');
    if(key==='visible')return STR('on');
  }
  if(h.gh==='axes'){const ax=h.ax;
    if(window.NL3H){const r3=NL3H.aget(ax,key,{mat:mat,STR:STR,S:S});if(r3)return r3;}
    if(key==='title')return labH(ax,'title');if(key==='x_label')return labH(ax,'xlabel');
    if(key==='y_label')return labH(ax,'ylabel');if(key==='z_label')return labH(ax,'zlabel');
    if(key==='grid')return mat(1,2,ax.grid?[1,1]:[-1,-1]);
    if(key==='log_flags')return STR((ax.logx?'l':'n')+(ax.logy?'l':'n')+'n');
    if(key==='data_bounds'){const b=ax.xl&&ax.yl?[ax.xl[0],ax.yl[0],ax.xl[1],ax.yl[1]]:boundsOf(ax);return mat(2,2,[b[0],b[1],b[2],b[3]]);}
    if(key==='isoview')return STR(ax.equal?'on':'off');
    if(key==='view')return STR(ax.is3d?'3d':'2d');
    if(key==='children'){if(ax.is3d&&ax.sc3&&ax.sc3.length)return lst(ax.sc3.slice().reverse().map(p=>mkH('entity3',{ax:ax,p:p})));return lst(ax.series.slice().reverse().map(sr=>polyH(ax,sr)));}
    if(key==='type')return STR('Axes');
    if(key==='parent')return figH(curId);
    if(key==='visible')return STR('on');
  }
  if(h.gh==='label'){const ax=h.ax;
    if(key==='text')return STR(ax[h.which]||'');
    if(key==='type')return STR('Label');
    if(key==='visible')return STR(ax[h.which]?'on':'off');
  }
  if(h.gh==='poly'){const sr=h.sr,st=sr.style||(sr.style={});
    if(key==='data'){const n=sr.x.length,d=[];for(let i=0;i<n;i++){d.push(sr.x[i],sr.y[i]);}return mat(n,2,d);}
    if(key==='thickness')return S(sr.lw||1);
    if(key==='foreground'){const c=st.color||PALETTE[h.ax.series.indexOf(sr)%PALETTE.length];return S(hexIdx(c)||1);}
    if(key==='line_style')return S(lineStyleCode[st.line]||(st.line===null?1:1));
    if(key==='mark_style'||key==='marker')return STR(st.marker||'');
    if(key==='mark_mode')return STR(st.marker?'on':'off');
    if(key==='visible')return STR(sr.hidden?'off':'on');
    if(key==='type')return STR('Polyline');
    if(key==='parent')return axH(h.ax);
  }
  if(h.gh==='entity3'&&window.NL3H){const r3=NL3H.eget(h.ax,h.p,key,{mat:mat,STR:STR,S:S});if(r3)return r3;if(key==='parent')return axH(h.ax);}
  if(h.extra&&k in h.extra)return h.extra[k];if(window.nlEnt){const r=nlEnt.def(h,key);if(r!==undefined)return r;}
  throw Error('get: Unknown property '+k+' for a '+typeName[h.gh]+' handle.');
}
const bool=v=>isStr(v)?/^(on|true|t|1)$/i.test(v.str):!!v.d[0];
function setP(h,k,v){
  const key=k.toLowerCase();if(window.nlEnt&&nlEnt.set(h,key,v)){Hooks.fig();return;}
  if(h.gh==='figure'){
    if(key==='color_map'&&window.NLCM){NLCM.set(v);Hooks.fig();return;}
    if(key==='figure_name'){const f=h.id===curId?null:FIGS.get(h.id);if(f)f.name=toS(v);else{fig.name=toS(v);sync();}Hooks.fig();return;}
  }else if(h.gh==='axes'){const ax=h.ax;
    if(window.NL3H&&NL3H.aset(ax,key,v,{bool:bool,toS:toS,isStr:isStr}))return;
    if(key==='grid'){ax.grid=v.d.some(x=>x>=0);Hooks.fig();return;}
    if(key==='log_flags'){const s=toS(v);ax.logx=s[0]==='l';ax.logy=s[1]==='l';Hooks.fig();return;}
    if(key==='data_bounds'){if(v.d.length<4)throw Error('set: data_bounds must be a 2x2 matrix');
      ax.xl=[v.d[0],v.d[2]];ax.yl=[v.d[1],v.d[3]];ax.view=null;Hooks.fig();return;}
    if(key==='isoview'){ax.equal=bool(v);Hooks.fig();return;}
    if(key==='children'){throw Error('set: children cannot be assigned');}
    if(key==='title'||key==='x_label'||key==='y_label'||key==='z_label'){ax[{title:'title',x_label:'xlabel',y_label:'ylabel',z_label:'zlabel'}[key]]=isStr(v)?v.str:'';Hooks.fig();return;}
  }else if(h.gh==='entity3'){
    if(window.NL3H&&NL3H.eset(h.ax,h.p,key,v,{bool:bool,toS:toS,isStr:isStr,colOf:colOf}))return;
  }else if(h.gh==='label'){
    if(key==='text'){h.ax[h.which]=Array.isArray(v.items)&&v.sm?v.items.map(x=>x.str).join(' '):toS(v);Hooks.fig();return;}
  }else if(h.gh==='poly'){const sr=h.sr,st=sr.style||(sr.style={});
    if(key==='data'){if(v.c<2)throw Error('set: data must have 2 columns');const x=[],y=[];for(let i=0;i<v.r;i++){x.push(v.d[i*v.c]);y.push(v.d[i*v.c+1]);}sr.x=x;sr.y=y;Hooks.fig();return;}
    if(key==='thickness'){sr.lw=Math.max(0.5,v.d[0]);Hooks.fig();return;}
    if(key==='foreground'||key==='color'){st.color=colOf(v);Hooks.fig();return;}
    if(key==='line_style'){const c=isStr(v)?v.str:lineStyleOf[(v.d[0]|0)-1];st.line=c||'-';Hooks.fig();return;}
    if(key==='mark_style'||key==='marker'){st.marker=isStr(v)?(v.str||null):['.','+','x','*','o','o','o','o','o','o'][Math.max(0,(v.d[0]|0))%10]||'o';Hooks.fig();return;}
    if(key==='mark_mode'){if(!bool(v))st.marker=null;else if(!st.marker)st.marker='o';Hooks.fig();return;}
    if(key==='visible'){sr.hidden=!bool(v);Hooks.fig();return;}
  }
  h.extra[k]=v;if(window.nlEnt)nlEnt.st(h)[key]=v; // cosmetic properties are accepted and remembered
}
const PROPS={entity3:['type','color_mode','thickness','surface_mode','line_mode','foreground','visible'],figure:['figure_id','figure_name','color_map','children'],axes:['title','x_label','y_label','z_label','grid','log_flags','data_bounds','rotation_angles','box','isoview','children'],label:['text'],poly:['data','thickness','foreground','line_style','mark_style','mark_mode','visible']};
const showH=(h,nm)=>{
  const lines=['Handle of type "'+typeName[h.gh]+'" with properties:','==========================================='];
  PROPS[h.gh].forEach(k=>{let v;try{v=getP(h,k);}catch(e){return;}
    let t;if(isH(v))t='"'+typeName[v.gh]+'"';else if(isC(v)&&v.ct==='list')t=v.items.map(x=>'"'+typeName[x.gh]+'"').join(' ')||'[]';else t=dispStr(v).replace(/\s+/g,' ').trim();
    lines.push(k+' = '+t);});
  return (nm?' '+nm+'  =\n\n':'')+lines.join('\n')+'\n';};
const ds0=dispStr;dispStr=function(v){return isH(v)?showH(v,'').replace(/\n$/,''):ds0(v);};
const fv0=fmtVal;fmtVal=function(n,v){return isH(v)?showH(v,n):fv0(n,v);};
const vv0=varVal;varVal=function(v){return isH(v)?'<handle: '+typeName[v.gh]+'>':vv0(v);};
const vt0=varType;varType=function(v){return isH(v)?'handle':vt0(v);};
['typeof','type'].forEach(n=>{const o=F[n];F[n]=a=>isH(a[0])?(n==='type'?S(9):STR('handle')):o(a);});
['size','length','isempty'].forEach(n=>{const o=F[n];F[n]=a=>isH(a[0])?(n==='isempty'?BOOL(0):S(1)):o(a);});
// ---------- path access: a.title.text, a.children(1).thickness ----------
function walk(root,path){
  let v=root;
  for(let i=0;i<path.length;i++){const p=path[i];
    if(p.p!==undefined){if(window.nlEnt&&nlEnt.many(v)){v=nlEnt.getAll(v,p.p);continue;}if(!isH(v)){if(v&&v.items&&v.ct){v=F.__gf([v,STR(p.p)]);continue;}throw Error('Invalid index or field: '+p.p);}v=getP(v,p.p);}
    else{v=indexM(v,p.ix.map(q=>q&&q.dol?evaluate(q.dol.replace(/\$/g,String(v.hv||v.ct==='list'?v.items.length:1))):q));}
  }return v;}
const parsePath=txt=>{ // ".children(1).thickness" -> [{p:'children'},{ix:[S(1)]},{p:'thickness'}]
  const out=[];let i=0;
  while(i<txt.length){
    if(txt[i]==='.'){const m=txt.slice(i+1).match(/^[A-Za-z_]\w*/);if(!m)throw Error('syntax error in handle path');out.push({p:m[0]});i+=1+m[0].length;}
    else if(txt[i]==='('){let d=0,j=i;for(;j<txt.length;j++){if(txt[j]==='(')d++;else if(txt[j]===')'){d--;if(!d)break;}}
      const inner=txt.slice(i+1,j);out.push({ix:inner.split(',').map(x=>x.trim()===':'?'all':/\$/.test(x)?{dol:x}:evaluate(x.trim()))});i=j+1;}
    else throw Error('syntax error in handle path');}
  return out;};
F.__hg=a=>{const root=a[0],txt=a[1].str;return walk(root,parsePath(txt));};
const dotAfter=(s,i)=>{let d=0;for(;i<s.length;i++){if(s[i]==='(')d++;else if(s[i]===')'&&!--d)return s[i+1]==='.'&&/[A-Za-z_]/.test(s[i+2]||'');}return false;};
const ev1=evaluate;evaluate=function(s,c){
  if(s.indexOf('.')<0)return ev1(s,c);
  let o='',i=0,q=null,chg=false;
  while(i<s.length){const ch=s[i];
    if(q){o+=ch;if(ch===q){if(s[i+1]===q){o+=q;i+=2;continue;}q=null;}i++;continue;}
    if(ch==='"'||(ch==="'"&&!(i>0&&/[\w)\]'.]/.test(s[i-1])))){q=ch;o+=ch;i++;continue;}
    if(/[A-Za-z_]/.test(ch)&&!(i>0&&/[\w.%]/.test(s[i-1]))){
      const w=s.slice(i).match(/^[A-Za-z_]\w*/)[0];
      const fnRoot=/^(gce|gca|gcf|gda)$/.test(w)&&!scope.has(w)&&s.startsWith('().',i+w.length);
      const rv=scope.get(w),me=window.nlEnt&&nlEnt.many(rv);if(((isH(rv)||me)&&(s[i+w.length]==='.'||(s[i+w.length]==='('&&dotAfter(s,i+w.length))))||fnRoot){
        const st=i+w.length+(fnRoot?2:0);let j=st,d=0;
        for(;j<s.length;j++){const c2=s[j];if(c2==='(')d++;else if(c2===')'){if(d===0)break;d--;}
          else if(d===0&&!(/[\w.]/.test(c2)))break;}
        o+='__hg('+(fnRoot?w+'()':w)+',"'+s.slice(st,j).replace(/"/g,'""')+'")';i=j;chg=true;continue;}
      o+=w;i+=w.length;continue;}
    o+=ch;i++;}
  return ev1(chg?o:s,c);};
const rs0=runStatement;nlFigs.asg=t=>{let m;
  if((m=t.match(/^([A-Za-z_]\w*)((?:\([^()]*\))?(?:\.[A-Za-z_]\w*(?:\([^()]*\))?)+)\s*=(?!=)\s*([\s\S]+)$/))&&(isH(scope.get(m[1]))||window.nlEnt&&nlEnt.many(scope.get(m[1])))||
     ((m=t.match(/^(gce|gca|gcf|gda)\(\)((?:\.[A-Za-z_]\w*(?:\([^()]*\))?)+)\s*=(?!=)\s*([\s\S]+)$/))&&!scope.has(m[1]))){
    const rhs=evaluate(m[3]);if(rhs===null)throw Error('Expression has no value');
    const path=parsePath(m[2]);let last=path.pop();
    if(last&&last.ix&&path.length&&window.nlEnt){const pr=path.pop(),rv0=scope.has(m[1])?scope.get(m[1]):F[m[1]]([]),tg=path.length?walk(rv0,path):rv0;nlEnt.part(tg,pr.p,last.ix,rhs);return true;}
    if(!last||last.p===undefined)throw Error('Invalid assignment to a graphics handle');
    const rootV=scope.has(m[1])?scope.get(m[1]):F[m[1]]([]);
    const tgt=path.length?walk(rootV,path):rootV;
    if(window.nlEnt&&nlEnt.many(tgt)){tgt.items.forEach(q=>setP(q,last.p,rhs));return true;}
    if(!isH(tgt)&&path.length&&tgt&&tgt.ct&&tgt.items){const pq=path[path.length-1],own=path.length>1?walk(rootV,path.slice(0,-1)):rootV;scope.set('__nl_tk',tgt);scope.set('__nl_rh',rhs);try{runStatement('__nl_tk.'+last.p+' = __nl_rh',true);setP(own,pq.p,scope.get('__nl_tk'));}finally{scope.delete('__nl_tk');scope.delete('__nl_rh');}return true;}
    if(!isH(tgt))throw Error('Invalid graphics handle');
    setP(tgt,last.p,rhs);return true;}
  return false;};
runStatement=function(s,sup){if(nlFigs.asg(s.trim()))return;
  return rs0(s,sup);};
// ---------- functions ----------
F.scf=a=>{const n=a.length?Math.round(a[0].d[0]):curId;select(n);Hooks.fig();return figH(n);};
F.figure=a=>{const kv=a.filter(x=>isStr(x));const nums=a.filter(x=>!isStr(x));
  let n=nums.length?Math.round(nums[0].d[0]):(()=>{const ids=figIds();let k=0;while(ids.includes(k))k++;return k;})();
  select(n);for(let i=0;i+1<a.length;i++)if(isStr(a[i])&&/^(name|figure_name)$/i.test(a[i].str)&&isStr(a[i+1])){fig.name=a[i+1].str;sync();}
  Hooks.fig();return figH(n);};
F.gcf=()=>{select(curId);return figH(curId);};
F.gca=()=>axH(curAx());
F.gce=()=>{const ax=curAx();if(ax.is3d&&ax.sc3&&ax.sc3.length)return mkH('entity3',{ax:ax,p:ax.sc3[ax.sc3.length-1]});if(!ax.series.length)throw Error('gce: no graphic entity: plot something first.');return polyH(ax,ax.series[ax.series.length-1]);};
F.gda=()=>axH(curAx());
F.drawnow=()=>{Hooks.fig();return null;};
F.winsid=()=>{const ids=figIds();return ids.length?M(1,ids.length,ids):M(0,0,[]);};
F.close=a=>{
  if(!a.length){closeFig(curId);}
  else if(isStr(a[0])&&a[0].str==='all'){figIds().forEach(closeFig);}
  else if(isH(a[0]))closeFig(a[0].id);
  else a[0].d.forEach(n=>closeFig(Math.round(n)));
  Hooks.fig();return null;};
F.xdel=F.close;
const clf0=F.clf;F.clf=a=>{
  if(a.length&&!isStr(a[0])){const n=Math.round(isH(a[0])?a[0].id:a[0].d[0]);const was=curId;select(n);clf0([]);sync();if(was!==n)select(was);return null;}
  const r=clf0([]);fig.name='';sync();return r;};
F.delete=a=>{const h=a.length?a[0]:F.gce([]);
  if(!isH(h))throw Error('delete: handle expected');
  if(h.gh==='poly'){const k=h.ax.series.indexOf(h.sr);if(k>=0)h.ax.series.splice(k,1);}
  else if(h.gh==='axes'){h.ax.series=[];h.ax.title='';h.ax.xlabel='';h.ax.ylabel='';h.ax.texts=[];h.ax.legend=null;h.ax.image=null;}
  else if(h.gh==='figure')closeFig(h.id);
  Hooks.fig();return null;};
F.get=a=>{
  if(a.length===1&&isStr(a[0])){const k=a[0].str;if(k==='current_figure')return F.gcf([]);if(k==='current_axes'||k==='current_entity')return k==='current_axes'?F.gca([]):F.gce([]);
    throw Error('get: Unknown root property '+k);}
  if(a.length<2||!isH(a[0])||!isStr(a[1]))throw Error('get: get(h, "property")');
  return getP(a[0],a[1].str);};
F.set=a=>{
  if(!a.length||!isH(a[0])){if(a.length>=2&&isStr(a[0])){ // set("current_figure", n) etc.
    if(a[0].str==='current_figure'){select(isH(a[1])?a[1].id:Math.round(a[1].d[0]));Hooks.fig();return null;}return null;}
    throw Error('set: set(h, "property", value)');}
  if((a.length-1)%2)throw Error('set: wrong number of input arguments');
  for(let i=1;i<a.length;i+=2){if(!isStr(a[i]))throw Error('set: property name must be a string');setP(a[0],a[i].str,a[i+1]);}
  return null;};
F.isvalid=a=>BOOL(isH(a[0]));
F.xtitle=a=>{const ax=curAx();if(a[0])ax.title=toS(a[0]);if(a[1])ax.xlabel=toS(a[1]);if(a[2])ax.ylabel=toS(a[2]);Hooks.fig();return null;};
F.color=a=>{if(a.length===3&&!isStr(a[0])){return S(hexIdx(colOf(M(1,3,a.map(x=>x.d[0])))) ||8+1);}
  if(!isStr(a[0]))return a[0];const s=a[0].str.toLowerCase();if(NAMES[s])return S(NAMES[s]);throw Error('color: unknown color name "'+a[0].str+'"');};
// ---------- key=value / Name,Value property handling for plotting ----------
const MKEYS=/^(linewidth|color|marker|linestyle|displayname|markersize|thickness|foreground)$/i;
const splitKW=a=>{const pos=[],kw={};
  for(let i=0;i<a.length;i++){const x=a[i];
    if(isStr(x)&&(x.kw||(MKEYS.test(x.str)&&i>0&&a[i+1]!==undefined))&&a[i+1]!==undefined){kw[x.str.toLowerCase()]=a[i+1];i++;}
    else pos.push(x);}
  return {pos:pos,kw:kw};};
const applyKW=(ax,from,kw)=>{
  for(let i=from;i<ax.series.length;i++){const sr=ax.series[i];sr.style=sr.style||{};
    Object.keys(kw).forEach(k=>{const v=kw[k];
      if(k==='linewidth'||k==='thickness')sr.lw=Math.max(0.5,v.d[0]);
      else if(k==='color'||k==='foreground')sr.style.color=colOf(v);
      else if(k==='marker')sr.style.marker=isStr(v)?(v.str==='none'?null:v.str):'o';
      else if(k==='linestyle'){const q=toS(v);sr.style.line=q==='none'?null:q;}
      else if(k==='displayname'){ax.legend=(ax.legend||[]);ax.legend[i]=toS(v);}
      else if(k==='style'||k==='leg'||k==='rect'||k==='logflag'||k==='markersize'){}
      else throw Error('Unknown named argument: '+k);});}};
['plot','semilogx','semilogy','loglog','bar','scatter'].forEach(n=>{const o=F[n];if(!o)return;
  F[n]=a=>{const {pos,kw}=splitKW(a);if(!Object.keys(kw).length)return o(a);
    const ax=curAx(),from=ax.series.length;const r=o(pos);applyKW(curAx(),from,kw);Hooks.fig();return r;};});
// ---------- plot2d ----------
const MARK=['.','+','x','*','o','o','o','o'];
F.plot2d=a=>{
  const {pos,kw}=splitKW(a);let logflag=kw.logflag?toS(kw.logflag):null;
  if(pos.length&&isStr(pos[0])&&/^[gnl]{2}$/.test(pos[0].str)){logflag=pos.shift().str;}
  const nums=pos.filter(v=>!isStr(v));
  if(!nums.length)throw Error('plot2d: wrong number of input arguments');
  let x,y;
  if(nums.length===1){y=nums[0];x=null;}else{x=nums[0];y=nums[1];}
  const styleV=kw.style!==undefined?kw.style:(nums.length>=3?nums[2]:null);
  const strs=pos.filter(isStr);
  const legV=kw.leg!==undefined?kw.leg:(strs.length>=2?strs[1]:null);
  const rectV=kw.rect!==undefined?kw.rect:(nums.length>=4?nums[3]:null);
  const ax=curAx(),from=ax.series.length;
  const n=Math.max(y.r,y.c)===y.d.length&&(y.r===1||y.c===1)?y.d.length:null;
  const cols=[];
  if(y.r===1||y.c===1){cols.push(y.d.slice());if(!x)x=M(1,y.d.length,y.d.map((_,i)=>i+1));}
  else{ // matrix: one curve per column
    for(let j=0;j<y.c;j++)cols.push(Array.from({length:y.r},(_,i)=>y.d[i*y.c+j]));
    if(!x)x=M(y.r,1,Array.from({length:y.r},(_,i)=>i+1));}
  const xcols=[];
  if(x.r===1||x.c===1)cols.forEach(()=>xcols.push(x.d.slice()));
  else for(let j=0;j<x.c;j++)xcols.push(Array.from({length:x.r},(_,i)=>x.d[i*x.c+j]));
  cols.forEach((yc,j)=>{const xc=xcols[Math.min(j,xcols.length-1)];
    if(xc.length!==yc.length)throw Error('plot2d: x and y must have the same number of rows');
    let st={color:null,marker:null,line:'-'};
    if(styleV&&!isStr(styleV)){const sv=styleV.d[Math.min(j,styleV.d.length-1)];
      if(sv>0)st.color=colIdx(sv);else if(sv<0){st.marker=MARK[Math.min(MARK.length-1,-sv-1)]||'o';st.line=null;st.color=colIdx(-sv);}}
    ax.series.push({x:xc,y:yc,style:st,kind:'line'});});
  if(legV){ax.legend=toS(legV).split('@');}
  if(rectV&&rectV.d.length>=4){ax.xl=[rectV.d[0],rectV.d[2]];ax.yl=[rectV.d[1],rectV.d[3]];ax.view=null;}
  if(logflag){ax.logx=logflag[0]==='l';ax.logy=logflag[1]==='l';}
  Hooks.fig();return null;};
F.plot2d2=a=>{ // staircase curve
  const r=F.plot2d(a);const ax=curAx();const sr=ax.series[ax.series.length-1];
  const X=[],Y=[];for(let i=0;i<sr.x.length;i++){X.push(sr.x[i]);Y.push(sr.y[i]);if(i+1<sr.x.length){X.push(sr.x[i+1]);Y.push(sr.y[i]);}}
  sr.x=X;sr.y=Y;Hooks.fig();return r;};
// ---------- figure selector in the graphic window header ----------
(function(){
  const head=document.getElementById('gfxHead');if(!head)return;
  const sel=document.createElement('select');sel.id='figSel';sel.title='Figure';sel.style.cssText='margin-left:8px;font-size:11px;max-width:110px;display:none';
  head.insertBefore(sel,head.querySelector('button'));
  const title=head.querySelector('span');
  const refresh=()=>{const ids=figIds();const cur=curId;
    if(title)title.textContent='Graphic window number '+cur+(fig.name?' – '+fig.name:'');
    sel.style.display=ids.length>1?'':'none';
    sel.innerHTML=ids.map(i=>'<option value="'+i+'"'+(i===cur?' selected':'')+'>Figure '+i+'</option>').join('');};
  sel.addEventListener('change',()=>{select(parseInt(sel.value,10));refresh();drawFig();});
  const hf=Hooks.fig;Hooks.fig=()=>{sync();refresh();hf();};
})();
['gca','gcf','gce','gda','scf','figure','close','get','set','plot2d','plot2d2','delete','xtitle','color','winsid','clf','isvalid','xdel','drawnow'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Graphics handles (step 95)
scf|scf(n)|Select figure n (creating it if needed) and return its handle. The graphic window header gets a selector when several figures exist.|scf(2); plot(1:3)
figure|figure(n)|Same as scf; figure() opens the next free figure number.|figure(1)
gcf|gcf()|Handle of the current figure (gcf().figure_id is its number).|gcf().figure_id
gca|gca()|Handle of the current axes. Properties: title, x_label, y_label, grid, log_flags, data_bounds, isoview, children. Example: a=gca(); a.title.text="Hello".|a=gca(); a.grid=[1 1]
gce|gce()|Handle of the last created graphic entity (polyline). Properties: data, thickness, foreground, line_style, mark_style, mark_mode, visible.|plot(1:3); gce().thickness=3
get|get(h,"prop")|Read a property of a graphics handle.|get(gca(),"log_flags")
set|set(h,"prop",value,...)|Set properties of a graphics handle.|set(gce(),"thickness",3)
delete|delete(h)|Delete a graphic entity (polyline, axes or figure). delete() removes the last entity.|plot(1:5); delete(gce())
close|close(n)|Close figure n; close() closes the current one, close("all") all of them.|close(2)
winsid|winsid()|Row vector of the open figure numbers.|winsid()
plot2d|plot2d(x,y,style,strf,leg,rect) / plot2d(x,y,style=2,leg="a@b",rect=[0 0 1 1],logflag="ln")|Scilab 2D plot: columns of y are separate curves; style>0 colour index, style<0 marker; leg uses @ between names.|plot2d(1:5,[1:5;5:-1:1]',[2 5],leg="up@down")
xtitle|xtitle(title,xlabel,ylabel)|Set the title and axis labels in one call.|xtitle("t","x","y")
color|color("red")|Scilab colour index of a named colour.|color("red")
`);
[['plot(1:3); a=gca(); a.title.text="Hi"; disp(a.title.text)','Hi'],
 ['plot(1:3); a=gca(); a.x_label.text="time"; disp(a.x_label.text)','time'],
 ['plot(1:3,[2 4 6]); disp(gce().data(2,2))','4'],
 ['plot(1:3); a=gca(); a.children(1).thickness=4; disp(a.children(1).thickness)','4'],
 ['plot(1:3); e=gce(); e.thickness=3; disp(e.thickness)','3'],
 ['plot(1:3); set(gce(),"thickness",5); disp(get(gce(),"thickness"))','5'],
 ['plot(1:3); a=gca(); a.grid=[1 1]; disp(a.grid)','1'],
 ['plot(1:3); a=gca(); a.log_flags="ll"; disp(a.log_flags)','ll'],
 ['plot(1:3,1:3); a=gca(); a.data_bounds=[0 0;10 10]; disp(a.data_bounds)','10'],
 ['plot(1:3); a=gca(); a.isoview="on"; disp(a.isoview)','on'],
 ['scf(3); disp(gcf().figure_id)','3'],
 ['scf(1); plot(1:2); scf(2); plot(1:3); disp(size(winsid()))','2'],
 ['scf(1); scf(2); close(2); disp(gcf().figure_id)','1'],
 ['scf(4); close("all"); disp(size(winsid()))','0'],
 ['plot(1:3,"LineWidth",3); disp(gce().thickness)','3'],
 ['plot(1:3,"Color","red"); disp(gce().foreground)','5'],
 ['plot(1:3); gce().foreground="blue"; disp(gce().foreground)','2'],
 ['plot2d(1:3,[1 2 3],style=5); disp(gce().foreground)','5'],
 ['plot2d(1:3,[1 2 3;3 2 1]\',[2 5]); a=gca(); disp(size(a.children))','2'],
 ['plot2d(1:3,[1 2 3],leg="abc"); disp("ok")','ok'],
 ['plot2d(1:3,[1 2 3],rect=[0 0 5 5]); a=gca(); disp(a.data_bounds)','5'],
 ['plot2d("ll",1:3,[1 2 3]); a=gca(); disp(a.log_flags)','ll'],
 ['plot(1:3); delete(gce()); a=gca(); disp(size(a.children))','0'],
 ['function y=f(a,b), y=a-b, endfunction; disp(f(5,b=2))','3'],
 ['function y=f(a,b), y=a-b, endfunction; disp(f(b=2,a=10))','8'],
 ['function y=f(a,b), y=a-b, endfunction; try, f(1,c=2), catch, disp("bad"), end','bad'],
 ['xtitle("T","X","Y"); a=gca(); disp(a.title.text)','T'],
 ['disp(color("red"))','5'],
 ['plot(1:3); h=gce(); disp(typeof(h))','handle'],
 ['plot(1:3); h=gca(); h','Axes'],
 ['plot(1:3); gce().visible="off"; disp(gce().visible)','off'],
 ['plot(1:3); gce().data=[1 5;2 6]; disp(gce().data(2,2))','6']].forEach(r=>nlTest('gfx95','close("all"); '+r[0],r[1]));
addNews('Step 95 – Graphics handles','scf/figure/close/winsid with several figures (a selector appears in the graphic window), gca/gcf/gce handles, get/set and direct property access: a=gca(); a.title.text="x"; a.children(1).thickness=3. plot2d(x,y,style=..,leg=..,rect=..,logflag=..), plot(..,"LineWidth",2,"Color","red"), xtitle, color, delete. Named arguments now work for your own functions too: f(5, b=2).');

