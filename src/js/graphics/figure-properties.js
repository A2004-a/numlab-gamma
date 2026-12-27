/* ===== Step 200 (3D plan VI, step 16/20): figure handle completeness – figure properties (Name, Number, Position, Color, Visible, Tag, UserData, ...), figure('Name',...,'Position',...), set(h,struct), Tag/UserData on axes, lines and labels, ishandle, isgraphics, isprop, allchild, ancestor, findall, cla, handle-aware isvalid/figure/close ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isHd=v=>!!v&&v.gh!==undefined&&v.ct==='struct';
const mk=(kind,o)=>Object.assign({ct:'struct',items:[],names:[],r:1,c:1,d:[NaN],gh:kind,extra:{}},o);
const bool=x=>M(1,1,[x?1:0],true);
const norm=k=>String(k).toLowerCase().replace(/_/g,'');
const og=F.get,os=F.set,ofig=F.figure,oclose=F.close,oval=F.isvalid;
const NAMEC={y:[1,1,0],yellow:[1,1,0],m:[1,0,1],magenta:[1,0,1],c:[0,1,1],cyan:[0,1,1],r:[1,0,0],red:[1,0,0],g:[0,1,0],green:[0,1,0],b:[0,0,1],blue:[0,0,1],w:[1,1,1],white:[1,1,1],k:[0,0,0],black:[0,0,0],gray:[0.5,0.5,0.5],grey:[0.5,0.5,0.5]};
/* ---- validators: return the value to store, or throw ---- */
const vVec=(n,nm)=>v=>{if(!num(v)||v.d.length!==n||!v.d.every(isFinite))throw Error('set: '+nm+' must be a vector with '+n+' numbers.');return M(1,n,v.d.slice());};
const vColor=v=>{
  if(isStr(v)){const c=NAMEC[v.str.toLowerCase()];if(!c)throw Error('set: Color "'+v.str+'" is not a colour name (use r g b c m y k w or a name like "white") or an [r g b] vector.');return M(1,3,c.slice());}
  if(num(v)&&v.d.length===3&&v.d.every(x=>x>=0&&x<=1))return M(1,3,v.d.slice());
  throw Error('set: Color must be a colour name or an [r g b] vector with values between 0 and 1.');};
const vOnOff=nm=>v=>{
  if(isStr(v)){const s=v.str.toLowerCase();if(s==='on'||s==='true')return STR('on');if(s==='off'||s==='false')return STR('off');}
  else if(num(v)&&v.d.length===1)return STR(v.d[0]?'on':'off');
  throw Error('set: '+nm+' must be on or off.');};
const vEnum=(nm,list)=>v=>{
  if(isStr(v)&&list.includes(v.str.toLowerCase()))return STR(v.str.toLowerCase());
  throw Error('set: '+nm+' must be one of: '+list.join(', ')+'.');};
