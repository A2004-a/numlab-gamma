/* ===== Step 182 (3D plan II, step 1/20): graphics handles for every 3-D plot – h = surf(...), h.facecolor / edgecolor / facealpha / linewidth / marker / xdata / zdata ..., set(h,"EdgeColor","none"); command syntax for lighting / material / colorbar ===== */
(function(){
try{
const numOK=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const FN=['surf','mesh','surfc','meshc','surfl','plot3d','plot3d1','plot3d2','plot3d3','fplot3d','fplot3d1','contour3','contour3d','fcontour','plot3','param3d','param3d1','scatter3','bar3','stem3','pie3','hist3d','quiver3','comet3','ribbon','waterfall','trisurf','trimesh','patch','fill3','polyline3d','meshz','streamline','streamtube','coneplot','sphere','cylinder','ellipsoid','torus','slice','fac3d','nf3d'];
FN.forEach(n=>{
  const old=F[n];if(typeof old!=='function'||old.__h182)return;
  const w=function(a){
    const ax0=AX(),n0=ax0.sc3?ax0.sc3.length:0,l0=ax0.sc3&&ax0.sc3.length?ax0.sc3[ax0.sc3.length-1]:null;
    const r=old(a);
    if(r!==null&&r!==undefined)return r;
    const ax=AX();
    if(ax.is3d&&ax.sc3&&ax.sc3.length&&(ax!==ax0||ax.sc3.length!==n0||ax.sc3[ax.sc3.length-1]!==l0))return F.gce([]);
    return r;};
  w.__h182=1;F[n]=w;
});
/* every colour is kept as css text; accept names, [r g b] and index */
const cssRgb=s=>{const m=/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(s||'');return m?[parseInt(m[1],16),parseInt(m[2],16),parseInt(m[3],16)]:null;};
const hexOf=s=>{const m=/rgba?\(([^)]+)\)/.exec(s||'');if(m){const q=m[1].split(',').slice(0,3).map(x=>Math.round(+x));return '#'+q.map(x=>x.toString(16).padStart(2,'0')).join('');}return s||'#000000';};
const isNone=v=>isStr(v)&&/^none$/i.test(v.str);
const isTok=(v,t)=>isStr(v)&&v.str.toLowerCase()===t;
const mk=(r,c,d)=>M(r,c,d);
const oldGet=NL3H.eget,oldSet=NL3H.eset,oldAget=NL3H.aget,oldAset=NL3H.aset;
NL3H.eget=function(ax,p,key,u){
  const grid=p.X&&p.r&&p.c;
  switch(key){
    case 'facecolor':if(p.mode==='mesh'&&!p.solid&&!p.interp&&p.t==='surf'&&p.faceNone)return u.STR('none');
      return u.STR(p.solid?hexOf(p.solid):(p.interp?'interp':'flat'));
    case 'edgecolor':return u.STR(p.noedge?'none':(p.edgeCol?hexOf(p.edgeCol):'#000000'));
    case 'facealpha':return u.S(p.alpha==null?1:p.alpha);
    case 'edgealpha':return u.S(p.ealpha==null?1:p.ealpha);
    case 'linewidth':return u.S(p.lw||(p.t==='line'?1.6:0.5));
    case 'linestyle':return u.STR(p.dash?'--':'-');
    case 'color':if(p.t==='line'||p.t==='pts')return u.STR(hexOf(p.col||'#1f77b4'));return null;
    case 'marker':return u.STR(p.mk||'none');
    case 'markersize':return u.S(p.sz||6);
    case 'displayname':return u.STR(p.name||'');
    case 'tag':return u.STR(p.tag||'');
    case 'userdata':return p.ud||u.mat(0,0,[]);
    case 'xdata':case 'ydata':case 'zdata':{
      const k=key[0].toUpperCase(),a=p[k]||p[key[0]];if(!a)return null;
      if(grid)return u.mat(p.r,p.c,a.slice());return u.mat(1,a.length,a.slice());}
    case 'cdata':if(p.t==='surf'&&grid)return u.mat(p.r,p.c,p.Z.slice());return null;
    case 'parent':return null;
  }
  return oldGet(ax,p,key,u);};
NL3H.eset=function(ax,p,key,v,u){
  const fig=()=>Hooks.fig();
  switch(key){
    case 'facecolor':
      if(isNone(v)){p.mode='mesh';p.faceNone=true;fig();return true;}
      if(p.faceNone){p.faceNone=false;p.mode='surf';}
      if(isTok(v,'flat')){p.solid=null;p.interp=false;fig();return true;}
      if(isTok(v,'interp')){p.solid=null;p.interp=true;fig();return true;}
      p.solid=hexToRgb(u.colOf(v));p.interp=false;fig();return true;
    case 'edgecolor':
      if(isNone(v)){p.noedge=true;fig();return true;}
      p.noedge=false;if(!isTok(v,'flat')&&!isTok(v,'interp'))p.edgeCol=hexToRgb(u.colOf(v));fig();return true;
    case 'facealpha':{const a=v.d[0];if(!(a>=0&&a<=1))throw Error('set: FaceAlpha must be between 0 and 1');p.alpha=a;fig();return true;}
    case 'edgealpha':{const a=v.d[0];if(!(a>=0&&a<=1))throw Error('set: EdgeAlpha must be between 0 and 1');p.ealpha=a;fig();return true;}
    case 'linewidth':p.lw=Math.max(0.1,v.d[0]);fig();return true;
    case 'linestyle':{const s=isStr(v)?v.str:'-';p.dash=(s==='--'||s===':'||s==='-.');fig();return true;}
    case 'color':if(p.t==='line'||p.t==='pts'){p.col=u.colOf(v);fig();return true;}break;
    case 'marker':{const s=isStr(v)?v.str:'o';p.mk=(s==='none'||!s)?null:s;fig();return true;}
    case 'markersize':p.sz=Math.max(1,v.d[0]);fig();return true;
    case 'displayname':p.name=u.toS(v);fig();return true;
    case 'tag':p.tag=u.toS(v);return true;
    case 'userdata':p.ud=v;return true;
    case 'xdata':case 'ydata':case 'zdata':{
      const k=key[0].toUpperCase(),lo=key[0];
      if(p.X&&p.r&&p.c){
        const n=p.r*p.c;
        if(v.d.length===n)p[k]=v.d.slice();
        else if(k==='X'&&v.d.length===p.c)p.X=Array.from({length:n},(_,q)=>v.d[q%p.c]);
        else if(k==='Y'&&v.d.length===p.r)p.Y=Array.from({length:n},(_,q)=>v.d[Math.floor(q/p.c)]);
        else throw Error('set: '+key+' must have '+n+' elements ('+p.r+'x'+p.c+')');
      }else{
        const cur=p[lo]||p[k];if(!cur)return false;
        if(v.d.length!==cur.length&&p.t!=='line'&&p.t!=='pts')throw Error('set: '+key+' must keep '+cur.length+' elements');
        p[lo]=v.d.slice();
      }
      if(p.t==='surf'&&k==='Z'){const f=p.Z.filter(isFinite);if(f.length)ax.crange=[NLMXMIN(f),NLMXMAX(f)];}
      fig();return true;}
    case 'cdata':return false;
  }
  return oldSet(ax,p,key,v,u);};
/* css rgb() text for the renderer (it shades 'rgb(r,g,b)' strings) */
function hexToRgb(h,k){const c=cssRgb(h);if(!c)return h;const f=k==null?1:k;return 'rgb('+c.map(x=>Math.round(x*f)).join(',')+')';}
/* axes: xlim / ylim / zlim / clim as properties */
NL3H.aget=function(ax,key,u){
  if(ax.is3d){const b=NL3H.bounds(ax);
    if(key==='xlim')return u.mat(1,2,[b[0],b[1]]);if(key==='ylim')return u.mat(1,2,[b[2],b[3]]);if(key==='zlim')return u.mat(1,2,[b[4],b[5]]);
    if(key==='clim'||key==='caxis')return u.mat(1,2,ax.crange?ax.crange.slice():[0,1]);}
  return oldAget(ax,key,u);};
NL3H.aset=function(ax,key,v,u){
  if(ax.is3d&&v&&v.d){
    if(key==='xlim'||key==='ylim'||key==='zlim'){if(v.d.length<2||!(v.d[1]>v.d[0]))throw Error('set: '+key+' must be [min max] with min < max');
      ax[key[0]+'l']=[v.d[0],v.d[1]];Hooks.fig();return true;}
    if(key==='clim'||key==='caxis'){if(v.d.length<2||!(v.d[1]>v.d[0]))throw Error('set: clim must be [min max] with min < max');ax.crange=[v.d[0],v.d[1]];ax.cfixed=true;Hooks.fig();return true;}
  }
  return oldAset(ax,key,v,u);};
/* command syntax:  lighting gouraud / material shiny / colorbar off / rotate3d on */
if(window.__cmdSyntax)['lighting','material','colorbar','rotate3d','camproj','hidden'].forEach(x=>window.__cmdSyntax.add(x));
/* tests */
const t=(c,e)=>nlTest('3d-step182',c,e);
if(window.nlTest){
 t('h=surf(peaks()); disp(h.type)','Plot3d');
 t('clf(); h=plot3(1:3,1:3,1:3); h.thickness=3; disp(h.thickness)','3');
 t('h=surf(peaks()); set(h,"EdgeColor","none"); disp(get(h,"EdgeColor"))','none');
 t('h=surf(peaks()); h.facecolor=[1 0 0]; disp(h.facecolor)','#ff0000');
 t('h=surf(peaks()); h.facecolor="interp"; disp(h.facecolor)','interp');
 t('h=surf(peaks()); h.facecolor="none"; disp(h.facecolor)','none');
 t('h=surf(peaks()); h.facealpha=0.4; disp(h.facealpha)','0.4');
 t('h=surf(peaks()); disp(size(h.zdata))','49.');
 t('clf(); h=scatter3(1:3,1:3,1:3); disp(h.type)','Scatter3d');
 t('clf(); h=mesh(peaks()); disp(h.edgecolor)','#000000');
 t('clf(); surf(peaks()); lighting gouraud; material shiny; disp(7)','7');
 t('clf(); h=plot3(1:3,1:3,1:3); h.zdata=[3 2 1]; disp(h.zdata)','3.');
 t('clf(); h=surf(peaks()); a=gca(); a.xlim=[0 10]; disp(a.xlim)','10');
 t('clf(); h=surf(peaks()); h.tag="s1"; disp(h.tag)','s1');
 t('clf(); h=plot3(1:3,1:3,1:3); set(h,"LineStyle","--","Marker","o"); disp(h.marker)','o');
 t('clf(); h=surf(peaks()); try, h.facealpha=2; catch, disp(lasterror()); end','between 0 and 1');
 t('clf(); h=surf(peaks()); try, h.zdata=[1 2 3]; catch, disp(lasterror()); end','must have');
 t('clf(); h=bar3(rand(3)); disp(typeof(h))','handle');
 t('clf(); surf(peaks()); disp(1)','1');
}
addHelp(`cat:3D graphics
handle properties|h = surf(...); h.facecolor = "r"|Every 3-D plot (surf, mesh, plot3, scatter3, bar3, trisurf, patch, ...) now returns a handle. Properties: facecolor ("flat","interp","none", name or [r g b]), edgecolor, facealpha, edgealpha, linewidth, linestyle, color, marker, markersize, xdata, ydata, zdata, displayname, tag, userdata, visible. Axes: xlim, ylim, zlim, clim.|h=surf(peaks()); h.edgecolor="none"; set(h,"FaceColor","interp"); a=gca(); a.zlim=[-8 10]`);
addDemo('demo_step182_handles.sce',`// Step 182: handles for 3-D plots
clf();
h = surf(peaks());
h.edgecolor = "none";          // no mesh lines
h.facecolor = "interp";        // smooth colours
a = gca();
a.zlim = [-8 10];
title("surf handle: " + h.type);
lighting gouraud
material shiny
`);
addNews('Step 182 – 3D plan II 1/20: handles for every 3-D plot','h = surf(...), mesh, plot3, scatter3, bar3, trisurf, patch ... now return handles with facecolor, edgecolor, facealpha, linewidth, marker, xdata/ydata/zdata, tag and userdata; axes xlim/ylim/zlim/clim; command syntax for lighting, material and colorbar. See demo_step182_handles.sce.');
}catch(err){console.error('step182 patch',err);}
})();

