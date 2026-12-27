/* ===== Step 125 (plan step 7/20): sparse and iterative solvers – sparse(i,j,v) vectors, pcg / bicgstab / cgs with [x,flag,relres,iter], preconditioners, function-handle operators ===== */
(function(){
const sp0=F.sparse;
F.sparse=a=>{const x=a[0];
  if(a.length===3&&x&&!isStr(x)&&!x.sp&&(x.r===1||x.c===1)&&a[1]&&a[2]&&a[0].d.length>1&&a[0].d.length===a[1].d.length&&a[1].d.length===a[2].d.length)
    return sp0([x,a[1],a[2],M(1,2,[NLMXMAX(x.d),NLMXMAX(a[1].d)])]);
  return sp0(a);};
const dot=(u,v)=>{let s=0;for(let i=0;i<u.length;i++)s+=u[i]*v[i];return s;},nrm=u=>Math.sqrt(dot(u,u)),empty=v=>!v||(v.d&&!v.d.length);
const opOf=(A,n,nm,isM)=>{if(!A||isStr(A))throw Error(nm+': matrix or function handle expected');
  if(A.fn)return x=>{const r=callFn(A,[M(n,1,x.slice())]);if(!r||isStr(r)||r.d.length!==n)throw Error(nm+': function must return a vector of length '+n);return r.d.slice();};
  if(A.sp)A=F.full([A]);if(!A.d||A.r!==n||A.c!==n)throw Error(nm+': '+(isM?'preconditioner':'A')+' must be square '+n+'-by-'+n);
  return x=>{const o=new Array(n);for(let i=0;i<n;i++){let s=0;for(let j=0;j<n;j++)s+=A.d[i*n+j]*x[j];o[i]=s;}return o;};};
const prec=(Mp,n,nm)=>{if(empty(Mp))return x=>x;
  if(Mp.fn)return opOf(Mp,n,nm,true);
  const Mi=F.inv([Mp.sp?F.full([Mp]):Mp]);return opOf(Mi,n,nm,true);};
function driver(nm,core){
  FM[nm]=(a)=>{if(a.length<2)throw Error(nm+': usage [x,flag,relres,iter] = '+nm+'(A, b [, tol, maxit, M, x0])');
    const b=a[1];if(!b||isStr(b)||!b.d)throw Error(nm+': b must be a numeric vector');const n=b.d.length;
    const A=opOf(a[0],n,nm,false),tol=empty(a[2])?1e-6:a[2].d[0],maxit=empty(a[3])?Math.min(n,20):Math.floor(a[3].d[0]);
    const P=prec(a[4],n,nm);let x=empty(a[5])?new Array(n).fill(0):a[5].d.slice();
    const nb=nrm(b.d)||1;
    const res=core(A,b.d.slice(),x,tol,maxit,P,nb,n);
    return[M(n,1,res.x),S(res.flag),S(res.relres),S(res.iter)];};
  F[nm]=a=>FM[nm](a)[0];}
const resid=(A,b,x)=>{const Ax=A(x);return b.map((v,i)=>v-Ax[i]);};
driver('pcg',(A,b,x,tol,maxit,P,nb)=>{let r=resid(A,b,x),rel=nrm(r)/nb;if(rel<=tol)return{x,flag:0,relres:rel,iter:0};
  let z=P(r),p=z.slice(),rz=dot(r,z);
  for(let k=1;k<=maxit;k++){const Ap=A(p),pAp=dot(p,Ap);if(!(pAp>0))return{x,flag:4,relres:rel,iter:k};
    const al=rz/pAp;x=x.map((v,i)=>v+al*p[i]);r=r.map((v,i)=>v-al*Ap[i]);rel=nrm(r)/nb;if(rel<=tol)return{x,flag:0,relres:rel,iter:k};
    z=P(r);const rz2=dot(r,z),be=rz2/rz;p=z.map((v,i)=>v+be*p[i]);rz=rz2;}
  return{x,flag:1,relres:rel,iter:maxit};});
driver('bicgstab',(A,b,x,tol,maxit,P,nb,n)=>{let r=resid(A,b,x),rel=nrm(r)/nb;if(rel<=tol)return{x,flag:0,relres:rel,iter:0};
  const rt=r.slice();let rho=1,al=1,om=1,v=new Array(n).fill(0),p=v.slice();
  for(let k=1;k<=maxit;k++){const rho1=dot(rt,r);if(rho1===0)return{x,flag:4,relres:rel,iter:k};
    const be=(rho1/rho)*(al/om);p=r.map((q,i)=>q+be*(p[i]-om*v[i]));const ph=P(p);v=A(ph);const d=dot(rt,v);if(d===0)return{x,flag:4,relres:rel,iter:k};
    al=rho1/d;const s=r.map((q,i)=>q-al*v[i]);
    if(nrm(s)/nb<=tol){x=x.map((q,i)=>q+al*ph[i]);return{x,flag:0,relres:nrm(s)/nb,iter:k-0.5};}
    const sh=P(s),t=A(sh),tt=dot(t,t);if(tt===0)return{x,flag:4,relres:rel,iter:k};om=dot(t,s)/tt;
    x=x.map((q,i)=>q+al*ph[i]+om*sh[i]);r=s.map((q,i)=>q-om*t[i]);rel=nrm(r)/nb;rho=rho1;
    if(rel<=tol)return{x,flag:0,relres:rel,iter:k};if(om===0)return{x,flag:4,relres:rel,iter:k};}
  return{x,flag:1,relres:rel,iter:maxit};});
driver('cgs',(A,b,x,tol,maxit,P,nb,n)=>{let r=resid(A,b,x),rel=nrm(r)/nb;if(rel<=tol)return{x,flag:0,relres:rel,iter:0};
  const rt=r.slice();let rho=1,p=new Array(n).fill(0),q=p.slice();
  for(let k=1;k<=maxit;k++){const rho1=dot(rt,r);if(rho1===0)return{x,flag:4,relres:rel,iter:k};
    const be=rho1/rho,u=r.map((v,i)=>v+be*q[i]);p=u.map((v,i)=>v+be*(q[i]+be*p[i]));
    const ph=P(p),vh=A(ph),d=dot(rt,vh);if(d===0)return{x,flag:4,relres:rel,iter:k};
    const al=rho1/d;q=u.map((v,i)=>v-al*vh[i]);const uh=P(u.map((v,i)=>v+q[i])),Au=A(uh);
    x=x.map((v,i)=>v+al*uh[i]);r=r.map((v,i)=>v-al*Au[i]);rel=nrm(r)/nb;rho=rho1;if(rel<=tol)return{x,flag:0,relres:rel,iter:k};}
  return{x,flag:1,relres:rel,iter:maxit};});
addHelp(String.raw`cat:Sparse & iterative solvers (step 125)
pcg|[x,flag,relres,iter] = pcg(A,b,tol,maxit,M,x0)|Preconditioned conjugate gradients for symmetric positive definite A (matrix, sparse or function handle). flag 0 = converged, 1 = maxit reached, 4 = breakdown.|[x,fl]=pcg([4 1;1 3],[1;2])
bicgstab|[x,flag,relres,iter] = bicgstab(A,b,tol,maxit,M,x0)|Stabilised bi-conjugate gradients for general square systems.|x=bicgstab([4 1;2 3],[1;2])
cgs|[x,flag,relres,iter] = cgs(A,b,tol,maxit,M,x0)|Conjugate gradients squared for general square systems.|x=cgs([4 1;2 3],[1;2])
sparse|S = sparse(i,j,v [,m,n]) / sparse(ij,v,[m n])|Create a sparse matrix from index vectors i,j and values v; sparse(A) converts a full matrix.|full(sparse([1 2],[1 2],[3 4]))`);
addNews('Step 125 – sparse & iterative solvers','sparse(i,j,v) with index vectors; pcg, bicgstab and cgs return [x,flag,relres,iter], accept tolerances, a preconditioner M and function-handle operators.');
nlTest('step125','disp(full(sparse([1 2],[1 2],[3 4])))','3.   0.');
nlTest('step125','[x,f,r,it]=pcg([4 1;1 3],[1;2],1e-12); disp(round(x*1e4)/1e4); disp(f)','0.0909');
nlTest('step125','x=bicgstab([4 1;2 3],[1;2],1e-12); disp(round(x*1e4)/1e4)','0.1');
nlTest('step125','x=cgs([4 1;2 3],[1;2],1e-12); disp(round(x*1e4)/1e4)','0.1');
nlTest('step125','A=sparse([1 2 3],[1 2 3],[2 3 4]); x=pcg(A,[2;3;4],1e-12); disp(round(x))','1.');
nlTest('step125','x=pcg(@(v)[4 1;1 3]*v,[1;2],1e-12); disp(round(x*1e4)/1e4)','0.6364');
})();

