/* ===== Step 174 (plan step 7/20, 3D round): quiver3, comet3, ribbon, waterfall ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const CC={r:'rgb(214,39,40)',g:'rgb(44,160,44)',b:'rgb(31,63,255)',k:'rgb(17,17,17)',m:'rgb(204,0,204)',c:'rgb(23,190,207)',y:'rgb(201,160,0)'};
const PAL=['rgb(31,119,180)','rgb(255,127,14)','rgb(44,160,44)','rgb(214,39,40)','rgb(148,103,189)','rgb(140,86,75)','rgb(227,119,194)','rgb(127,127,127)','rgb(188,189,34)','rgb(23,190,207)'];
const view=ax=>{if(ax.az==null){ax.az=125;ax.el=45;}};
const colOf=(a,def)=>{const s=a.find(isStr);if(s)for(const k of s.str)if(CC[k])return CC[k];return def;};
const axv=(v,n,nm)=>{if(!v)return Array.from({length:n},(_,i)=>i+1);if(!num(v)||v.d.length!==n)throw Error(nm+': the position vector must have '+n+' elements.');return v.d.slice();};
/* quiver3(x,y,z,u,v,w [,scale] [,style]) – arrows, all in one polyline with gaps */
F.quiver3=a=>{
  const n=a.filter(num);if(n.length<6)throw Error('quiver3: usage quiver3(x, y, z, u, v, w [,scale])');
  const [x,y,z,u,v,w]=n,N=x.d.length;
  if([y,z,u,v,w].some(m=>m.d.length!==N))throw Error('quiver3: x, y, z, u, v and w must have the same number of elements.');
  let sc=n.length>6&&n[6].d.length===1?n[6].d[0]:1;
  /* auto-scale: longest arrow = typical spacing between points (MATLAB behaviour) */
  let mx=0;for(let i=0;i<N;i++)mx=Math.max(mx,Math.hypot(u.d[i],v.d[i],w.d[i]));
  const rg=m=>NLMXMAX(m.d.filter(isFinite))-NLMXMIN(m.d.filter(isFinite));
  const sp=Math.max(rg(x),rg(y),rg(z),1e-12)/Math.max(2,Math.cbrt(N)+1);
  const k=sc===0?1:(mx>0?sc*0.9*sp/mx:1);
  const X=[],Y=[],Z=[],P=(a_,b_,c_)=>{X.push(a_);Y.push(b_);Z.push(c_);},G=()=>{X.push(NaN);Y.push(NaN);Z.push(NaN);};
  for(let i=0;i<N;i++){
    const d=[u.d[i]*k,v.d[i]*k,w.d[i]*k],L=Math.hypot(...d);if(!isFinite(L)||L===0)continue;
    const x0=x.d[i],y0=y.d[i],z0=z.d[i],x1=x0+d[0],y1=y0+d[1],z1=z0+d[2];
    if(!isFinite(x1+y1+z1))continue;
    const e=[d[0]/L,d[1]/L,d[2]/L],ref=Math.abs(e[2])<0.9?[0,0,1]:[1,0,0];
    let p=[e[1]*ref[2]-e[2]*ref[1],e[2]*ref[0]-e[0]*ref[2],e[0]*ref[1]-e[1]*ref[0]];const pl=Math.hypot(...p)||1;p=p.map(t=>t/pl);
    const q=[e[1]*p[2]-e[2]*p[1],e[2]*p[0]-e[0]*p[2],e[0]*p[1]-e[1]*p[0]],h=0.22*L,b=0.09*L;
    P(x0,y0,z0);P(x1,y1,z1);G();
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(s=>{P(x1,y1,z1);P(x1-h*e[0]+b*(s[0]*p[0]+s[1]*q[0]),y1-h*e[1]+b*(s[0]*p[1]+s[1]*q[1]),z1-h*e[2]+b*(s[0]*p[2]+s[1]*q[2]));G();});}
  if(!X.length)throw Error('quiver3: all vectors are zero or not finite.');
  const ax=ensure3(AX());view(ax);ax.sc3.push({t:'line',x:X,y:Y,z:Z,col:colOf(a,PAL[0]),dash:false,mk:null,sci:'quiver3'});
  /* the arrow tips and bases must stay inside the box: x,y,z already cover the tails, tips are inside the polyline extents */
  Hooks.fig();return null;};
