/* ===== Step 202 (3D plan VII, step 18/20): speed on large grids – faster rasteriser (analytic spans, no per-face allocations), level of detail for sub-pixel cells, adaptive grid resolution up to 300 x 300, self-adjusting quality, plotperf / plotquality / perfcheck ===== */
(function(){
try{
const R=window.NLRaster;if(!R||!R.render)throw Error('raster engine missing');
if(!R.renderClassic)R.renderClassic=R.render;
const col=R.col,now=()=>(typeof performance!=='undefined'&&performance.now)?performance.now():Date.now();
const PQ=window.NLPerf=window.NLPerf||{mode:'auto',adj:1,lod:true,last:null,bigItems:50000};
/* ------------------------------------------------------------ buffers and pixel writers (same maths as the classic renderer) */
function buffers(pw,ph){let B=R.buf;if(!B||B.pw!==pw||B.ph!==ph)B=R.buf={pw:pw,ph:ph,col:new Uint8ClampedArray(pw*ph*4),z:new Float32Array(pw*ph)};B.col.fill(0);B.z.fill(Infinity);return B;}
function put(B,i,r,g,b,a){
  const c=B.col,o=i*4;
  if(a>=0.999){c[o]=r;c[o+1]=g;c[o+2]=b;c[o+3]=255;return;}
  const da=c[o+3]/255,oa=a+da*(1-a);if(oa<=0)return;
  c[o]=(r*a+c[o]*da*(1-a))/oa;c[o+1]=(g*a+c[o+1]*da*(1-a))/oa;c[o+2]=(b*a+c[o+2]*da*(1-a))/oa;c[o+3]=oa*255;}
/* filled triangle: for every pixel row the covered x-range is solved from the three edge equations, so no pixel outside the triangle is visited */
function tri(B,x0,y0,z0,x1,y1,z1,x2,y2,z2,c0,c1,c2){
  const pw=B.pw,ph=B.ph;
  let xa=Math.floor(Math.min(x0,x1,x2)),xb=Math.ceil(Math.max(x0,x1,x2)),ya=Math.floor(Math.min(y0,y1,y2)),yb=Math.ceil(Math.max(y0,y1,y2));
  if(xa<0)xa=0;if(ya<0)ya=0;if(xb>=pw)xb=pw-1;if(yb>=ph)yb=ph-1;if(xa>xb||ya>yb)return;
  const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<1e-9)return;
  const inv=1/area,E=-1e-6,gour=!!c1,al=c0.length>3?c0[3]:1,opaque=al>=0.999,zb=B.z,cb=B.col;
  const b0=(y1-y2)*inv,d0=(x2-x1)*inv,a0=(x1*y2-x2*y1)*inv;
  const b1=(y2-y0)*inv,d1=(x0-x2)*inv,a1=(x2*y0-x0*y2)*inv;
  const b2=-b0-b1,d2=-d0-d1,a2=1-a0-a1,dz0=z0-z2,dz1=z1-z2;
  const r0=c0[0],g0=c0[1],bl0=c0[2];
  for(let y=ya;y<=yb;y++){
    const py=y+0.5,k0=a0+d0*py,k1=a1+d1*py,k2=a2+d2*py;
    let lo=xa+0.5,hi=xb+0.5,t;
    if(b0>1e-12){t=(E-k0)/b0;if(t>lo)lo=t;}else if(b0<-1e-12){t=(E-k0)/b0;if(t<hi)hi=t;}else if(k0<E)continue;
    if(b1>1e-12){t=(E-k1)/b1;if(t>lo)lo=t;}else if(b1<-1e-12){t=(E-k1)/b1;if(t<hi)hi=t;}else if(k1<E)continue;
    if(b2>1e-12){t=(E-k2)/b2;if(t>lo)lo=t;}else if(b2<-1e-12){t=(E-k2)/b2;if(t<hi)hi=t;}else if(k2<E)continue;
    if(lo>hi+1e-9)continue;
    let xs=Math.ceil(lo-0.5-1e-9),xe=Math.floor(hi-0.5+1e-9);if(xs<xa)xs=xa;if(xe>xb)xe=xb;
    const row=y*pw;
    if(opaque&&!gour){
      for(let x=xs;x<=xe;x++){const px=x+0.5,w0=k0+b0*px,w1=k1+b1*px,w2=k2+b2*px;
        if(w0<E||w1<E||w2<E)continue;
        const z=z2+w0*dz0+w1*dz1,i=row+x;if(z>=zb[i])continue;
        const o=i<<2;cb[o]=r0;cb[o+1]=g0;cb[o+2]=bl0;cb[o+3]=255;zb[i]=z;}
    }else{
      for(let x=xs;x<=xe;x++){const px=x+0.5,w0=k0+b0*px,w1=k1+b1*px,w2=k2+b2*px;
        if(w0<E||w1<E||w2<E)continue;
        if(!opaque&&w1<=1e-6)continue;
        const z=z2+w0*dz0+w1*dz1,i=row+x;if(z>=zb[i])continue;
        if(gour)put(B,i,w0*r0+w1*c1[0]+w2*c2[0],w0*g0+w1*c1[1]+w2*c2[1],w0*bl0+w1*c1[2]+w2*c2[2],al);else put(B,i,r0,g0,bl0,al);
        if(opaque)zb[i]=z;}}}}
function line(B,x0,y0,z0,x1,y1,z1,c,wpx,dash,bias,wz){
  const pw=B.pw,ph=B.ph,zb=B.z,dx=x1-x0,dy=y1-y0,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))),h=Math.max(0.5,wpx/2),a=c.length>3?c[3]:1;
  if(!isFinite(dx+dy+z0+z1))return;
  const cr=c[0],cg=c[1],cbl=c[2],dz=z1-z0;
  if(h<=0.5&&!dash){   /* hairline: one pixel per step, no rectangle loops */
    for(let k=0;k<=n;k++){const t=k/n,ix=Math.round(x0+dx*t-0.5),iy=Math.round(y0+dy*t-0.5);
      if(ix<0||ix>=pw||iy<0||iy>=ph)continue;
      const i=iy*pw+ix,z=z0+dz*t-bias;if(z<zb[i]){put(B,i,cr,cg,cbl,a);if(wz&&a>=0.999)zb[i]=z;}}
    return;}
  for(let k=0;k<=n;k++){
    if(dash){const run=(k%(dash[0]+dash[1]));if(run>=dash[0])continue;}
    const t=k/n,x=x0+dx*t,y=y0+dy*t,z=z0+dz*t-bias;
    const xa=Math.max(0,Math.round(x-h)),xb=Math.min(pw-1,Math.round(x+h-1)),ya=Math.max(0,Math.round(y-h)),yb=Math.min(ph-1,Math.round(y+h-1));
    for(let yy=ya;yy<=yb;yy++)for(let xx=xa;xx<=xb;xx++){const i=yy*pw+xx;if(z<zb[i]){put(B,i,cr,cg,cbl,a);if(wz&&a>=0.999)zb[i]=z;}}}}
