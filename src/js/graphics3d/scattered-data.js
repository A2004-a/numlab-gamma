/* ===== Step 188 (3D plan III, step 4/20): surfaces from scattered and gridded data – griddata v4 / cubic (smooth), cshep2d + eval_cshep2d, splin2d + interp2d (bicubic splines) ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isTxt=v=>!!v&&isStr(v);
function solve(A,b,nm){const n=b.length;for(let i=0;i<n;i++)A[i]=A[i].slice();b=b.slice();
  for(let c=0;c<n;c++){let p=c,m=Math.abs(A[c][c]);for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>m){m=Math.abs(A[r][c]);p=r;}
    if(m<1e-13)throw Error(nm+': the system is singular (duplicate or collinear points?)');
    if(p!==c){[A[c],A[p]]=[A[p],A[c]];[b[c],b[p]]=[b[p],b[c]];}
    for(let r=c+1;r<n;r++){const f=A[r][c]/A[c][c];if(!f)continue;for(let k=c;k<n;k++)A[r][k]-=f*A[c][k];b[r]-=f*b[c];}}
  const x=new Array(n);for(let i=n-1;i>=0;i--){let s=b[i];for(let k=i+1;k<n;k++)s-=A[i][k]*x[k];x[i]=s/A[i][i];}return x;}
const expandQ=(xi,yi,nm)=>{
  if(xi.r===1&&yi.c===1&&xi.c>1&&yi.r>1){const X=[],Y=[];for(let i=0;i<yi.r;i++)for(let j=0;j<xi.c;j++){X.push(xi.d[j]);Y.push(yi.d[i]);}return{X,Y,r:yi.r,c:xi.c};}
  if(xi.d.length!==yi.d.length)throw Error(nm+': xi and yi must have the same size');
  return{X:xi.d,Y:yi.d,r:xi.r,c:xi.c};};

/* ---- griddata: smooth methods ---- */
const oldG=F.griddata;
F.griddata=a=>{
  const mt=a[5]&&isTxt(a[5])?a[5].str.toLowerCase():'linear';
  if(mt==='linear'||mt==='nearest')return oldG(a);
  if(!['v4','cubic','thinplate','biharmonic'].includes(mt))throw Error('griddata: method \"'+a[5].str+'\" is not available; use linear, nearest, v4, cubic or thinplate');
  if(a.length<5||!num(a[0])||!num(a[1])||!num(a[2]))throw Error('griddata: usage griddata(x,y,z,xi,yi[,method])');
  const x=a[0].d,y=a[1].d,z=a[2].d,n=x.length;
  if(y.length!==n||z.length!==n)throw Error('griddata: x, y and z must have the same number of elements');
  if(n>700)throw Error('griddata: '+mt+' needs a dense system; with more than 700 points use linear or nearest');
  const q=expandQ(a[3],a[4],'griddata'),tps=mt!=='v4'&&mt!=='biharmonic';
  const phi=tps?(r2=>r2>0?0.5*r2*Math.log(r2):0):(r2=>r2>0?r2*(0.5*Math.log(r2)-1):0); /* r^2 ln r  or  r^2 (ln r - 1) */
  const m=tps?n+3:n,A=[],b=new Array(m).fill(0);
  for(let i=0;i<n;i++){const row=new Array(m).fill(0);for(let j=0;j<n;j++)row[j]=phi((x[i]-x[j])**2+(y[i]-y[j])**2);
    if(tps){row[n]=1;row[n+1]=x[i];row[n+2]=y[i];}A.push(row);b[i]=z[i];}
  if(tps)for(let k=0;k<3;k++){const row=new Array(m).fill(0);for(let j=0;j<n;j++)row[j]=k===0?1:k===1?x[j]:y[j];A.push(row);}
  const w=solve(A,b,'griddata');
  return M(q.r,q.c,q.X.map((px,k)=>{const py=q.Y[k];let s=0;
    for(let j=0;j<n;j++)s+=w[j]*phi((px-x[j])**2+(py-y[j])**2);
    if(tps)s+=w[n]+w[n+1]*px+w[n+2]*py;return s;}));};

