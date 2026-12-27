/* ===== Step 196 (3D plan V, step 12/20): 3-D text – text(x,y,z,str,Name,Value...) anchored in data space, string lists, FontSize/Color/FontWeight/alignment/Rotation/BackgroundColor/EdgeColor/Marker, handles with readable and settable properties ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const mkH=(kind,o)=>Object.assign({ct:'struct',items:[],names:[],r:1,c:1,d:[NaN],gh:kind,extra:{}},o);
const lst=items=>({ct:'list',items:items,names:null,r:1,c:1,d:[NaN]});
const sval=x=>(x&&x.str!==undefined)?x.str:String(x);
const NAMED={black:'#000000',white:'#ffffff',red:'#d62728',green:'#2ca02c',blue:'#1f3fff',yellow:'#c9a000',cyan:'#17becf',magenta:'#cc00cc',gray:'#808080',grey:'#808080',orange:'#ff8800',none:'none',
  r:'#d62728',g:'#2ca02c',b:'#1f3fff',k:'#000000',w:'#ffffff',y:'#c9a000',c:'#17becf',m:'#cc00cc'};
const parseCol=(v,who,key)=>{
  if(isStr(v)){const s=v.str.trim().toLowerCase();if(NAMED[s])return NAMED[s];if(/^#[0-9a-f]{6}$/.test(s))return s;
    throw Error(who+': unknown colour \"'+v.str+'\" for '+key+' (use a colour name, #rrggbb, [r g b] or none).');}
  if(num(v)&&v.d.length===3&&v.d.every(x=>x>=0&&x<=1))return '#'+v.d.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
  throw Error(who+': '+key+' must be a colour name, #rrggbb or [r g b] with values between 0 and 1.');};
const HA=['left','center','right'],VA=['top','middle','bottom','baseline'];
const strOf=(v,who)=>{
  if(isStr(v))return v.str;
  if(v&&(v.ct==='cell'||v.ct==='list'||v.sm)&&v.items)return v.items.map(sval).join('\n');
  throw Error(who+': the text must be a string.');};
/* one property, validated; used by text(...) and by set(h, ...) / h.prop = v */
const setProp=(p,key,v,who)=>{
  switch(key){
    case 'string':p.str=strOf(v,who);return true;
    case 'position':if(!num(v)||v.d.length!==3||!v.d.every(isFinite))throw Error(who+': Position must be [x y z] with finite numbers.');p.x=v.d[0];p.y=v.d[1];p.z=v.d[2];return true;
    case 'fontsize':if(!num(v)||v.d.length!==1||!(v.d[0]>=4&&v.d[0]<=100))throw Error(who+': FontSize must be a number between 4 and 100.');p.fs=v.d[0];return true;
    case 'color':p.color=parseCol(v,who,'Color');if(p.color==='none')throw Error(who+': Color cannot be none.');return true;
    case 'fontweight':{const s=isStr(v)?v.str.toLowerCase():'';if(s!=='normal'&&s!=='bold')throw Error(who+': FontWeight must be \"normal\" or \"bold\".');p.fw=s;return true;}
    case 'horizontalalignment':{const s=isStr(v)?v.str.toLowerCase():'';if(HA.indexOf(s)<0)throw Error(who+': HorizontalAlignment must be left, center or right.');p.ha=s;return true;}
    case 'verticalalignment':{const s=isStr(v)?v.str.toLowerCase():'';if(VA.indexOf(s)<0)throw Error(who+': VerticalAlignment must be top, middle, bottom or baseline.');p.va=s;return true;}
    case 'rotation':if(!num(v)||v.d.length!==1||!isFinite(v.d[0]))throw Error(who+': Rotation must be an angle in degrees.');p.rot=v.d[0];return true;
    case 'backgroundcolor':{const c=parseCol(v,who,'BackgroundColor');p.bg=c==='none'?null:c;return true;}
    case 'edgecolor':{const c=parseCol(v,who,'EdgeColor');p.edge=c==='none'?null:c;return true;}
    case 'marker':{const s=isStr(v)?v.str:'';if(s!=='none'&&s!=='.'&&s!=='o'&&s!=='+'&&s!=='*'&&s!=='x')throw Error(who+': Marker must be none, ., o, +, * or x.');p.mk=s==='none'?null:s;return true;}
    case 'visible':{const s=isStr(v)?v.str.toLowerCase():'';if(s!=='on'&&s!=='off')throw Error(who+': Visible must be \"on\" or \"off\".');p.hidden=(s==='off');return true;}
    case 'tag':p.tag=isStr(v)?v.str:'';return true;}
  return false;};