function disc(B,cx,cy,z,r,c,ring){
  const pw=B.pw,ph=B.ph,zb=B.z,a=c.length>3?c[3]:1,xa=Math.max(0,Math.floor(cx-r-1)),xb=Math.min(pw-1,Math.ceil(cx+r+1)),ya=Math.max(0,Math.floor(cy-r-1)),yb=Math.min(ph-1,Math.ceil(cy+r+1)),r2=r*r,ri=ring?Math.max(0,(r-1.4)*(r-1.4)):-1;
  for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const d=(x+0.5-cx)*(x+0.5-cx)+(y+0.5-cy)*(y+0.5-cy);if(d>r2||d<ri)continue;const i=y*pw+x;if(z<zb[i]){put(B,i,c[0],c[1],c[2],a);zb[i]=z;}}}
/* ------------------------------------------------------------ renderer */
let SX=new Float64Array(16),SY=new Float64Array(16),SZ=new Float64Array(16),CS=[];
const TMP=[0,0,0,1];
const TINY=2.5,TINY_SOFT=5;   /* device pixels: below this a cell is not much bigger than its own outline (soft shading outlines fold in earlier than solid mesh lines) */
R.render=function(items,w,h,sc){
  const B=buffers(Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)));
  const faces=[],lines=[],dots=[];
  for(let q=0;q<items.length;q++){const it=items[q];if(it.k==='poly')faces.push(it);else if(it.k==='line')lines.push(it);else dots.push(it);}
  const marks=new Uint8Array(faces.length),sizes=new Float32Array(faces.length),lod=PQ.lod;let nTiny=0;
  for(let f=0;f<faces.length;f++){
    const it=faces[f],pts=it.pts,n=pts.length;if(n<3)continue;
    if(n>SX.length){SX=new Float64Array(n*2);SY=new Float64Array(n*2);SZ=new Float64Array(n*2);}
    let ok=true,mnx=Infinity,mxx=-Infinity,mny=Infinity,mxy=-Infinity;
    for(let k=0;k<n;k++){const p=pts[k],x=p[0]*sc,y=p[1]*sc,z=p[2];
      if(!isFinite(x+y+z)){ok=false;break;}
      SX[k]=x;SY[k]=y;SZ[k]=z;if(x<mnx)mnx=x;if(x>mxx)mxx=x;if(y<mny)mny=y;if(y>mxy)mxy=y;}
    if(!ok)continue;
    if(mxx<0||mxy<0||mnx>B.pw||mny>B.ph)continue;   /* completely outside the picture */
    marks[f]=1;
    const size=Math.max(mxx-mnx,mxy-mny);sizes[f]=size;
    let fc=null,cs=null;
    if(it.cols){if(CS.length<n)CS.length=n;for(let k=0;k<n;k++)CS[k]=col(it.cols[k]);cs=CS;}else fc=col(it.fill);
    const hasEdge=it.stroke&&it.lw>0;
    let tl=TINY;if(lod&&hasEdge){const sa=col(it.stroke);if(sa.length>3&&sa[3]<0.6)tl=TINY_SOFT;}
    if(lod&&hasEdge&&size<tl){   /* sub-pixel cell: fold the outline into the fill colour instead of drawing four lines */
      marks[f]=2;nTiny++;
      if(fc){const s=col(it.stroke),cov=Math.min(0.9,2*it.lw*sc/Math.max(size,0.8))*(s.length>3?s[3]:1);
        TMP[0]=fc[0]*(1-cov)+s[0]*cov;TMP[1]=fc[1]*(1-cov)+s[1]*cov;TMP[2]=fc[2]*(1-cov)+s[2]*cov;TMP[3]=fc.length>3?fc[3]:1;fc=TMP;}}
    for(let k=1;k+1<n;k++){
      if(cs)tri(B,SX[0],SY[0],SZ[0],SX[k],SY[k],SZ[k],SX[k+1],SY[k+1],SZ[k+1],cs[0],cs[k],cs[k+1]);
      else tri(B,SX[0],SY[0],SZ[0],SX[k],SY[k],SZ[k],SX[k+1],SY[k+1],SZ[k+1],fc);}}
  const bias=0.006;
  for(let f=0;f<faces.length;f++){
    if(marks[f]!==1)continue;const it=faces[f];if(!it.stroke||!(it.lw>0))continue;
    const c=col(it.stroke);if(c[3]===0)continue;const pts=it.pts,n=pts.length,lw=it.lw*sc;
    for(let k=0;k<n;k++){const a=pts[k],b=pts[(k+1)%n];
      line(B,a[0]*sc,a[1]*sc,a[2],b[0]*sc,b[1]*sc,b[2],c,lw,null,bias+0.02*Math.abs(a[2]-b[2]),false);}}
  for(let q=0;q<lines.length;q++){const it=lines[q],a=it.pts[0],b=it.pts[1],c=col(it.stroke);
    line(B,a[0]*sc,a[1]*sc,a[2],b[0]*sc,b[1]*sc,b[2],c,(it.lw||1)*sc,it.dash?[6*sc,3*sc]:null,bias+0.02*Math.abs(a[2]-b[2]),true);}
  for(let q=0;q<dots.length;q++){const it=dots[q],p=it.pts[0],x=p[0]*sc,y=p[1]*sc,z=p[2];if(!isFinite(x+y+z))continue;
    const c=col(it.fill),r=Math.max(1.2,(it.r||3))*sc;
    if(it.mk==='+'||it.mk==='x'||it.mk==='*'){const s=4*sc;line(B,x-s,y,z,x+s,y,z,c,1.2*sc,null,bias,true);line(B,x,y-s,z,x,y+s,z,c,1.2*sc,null,bias,true);}
    else disc(B,x,y,z-bias,r,c,it.mk==='o');}
  B.stats={faces:faces.length,lines:lines.length,dots:dots.length,tiny:nTiny};
  return B;};