/* ---- cshep2d / eval_cshep2d: modified Shepard with local linear nodal functions ---- */
const KN=10;
F.cshep2d=a=>{
  const P=a[0];if(!num(P)||P.c!==3)throw Error('cshep2d: usage tl = cshep2d(xyz) with xyz an n-by-3 matrix [x y z]');
  const n=P.r;if(n<6)throw Error('cshep2d: at least 6 points are required');
  const X=[],Y=[],Z=[];for(let i=0;i<n;i++){X.push(P.d[i*3]);Y.push(P.d[i*3+1]);Z.push(P.d[i*3+2]);}
  const G=[];
  for(let i=0;i<n;i++){const o=X.map((_,j)=>[j,Math.hypot(X[j]-X[i],Y[j]-Y[i])]).filter(t=>t[0]!==i).sort((p,q)=>p[1]-q[1]).slice(0,Math.min(n-1,KN-1));
    const Rr=o[o.length-1][1]*1.0001||1;let a11=0,a12=0,a22=0,b1=0,b2=0;
    o.forEach(([j,d])=>{const w=((Rr-d)/(Rr*d||1))**2,dx=X[j]-X[i],dy=Y[j]-Y[i],dz=Z[j]-Z[i];a11+=w*dx*dx;a12+=w*dx*dy;a22+=w*dy*dy;b1+=w*dx*dz;b2+=w*dy*dz;});
    const det=a11*a22-a12*a12;G.push(Math.abs(det)<1e-14*(a11*a22+1e-300)?[0,0]:[(b1*a22-b2*a12)/det,(a11*b2-a12*b1)/det]);}
  return{ct:'struct',names:['xyz','grad'],items:[P,M(n,2,[].concat(...G))],r:1,c:1,d:[null]};};
F.eval_cshep2d=a=>{
  if(a.length<3||!num(a[0])||!num(a[1])||!a[2]||a[2].ct!=='struct')throw Error('eval_cshep2d: usage zp = eval_cshep2d(xp, yp, tl) with tl from cshep2d');
  const xi=a[2].names.indexOf('xyz'),gi=a[2].names.indexOf('grad');if(xi<0||gi<0)throw Error('eval_cshep2d: tl is not a cshep2d result');
  const P=a[2].items[xi],G=a[2].items[gi],n=P.r,xp=a[0],yp=a[1];
  if(xp.d.length!==yp.d.length)throw Error('eval_cshep2d: xp and yp must have the same size');
  const k=Math.min(n,KN+2);
  return M(xp.r,xp.c,xp.d.map((px,t)=>{const py=yp.d[t];
    const o=[];for(let i=0;i<n;i++)o.push([i,Math.hypot(P.d[i*3]-px,P.d[i*3+1]-py)]);o.sort((p,q)=>p[1]-q[1]);
    if(o[0][1]<1e-14)return P.d[o[0][0]*3+2];
    const use=o.slice(0,k),Rr=(n>k?o[k][1]:use[use.length-1][1]*1.05)||1;let sw=0,s=0;
    use.forEach(([i,d])=>{if(d>=Rr)return;const w=((Rr-d)/(Rr*d))**2,q=P.d[i*3+2]+G.d[i*2]*(px-P.d[i*3])+G.d[i*2+1]*(py-P.d[i*3+1]);sw+=w;s+=w*q;});
    return sw?s/sw:NaN;}));};

