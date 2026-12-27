/* ===== Step 97 (plan step 5/20): optimization – linprog with Aeq/beq/lb/ub, quadprog/qpsolve (active set), lsqnonneg, karmarkar ===== */
(function(){
const has=v=>!!v&&!isStr(v)&&v.d&&v.d.length>0;
const gauss=(A,b)=>{const n=A.length,T=A.map((r,i)=>r.concat([b[i]]));
  for(let c=0;c<n;c++){let p=c;for(let i=c+1;i<n;i++)if(Math.abs(T[i][c])>Math.abs(T[p][c]))p=i;
    if(Math.abs(T[p][c])<1e-12)return null;[T[c],T[p]]=[T[p],T[c]];
    for(let i=c+1;i<n;i++){const f=T[i][c]/T[c][c];if(f)for(let j=c;j<=n;j++)T[i][j]-=f*T[c][j];}}
  const x=new Array(n);for(let i=n-1;i>=0;i--){let s=T[i][n];for(let j=i+1;j<n;j++)s-=T[i][j]*x[j];x[i]=s/T[i][i];}return x;};
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s;};
// general LP:  min c.x  s.t. A x <= b, Aeq x = beq, lb <= x <= ub   (rows are arrays)
function lpGeneral(c,A,b,Aeq,beq,lb,ub){
  const n=c.length,off=new Array(n).fill(0),cols=[];   // cols: {j,s}  x_j = off_j + sum s*y
  const extraRows=[],extraB=[];
  for(let j=0;j<n;j++){
    const l=lb?lb[j]:0,u=ub?ub[j]:Infinity;
    if(l>u)throw Error('linprog: the problem is infeasible (lb > ub)');
    if(isFinite(l)){off[j]=l;cols.push({j:j,s:1,ci:cols.length});if(isFinite(u))extraRows.push({ci:cols.length-1,v:u-l});}
    else if(isFinite(u)){off[j]=u;cols.push({j:j,s:-1,ci:cols.length});}
    else{cols.push({j:j,s:1,ci:cols.length});cols.push({j:j,s:-1,ci:cols.length});}}
  const N=cols.length;
  const conv=(row)=>cols.map(q=>row[q.j]*q.s);
  const rows=[],rb=[];
  A.forEach((r,i)=>{rows.push(conv(r));rb.push(b[i]-dot(r,off));});
  extraRows.forEach(e=>{const r=new Array(N).fill(0);r[e.ci]=1;rows.push(r);rb.push(e.v);});
  Aeq.forEach((r,i)=>{rows.push(conv(r));rb.push(beq[i]-dot(r,off));});
  const cc=conv(c);
  if(!rows.length){if(cc.some(v=>v<-1e-12))throw Error('linprog: the problem is unbounded');}
  const r=rows.length?simplexLP(cc,rows,rb,Aeq.length):{x:new Array(N).fill(0)};
  const x=off.slice();cols.forEach(q=>{x[q.j]+=q.s*r.x[q.ci];});
  return x;}
const rowsOrEmpty=v=>has(v)?rowsOf(v):[];
const vecOrNull=v=>has(v)?v.d.slice():null;
FM.linprog=a=>{
  if(a.length<3)throw Error('linprog: linprog(c, A, b [, Aeq, beq, lb, ub])  minimises c*x subject to A*x <= b, Aeq*x = beq, lb <= x <= ub');
  const c=a[0].d,A=rowsOrEmpty(a[1]),b=has(a[2])?a[2].d:[];
  const Aeq=rowsOrEmpty(a[3]),beq=has(a[4])?a[4].d:[],lb=vecOrNull(a[5]),ub=vecOrNull(a[6]);
  const n=c.length;
  if(A.length!==b.length||(A.length&&A[0].length!==n))throw Error('linprog: sizes of c, A and b do not match');
  if(Aeq.length!==beq.length||(Aeq.length&&Aeq[0].length!==n))throw Error('linprog: sizes of Aeq and beq do not match');
  if((lb&&lb.length!==n)||(ub&&ub.length!==n))throw Error('linprog: lb and ub must have one entry per variable');
  const x=lpGeneral(c,A,b,Aeq,beq,lb,ub);
  return [M(n,1,x),S(dot(c,x)),S(1)];};
F.linprog=a=>FM.linprog(a)[0];
// ---- convex QP: min 0.5 x'Hx + f'x, A x<=b, Aeq x=beq, lb<=x<=ub  (primal active set) ----
function qpActive(H,f,A,b,Aeq,beq,lb,ub){
  const n=f.length;
  const IA=A.map(r=>r.slice()),IB=b.slice();
  if(lb)lb.forEach((v,j)=>{if(isFinite(v)){const r=new Array(n).fill(0);r[j]=-1;IA.push(r);IB.push(-v);}});
  if(ub)ub.forEach((v,j)=>{if(isFinite(v)){const r=new Array(n).fill(0);r[j]=1;IA.push(r);IB.push(v);}});
  // feasible start through LP (zero cost)
  let x;
  try{x=lpGeneral(new Array(n).fill(0),IA,IB,Aeq,beq,new Array(n).fill(-Infinity),null);}catch(e){throw Error('quadprog: the problem is infeasible');}
  const ne=Aeq.length;let W=[];
  const g=()=>H.map((r,i)=>dot(r,x)+f[i]);
  for(let it=0;it<500;it++){
    const rowsW=Aeq.concat(W.map(i=>IA[i])),m=rowsW.length,N=n+m;
    const K=Array.from({length:N},()=>new Array(N).fill(0)),rhs=new Array(N).fill(0),gr=g();
    for(let i=0;i<n;i++){for(let j=0;j<n;j++)K[i][j]=H[i][j]+(i===j?1e-11:0);rhs[i]=-gr[i];}
    rowsW.forEach((r,k)=>{for(let j=0;j<n;j++){K[n+k][j]=r[j];K[j][n+k]=r[j];}});
    const sol=gauss(K,rhs);
    if(!sol)throw Error('quadprog: the problem is unbounded or not convex');
    const p=sol.slice(0,n),mu=sol.slice(n);
    if(Math.sqrt(dot(p,p))<1e-9){
      let worst=-1e-9,wi=-1;W.forEach((i,k)=>{if(mu[ne+k]<worst){worst=mu[ne+k];wi=k;}});
      if(wi<0)return x;W.splice(wi,1);continue;}
    let alpha=1,blk=-1;
    for(let i=0;i<IA.length;i++){if(W.includes(i))continue;const ap=dot(IA[i],p);
      if(ap>1e-12){const t=(IB[i]-dot(IA[i],x))/ap;if(t<alpha){alpha=Math.max(0,t);blk=i;}}}
    for(let j=0;j<n;j++)x[j]+=alpha*p[j];
    if(blk>=0)W.push(blk);}
  throw Error('quadprog: iteration limit reached');}
const symm=(Hm,n,nm)=>{if(Hm.r!==n||Hm.c!==n)throw Error(nm+': Q must be square and match the length of p');return rowsOf(Hm);};
FM.quadprog=a=>{
  if(a.length<2)throw Error('quadprog: quadprog(H, f [, A, b, Aeq, beq, lb, ub])');
  const f=a[1].d,n=f.length,H=symm(a[0],n,'quadprog');
  const A=rowsOrEmpty(a[2]),b=has(a[3])?a[3].d:[],Aeq=rowsOrEmpty(a[4]),beq=has(a[5])?a[5].d:[];
  const x=qpActive(H,f,A,b,Aeq,beq,vecOrNull(a[6]),vecOrNull(a[7]));
  const Hx=H.map(r=>dot(r,x));return [M(n,1,x),S(0.5*dot(x,Hx)+dot(f,x))];};
F.quadprog=a=>FM.quadprog(a)[0];
// Scilab: qpsolve(Q,p,C,b,ci,cs,me): C'*x = b for the first me columns, C'*x <= b for the rest
FM.qpsolve=a=>{
  if(a.length<4)throw Error('qpsolve: qpsolve(Q, p, C, b, ci, cs, me)');
  const p=a[1].d,n=p.length,Q=symm(a[0],n,'qpsolve');
  const Ct=has(a[2])?rowsOf(transpose(a[2])):[],b=has(a[3])?a[3].d:[];
  const me=has(a[6])?a[6].d[0]:0;
  if(Ct.length!==b.length)throw Error('qpsolve: C must have one column per entry of b');
  const x=qpActive(Q,p,Ct.slice(me),b.slice(me),Ct.slice(0,me),b.slice(0,me),vecOrNull(a[4]),vecOrNull(a[5]));
  const Hx=Q.map(r=>dot(r,x));return [M(n,1,x),S(0.5*dot(x,Hx)+dot(p,x)),M(1,1,[1])];};
F.qpsolve=a=>FM.qpsolve(a)[0];
// ---- non-negative least squares (Lawson-Hanson) ----
FM.lsqnonneg=a=>{
  if(a.length<2)throw Error('lsqnonneg: lsqnonneg(C, d)');
  const C=rowsOf(a[0]),d=a[1].d,m=C.length,n=C[0].length;
  if(d.length!==m)throw Error('lsqnonneg: C and d have inconsistent sizes');
  const x=new Array(n).fill(0),P=new Set();
  const resid=()=>d.map((v,i)=>v-dot(C[i],x));
  const wv=()=>{const r=resid();return Array.from({length:n},(_,j)=>{let s=0;for(let i=0;i<m;i++)s+=C[i][j]*r[i];return s;});};
  const lsq=idx=>{const k=idx.length,AtA=idx.map(p=>idx.map(q=>{let s=0;for(let i=0;i<m;i++)s+=C[i][p]*C[i][q];return s;}));
    const Atd=idx.map(p=>{let s=0;for(let i=0;i<m;i++)s+=C[i][p]*d[i];return s;});
    const s=gauss(AtA.map((r,i)=>r.map((v,j)=>v+(i===j?1e-14:0))),Atd);if(!s)throw Error('lsqnonneg: singular system');return s;};
  for(let outer=0;outer<3*n+10;outer++){
    const w=wv();let t=-1,best=1e-10;for(let j=0;j<n;j++)if(!P.has(j)&&w[j]>best){best=w[j];t=j;}
    if(t<0)break;P.add(t);
    for(let inner=0;inner<5*n+10;inner++){
      const idx=[...P],s=lsq(idx);
      if(s.every(v=>v>1e-14)){idx.forEach((j,k)=>x[j]=s[k]);break;}
      let al=Infinity;idx.forEach((j,k)=>{if(s[k]<=1e-14){const q=x[j]/(x[j]-s[k]);if(q<al)al=q;}});
      idx.forEach((j,k)=>{x[j]+=al*(s[k]-x[j]);});
      idx.forEach(j=>{if(x[j]<1e-14){x[j]=0;P.delete(j);}});}}
  const r=resid();return [M(n,1,x),S(dot(r,r))];};
F.lsqnonneg=a=>FM.lsqnonneg(a)[0];
// karmarkar(Aeq,beq,c): min c'x s.t. Aeq x = beq, x >= 0   (solved with the simplex code)
FM.karmarkar=a=>{
  if(a.length<3)throw Error('karmarkar: karmarkar(Aeq, beq, c [, x0])');
  const Aeq=rowsOf(a[0]),beq=a[1].d,c=a[2].d;
  const x=lpGeneral(c,[],[],Aeq,beq,null,null);return [M(c.length,1,x),S(dot(c,x))];};
F.karmarkar=a=>FM.karmarkar(a)[0];
['linprog','quadprog','qpsolve','lsqnonneg','karmarkar'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Optimization (step 97)
linprog|[x,f] = linprog(c,A,b,Aeq,beq,lb,ub)|Linear programming: minimise c*x subject to A*x<=b, Aeq*x=beq, lb<=x<=ub (lb default 0, use -%inf for free variables). Pass [] to skip an argument.|[x,f]=linprog([-1;-2],[1 1],4,[],[],[0;0],[3;3])
quadprog|[x,f] = quadprog(H,f,A,b,Aeq,beq,lb,ub)|Convex quadratic programming: minimise 0.5*x'*H*x + f'*x under linear constraints.|quadprog(2*eye(2,2),[-2;-2],[1 1],1)
qpsolve|[x,f] = qpsolve(Q,p,C,b,ci,cs,me)|Scilab-style QP: C'*x = b for the first me columns, C'*x <= b for the others, ci <= x <= cs.|qpsolve(eye(2,2),[-1;-1],[1;1],1,[],[],0)
lsqnonneg|[x,r] = lsqnonneg(C,d)|Non-negative least squares: minimise norm(C*x-d) with x>=0.|lsqnonneg([1 0;0 1],[1;-1])
karmarkar|[x,f] = karmarkar(Aeq,beq,c)|Linear program min c'*x, Aeq*x=beq, x>=0.|karmarkar([1 1],2,[1;2])
`);
[['[x,f]=linprog([-1;-2],[1 1],4); disp(abs(f+8)<1e-8)','T'],
 ['[x,f]=linprog([-1;-2],[1 1],4,[],[],[0;0],[3;3]); disp(abs(f+7)<1e-8 & abs(x(1)-1)<1e-8)','T'],
 ['[x,f]=linprog([1;2],[],[],[1 1],2); disp(abs(f-2)<1e-8 & abs(x(1)-2)<1e-8)','T'],
 ['[x,f]=linprog(1,-1,5,[],[],-%inf,%inf); disp(abs(f+5)<1e-8)','T'],
 ['x=quadprog(2*eye(2,2),[-2;-2]); disp(abs(x(1)-1)<1e-6 & abs(x(2)-1)<1e-6)','T'],
 ['x=quadprog(2*eye(2,2),[-2;-2],[1 1],1); disp(abs(x(1)-0.5)<1e-6 & abs(x(2)-0.5)<1e-6)','T'],
 ['x=quadprog(2*eye(2,2),[0;0],[],[],[1 1],1); disp(abs(x(1)-0.5)<1e-6)','T'],
 ['x=quadprog(2*eye(2,2),[-4;-4],[],[],[],[],[0;0],[1;3]); disp(abs(x(1)-1)<1e-6 & abs(x(2)-2)<1e-6)','T'],
 ['x=qpsolve(eye(2,2),[-1;-1],[1;1],1,[],[],0); disp(abs(x(1)-0.5)<1e-6)','T'],
 ['x=lsqnonneg([1 0;0 1],[1;-1]); disp(abs(x(1)-1)<1e-9 & x(2)==0)','T'],
 ['x=lsqnonneg([1 2;3 4;5 6],[7;8;9]); disp(min(x)>=0)','T'],
 ['x=karmarkar([1 1],2,[1;2]); disp(abs(x(1)-2)<1e-8)','T']].forEach(r=>nlTest('opt97',r[0],r[1]));
addNews('Step 97 – Optimization','linprog now takes Aeq, beq, lb, ub (free variables with -%inf) and returns [x,f,flag]. New: quadprog and qpsolve (convex QP, active set), lsqnonneg (non-negative least squares) and karmarkar.');

