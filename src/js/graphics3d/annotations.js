/* ===== Step 192 (3D plan IV, step 8/20): hidden on/off for meshes, subtitle, annotation (textbox, arrow, line, rectangle, ellipse ...), rotate(h,direction,alpha) ===== */
(function(){
try{
const mkH=(kind,o)=>Object.assign({ct:'struct',items:[],names:[],r:1,c:1,d:[NaN],gh:kind,extra:{}},o);
const lst=items=>({ct:'list',items:items,names:null,r:1,c:1,d:[NaN]});
const NAMEC={red:'#ff0000',green:'#008000',blue:'#0000ff',black:'#000000',white:'#ffffff',yellow:'#ffff00',magenta:'#ff00ff',cyan:'#00ffff',gray:'#808080',grey:'#808080',orange:'#ff8c00',purple:'#800080',brown:'#8b4513',pink:'#ff69b4',
  r:'#ff0000',g:'#008000',b:'#0000ff',k:'#000000',w:'#ffffff',y:'#ffff00',m:'#ff00ff',c:'#00ffff'};
const hex2=n=>Math.max(0,Math.min(255,Math.round(n))).toString(16).padStart(2,'0');
const colv=(v,who)=>{
  if(isStr(v)){const s=v.str.toLowerCase();if(s==='none')return 'none';if(NAMEC[s])return NAMEC[s];if(/^#[0-9a-f]{6}$/.test(s))return s;throw Error(who+': unknown colour "'+v.str+'"');}
  if(v&&v.d&&v.d.length===3){const sc=v.d.every(x=>x<=1)?255:1;return '#'+v.d.map(x=>hex2(x*sc)).join('');}
  throw Error(who+': a colour is a name, "#rrggbb" or [r g b]');};
const KINDS={textbox:'textboxshape',textarrow:'textarrowshape',arrow:'arrowshape',doublearrow:'doublearrowshape',line:'lineshape',rectangle:'rectangleshape',ellipse:'ellipseshape'};
const wrap=(g,s,maxw)=>{const out=[];String(s).split('\n').forEach(par=>{let cur='';par.split(/\s+/).forEach(w=>{const t=cur?cur+' '+w:w;if(cur&&g.measureText(t).width>maxw){out.push(cur);cur=w;}else cur=t;});out.push(cur);});return out;};
/* ---- drawing: positions are normalised to the axes cell, origin lower left ---- */
NL3X.ann=function(g,ax,W,H){
  if(!ax.ann||!ax.ann.length)return;
  const X=x=>x*W,Y=y=>(1-y)*H;
  g.save();
  ax.ann.forEach(p=>{
    if(p.hidden)return;
    const q=p.pos,k=p.kind;g.lineWidth=p.lw||1;g.setLineDash(p.ls==='--'?[6,3]:p.ls===':'?[2,3]:[]);
    const head=(x1,y1,x2,y2)=>{const a=Math.atan2(y2-y1,x2-x1),L=10;g.beginPath();g.moveTo(x2,y2);g.lineTo(x2-L*Math.cos(a-0.45),y2-L*Math.sin(a-0.45));g.lineTo(x2-L*Math.cos(a+0.45),y2-L*Math.sin(a+0.45));g.closePath();g.fillStyle=p.color;g.fill();};
    if(k==='line'||k==='arrow'||k==='doublearrow'||k==='textarrow'){
      const x1=X(q[0]),y1=Y(q[1]),x2=X(q[2]),y2=Y(q[3]);
      g.strokeStyle=p.color;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);
      if(k!=='line')head(x1,y1,x2,y2);if(k==='doublearrow')head(x2,y2,x1,y1);
      if(k==='textarrow'&&p.str){g.font=(p.fs||12)+'px system-ui, sans-serif';g.fillStyle=p.color;g.textBaseline='middle';
        const left=x2>=x1;g.textAlign=left?'right':'left';g.fillText(p.str,x1+(left?-6:6),y1);}
    }else{
      const x=X(q[0]),y=Y(q[1]+q[3]),w=q[2]*W,h=q[3]*H;
      if(k==='ellipse'){g.beginPath();g.ellipse(x+w/2,y+h/2,Math.abs(w/2),Math.abs(h/2),0,0,6.2832);}
      else{g.beginPath();g.rect(x,y,w,h);}
      if(p.fill&&p.fill!=='none'){g.save();g.globalAlpha=p.fa==null?1:p.fa;g.fillStyle=p.fill;g.fill();g.restore();}
      if(p.edge&&p.edge!=='none'){g.strokeStyle=p.edge;g.stroke();}
      g.setLineDash([]);
      if(k==='textbox'&&p.str){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
        g.font=(p.fs||12)+'px system-ui, sans-serif';g.fillStyle=p.color;g.textBaseline='top';
        const al=p.ha||'left';g.textAlign=al;const tx=al==='center'?x+w/2:al==='right'?x+w-4:x+4;
        wrap(g,p.str,Math.max(10,w-8)).forEach((ln,i)=>g.fillText(ln,tx,y+3+i*(p.fs||12)*1.25));g.restore();}
    }});
  g.restore();};
/* ---- annotation(type, position, Name, Value, ...) ---- */
const setProp=(p,key,v,who)=>{
  switch(key){
    case 'string':{const L=v.sm?v.items.map(x=>x.str):(isStr(v)?[v.str]:null);if(!L)throw Error(who+': String must be text');p.str=L.join('\n');return;}
    case 'fontsize':if(!v.d||!(v.d[0]>0))throw Error(who+': FontSize must be a positive number');p.fs=v.d[0];return;
    case 'color':p.color=colv(v,who);return;
    case 'edgecolor':p.edge=colv(v,who);return;
    case 'facecolor':case 'backgroundcolor':p.fill=colv(v,who);return;
    case 'facealpha':if(!v.d||!(v.d[0]>=0&&v.d[0]<=1))throw Error(who+': FaceAlpha must be between 0 and 1');p.fa=v.d[0];return;
    case 'linewidth':if(!v.d||!(v.d[0]>0))throw Error(who+': LineWidth must be positive');p.lw=v.d[0];return;
    case 'linestyle':p.ls=isStr(v)?v.str:'-';return;
    case 'horizontalalignment':{const s=isStr(v)?v.str.toLowerCase():'';if(!['left','center','right'].includes(s))throw Error(who+': HorizontalAlignment must be left, center or right');p.ha=s;return;}
    case 'visible':p.hidden=!(isStr(v)?/^on$/i.test(v.str):v.d[0]>0);return;
    case 'tag':p.tag=isStr(v)?v.str:'';return;
    case 'position':if(!v.d||v.d.length!==4)throw Error(who+': the position needs 4 elements');p.pos=Array.from(v.d);return;
    case 'fontweight':case 'fontname':case 'headstyle':case 'interpreter':case 'fitboxtotext':case 'verticalalignment':case 'linestyle2':return;
  }
  throw Error(who+': unknown property "'+key+'"');};
F.annotation=a=>{
  let r=a.slice();if(r.length&&r[0]&&(r[0].gh==='figure'||r[0].gh==='axes')){r=r.slice(1);}
  if(!r.length||!isStr(r[0]))throw Error('annotation: usage annotation("textbox",[x y w h],"String","text")');
  const kind=r[0].str.toLowerCase();if(!KINDS[kind])throw Error('annotation: unknown type "'+r[0].str+'" (use '+Object.keys(KINDS).join(', ')+')');
  if(!r[1]||!r[1].d||r[1].d.length!==4)throw Error('annotation: the position needs 4 elements ('+(/arrow|line/.test(kind)?'[x1 y1 x2 y2]':'[x y width height]')+', normalised 0..1)');
  const ax=AX(),p={t:'ann',kind:kind,pos:Array.from(r[1].d),str:'',fs:12,color:'#000000',edge:(kind==='textbox'||kind==='rectangle'||kind==='ellipse')?'#000000':'none',fill:null,lw:1,ls:'-',fa:null,ha:'left',hidden:false,tag:''};
  const rest=r.slice(2);if(rest.length%2)throw Error('annotation: properties come as Name,Value pairs');
  for(let i=0;i<rest.length;i+=2){if(!isStr(rest[i]))throw Error('annotation: a property name must be text');setProp(p,rest[i].str.toLowerCase(),rest[i+1],'annotation');}
  if(/arrow|line/.test(kind)&&p.edge==='none')p.edge='#000000';
  (ax.ann||(ax.ann=[])).push(p);Hooks.fig();
  return mkH('entity3',{ax:ax,p:p});};
/* handle properties of an annotation */
const eg=NL3H.eget,es=NL3H.eset;
NL3H.eget=function(ax,p,key,u){
  if(p&&p.t==='ann'){
    switch(key){
      case 'type':return u.STR(KINDS[p.kind]);
      case 'string':return u.STR(p.str);
      case 'position':return u.mat(1,4,p.pos.slice());
      case 'fontsize':return u.S(p.fs||12);
      case 'color':return u.STR(p.color);
      case 'edgecolor':return u.STR(p.edge||'none');
      case 'facecolor':case 'backgroundcolor':return u.STR(p.fill||'none');
      case 'facealpha':return u.S(p.fa==null?1:p.fa);
      case 'linewidth':return u.S(p.lw||1);
      case 'linestyle':return u.STR(p.ls||'-');
      case 'horizontalalignment':return u.STR(p.ha||'left');
      case 'visible':return u.STR(p.hidden?'off':'on');
      case 'tag':return u.STR(p.tag||'');}}
  if(p&&p.C&&key==='cdata'&&p.t==='surf')return u.mat(p.r,p.c,p.C.slice());
  return eg(ax,p,key,u);};
NL3H.eset=function(ax,p,key,v,u){
  if(p&&p.t==='ann'){
    if(['type','color_mode'].includes(key))return false;
    const K2=['string','fontsize','color','edgecolor','facecolor','backgroundcolor','facealpha','linewidth','linestyle','horizontalalignment','visible','tag','position'];
    if(K2.includes(key)){setProp(p,key,v,'set');Hooks.fig();return true;}
    return false;}
  return es(ax,p,key,v,u);};
const del0=F.delete;
F.delete=a=>{if(a.length&&a[0]&&a[0].gh==='entity3'&&a[0].p&&a[0].p.t==='ann'){const h=a[0],i=(h.ax.ann||[]).indexOf(h.p);if(i>=0)h.ax.ann.splice(i,1);Hooks.fig();return null;}return del0(a);};

/* ---- subtitle ---- */
const split=a=>{if(a.length&&a[0]&&a[0].gh==='axes')return[a[0].ax,a.slice(1)];return[AX(),a];};
F.subtitle=a=>{const[ax,r]=split(a);
  if(!r.length)return STR(ax.subtitle||'');
  if(!isStr(r[0])&&!r[0].sm)throw Error('subtitle: the subtitle must be text');
  ax.subtitle=r[0].sm?r[0].items.map(x=>x.str).join(' '):r[0].str;Hooks.fig();return null;};
const ttl=F.title;
if(typeof ttl==='function')F.title=a=>{
  if(a.length===2&&isStr(a[0])&&isStr(a[1])&&!/^(fontsize|fontweight|fontname|color|interpreter|fontangle|position)$/i.test(a[1].str)){
    const r=ttl([a[0]]);const ax=AX();ax.subtitle=a[1].str;Hooks.fig();return r;}
  return ttl(a);};

/* ---- hidden on / off ---- */
F.hidden=a=>{const ax=AX();
  if(!a.length){ax.hidden3=ax.hidden3===false;}
  else{const s=isStr(a[0])?a[0].str.toLowerCase():'';if(s!=='on'&&s!=='off')throw Error('hidden: use hidden on or hidden off');ax.hidden3=(s==='on');}
  Hooks.fig();return null;};

/* axes properties: Hidden, Subtitle, Annotations */
const ag=NL3H.aget,as=NL3H.aset;
NL3H.aget=function(ax,key,u){
  if(key==='hidden')return u.STR(ax.hidden3===false?'off':'on');
  if(key==='subtitle')return u.STR(ax.subtitle||'');
  if(key==='annotations')return lst((ax.ann||[]).map(p=>mkH('entity3',{ax:ax,p:p})));
  return ag(ax,key,u);};
NL3H.aset=function(ax,key,v,u){
  if(key==='hidden'){const s=isStr(v)?v.str.toLowerCase():'';if(s!=='on'&&s!=='off')throw Error('set: Hidden must be "on" or "off"');ax.hidden3=(s==='on');Hooks.fig();return true;}
  if(key==='subtitle'){ax.subtitle=isStr(v)?v.str:'';Hooks.fig();return true;}
  return as(ax,key,v,u);};

/* ---- rotate(h, direction, alpha [, origin]) ---- */
F.rotate=a=>{
  const h=a[0];
  if(!h||h.gh!=='entity3'||!h.p||h.p.t==='ann')throw Error('rotate: the first argument must be the handle of a 3-D plot, for example h = surf(...)');
  if(a.length<3||!a[1]||!a[1].d||!a[2]||!a[2].d)throw Error('rotate: usage rotate(h, direction, alpha [, origin])');
  const p=h.p,ax=h.ax;let d=Array.from(a[1].d);
  if(d.length===2){const th=d[0]*Math.PI/180,ph=d[1]*Math.PI/180;d=[Math.cos(ph)*Math.cos(th),Math.cos(ph)*Math.sin(th),Math.sin(ph)];}
  if(d.length!==3||d.some(x=>!isFinite(x)))throw Error('rotate: direction must be [x y z] or [theta phi]');
  const n=Math.hypot(d[0],d[1],d[2]);if(!(n>0))throw Error('rotate: direction must not be the zero vector');
  d=d.map(x=>x/n);
  const al=a[2].d[0]*Math.PI/180;if(!isFinite(al))throw Error('rotate: alpha must be a number of degrees');
  let o;if(a[3]&&a[3].d){if(a[3].d.length!==3)throw Error('rotate: origin must be [x y z]');o=Array.from(a[3].d);}
  else{const b=NL3H.bounds(ax);o=[(b[0]+b[1])/2,(b[2]+b[3])/2,(b[4]+b[5])/2];}
  const XS=p.X||p.x,YS=p.Y||p.y,ZS=p.Z||p.z;
  if(!XS||p.t==='c3')throw Error('rotate: this kind of plot cannot be rotated');
  if(p.t==='surf'&&!p.C)p.C=p.Z.slice();
  const c=Math.cos(al),s=Math.sin(al),t=1-c;
  for(let i=0;i<XS.length;i++){
    const x=XS[i]-o[0],y=YS[i]-o[1],z=ZS[i]-o[2];
    if(!isFinite(x)||!isFinite(y)||!isFinite(z))continue;
    const dot=d[0]*x+d[1]*y+d[2]*z,cx=d[1]*z-d[2]*y,cy=d[2]*x-d[0]*z,cz=d[0]*y-d[1]*x;
    XS[i]=o[0]+x*c+cx*s+d[0]*dot*t;YS[i]=o[1]+y*c+cy*s+d[1]*dot*t;ZS[i]=o[2]+z*c+cz*s+d[2]*dot*t;}
  Hooks.fig();return null;};

/* ---- tests ---- */
const t=(c,e)=>nlTest('3d-plan4-step8',c,e);
if(window.nlTest){
 t('clf(); mesh(peaks()); a=gca(); disp(a.hidden)','on');
 t('clf(); mesh(peaks()); hidden off; a=gca(); disp(a.hidden)','off');
 t('clf(); mesh(peaks()); hidden off; hidden on; a=gca(); disp(a.hidden)','on');
 t('clf(); mesh(peaks()); hidden; a=gca(); disp(a.hidden)','off');
 t('clf(); mesh(peaks()); a=gca(); a.hidden="off"; disp(a.hidden)','off');
 t('clf(); mesh(peaks()); try, hidden("maybe"); catch, disp(lasterror()); end','on or hidden off');
 t('clf(); hidden off; [X,Y,Z]=peaks(20); mesh(X,Y,Z); a=gca(); disp(a.hidden)','off');
 t('clf(); mesh(peaks(15)); hidden off; disp("OK")','OK');
 t('clf(); surf(peaks()); title("T"); subtitle("S"); a=gca(); disp(a.subtitle)','S');
 t('clf(); surf(peaks()); title("T","S2"); a=gca(); disp(a.subtitle)','S2');
 t('clf(); surf(peaks()); subtitle("S"); subtitle(""); a=gca(); disp(length(a.subtitle))','0');
 t('clf(); plot(1:3); title("A"); subtitle("B"); a=gca(); disp(a.subtitle)','B');
 t('clf(); plot(1:3); subtitle("only"); disp(subtitle())','only');
 t('clf(); surf(peaks()); a=gca(); a.subtitle="via property"; disp(a.subtitle)','via property');
 t('clf(); surf(peaks()); title("T","fontsize"); disp(1)','1');
 t('try, subtitle(5); catch, disp(lasterror()); end','text');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1],"String","Hello"); disp(h.string)','Hello');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); disp(h.type)','textboxshape');
 t('clf(); surf(peaks()); h=annotation("arrow",[0.2 0.2 0.5 0.5]); disp(h.position(3))','0.5');
 t('clf(); surf(peaks()); h=annotation("textarrow",[0.3 0.3 0.6 0.6],"String","peak"); disp(h.string)','peak');
 t('clf(); surf(peaks()); h=annotation("rectangle",[0.1 0.1 0.2 0.2],"FaceColor","red"); disp(h.facecolor)','#ff0000');
 t('clf(); surf(peaks()); h=annotation("ellipse",[0.1 0.1 0.2 0.2],"EdgeColor",[0 0 1]); disp(h.edgecolor)','#0000ff');
 t('clf(); surf(peaks()); h=annotation("line",[0 0 1 1],"LineWidth",3); disp(h.linewidth)','3');
 t('clf(); surf(peaks()); h=annotation("doublearrow",[0 0 1 1]); disp(h.type)','doublearrowshape');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); h.fontsize=16; disp(h.fontsize)','16');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); h.string="new"; disp(h.string)','new');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); h.position=[0.2 0.2 0.3 0.3]; disp(h.position(1))','0.2');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); h.visible="off"; disp(h.visible)','off');
 t('clf(); surf(peaks()); annotation("line",[0 0 1 1]); annotation("arrow",[0 0 1 1]); a=gca(); disp(size(a.annotations))','2');
 t('clf(); surf(peaks()); h=annotation("line",[0 0 1 1]); delete(h); a=gca(); disp(size(a.annotations))','0');
 t('clf(); plot(1:3); h=annotation("line",[0.1 0.1 0.5 0.5]); disp(h.type)','lineshape');
 t('clf(); surf(peaks()); try, annotation("star",[0 0 1 1]); catch, disp(lasterror()); end','unknown type');
 t('clf(); surf(peaks()); try, annotation("line",[0 1]); catch, disp(lasterror()); end','4 elements');
 t('clf(); surf(peaks()); try, annotation("line",[0 0 1 1],"Foo",1); catch, disp(lasterror()); end','unknown property');
 t('clf(); surf(peaks()); try, annotation("textbox",[0 0 1 1],"Color","nocolour"); catch, disp(lasterror()); end','unknown colour');
 t('clf(); surf(peaks()); annotation("textbox",[0.1 0.1 0.3 0.1],"String","x"); clf(); a=gca(); disp(size(a.annotations))','0');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); rotate(h,[0 0 1],90,[0 0 0]); disp(round(h.ydata(2)))','2');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); rotate(h,[0 0 1],90,[0 0 0]); disp(abs(h.xdata(2))<1e-9)','T');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); rotate(h,[90 0],90,[0 0 0]); disp(round(h.zdata(1)))','-1');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); rotate(h,[0 0 1],360,[0 0 0]); disp(abs(h.xdata(2)-2)<1e-9)','T');
 t('clf(); h=plot3([0 2],[0 0],[0 0]); rotate(h,[0 0 1],180); disp(abs(h.xdata(1)-2)<1e-9)','T');
 t('clf(); [X,Y,Z]=peaks(20); h=surf(X,Y,Z); c0=h.cdata(7); rotate(h,[1 0 0],90,[0 0 0]); disp(abs(h.cdata(7)-c0)<1e-12)','T');
 t('clf(); [X,Y,Z]=peaks(20); h=surf(X,Y,Z); z0=h.zdata(7); rotate(h,[0 1 0],0,[0 0 0]); disp(abs(h.zdata(7)-z0)<1e-9)','T');
 t('clf(); [X,Y,Z]=peaks(20); h=surf(X,Y,Z); rotate(h,[1 0 0],45); disp("OK")','OK');
 t('try, rotate(5,[0 0 1],10); catch, disp(lasterror()); end','handle');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); try, rotate(h,[0 0 0],10); catch, disp(lasterror()); end','zero vector');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); try, rotate(h,[0 0 1]); catch, disp(lasterror()); end','usage');
 t('clf(); h=plot3([1 2],[0 0],[0 0]); try, rotate(h,[0 1],10,[0 0]); catch, disp(lasterror()); end','origin');
 t('clf(); surf(peaks()); h=annotation("textbox",[0.1 0.1 0.3 0.1]); try, rotate(h,[0 0 1],10); catch, disp(lasterror()); end','handle of a 3-D plot');
}
addHelp(`cat:3D graphics
hidden|hidden off / hidden on / hidden|hidden off makes mesh surfaces see-through, so the lines behind the front ones show; hidden on hides them again (default). Without an argument it toggles. Property: a.hidden.|mesh(peaks()); hidden off
subtitle|subtitle("text") / title("T","S") / s = subtitle()|Smaller grey line below the title of 2-D and 3-D axes. subtitle("") removes it. Property: a.subtitle.|surf(peaks()); title("Peaks"); subtitle("two bumps and a dip")
annotation|h = annotation(type, [x y w h], Name, Value ...)|Draws a shape on top of the axes in normalised units (0..1, origin lower left). Types: textbox, textarrow, arrow, doublearrow, line ([x1 y1 x2 y2]), rectangle, ellipse ([x y w h]). Properties: String, FontSize, Color, EdgeColor, FaceColor, FaceAlpha, LineWidth, LineStyle, HorizontalAlignment, Position, Visible. delete(h) removes it; a.annotations lists them.|surf(peaks()); annotation("textarrow",[0.3 0.3 0.45 0.6],"String","peak")
rotate|rotate(h, direction, alpha [, origin])|Rotates a 3-D plot by alpha degrees about an axis. direction is [x y z] or [theta phi] in degrees; origin defaults to the centre of the axes. Colours stay with the data.|[X,Y,Z]=peaks(25); h=surf(X,Y,Z); rotate(h,[0 0 1],45)
`);
addDemo('demo_step192_hidden_annotation.sce',`// Step 192: hidden, subtitle, annotation and rotate
clf();
[X,Y,Z] = peaks(30);
h = mesh(X,Y,Z);
hidden off                       // see through the mesh
title("Peaks as a see-through mesh");
subtitle("hidden off, annotated and turned by 30 degrees");
rotate(h,[0 0 1],30);            // turn the object about the vertical axis
annotation("textarrow",[0.25 0.25 0.42 0.62],"String","a peak","Color","red");
annotation("textbox",[0.62 0.08 0.3 0.1],"String","annotations stay put when you rotate the view","FontSize",11);
annotation("rectangle",[0.05 0.05 0.9 0.88],"EdgeColor",[0.6 0.6 0.6]);
`);
addNews('Step 192 – 3D plan IV 8/20: hidden, subtitle, annotation, rotate','hidden off makes meshes see-through; subtitle (and title(t,s)) for 2-D and 3-D axes; annotation draws textbox, arrows, lines, rectangles and ellipses with handles; rotate(h,direction,alpha) turns a 3-D plot while its colours stay with the data. See demo_step192_hidden_annotation.sce.');
}catch(err){console.error('step192 patch',err);}
})();

