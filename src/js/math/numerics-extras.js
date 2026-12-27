/* ===== Step 110 (plan step 5/20): numerics extras – rk4, int2d, int3d, nlinfit, smooth, pchip, gmres, condest, cplxpair, isdefinite ===== */
(function(){
const numM=(v,fn)=>{if(!v||isStr(v)||v.fn||!v.d)throw Error(fn+': numeric argument expected');return v;};
const fnArg=(v,fn)=>{if(!v||!v.fn)throw Error(fn+': a function is expected');return v;};
const scalarOf=(r,fn)=>{if(!r||isStr(r)||!r.d||!r.d.length)throw Error(fn+': the function must return a number');return r.d[0];};
const flat=(r,fn)=>{if(!r||isStr(r)||!r.d)throw Error(fn+': the function must return numbers');return r.d.slice();};
// ---- rk4: y=rk4(y0,t0,t,f) fixed-step Runge-Kutta, 20 sub-steps per output interval ----
F.rk4=a=>{if(a.length<4)throw Error('rk4: y=rk4(y0,t0,t,f)');const y0=numM(a[0],'rk4'),t0=numM(a[1],'rk4').d[0],T=numM(a[2],'rk4').d,f=fnArg(a[3],'rk4'),n=y0.d.length;
  const ev=(t,y)=>{const r=flat(callFn(f,[S(t),M(n,1,y.slice())]),'rk4');if(r.length!==n)throw Error('rk4: f must return a vector with the same size as y0');return r;};
  let y=y0.d.slice(),t=t0;const out=new Array(n*T.length);const SUB=20;
  T.forEach((tk,k)=>{if(tk<t-1e-15)throw Error('rk4: the time points must be increasing and >= t0');const h=(tk-t)/SUB;
    if(h>0)for(let s=0;s<SUB;s++){const k1=ev(t,y),k2=ev(t+h/2,y.map((v,i)=>v+h/2*k1[i])),k3=ev(t+h/2,y.map((v,i)=>v+h/2*k2[i])),k4=ev(t+h,y.map((v,i)=>v+h*k3[i]));
      y=y.map((v,i)=>v+h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]));t+=h;}
    t=tk;for(let i=0;i<n;i++)out[i*T.length+k]=y[i];});
  return M(n,T.length,out);};
// ---- int2d / int3d on triangle / tetrahedron meshes ----
const R7=(()=>{const s=Math.sqrt(15),a1=(6-s)/21,a2=(6+s)/21,w1=(155-s)/1200,w2=(155+s)/1200;
  return[[1/3,1/3,1/3,9/40],[a1,a1,1-2*a1,w1],[a1,1-2*a1,a1,w1],[1-2*a1,a1,a1,w1],[a2,a2,1-2*a2,w2],[a2,1-2*a2,a2,w2],[1-2*a2,a2,a2,w2]];})();
const tri=(p,q,r,fx,lev)=>{if(lev>0){const m=(u,v)=>[(u[0]+v[0])/2,(u[1]+v[1])/2],pq=m(p,q),qr=m(q,r),rp=m(r,p);
  return tri(p,pq,rp,fx,lev-1)+tri(pq,q,qr,fx,lev-1)+tri(rp,qr,r,fx,lev-1)+tri(pq,qr,rp,fx,lev-1);}
  const A=Math.abs((q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1]))/2;let s=0;
  R7.forEach(w=>{s+=w[3]*fx(w[0]*p[0]+w[1]*q[0]+w[2]*r[0],w[0]*p[1]+w[1]*q[1]+w[2]*r[1]);});return s*A;};
FM.int2d=Object.assign(a=>{if(a.length<3)throw Error('int2d: [I,err]=int2d(X,Y,f)');const X=numM(a[0],'int2d'),Y=numM(a[1],'int2d'),f=fnArg(a[2],'int2d');
  if(X.r!==3||Y.r!==3||X.c!==Y.c)throw Error('int2d: X and Y must be 3-by-N (one triangle per column)');
  const fx=(x,y)=>scalarOf(callFn(f,[S(x),S(y)]),'int2d');let I2=0,I3=0;
  for(let k=0;k<X.c;k++){const p=[X.d[k],Y.d[k]],q=[X.d[X.c+k],Y.d[Y.c+k]],r=[X.d[2*X.c+k],Y.d[2*Y.c+k]];I2+=tri(p,q,r,fx,1);I3+=tri(p,q,r,fx,2);}
  return[S(I3),S(Math.abs(I3-I2))];},{__w:1});F.int2d=a=>FM.int2d(a)[0];