/* ---- splin2d / interp2d: tensor-product cubic splines ---- */
const OPS=new Map();
function splineOps(x,type){const key=type+'|'+x.join(',');if(OPS.has(key))return OPS.get(key);
  const n=x.length,h=[];for(let i=0;i<n-1;i++)h.push(x[i+1]-x[i]);
  const A=[],R=[];const z=()=>new Array(n).fill(0);
  if(n===2){const o={n,x,S:[z(),z()]};OPS.set(key,o);return o;}
  for(let i=1;i<n-1;i++){const r=z(),a=z();a[i-1]=h[i-1];a[i]=2*(h[i-1]+h[i]);a[i+1]=h[i];r[i-1]=6/h[i-1];r[i]=-6/h[i-1]-6/h[i];r[i+1]=6/h[i];A.push(a);R.push(r);}
  const a0=z(),r0=z(),an=z(),rn=z();
  if(type==='natural'||n<4){a0[0]=1;an[n-1]=1;if(n===3&&type!=='natural'){ /* parabola: constant second derivative */
      a0[0]=1;a0[1]=-1;an[1]=1;an[2]=-1;}}
  else{a0[0]=h[1];a0[1]=-(h[0]+h[1]);a0[2]=h[0];an[n-3]=h[n-2];an[n-2]=-(h[n-3]+h[n-2]);an[n-1]=h[n-3];}
  A.unshift(a0);R.unshift(r0);A.push(an);R.push(rn);
  /* S = A^-1 R by Gauss–Jordan on the augmented system */
  const Mx=A.map((row,i)=>row.concat(R[i]));
  for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(Mx[r][c])>Math.abs(Mx[p][c]))p=r;
    if(Math.abs(Mx[p][c])<1e-13)throw Error('splin2d: the grid points must be strictly increasing');
    [Mx[c],Mx[p]]=[Mx[p],Mx[c]];const d=Mx[c][c];for(let k=0;k<2*n;k++)Mx[c][k]/=d;
    for(let r=0;r<n;r++)if(r!==c){const f=Mx[r][c];if(f)for(let k=0;k<2*n;k++)Mx[r][k]-=f*Mx[c][k];}}
  const o={n,x,S:Mx.map(row=>row.slice(n))};OPS.set(key,o);if(OPS.size>40)OPS.delete(OPS.keys().next().value);return o;}
const evalS=(o,y,t)=>{const x=o.x,n=o.n;let i=0;{let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(x[m]<=t)lo=m;else hi=m;}i=lo;}
  const Mv=new Array(n).fill(0);for(let r=0;r<n;r++){let s=0;const Sr=o.S[r];for(let c=0;c<n;c++)s+=Sr[c]*y[c];Mv[r]=s;}
  const h=x[i+1]-x[i],A=(x[i+1]-t)/h,B=(t-x[i])/h;return A*y[i]+B*y[i+1]+((A*A*A-A)*Mv[i]+(B*B*B-B)*Mv[i+1])*h*h/6;};
const TYPES={not_a_knot:0,natural:1};
F.splin2d=a=>{
  if(a.length<3||!num(a[0])||!num(a[1])||!num(a[2]))throw Error('splin2d: usage C = splin2d(x, y, z [,spline_type]) with z of size length(x)-by-length(y)');
  const x=a[0].d,y=a[1].d,z=a[2],ty=a[3]&&isTxt(a[3])?a[3].str.toLowerCase():'not_a_knot';
  if(!(ty in TYPES))throw Error('splin2d: spline_type must be \"not_a_knot\" or \"natural\"');
  if(x.length<2||y.length<2)throw Error('splin2d: at least 2 grid points per direction are required');
  if(z.r!==x.length||z.c!==y.length)throw Error('splin2d: z must be length(x)-by-length(y) ('+x.length+'-by-'+y.length+')');
  for(const g of[x,y])g.forEach((v,i)=>{if(i&&!(v>g[i-1]))throw Error('splin2d: the grid points must be strictly increasing');});
  return M(1,3+z.d.length,[TYPES[ty],x.length,y.length].concat(z.d));};
