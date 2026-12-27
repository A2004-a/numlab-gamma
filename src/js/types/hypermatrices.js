/* ===== Step 82 (plan step 13/20): hypermatrices (N-d arrays) – zeros/ones/rand(n1,n2,n3..), hypermat, A(i,j,k) get/set, size/ndims, cat(3,..), permute, squeeze, matrix(x,[n1 n2 n3]), sum/prod/max/min/mean along any dim, Scilab-style display ===== */
(function(){
const prodA=a=>a.reduce((p,x)=>p*x,1);
const toCM=(v,r,c)=>{if(r===1||c===1)return v.slice();const o=new Array(r*c);for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i+j*r]=v[i*c+j];return o;};
const fromCM=(v,r,c)=>{if(r===1||c===1)return v.slice();const o=new Array(r*c);for(let i=0;i<r;i++)for(let j=0;j<c;j++)o[i*c+j]=v[i+j*r];return o;};
const dimsOf=v=>v.dims?v.dims.slice():[v.r,v.c];
const flatOf=v=>toCM(v.d,v.r,v.c);window.nlFlat=v=>flatOf(v);window.nlHyper=(D,f,b)=>mkH(D,f,b);
const pl=v=>{if(!v||!v.dims)return v;const y=Object.assign({},v);delete y.dims;return y;};
function mkH(dims,flat,b){dims=dims.slice();while(dims.length>2&&dims[dims.length-1]===1)dims.pop();
  const n1=dims[0],C=prodA(dims.slice(1)),d=fromCM(flat,n1,C),o=M(n1,C,d,b);if(dims.length>2){o.dims=dims;}else{o.r=dims[0];o.c=dims[1];}return o;}
const strides=D=>{const s=[];let p=1;D.forEach(x=>{s.push(p);p*=x;});return s;};
const coords=(t,D)=>{const o=[];D.forEach(x=>{o.push(x?t%x:0);t=x?Math.floor(t/x):0;});return o;};
const isNum=x=>x&&!isStr(x)&&x.d&&!x.fn;
const bad=m=>{throw Error(m);};
/* ---- construction ---- */
const dimsArg=a=>{
  if(a.length>=3&&a.every(isNum)&&a.every(x=>x.d.length===1))return a.map(x=>x.d[0]);
  if(a.length===1&&isNum(a[0])&&a[0].d.length>=3)return a[0].d.slice();return null;};
const fill=(n,gen)=>{const o=F[n];F[n]=a=>{const dm=dimsArg(a);if(!dm)return o(a);dm.forEach(x=>{if(!Number.isInteger(x)||x<0)bad(n+': Wrong value for input argument: positive integers expected.');});
  return mkH(dm,Array.from({length:prodA(dm)},()=>gen(o)));};};
fill('zeros',()=>0);fill('ones',()=>1);fill('rand',o=>o([S(1),S(1)]).d[0]);
F.hypermat=a=>{const dm=a[0].d.slice();const n=prodA(dm);const v=a[1]?flatOf(a[1]):new Array(n).fill(0);if(v.length!==n)bad('hypermat: dimension mismatch');return mkH(dm,v);};
/* ---- size & friends ---- */
const oSz=F.size,oFMSz=FM.size,oNd=F.ndims;
F.size=a=>{const x=a[0];if(!x||!x.dims)return oSz(a);const D=x.dims;
  if(a[1]&&isNum(a[1]))return S(D[a[1].d[0]-1]||1);if(a[1]&&isStr(a[1])&&a[1].str==='*')return S(x.d.length);return M(1,D.length,D);};
FM.size=a=>{const x=a[0];if(!x||!x.dims)return oFMSz?oFMSz(a):[S(x.r),S(x.c)];return x.dims.map(S);};
F.ndims=a=>S(a[0]&&a[0].dims?a[0].dims.length:2);
const oAI=assignIndex;
assignIndex=function(name,argStr,rhsStr,sup){const b=scope.get(name),was=!!(b&&b.sp);oAI(name,argStr,rhsStr,true);const v=scope.get(name);if(was&&v&&v.d&&!isStr(v))v.sp=true;if(!sup)Hooks.emit(fmtVal(name,scope.get(name)));};
const oTy=F.typeof;if(oTy)F.typeof=a=>a[0]&&a[0].dims?STR('hypermat'):oTy(a);
F.squeeze=a=>{const x=a[0];if(!x.dims)return x;let nd=x.dims.filter(k=>k!==1);if(nd.length===0)nd=[1,1];else if(nd.length===1)nd=[nd[0],1];return mkH(nd,flatOf(x),x.b);};
F.permute=a=>{const x=a[0],ord=a[1].d.map(k=>k-1),D=dimsOf(x);while(D.length<ord.length)D.push(1);
  if(ord.length<D.length||new Set(ord).size!==ord.length||ord.some(k=>k<0||k>=D.length))bad('permute: Wrong value for input argument #2: a permutation expected.');
  const ND=ord.map(k=>D[k]),fl=flatOf(x),st=strides(D),out=new Array(fl.length);
  for(let t=0;t<out.length;t++){const c=coords(t,ND);let L=0;c.forEach((ci,i)=>{L+=ci*st[ord[i]];});out[t]=fl[L];}
  return mkH(ND,out,x.b);};
const oMat=F.matrix,oRes=F.reshape;
const reshapeN=(nm,o)=>a=>{let dm=null;
  if(a.length===2&&isNum(a[1])&&a[1].d.length>=3)dm=a[1].d.slice();else if(a.length>=4&&a.slice(1).every(isNum))dm=a.slice(1).map(x=>x.d[0]);
  if(!dm){if(a[0]&&a[0].dims)return o([pl(a[0])].concat(a.slice(1)));return o(a);}
  const n=a[0].d.length,k=dm.indexOf(-1);if(k>=0){const p=prodA(dm.filter((_,i)=>i!==k));dm[k]=p?n/p:0;}
  if(prodA(dm)!==n)bad(nm+': Wrong value for input argument #2: size mismatch ('+n+' elements cannot form '+dm.join('x')+').');return mkH(dm,flatOf(a[0]),a[0].b);};
if(oMat){const rm=reshapeN('matrix',oMat);F.matrix=a=>isStr(a[0])&&!a[0].sm?a[0]:rm(a);}if(oRes)F.reshape=reshapeN('reshape',oRes);
/* ---- cat ---- */
const oCat=F.cat;
F.cat=a=>{const k=a[0]&&isNum(a[0])?a[0].d[0]-1:0,L=a.slice(1);
  if(k<2&&!L.some(x=>x&&x.dims))return oCat(a);
  if(!L.length)return M(0,0,[]);
  const Ds=L.map(x=>{const D=dimsOf(x);while(D.length<=k)D.push(1);return D;}),nd=NLMXMAX(Ds.map(D=>D.length));
  Ds.forEach(D=>{while(D.length<nd)D.push(1);});
  Ds.forEach(D=>D.forEach((x,i)=>{if(i!==k&&x!==Ds[0][i])bad('cat: dimension mismatch.');}));
  const OD=Ds[0].slice();OD[k]=Ds.reduce((s,D)=>s+D[k],0);const fls=L.map(flatOf),sts=Ds.map(strides),out=new Array(prodA(OD));
  for(let t=0;t<out.length;t++){const c=coords(t,OD);let q=c[k],w=0;while(q>=Ds[w][k]){q-=Ds[w][k];w++;}
    let Li=0;c.forEach((ci,i)=>{Li+=(i===k?q:ci)*sts[w][i];});out[t]=fls[w][Li];}
  return mkH(OD,out,L.every(x=>x.b));};
/* ---- reductions along any dimension ---- */
const red=(n,f)=>{const o=F[n];if(!o)return;F[n]=a=>{const x=a[0];
  let dim=null;if(a[1]!==undefined)dim=isStr(a[1])?({r:1,c:2,'*':0}[a[1].str]):a[1].d[0];
  if(!(x&&x.dims)&&!(dim>=3))return o(a);
  const D=dimsOf(x);if(dim===null||dim===0)return S(f(flatOf(x)));
  while(D.length<dim)D.push(1);const k=dim-1,st=strides(D),OD=D.slice();OD[k]=1;const fl=flatOf(x),out=new Array(prodA(OD));
  for(let t=0;t<out.length;t++){const c=coords(t,OD);let base=0;c.forEach((ci,i)=>{if(i!==k)base+=ci*st[i];});
    const v=[];for(let q=0;q<D[k];q++)v.push(fl[base+q*st[k]]);out[t]=f(v);}
  return mkH(OD,out);};};
red('sum',v=>v.reduce((s,e)=>s+e,0));red('prod',v=>v.reduce((s,e)=>s*e,1));red('max',v=>NLMXMAX(v));red('min',v=>NLMXMIN(v));
red('mean',v=>v.reduce((s,e)=>s+e,0)/v.length);
/* ---- elementwise functions keep dims ---- */
['sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','exp','log','log10','log2','sqrt','abs','floor','ceil','round','int','sign','isnan','isinf','erf','gamma','double','bool2s'].forEach(n=>{
  const o=F[n];if(typeof o!=='function')return;F[n]=a=>{const x=a[0];if(!(x&&x.dims))return o(a);const r=o([pl(x)].concat(a.slice(1)));
    if(r&&r.d&&r.d.length===x.d.length){const y=Object.assign({},r);y.dims=x.dims;return y;}return r;};});
/* binary operators */
const oElem=elem;
elem=function(a,b,f){const ha=a&&a.dims,hb=b&&b.dims;if(!ha&&!hb)return oElem(a,b,f);
  const sa=!ha&&a&&a.d&&a.d.length===1,sb=!hb&&b&&b.d&&b.d.length===1;
  if(ha&&hb&&a.dims.join()!==b.dims.join())bad('Inconsistent element-wise operation.');
  if((ha&&!hb&&!sb)||(hb&&!ha&&!sa))bad('Inconsistent element-wise operation.');
  const r=oElem(pl(a),pl(b),f),y=Object.assign({},r);y.dims=(ha?a:b).dims;return y;};
/* ---- indexing ---- */
const oIdx=indexM;
const lst=(arg,n,kk)=>{const idx=arg==='all'?Array.from({length:n},(_,i)=>i+1):arg.b?maskIdx(arg):arg.d;
  return idx.map(i=>{if(!Number.isInteger(i)||i<1||i>n)throw Error('Index out of bounds: '+i);return i-1;});};
const effDims=(D,n)=>{if(n>=D.length){const E=D.slice();while(E.length<n)E.push(1);return E;}const E=D.slice(0,n-1);E.push(prodA(D.slice(n-1)));return E;};
indexM=function(m,args){
  const nd=m&&!isStr(m)&&m.d?(m.dims?m.dims.length:2):0;
  if(!nd||(args.length<3&&!m.dims))return oIdx(m,args);
  if(m.dims&&args.length<3)return oIdx(pl(m),args);
  if(args.some(x=>x!=='all'&&isStr(x)))bad('Invalid index.');
  const D=effDims(dimsOf(m),args.length),ls=args.map((x,i)=>lst(x,D[i],i)),LD=ls.map(l=>l.length),st=strides(D),fl=flatOf(m),out=new Array(prodA(LD));
  for(let t=0;t<out.length;t++){const c=coords(t,LD);let L=0;c.forEach((ci,i)=>{L+=ls[i][ci]*st[i];});out[t]=fl[L];}
  if(!out.length)return M(0,0,[]);return mkH(LD,out,m.b);};
/* ---- assignment A(i,j,k,..) = X ---- */
const oAsg=assignIndex;
assignIndex=function(name,argStr,rhsStr,sup){
  const base=scope.get(name),parts=splitTop(argStr,',').map(p=>p[0].trim());
  if(base&&isStr(base))return oAsg(name,argStr,rhsStr,sup);
  if(parts.length<3&&!(base&&base.dims))return oAsg(name,argStr,rhsStr,sup);
  if(parts.length<3){
    try{setVar(name,pl(base));oAsg(name,argStr,rhsStr,true);}catch(e){setVar(name,base);throw e;}
    const nv=scope.get(name);if(nv&&nv.d&&nv.d.length===base.d.length&&nv.r===base.r&&nv.c===base.c){const y=Object.assign({},nv);y.dims=base.dims;setVar(name,y);}
    if(!sup)Hooks.emit(fmtVal(name,scope.get(name)));return;}
  const rhs=evaluate(rhsStr);if(!isNum(rhs))bad('invalid assignment');
  const bd=base?dimsOf(base):[0,0],n=parts.length;let D=effDims(bd,n);if(bd.length>n&&n>=3)bad('A(i,j,..)=X: resizing with folded dimensions is not supported.');
  const rd=dimsOf(rhs).filter(x=>x!==1),rall=dimsOf(rhs);
  const ls=parts.map((p,k)=>{
    if(p===':'){let ext=D[k];if(ext===0&&rhs.d.length>1)ext=rall[k]!==undefined?rall[k]:1;if(ext===0&&rhs.d.length===1)ext=1;return Array.from({length:ext},(_,i)=>i);}
    const v=evaluate(p.replace(/\$/g,String(D[k])));if(!isNum(v))bad('Invalid index.');
    return (v.b?maskIdx(v):v.d).map(i=>{if(!Number.isInteger(i)||i<1)bad('Invalid index.');return i-1;});});
  const LD=ls.map(l=>l.length),tot=prodA(LD);
  if(rhs.d.length!==1&&rhs.d.length!==tot)bad('A(i,j,..) = X: dimension mismatch.');
  const ND=D.map((x,k)=>Math.max(x,ls[k].length?NLMXMAX(ls[k])+1:0));
  let fl;if(ND.every((x,k)=>x===D[k]))fl=base?flatOf(base).slice():[];
  else{fl=new Array(prodA(ND)).fill(0);if(base&&base.d.length){const ob=flatOf(base),os=strides(D),ns=strides(ND);
    for(let t=0;t<ob.length;t++){const c=coords(t,D);let L=0;c.forEach((ci,i)=>{L+=ci*ns[i];});fl[L]=ob[t];}}}
  if(!base||!base.d.length)fl=new Array(prodA(ND)).fill(0);
  const ns=strides(ND),rf=flatOf(rhs);
  for(let t=0;t<tot;t++){const c=coords(t,LD);let L=0;c.forEach((ci,i)=>{L+=ls[i][ci]*ns[i];});fl[L]=rhs.d.length===1?rhs.d[0]:rf[t];}
  const res=mkH(ND,fl);setVar(name,res);if(!sup)Hooks.emit(fmtVal(name,res));};
/* ---- display ---- */
const slices=v=>{const D=v.dims,n1=D[0],n2=D[1],fl=flatOf(v),out=[],ns=prodA(D.slice(2));
  for(let s=0;s<ns;s++){const c=coords(s,D.slice(2)).map(x=>x+1);out.push(['(:,:,'+c.join(',')+')',M(n1,n2,fromCM(fl.slice(s*n1*n2,(s+1)*n1*n2),n1,n2),v.b)]);}return out;};
const body=v=>slices(v).map(([h,m])=>h+'\n\n'+(m.d.length?fmtBody(m):'    []')+'\n').join('\n');
const oFV=fmtVal,oDS=dispStr;
fmtVal=function(name,v){return v&&v.dims?' '+name+'  =\n\n'+body(v):oFV(name,v);};
dispStr=function(v){return v&&v.dims?body(v):oDS(v);};
/* ---- tests, help, news ---- */
const t=(c,e)=>nlTest('hypermat',c,e);
t('A=zeros(2,3,4);disp(size(A))','2.   3.   4.');t('A=ones(2,2,2);disp(ndims(A))','3.');t('A=zeros(2,2,2);A(1,2,2)=5;disp(A(1,2,2))','5.');
t('A=cat(3,[1 2],[3 4]);disp(size(A))','1.   2.   2.');t('B=matrix(1:8,[2 2 2]);disp(B(2,1,2))','6.');t('B=matrix(1:8,[2 2 2]);disp(sum(B,3))','6.');
t('B=matrix(1:8,[2 2 2]);disp(size(squeeze(B(1,1,:))))','2.   1.');t('A=zeros(2,2);A(:,:,2)=[1 2;3 4];disp(size(A))','2.   2.   2.');
t('B=matrix(1:8,[2 2 2]);C=B*2;disp(C(2,2,2))','16.');t('B=matrix(1:8,[2 2 2]);disp(typeof(B))','hypermat');t('B=matrix(1:8,[2 2 2]);disp(size(permute(B,[3 1 2])))','2.   2.   2.');
addHelp(`cat:Hypermatrices
hypermat|A=hypermat([n1 n2 n3])|Create an N-dimensional array filled with zeros.|A=hypermat([2 3 2])
ndims|ndims(A)|Number of dimensions.|ndims(zeros(2,2,2))
squeeze|squeeze(A)|Remove singleton dimensions.|squeeze(ones(1,1,3))
permute|permute(A,[3 1 2])|Reorder the dimensions.|A=rand(2,3,4); size(permute(A,[2 1 3]))
cat|cat(3,A,B)|Concatenate along any dimension (also 3 and above).|cat(3,[1 2],[3 4])
zeros/ones/rand|zeros(2,3,4)|With 3 or more sizes they build hypermatrices.|rand(2,2,2)
matrix|matrix(x,[2 2 2])|Reshape into an N-d array (a -1 size is inferred).|matrix(1:8,[2 2 2])`);
addDemo('demo_hypermat.sce',`// Hypermatrices
A = matrix(1:24,[2 3 4]);
disp(size(A));
disp(A(:,:,2));
A(:,:,5) = ones(2,3);
disp(size(A));
S = sum(A,3); disp(S);
P = permute(A,[2 1 3]); disp(size(P));
B = cat(3,[1 2;3 4],[5 6;7 8])
disp(squeeze(B(1,2,:)));
`);
addNews('Step 82 – Hypermatrices','N-d arrays: zeros/ones/rand(n1,n2,n3..), hypermat, matrix(x,[2 2 2]), A(i,j,k) read & write (auto-grow), size/ndims, cat(3,..), permute, squeeze, sum/prod/max/min/mean(A,dim), elementwise maths, Scilab-style (:,:,k) display.');
})();