const K5=[[.25,.25,.25,.25,-4/5],[.5,1/6,1/6,1/6,9/20],[1/6,.5,1/6,1/6,9/20],[1/6,1/6,.5,1/6,9/20],[1/6,1/6,1/6,.5,9/20]];
const tet=(P,fx,lev)=>{if(lev>0){const m=(i,j)=>P[i].map((v,k)=>(v+P[j][k])/2),M01=m(0,1),M02=m(0,2),M03=m(0,3),M12=m(1,2),M13=m(1,3),M23=m(2,3);
  const subs=[[P[0],M01,M02,M03],[M01,P[1],M12,M13],[M02,M12,P[2],M23],[M03,M13,M23,P[3]],[M01,M02,M03,M13],[M01,M02,M12,M13],[M02,M03,M13,M23],[M02,M12,M13,M23]];
  return subs.reduce((s,t)=>s+tet(t,fx,lev-1),0);}
  const d=(i)=>P[i].map((v,k)=>v-P[0][k]),u=d(1),v=d(2),w=d(3),V=Math.abs(u[0]*(v[1]*w[2]-v[2]*w[1])-u[1]*(v[0]*w[2]-v[2]*w[0])+u[2]*(v[0]*w[1]-v[1]*w[0]))/6;
  let s=0;K5.forEach(q=>{const c=[0,1,2].map(k=>q[0]*P[0][k]+q[1]*P[1][k]+q[2]*P[2][k]+q[3]*P[3][k]);s+=q[4]*fx(c[0],c[1],c[2]);});return s*V;};
FM.int3d=Object.assign(a=>{if(a.length<4)throw Error('int3d: [I,err]=int3d(X,Y,Z,f)');const X=numM(a[0],'int3d'),Y=numM(a[1],'int3d'),Z=numM(a[2],'int3d'),f=fnArg(a[3],'int3d');
  if(X.r!==4||Y.r!==4||Z.r!==4||X.c!==Y.c||X.c!==Z.c)throw Error('int3d: X, Y and Z must be 4-by-N (one tetrahedron per column)');
  const fx=(x,y,z)=>scalarOf(callFn(f,[S(x),S(y),S(z)]),'int3d');let I1=0,I2=0;
  for(let k=0;k<X.c;k++){const P=[0,1,2,3].map(i=>[X.d[i*X.c+k],Y.d[i*Y.c+k],Z.d[i*Z.c+k]]);I1+=tet(P,fx,1);I2+=tet(P,fx,2);}
  return[S(I2),S(Math.abs(I2-I1))];},{__w:1});F.int3d=a=>FM.int3d(a)[0];
