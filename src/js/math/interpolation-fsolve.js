/* ===== Step 76 (plan step 7/20): interpolation, curve fitting, fsolve ===== */
(function(){
const isFn=v=>!!v&&(v.fn===true||isStr(v));
const slopes=(x,y,type)=>{
  const n=x.length,h=[],dl=[];
  for(let i=0;i<n-1;i++){h.push(x[i+1]-x[i]);dl.push((y[i+1]-y[i])/h[i]);}
  if(n===2)return[dl[0],dl[0]];
  if(type==='monotone'||type==='pchip'||type==='fast'){
    const d=new Array(n).fill(0);
    for(let i=1;i<n-1;i++){if(dl[i-1]*dl[i]>0){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];d[i]=(w1+w2)/(w1/dl[i-1]+w2/dl[i]);}}
    const end=(h0,h1,d0,d1)=>{let s=((2*h0+h1)*d0-h0*d1)/(h0+h1);if(s*d0<=0)s=0;else if(d0*d1<=0&&Math.abs(s)>3*Math.abs(d0))s=3*d0;return s;};
    d[0]=end(h[0],h[1],dl[0],dl[1]);d[n-1]=end(h[n-2],h[n-3],dl[n-2],dl[n-3]);return d;
  }
  if(type==='not_a_knot'&&n===3){const c=(dl[1]-dl[0])/(h[0]+h[1]);return[dl[0]-c*h[0],dl[0]+c*h[0],dl[0]+c*(h[0]+2*h[1])];}
  if(type!=='natural'&&type!=='not_a_knot')throw Error("splin: unknown spline type '"+type+"'");
  const A=Array.from({length:n},()=>new Array(n).fill(0)),b=new Array(n).fill(0);
  for(let i=1;i<n-1;i++){A[i][i-1]=h[i];A[i][i]=2*(h[i-1]+h[i]);A[i][i+1]=h[i-1];b[i]=3*(h[i]*dl[i-1]+h[i-1]*dl[i]);}
  if(type==='natural'){A[0][0]=2;A[0][1]=1;b[0]=3*dl[0];A[n-1][n-2]=1;A[n-1][n-1]=2;b[n-1]=3*dl[n-2];}
  else{
    A[0][0]=h[1];A[0][1]=h[0]+h[1];b[0]=((h[0]+2*(h[0]+h[1]))*h[1]*dl[0]+h[0]*h[0]*dl[1])/(h[0]+h[1]);
    const p=h[n-2],q=h[n-3];A[n-1][n-2]=p+q;A[n-1][n-1]=q;b[n-1]=(p*p*dl[n-3]+(2*(p+q)+p)*q*dl[n-2])/(p+q);
  }
  return solveLin(fromRows(A),M(n,1,b)).d;
};
const hermite=(x,y,d,v,out)=>{
  const n=x.length;let u=v;
  if(out==='periodic'){const L=x[n-1]-x[0];u=x[0]+(((v-x[0])%L)+L)%L;}
  else if(u<x[0]||u>x[n-1]){
    const e=u<x[0]?0:n-1;
    if(out==='by_nan')return[NaN,NaN];if(out==='by_zero')return[0,0];
    if(out==='linear')return[y[e]+d[e]*(u-x[e]),d[e]];
    if(out==='C0'||out===undefined)return[y[e],0];
  }
  if(isNaN(u))return[NaN,NaN];
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(x[m]>u)hi=m;else lo=m;}
  const h=x[hi]-x[lo],t=(u-x[lo])/h,t2=t*t,t3=t2*t;
  const val=(2*t3-3*t2+1)*y[lo]+(t3-2*t2+t)*h*d[lo]+(-2*t3+3*t2)*y[hi]+(t3-t2)*h*d[hi];
  const der=((6*t2-6*t)*y[lo]+(3*t2-4*t+1)*h*d[lo]+(-6*t2+6*t)*y[hi]+(3*t2-2*t)*h*d[hi])/h;
  return[val,der];
};
const sortXY=(xs,ys)=>{const i=xs.map((_,k)=>k).sort((p,q)=>xs[p]-xs[q]);return[i.map(k=>xs[k]),i.map(k=>ys[k])];};
const chk=(x,y,nm)=>{if(x.length!==y.length)throw Error(nm+': x and y must have the same length');if(x.length<2)throw Error(nm+': at least two points are required');for(let i=1;i<x.length;i++)if(!(x[i]>x[i-1]))throw Error(nm+': x must be strictly increasing');};
F.splin=a=>{const x=a[0].d,y=a[1].d,t=a[2]?toS(a[2]):'not_a_knot';chk(x,y,'splin');return M(x.length,1,slopes(x,y,t));};
const interpEval=a=>{
  const xp=a[0],x=a[1].d,y=a[2].d,d=a[3].d,o=a[4]?toS(a[4]):'C0';chk(x,y,'interp');
  if(d.length!==x.length)throw Error('interp: d must have the same length as x');
  const r=xp.d.map(v=>hermite(x,y,d,v,o));return r;
};
F.interp=a=>{const r=interpEval(a);return M(a[0].r,a[0].c,r.map(q=>q[0]));};
FM.interp=a=>{const r=interpEval(a);return[M(a[0].r,a[0].c,r.map(q=>q[0])),M(a[0].r,a[0].c,r.map(q=>q[1]))];};
const oldI1=interp1;
F.interp1=a=>{
  if(a.length<3)throw Error('interp1: x, y and xq expected');
  const m=a[3]&&isStr(a[3])?a[3].str:'linear',ex=a[4];
  let [x,y]=sortXY(a[0].d,a[1].d);if(x.length!==y.length)throw Error('interp1: x and y must have the same length');
  const q=a[2];let f;
  const ext=ex&&isStr(ex)&&ex.str==='extrap',fill=ex&&!isStr(ex)?ex.d[0]:NaN;
  if(m==='spline'||m==='pchip'||m==='cubic'){
    chk(x,y,'interp1');const d=slopes(x,y,m==='spline'?'not_a_knot':'pchip');
    f=v=>{if(v<x[0]||v>x[x.length-1]){if(!ext)return fill;}return hermite(x,y,d,v,'natural')[0];};
  }else if(['linear','nearest','previous','next'].includes(m)){
    const base=oldI1(x,y,q,m);
    f=v=>{if(v<x[0]||v>x[x.length-1]){if(!ext)return fill;if(m==='linear'){const k=v<x[0]?0:x.length-2;return y[k]+(y[k+1]-y[k])*(v-x[k])/(x[k+1]-x[k]);}return v<x[0]?y[0]:y[y.length-1];}return base(v);};
  }else throw Error("interp1: unknown method '"+m+"'");
  return M(q.r,q.c,q.d.map(f));
};
F.interpln=a=>{
  const P=a[0],n=P.c;if(P.r!==2||n<2)throw Error('interpln: first argument must be a 2xN matrix, N>=2');
  const x=[],y=[];for(let j=0;j<n;j++){x.push(P.d[j]);y.push(P.d[n+j]);}
  const xp=a[1];return M(xp.r,xp.c,xp.d.map(v=>{let k=0;while(k<n-2&&v>x[k+1])k++;return y[k]+(y[k+1]-y[k])*(v-x[k])/(x[k+1]-x[k]);}));
};
F.interp2=a=>{
  if(a.length<5)throw Error('interp2: expected (xp,yp,x,y,C [,outmode])');
  const xp=a[0],yp=a[1],x=a[2].d,y=a[3].d,C=a[4],o=a[5]?toS(a[5]):'C0';
  if(xp.d.length!==yp.d.length)throw Error('interp2: xp and yp must have the same size');
  if(C.r!==x.length||C.c!==y.length)throw Error('interp2: C must be length(x)-by-length(y)');
  const loc=(g,v)=>{let k=0;while(k<g.length-2&&v>g[k+1])k++;return k;};
  return M(xp.r,xp.c,xp.d.map((u,i)=>{
    const w=yp.d[i];
    if((u<x[0]||u>x[x.length-1]||w<y[0]||w>y[y.length-1])){if(o==='by_nan')return NaN;if(o==='by_zero')return 0;}
    let uu=u,ww=w;if(o==='C0'||o==='periodic'){uu=Math.min(Math.max(u,x[0]),x[x.length-1]);ww=Math.min(Math.max(w,y[0]),y[y.length-1]);}
    const i0=loc(x,uu),j0=loc(y,ww),s=(uu-x[i0])/(x[i0+1]-x[i0]),t=(ww-y[j0])/(y[j0+1]-y[j0]);
    const c=(p,q)=>C.d[p*C.c+q];
    return(1-s)*(1-t)*c(i0,j0)+s*(1-t)*c(i0+1,j0)+(1-s)*t*c(i0,j0+1)+s*t*c(i0+1,j0+1);
  }));
};
/* ---- Levenberg-Marquardt least squares ---- */
const nrm2=v=>{let s=0;for(const q of v)s+=q*q;return s;};
function lm(res,x0,jacf){
  let x=x0.slice(),n=x.length,f=res(x),lam=1e-3,it=0,ok=false;
  const jac=v=>{if(jacf)return jacf(v);const f0=res(v),J=[];for(let j=0;j<n;j++){const h=1e-7*Math.max(1,Math.abs(v[j])),p=v.slice();p[j]+=h;const f1=res(p);J.push(f1.map((q,i)=>(q-f0[i])/h));}return J;};
  for(;it<300;it++){
    const J=jac(x),m=f.length,A=Array.from({length:n},()=>new Array(n).fill(0)),g=new Array(n).fill(0);
    for(let i=0;i<n;i++){for(let k=0;k<m;k++)g[i]+=J[i][k]*f[k];for(let j=i;j<n;j++){let s=0;for(let k=0;k<m;k++)s+=J[i][k]*J[j][k];A[i][j]=A[j][i]=s;}}
    if(Math.sqrt(nrm2(g))<1e-12*Math.max(1,Math.sqrt(nrm2(f)))){ok=true;break;}
    let improved=false;
    for(let tr=0;tr<30;tr++){
      const B=A.map((r,i)=>r.map((q,j)=>i===j?q+lam*Math.max(q,1e-12):q));
      let dx;try{dx=solveLin(fromRows(B),M(n,1,g.map(q=>-q))).d;}catch(e){lam*=10;continue;}
      const xn=x.map((q,i)=>q+dx[i]),fn=res(xn);
      if(nrm2(fn)<nrm2(f)||!isFinite(nrm2(f))){const rel=Math.sqrt(nrm2(dx))/(1e-12+Math.sqrt(nrm2(x)));x=xn;const gain=nrm2(f)-nrm2(fn);f=fn;lam=Math.max(lam/5,1e-12);improved=true;if(rel<1e-12||gain<1e-24*Math.max(1,nrm2(f))){ok=true;}break;}
      lam*=4;
    }
    if(!improved){ok=true;break;}if(ok)break;
  }
  return{x:x,f:f,it:it,ok:ok};
}
const vres=(fh,x0,extra)=>v=>{const r=callFn(fh,[M(x0.r,x0.c,v)].concat(extra||[]));if(!r||isStr(r))throw Error('function must return a numeric vector');return r.d.slice();};
const colv=d=>M(d.length,1,d);
const lsArgs=(a,nm)=>{const fh=a[0];if(!isFn(fh))throw Error(nm+': first argument must be a function');const x0=a[a.length-1];if(!x0||isStr(x0)||x0.fn)throw Error(nm+': starting point x0 expected');return[fh,x0,a.length>=3&&isFn(a[1])?a[1]:null];};
const leastsq=a=>{const[fh,x0,jh]=lsArgs(a,'leastsq');const jf=jh?v=>{const J=callFn(jh,[M(x0.r,x0.c,v)]);const r=[];for(let j=0;j<J.c;j++){const c=[];for(let i=0;i<J.r;i++)c.push(J.d[i*J.c+j]);r.push(c);}return r;}:null;
  const s=lm(vres(fh,x0),x0.d,jf);return[S(0.5*nrm2(s.f)),M(x0.r,x0.c,s.x),colv(s.f)];};
