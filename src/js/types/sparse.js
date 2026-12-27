/* ===== Step 86 (plan step 2/20): sparse matrices – sparse, full, speye, spzeros, sprand, spones, spget, issparse, nzmax, Scilab-style display, sparse-aware + - .* * ' ===== */
(function(){
const mkSp=m=>{m.sp=true;return m;};
const toSp=m=>{const o=M(m.r,m.c,m.d.slice(),m.b);if(m.im)o.im=m.im.slice();return mkSp(o);};
const dense=m=>{const o=M(m.r,m.c,m.d.slice(),m.b);if(m.im)o.im=m.im.slice();return o;};
const oElem=elem,oMat=matmul,oTr=transpose;
elem=function(a,b,f){
  const r=oElem(a,b,f);
  if(a.sp||b.sp){
    if(a.sp&&b.sp)return mkSp(r);
    const sc=a.sp?b:a;
    if(isS(sc)){const z=a.sp?f(0,sc.d[0]):f(sc.d[0],0);if(z===0||Number.isNaN(z)===false&&z===0)return mkSp(r);}
  }
  return r;
};
matmul=function(a,b){const r=oMat(a,b);if(a.sp&&b.sp||(a.sp&&isS(b))||(b.sp&&isS(a)))return mkSp(r);return r;};
transpose=function(a){const r=oTr(a);if(a&&a.sp)r.sp=true;return r;};
const spText=v=>{
  let o='('+v.r+','+v.c+') sparse matrix\n\n';
  const lines=[];
  for(let i=0;i<v.r;i++)for(let j=0;j<v.c;j++){const x=v.d[i*v.c+j];if(x!==0)lines.push('   ('+String(i+1).padStart(3)+','+String(j+1).padStart(3)+')     '+fmtNum(x));}
  if(!lines.length)return o+'   (all zero)';
  return o+lines.join('\n');
};
const oFV=fmtVal,oDS=dispStr;
fmtVal=function(name,v){if(v&&v.sp)return ' '+name+'  =\n\n'+spText(v)+'\n';return oFV(name,v);};
dispStr=function(v){if(v&&v.sp)return spText(v);return oDS(v);};
const nn=(x,n)=>{const v=num(x,n);return v;};
F.sparse=a=>{
  if(!a.length)throw Error('sparse: wrong number of input arguments');
  const x=a[0];
  if(a.length===1){if(x.sp)return x;return toSp(x);}
  let I=[],J=[],V,m,n;
  if(x.c===2&&a.length<=3){
    for(let k=0;k<x.r;k++){I.push(x.d[k*2]);J.push(x.d[k*2+1]);}
    V=a[1].d.length===1?Array(x.r).fill(a[1].d[0]):a[1].d;
    if(V.length!==x.r)throw Error('sparse: the number of values must match the number of index pairs');
    if(a[2]){m=a[2].d[0];n=a[2].d[1];}
  }else{
    I=x.d.slice();J=a[1].d.slice();V=a[2]?a[2].d:[1];
    if(V.length===1&&I.length>1)V=Array(I.length).fill(V[0]);
    if(I.length!==J.length||I.length!==V.length)throw Error('sparse: vectors i, j and v must have the same length');
    if(a[3]&&a[3].d.length===2){m=a[3].d[0];n=a[3].d[1];}else if(a[3]){m=num(a[3],'sparse');n=a[4]?num(a[4],'sparse'):m;}
  }
  if(m===undefined){m=Math.max(0,...I);n=Math.max(0,...J);}
  I.forEach((i,k)=>{if(i<1||J[k]<1||i>m||J[k]>n||!Number.isInteger(i)||!Number.isInteger(J[k]))throw Error('sparse: index out of the given dimensions');});
  const d=new Array(m*n).fill(0);
  I.forEach((i,k)=>{d[(i-1)*n+(J[k]-1)]+=V[k];});
  return mkSp(M(m,n,d));
};
F.full=a=>{const x=a[0];if(!x||x.fn||isStr(x))return x;return x.sp?dense(x):x;};
F.issparse=a=>BOOL(!!(a[0]&&a[0].sp));
F.spzeros=a=>{const m=num(a[0],'spzeros'),n=a[1]?num(a[1],'spzeros'):m;return mkSp(M(m,n,new Array(m*n).fill(0)));};
F.speye=a=>{const m=num(a[0],'speye'),n=a[1]?num(a[1],'speye'):m;const d=new Array(m*n).fill(0);for(let i=0;i<Math.min(m,n);i++)d[i*n+i]=1;return mkSp(M(m,n,d));};
F.spones=a=>{const x=a[0];return mkSp(M(x.r,x.c,x.d.map(v=>v!==0?1:0)));};
F.sprand=a=>{const m=num(a[0],'sprand'),n=num(a[1],'sprand'),k=a[2]?num(a[2],'sprand'):0.1;return mkSp(M(m,n,Array.from({length:m*n},()=>Math.random()<k?Math.random():0)));};
const spgetAll=a=>{const x=a[0],ij=[],v=[];for(let i=0;i<x.r;i++)for(let j=0;j<x.c;j++){const t=x.d[i*x.c+j];if(t!==0){ij.push(i+1,j+1);v.push(t);}}
  const k=v.length;return [M(k,2,ij.length?ij:[]),M(k,1,v),M(1,2,[x.r,x.c])];};
FM.spget=a=>spgetAll(a);F.spget=a=>spgetAll(a)[0];
F.nzmax=a=>S(a[0].d.filter(v=>v!==0).length);
F.spcompack=a=>a[0];
const oTy=F.typeof;
F.typeof=a=>(a[0]&&a[0].sp)?STR('sparse'):oTy(a);
['abs','sqrt','real','imag','sign','floor','ceil','round','fix','sin','tan','asin','atan','sinh','tanh'].forEach(n=>{const o=F[n];if(!o)return;F[n]=a=>{const r=o(a);if(a[0]&&a[0].sp&&r&&r.d&&r.d.every((v,i)=>v===0||a[0].d[i]!==0))r.sp=true;return r;};});
const oUm=F.sum;
[['disp(full(sparse([1 2],3)))','3'],['a=sparse([1 2;2 1],[5 6],[2 2]); disp(full(a))','6'],['a=speye(3,3); disp(nnz(a))','3'],
 ['a=sparse([1 0;0 2]); b=a*a; disp(issparse(b))','T'],['a=sparse([1 0;0 2]); disp(issparse(a+a))','T'],['a=sparse([1 0;0 2]); disp(issparse(a*2))','T'],
 ['a=sparse([1 0;0 2]); disp(issparse(full(a)))','F'],['a=sparse([0 3;0 0]); [ij,v,mn]=spget(a); disp(ij)','2'],['a=sparse([1 0;0 2]); disp(typeof(a))','sparse'],
 ['a=sparse([4 1;1 3]); a(1,2)=9; disp(issparse(a))','T'],['a=sparse([4 1;1 3]); x=a\\[1;2]; disp(x)','0.0909'],['a=sparse([1 2 2],[1 2 2],[1 2 3],[2 2]); disp(full(a))','5']].forEach(r=>nlTest('sparse',r[0],r[1]));
addHelp(String.raw`cat:Sparse matrices (step 86)
sparse|sparse(A) | sparse(ij,v[,[m n]]) | sparse(i,j,v,m,n)|Create a sparse matrix from a dense matrix or from index/value lists (duplicates are summed).|a=sparse([1 2],[3 4])
full|full(S)|Convert a sparse matrix to a full (dense) matrix.|full(speye(3,3))
issparse|issparse(x)|%t if x is a sparse matrix.|issparse(speye(2,2))
speye|speye(m[,n])|Sparse identity matrix.|speye(4,4)
spzeros|spzeros(m[,n])|Empty sparse matrix of the given size.|spzeros(3,3)
spones|spones(S)|Sparse matrix with ones where S is non-zero.|spones(sparse([2 0;0 5]))
sprand|sprand(m,n,density)|Random sparse matrix.|sprand(5,5,0.2)
spget|[ij,v,mn]=spget(S)|Row/column indices, values and size of the non-zeros of S.|[ij,v,mn]=spget(sparse([0 3;4 0]))
nzmax|nzmax(S)|Number of stored non-zero entries.|nzmax(speye(3,3))`);
addDemo('demo_step86_sparse.sce',String.raw`// Step 86: sparse matrices
A = sparse([1 1; 2 2; 3 3; 1 3], [4 5 6 7], [3 3])
disp(full(A))
B = A * A';
disp(issparse(B)); disp(nnz(B))
I = speye(3,3);
C = A + I
[ij, v, mn] = spget(A)
x = A \ [1;2;3]  // solve through the dense solver
`);
addNews('Step 86 – Sparse matrices','sparse(A), sparse(ij,v,[m n]) and sparse(i,j,v,m,n), full, speye, spzeros, sprand, spones, spget, issparse, nzmax, typeof=="sparse". + - .* * and transpose keep sparsity; display lists the non-zeros like Scilab. See demo_step86_sparse.sce.');
})();

