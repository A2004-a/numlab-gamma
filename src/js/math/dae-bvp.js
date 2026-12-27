/* ===== Step 102 (plan step 5/20): DAE and boundary-value problems – dae() (implicit index-1 systems), bvp() (Newton collocation with mesh refinement) ===== */
(function(){
const toH=h=>(h&&isStr(h))?{fn:true,name:h.str}:h;
const vec=(h,args,what)=>{const r=callFn(h,args);if(!r||isStr(r)||!r.d)throw Error(what+': the function must return a numeric vector');return r.d.slice();};
function solveLin(A,b){const n=b.length,T=A.map((r,i)=>r.concat([b[i]]));
  for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(T[i][c])>Math.abs(T[p][c]))p=i;
    if(Math.abs(T[p][c])<1e-300)return null;[T[c],T[p]]=[T[p],T[c]];
    for(let i=c+1;i<n;i++){const f=T[i][c]/T[c][c];if(f)for(let j=c;j<=n;j++)T[i][j]-=f*T[c][j];}}
  const x=new Array(n);for(let i=n-1;i>=0;i--){let s=T[i][n];for(let j=i+1;j<n;j++)s-=T[i][j]*x[j];x[i]=s/T[i][i];}return x;}
function newton(G,x0,tol,maxit,name){ // solve G(x)=0 with finite-difference Jacobian
  let x=x0.slice(),g=G(x);const n=x.length;
  for(let it=0;it<maxit;it++){
    const nr=NLMXMAX(g.map(Math.abs));if(nr<tol)return x;
    const J=Array.from({length:n},()=>new Array(n));
    for(let j=0;j<n;j++){const h=1e-7*Math.max(1,Math.abs(x[j])),p=x.slice();p[j]+=h;const gp=G(p);for(let i=0;i<n;i++)J[i][j]=(gp[i]-g[i])/h;}
    const d=solveLin(J,g.map(v=>-v));if(!d)throw Error(name+': singular Jacobian – the problem may have index > 1 or a bad initial condition');
    let al=1,ok=false;
    for(let k=0;k<30;k++){const xn=x.map((v,i)=>v+al*d[i]),gn=G(xn);if(NLMXMAX(gn.map(Math.abs))<nr*(1-1e-4*al)||nr<1e-10){x=xn;g=gn;ok=true;break;}al/=2;}
    if(!ok){x=x.map((v,i)=>v+al*d[i]);g=G(x);}}
  if(NLMXMAX(g.map(Math.abs))>1e-6)throw Error(name+': the Newton iteration did not converge');
  return x;}
// ---- dae: res(t,y,ydot)=0, backward Euler + Richardson extrapolation with automatic substeps ----
function beRun(res,t0,t1,y0,N){const n=y0.length,h=(t1-t0)/N;let y=y0.slice(),t=t0;
  for(let k=0;k<N;k++){const tn=t+h,yo=y;y=newton(z=>res(tn,z,z.map((v,i)=>(v-yo[i])/h)),yo,1e-12,30,'dae');t=tn;}
  return y;}
function daeStep(res,t0,t1,y0){
  let N=8,prev=beRun(res,t0,t1,y0,N),best=prev;
  for(let k=0;k<10;k++){N*=2;const cur=beRun(res,t0,t1,y0,N);
    const ext=cur.map((v,i)=>2*v-prev[i]),err=NLMXMAX(cur.map((v,i)=>Math.abs(v-prev[i])/(1+Math.abs(v))));
    best=ext;if(err<2e-7)break;prev=cur;}
  return best;}
F.dae=a=>{
  let hi=a.findIndex(v=>v&&v.fn);if(hi<0)hi=a.findIndex((v,i)=>i>=3&&isStr(v));
  if(a.length<4||hi<0)throw Error('dae: y = dae([y0;ydot0], t0, t, res)');
  const h=toH(a[hi]),Y0=a[0].d,n=Math.floor(Y0.length/2),t0=a[1].d[0],T=a[2].d;
  if(n<1||Y0.length%2)throw Error('dae: the first argument must be [y0;ydot0] (2n entries)');
  const res=(t,y,yd)=>vec(h,[S(t),M(n,1,y),M(n,1,yd)],'dae');
  let y=Y0.slice(0,n),tc=t0;const out=[];
  T.forEach(tt=>{if(tt!==tc){y=daeStep(res,tc,tt,y);tc=tt;}out.push([tt].concat(y));});
  const m=T.length,d=[];for(let i=0;i<=n;i++)for(let j=0;j<m;j++)d.push(out[j][i]);
  return M(n+1,m,d);};
// ---- bvp: [x,y] = bvp(f, bc, xmesh, yguess) ----
function bvpSolve(f,bc,x,Y,n){
  const m=x.length,col=(Z,i)=>Z.slice(i*n,i*n+n);
  const F2=(xi,yi)=>vec(f,[S(xi),M(n,1,yi)],'bvp');
  const G=Z=>{const r=[];
    for(let i=0;i<m-1;i++){const h=x[i+1]-x[i],fa=F2(x[i],col(Z,i)),fb=F2(x[i+1],col(Z,i+1));
      for(let k=0;k<n;k++)r.push(Z[(i+1)*n+k]-Z[i*n+k]-h/2*(fa[k]+fb[k]));}
    const b=vec(bc,[M(n,1,col(Z,0)),M(n,1,col(Z,m-1))],'bvp');b.forEach(v=>r.push(v));return r;};
  return newton(G,Y,1e-10,40,'bvp');}