// ---- nlinfit: [beta,R,J]=nlinfit(X,y,model,beta0), Levenberg-Marquardt with numerical Jacobian; model(beta,X) ----
FM.nlinfit=Object.assign(a=>{if(a.length<4)throw Error('nlinfit: [beta,R,J]=nlinfit(X,y,model,beta0)');const X=a[0],y=numM(a[1],'nlinfit').d,mo=fnArg(a[2],'nlinfit'),b0=numM(a[3],'nlinfit'),p=b0.d.length,n=y.length;
  const res=b=>{const m=flat(callFn(mo,[M(p,1,b.slice()),X]),'nlinfit');if(m.length!==n)throw Error('nlinfit: the model must return one value per observation');return y.map((v,i)=>v-m[i]);};
  const jac=(b,r0)=>{const J=new Array(n*p);for(let j=0;j<p;j++){const h=1e-7*Math.max(1,Math.abs(b[j])),bb=b.slice();bb[j]+=h;const r1=res(bb);for(let i=0;i<n;i++)J[i*p+j]=-(r1[i]-r0[i])/h;}return J;};
  let b=b0.d.slice(),r=res(b),cost=r.reduce((s,v)=>s+v*v,0),lam=1e-3;
  for(let it=0;it<200;it++){const J=jac(b,r);const A=new Array(p*p).fill(0),g=new Array(p).fill(0);
    for(let i=0;i<n;i++)for(let j=0;j<p;j++){g[j]+=J[i*p+j]*r[i];for(let k=0;k<p;k++)A[j*p+k]+=J[i*p+j]*J[i*p+k];}
    let improved=false;for(let tr=0;tr<30;tr++){const Am=A.slice();for(let j=0;j<p;j++)Am[j*p+j]+=lam*(A[j*p+j]||1);
      let st;try{st=F.inv([M(p,p,Am)]);}catch(e){lam*=10;continue;}const dlt=new Array(p).fill(0);for(let j=0;j<p;j++)for(let k=0;k<p;k++)dlt[j]+=st.d[j*p+k]*g[k];
      const bn=b.map((v,j)=>v+dlt[j]);let rn;try{rn=res(bn);}catch(e){lam*=10;continue;}const cn=rn.reduce((s,v)=>s+v*v,0);
      if(isFinite(cn)&&cn<cost){const rel=(cost-cn)/(cost+1e-300);b=bn;r=rn;cost=cn;lam=Math.max(lam/10,1e-12);improved=true;if(rel<1e-14)it=1e9;break;}lam*=10;}
    if(!improved||cost<1e-28)break;}
  return[M(p,1,b),M(n,1,r),M(n,p,jac(b,r))];},{__w:1});F.nlinfit=a=>FM.nlinfit(a)[0];
// ---- smooth(y,span): moving average with shrinking window at the ends ----
F.smooth=a=>{const y=numM(a[0],'smooth');let sp=a[1]?numM(a[1],'smooth').d[0]:5;if(!(sp>=1))throw Error('smooth: span must be >= 1');sp=Math.floor(sp);if(sp%2===0)sp--;if(sp<1)sp=1;
  const d=y.d,n=d.length,h=(sp-1)/2,o=new Array(n);for(let i=0;i<n;i++){const w=Math.min(h,i,n-1-i);let s=0;for(let k=i-w;k<=i+w;k++)s+=d[k];o[i]=s/(2*w+1);}return M(y.r,y.c,o);};
// ---- pchip(x,y,xi): shape-preserving piecewise cubic Hermite ----
F.pchip=a=>{if(a.length<3)throw Error('pchip: yi=pchip(x,y,xi)');const x=numM(a[0],'pchip').d,y=numM(a[1],'pchip').d,xi=numM(a[2],'pchip'),n=x.length;
  if(n<2||y.length!==n)throw Error('pchip: x and y must have the same length (>= 2)');for(let i=1;i<n;i++)if(!(x[i]>x[i-1]))throw Error('pchip: x must be strictly increasing');
  const h=[],dl=[];for(let i=0;i<n-1;i++){h.push(x[i+1]-x[i]);dl.push((y[i+1]-y[i])/h[i]);}
  const d=new Array(n).fill(0);
  if(n===2){d[0]=d[1]=dl[0];}else{
    for(let k=1;k<n-1;k++){if(dl[k-1]*dl[k]>0){const w1=2*h[k]+h[k-1],w2=h[k]+2*h[k-1];d[k]=(w1+w2)/(w1/dl[k-1]+w2/dl[k]);}}
    const edge=(h0,h1,d0,d1)=>{let s=((2*h0+h1)*d0-h0*d1)/(h0+h1);if(Math.sign(s)!==Math.sign(d0))s=0;else if(Math.sign(d0)!==Math.sign(d1)&&Math.abs(s)>3*Math.abs(d0))s=3*d0;return s;};
    d[0]=edge(h[0],h[1],dl[0],dl[1]);d[n-1]=edge(h[n-2],h[n-3],dl[n-2],dl[n-3]);}
  return map(xi,v=>{let k=0;if(v>=x[n-1])k=n-2;else{let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(x[m]<=v)lo=m;else hi=m;}k=lo;}
    const t=(v-x[k])/h[k],t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*y[k]+(t3-2*t2+t)*h[k]*d[k]+(-2*t3+3*t2)*y[k+1]+(t3-t2)*h[k]*d[k+1];});};
