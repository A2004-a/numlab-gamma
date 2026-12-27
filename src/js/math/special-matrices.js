/* ---- Step 55: special matrices and matrix functions ---- */
function matFunN(A,f,nm){
  needSq(A,nm);const rows=rowsOf(A),n=rows.length;let V,vals;
  if(isSymRows(rows)){const j=jacobiEig(rows);V=j.vecs;vals=j.vals;const D=vals.map(f);return fromRows(mulRows(V.map((r,i)=>r.map((x,k)=>x*D[k])),tposRows(V)));}
  const g=eigVecsGeneral(rows);V=g.V;vals=g.vals;
  const Vm=fromRows(V),sv=svdVals(Vm);if(sv[sv.length-1]<1e-10*sv[0])throw Error(nm+': the matrix is not diagonalizable');
  const D=vals.map(f);return fromRows(mulRows(V.map((r,i)=>r.map((x,k)=>x*D[k])),rowsOf(inv(Vm))));
}
const minorRows=(R,i,j)=>R.filter((_,r)=>r!==i).map(row=>row.filter((_,c)=>c!==j));
function sylvN(A,B,C){
  const m=A.r,n=B.r;if(A.r!==A.c||B.r!==B.c)throw Error('sylv: A and B must be square');if(C.r!==m||C.c!==n)throw Error('sylv: C must be '+m+'x'+n);
  const N=m*n,K=Array.from({length:N},()=>new Array(N).fill(0)),rhs=[];
  for(let j=0;j<n;j++)for(let i=0;i<m;i++){
    const row=j*m+i;rhs.push(C.d[i*n+j]);
    for(let p=0;p<m;p++)K[row][j*m+p]+=A.d[i*m+p];
    for(let q=0;q<n;q++)K[row][q*m+i]+=B.d[q*n+j];
  }
  const x=solveSq(fromRows(K),M(N,1,rhs)).d,X=new Array(N);
  for(let i=0;i<m;i++)for(let j=0;j<n;j++)X[i*n+j]=x[j*m+i];
  return M(m,n,X);
}
Object.assign(F,{
  sqrtm:a=>matFunN(a[0],x=>{if(x<-1e-12)throw Error('sqrtm: the matrix has negative eigenvalues (no real square root)');return Math.sqrt(Math.max(0,x));},'sqrtm'),
  logm:a=>matFunN(a[0],x=>{if(x<=0)throw Error('logm: eigenvalues must be positive');return Math.log(x);},'logm'),
  funm:a=>{if(!a[1]||!a[1].fn)throw Error('funm: funm(A, f) needs a function handle');return matFunN(a[0],scalarFn(a[1],'funm'),'funm');},
  spec:a=>F.eig(a),kernel:a=>F.null(a),image:a=>F.orth(a),
  pascal:a=>{const n=intArg(a[0],'pascal');return M(n,n,Array.from({length:n*n},(_,k)=>{const i=Math.floor(k/n),j=k%n;let r=1;for(let t=1;t<=i;t++)r=r*(i+j-t+1)/t;return Math.round(r);}));},
  circulant:a=>{const v=vecArg(a[0],'circulant').d,n=v.length;return M(n,n,Array.from({length:n*n},(_,k)=>v[((k%n)-Math.floor(k/n)+n)%n]));},
  companion:a=>{const p=vecArg(a[0],'companion').d;if(p.length<2||p[0]===0)throw Error('companion: need at least 2 coefficients with a non-zero leading one');const n=p.length-1,d=new Array(n*n).fill(0);for(let j=0;j<n;j++)d[j]=-p[j+1]/p[0];for(let i=1;i<n;i++)d[i*n+i-1]=1;return M(n,n,d);},
  hadamard:a=>{const n=intArg(a[0],'hadamard');if(n<1||(n&(n-1)))throw Error('hadamard: n must be a power of 2');let H=[[1]];while(H.length<n)H=H.map(r=>r.concat(r)).concat(H.map(r=>r.concat(r.map(x=>-x))));return fromRows(H);},
  hankel:a=>{const c=vecArg(a[0],'hankel').d,m=c.length,r=a[1]?vecArg(a[1],'hankel').d:new Array(m).fill(0),n=r.length;return M(m,n,Array.from({length:m*n},(_,k)=>{const i=Math.floor(k/n),j=k%n,t=i+j;return t<m?c[t]:r[t-m+1]===undefined?0:r[t-m+1];}));},
  wilkinson:a=>{const n=intArg(a[0],'wilkinson'),d=new Array(n*n).fill(0);for(let i=0;i<n;i++){d[i*n+i]=Math.abs(i-(n-1)/2);if(i+1<n){d[i*n+i+1]=1;d[(i+1)*n+i]=1;}}return M(n,n,d);},
  blkdiag:a=>{const R=a.reduce((s,m)=>s+m.r,0),C=a.reduce((s,m)=>s+m.c,0),d=new Array(R*C).fill(0);let r0=0,c0=0;a.forEach(m=>{if(isStr(m)||m.fn)throw Error('blkdiag: numeric arguments expected');for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[(r0+i)*C+c0+j]=m.d[i*m.c+j];r0+=m.r;c0+=m.c;});return M(R,C,d);},
  cofactor:a=>{const m=needSq(a[0],'cofactor'),R=rowsOf(m),n=R.length;if(n===1)return S(1);return M(n,n,Array.from({length:n*n},(_,k)=>{const i=Math.floor(k/n),j=k%n;return((i+j)%2?-1:1)*det(fromRows(minorRows(R,i,j)));}));},
  adjugate:a=>transpose(F.cofactor(a)),adj:a=>transpose(F.cofactor(a)),
  sylv:a=>sylvN(a[0],a[1],a[2]),
  lyap:a=>{if(a.length<2)throw Error('lyap: lyap(A, Q) solves A*X + X*A\' = Q');return sylvN(a[0],transpose(a[0]),a[1]);},
  circshift:a=>{
    const m=a[0];if(isStr(m)||m.fn)throw Error('circshift: numeric argument expected');
    const kk=a[1].d,sh=(len,k)=>i=>(((i-k)%len)+len)%len;
    if(m.r===1||m.c===1){if(kk.length===1&&!a[2]){const n=m.d.length,o=new Array(n);m.d.forEach((x,i)=>{o[(((i+kk[0])%n)+n)%n]=x;});return M(m.r,m.c,o);}}
    let kr=0,kc=0;
    if(kk.length>=2){kr=kk[0];kc=kk[1];}else{const dm=a[2]?dimOf(a[2]):(m.r===1?2:1);if(dm===2)kc=kk[0];else kr=kk[0];}
    const fr=sh(m.r,kr),fc=sh(m.c,kc),o=new Array(m.d.length);
    for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)o[i*m.c+j]=m.d[fr(i)*m.c+fc(j)];
    return M(m.r,m.c,o);
  }
});
addHelp(String.raw`cat:Special matrices and matrix functions (step 55)
sqrtm/logm|sqrtm(A)|Matrix square root and matrix logarithm (real eigenvalues; sqrtm needs them >= 0, logm > 0).|sqrtm([2 1; 1 2])
funm|funm(A, f)|Apply a scalar function f to a diagonalisable matrix through its eigen-decomposition.|funm([1 0; 0 2], @(x) x^3)
spec/kernel/image|spec(A)|Scilab names for eig, null and orth.|spec([2 0; 0 3])
pascal|pascal(n)|Symmetric Pascal matrix.|pascal(4)
circulant|circulant(v)|Circulant matrix whose first row is v.|circulant([1 2 3])
companion|companion(p)|Companion matrix of a polynomial: its eigenvalues are the roots.|companion([1 -3 2])
hadamard|hadamard(n)|Hadamard matrix for n = 1, 2, 4, 8, ...|hadamard(4)
hankel|hankel(c, r)|Hankel matrix with first column c and last row r.|hankel(1:3)
wilkinson|wilkinson(n)|Symmetric tridiagonal Wilkinson test matrix.|wilkinson(5)
blkdiag|blkdiag(A, B, ...)|Block diagonal matrix.|blkdiag([1 2], 3)
cofactor/adjugate/adj|cofactor(A)|Matrix of cofactors, and its transpose the adjugate (A * adj(A) = det(A) * I).|adj([1 2; 3 4])
sylv|sylv(A, B, C)|Solve the Sylvester equation A*X + X*B = C.|sylv([1 0; 0 2], [3 0; 0 4], [1 1; 1 1])
lyap|lyap(A, Q)|Solve the Lyapunov equation A*X + X*A' = Q.|lyap([-1 0; 0 -2], eye(2))
circshift|circshift(A, k, dim)|Circular shift of a vector, or of a matrix along a dimension; circshift(A, [kr kc]) shifts both.|circshift(magic(3), 1, 1)
`);
addDemo('demo_special_matrices.sce',String.raw`// Step 55: special matrices and matrix functions
P = pascal(4)
det(P)
C = circulant([1 2 3 4])
H = hadamard(4);
disp(norm(H*H' - 4*eye(4)) < 1e-12);
disp(sort(roots([1 -6 11 -6]))');
disp(spec(companion([1 -6 11 -6]))');
A = [2 1; 1 2];
R = sqrtm(A)
check = norm(R*R - A)
L = logm(A);
disp(norm(expm(L) - A) < 1e-10);
X = lyap([-1 0.5; 0 -2], eye(2))
residual = norm([-1 0.5; 0 -2]*X + X*[-1 0.5; 0 -2]' - eye(2))
B = [1 2; 3 4];
disp(adj(B) * B);
`);
addNews('Step 55 – Special matrices','sqrtm, logm, funm, pascal, circulant, companion, hadamard, hankel, wilkinson, blkdiag, cofactor/adj, Sylvester and Lyapunov solvers, matrix circshift. See demo_special_matrices.sce.');

