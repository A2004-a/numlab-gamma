/* ===== Step 183 (3D plan II, step 2/20): transparency – alpha(), FaceAlpha / EdgeAlpha, sorted alpha blending, Name,Value pairs in plot calls: surf(X,Y,Z,"FaceAlpha",0.5,"EdgeColor","none") ===== */
(function(){
try{
const R=window.NLRaster;
/* 1. renderer: opaque faces first (z-buffered), then see-through faces back to front */
if(R&&!R.__a183){
  const oldRender=R.render;
  const rgba=(c,a)=>'rgba('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+','+a+')';
  R.render=function(items,w,h,sc){
    let has=false;for(const it of items)if(it.k==='poly'&&(it.alpha!=null&&it.alpha<1||it.ealpha!=null&&it.ealpha<1)){has=true;break;}
    if(!has)return oldRender(items,w,h,sc);
    const opaque=[],trans=[],rest=[];
    for(const it of items){
      if(it.k!=='poly'){rest.push(it);continue;}
      const clear=it.alpha!=null&&it.alpha<1;
      if(it.ealpha!=null&&it.ealpha<1&&it.stroke){const c=R.col(it.stroke);it.stroke=rgba(c,(c[3]==null?1:c[3])*it.ealpha);}
      if(clear){
        const same=it.stroke===it.fill;
        const c=R.col(it.fill);const a=it.alpha;
        it.fill=rgba(c,a);
        if(it.cols)it.cols=it.cols.map(q=>{const k=R.col(q);return rgba(k,a);});
        if(same)it.lw=0;
        trans.push(it);
      }else opaque.push(it);}
    trans.sort((a,b)=>b.d-a.d);
    return oldRender(opaque.concat(trans,rest),w,h,sc);};
  R.__a183=1;
}
/* renderer self-check: a half-transparent blue sheet in front of / behind an opaque red one */
F.nl3dalphacheck=a=>{
  const red=z=>({k:'poly',pts:[[10,10,z],[90,10,z],[90,90,z],[10,90,z]],fill:'#ff0000',stroke:null,lw:0,d:z});
  const blue=z=>({k:'poly',pts:[[10,10,z],[90,10,z],[90,90,z],[10,90,z]],fill:'#0000ff',stroke:null,lw:0,alpha:0.5,d:z});
  const px=(B,x,y)=>{const o=(y*100+x)*4;return[B.col[o],B.col[o+1],B.col[o+2],B.col[o+3]];};
  const f=px(R.render([red(2),blue(1)],100,100,1),50,50);   /* blue in front: mix */
  const g=px(R.render([blue(2),red(1)],100,100,1),50,50);   /* blue hidden behind red */
  const ok=Math.abs(f[0]-127)<3&&Math.abs(f[2]-127)<3&&g[0]===255&&g[2]===0;
  return BOOL(ok);};
/* 2. alpha(x) / alpha(h,x) */
const faces=ax=>(ax.is3d&&ax.sc3||[]).filter(p=>p.t==='surf'||p.t==='fac');
F.alpha=a=>{
  const ax=AX();let tgt=null,v=null;
  for(const x of a){if(x&&x.gh==='entity3')tgt=[x.p];else if(isStr(x)){const s=x.str.toLowerCase();if(s==='opaque')v=1;else if(s==='clear')v=0;else throw Error('alpha: unknown option "'+x.str+'" (use a number from 0 to 1, "opaque" or "clear")');}else if(x&&x.d)v=x.d[0];}
  if(v===null)return S(faces(ax).length?(faces(ax)[0].alpha==null?1:faces(ax)[0].alpha):1);
  if(!(v>=0&&v<=1))throw Error('alpha: the value must be between 0 and 1');
  (tgt||faces(ax)).forEach(p=>{p.alpha=v;});Hooks.fig();return null;};
if(window.__cmdSyntax)window.__cmdSyntax.add('alpha');
/* 3. Name,Value pairs after the data of any 3-D plot call */
const NV=new Set(['facecolor','edgecolor','facealpha','edgealpha','linewidth','linestyle','marker','markersize','displayname','tag','facelighting']);
const NVL=new Set(['color']); /* "color" is only a pair when it is followed by a value and the call is plot3/scatter3/stream*... */
const NAMES=['surf','mesh','surfc','meshc','surfl','plot3d','plot3d1','plot3d2','plot3d3','plot3','scatter3','bar3','stem3','trisurf','trimesh','patch','fill3','meshz','ribbon','waterfall','streamtube','coneplot','sphere','cylinder','ellipsoid','torus','quiver3','comet3','contour3','streamline','slice','fac3d'];
function splitNV(a,nm){
  const pos=[],pairs=[];
  for(let i=0;i<a.length;i++){const x=a[i];
    if(isStr(x)&&i+1<a.length){const k=x.str.toLowerCase();
      if(NV.has(k)||(NVL.has(k)&&(nm==='plot3'||nm==='scatter3'||nm==='stem3'||nm==='quiver3'||nm==='streamline'||nm==='contour3'))){
        /* a lone data string such as "r--" is never a known property name, so this is safe */
        pairs.push([k,a[i+1]]);i++;continue;}}
    pos.push(x);}
  return{pos:pos,pairs:pairs};}
NAMES.forEach(n=>{
  const old=F[n];if(typeof old!=='function'||old.__n183)return;
  const w=function(a){
    if(!a||!a.length||!a.some(x=>isStr(x)))return old(a);
    const sp=splitNV(a,n);if(!sp.pairs.length)return old(a);
    const ax0=AX(),before=new Set(ax0.sc3||[]);
    const r=old(sp.pos);
    const ax=AX();if(!ax.sc3)return r;
    const fresh=ax.sc3.filter(p=>!before.has(p));
    const u={bool:v=>isStr(v)?/^(on|true|t|1)$/i.test(v.str):!!v.d[0],toS:toS,isStr:isStr,colOf:(v)=>{
      /* reuse the handle code's colour parser through a throw-away handle property */
      const h=F.gce([]);return colorFromValue(v,h);}};
    fresh.forEach(p=>sp.pairs.forEach(([k,v])=>{
      if(k==='facelighting')return;
      if(!NL3H.eset(ax,p,k,v,u))throw Error(n+': the property "'+k+'" cannot be set on this kind of plot');}));
    Hooks.fig();return r;};
  w.__n183=1;F[n]=w;});
/* colour parser: names / hex / [r g b] -> css text (same rules as set(h,"color",...)) */
function colorFromValue(v){
  if(isStr(v)){const s=v.str.toLowerCase();
    const N={black:'#000000',white:'#ffffff',red:'#ff0000',green:'#00a000',blue:'#0000ff',cyan:'#00c8ff',magenta:'#ff00ff',yellow:'#e0a000',gray:'#808080',grey:'#808080',orange:'#ff8000'};
    if(N[s])return N[s];if(/^#[0-9a-f]{6}$/.test(s))return s;
    const C={r:'#ff0000',g:'#00a000',b:'#0000ff',c:'#00c8ff',m:'#ff00ff',y:'#e0a000',k:'#000000',w:'#ffffff'};if(C[s])return C[s];
    throw Error('Unknown color: '+v.str);}
  if(v.d.length>=3){const q=v.d.slice(0,3).map(x=>Math.max(0,Math.min(255,Math.round(x<=1&&v.d.every(y=>y<=1)?x*255:x))));return '#'+q.map(x=>x.toString(16).padStart(2,'0')).join('');}
  const P=['#000000','#0000ff','#00a000','#00c8ff','#ff0000','#ff00ff','#e0a000','#ffffff'];return P[(v.d[0]|0)-1]||'#000000';}
/* tests */
const t=(c,e)=>nlTest('3d-step183',c,e);
if(window.nlTest){
 t('disp(nl3dalphacheck())','T');
 t('clf(); h=surf(peaks()); alpha(0.3); disp(h.facealpha)','0.3');
 t('clf(); h=surf(peaks()); alpha(h,0.6); disp(alpha())','0.6');
 t('clf(); surf(peaks()); alpha clear; disp(alpha())','0');
 t('clf(); surf(peaks()); alpha opaque; disp(alpha())','1');
 t('clf(); h=surf(peaks(),"FaceAlpha",0.5,"EdgeColor","none"); disp(h.facealpha); disp(h.edgecolor)','none');
 t('clf(); h=plot3(1:3,1:3,1:3,"LineWidth",4); disp(h.thickness)','4');
 t('clf(); h=plot3(1:3,1:3,1:3,"r--","Marker","o"); disp(h.marker)','o');
 t('clf(); h=scatter3(1:4,1:4,1:4,"MarkerSize",9); disp(h.markersize)','9');
 t('clf(); [X,Y]=meshgrid(-2:0.5:2); h=mesh(X,Y,X.*Y,"EdgeColor",[0 0 1]); disp(h.edgecolor)','#0000ff');
 t('clf(); try, alpha(1.5); catch, disp(lasterror()); end','between 0 and 1');
 t('clf(); try, surf(peaks(),"FaceAlpha",3); catch, disp(lasterror()); end','between 0 and 1');
 t('clf(); h=surf(peaks(),"DisplayName","hill"); disp(h.displayname)','hill');
 t('clf(); t=0:0.1:1; plot3(t,t,t,"Color","g"); disp(1)','1');
 t('clf(); h=surfc(peaks(),"FaceAlpha",0.4); disp(h.facealpha)','0.4');
}
addHelp(`cat:3D graphics
alpha|alpha(a) / alpha(h,a) / alpha("clear"|"opaque") / a = alpha()|Sets the transparency of every surface or patch in the current axes (0 = invisible, 1 = opaque), or of one handle. See-through faces are blended back to front over the opaque ones.|clf(); surf(peaks()); alpha(0.5)
FaceAlpha|surf(X,Y,Z,"FaceAlpha",0.5,"EdgeColor","none")|Name,Value pairs after the data of any 3-D plot call: FaceColor, EdgeColor, FaceAlpha, EdgeAlpha, LineWidth, LineStyle, Marker, MarkerSize, DisplayName, Tag (and Color for lines and points).|clf(); h=surf(peaks(),"FaceAlpha",0.6,"EdgeColor","none"); disp(h.facealpha)`);
addDemo('demo_step183_transparency.sce',`// Step 183: transparent surfaces
clf();
[X,Y] = meshgrid(-2:0.1:2);
Z1 = X.^2 + Y.^2 - 2;
Z2 = 2 - X.^2 - Y.^2;
surf(X,Y,Z1,"FaceAlpha",0.55,"EdgeColor","none");
hold on
surf(X,Y,Z2,"FaceAlpha",0.55,"EdgeColor","none");
plot3(cos(0:0.1:2*%pi), sin(0:0.1:2*%pi), 0*(0:0.1:2*%pi), "k", "LineWidth", 3);
hold off
title("two see-through surfaces");
`);
addNews('Step 183 – 3D plan II 2/20: transparency','alpha(0.5), FaceAlpha / EdgeAlpha, depth-sorted alpha blending over opaque surfaces, and Name,Value pairs in every 3-D plot call: surf(X,Y,Z,"FaceAlpha",0.5,"EdgeColor","none"). See demo_step183_transparency.sce.');
}catch(err){console.error('step183 patch',err);}
})();

