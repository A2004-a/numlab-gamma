/* ---- Step 59: complex numbers ---- */
const CX=(r,c,re,im)=>{if(im&&im.some(v=>v!==0)){const o=M(r,c,re);o.im=im;return o;}return M(r,c,re);};
const hasIm=v=>!!(v&&v.im);
const IM=v=>v.im||v.d.map(()=>0);
const cre=v=>M(v.r,v.c,v.d), cim=v=>M(v.r,v.c,IM(v).slice());
let neg=v=>v&&v.pl?plNeg(v):v&&v.im?CX(v.r,v.c,v.d.map(x=>0-x),v.im.map(x=>0-x)):map(v,x=>-x);
const cop={
  add:(a,b,c,d)=>[a+c,b+d], sub:(a,b,c,d)=>[a-c,b-d], mul:(a,b,c,d)=>[a*c-b*d,a*d+b*c],
  div:(a,b,c,d)=>{if(d===0)return[a/c,b/c];const q=c*c+d*d;return[(a*c+b*d)/q,(b*c-a*d)/q];},
  pow:(a,b,c,d)=>{
    if(a===0&&b===0)return(c===0&&d===0)?[1,0]:[0,0];
    if(d===0&&b===0&&(a>=0||Number.isInteger(c)))return[Math.pow(a,c),0];
    if(d===0&&Number.isInteger(c)&&Math.abs(c)<=64){let e=Math.abs(c),r=[1,0],x=[a,b];while(e>0){if(e&1)r=cop.mul(r[0],r[1],x[0],x[1]);x=cop.mul(x[0],x[1],x[0],x[1]);e>>=1;}return c<0?cop.div(1,0,r[0],r[1]):r;}
    const lr=Math.log(Math.hypot(a,b)),th=Math.atan2(b,a),er=c*lr-d*th,ei=d*lr+c*th,m=Math.exp(er);return[m*Math.cos(ei),m*Math.sin(ei)];
  }
};
function celem(a,b,g){
  if(isStr(a)||isStr(b)||a.fn||b.fn)throw Error('operation not defined for strings or function handles');
  let r,c;
  if(isS(a)&&isS(b)){r=1;c=1;}else if(isS(a)){r=b.r;c=b.c;}else if(isS(b)){r=a.r;c=a.c;}
  else{if(a.r!==b.r||a.c!==b.c)throw Error('Inconsistent dimensions: '+a.r+'x'+a.c+' vs '+b.r+'x'+b.c);r=a.r;c=a.c;}
  const ai=IM(a),bi=IM(b),n=r*c,re=new Array(n),im=new Array(n),sa=isS(a),sb=isS(b);
  for(let k=0;k<n;k++){const p=sa?0:k,q=sb?0:k,z=g(a.d[p],ai[p],b.d[q],bi[q]);re[k]=z[0];im[k]=z[1];}
  return CX(r,c,re,im);
}
const elem0=elem;
elem=function(a,b,f){
  if(!hasIm(a)&&!hasIm(b)){
    const r=elem0(a,b,f);
    if(f===Math.pow&&r.d.some(Number.isNaN)&&!a.d.some(Number.isNaN)&&!b.d.some(Number.isNaN))return celem(a,b,cop.pow);
    return r;
  }
  const op=f(6,2),g=op===8?cop.add:op===4?cop.sub:op===12?cop.mul:op===3?cop.div:op===36?cop.pow:null;
  if(!g)throw Error('operation not defined for complex numbers');
  return celem(a,b,g);
};
const matmul0=matmul;
matmul=function(a,b){
  if(!hasIm(a)&&!hasIm(b))return matmul0(a,b);
  if(isS(a)||isS(b))return celem(a,b,cop.mul);
  const ar=cre(a),ai=cim(a),br=cre(b),bi=cim(b),rr=matmul0(ar,br),ii=matmul0(ai,bi),ri=matmul0(ar,bi),ir=matmul0(ai,br);
  return CX(rr.r,rr.c,rr.d.map((x,k)=>x-ii.d[k]),ri.d.map((x,k)=>x+ir.d[k]));
};
const tr0=transpose;
transpose=function(a){if(!hasIm(a))return tr0(a);const t=tr0(cre(a)),u=tr0(cim(a));return CX(t.r,t.c,t.d,u.d.map(x=>0-x));};
const power0=power;
power=function(a,b){
  if(hasIm(a)||hasIm(b)){
    if(isS(a)&&isS(b))return celem(a,b,cop.pow);
    if(isS(b)&&a.r===a.c&&Number.isInteger(b.d[0]))return power0(a,b);
    throw Error('^: use .^ for element-wise power, or an integer exponent on a square matrix');
  }
  if(isS(a)&&isS(b)&&a.d[0]<0&&!Number.isInteger(b.d[0]))return celem(a,b,cop.pow);
  return power0(a,b);
};
const hcat0=hcat,vcat0=vcat,indexM0=indexM,compare0=compare;
hcat=function(l){if(!l.some(hasIm))return hcat0(l);if(l.some(isStr))throw Error('cannot mix strings and numbers in a matrix');const a=hcat0(l.map(cre)),b=hcat0(l.map(cim));return CX(a.r,a.c,a.d,b.d);};
vcat=function(l){if(!l.some(hasIm))return vcat0(l);if(l.some(isStr))throw Error('cannot mix strings and numbers in a matrix');const a=vcat0(l.map(cre)),b=vcat0(l.map(cim));return CX(a.r,a.c,a.d,b.d);};
indexM=function(m,args){if(!hasIm(m))return indexM0(m,args);const a=indexM0(cre(m),args),b=indexM0(cim(m),args);return CX(a.r,a.c,a.d,b.d);};
compare=function(op,l,r){
  if(!hasIm(l)&&!hasIm(r))return compare0(op,l,r);
  if(op!=='=='&&op!=='~='&&op!=='<>')throw Error('comparison '+op+' is not defined for complex numbers');
  const e=celem(l,r,cop.sub);return M(e.r,e.c,e.d.map((x,k)=>{const z=x===0&&(!e.im||e.im[k]===0);return(op==='==')===z?1:0;}),true);
};
const assignIndex0=assignIndex;
assignIndex=function(name,argStr,rhsStr,sup){
  const rhs=evaluate(rhsStr),base=scope.get(name);
  if(rhs&&!isStr(rhs)&&!rhs.fn&&(rhs.im||(base&&base.im&&!isStr(base)))){
    scope.set('__cr__',base?cre(base):M(0,0,[]));scope.set('__ci__',base?cim(base):M(0,0,[]));scope.set('__rr__',cre(rhs));scope.set('__ri__',cim(rhs));
    try{
      assignIndex0('__cr__',argStr,'__rr__',true);assignIndex0('__ci__',argStr,'__ri__',true);
      const a=scope.get('__cr__'),b=scope.get('__ci__'),res=CX(a.r,a.c,a.d,b.d);setVar(name,res);if(!sup)Hooks.emit(fmtVal(name,res));
    }finally{['__cr__','__ci__','__rr__','__ri__'].forEach(k=>scope.delete(k));}
    return;
  }
  if(rhs!==null&&rhs!==undefined){scope.set('__rhs__',rhs);try{return assignIndex0(name,argStr,'__rhs__',sup);}finally{scope.delete('__rhs__');}}
  return assignIndex0(name,argStr,rhsStr,sup);
};
const inv0=inv,solveLin0=solveLin;
const embed=m=>{const a=cre(m),b=cim(m);return vcat0([hcat0([a,map(b,x=>0-x)]),hcat0([b,a])]);};
inv=function(a){
  if(!hasIm(a))return inv0(a);if(a.r!==a.c)throw Error('inv: square matrix expected');
  const n=a.r,e=inv0(embed(a)),X=[],Y=[];
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){X.push(e.d[i*2*n+j]);Y.push(e.d[(n+i)*2*n+j]);}
  return CX(n,n,X,Y);
};
solveLin=function(l,r){
  if(!hasIm(l)&&!hasIm(r))return solveLin0(l,r);
  if(isStr(l)||isStr(r)||l.r!==l.c||r.r!==l.r)throw Error('\\: inconsistent dimensions');
  const n=l.r,x=solveLin0(embed(l),vcat0([cre(r),cim(r)])),c=r.c,re=[],im=[];
  for(let i=0;i<n;i++)for(let j=0;j<c;j++){re.push(x.d[i*c+j]);im.push(x.d[(n+i)*c+j]);}
  return CX(n,c,re,im);
};
function cstr(re,im){
  const ai=Math.abs(im),ng=im<0,is=ai===1?'i':fmtNum(ai)+'i';
  if(re===0)return(ng?'- ':'')+is;
  return fmtNum(re)+(ng?' - ':' + ')+is;
}
const fmtBody0=fmtBody,dispStr0=dispStr;
fmtBody=function(m){
  if(!m.im)return fmtBody0(m);
  const mx=Math.max(nlAbsMax(m.d.filter(isFinite),0),nlAbsMax(m.im.filter(isFinite),0)),eps=m.d.length>1?mx*1e-14:0,cl=x=>(x!==0&&Math.abs(x)<eps)?0:x;
  const strs=m.d.map((re,k)=>cstr(cl(re),cl(m.im[k]))),w=NLMXMAX(strs.map(s=>s.length)),lines=[];
  for(let i=0;i<m.r;i++)lines.push('   '+strs.slice(i*m.c,i*m.c+m.c).map(s=>s.padStart(w)).join('   '));
  return lines.join('\n');
};
dispStr=function(v){if(v&&v.im)return isS(v)?' '+cstr(v.d[0],v.im[0]):fmtBody(v);return dispStr0(v);};
const varVal0=varVal;
varVal=function(v){if(v&&v.im){const f=(x,y)=>fmtPlain(x)+(y<0?'-':'+')+fmtPlain(Math.abs(y))+'i';return isS(v)?f(v.d[0],v.im[0]):'['+v.d.slice(0,3).map((x,k)=>f(x,v.im[k])).join(' ')+(v.d.length>3?' …':'')+']';}return varVal0(v);};
const serVal0=serVal,desVal0=desVal;
serVal=function(v){const r=serVal0(v);if(v&&v.im&&r&&typeof r==='object')r.im=v.im.map(encNum);return r;};
desVal=function(o){const r=desVal0(o);if(o&&o.im&&r)r.im=o.im.map(decNum);return r;};
CONSTS['%i']=()=>CX(1,1,[0],[1]);
/* elementary complex functions */
const csqrt=(a,b)=>{if(b===0&&a>=0)return[Math.sqrt(a),0];const r=Math.hypot(a,b);return[Math.sqrt((r+a)/2),(b<0?-1:1)*Math.sqrt((r-a)/2)];};
const cexp=(a,b)=>{const m=Math.exp(a);return[m*Math.cos(b),b===0?0:m*Math.sin(b)];};
const clog=(a,b)=>[Math.log(Math.hypot(a,b)),Math.atan2(b,a)];
const csin=(a,b)=>[Math.sin(a)*Math.cosh(b),Math.cos(a)*Math.sinh(b)], ccos=(a,b)=>[Math.cos(a)*Math.cosh(b),-Math.sin(a)*Math.sinh(b)];
const csinh=(a,b)=>[Math.sinh(a)*Math.cos(b),Math.cosh(a)*Math.sin(b)], ccosh=(a,b)=>[Math.cosh(a)*Math.cos(b),Math.sinh(a)*Math.sin(b)];
const cxmap=(v,g)=>{const ai=IM(v),re=[],im=[];v.d.forEach((x,k)=>{const z=g(x,ai[k]);re.push(z[0]);im.push(z[1]);});return CX(v.r,v.c,re,im);};
const cdef=(nm,g)=>a=>{if(!a[0]||isStr(a[0])||a[0].fn)throw Error(nm+': numeric argument expected');return cxmap(a[0],g);};
function cdet(m){
  const n=m.r,A=m.d.map((x,k)=>[x,m.im[k]]),h=z=>Math.hypot(z[0],z[1]);let d=[1,0];
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(h(A[r*n+c])>h(A[p*n+c]))p=r;
    if(!h(A[p*n+c]))return[0,0];
    if(p!==c){for(let k=0;k<n;k++){const t=A[c*n+k];A[c*n+k]=A[p*n+k];A[p*n+k]=t;}d=[-d[0],-d[1]];}
    d=cop.mul(d[0],d[1],A[c*n+c][0],A[c*n+c][1]);
    for(let r=c+1;r<n;r++){const f=cop.div(A[r*n+c][0],A[r*n+c][1],A[c*n+c][0],A[c*n+c][1]);for(let k=c;k<n;k++){const t=cop.mul(f[0],f[1],A[c*n+k][0],A[c*n+k][1]);A[r*n+k]=cop.sub(A[r*n+k][0],A[r*n+k][1],t[0],t[1]);}}
  }
  return d;
}
/* eigenvalues of a real matrix, complex pairs allowed (Hessenberg + double-shift QR) */
function qrQ(A){
  const n=A.length,R=A.map(r=>r.slice()),Q=A.map((_,i)=>A.map((__,j)=>i===j?1:0));
  for(let k=0;k<n-1;k++){
    let nx=0;for(let i=k;i<n;i++)nx+=R[i][k]*R[i][k];nx=Math.sqrt(nx);if(nx===0)continue;
    const v=new Array(n).fill(0);v[k]=R[k][k]-(R[k][k]>0?-nx:nx);for(let i=k+1;i<n;i++)v[i]=R[i][k];
    const vv=v.reduce((s,x)=>s+x*x,0);if(vv===0)continue;
    for(let j=0;j<n;j++){let d=0;for(let i=k;i<n;i++)d+=v[i]*R[i][j];d=2*d/vv;for(let i=k;i<n;i++)R[i][j]-=d*v[i];}
    for(let i=0;i<n;i++){let d=0;for(let j=k;j<n;j++)d+=Q[i][j]*v[j];d=2*d/vv;for(let j=k;j<n;j++)Q[i][j]-=d*v[j];}
  }
  return Q;
}
function eigC(rows){
  const n=rows.length,H=rows.map(r=>r.slice()),re=[],im=[];
  for(let m=1;m<n-1;m++){
    let x=0,i=m;for(let j=m;j<n;j++)if(Math.abs(H[j][m-1])>Math.abs(x)){x=H[j][m-1];i=j;}
    if(i!==m){for(let j=m-1;j<n;j++){const t=H[i][j];H[i][j]=H[m][j];H[m][j]=t;}for(let j=0;j<n;j++){const t=H[j][i];H[j][i]=H[j][m];H[j][m]=t;}}
    if(x!==0)for(let i2=m+1;i2<n;i2++){let y=H[i2][m-1];if(y!==0){y/=x;H[i2][m-1]=y;for(let j=m;j<n;j++)H[i2][j]-=y*H[m][j];for(let j=0;j<n;j++)H[j][m]+=y*H[j][i2];}}
  }
  for(let i=2;i<n;i++)for(let j=0;j<i-1;j++)H[i][j]=0;
  let hi=n-1,iter=0;
  while(hi>=0){
    if(hi===0){re.push(H[0][0]);im.push(0);break;}
    let l=hi;while(l>0){const s=Math.abs(H[l-1][l-1])+Math.abs(H[l][l]);if(Math.abs(H[l][l-1])<=1e-14*(s||1))break;l--;}
    if(l===hi){re.push(H[hi][hi]);im.push(0);hi--;iter=0;continue;}
    if(l===hi-1){
      const a=H[hi-1][hi-1],b=H[hi-1][hi],c=H[hi][hi-1],d=H[hi][hi],t=a+d,disc=t*t/4-(a*d-b*c);
      if(disc>=0){const s=Math.sqrt(disc);re.push(t/2+s,t/2-s);im.push(0,0);}else{const s=Math.sqrt(-disc);re.push(t/2,t/2);im.push(s,-s);}
      hi-=2;iter=0;continue;
    }
    if(++iter>300)throw Error('eig: the QR iteration did not converge');
    const w=hi-l+1,W=[];for(let i=0;i<w;i++)W.push(H[l+i].slice(l,hi+1));
    let t=W[w-2][w-2]+W[w-1][w-1],d=W[w-2][w-2]*W[w-1][w-1]-W[w-2][w-1]*W[w-1][w-2];
    if(iter%10===0){const e=Math.abs(W[w-1][w-2])+Math.abs(W[w-2][w-3]||0);t=1.5*e;d=e*e;}
    const Mx=W.map((r,i)=>r.map((_,j)=>{let s=0;for(let k=0;k<w;k++)s+=W[i][k]*W[k][j];return s-t*W[i][j]+(i===j?d:0);}));
    const Q=qrQ(Mx),T=W.map((r,i)=>r.map((_,j)=>{let s=0;for(let k=0;k<w;k++)s+=W[i][k]*Q[k][j];return s;}));
    for(let i=0;i<w;i++)for(let j=0;j<w;j++){let s=0;for(let k=0;k<w;k++)s+=Q[k][i]*T[k][j];H[l+i][l+j]=(i>j+1)?0:s;}
  }
  return{re:re,im:im};
}
const eig0=F.eig;
F.eig=a=>{
  if(hasIm(a[0]))throw Error('eig: complex matrices are not supported');
  try{return eig0(a);}catch(e){if(!/complex/i.test(e.message))throw e;const w=eigC(rowsOf(needSq(a[0],'eig')));return CX(w.re.length,1,w.re,w.im);}
};
F.roots=a=>{
  const p=a[0];if(!p||isStr(p)||p.fn)throw Error('roots: numeric vector expected');if(hasIm(p))throw Error('roots: complex coefficients are not supported');
  const c=p.d.slice();while(c.length&&c[0]===0)c.shift();let z=0;while(c.length&&c[c.length-1]===0){c.pop();z++;}
  const n=c.length-1;let re=[],im=[];
  if(n===1){re=[-c[1]/c[0]];im=[0];}
  else if(n>1){const A=Array.from({length:n},()=>new Array(n).fill(0));for(let j=0;j<n;j++)A[0][j]=-c[j+1]/c[0];for(let i=1;i<n;i++)A[i][i-1]=1;const w=eigC(A);re=w.re;im=w.im;}
  for(let k=0;k<z;k++){re.push(0);im.push(0);}
  if(!re.length)return M(0,0,[]);
  const ord=re.map((_,k)=>k).sort((x,y)=>Math.abs(re[x]-re[y])>1e-9*(1+Math.abs(re[x]))?re[x]-re[y]:im[x]-im[y]);
  return CX(re.length,1,ord.map(k=>re[k]),ord.map(k=>im[k]));
};
const sqrt0=F.sqrt,log0=F.log,needC=a=>a[0]&&!isStr(a[0])&&!a[0].fn&&a[0].d.some(x=>x<0);
F.sqrt=a=>needC(a)?cdef('sqrt',csqrt)(a):sqrt0(a);
F.log=a=>needC(a)?cdef('log',clog)(a):log0(a);
const fftArgs=x=>hasIm(x)?[cre(x),cim(x)]:null;
F.fft=a=>{const r=fftOf(fftArgs(a[0])||a,false,'fft');return CX(r[0].r,r[0].c,r[0].d,r[1].d);};
F.ifft=a=>{const r=fftOf(fftArgs(a[0])||a,true,'ifft'),sc=nlAbsMax(r[0].d, 1);return r[1].d.every(v=>Math.abs(v)<1e-12*sc)?r[0]:CX(r[0].r,r[0].c,r[0].d,r[1].d);};
const CF={
  real:a=>cre(a[0]), imag:a=>cim(a[0]), conj:a=>CX(a[0].r,a[0].c,a[0].d,IM(a[0]).map(x=>0-x)),
  abs:a=>M(a[0].r,a[0].c,a[0].d.map((x,k)=>Math.hypot(x,a[0].im[k]))),
  angle:a=>M(a[0].r,a[0].c,a[0].d.map((x,k)=>Math.atan2(a[0].im[k],x))),
  isreal:()=>BOOL(false),
  sqrt:cdef('sqrt',csqrt), exp:cdef('exp',cexp), log:cdef('log',clog), sin:cdef('sin',csin), cos:cdef('cos',ccos), sinh:cdef('sinh',csinh), cosh:cdef('cosh',ccosh),
  tan:a=>celem(cxmap(a[0],csin),cxmap(a[0],ccos),cop.div),
  prod:a=>{let r=[1,0];a[0].d.forEach((x,k)=>{r=cop.mul(r[0],r[1],x,a[0].im[k]);});return CX(1,1,[r[0]],[r[1]]);},
  norm:a=>{const x=a[0],f=a[1]&&isStr(a[1])?a[1].str:'2';if(x.r>1&&x.c>1&&f!=='fro')throw Error('norm: only vectors and the "fro" norm support complex values');return S(Math.sqrt(x.d.reduce((s,v,k)=>s+v*v+x.im[k]*x.im[k],0)));},
  det:a=>{if(a[0].r!==a[0].c)throw Error('det: square matrix expected');const d=cdet(a[0]);return CX(1,1,[d[0]],[d[1]]);},
  inv:a=>inv(a[0]),
  polyval:a=>{const p=a[0],x=a[1];if(!x)throw Error('polyval: polyval(p, x)');const pi=IM(p),xi=IM(x),re=[],im=[];x.d.forEach((xr,k)=>{let r=[0,0];p.d.forEach((pr,j)=>{const t=cop.mul(r[0],r[1],xr,xi[k]);r=[t[0]+pr,t[1]+pi[j]];});re.push(r[0]);im.push(r[1]);});return CX(x.r,x.c,re,im);},
  isequal:a=>BOOL(a.every(x=>x&&!isStr(x)&&!x.fn&&x.r===a[0].r&&x.c===a[0].c&&x.d.every((v,k)=>v===a[0].d[k]&&IM(x)[k]===IM(a[0])[k]))),
  string:a=>STR(a[0].d.map((x,k)=>{const y=a[0].im[k],t=Math.abs(y)===1?'%i':fmtPlain(Math.abs(y))+'*%i';return x===0?(y<0?'-':'')+t:fmtPlain(x)+(y<0?'-':'+')+t;}).join(' '))
};
CF.arg=CF.angle;
const CPASS=new Set(['size','length','numel','isempty','ndims','isvector','isscalar','isrow','iscolumn','ismatrix','disp','typeof','type','class','isa','fft','ifft','roots','eig','iff','iscomplex','who','exists','isdef','zeros','ones','rand','eye','error','warning','sqrt','log']);
const CLIFT=new Set(['sum','cumsum','mean','trace','diag','triu','tril','reshape','repmat','matrix','flipud','fliplr','rot90','circshift','round','fix','floor','ceil','squeeze']);
function guardF(){
  Object.keys(F).forEach(n=>{
    const old=F[n];if(typeof old!=='function'||old.__w)return;
    const w=function(a){
      if(window.nlTime&&nlTime.used&&a.some(x=>x&&x.tm))return nlTime.call(n,old,a);
      if(a.length&&a.some(isPl)){if(PF[n])return PF[n](a);if(!CPASS.has(n))throw Error(n+': polynomial arguments are not supported');return old(a);}
      if(a.length&&a.some(hasIm)){
        if(CF[n])return CF[n](a);
        if(CLIFT.has(n)){const p=old(a.map(x=>hasIm(x)?cre(x):x)),q=old(a.map(x=>hasIm(x)?cim(x):x));return CX(p.r,p.c,p.d,q.d);}
        if(!CPASS.has(n))throw Error(n+': complex arguments are not supported');
      }
      return old(a);
    };
    w.__w=1;F[n]=w;
  });
  Object.keys(FM).forEach(n=>{
    const old=FM[n];if(typeof old!=='function'||old.__w)return;
    const w=function(a,k){if(window.nlTime&&nlTime.used&&Array.isArray(a)&&a.some(x=>x&&x.tm))return nlTime.call(n,old,a,k);if(n!=='fft'&&n!=='ifft'&&n!=='pdiv'&&!/^size/.test(n)&&Array.isArray(a)&&a.some(x=>hasIm(x)||isPl(x)))throw Error(n+': complex arguments are not supported');return old(a,k);};
    w.__w=1;FM[n]=w;
  });
}
Object.assign(F,{
  complex:a=>{if(a.length<2)throw Error('complex: complex(re, im)');const x=celem(a[0],a[1],(p,q,r,s)=>[p,r]);return x;},
  isreal:a=>BOOL(!hasIm(a[0])),
  iscomplex:a=>BOOL(hasIm(a[0]))
});
addHelp(`cat:Complex numbers
%i|%i|The imaginary unit. Complex values are written a + b*%i.|z = 3 + 4*%i
complex|complex(re, im)|Build a complex number or matrix from real and imaginary parts.|complex(1, 2)
real|real(z)|Real part of z.|real(3+4*%i)
imag|imag(z)|Imaginary part of z.|imag(3+4*%i)
conj|conj(z)|Complex conjugate.|conj(3+4*%i)
abs|abs(z)|Modulus of a complex number (absolute value for real input).|abs(3+4*%i)
angle/arg|angle(z)|Argument (phase) of z in radians.|angle(%i)
iscomplex|iscomplex(z)|True when z has a non-zero imaginary part.|iscomplex(1+%i)
`);
addDemo('demo_complex.sce',String.raw`// Step 59: complex numbers
z = 3 + 4*%i
disp(abs(z), angle(z), conj(z))
w = (1 + %i)^2                    // 2i
disp(exp(%i*%pi))                 // Euler: -1
disp(sqrt(-4))                    // 2i
p = roots([1 2 5])                // -1 +/- 2i
disp(polyval([1 2 5], p))         // ~0
A = [0 1; -1 0];
disp(eig(A))                      // +/- i
B = [1+%i 2; 3 4-%i];
disp(B * B'), disp(det(B)), disp(inv(B))
x = [1 2 3 4];
X = fft(x)                        // complex spectrum
disp(abs(X))
disp(real(ifft(X)))
v = [1 2 3]; v(2) = 5*%i; disp(v)
`);
addNews('Step 59 – Complex numbers','%i, complex arithmetic, matrices, display like Scilab, abs/real/imag/conj/angle, exp/log/sqrt/sin/cos, complex roots and eigenvalues, det/inv/solve, true complex fft. See demo_complex.sce.');


