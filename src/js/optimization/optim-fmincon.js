/* ===== Step 101 (plan step 4/20): optimization II – real optim() (BFGS, bounds, [f,g,ind] cost functions), fmincon, lsqnonlin, optimset/optimget, vector numderivative with Hessian; bare function names now work in [a,b]=f(...) calls ===== */
(function(){
const toH=h=>(h&&isStr(h))?{fn:true,name:h.str}:h;
function evalCost(h,x,ind){
  h=toH(h);if(!h||!h.fn)throw Error('optim: the cost function must be a function name or handle');
  if(h.name&&funcs.has(h.name)){const f=funcs.get(h.name);
    const r=callUser(h.name,[x,S(ind)].slice(0,Math.max(1,f.params.length)),Math.min(3,Math.max(1,f.outs.length)));
    if(!r[0]||isStr(r[0])||!r[0].d.length)throw Error('optim: the cost function must return a number');
    return{f:r[0].d[0],g:r[1]&&r[1].d&&r[1].d.length===x.d.length?r[1].d.slice():null};}
  const r=callFn(h,[x,S(ind)].slice(0,(h.params&&h.params.length)||1));
  if(!r||isStr(r)||!r.d.length)throw Error('optim: the cost function must return a number');
  return{f:r.d[0],g:null};}
function numGrad(fv,v,lb,ub){return v.map((xi,i)=>{const h=1e-6*Math.max(1,Math.abs(xi));let a=xi+h,b=xi-h;
  if(ub&&a>ub[i])a=xi;if(lb&&b<lb[i])b=xi;if(a===b)return 0;const p=v.slice(),q=v.slice();p[i]=a;q[i]=b;return(fv(p)-fv(q))/(a-b);});}
const dotp=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;};
// projected BFGS with Armijo backtracking.  fg(v) -> {f,g}
function minimize(fg,x0,lb,ub,maxit,tolg){
  const n=x0.length,clip=v=>v.map((t,i)=>Math.min(ub?ub[i]:Infinity,Math.max(lb?lb[i]:-Infinity,t)));
  let x=clip(x0),e=fg(x),H=null,lastFree='',nf=1;
  for(let it=0;it<maxit;it++){
    const free=x.map((xi,i)=>!((lb&&xi<=lb[i]+1e-12&&e.g[i]>0)||(ub&&xi>=ub[i]-1e-12&&e.g[i]<0)));
    const pg=e.g.map((g,i)=>free[i]?g:0),gn=Math.sqrt(dotp(pg,pg));
    if(gn<=tolg*Math.max(1,Math.abs(e.f)))return{x,f:e.f,g:e.g,it,nf};
    const key=free.join('');if(!H||key!==lastFree){H=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));lastFree=key;}
    let d=H.map((r,i)=>free[i]?-dotp(r.map((v,j)=>free[j]?v:0),pg):0);
    if(dotp(d,pg)>=0){H=H.map((r,i)=>r.map((_,j)=>i===j?1:0));d=pg.map(v=>-v);}
    let al=it===0&&!ub&&!lb?Math.min(1,1/Math.max(gn,1e-12)):1,ok=false,xn,en;
    for(let k=0;k<60;k++){xn=clip(x.map((t,i)=>t+al*d[i]));en=fg(xn);nf++;
      const dec=dotp(e.g,xn.map((t,i)=>t-x[i]));
      if(en.f<=e.f+1e-4*dec||(en.f<e.f&&k>40)){ok=true;break;}al*=0.5;}
    if(!ok)return{x,f:e.f,g:e.g,it,nf};
    const s=xn.map((t,i)=>t-x[i]),y=en.g.map((t,i)=>t-e.g[i]),sy=dotp(s,y);
    if(sy>1e-12){const Hy=H.map(r=>dotp(r,y)),yHy=dotp(y,Hy);
      for(let i=0;i<n;i++)for(let j=0;j<n;j++)H[i][j]+=(1+yHy/sy)*s[i]*s[j]/sy-(Hy[i]*s[j]+s[i]*Hy[j])/sy;}
    const stepn=Math.sqrt(dotp(s,s));x=xn;e=en;
    if(stepn<1e-14*Math.max(1,Math.sqrt(dotp(x,x)))&&gn<1e-5)return{x,f:e.f,g:e.g,it,nf};}
  return{x,f:e.f,g:e.g,it:maxit,nf};}