const KEYS=['string','position','fontsize','color','fontweight','horizontalalignment','verticalalignment','rotation','backgroundcolor','edgecolor','marker','visible','tag'];
/* ------------------------------------------------------------------ text */
const ot=F.text;
const to3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
F.text=a=>{
  const ax=AX();
  const strLike=v=>isStr(v)||!!(v&&(v.ct==='cell'||v.ct==='list'||v.sm)&&v.items);
  const is3=(a.length>=4&&num(a[0])&&num(a[1])&&num(a[2])&&strLike(a[3]))||(ax.is3d&&a.length>=3&&num(a[0])&&num(a[1])&&strLike(a[2]));
  const use='text: usage text(x, y, z, \"string\" [, Name, Value ...])';
  if(!is3){if(ax.is3d&&a.length<3)throw Error(use);return ot(a);}
  if(!ax.is3d){
    if(ax.series.length||ax.image)throw Error('text: 3-D text needs 3-D axes – draw a 3-D plot first (plot3, surf, ...) or use text(x, y, \"string\") in 2-D axes.');
    to3(ax);}
  let X,Y,Z,S,rest;
  if(a.length>=4&&num(a[2])&&!num(a[3])){X=a[0].d;Y=a[1].d;Z=a[2].d;S=a[3];rest=a.slice(4);}
  else{X=a[0].d;Y=a[1].d;Z=[0];S=a[2];rest=a.slice(3);}
  const n=Math.max(X.length,Y.length,Z.length);
  if((X.length!==n&&X.length!==1)||(Y.length!==n&&Y.length!==1)||(Z.length!==n&&Z.length!==1))throw Error('text: x, y and z must have the same length.');
  if(!X.every(isFinite)||!Y.every(isFinite)||!Z.every(isFinite))throw Error('text: the position must be finite.');
  let strs;
  if(isStr(S))strs=[S.str];
  else if(S&&(S.ct==='cell'||S.ct==='list'||S.sm)&&S.items){strs=S.items.map(sval);if(strs.length!==n&&strs.length!==1)throw Error('text: give one string, or '+n+' strings for '+n+' points.');}
  else throw Error(use);
  if(rest.length%2)throw Error('text: properties come as Name, Value pairs.');
  const props=[];
  for(let i=0;i<rest.length;i+=2){
    if(!isStr(rest[i]))throw Error('text: a property name must be text.');
    const k=rest[i].str.toLowerCase();
    if(k==='interpreter'||k==='clipping'||k==='fontname'||k==='fontangle'||k==='margin')continue;
    if(KEYS.indexOf(k)<0)throw Error('text: unknown property \"'+rest[i].str+'\" (use '+KEYS.map(x=>({string:'String',position:'Position',fontsize:'FontSize',color:'Color',fontweight:'FontWeight',horizontalalignment:'HorizontalAlignment',verticalalignment:'VerticalAlignment',rotation:'Rotation',backgroundcolor:'BackgroundColor',edgecolor:'EdgeColor',marker:'Marker',visible:'Visible',tag:'Tag'}[x])).join(', ')+').');
    props.push([k,rest[i+1]]);}
  const made=[];
  for(let i=0;i<n;i++){
    const p={t:'txt',x:X[X.length===1?0:i],y:Y[Y.length===1?0:i],z:Z[Z.length===1?0:i],str:strs[strs.length===1?0:i],fs:12,color:'#000000',fw:'normal',ha:'left',va:'middle',rot:0,bg:null,edge:null,mk:null,hidden:false,tag:''};
    props.forEach(q=>{if(q[0]==='string'||q[0]==='position')return;setProp(p,q[0],q[1],'text');});
    made.push(p);}
  props.forEach(q=>{if(q[0]==='string'&&n===1)setProp(made[0],'string',q[1],'text');if(q[0]==='position'&&n===1)setProp(made[0],'position',q[1],'text');});
  (ax.txt3||(ax.txt3=[])).push(...made);Hooks.fig();
  const hs=made.map(p=>mkH('entity3',{ax:ax,p:p}));
  return hs.length===1?hs[0]:lst(hs);};