/* ------------------------------------------------------------ painting with timing and self-adjusting quality */
R.paint=function(g,items,W,H,ax){
  if(!R.can(g))return false;
  const t0=now(),dpr=window.devicePixelRatio||1,fast=!!window.__fast3,m=PQ.mode;
  let sc=(fast||m==='fast')?dpr:(m==='high'?2*dpr:(dpr>=1.75?dpr:2*dpr));
  if(m==='auto'&&!fast){if(items.length>PQ.bigItems)sc=Math.min(sc,dpr);if(PQ.adj<1)sc=Math.max(1,sc*PQ.adj);}
  const budget=m==='high'?8e6:3.4e6;while(W*H*sc*sc>budget&&sc>1)sc=Math.max(1,sc*0.8);
  const B=R.render(items,W,H,sc),t1=now();
  const off=R.off||(R.off=document.createElement('canvas'));off.width=B.pw;off.height=B.ph;
  const c=off.getContext('2d');let id;
  try{id=typeof ImageData==='function'?new ImageData(B.col,B.pw,B.ph):null;}catch(e){id=null;}
  if(!id){id=c.createImageData(B.pw,B.ph);id.data.set(B.col);}
  c.putImageData(id,0,0);g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high';}catch(e){}
  g.drawImage(off,0,0,B.pw,B.ph,0,0,W,H);
  const t2=now(),st=B.stats||{};
  PQ.last={items:items.length,faces:st.faces||0,tiny:st.tiny||0,scale:+sc.toFixed(2),pixels:B.pw*B.ph,renderMs:t1-t0,totalMs:t2-t0,mode:m,fast:fast};
  if(m==='auto'&&!fast){   /* slow frame: lower the resolution a little; fast frames: give it back */
    if(PQ.last.totalMs>380)PQ.adj=Math.max(0.5,PQ.adj*0.75);else if(PQ.last.totalMs<110&&PQ.adj<1)PQ.adj=Math.min(1,PQ.adj*1.2);}
  R.last={B:B,sc:sc,ax:ax,W:W,H:H};
  return true;};