// ---- optim ----
FM.optim=a=>{
  if(a.length<2)throw Error('optim: optim(costf, x0 [, "qn"|"gc"|"nd"] [, "b", binf, bsup] [, "ar", nap, iter, epsg])');
  let h=a[0],x0,i,lb=null,ub=null;
  if(isStr(a[1])&&a[1].str==='b'){lb=a[2].d.slice();ub=a[3].d.slice();x0=a[4];i=5;}else{x0=a[1];i=2;}
  if(!x0||isStr(x0)||!x0.d)throw Error('optim: the starting point x0 must be a numeric vector');
  let maxit=200,tolg=1e-8;
  while(i<a.length){const t=a[i];
    if(isStr(t)){const s=t.str;
      if(s==='b'){lb=a[i+1].d.slice();ub=a[i+2].d.slice();i+=3;continue;}
      if(s==='ar'){i++;const nums=[];while(i<a.length&&!isStr(a[i])&&nums.length<5)nums.push(a[i++].d[0]);
        if(nums[1]!==undefined)maxit=nums[1];if(nums[2]!==undefined)tolg=nums[2];continue;}
      if(['nap','iter','epsg','epsf','epsx','imp','df0','dx0'].includes(s)){i+=2;continue;}
      i++;continue;}
    i++;}
  if(lb&&(lb.length!==x0.d.length||ub.length!==x0.d.length))throw Error('optim: binf and bsup must have the same size as x0');
  const mk=v=>M(x0.r,x0.c,v);let ngrad=false;
  const fg=v=>{const e=evalCost(h,mk(v),4);if(e.g)return e;ngrad=true;
    return{f:e.f,g:numGrad(w=>evalCost(h,mk(w),1).f,v,lb,ub)};};
  const r=minimize(fg,x0.d.slice(),lb,ub,maxit,tolg);
  return[S(r.f),mk(r.x),mk(r.g)];};
F.optim=a=>FM.optim(a)[0];
// ---- optimset / optimget ----
F.optimset=a=>{if(a.length%2)throw Error('optimset: name/value pairs expected');return F.struct(a);};
F.optimget=a=>{if(a.length<2||!isStr(a[1]))throw Error('optimget: optimget(options, name [, default])');
  try{const r=F.getfield([a[1],a[0]]);if(r)return r;}catch(e){}return a[2]||M(0,0,[]);};