/* ------------------------------------------------------------------ drawing: inside the axes box, on top of the plot */
const drawTexts=(g,ax)=>{
  if(!ax.is3d||!ax.txt3||!ax.txt3.length||!ax._pj)return;
  g.save();
  ax.txt3.forEach(p=>{
    if(p.hidden||!p.str)return;
    const q=ax._pj(p.x,p.y,p.z);if(!isFinite(q[0])||!isFinite(q[1]))return;
    g.save();g.translate(q[0],q[1]);if(p.rot)g.rotate(-p.rot*Math.PI/180);
    g.font=(p.fw==='bold'?'bold ':'')+p.fs+'px system-ui, sans-serif';
    const L=p.str.split('\n'),lh=p.fs*1.25,h=lh*L.length;let w=0;L.forEach(l=>{w=Math.max(w,g.measureText(l).width);});
    const x0=p.ha==='center'?-w/2:p.ha==='right'?-w:0,y0=p.va==='top'?0:p.va==='bottom'?-h:p.va==='baseline'?-lh*0.8:-h/2;
    if(p.bg){g.fillStyle=p.bg;g.fillRect(x0-3,y0-2,w+6,h+4);}
    if(p.edge){g.strokeStyle=p.edge;g.lineWidth=1;g.strokeRect(x0-3,y0-2,w+6,h+4);}
    if(p.mk){g.fillStyle=p.color;g.strokeStyle=p.color;g.lineWidth=1.2;
      if(p.mk==='+'||p.mk==='x'||p.mk==='*'){g.beginPath();g.moveTo(-4,0);g.lineTo(4,0);g.moveTo(0,-4);g.lineTo(0,4);g.stroke();}
      else if(p.mk==='o'){g.strokeRect(-3,-3,6,6);}else g.fillRect(-2,-2,4,4);}
    g.fillStyle=p.color;g.textAlign='left';g.textBaseline='middle';
    L.forEach((l,k)=>g.fillText(l,x0,y0+lh*(k+0.5)));
    g.restore();});
  g.restore();};
if(window.NL3X){const oa=NL3X.ann;NL3X.ann=function(g,ax,W,H){if(oa)oa(g,ax,W,H);drawTexts(g,ax);};}
/* ------------------------------------------------------------------ handle properties */
const eg=NL3H.eget,es=NL3H.eset;
NL3H.eget=function(ax,p,key,u){
  if(p&&p.t==='txt'){
    switch(key){
      case 'type':return u.STR('text');
      case 'string':return u.STR(p.str);
      case 'position':return u.mat(1,3,[p.x,p.y,p.z]);
      case 'fontsize':return u.S(p.fs);
      case 'color':return u.STR(p.color);
      case 'fontweight':return u.STR(p.fw);
      case 'horizontalalignment':return u.STR(p.ha);
      case 'verticalalignment':return u.STR(p.va);
      case 'rotation':return u.S(p.rot||0);
      case 'backgroundcolor':return u.STR(p.bg||'none');
      case 'edgecolor':return u.STR(p.edge||'none');
      case 'marker':return u.STR(p.mk||'none');
      case 'visible':return u.STR(p.hidden?'off':'on');
      case 'tag':return u.STR(p.tag||'');}}
  return eg(ax,p,key,u);};
NL3H.eset=function(ax,p,key,v,u){
  if(p&&p.t==='txt'){
    if(key==='type')return false;
    if(KEYS.indexOf(key)>=0){setProp(p,key,v,'set');Hooks.fig();return true;}
    return false;}
  return es(ax,p,key,v,u);};
const del0=F.delete;
F.delete=a=>{if(a.length&&a[0]&&a[0].gh==='entity3'&&a[0].p&&a[0].p.t==='txt'){const h=a[0],i=(h.ax.txt3||[]).indexOf(h.p);if(i>=0)h.ax.txt3.splice(i,1);Hooks.fig();return null;}return del0(a);};
const ag=NL3H.aget;
NL3H.aget=function(ax,key,u){
  if(key==='textcount')return u.S(ax.txt3?ax.txt3.length:0);
  return ag(ax,key,u);};
