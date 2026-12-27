/* ===== Step 169 (plan step 2/20, 3D round): depth-buffer renderer – pixel-exact hidden surfaces, intersecting surfaces, 2x anti-aliasing, finer grids (up to 150x150) ===== */
(function(){
try{
const R=window.NLRaster={on:true,last:null};
const NAMED={black:[0,0,0,1],white:[255,255,255,1],red:[255,0,0,1],green:[0,160,0,1],blue:[0,0,255,1],gray:[128,128,128,1],grey:[128,128,128,1],none:[0,0,0,0],transparent:[0,0,0,0]};
const cc=new Map();
function col(s){
  if(Array.isArray(s))return s;if(typeof s!=='string')return[0,0,0,1];
  let c=cc.get(s);if(c)return c;let m;
  if(s[0]==='#'){c=s.length<=4?[parseInt(s[1]+s[1],16),parseInt(s[2]+s[2],16),parseInt(s[3]+s[3],16),1]:[parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16),1];}
  else if((m=/^rgba?\(([^)]+)\)$/.exec(s))){const p=m[1].split(',').map(Number);c=[p[0],p[1],p[2],p.length>3?p[3]:1];}
  else c=NAMED[s]||[0,0,0,1];
  if(cc.size>5000)cc.clear();cc.set(s,c);return c;}
R.col=col;
function buffers(pw,ph){
  let B=R.buf;
  if(!B||B.pw!==pw||B.ph!==ph)B=R.buf={pw:pw,ph:ph,col:new Uint8ClampedArray(pw*ph*4),z:new Float32Array(pw*ph)};
  B.col.fill(0);B.z.fill(Infinity);return B;}
/* write one pixel with the "over" operator (a = 0..1) */
function put(B,i,r,g,b,a){
  const c=B.col,o=i*4;
  if(a>=0.999){c[o]=r;c[o+1]=g;c[o+2]=b;c[o+3]=255;return;}
  const da=c[o+3]/255,oa=a+da*(1-a);if(oa<=0)return;
  c[o]=(r*a+c[o]*da*(1-a))/oa;c[o+1]=(g*a+c[o+1]*da*(1-a))/oa;c[o+2]=(b*a+c[o+2]*da*(1-a))/oa;c[o+3]=oa*255;}
/* filled triangle, per-vertex depth (smaller = nearer), flat colour c0 or Gouraud colours c0,c1,c2 */
function tri(B,x0,y0,z0,x1,y1,z1,x2,y2,z2,c0,c1,c2){
  const pw=B.pw,ph=B.ph;
  let xa=Math.floor(Math.min(x0,x1,x2)),xb=Math.ceil(Math.max(x0,x1,x2)),ya=Math.floor(Math.min(y0,y1,y2)),yb=Math.ceil(Math.max(y0,y1,y2));
  if(xa<0)xa=0;if(ya<0)ya=0;if(xb>=pw)xb=pw-1;if(yb>=ph)yb=ph-1;if(xa>xb||ya>yb)return;
  const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(area)<1e-9)return;const inv=1/area,gour=!!c1,zb=B.z,E=-1e-6;
  const r0=c0[0],g0=c0[1],b0=c0[2],al=c0.length>3?c0[3]:1;
  for(let y=ya;y<=yb;y++){const py=y+0.5;
    for(let x=xa;x<=xb;x++){const px=x+0.5;
      const w0=((x1-px)*(y2-py)-(x2-px)*(y1-py))*inv,w1=((x2-px)*(y0-py)-(x0-px)*(y2-py))*inv,w2=1-w0-w1;
      if(w0<E||w1<E||w2<E)continue;
      if(al<0.999&&w1<=1e-6)continue; /* shared fan edge: see-through pixels belong to one triangle only */
      const z=w0*z0+w1*z1+w2*z2,i=y*pw+x;if(z>=zb[i])continue;
      if(gour)put(B,i,w0*r0+w1*c1[0]+w2*c2[0],w0*g0+w1*c1[1]+w2*c2[1],w0*b0+w1*c1[2]+w2*c2[2],al);else put(B,i,r0,g0,b0,al);
      if(al>=0.999)zb[i]=z;}}}