// ---- gmres: [x,flag,relres,iter]=gmres(A,b,restart,tol,maxit,x0) ----
FM.gmres=Object.assign(a=>{if(a.length<2)throw Error('gmres: [x,flag,relres,iter]=gmres(A,b,restart,tol,maxit,x0)');let A=a[0];const b=numM(a[1],'gmres').d,n=b.length;
  const empty=v=>!v||(v.d&&!v.d.length);const rs0=empty(a[2])?Math.min(n,20):Math.min(n,Math.floor(a[2].d[0])),tol=empty(a[3])?1e-6:a[3].d[0],maxit=empty(a[4])?Math.min(n,10):Math.floor(a[4].d[0]);
  let mv;if(A.fn)mv=x=>flat(callFn(A,[M(n,1,x.slice())]),'gmres');else{if(A.sp)A=F.full([A]);numM(A,'gmres');if(A.r!==n||A.c!==n)throw Error('gmres: A must be square with the size of b');mv=x=>{const o=new Array(n).fill(0);for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=A.d[i*n+j]*x[j];o[i]=s;}return o;};}
  let x=empty(a[5])?new Array(n).fill(0):numM(a[5],'gmres').d.slice();const nb=Math.sqrt(b.reduce((s,v)=>s+v*v,0))||1,dot=(u,v)=>u.reduce((s,q,i)=>s+q*v[i],0),nrm=u=>Math.sqrt(dot(u,u));
  let relres=1,iters=0,flag=1;
  for(let outer=0;outer<maxit;outer++){const Ax=mv(x),r=b.map((v,i)=>v-Ax[i]),beta=nrm(r);relres=beta/nb;if(relres<=tol){flag=0;break;}
    const V=[r.map(v=>v/beta)],H=[],cs=[],sn=[],g=[beta];let m=0;
    for(let j=0;j<rs0;j++){let w=mv(V[j]);const hj=new Array(j+2).fill(0);for(let i=0;i<=j;i++){hj[i]=dot(w,V[i]);w=w.map((v,k)=>v-hj[i]*V[i][k]);}
      hj[j+1]=nrm(w);for(let i=0;i<j;i++){const t=cs[i]*hj[i]+sn[i]*hj[i+1];hj[i+1]=-sn[i]*hj[i]+cs[i]*hj[i+1];hj[i]=t;}
      const den=Math.hypot(hj[j],hj[j+1])||1e-300;cs.push(hj[j]/den);sn.push(hj[j+1]/den);hj[j]=den;g.push(-sn[j]*g[j]);g[j]=cs[j]*g[j];
      H.push(hj);m=j+1;iters++;if(hj[j+1]!==undefined&&Math.abs(g[j+1])/nb<=tol||false){}
      const nxt=nrm(w);if(nxt<1e-14){break;}V.push(w.map(v=>v/(hj[j+1]===den?nxt:nxt)));if(Math.abs(g[j+1])/nb<=tol)break;}
    const yv=new Array(m).fill(0);for(let i=m-1;i>=0;i--){let s=g[i];for(let k=i+1;k<m;k++)s-=H[k][i]*yv[k];yv[i]=s/H[i][i];}
    for(let i=0;i<m;i++)for(let k=0;k<n;k++)x[k]+=yv[i]*V[i][k];
    const Ax2=mv(x);relres=nrm(b.map((v,i)=>v-Ax2[i]))/nb;if(relres<=tol){flag=0;break;}}
  return[M(n,1,x),S(flag),S(relres),S(iters)];},{__w:1});F.gmres=a=>FM.gmres(a)[0];