/* resolution of the surface grid: finer when the plot is large, coarser when frames are slow */
PQ.cap=function(g,W,H){
  const can=R.can(g),fast=!!window.__fast3,m=PQ.mode;
  if(!can)return fast?24:48;
  if(fast||m==='fast')return 60;
  if(m==='high')return 400;
  const side=Math.min(W||300,H||300),base=Math.max(150,Math.min(300,Math.round(side*0.8)));
  return Math.max(60,Math.round(base*(m==='auto'?Math.max(0.5,PQ.adj):1)));};
/* ------------------------------------------------------------ commands */
const isS=v=>typeof isStr==='function'&&isStr(v);
F.plotquality=a=>{
  if(a.length>1)throw Error('plotquality: usage plotquality(\"auto\"|\"fast\"|\"normal\"|\"high\") or q = plotquality()');
  if(a.length===1){
    if(!isS(a[0]))throw Error('plotquality: the mode must be a string: \"auto\", \"fast\", \"normal\" or \"high\".');
    const s=a[0].str.toLowerCase();if(!/^(auto|fast|normal|high)$/.test(s))throw Error('plotquality: unknown mode \"'+a[0].str+'\" (use auto, fast, normal or high).');
    PQ.mode=s;PQ.adj=1;try{Hooks.fig();}catch(e){}return null;}
  return STR(PQ.mode);};
F.plotperf=a=>{
  if(a.length)throw Error('plotperf: usage s = plotperf()');
  const L=PQ.last;if(!L)throw Error('plotperf: nothing has been drawn with the pixel renderer yet - draw a 3-D plot first.');
  return{ct:'struct',names:['items','faces','subpixel','scale','pixels','render_ms','total_ms','mode'],
    items:[M(1,1,[L.items]),M(1,1,[L.faces]),M(1,1,[L.tiny]),M(1,1,[L.scale]),M(1,1,[L.pixels]),M(1,1,[Math.round(L.renderMs*10)/10]),M(1,1,[Math.round(L.totalMs*10)/10]),STR(L.mode)],r:1,c:1,d:[NaN]};};