const vStr=nm=>v=>{if(!isStr(v))throw Error('set: '+nm+' must be a string.');return v;};
const vNum=nm=>v=>{if(!num(v)||v.d.length!==1||!isFinite(v.d[0]))throw Error('set: '+nm+' must be a single number.');return v;};
const vAny=v=>v;
/* ---- figure property table: normalised name -> [label, default, validator] ---- */
const FP={
  position:['Position',()=>M(1,4,[100,100,560,420]),vVec(4,'Position')],
  figureposition:['figure_position',()=>M(1,2,[100,100]),vVec(2,'figure_position')],
  figuresize:['figure_size',()=>M(1,2,[620,590]),vVec(2,'figure_size')],
  axessize:['axes_size',()=>M(1,2,[610,460]),vVec(2,'axes_size')],
  color:['Color',()=>M(1,3,[1,1,1]),vColor],
  background:['background',()=>S(-2),vNum('background')],
  visible:['Visible',()=>STR('on'),vOnOff('Visible')],
  numbertitle:['NumberTitle',()=>STR('on'),vOnOff('NumberTitle')],
  resize:['Resize',()=>STR('on'),vOnOff('Resize')],
  autoresize:['auto_resize',()=>STR('on'),vOnOff('auto_resize')],
  immediatedrawing:['immediate_drawing',()=>STR('on'),vOnOff('immediate_drawing')],
  integerhandle:['IntegerHandle',()=>STR('on'),vOnOff('IntegerHandle')],
  menubar:['MenuBar',()=>STR('figure'),vEnum('MenuBar',['figure','none'])],
  toolbar:['ToolBar',()=>STR('auto'),vEnum('ToolBar',['auto','figure','none'])],
  units:['Units',()=>STR('pixels'),vEnum('Units',['pixels','normalized','inches','centimeters','points','characters'])],
  renderer:['Renderer',()=>STR('opengl'),vEnum('Renderer',['opengl','painters','zbuffer'])],
  handlevisibility:['HandleVisibility',()=>STR('on'),vEnum('HandleVisibility',['on','off','callback'])],
  nextplot:['NextPlot',()=>STR('add'),vEnum('NextPlot',['add','new','replace','replacechildren'])],
  tag:['Tag',()=>STR(''),vStr('Tag')],
  userdata:['UserData',()=>M(0,0,[]),vAny],
  pixeldrawingmode:['pixel_drawing_mode',()=>STR('copy'),vStr('pixel_drawing_mode')],
  rotationstyle:['rotation_style',()=>STR('unary'),vStr('rotation_style')],
  closerequestfcn:['CloseRequestFcn',()=>STR(''),vAny],
  resizefcn:['ResizeFcn',()=>STR(''),vAny],
  buttondownfcn:['ButtonDownFcn',()=>STR(''),vAny],
  keypressfcn:['KeyPressFcn',()=>STR(''),vAny]};
const READONLY=new Set(['number','figureid','type','children','parent','currentaxes']);
const NFP=window.NLFP=new Map();
const store=id=>{let o=NFP.get(id);if(!o){o={};NFP.set(id,o);}return o;};
const liveIds=()=>{const w=F.winsid([]);return w&&w.d?Array.from(w.d):[];};
const purge=()=>{const ids=new Set(liveIds());Array.from(NFP.keys()).forEach(k=>{if(!ids.has(k))NFP.delete(k);});};
const figGet=(h,nk)=>{
  if(nk==='number'||nk==='figureid')return S(h.id);
  if(nk==='name'||nk==='figurename')return og([h,STR('figure_name')]);
  if(nk==='colormap')return og([h,STR('color_map')]);
  if(nk==='parent')return M(0,0,[]);
  if(nk==='currentaxes'){const g=F.gcf([]);if(g.id===h.id)return F.gca([]);
    const ch=og([h,STR('children')]);return ch&&ch.items&&ch.items.length?ch.items[0]:M(0,0,[]);}
  const st=NFP.get(h.id);if(st&&nk in st)return st[nk];
  if(FP[nk])return FP[nk][1]();
  return null;};
const figSet=(h,k,v)=>{
  const nk=norm(k);
  if(READONLY.has(nk))throw Error('set: the property "'+k+'" of a Figure cannot be set.');
  if(nk==='name'||nk==='figurename'){os([h,STR('figure_name'),v]);return;}
  if(nk==='colormap'){os([h,STR('color_map'),v]);return;}
  const val=FP[nk]?FP[nk][2](v):v;store(h.id)[nk]=val;};
/* ---- Tag, UserData ... on axes, lines and labels (kept on the underlying object) ---- */
const GEN={tag:['',vStr('Tag')],userdata:[null,vAny],handlevisibility:['on',vEnum('HandleVisibility',['on','off','callback'])],
  hittest:['on',vOnOff('HitTest')],selected:['off',vOnOff('Selected')],clipping:['on',vOnOff('Clipping')],
  interruptible:['on',vOnOff('Interruptible')],busyaction:['queue',vEnum('BusyAction',['queue','cancel'])],
  buttondownfcn:['',vAny],createfcn:['',vAny],deletefcn:['',vAny]};
const upStore=h=>{
  if(h.gh==='axes'){return h.ax.__up||(h.ax.__up={});}
  if(h.gh==='poly'){return h.sr.__up||(h.sr.__up={});}
  if(h.gh==='label'){const m=h.ax.__upl||(h.ax.__upl={});return m[h.which]||(m[h.which]={});}
  return null;};