F.interp2d=a=>{
  if(a.length<5||!num(a[0])||!num(a[1])||!num(a[2])||!num(a[3])||!num(a[4]))throw Error('interp2d: usage zp = interp2d(xp, yp, x, y, C [,out_mode]) with C from splin2d');
  const xp=a[0],yp=a[1],x=a[2].d,y=a[3].d,C=a[4].d,om=a[5]&&isTxt(a[5])?a[5].str.toLowerCase():'c0';
  const nx=x.length,ny=y.length;if(C.length!==3+nx*ny||C[1]!==nx||C[2]!==ny)throw Error('interp2d: C does not match x and y; build it with splin2d(x, y, z)');
  if(xp.d.length!==yp.d.length)throw Error('interp2d: xp and yp must have the same size');
  if(!['c0','natural','by_zero','by_nan','periodic'].includes(om))throw Error('interp2d: out_mode must be \"C0\", \"natural\", \"by_zero\", \"by_nan\" or \"periodic\"');
  const ty=C[0]===1?'natural':'not_a_knot',ox=splineOps(x,ty),oy=splineOps(y,ty),z=C.slice(3);
  const wrap=(g,t)=>{const L=g[g.length-1]-g[0];return g[0]+(((t-g[0])%L)+L)%L;};
  const out=xp.d.map((u,k)=>{let v=yp.d[k];const out_=u<x[0]||u>x[nx-1]||v<y[0]||v>y[ny-1];
    if(out_){if(om==='by_zero')return 0;if(om==='by_nan')return NaN;if(om==='c0'){u=Math.min(Math.max(u,x[0]),x[nx-1]);v=Math.min(Math.max(v,y[0]),y[ny-1]);}
      else if(om==='periodic'){u=wrap(x,u);v=wrap(y,v);}}
    const col=new Array(ny);for(let j=0;j<ny;j++){const row=new Array(nx);for(let i=0;i<nx;i++)row[i]=z[i*ny+j];col[j]=evalS(ox,row,u);}
    return evalS(oy,col,v);});
  return M(xp.r,xp.c,out);};