/* comet3(x,y,z) – trail plus head (static final frame; NumLab Gamma draws immediately) */
F.comet3=a=>{
  const n=a.filter(num);let x,y,z;
  if(n.length===1){z=n[0].d;x=z.map((_,i)=>i+1);y=z.map(()=>0);}
  else if(n.length>=3){x=n[0].d;y=n[1].d;z=n[2].d;}
  else throw Error('comet3: usage comet3(x, y, z [,p]) or comet3(z)');
  if(x.length!==y.length||x.length!==z.length)throw Error('comet3: x, y and z must have the same number of elements.');
  const N=x.length,ax=ensure3(AX());view(ax);
  const p=n.length>3&&n[3].d.length===1?n[3].d[0]:0.1,tl=Math.max(2,Math.round(p*N));
  ax.sc3.push({t:'line',x:x.slice(),y:y.slice(),z:z.slice(),col:'rgb(150,150,150)',dash:false,mk:null,sci:'comet3'});
  const s=Math.max(0,N-tl);
  ax.sc3.push({t:'line',x:x.slice(s),y:y.slice(s),z:z.slice(s),col:'rgb(214,39,40)',dash:false,mk:null,sci:'comet3'});
  ax.sc3.push({t:'pts',x:[x[N-1]],y:[y[N-1]],z:[z[N-1]],col:'rgb(214,39,40)',sz:10,sci:'comet3'});
  Hooks.fig();return null;};
/* ribbon([x,] Y [,width]) – each column of Y as a flat strip along x, strips spaced along y */
F.ribbon=a=>{
  const n=a.filter(num);if(!n.length)throw Error('ribbon: usage ribbon([x,] Y [,width])');
  let x,Y,w=0.75;
  if(n.length===1)Y=n[0];
  else if(n.length===2&&n[1].d.length===1&&n[0].d.length>1){Y=n[0];w=n[1].d[0];}
  else{x=n[0];Y=n[1];if(n.length>2)w=n[2].d[0];}
  if(Y.r===1&&Y.c>1)Y=M(Y.c,1,Y.d.slice());
  if(!(w>0&&w<=1))throw Error('ribbon: the width must be in ]0, 1].');
  const xs=axv(x,Y.r,'ribbon'),X=[],YY=[],Z=[],f=[],cols=[];
  for(let j=0;j<Y.c;j++){const col=PAL[j%PAL.length];
    for(let i=0;i<Y.r;i++){X.push(xs[i],xs[i]);YY.push(j+1-w/2,j+1+w/2);Z.push(Y.d[i*Y.c+j],Y.d[i*Y.c+j]);}
    const b=j*Y.r*2;for(let i=0;i<Y.r-1;i++){if(![Y.d[i*Y.c+j],Y.d[(i+1)*Y.c+j]].every(isFinite))continue;f.push([b+2*i,b+2*i+1,b+2*i+3,b+2*i+2]);cols.push(col);}}
  const ax=ensure3(AX());view(ax);ax.sc3.push({t:'fac',X:X,Y:YY,Z:Z,f:f,cols:cols,mode:'surf',noedge:true,sci:'ribbon'});
  const fz=Z.filter(isFinite);ax.crange=[NLMXMIN(fz),NLMXMAX(fz)];Hooks.fig();return null;};