// ---- condest / cplxpair / isdefinite ----
F.condest=a=>{let A=a[0];if(A&&A.sp)A=F.full([A]);numM(A,'condest');if(A.r!==A.c)throw Error('condest: A must be square');
  const n1=B=>{let m=0;for(let j=0;j<B.c;j++){let s=0;for(let i=0;i<B.r;i++)s+=Math.abs(B.d[i*B.c+j]);m=Math.max(m,s);}return m;};
  let iv;try{iv=F.inv([A]);}catch(e){return S(Infinity);}if(iv.d.some(v=>!isFinite(v)))return S(Infinity);return S(n1(A)*n1(iv));};
F.cplxpair=a=>{const z=numM(a[0],'cplxpair'),tol=a[1]?a[1].d[0]:100*2.220446049250313e-16,n=z.d.length,im=z.im||new Array(n).fill(0),re=z.d;
  const idx=[...Array(n).keys()],isR=i=>Math.abs(im[i])<=tol*Math.hypot(re[i],im[i]);const reals=idx.filter(isR).sort((p,q)=>re[p]-re[q]),cx=idx.filter(i=>!isR(i)).sort((p,q)=>re[p]-re[q]||im[p]-im[q]);
  const out=[],used=new Array(n).fill(false);cx.forEach(i=>{if(used[i])return;let k=-1;for(const j of cx)if(!used[j]&&j!==i&&Math.abs(re[j]-re[i])<=tol*Math.hypot(re[i],im[i])&&Math.abs(im[j]+im[i])<=tol*Math.hypot(re[i],im[i])){k=j;break;}
    if(k<0)throw Error('cplxpair: complex numbers cannot be paired into conjugates');used[i]=used[k]=true;const neg=im[i]<0?i:k,pos=im[i]<0?k:i;out.push(neg,pos);});
  const ord=out.concat(reals);return CX(z.r,z.c,ord.map(i=>re[i]),ord.map(i=>im[i]));};
F.isdefinite=a=>{let A=a[0];if(A&&A.sp)A=F.full([A]);numM(A,'isdefinite');if(A.r!==A.c)throw Error('isdefinite: A must be square');const tol=a[1]?a[1].d[0]:1e-10*nlAbsMax(A.d, 1);
  for(let i=0;i<A.r;i++)for(let j=0;j<i;j++)if(Math.abs(A.d[i*A.c+j]-A.d[j*A.c+i])>1e-10*Math.max(1,Math.abs(A.d[i*A.c+j])))return S(-1);
  const e=F.spec([A]).d;if(e.every(v=>v>tol))return S(1);if(e.every(v=>v>=-tol))return S(0);return S(-1);};