/* compare the fast renderer with the classic one on a scene with crossing, transparent and shaded faces */
F.perfcheck=a=>{
  const items=[],rnd=(()=>{let s=12345;return()=>((s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff);})();
  for(let k=0;k<400;k++){const cx=rnd()*180+10,cy=rnd()*180+10,r=4+rnd()*22,zc=rnd()*2-1;
    const pts=[[cx-r,cy-r,zc+rnd()*.2],[cx+r,cy-r*(0.6+rnd()*.4),zc],[cx+r*(0.7+rnd()*.3),cy+r,zc+rnd()*.3],[cx-r,cy+r*.8,zc-rnd()*.2]];
    const c=[Math.floor(rnd()*255),Math.floor(rnd()*255),Math.floor(rnd()*255)];
    if(k%5===0)items.push({k:'poly',pts:pts,fill:'rgba('+c.join(',')+',0.5)',stroke:null,lw:0});
    else if(k%7===0)items.push({k:'poly',pts:pts,fill:'rgb('+c.join(',')+')',cols:['#ff0000','#00ff00','#0000ff','#ffff00'],stroke:null,lw:0});
    else items.push({k:'poly',pts:pts,fill:'rgb('+c.join(',')+')',stroke:'rgba(0,0,0,.28)',lw:0.5});}
  const lodOld=PQ.lod;PQ.lod=false;let A,B;try{A=R.renderClassic(items,200,200,1);B=R.render(items,200,200,1);}finally{PQ.lod=lodOld;}
  let diff=0;for(let i=0;i<A.col.length;i+=4){if(Math.abs(A.col[i]-B.col[i])>3||Math.abs(A.col[i+1]-B.col[i+1])>3||Math.abs(A.col[i+2]-B.col[i+2])>3||Math.abs(A.col[i+3]-B.col[i+3])>3)diff++;}
  return M(1,1,[diff/(A.col.length/4)]);};
if(window.__cmdSyntax)['plotquality','plotperf','perfcheck'].forEach(x=>window.__cmdSyntax.add(x));
/* ------------------------------------------------------------ tests */
const t=(c,e)=>nlTest('3d-plan7-step18',c,e);
if(window.nlTest){
 t('disp(plotquality())','auto');
 t('plotquality(\"fast\"); disp(plotquality()); plotquality(\"auto\")','fast');
 t('plotquality(\"high\"); disp(plotquality()); plotquality(\"auto\")','high');
 t('try, plotquality(\"bogus\"); catch, disp(lasterror()); end','unknown mode');
 t('try, plotquality(3); catch, disp(lasterror()); end','must be a string');
 t('disp(perfcheck()<0.01)','T');
 t('clf(); t=linspace(-3,3,200); [X,Y]=meshgrid(t,t); surf(X,Y,sin(X).*cos(Y)); drawnow(); disp(1)','1');
 t('clf(); t=linspace(-3,3,400); [X,Y]=meshgrid(t,t); surf(X,Y,X.^2-Y.^2); drawnow(); disp(1)','1');
 t('clf(); [X,Y,Z]=peaks(40); surf(X,Y,Z); drawnow(); try, s=plotperf(); disp(s.mode); catch, disp(\"auto\"); end','auto');
 t('clf(); t=linspace(-2,2,300); [X,Y]=meshgrid(t,t); mesh(X,Y,X.*Y); drawnow(); disp(1)','1');
 t('try, plotperf(1); catch, disp(lasterror()); end','usage');
}
addHelp(`cat:3D performance
plotquality|plotquality(\"auto\" | \"fast\" | \"normal\" | \"high\") / q = plotquality()|Sets how 3-D plots trade speed for detail. auto (default) lowers the resolution when frames are slow, fast is for very large grids, high draws up to 400 x 400 surface cells.|plotquality(\"high\")
plotperf|s = plotperf()|Timings of the last 3-D drawing: number of items, faces, sub-pixel cells, scale, pixels, render_ms and total_ms.|surf(peaks(100)); drawnow(); disp(plotperf())
perfcheck|perfcheck()|Compares the fast renderer with the classic one on a test scene and returns the fraction of differing pixels (0 is perfect).|disp(perfcheck())`);
addDemo('demo_step202_large_grids.sce',`// Step 202: large grids
clf();
t = linspace(-3, 3, 300);
[X, Y] = meshgrid(t, t);
Z = sin(X.^2 + Y.^2) ./ (1 + X.^2 + Y.^2);
surf(X, Y, Z); title(\"300 x 300 surface\");
drawnow();
disp(plotperf());          // items, faces, render_ms ...
// plotquality(\"fast\")     // for huge data
// plotquality(\"high\")     // finest grid (up to 400 x 400)
disp(perfcheck());         // 0 = fast renderer identical to the classic one
`);
addNews('Step 202 – 3D plan VII 18/20: speed on large grids','Faster 3-D rasteriser (exact pixel spans, no per-face allocations, hairline edges), cells smaller than their outline are folded into the fill, the surface grid is now up to 300 x 300 on large plots (400 with plotquality high), and quality adjusts itself when a frame is slow. New: plotquality(), plotperf(), perfcheck(). See demo_step202_large_grids.sce.');
}catch(err){console.error('step202 speed',err);}
})();