FM.bvp=a=>{
  if(a.length<4)throw Error('bvp: [x,y] = bvp(f, bc, xmesh, yguess)   f(x,y) -> dy/dx,  bc(ya,yb) -> residuals');
  const f=toH(a[0]),bc=toH(a[1]);let x=a[2].d.slice();const g=a[3];
  if(x.length<2)throw Error('bvp: the mesh needs at least 2 points');
  const n=g.r===1&&g.c===x.length&&x.length>1?1:g.r;
  let Y=new Array(n*x.length);
  for(let i=0;i<x.length;i++)for(let k=0;k<n;k++)Y[i*n+k]=g.c===1?g.d[k]:(g.c===x.length?g.d[k*g.c+i]:(()=>{throw Error('bvp: yguess must be n×1 or n×length(xmesh)');})());
  let Z=bvpSolve(f,bc,x,Y,n);
  for(let ref=0;ref<3;ref++){ // mesh refinement until the solution stops changing
    const x2=[],Y2=[];
    for(let i=0;i<x.length;i++){x2.push(x[i]);for(let k=0;k<n;k++)Y2.push(Z[i*n+k]);
      if(i<x.length-1){x2.push((x[i]+x[i+1])/2);for(let k=0;k<n;k++)Y2.push((Z[i*n+k]+Z[(i+1)*n+k])/2);}}
    const Z2=bvpSolve(f,bc,x2,Y2,n);let diff=0;
    for(let i=0;i<x.length;i++)for(let k=0;k<n;k++)diff=Math.max(diff,Math.abs(Z2[2*i*n+k]-Z[i*n+k]));
    x=x2;Z=Z2;if(diff<1e-7)break;}
  const m=x.length,d=[];for(let k=0;k<n;k++)for(let i=0;i<m;i++)d.push(Z[i*n+k]);
  return[M(1,m,x),M(n,m,d)];};
F.bvp=a=>FM.bvp(a)[1];
FNARG.add('dae');FNARG.add('bvp');
['dae','bvp'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:DAE and boundary value problems (step 102)
dae|y = dae([y0;ydot0], t0, t, res)|Solve the implicit system res(t,y,ydot)=0 (index-1 DAEs allowed). Returns a matrix whose first row is the times t and whose other rows are the solution components.|function r=res(t,y,yd), r=[yd(1)+y(2);y(2)-0.5*y(1)], endfunction; y=dae([0.5;0.25;-0.25;-0.125],0,[0 1],res)
bvp|[x,y] = bvp(f, bc, xmesh, yguess)|Boundary value problem y'=f(x,y) with boundary residuals bc(ya,yb)=0 (NumLab Gamma extension). Newton collocation (trapezoid) with automatic mesh refinement. yguess is n×1 or n×length(xmesh).|function yd=f(x,y), yd=[y(2);-y(1)], endfunction; function r=bc(a,b), r=[a(1);b(1)-1], endfunction; [x,y]=bvp(f,bc,linspace(0,%pi/2,11),zeros(2,1))
`);
[['function r=rs(t,y,yd), r=[yd(1)+y(1)-y(2);y(2)-y(1)^2]; endfunction; y=dae([0.5;0.25;-0.25;-0.25],0,[0 1],rs); disp(abs(y(1,2)-1/(1+%e))<1e-5)','T'],
 ['function r=rs(t,y,yd), r=[yd(1)+y(1)-y(2);y(2)-y(1)^2]; endfunction; y=dae([0.5;0.25;-0.25;-0.25],0,[0 1],rs); disp(size(y))','4.   2.'],
 ['function r=rs(t,y,yd), r=yd+2*y; endfunction; y=dae([1;-2],0,[0.5 1],rs); disp(abs(y(1,2)-exp(-2))<1e-5)','T'],
 ['function d=f(x,y), d=[y(2);-y(1)]; endfunction; function r=bc(ya,yb), r=[ya(1);yb(1)-1]; endfunction; [x,y]=bvp(f,bc,linspace(0,%pi/2,11),zeros(2,1)); disp(max(abs(y(1,:)-sin(x)))<1e-4)','T'],
 ['function d=f(x,y), d=[y(2);6*x]; endfunction; function r=bc(ya,yb), r=[ya(1);yb(1)-1]; endfunction; [x,y]=bvp(f,bc,linspace(0,1,5),zeros(2,1)); disp(max(abs(y(1,:)-x.^3))<1e-5)','T']].forEach(r=>nlTest('dae102',r[0],r[1]));
addNews('Step 102 – DAE and boundary value problems','New dae() for implicit/index-1 systems res(t,y,ydot)=0 and bvp() for two-point boundary value problems.');