F.leastsq=a=>leastsq(a)[0];FM.leastsq=leastsq;
const lsqr=a=>{const x0=a[0],fh=a[1],m=a[2]?a[2].d[0]:undefined;
  let extra=m!==undefined?[S(m)]:[],r;try{r=vres(fh,x0,extra)(x0.d);}catch(e){extra=[];r=vres(fh,x0,extra)(x0.d);}
  const s=lm(vres(fh,x0,extra),x0.d);return[M(x0.r,x0.c,s.x),colv(s.f),S(s.ok?1:2)];};
F.lsqrsolve=a=>lsqr(a)[0];FM.lsqrsolve=lsqr;
const datafit=a=>{
  const fh=a[0],Z=a[1],p0=a[a.length-1];if(!isFn(fh)||!Z||Z.fn||isStr(Z))throw Error('datafit: expected (fun, Z, p0)');
  const res=p=>{let out=[];for(let j=0;j<Z.c;j++){const z=M(Z.r,1,Array.from({length:Z.r},(_,i)=>Z.d[i*Z.c+j])),r=callFn(fh,[M(p0.r,p0.c,p),z]);out=out.concat(r.d);}return out;};
  const s=lm(res,p0.d);return[M(p0.r,p0.c,s.x),S(nrm2(s.f))];};