/* depth-tested line with width in pixels, optional dash [on,off] */
function line(B,x0,y0,z0,x1,y1,z1,c,wpx,dash,bias,wz){
  const pw=B.pw,ph=B.ph,zb=B.z,dx=x1-x0,dy=y1-y0,n=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)))),h=Math.max(0.5,wpx/2),a=c.length>3?c[3]:1;
  if(!isFinite(dx+dy+z0+z1))return;let run=0;
  for(let k=0;k<=n;k++){
    if(dash){run=(k%(dash[0]+dash[1]));if(run>=dash[0])continue;}
    const t=k/n,x=x0+dx*t,y=y0+dy*t,z=z0+(z1-z0)*t-bias;
    const xa=Math.max(0,Math.round(x-h)),xb=Math.min(pw-1,Math.round(x+h-1)),ya=Math.max(0,Math.round(y-h)),yb=Math.min(ph-1,Math.round(y+h-1));
    for(let yy=ya;yy<=yb;yy++)for(let xx=xa;xx<=xb;xx++){const i=yy*pw+xx;if(z<zb[i]){put(B,i,c[0],c[1],c[2],a);if(wz&&a>=0.999)zb[i]=z;}}}}
function disc(B,cx,cy,z,r,c,ring){
  const pw=B.pw,ph=B.ph,zb=B.z,a=c.length>3?c[3]:1,xa=Math.max(0,Math.floor(cx-r-1)),xb=Math.min(pw-1,Math.ceil(cx+r+1)),ya=Math.max(0,Math.floor(cy-r-1)),yb=Math.min(ph-1,Math.ceil(cy+r+1)),r2=r*r,ri=ring?Math.max(0,(r-1.4)*(r-1.4)):-1;
  for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const d=(x+0.5-cx)*(x+0.5-cx)+(y+0.5-cy)*(y+0.5-cy);if(d>r2||d<ri)continue;const i=y*pw+x;if(z<zb[i]){put(B,i,c[0],c[1],c[2],a);zb[i]=z;}}}
/* render the item list (screen-space polygons/lines/dots with per-vertex depth) into a pixel buffer */
R.render=function(items,w,h,sc){
  const B=buffers(Math.max(1,Math.ceil(w*sc)),Math.max(1,Math.ceil(h*sc)));
  const P=p=>[p[0]*sc,p[1]*sc,p[2]];
  /* faces first, then lines and points: edges are depth-tested against the faces with a small bias */
  const faces=[],lines=[],dots=[];
  for(const it of items){if(it.k==='poly')faces.push(it);else if(it.k==='line')lines.push(it);else dots.push(it);}
  for(const it of faces){
    const q=it.pts.map(P);if(q.some(p=>!isFinite(p[0]+p[1]+p[2])))continue;
    const fc=it.cols?null:col(it.fill),cs=it.cols?it.cols.map(col):null;
    for(let k=1;k+1<q.length;k++){
      if(cs)tri(B,q[0][0],q[0][1],q[0][2],q[k][0],q[k][1],q[k][2],q[k+1][0],q[k+1][1],q[k+1][2],cs[0],cs[k],cs[k+1]);
      else tri(B,q[0][0],q[0][1],q[0][2],q[k][0],q[k][1],q[k][2],q[k+1][0],q[k+1][1],q[k+1][2],fc);}}
  const bias=0.006;
  for(const it of faces){if(!it.stroke||!(it.lw>0))continue;const q=it.pts.map(P),c=col(it.stroke);if(c[3]===0)continue;
    for(let k=0;k<q.length;k++){const a=q[k],b=q[(k+1)%q.length];line(B,a[0],a[1],a[2],b[0],b[1],b[2],c,it.lw*sc,null,bias+0.02*Math.abs(a[2]-b[2]),false);}}
  for(const it of lines){const a=P(it.pts[0]),b=P(it.pts[1]);const c=col(it.stroke);
    line(B,a[0],a[1],a[2],b[0],b[1],b[2],c,(it.lw||1)*sc,it.dash?[6*sc,3*sc]:null,bias+0.02*Math.abs(a[2]-b[2]),true);}
  for(const it of dots){const q=P(it.pts[0]);if(!isFinite(q[0]+q[1]+q[2]))continue;const c=col(it.fill),r=Math.max(1.2,(it.r||3))*sc;
    if(it.mk==='+'||it.mk==='x'||it.mk==='*'){const s=4*sc;line(B,q[0]-s,q[1],q[2],q[0]+s,q[1],q[2],c,1.2*sc,null,bias,true);line(B,q[0],q[1]-s,q[2],q[0],q[1]+s,q[2],c,1.2*sc,null,bias,true);}
    else disc(B,q[0],q[1],q[2]-bias,r,c,it.mk==='o');}
  return B;};