const upGet=(h,nk)=>{
  const g=GEN[nk];if(!g)return null;
  const st=upStore(h);if(!st)return null;if(nk in st)return st[nk];
  return g[0]===null?M(0,0,[]):(typeof g[0]==='string'?STR(g[0]):g[0]);};
const upSet=(h,k,nk,v)=>{const g=GEN[nk];if(!g||!upStore(h))return false;upStore(h)[nk]=g[1](v);return true;};
/* ---- get / set ---- */
F.get=a=>{
  if(a.length===1&&isHd(a[0]))return a[0];
  if(a.length===2&&isHd(a[0])&&isStr(a[1])){
    const h=a[0],nk=norm(a[1].str);
    if(h.gh==='figure'){const r=figGet(h,nk);if(r)return r;}
    else if(h.gh==='label'&&nk==='parent')return mk('axes',{ax:h.ax});
    else{const r=upGet(h,nk);if(r)return r;}}
  return og(a);};
const setPairs=(h,pairs)=>{
  pairs.forEach(p=>{const k=p[0],v=p[1],nk=norm(k);
    if(h.gh==='figure'){
      if(READONLY.has(nk)||nk==='name'||nk==='figurename'||nk==='colormap'||FP[nk]){figSet(h,k,v);return;}
      figSet(h,k,v);return;}
    if((h.gh==='axes'||h.gh==='poly'||h.gh==='label')&&GEN[nk]&&upSet(h,k,nk,v))return;
    os([h,STR(k),v]);});};
F.set=a=>{
  if(a.length&&isHd(a[0])){
    const h=a[0];
    if(a.length===2&&a[1]&&a[1].ct==='struct'&&a[1].names&&a[1].gh===undefined){
      const s=a[1];setPairs(h,s.names.map((n,i)=>[n,s.items[i]]));Hooks.fig();return null;}
    if(a.length>1&&(a.length-1)%2===0&&a.slice(1).every((x,i)=>i%2?true:isStr(x))){
      const pairs=[];for(let i=1;i<a.length;i+=2)pairs.push([a[i].str,a[i+1]]);setPairs(h,pairs);Hooks.fig();return null;}}
  return os(a);};
/* ---- figure(...) with properties, figure(handle) ---- */
F.figure=a=>{
  let rest=a.slice(),head=[];
  if(rest.length&&!isStr(rest[0])){const f=rest.shift();head=[isHd(f)&&f.gh==='figure'?S(f.id):f];}
  else if(rest.length&&isHd(rest[0])){head=[S(rest.shift().id)];}
  if(rest.length%2||!rest.every((x,i)=>i%2?true:isStr(x)))return ofig(a);
  const pass=[],mine=[];
  for(let i=0;i<rest.length;i+=2){const nk=norm(rest[i].str);
    if(nk==='name'||nk==='figurename')pass.push(STR('name'),rest[i+1]);else mine.push([rest[i].str,rest[i+1]]);}
  const h=ofig(head.concat(pass));
  mine.forEach(p=>figSet(h,p[0],p[1]));
  return h;};
const wrapClose=n=>{const o=F[n];F[n]=a=>{
  if(a.length&&isHd(a[0])&&a[0].gh==='figure'&&!liveIds().includes(a[0].id))return null;
  const r=o(a);purge();return r;};};
wrapClose('close');F.xdel=F.close;
/* ---- predicates and relatives ---- */
const kinds=h=>{
  if(h.gh==='figure')return['figure'];if(h.gh==='axes')return['axes'];
  if(h.gh==='poly')return['line','polyline'];if(h.gh==='label')return['text','label'];
  try{return[String(og([h,STR('type')]).str).toLowerCase()];}catch(e){return[];}};
F.ishandle=a=>{const h=a[0];if(!isHd(h))return bool(false);return bool(h.gh==='figure'?liveIds().includes(h.id):true);};
F.isvalid=a=>{const h=a[0];if(isHd(h)&&h.gh==='figure')return bool(liveIds().includes(h.id));return oval(a);};
F.isgraphics=a=>{
  const h=a[0];if(!isHd(h))return bool(false);
  if(h.gh==='figure'&&!liveIds().includes(h.id))return bool(false);
  if(a.length>1){if(!isStr(a[1]))throw Error('isgraphics: the type must be a string such as "figure" or "axes".');
    return bool(kinds(h).includes(a[1].str.toLowerCase()));}
  return bool(true);};