// ---- fmincon: augmented Lagrangian + projected BFGS ----
const rowsOf2=m=>{if(!m||isStr(m)||!m.d||!m.d.length)return[];const r=[];for(let i=0;i<m.r;i++)r.push(m.d.slice(i*m.c,i*m.c+m.c));return r;};
FM.fmincon=a=>{
  if(a.length<2)throw Error('fmincon: fmincon(fun, x0 [, A, b, Aeq, beq, lb, ub])');
  const h=a[0],x0=a[1],n=x0.d.length,A=rowsOf2(a[2]),b=a[3]&&a[3].d?a[3].d:[],Aeq=rowsOf2(a[4]),beq=a[5]&&a[5].d?a[5].d:[];
  const lb=a[6]&&a[6].d&&a[6].d.length?a[6].d.slice():null,ub=a[7]&&a[7].d&&a[7].d.length?a[7].d.slice():null;
  if(A.length!==b.length||Aeq.length!==beq.length)throw Error('fmincon: sizes of A,b and Aeq,beq do not match');
  if(A.some(r=>r.length!==n)||Aeq.some(r=>r.length!==n))throw Error('fmincon: the constraint matrices must have one column per variable');
  const mk=v=>M(x0.r,x0.c,v),fv=v=>evalCost(h,mk(v),1).f;
  let lam=new Array(A.length).fill(0),mu=new Array(Aeq.length).fill(0),rho=10,x=x0.d.slice(),viol=Infinity;
  const cin=v=>A.map((r,i)=>dotp(r,v)-b[i]),ceq=v=>Aeq.map((r,i)=>dotp(r,v)-beq[i]);
  for(let outer=0;outer<40;outer++){
    const fg=v=>{const g0=numGrad(fv,v,lb,ub);let f=fv(v);const g=g0.slice();
      const ci=cin(v);ci.forEach((c,i)=>{const t=Math.max(0,lam[i]+rho*c);f+=(t*t-lam[i]*lam[i])/(2*rho);for(let j=0;j<n;j++)g[j]+=t*A[i][j];});
      const ce=ceq(v);ce.forEach((c,i)=>{f+=mu[i]*c+rho/2*c*c;for(let j=0;j<n;j++)g[j]+=(mu[i]+rho*c)*Aeq[i][j];});
      return{f,g};};
    x=minimize(fg,x,lb,ub,300,1e-9).x;
    const ci=cin(x),ce=ceq(x),nv=Math.max(0,...ci,...ce.map(Math.abs));
    lam=lam.map((l,i)=>Math.max(0,l+rho*ci[i]));mu=mu.map((m,i)=>m+rho*ce[i]);
    if(nv<1e-9&&outer>1)break;if(nv>0.25*viol)rho=Math.min(rho*10,1e8);viol=nv;}
  return[mk(x),S(fv(x)),S(viol<1e-6?1:0)];};
F.fmincon=a=>FM.fmincon(a)[0];
// ---- lsqnonlin: Levenberg-Marquardt ----
FM.lsqnonlin=a=>{
  if(a.length<2)throw Error('lsqnonlin: lsqnonlin(fun, x0 [, lb, ub])');
  const h=toH(a[0]),x0=a[1],n=x0.d.length,lb=a[2]&&a[2].d&&a[2].d.length?a[2].d:null,ub=a[3]&&a[3].d&&a[3].d.length?a[3].d:null;
  const clip=v=>v.map((t,i)=>Math.min(ub?ub[i]:Infinity,Math.max(lb?lb[i]:-Infinity,t)));
  const res=v=>{const r=callFn(h,[M(x0.r,x0.c,v)]);if(!r||isStr(r)||!r.d)throw Error('lsqnonlin: the function must return a numeric vector');return r.d.slice();};
  let x=clip(x0.d.slice()),r=res(x),f=dotp(r,r),lam=1e-3;
  for(let it=0;it<200;it++){
    const J=x.map((xi,j)=>{const hh=1e-7*Math.max(1,Math.abs(xi)),p=x.slice();p[j]=xi+hh;const rp=res(p);return rp.map((v,k)=>(v-r[k])/hh);});// J[j][k]
    const JTJ=J.map(cj=>J.map(ck=>dotp(cj,ck))),g=J.map(cj=>dotp(cj,r));
    if(Math.sqrt(dotp(g,g))<1e-10)break;let moved=false;
    for(let k=0;k<30;k++){
      const A=JTJ.map((row,i)=>row.map((v,j)=>v+(i===j?lam*Math.max(v,1e-12):0)));
      const T=A.map((row,i)=>row.concat([-g[i]]));let sing=false;
      for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(T[i][c])>Math.abs(T[p][c]))p=i;if(Math.abs(T[p][c])<1e-300){sing=true;break;}[T[c],T[p]]=[T[p],T[c]];
        for(let i=c+1;i<n;i++){const q=T[i][c]/T[c][c];for(let j=c;j<=n;j++)T[i][j]-=q*T[c][j];}}
      if(sing){lam*=10;continue;}
      const d=new Array(n);for(let i=n-1;i>=0;i--){let s=T[i][n];for(let j=i+1;j<n;j++)s-=T[i][j]*d[j];d[i]=s/T[i][i];}
      const xn=clip(x.map((t,i)=>t+d[i])),rn=res(xn),fn=dotp(rn,rn);
      if(fn<f){const rel=Math.abs(f-fn);x=xn;r=rn;f=fn;lam=Math.max(lam/5,1e-12);moved=true;if(rel<1e-18*Math.max(1,f))it=1e9;break;}lam*=5;}
    if(!moved)break;}
  return[M(x0.r,x0.c,x),S(f),M(r.length,1,r)];};