/* ------------------------------------------------------------------ tests */
const t=(c,e)=>nlTest('3d-plan5-step12',c,e);
const S0='clf(); [X,Y,Z]=peaks(25); surf(X,Y,Z); ';
const OUT=w=>'exportgraphics(gcf(),\"'+w+'\",\"Download\",\"off\"); i=exportinfo(); disp(i.bytes>500)';
if(window.nlTest){
 t(S0+'h=text(0,0,8,\"peak\"); disp(h.string)','peak');
 t(S0+'text(0,0,8,\"peak\"); a=gca(); disp(a.textcount)','1');
 t(S0+'h=text(0,0,8,\"peak\"); disp(h.type)','text');
 t(S0+'h=text(1,2,3,\"p\"); disp(h.position)','2');
 t(S0+'h=text(1,2,3,\"p\"); disp(h.position(3))','3');
 t(S0+'h=text(0,0,8,\"p\"); disp(h.fontsize)','12');
 t(S0+'h=text(0,0,8,\"p\",\"FontSize\",18); disp(h.fontsize)','18');
 t(S0+'h=text(0,0,8,\"p\",\"Color\",\"r\"); disp(h.color)','#d62728');
 t(S0+'h=text(0,0,8,\"p\",\"Color\",[0 0 1]); disp(h.color)','#0000ff');
 t(S0+'h=text(0,0,8,\"p\",\"Color\",\"#336699\"); disp(h.color)','#336699');
 t(S0+'h=text(0,0,8,\"p\",\"FontWeight\",\"bold\"); disp(h.fontweight)','bold');
 t(S0+'h=text(0,0,8,\"p\"); disp(h.horizontalalignment)','left');
 t(S0+'h=text(0,0,8,\"p\",\"HorizontalAlignment\",\"center\"); disp(h.horizontalalignment)','center');
 t(S0+'h=text(0,0,8,\"p\"); disp(h.verticalalignment)','middle');
 t(S0+'h=text(0,0,8,\"p\",\"VerticalAlignment\",\"top\"); disp(h.verticalalignment)','top');
 t(S0+'h=text(0,0,8,\"p\",\"Rotation\",45); disp(h.rotation)','45');
 t(S0+'h=text(0,0,8,\"p\",\"BackgroundColor\",\"y\"); disp(h.backgroundcolor)','#c9a000');
 t(S0+'h=text(0,0,8,\"p\"); disp(h.backgroundcolor)','none');
 t(S0+'h=text(0,0,8,\"p\",\"EdgeColor\",\"k\"); disp(h.edgecolor)','#000000');
 t(S0+'h=text(0,0,8,\"p\",\"Marker\",\"o\"); disp(h.marker)','o');
 t(S0+'h=text(0,0,8,\"p\",\"Visible\",\"off\"); disp(h.visible)','off');
 t(S0+'h=text(0,0,8,\"p\",\"Tag\",\"lbl\"); disp(h.tag)','lbl');
 t(S0+'h=text(0,0,8,\"p\",\"Interpreter\",\"none\"); disp(h.string)','p');
 t(S0+'h=text(0,0,8,\"a\"); h.string=\"b\"; disp(h.string)','b');
 t(S0+'h=text(0,0,8,\"a\"); set(h,\"FontSize\",20); disp(h.fontsize)','20');
 t(S0+'h=text(0,0,8,\"a\"); h.position=[1 1 1]; disp(h.position(1))','1');
 t(S0+'h=text(0,0,8,\"a\"); h.color=\"b\"; disp(h.color)','#1f3fff');
 t(S0+'h=text(0,0,8,\"a\"); delete(h); a=gca(); disp(a.textcount)','0');
 t(S0+'text([0 1],[0 1],[8 9],[\"p\",\"q\"]); a=gca(); disp(a.textcount)','2');
 t(S0+'text([0 1 2],[0 1 2],[8 9 7],\"same\"); a=gca(); disp(a.textcount)','3');
 t(S0+'text([0 1 2],[0 1 2],[8 9 7],{\"u\",\"v\",\"w\"}); a=gca(); disp(a.textcount)','3');
 t(S0+'text(0,0,8,\"x\"); text(1,1,1,\"y\"); a=gca(); disp(a.textcount)','2');
 t(S0+'text(0,0,\"flat\"); a=gca(); disp(a.textcount)','1');
 t(S0+'text(0,0,8,\"p\"); clf(); [X,Y,Z]=peaks(); surf(X,Y,Z); a=gca(); disp(a.textcount)','0');
 t('clf(); text(1,2,3,\"fresh\"); a=gca(); disp(a.textcount)','1');
 t(S0+'text(0,0,8,\"peak\",\"FontSize\",14,\"Color\",\"r\",\"HorizontalAlignment\",\"center\",\"BackgroundColor\",\"w\",\"EdgeColor\",\"k\",\"Marker\",\"o\"); '+OUT('t1.png'),'T');
 t(S0+'text(0,0,8,\"peak\",\"Rotation\",30); '+OUT('t2.svg'),'T');
 t(S0+'text(0,0,8,\"two\\nlines\"); '+OUT('t3.png'),'T');
 t(S0+'text(0,0,8,\"p\"); view(10,70); '+OUT('t4.pdf'),'T');
 t(S0+'text(0,0,8,\"p\"); camproj(\"perspective\"); '+OUT('t5.png'),'T');
 t('clf(); plot3(1:5,1:5,1:5); text(3,3,3,\"mid\",\"Marker\",\"x\"); '+OUT('t6.png'),'T');
 t('clf(); plot(1:3); text(1,2,\"two-d\"); disp(1)','1');
 t('clf(); plot(1:3); try, text(1,2,3,\"no\"); catch, disp(lasterror()); end','needs 3-D axes');
 t(S0+'try, text(0,0,8,\"p\",\"FontSize\",1); catch, disp(lasterror()); end','between 4 and 100');
 t(S0+'try, text(0,0,8,\"p\",\"Color\",\"pinkish\"); catch, disp(lasterror()); end','unknown colour');
 t(S0+'try, text(0,0,8,\"p\",\"FontWeight\",\"heavy\"); catch, disp(lasterror()); end','normal');
 t(S0+'try, text(0,0,8,\"p\",\"HorizontalAlignment\",\"mid\"); catch, disp(lasterror()); end','left, center or right');
 t(S0+'try, text(0,0,8,\"p\",\"VerticalAlignment\",\"mid\"); catch, disp(lasterror()); end','top, middle');
 t(S0+'try, text(0,0,8,\"p\",\"Marker\",\"q\"); catch, disp(lasterror()); end','Marker must be');
 t(S0+'try, text(0,0,8,\"p\",\"Visible\",\"maybe\"); catch, disp(lasterror()); end','on\" or \"off');
 t(S0+'try, text(0,0,8,\"p\",\"Bogus\",1); catch, disp(lasterror()); end','unknown property');
 t(S0+'try, text(0,0,8,\"p\",\"FontSize\"); catch, disp(lasterror()); end','Name, Value pairs');
 t(S0+'try, text(%nan,0,8,\"p\"); catch, disp(lasterror()); end','finite');
 t(S0+'try, text([0 1],[0 1 2],[8 9],\"p\"); catch, disp(lasterror()); end','same length');
 t(S0+'try, text([0 1],[0 1],[8 9],{\"a\",\"b\",\"c\"}); catch, disp(lasterror()); end','one string, or 2 strings');
 t(S0+'h=text(0,0,8,\"a\"); try, h.position=[1 2]; catch, disp(lasterror()); end','Position must be');
 t(S0+'h=text(0,0,8,\"a\"); try, h.fontsize=500; catch, disp(lasterror()); end','between 4 and 100');
}
addHelp(`cat:3D graphics
text3d|text(x,y,z,\"string\" [, Name,Value ...]) / h = text(...)|Puts text at a point of the 3-D data space (it follows rotation, zoom and perspective). x, y, z may be vectors with one string or one string per point (a cell or string matrix). Properties: String, Position [x y z], FontSize (4 to 100), Color, FontWeight (normal or bold), HorizontalAlignment (left, center, right), VerticalAlignment (top, middle, bottom, baseline), Rotation (degrees on the screen), BackgroundColor, EdgeColor, Marker (a dot at the anchor), Visible, Tag. The handle h reads and sets them (h.fontsize = 16, set(h,\"Color\",\"r\")), delete(h) removes the text. The axes property textcount gives the number of texts. A text does not change the axes limits.|[X,Y,Z]=peaks(); surf(X,Y,Z); text(0,0,8,\"peak\",\"HorizontalAlignment\",\"center\",\"Marker\",\"o\")
`);
addDemo('demo_step196_text3d.sce',`// Step 196: text in 3-D axes
clf();
[X,Y,Z] = peaks(40);
surf(X, Y, Z); view(35,30);
text(0.0, 1.6, 8.1, \"global peak\", \"HorizontalAlignment\", \"center\", \"FontWeight\", \"bold\", \"Marker\", \"o\", \"Color\", \"r\");
text([-1.5 1.2], [0 -1.6], [-6 -6.5], {\"valley A\", \"valley B\"}, \"BackgroundColor\", \"w\", \"EdgeColor\", \"k\");
h = text(0, -3, 0, \"rotated label\", \"Rotation\", 20, \"FontSize\", 14);
h.color = \"b\";
xlabel(\"x\"); ylabel(\"y\"); zlabel(\"z\");
a = gca();
disp(a.textcount);
`);
addNews('Step 196 – 3D plan V 12/20: 3D text','text(x,y,z,\"string\") puts text at a point of the 3-D data space; it follows rotation, zoom and perspective. Vectors with one string or one string per point, FontSize, Color, FontWeight, alignment, Rotation, BackgroundColor, EdgeColor, Marker. text returns a handle whose properties can be read and set; delete(h) removes it. Texts appear in PNG, SVG and PDF exports. See demo_step196_text3d.sce.');
}catch(err){console.error('step196 patch',err);}
})();