/* waterfall(Z) / waterfall(x, y, Z) – one filled curtain per row, hidden by the rows in front */
F.waterfall=a=>{
  const n=a.filter(num);let x,y,Z;
  if(n.length===1)Z=n[0];else if(n.length>=3){x=n[0];y=n[1];Z=n[2];}else throw Error('waterfall: usage waterfall(Z) or waterfall(x, y, Z)');
  if(Z.c<2)throw Error('waterfall: Z needs at least 2 columns.');
  const xs=axv(x,Z.c,'waterfall'),ys=axv(y,Z.r,'waterfall'),fin=Z.d.filter(isFinite);
  if(!fin.length)throw Error('waterfall: no finite values.');
  const lo=NLMXMIN(fin),hi=NLMXMAX(fin),sp=(hi-lo)||1,X=[],Y=[],V=[],f=[],cols=[],ax=ensure3(AX());view(ax);
  for(let i=0;i<Z.r;i++){const b=X.length;
    for(let j=0;j<Z.c;j++){const z=Z.d[i*Z.c+j];X.push(xs[j],xs[j]);Y.push(ys[i],ys[i]);V.push(isFinite(z)?z:NaN,lo);}
    for(let j=0;j<Z.c-1;j++){f.push([b+2*j,b+2*j+2,b+2*j+3,b+2*j+1]);cols.push('rgb(245,245,245)');}}
  ax.sc3.push({t:'fac',X:X,Y:Y,Z:V,f:f,cols:cols,mode:'surf',sci:'waterfall'});
  for(let i=0;i<Z.r;i++){const row=Array.from({length:Z.c},(_,j)=>Z.d[i*Z.c+j]);
    ax.sc3.push({t:'line',x:xs.slice(),y:xs.map(()=>ys[i]),z:row,col:cmap((NLMXMAX(row.filter(isFinite))-lo)/sp),dash:false,mk:null,sci:'waterfall'});}
  ax.crange=[lo,hi];Hooks.fig();return null;};
if(window.nlTest){[
 ['[x,y,z]=meshgrid(1:3,1:3,1:2); clf(); quiver3(x(:),y(:),z(:),ones(18,1),zeros(18,1),ones(18,1)); disp(size(gca().children))','1'],
 ['try, quiver3(1:3,1:3,1:3,1:2,1:3,1:3); catch, disp(lasterror()); end','same number'],
 ['t=linspace(0,10,100); clf(); comet3(cos(t),sin(t),t); disp(size(gca().children))','3'],
 ['clf(); ribbon(rand(6,3)); disp(1)','1'],
 ['try, ribbon(rand(4,2),2); catch, disp(lasterror()); end','width'],
 ['clf(); waterfall(rand(5,8)); disp(size(gca().children))','6'],
].forEach(r=>nlTest('3d-vector',r[0],r[1]));}
addHelp(`cat:3D graphics
quiver3|quiver3(x, y, z, u, v, w [,scale] [,style])|3D arrows at (x,y,z) with components (u,v,w). Arrows are auto-scaled to the point spacing; scale multiplies that, 0 turns scaling off.|[x,y,z]=meshgrid(1:3); clf(); quiver3(x(:),y(:),z(:),-y(:),x(:),zeros(27,1))
comet3|comet3(x, y, z [,p])|Trajectory with the last fraction p highlighted and a marker at the head (static final frame).|t=linspace(0,12,200); clf(); comet3(cos(t),sin(t),t)
ribbon|ribbon([x,] Y [,width])|Each column of Y as a flat 3D ribbon along x.|clf(); ribbon(rand(8,4))
waterfall|waterfall(Z) / waterfall(x, y, Z)|Rows of Z as filled curtains; rows in front hide those behind.|t=linspace(-3,3,40); clf(); waterfall(t,1:12,(1:12)'*exp(-t.^2))`);
addDemo('demo_step174_vectors3d.sce',String.raw`// Step 174: quiver3, comet3, ribbon, waterfall
clf();
[x,y,z] = meshgrid(-1:1, -1:1, -1:1);
subplot(2,2,1); quiver3(x(:), y(:), z(:), -y(:), x(:), 0.3*ones(27,1)); title("quiver3: swirl");
t = linspace(0, 12, 200);
subplot(2,2,2); comet3(cos(t), sin(t), t); title("comet3");
subplot(2,2,3); ribbon(sin((1:30)'*(1:4)/8)); title("ribbon");
s = linspace(-3, 3, 40);
subplot(2,2,4); waterfall(s, 1:10, (1:10)'*exp(-s.^2)); title("waterfall");
`);
addNews('Step 174 – 3D round 7/20: quiver3, comet3, ribbon, waterfall','3D arrow fields, trajectories with a highlighted tail, ribbons and waterfall curtains with correct hidden-line removal. comet3 draws the final frame (no animation yet). See demo_step174_vectors3d.sce.');
}catch(err){console.error('step174 patch',err);}
})();

