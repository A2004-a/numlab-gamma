/* ===== Step 74 (plan step 5/20): linear algebra completeness ===== */
(function(){
const mm=(a,b)=>mulRows(a,b), tp=tposRows;
function hessN(rows){
  const n=rows.length;let H=rows.map(r=>r.slice()),P=eyeRows(n);
  for(let k=0;k<n-2;k++){
    const x=[];for(let i=k+1;i<n;i++)x.push(H[i][k]);
    const nx=Math.sqrt(x.reduce((s,v)=>s+v*v,0));if(nx<1e-300)continue;
    const alpha=-(x[0]>=0?1:-1)*nx,v=x.slice();v[0]-=alpha;
    const nv=Math.sqrt(v.reduce((s,q)=>s+q*q,0));if(nv<1e-300)continue;
    for(let i=0;i<v.length;i++)v[i]/=nv;
    const R=eyeRows(n);
    for(let i=0;i<v.length;i++)for(let j=0;j<v.length;j++)R[k+1+i][k+1+j]-=2*v[i]*v[j];
    H=mm(R,mm(H,R));P=mm(P,R);
  }
  const sc=nlAbsMax(rows.flat(), 1e-300);
  for(let i=2;i<n;i++)for(let j=0;j<i-1;j++)if(Math.abs(H[i][j])<1e-14*sc)H[i][j]=0;
  return{P:P,H:H};
}
function schurN(rows){
  const n=rows.length;
  if(isSymRows(rows)){const j=jacobiEig(rows);return{U:j.vecs,T:j.vals.map((v,i)=>j.vals.map((_,k)=>i===k?v:0))};}
  const h=hessN(rows);let A=h.H,U=h.P;
  const scale=nlAbsMax(rows.flat(), 1e-300);
  const done=()=>{
    let prev=false;
    for(let i=0;i<n-1;i++){
      let big=Math.abs(A[i+1][i])>1e-13*scale;
      if(big){const tr=A[i][i]-A[i+1][i+1],dc=tr*tr/4+A[i][i+1]*A[i+1][i];if(dc>=0)return false;}
      if(big&&prev)return false;prev=big;
    }
    return true;
  };
  for(let it=0;it<3000&&!done();it++){
    const mu=A[n-1][n-1]+(it%11===10?0.3*scale:0);
    const B=A.map((r,i)=>r.map((x,j)=>x-(i===j?mu:0)));
    const Q=qrQ(B);
    A=mm(tp(Q),mm(A,Q));U=mm(U,Q);
    for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i>j+1||(i===j+1&&Math.abs(A[i][j])<1e-14*scale))A[i][j]=0;
  }
  return{U:U,T:A};
}
const norm1=m=>NLMXMAX(tp(rowsOf(m)).map(c=>c.reduce((s,x)=>s+Math.abs(x),0)));
function rcondN(m){
  needSq(m,'rcond');
  try{return 1/(norm1(m)*norm1(inv(m)));}catch(e){return 0;}
}
Object.assign(F,{
  rcond:a=>S(rcondN(a[0])),
  hess:a=>fromRows(hessN(rowsOf(needSq(a[0],'hess'))).H),
  schur:a=>fromRows(schurN(rowsOf(needSq(a[0],'schur'))).T),
  lsq:a=>solveLin(a[0],a[1]),
  lusolve:a=>solveLin(a[0],a[1]),
  isposdef:a=>{try{cholN(rowsOf(needSq(a[0],'isposdef')));return BOOL(true);}catch(e){return BOOL(false);}},
  pcg:a=>{
    const A=needSq(a[0],'pcg'),b=a[1],tol=a[2]?num(a[2],'pcg'):1e-10,mx=a[3]?num(a[3],'pcg'):10*A.r;
    let x=M(A.r,1,new Array(A.r).fill(0)),r=b,p=r,rs=sumf(r.d.map(v=>v*v));
    for(let k=0;k<mx&&Math.sqrt(rs)>tol;k++){
      const Ap=matmul(A,p),al=rs/sumf(p.d.map((v,i)=>v*Ap.d[i]));
      x=M(x.r,1,x.d.map((v,i)=>v+al*p.d[i]));r=M(r.r,1,r.d.map((v,i)=>v-al*Ap.d[i]));
      const rn=sumf(r.d.map(v=>v*v));p=M(p.r,1,r.d.map((v,i)=>v+rn/rs*p.d[i]));rs=rn;
    }
    return x;
  },
  normest:a=>F.norm([a[0]])
});
const cond0=F.cond,eig0=F.eig;
F.cond=a=>{
  if(a.length<2)return cond0(a);
  try{return S(F.norm([a[0],a[1]]).d[0]*F.norm([inv(a[0]),a[1]]).d[0]);}catch(e){return S(Infinity);}
};
F.eig=a=>{
  if(a.length===2&&!isStr(a[1])&&a[1].r===a[0].r)return eig0([matmul(inv(a[1]),a[0])]);
  return eig0(a);
};
FM.hess=a=>{const h=hessN(rowsOf(needSq(a[0],'hess')));return[fromRows(h.P),fromRows(h.H)];};
FM.schur=a=>{const h=schurN(rowsOf(needSq(a[0],'schur')));return[fromRows(h.U),fromRows(h.T)];};
const lu0=FM.lu,eigM0=FM.eig;
FM.lu=(a,n)=>{
  const m=needSq(a[0],'lu'),r=luDecomp(rowsOf(m));
  if(n===2)return[fromRows(mm(tp(r.P),r.L)),fromRows(r.U)];
  return[fromRows(r.L),fromRows(r.U),fromRows(r.P)];
};
FM.eig=(a,n)=>{
  if(a.length===2&&!isStr(a[1])&&a[1].r===a[0].r)return eigM0([matmul(inv(a[1]),a[0])],n);
  return eigM0(a,n);
};
const t=(c,e)=>nlTest('linalg',c,e);
/* large inputs: no call stack overflow, and the quick singular values agree with the full decomposition */
[['A=rand(400,400);b=rand(400,1);disp(norm(A*(A\\b)-b)<1e-7)','T'],['v=rand(1,300000);disp(size([v v]))','1.   600000.'],['disp(size(repmat(rand(1,200000),2,1)))','2.   200000.'],['disp(length(ascii(65*ones(1,200000))))','200000.'],['A=rand(80,60);[U,S,V]=svd(A);disp(max(abs(svd(A)-svd(A\')))<1e-12&max(abs(svd(A)-gsort(diag(S)(1:60))))<1e-12)','T'],['disp(rank(rand(100,7)*rand(7,90)))','7.'],['disp(norm(zeros(50,50)))','0.']].forEach(q=>t(q[0],q[1]));
t('A=[4 3;6 3]; [L,U]=lu(A); disp(norm(L*U-A)<1e-12)','T');
t('A=[4 3;6 3]; [L,U,P]=lu(A); disp(norm(P*A-L*U)<1e-12)','T');
t('disp(rcond([1 2;2 4])<1e-12)','T');
t('disp(rcond(eye(3)))','1');
t('A=magic(4); [P,H]=hess(A); disp(norm(P*H*P\'-A)<1e-9)','T');
t('A=magic(5); [P,H]=hess(A); disp(norm(tril(H,-2))<1e-12)','T');
t('A=[4 1;2 3]; [U,T]=schur(A); disp(norm(U*T*U\'-A)<1e-9)','T');
t('A=[4 1;2 3]; [U,T]=schur(A); disp(abs(T(2,1))<1e-9)','T');
t('[U,T]=schur([2 1;1 2]); disp(norm(U*T*U\'-[2 1;1 2])<1e-12)','T');
t('x=pcg([4 1;1 3],[1;2]); disp(norm([4 1;1 3]*x-[1;2])<1e-8)','T');
t('disp(isposdef([2 1;1 2]))','T');
t('disp(isposdef([1 2;2 1]))','F');
t('disp(cond([2 0;0 4],1))','2');
t('disp(eig([2 0;0 3],[1 0;0 1]))','2');
t('x=lusolve([2 1;1 3],[3;5]); disp(norm([2 1;1 3]*x-[3;5])<1e-12)','T');
t('disp(norm(lsq([1 1;1 2;1 3],[1;2;2])-[2/3;1/2])<1e-10)','T');
addHelp(`cat:Linear algebra (step 74)
rcond|rcond(A)|Reciprocal condition number in the 1-norm; 0 for a singular matrix.|rcond([1 2;3 4])
hess|H = hess(A) / [P,H] = hess(A)|Hessenberg form H = P'*A*P, orthogonal P.|[P,H] = hess(magic(4))
schur|T = schur(A) / [U,T] = schur(A)|Real Schur form A = U*T*U'. T is upper triangular (2x2 blocks for complex eigenvalues).|[U,T] = schur([4 1;2 3])
lu|[L,U] = lu(A) or [L,U,P] = lu(A)|LU factorisation. With two outputs L is the permuted lower factor; with three, P*A = L*U.|[L,U] = lu([4 3;6 3])
cond|cond(A) / cond(A, p)|Condition number; p may be 1, 2, 'fro' or 'inf'.|cond([1 2;3 4], 1)
eig|eig(A, B)|Generalised eigenvalues of A*x = lambda*B*x (B invertible). [V,D] = eig(A,B) works too.|eig([2 0;0 3],[1 0;0 1])
lsq|x = lsq(A, b)|Least-squares solution of A*x = b.|lsq([1 1;1 2;1 3],[1;2;2])
lusolve|x = lusolve(A, b)|Solve A*x = b by LU decomposition.|lusolve([2 1;1 3],[3;5])
pcg|x = pcg(A, b, tol, maxit)|Conjugate-gradient solver for symmetric positive definite systems.|pcg([4 1;1 3],[1;2])
isposdef|isposdef(A)|%t when A is symmetric positive definite.|isposdef([2 1;1 2])
normest|normest(A)|2-norm estimate.|normest([1 2;3 4])`);
addDemo('demo_step74_linalg.sce',String.raw`// Step 74: linear algebra completeness
A = [4 3; 6 3];
[L, U] = lu(A)
disp(norm(L*U - A));
B = magic(4);
[P, H] = hess(B);
disp(H)
disp(norm(P*H*P' - B) < 1e-9)
[Q, T] = schur([4 1; 2 3]);
disp(T)
printf("rcond = %g, cond1 = %g\n", rcond(B(1:3,1:3)), cond([2 0;0 4], 1));
x = pcg([4 1; 1 3], [1; 2]);
disp(x')
disp(eig([2 1; 0 3], [1 0; 0 2])')
disp(isposdef([2 1;1 2]), isposdef([1 2;2 1]))
`);
addNews('Step 74 – Linear algebra','New: hess, schur, rcond, lu with 2 or 3 outputs, generalised eig(A,B), cond(A,p), lsq/lusolve fixed, pcg, isposdef, normest. See demo_step74_linalg.sce.');
})();