F.lsqnonlin=a=>FM.lsqnonlin(a)[0];
// ---- vector numderivative / derivative: Jacobian and Hessian ----
FNARG.add('lsqnonlin');FNARG.add('fmincon');FNARG.add('fminunc');
const oND=F.numderivative;
function jacobian(h,x,hs){
  const n=x.d.length,call=v=>{const r=callFn(h,[M(x.r,x.c,v)]);if(!r||isStr(r)||!r.d)throw Error('numderivative: the function must return a numeric value');return r.d;};
  const cols=[];for(let j=0;j<n;j++){const st=hs||1e-5*Math.max(1,Math.abs(x.d[j])),p=x.d.slice(),q=x.d.slice();p[j]+=st;q[j]-=st;
    const fp=call(p),fm=call(q);cols.push(fp.map((v,k)=>(v-fm[k])/(2*st)));}
  const m=cols[0].length,d=[];for(let k=0;k<m;k++)for(let j=0;j<n;j++)d.push(cols[j][k]);return M(m,n,d);}
function hessian(h,x,hs){
  const n=x.d.length,f=v=>{const r=callFn(h,[M(x.r,x.c,v)]);if(!r||isStr(r)||!r.d.length)throw Error('numderivative: scalar-valued function expected for the Hessian');return r.d[0];};
  const st=j=>hs||1e-4*Math.max(1,Math.abs(x.d[j])),f0=f(x.d),d=new Array(n*n).fill(0);
  for(let i=0;i<n;i++)for(let j=i;j<n;j++){const hi=st(i),hj=st(j),P=(si,sj)=>{const p=x.d.slice();p[i]+=si;p[j]+=sj;return f(p);};
    d[i*n+j]=d[j*n+i]=i===j?(P(hi,0)-2*f0+P(-hi,0))/(hi*hi):(P(hi,hj)-P(hi,-hj)-P(-hi,hj)+P(-hi,-hj))/(4*hi*hj);}
  return M(n,n,d);}
FM.numderivative=(a,nout)=>{
  if(a.length<2)throw Error('numderivative: numderivative(f, x [, h])');
  const h=toH(a[0]),x=a[1];if(!x||isStr(x)||!x.d||!x.d.length)throw Error('numderivative: x must be a numeric vector');
  const hs=a[2]&&a[2].d&&a[2].d.length?a[2].d[0]:null;
  const J=jacobian(h,x,hs);return nout>1?[J,hessian(h,x,hs)]:[J];};
F.numderivative=a=>{
  const x=a[1];
  if(x&&!isStr(x)&&x.d&&x.d.length===1&&oND){try{return oND(a);}catch(e){}}
  return FM.numderivative(a,1)[0];};