['rk4','int2d','int3d','nlinfit','smooth','pchip','gmres','condest','cplxpair','isdefinite'].forEach(n=>CPASS.add(n));
['rk4','int2d','int3d','nlinfit'].forEach(n=>FNARG.add(n));
})();
addHelp(String.raw`cat:Numerics extras (step 110)
rk4|y=rk4(y0,t0,t,f)|Fixed-step 4th order Runge-Kutta (20 sub-steps per interval); f(t,y) returns dy/dt. One column per time point.|function yd=f(t,y), yd=-y, endfunction; y=rk4(1,0,0:0.5:2,f)
int2d|[I,err]=int2d(X,Y,f)|Integral of f(x,y) over triangles (one per column of the 3-by-N matrices X and Y).|X=[0 0;1 1;1 0]; Y=[0 0;0 1;1 1]; deff("z=f(x,y)","z=x*y"); int2d(X,Y,f)
int3d|[I,err]=int3d(X,Y,Z,f)|Integral of f(x,y,z) over tetrahedra (4-by-N matrices, one tetrahedron per column).|deff("w=g(x,y,z)","w=1"); int3d([0;1;0;0],[0;0;1;0],[0;0;0;1],g)
nlinfit|[b,R,J]=nlinfit(X,y,model,b0)|Nonlinear least squares (Levenberg-Marquardt); model(b,X) returns the fitted values.|deff("m=mdl(b,x)","m=b(1)*exp(b(2)*x)"); nlinfit(0:4,2*exp(0.5*(0:4)),mdl,[1;1])
smooth|smooth(y,span)|Moving average (odd span, default 5) with shrinking window at the ends.|smooth([0 0 9 0 0],3)
pchip|pchip(x,y,xi)|Shape-preserving cubic interpolation (no overshoot).|pchip([0 1 2 3],[0 0 1 1],1.5)
gmres|[x,flag,relres,iter]=gmres(A,b,restart,tol,maxit,x0)|GMRES iterative solver for A*x=b (A dense, sparse or a function handle).|gmres([4 1;1 3],[1;2])
condest|condest(A)|1-norm condition number.|condest([1 2;3 4])
cplxpair|cplxpair(z)|Orders complex numbers in conjugate pairs (negative imaginary part first), reals last.|cplxpair([1+2*%i 3 1-2*%i])
isdefinite|isdefinite(A,tol)|1 if A is symmetric positive definite, 0 if positive semi-definite, -1 otherwise.|isdefinite([2 0;0 1])
`);
(function(){
const D='deff("z=f2(x,y)","z=x*y"); deff("w=f3(x,y,z)","w=x"); deff("w=one(x,y,z)","w=1"); deff("dy=fy(t,y)","dy=-y"); deff("m=mdl(b,x)","m=b(1)*exp(b(2)*x)"); ';
const T=(c,e)=>nlTest('num110',D+c,e);
T('y=rk4(1,0,[0.5 1],fy); disp(round(1e7*y(2))/1e7)','0.36788');
T('X=[0 0;1 1;1 0]; Y=[0 0;0 1;1 1]; disp(round(1e8*int2d(X,Y,f2))/1e8)','0.25');
T('X=[0 0;1 1;1 0]; Y=[0 0;0 1;1 1]; [I,e]=int2d(X,Y,f2); disp(e<1e-9)','T');
T('disp(round(1e8*int3d([0;1;0;0],[0;0;1;0],[0;0;0;1],one))/1e8)','0.16667');T('disp(round(1e8*int3d([0;1;0;0],[0;0;1;0],[0;0;0;1],f3))/1e8)','0.041667');
T('b=nlinfit(0:4,2*exp(0.5*(0:4)),mdl,[1;1]); disp(round(1e4*b(1))/1e4, round(1e4*b(2))/1e4)','2');
T('disp(sum(smooth([0 0 9 0 0],3)))','9');T('disp(smooth([1 2 3 4 5],3))','1');
T('disp(pchip([0 1 2 3],[0 0 1 1],1.5))','0.5');T('disp(pchip([0 1 2 3],[0 0 1 1],[0 1 2 3]))','0');T('disp(max(pchip([0 1 2 3 4],[0 0 0 1 1],0:0.1:4))<=1+1e-12)','T');
T('[x,fl,rr,it]=gmres([4 1;1 3],[1;2]); disp(round(1e4*x(1))/1e4, fl)','0.0909');T('x=gmres(sparse([4 1;1 3]),[1;2]); disp(round(1e4*x(2))/1e4)','0.6364');
T('A=diag([1:30])+0.01*ones(30,30); b=ones(30,1); [x,fl]=gmres(A,b,10,1e-10,200); disp(fl, norm(A*x-b)<1e-8)','0');
T('disp(condest([1 2;3 4]))','21');T('disp(condest(eye(3,3)))','1');
T('z=cplxpair([1+2*%i 3 1-2*%i]); disp(imag(z(1)), real(z(3)))','-2');
T('disp(isdefinite([2 0;0 1]), isdefinite([1 0;0 -1]), isdefinite([1 0;0 0]))','1');
T('try, rk4(1,0,[1 2],1); catch, disp("err"); end','err');T('try, int2d([0 0;1 1],[0 0;1 1],f2); catch, disp("err"); end','err');T('try, pchip([0 0],[1 2],0); catch, disp("err"); end','err');
T('try, cplxpair([1+%i 2]); catch, disp("err"); end','err');T('try, isdefinite([1 2 3]); catch, disp("err"); end','err');T('try, gmres([1 2;3 4],[1;2;3]); catch, disp("err"); end','err');
})();
addNews('Step 110 – Numerics extras','rk4, int2d, int3d, nlinfit, smooth, pchip, gmres, condest, cplxpair and isdefinite.');