F.datafit=a=>datafit(a)[0];FM.datafit=datafit;
/* ---- fsolve with optional Jacobian, tolerance and info ---- */
const fsol=a=>{
  let fh,x0,k=2;if(isFn(a[0])){fh=a[0];x0=a[1];}else{x0=a[0];fh=a[1];}
  if(!x0||isStr(x0)||!isFn(fh))throw Error('fsolve: expected (x0, fun [,fjac] [,tol])');
  let jh=null,tol=1e-10;for(;k<a.length;k++){if(isFn(a[k]))jh=a[k];else if(a[k]&&!isStr(a[k]))tol=a[k].d[0];}
  const n=x0.d.length,ev=v=>{const r=callFn(fh,[M(x0.r,x0.c,v)]);if(!r||isStr(r)||r.d.length!==n)throw Error('fsolve: function must return '+n+' values');return r.d.slice();};
  let x=x0.d.slice(),f=ev(x),info=4;
  for(let it=0;it<200;it++){
    const nf=Math.sqrt(nrm2(f));if(nf<=tol){info=1;break;}
    let J;
    if(jh){const j=callFn(jh,[M(x0.r,x0.c,x)]);J=Array.from({length:n},(_,i)=>Array.from({length:n},(_,c)=>j.d[i*j.c+c]));}
    else{J=Array.from({length:n},()=>new Array(n));for(let c=0;c<n;c++){const h=1e-7*Math.max(1,Math.abs(x[c])),p=x.slice();p[c]+=h;const f1=ev(p);for(let i=0;i<n;i++)J[i][c]=(f1[i]-f[i])/h;}}
    let dx;try{dx=solveLin(fromRows(J),colv(f.map(q=>-q))).d;if(dx.some(q=>!isFinite(q)))throw 0;}
    catch(e){const A=fromRows(J);dx=solveLin(M(n,n,matmul(transpose(A),A).d.map((q,i)=>q+((i%n)===((i/n)|0)?1e-6:0))),matmul(transpose(A),colv(f.map(q=>-q)))).d;}
    let lam=1,fn,xn;
    for(let t=0;t<30;t++){xn=x.map((q,i)=>q+lam*dx[i]);fn=ev(xn);if(Math.sqrt(nrm2(fn))<nf*(1-1e-4*lam))break;lam/=2;if(t===29){fn=null;}}
    if(!fn)break;x=xn;f=fn;
  }
  if(info!==1&&n===1&&!jh){try{const r=fzeroScalar(fh,x0.d);const f2=ev([r]);if(Math.abs(f2[0])<Math.abs(f[0])){x=[r];f=f2;info=Math.abs(f2[0])<=tol?1:4;}}catch(e){}}
  return[M(x0.r,x0.c,x),M(x0.r,x0.c,f),S(info)];
};
F.fsolve=a=>fsol(a)[0];FM.fsolve=fsol;
addHelp(`cat:Interpolation & fitting
splin|d = splin(x, y [, type])|Cubic spline slopes at the knots. type: 'not_a_knot' (default), 'natural', 'monotone'.|d = splin(0:4, (0:4).^3)
interp|yp = interp(xp, x, y, d [, outmode])|Evaluate a cubic Hermite/spline (from splin). [yp,yp1]=interp(...) also returns derivatives. outmode: 'C0','natural','linear','by_zero','by_nan','periodic'.|[y,dy]=interp(2.5,0:4,(0:4).^2,splin(0:4,(0:4).^2))
interp1|yi = interp1(x, y, xi [, method [, extrap]])|Methods: linear, nearest, previous, next, spline (not-a-knot), pchip/cubic. extrap = 'extrap' or a fill value (default %nan).|interp1(1:4,[1 4 9 16],2.5,'spline')
interp2|zp = interp2(xp, yp, x, y, C [, outmode])|Bilinear interpolation of C(i,j) at points (xp,yp).|interp2(1.5,1.5,1:3,1:3,[1 2 3;4 5 6;7 8 9])
interpln|yp = interpln([x;y], xp)|Piecewise-linear interpolation through a 2xN point set (end segments extrapolate).|interpln([1 2 3;1 4 9],2.5)
leastsq|[f,xopt,g] = leastsq(fun [,jac], x0)|Levenberg-Marquardt minimisation of 0.5*||fun(x)||^2.|function e=res(x), e=[x(1)-2;x(2)*3-9], endfunction; [f,x]=leastsq(res, [1;1])
lsqrsolve|[x,v,info] = lsqrsolve(x0, fun, m)|Nonlinear least squares; fun(x [,m]) returns a residual vector.|lsqrsolve([1;1],@(x) [x(1)-2;x(2)-3],2)
datafit|[p,err] = datafit(fun, Z, p0)|Fit parameters p so that fun(p,z) is ~0 for each column z of Z.|datafit(@(p,z) z(2)-p(1)*z(1)-p(2), [1 2 3;2 4 6.1], [1;0])
fsolve|[x,v,info] = fsolve(x0, fun [,fjac] [,tol])|Solve fun(x)=0 (damped Newton, optional analytic Jacobian). info=1 means converged.|[x,v,info]=fsolve([1;1],@(x) [x(1)^2+x(2)^2-4; x(1)-x(2)])`);
const t=(g,r)=>{if(window.nlTest)nlTest(g,r[0],r[1]);};
[['y=interp1(0:4,(0:4).^3,2.5,"spline"); disp(abs(y-15.625)<1e-9)','T'],
 ['y=interp1(1:3,[1 4 9],4,"linear","extrap"); disp(y)','14'],
 ['d=splin(0:4,(0:4).^3); disp(abs(interp(1.5,0:4,(0:4).^3,d)-3.375)<1e-9)','T'],
 ['disp(interpln([1 2 3;1 4 9],1.5))','2.5'],
 ['disp(interp2(1.5,2.5,1:3,1:3,[1 2 3;4 5 6;7 8 9]))','4'],
 ['[x,v,i]=fsolve([1;1],@(x) [x(1)^2+x(2)^2-4; x(1)-x(2)]); disp(abs(x(1)-sqrt(2))<1e-6); disp(i)','1'],
 ['[x,v,i]=fsolve(1,@(x) x^2-2,@(x) 2*x); disp(abs(x-sqrt(2))<1e-8)','T'],
 ['[f,x]=leastsq(@(p) [p(1)-2;p(2)+1;p(1)+p(2)-1.0],[0;0]); disp(abs(x(1)-2)<1e-6)','T'],
 ['p=datafit(@(p,z) z(2)-p(1)*z(1)-p(2),[1 2 3 4;3 5 7 9],[0;0]); disp(abs(p(1)-2)<1e-6)','T']
].forEach(r=>t('interp-fit',r));
addDemo('demo_step76_interp_fit.sce',String.raw`// Step 76: interpolation, fitting, fsolve
x=0:5; y=sin(x);
xi=linspace(0,5,11);
disp(interp1(x,y,xi,"spline"));
disp(interp1(x,y,xi,"pchip"));
d=splin(x,y,"natural"); [yp,dy]=interp(2.5,x,y,d); disp([yp dy]);
[p,err]=datafit(@(p,z) z(2)-p(1)*exp(-p(2)*z(1)), [0 1 2 3;2 1.2 0.7 0.45], [2;0.5]);
disp(p); disp(err);
[sol,v,info]=fsolve([1;1],@(x) [x(1)^2+x(2)^2-4; x(1)-x(2)]);
disp(sol'); disp(info);
`);
addNews('Step 76 – Interpolation & fitting','New: splin/interp (natural, not-a-knot, monotone), interp1 pchip/cubic/extrap, interp2, interpln, leastsq, lsqrsolve, datafit (Levenberg-Marquardt), fsolve with Jacobian, tol and info output. See demo_step76_interp_fit.sce.');
})();