F.derivative=F.numderivative;FM.derivative=FM.numderivative;
['optim','optimset','optimget','fmincon','lsqnonlin','numderivative'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Optimization II (step 101)
optim|[fopt,xopt,gopt] = optim(costf, x0 [,"qn"|"gc"|"nd"] [,"b",binf,bsup] [,"ar",nap,iter,epsg])|Unconstrained / bound-constrained minimisation (BFGS). costf can be function [f,g,ind]=cost(x,ind) with a gradient, or return only f (numerical gradient). Bounds can also be given before x0 as optim(costf,"b",binf,bsup,x0).|[f,x]=optim(@(x) sum((x-[1;2]).^2),[0;0])
fmincon|[x,fval,flag] = fmincon(fun,x0,A,b,Aeq,beq,lb,ub)|Constrained minimisation with linear inequality A*x<=b, equality Aeq*x=beq and bounds (augmented Lagrangian).|x=fmincon(@(x) x(1)^2+x(2)^2,[1;1],[-1 -1],-1)
lsqnonlin|[x,resnorm,res] = lsqnonlin(fun,x0 [,lb,ub])|Nonlinear least squares (Levenberg-Marquardt): minimise sum(fun(x).^2).|x=lsqnonlin(@(x) [x(1)-1;x(2)-2],[0;0])
optimset|opts = optimset("Name",value,...)|Create an options structure (name/value pairs).|o=optimset("TolX",1e-8)
optimget|v = optimget(opts,"Name" [,default])|Read an option from an optimset structure.|optimget(optimset("TolX",1e-8),"TolX")
numderivative|[J,H] = numderivative(f,x [,h])|Jacobian (and Hessian for scalar functions) of f at the vector x by central differences. For a scalar x it returns the derivative.|[J,H]=numderivative(@(x) x(1)^2+x(2)^2,[1 2])
`);
[['function y=q(x), y=x^2; endfunction; [x,fv]=fminsearch(q,1); disp(abs(x)<1e-3)','T'],
 ['function y=q(x), y=(x-1)^2; endfunction; [x,fv]=fminbnd(q,-3,3); disp(abs(x-1)<1e-4)','T'],
 ['function [f,g,ind]=cst(x,ind), f=(x(1)-1)^2+(x(2)-2)^2; g=[2*(x(1)-1);2*(x(2)-2)]; endfunction; [fo,xo]=optim(cst,[0;0]); disp(norm(xo-[1;2])<1e-6)','T'],
 ['[fo,xo]=optim(@(x) sum((x-[1;2]).^2),[0;0]); disp(norm(xo-[1;2])<1e-5)','T'],
 ['function [f,g,ind]=cst(x,ind), f=(x(1)-1)^2+(x(2)-2)^2; g=[2*(x(1)-1);2*(x(2)-2)]; endfunction; [fo,xo]=optim(cst,"b",[-1;-1],[0.5;1],[0;0]); disp(norm(xo-[0.5;1])<1e-6)','T'],
 ['[fo,xo]=optim(@(x) 100*(x(2)-x(1)^2)^2+(1-x(1))^2,[-1.2;1]); disp(norm(xo-[1;1])<1e-4)','T'],
 ['x=fmincon(@(x) x(1)^2+x(2)^2,[1;1],[-1 -1],-1); disp(norm(x-[0.5;0.5])<1e-4)','T'],
 ['x=fmincon(@(x) (x(1)-2)^2+(x(2)-2)^2,[0;0],[],[],[1 1],2); disp(norm(x-[1;1])<1e-4)','T'],
 ['x=fmincon(@(x) (x(1)-3)^2,0,[],[],[],[],-1,2); disp(abs(x-2)<1e-5)','T'],
 ['x=lsqnonlin(@(x) [x(1)-1;x(2)-2],[0;0]); disp(norm(x-[1;2])<1e-5)','T'],
 ['t=(0:4)\'; y=2*exp(-0.5*t); x=lsqnonlin(@(p) p(1)*exp(p(2)*t)-y,[1;-0.1]); disp(norm(x-[2;-0.5])<1e-4)','T'],
 ['o=optimset("TolX",1e-8); disp(optimget(o,"TolX")==1e-8)','T'],
 ['J=numderivative(@(x) [x(1)^2;x(1)*x(2)],[2 3]); disp(norm(J-[4 0;3 2])<1e-5)','T'],
 ['[J,H]=numderivative(@(x) x(1)^2+x(2)^2,[1 2]); disp(norm(H-2*eye(2,2))<1e-3)','T'],
 ['disp(abs(numderivative(@(x) x^3,2)-12)<1e-4)','T']].forEach(r=>nlTest('opt101',r[0],r[1]));
addNews('Step 101 – Optimization II','optim() is now a real BFGS optimizer (cost functions with [f,g,ind], bounds). New: fmincon, lsqnonlin, optimset/optimget, vector numderivative with Hessian. Fixed: bare function names in [a,b]=f(g,...) calls.');