addHelp(`cat:Scattered and gridded surfaces
griddata (smooth)|zi = griddata(x,y,z,xi,yi,\"v4\"|\"cubic\")|Besides linear and nearest, v4 gives the biharmonic-spline surface (Sandwell) and cubic (or thinplate) a thin-plate spline with an affine part. Both pass through every data point and extrapolate smoothly; they need at most 700 points.|[x,y]=meshgrid(0:.5:1); z=x+2*y; disp(griddata(x(:),y(:),z(:),.3,.4,\"cubic\"))
cshep2d|tl = cshep2d(xyz)|Prepares a modified-Shepard interpolant (local linear nodal functions) for scattered points xyz = [x y z] (at least 6 rows).|[X,Y]=meshgrid(0:.25:1); tl=cshep2d([X(:) Y(:) X(:)+Y(:)]); disp(eval_cshep2d(.37,.61,tl))
eval_cshep2d|zp = eval_cshep2d(xp, yp, tl)|Evaluates the interpolant at the points (xp(k), yp(k)).|tl=cshep2d(rand(20,3)); disp(size(eval_cshep2d([.5 .6],[.5 .6],tl)))
splin2d|C = splin2d(x, y, z [,\"not_a_knot\"|\"natural\"])|Tensor-product cubic spline of gridded data; z is length(x)-by-length(y). C is opaque; pass it to interp2d.|x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X.^2+Y)'); disp(interp2d(1.5,2.5,x,y,C))
interp2d|zp = interp2d(xp, yp, x, y, C [,out_mode])|Evaluates a splin2d spline at the points (xp(k), yp(k)). out_mode: \"C0\" (default, clamp), \"natural\" (extrapolate), \"by_zero\", \"by_nan\", \"periodic\".|x=0:4; y=0:4; C=splin2d(x,y,ones(5,5)); disp(interp2d(2,2,x,y,C))
`);
if(window.nlTest){[
 ['x=[0 1 0 1 .5]; y=[0 0 1 1 .5]; z=x+2*y; disp(griddata(x,y,z,0.3,0.4,\"cubic\"))','1.1'],
 ['x=[0 1 0 1 .5]; y=[0 0 1 1 .5]; z=x+2*y; disp(griddata(x,y,z,2,2,\"thinplate\"))','6'],
 ['x=[0 1 0 1 .5]; y=[0 0 1 1 .5]; z=x*3; disp(griddata(x,y,z,1,1,\"v4\"))','3'],
 ['x=[0 1 0 1 .5]; y=[0 0 1 1 .5]; z=x+y; Z=griddata(x,y,z,[0 .5],[0;1],\"v4\"); disp(size(Z))','2.'],
 ['x=[0 1 0 1 .5]; y=[0 0 1 1 .5]; z=x+y; disp(griddata(x,y,z,5,5))','Nan'],
 ['try, griddata([0 1 2],[0 1 0],[1 2 3],1,1,\"natural\"); catch, disp(lasterror()); end','not available'],
 ['try, griddata([0 1 2 3],[0 1 2 3],[1 2 3 4],1,1,\"cubic\"); catch, disp(lasterror()); end','singular'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X.^3+X.*Y.^2)\'); disp(interp2d(1.5,2.5,x,y,C))','12.75'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X+2*Y)\',\"natural\"); disp(interp2d(1.3,2.2,x,y,C))','5.7'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X.^3+X.*Y.^2)\'); disp(interp2d(10,0,x,y,C))','64'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X+Y)\'); disp(interp2d(10,0,x,y,C,\"by_nan\"))','Nan'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X+Y)\'); disp(interp2d(6,0,x,y,C,\"natural\"))','6'],
 ['x=0:4; y=0:4; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X+Y)\'); disp(size(interp2d([1 2;3 4],[1 2;3 4],x,y,C)))','2.'],
 ['x=0:2; y=0:2; [X,Y]=meshgrid(x,y); C=splin2d(x,y,(X.^2)\'); disp(interp2d(1.5,0.5,x,y,C))','2.25'],
 ['try, splin2d(0:3,0:3,ones(3,3)); catch, disp(lasterror()); end','length(x)-by-length(y)'],
 ['try, splin2d([0 2 1],0:2,ones(3,3)); catch, disp(lasterror()); end','increasing'],
 ['try, interp2d(1,1,0:2,0:2,[1 2 3]); catch, disp(lasterror()); end','does not match'],
 ['[X,Y]=meshgrid(0:.25:1); tl=cshep2d([X(:) Y(:) X(:)+Y(:)]); disp(eval_cshep2d(.37,.61,tl))','0.98'],
 ['[X,Y]=meshgrid(0:.25:1); tl=cshep2d([X(:) Y(:) X(:).*Y(:)]); disp(eval_cshep2d(.5,.5,tl))','0.25'],
 ['try, cshep2d(rand(3,3)); catch, disp(lasterror()); end','at least 6'],
 ['try, eval_cshep2d(1,1,5); catch, disp(lasterror()); end','usage'],
].forEach(r=>nlTest('3d-plan3-step4',r[0],r[1]));}
addDemo('demo_step188_scattered.sce',`// Step 188: surfaces from scattered points
rand("seed",3); x=rand(1,40)*4-2; y=rand(1,40)*4-2; z=x.*exp(-x.^2-y.^2);
[xi,yi]=meshgrid(-2:.1:2);
subplot(1,3,1); surf(xi,yi,griddata(x,y,z,xi,yi,"linear")); title("linear");
subplot(1,3,2); surf(xi,yi,griddata(x,y,z,xi,yi,"v4")); title("v4");
tl=cshep2d([x(:) y(:) z(:)]);
subplot(1,3,3); surf(xi,yi,matrix(eval_cshep2d(xi(:),yi(:),tl),size(xi))); title("cshep2d");
`);
addNews('Step 188 – 3D plan III 4/20: scattered and gridded surfaces','griddata gets smooth methods v4 (biharmonic spline) and cubic / thinplate (thin-plate spline); cshep2d and eval_cshep2d interpolate scattered points; splin2d and interp2d give tensor-product bicubic splines with not_a_knot or natural ends and the Scilab out_modes. See demo_step188_scattered.sce.');
}catch(err){console.error('step188 patch',err);}
})();