R.can=g=>{try{return !!(R.on&&!window.__noRaster&&g&&g.canvas&&typeof g.drawImage==='function'&&typeof document!=='undefined'&&!(typeof SvgCtx!=='undefined'&&g instanceof SvgCtx));}catch(e){return false;}};
R.paint=function(g,items,W,H,ax){
  if(!R.can(g))return false;
  const dpr=window.devicePixelRatio||1,fast=!!window.__fast3;
  let sc=fast?dpr:(dpr>=1.75?dpr:2*dpr);while(W*H*sc*sc>3.4e6&&sc>1)sc=Math.max(1,sc*0.8);
  const B=R.render(items,W,H,sc);
  const off=R.off||(R.off=document.createElement('canvas'));off.width=B.pw;off.height=B.ph;
  const c=off.getContext('2d');let id;
  try{id=typeof ImageData==='function'?new ImageData(B.col,B.pw,B.ph):null;}catch(e){id=null;}
  if(!id){id=c.createImageData(B.pw,B.ph);id.data.set(B.col);}
  c.putImageData(id,0,0);g.imageSmoothingEnabled=true;try{g.imageSmoothingQuality='high';}catch(e){}
  g.drawImage(off,0,0,B.pw,B.ph,0,0,W,H);
  R.last={B:B,sc:sc,ax:ax,W:W,H:H};
  return true;};
/* depth lookup for picking: CSS-pixel position inside the subplot -> view depth (Infinity = background) */
R.depthAt=(x,y)=>{const L=R.last;if(!L)return Infinity;const i=Math.floor(y*L.sc)*L.B.pw+Math.floor(x*L.sc);return L.B.z[i]===undefined?Infinity:L.B.z[i];};

/* built-in consistency check: two crossing quads must show the nearer one at every pixel */
F.nl3dcheck=a=>{
  const near=[[10,10,0],[90,10,0],[90,90,0],[10,90,0]],cross=[[50,10,-1],[50,10,1],[50,90,1],[50,90,-1]];
  /* quad A is flat at depth 0, quad B is a vertical screen-space line pair; use a tilted plane crossing A */
  const A={k:'poly',pts:[[10,10,0],[90,10,0],[90,90,0],[10,90,0]],fill:'#ff0000',stroke:null,lw:0};
  const Bq={k:'poly',pts:[[10,10,-1],[90,10,1],[90,90,1],[10,90,-1]],fill:'#0000ff',stroke:null,lw:0};   // depth goes from -1 (left) to +1 (right)
  const B=R.render([A,Bq],100,100,1),px=(x,y)=>{const o=(y*100+x)*4;return[B.col[o],B.col[o+1],B.col[o+2],B.col[o+3]];};
  const left=px(20,50),right=px(80,50),out=px(2,2);
  const ok=left[2]===255&&left[0]===0&&right[0]===255&&right[2]===0&&out[3]===0;
  return BOOL(ok);};
if(window.nlTest){[
 ['disp(nl3dcheck())','T'],
 ['t=linspace(-2,2,60); clf(); surf(t,t,(t\'*t)); drawnow(); disp(1)','1'],
 ['t=linspace(-1,1,40); [X,Y]=meshgrid(t,t); clf(); surf(X,Y,X.^2+Y.^2); hold on; surf(X,Y,1.5-X.^2-Y.^2); disp(2)','2'],
].forEach(r=>nlTest('3d-zbuffer',r[0],r[1]));}
addHelp(`cat:3D graphics
nl3dcheck|nl3dcheck()|Self-check of the depth-buffer renderer (intersecting surfaces). Returns %t when correct.|nl3dcheck()`);
addNews('Step 169 – 3D round 2/20: depth-buffer renderer','3D plots are now rendered with a real z-buffer: intersecting surfaces, hidden lines in mesh mode and contour lines on the floor are pixel-exact, edges are anti-aliased (2x supersampling on normal screens, native resolution on retina/phones), and grids up to 150x150 keep full resolution (previously 48x48). SVG/PDF export keeps the vector painter. nl3dcheck() self-checks the renderer.');
}catch(err){console.error('step169 patch',err);}
})();