F.isprop=a=>{
  if(a.length!==2||!isStr(a[1]))throw Error('usage: isprop(h, "PropertyName")');
  if(!isHd(a[0]))return bool(false);
  try{F.get([a[0],a[1]]);return bool(true);}catch(e){return bool(false);}};
F.allchild=a=>{
  if(a.length!==1||!isHd(a[0]))throw Error('usage: allchild(h) with h a figure, axes or line handle');
  return F.get([a[0],STR('children')]);};
F.findall=a=>F.findobj(a);
F.ancestor=a=>{
  if(a.length<2||!isHd(a[0])||!isStr(a[1]))throw Error('usage: ancestor(h, "figure"|"axes")');
  const want=a[1].str.toLowerCase();let cur=a[0];
  for(let n=0;n<6&&cur;n++){
    if(kinds(cur).includes(want))return cur;
    let p=null;try{p=F.get([cur,STR('parent')]);}catch(e){p=null;}
    cur=isHd(p)?p:null;}
  return M(0,0,[]);};
F.cla=a=>{
  const h=a.length&&isHd(a[0])&&a[0].gh==='axes'?a[0]:F.gca([]);
  const ax=h.ax;
  ax.series=[];ax.texts=[];ax.image=null;ax.legend=null;ax.cbar=null;
  ax.title='';ax.subtitle='';ax.xlabel='';ax.ylabel='';ax.zlabel='';
  ax.sc3=[];ax.txt3=[];ax.ann=[];ax.is3d=false;ax.xl=null;ax.yl=null;ax.zl=null;ax.view=null;
  Hooks.fig();return null;};
if(window.nlTest){[
 ['f=figure(3); disp(get(f,"Number"))','3'],
 ['f=figure(3); set(f,"Name","demo"); disp(get(f,"Name"))','demo'],
 ['f=figure(3); p=get(f,"Position"); disp(p(3))','560'],
 ['f=figure(3); set(f,"Position",[10 20 300 200]); p=get(f,"Position"); disp(p(1))','10'],
 ['f=figure(3); try, set(f,"Position",[1 2 3]); catch, disp(lasterror()); end','vector with 4'],
 ['f=figure(3); set(f,"Color","w"); c=get(f,"Color"); disp(sum(c))','3'],
 ['f=figure(3); try, set(f,"Color","nocolor"); catch, disp(lasterror()); end','colour name'],
 ['f=figure(3); set(f,"Visible","off"); disp(get(f,"Visible"))','off'],
 ['f=figure(3); try, set(f,"Visible","maybe"); catch, disp(lasterror()); end','on or off'],
 ['f=figure("Name","hello","Color","k","Visible","off"); disp(get(f,"Name")); disp(get(f,"Visible"))','hello'],
 ['f=figure(3); set(f,"Tag","t1"); set(f,"UserData",[1 2 3]); u=get(f,"UserData"); disp(u(3)); disp(get(f,"Tag"))','t1'],
 ['f=figure(3); try, set(f,"Number",5); catch, disp(lasterror()); end','cannot be set'],
 ['f=figure(3); s=struct("Name","viaStruct","Tag","tt"); set(f,s); disp(get(f,"Name"))','viaStruct'],
 ['f=figure(2); disp(ishandle(f)); close(f); disp(ishandle(f))','F'],
 ['clf(); plot(1:3); a=gca(); set(a,"Tag","ax1"); disp(get(gca(),"Tag"))','ax1'],
 ['clf(); plot(1:3); h=gce(); a=ancestor(h,"axes"); disp(get(a,"type")); f2=ancestor(h,"figure"); disp(get(f2,"Number")==get(gcf(),"Number"))','T'],
 ['clf(); plot(1:3); k=allchild(gca()); disp(1)','1'],
 ['clf(); plot(1:3); cla(); try, gce(); catch, disp(lasterror()); end','no graphic entity'],
 ['clf(); [X,Y,Z]=peaks(10); surf(X,Y,Z); cla(); try, gce(); catch, disp(lasterror()); end','no graphic entity'],
 ['f=figure(7); figure(1); figure(f); disp(get(gcf(),"Number"))','7'],
 ['disp(isgraphics(gca(),"axes")); disp(isgraphics(gcf(),"axes"))','F'],
 ['disp(isprop(gcf(),"Position")); disp(isprop(gcf(),"Bogus"))','F'],
 ['get(gcf()); disp(1)','1'],
 ['f1=figure(11); set(f1,"Tag","A"); f2=figure(12); set(f2,"Tag","B"); disp(get(f1,"Tag"))','A'],
 ['clf(); plot(1:3); set(gca(),"Tag","x"); set(gce(),"Tag","ln"); disp(get(gce(),"Tag"))','ln'],
].forEach(r=>nlTest('3d-step200',r[0],r[1]));}
addHelp(`cat:Graphics handles
figure properties|f = figure("Name","x","Position",[100 100 600 400],"Color","w"); get(f,"Number")|Figure handles now read and set Number, Name, Position, Color, Visible, NumberTitle, MenuBar, ToolBar, Units, Renderer, Resize, HandleVisibility, NextPlot, Tag, UserData and the Scilab names figure_position, figure_size, axes_size, background, auto_resize, immediate_drawing, plus Colormap and CurrentAxes. Values are checked (on/off, colour names or [r g b], vector sizes) and are kept for each figure until it is closed. Number, Type, Children and Parent are read-only.|f=figure(4); set(f,"Position",[10 10 500 300]); disp(get(f,"Position"))
set / get with structs|set(h, S) / get(h)|set(h, S) applies every field of the struct S as a property; get(h) with no property name shows all properties of the handle.|s=struct("Name","demo","Tag","t"); set(gcf(),s)
Tag and UserData|set(gca(),"Tag","main"); get(gca(),"Tag")|Axes, line and label handles keep Tag, UserData, HandleVisibility, HitTest, Selected, Clipping, Interruptible, BusyAction, ButtonDownFcn, CreateFcn and DeleteFcn between calls.|set(gca(),"UserData",[1 2 3])
ishandle|ishandle(h)|true for a valid graphics handle; false for numbers, strings and closed figures.|f=figure(5); close(f); ishandle(f)
isgraphics|isgraphics(h [, type])|true if h is a valid graphics handle (of the given type: "figure", "axes", "line", "text").|isgraphics(gca(),"axes")
isprop|isprop(h, "Name")|true if the handle has the named property.|isprop(gcf(),"Position")
allchild|allchild(h)|All children of a figure or axes handle (list).|allchild(gca())
ancestor|ancestor(h, "figure") or ancestor(h, "axes")|The nearest figure or axes above a handle, or [] if there is none.|plot(1:3); ancestor(gce(),"axes")
findall|findall(...)|Same as findobj.|findall("Tag","main")
cla|cla() / cla(ax)|Clears the current (or given) axes, both 2-D and 3-D, including labels, legend, texts and annotations.|surf(peaks(20)); cla()`);
addDemo('demo_step200_figure_handles.sce',`// Step 200: figure and axes handles
f = figure("Name","Handles demo","Position",[100 100 640 480],"Color","w");
disp(get(f,"Number"));
surf(peaks(25)); title("peaks");
a = gca();
set(a,"Tag","main","UserData",[1 2 3]);
disp(get(a,"Tag"));
disp(isgraphics(a,"axes"));
fig = ancestor(a,"figure");
disp(get(fig,"Name"));
s = struct("Tag","demoFigure","NumberTitle","off");
set(f,s);
get(f)                         // shows the handle properties
cla();                         // clears the 3-D axes
disp(ishandle(f));
close(f);
disp(ishandle(f));
`);
addNews('Step 200 – 3D plan VI 16/20: figure handle completeness','Figure handles now have Number, Name, Position, Color, Visible, Tag, UserData and more (kept per figure and checked), figure("Name",...,"Position",...), figure(handle), set(h,struct), get(h). Axes, lines and labels keep Tag and UserData. New: ishandle, isgraphics, isprop, allchild, ancestor, findall, cla. See demo_step200_figure_handles.sce.');
}catch(err){console.error('step200 handles',err);}
})();

