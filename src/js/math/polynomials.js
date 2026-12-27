/* ---- Step 60: polynomials and rational functions ---- */
const isPl=v=>!!(v&&v.pl);
const pTrim=c=>{c=c.slice();while(c.length>1&&c[c.length-1]===0)c.pop();return c.length?c:[0];};
const pAdd=(a,b)=>pTrim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+(b[i]||0)));
const pNeg=a=>a.map(x=>0-x);
const pMul=(a,b)=>{const r=new Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>{r[i+j]+=x*y;}));return pTrim(r);};
const pIsZero=a=>a.every(x=>x===0);
function pDiv(n,d){
  d=pTrim(d);if(pIsZero(d))throw Error('polynomial division by zero');
  n=n.slice();const k0=n.length-d.length;if(k0<0)return[pTrim(n),[0]];
  const q=new Array(k0+1).fill(0),dl=d[d.length-1];
  for(let k=k0;k>=0;k--){const c=n[k+d.length-1]/dl;q[k]=c;for(let j=0;j<d.length;j++)n[k+j]-=c*d[j];}
  const sc=Math.max(1,...n.map(Math.abs));
  return[pTrim(n.slice(0,Math.max(d.length-1,1)).map(x=>Math.abs(x)<1e-13*sc?0:x)),pTrim(q)];
}
function pGcd(a,b){
  const tol=x=>pTrim(x.map(v=>Math.abs(v)<1e-10*Math.max(1,...x.map(Math.abs))?0:v));
  a=tol(a);b=tol(b);if(a.concat(b).some(x=>x!==x||!isFinite(x)))throw Error('gcd: finite polynomial coefficients expected');
  while(!pIsZero(b)){const r=tol(pDiv(a,b)[0]);a=b;b=r;}
  const l=a[a.length-1];return a.map(x=>x/l);
}
function PLV(n,d,v){
  n=pTrim(n);d=pTrim(d);
  if(pIsZero(d))throw Error('division by zero polynomial');
  if(d.length===1){n=n.map(x=>x/d[0]);d=[1];}
  if(pIsZero(n))d=[1];
  return{pl:n,dn:d,v:v||'s',r:1,c:1,d:[NaN]};
}
function toRat(x){
  if(isPl(x))return{n:x.pl,d:x.dn,v:x.v};
  if(x&&!isStr(x)&&!x.fn&&isS(x)&&!x.im&&!x.b||x&&x.b&&isS(x))return{n:[x.d[0]],d:[1],v:null};
  throw Error('polynomial operations support real scalars and polynomials only');
}
function plOp(op,a,b){
  const x=toRat(a),y=toRat(b);
  if(x.v&&y.v&&x.v!==y.v)throw Error('Incompatible variables: '+x.v+' and '+y.v);
  const v=x.v||y.v,same=x.d.length===y.d.length&&x.d.every((q,i)=>q===y.d[i]);
  if(op==='add'||op==='sub'){const s=op==='add'?1:-1;return same?PLV(pAdd(x.n,y.n.map(q=>s*q)),x.d,v):PLV(pAdd(pMul(x.n,y.d),pMul(y.n,x.d).map(q=>s*q)),pMul(x.d,y.d),v);}
  if(op==='mul')return PLV(pMul(x.n,y.n),pMul(x.d,y.d),v);
  if(op==='div')return PLV(pMul(x.n,y.d),pMul(x.d,y.n),v);
  throw Error('operation not defined for polynomials');
}
const plNeg=p=>PLV(pNeg(p.pl),p.dn,p.v);
function plPow(a,n){
  if(!Number.isInteger(n))throw Error('polynomial exponent must be an integer');
  let r=PLV([1],[1],a.v),b=n<0?PLV(a.dn,a.pl,a.v):a;
  for(let k=0;k<Math.abs(n);k++)r=plOp('mul',r,b);
  return r;
}
function plLines(c,v){
  let txt='',ex='',first=true;
  for(let k=0;k<c.length;k++){
    const x=c[k];if(x===0&&c.length>1)continue;
    const sg=x<0,mg=Math.abs(x);let part=(k>0&&mg===1)?'':fmtPlain(mg);if(k>0)part+=v;
    txt+=(first?(sg?'-':''):(sg?' - ':' + '))+part;
    if(k>=2){const e=String(k);ex=ex.padEnd(txt.length,' ')+e;txt+=' '.repeat(e.length);}
    first=false;
  }
  return{txt:txt.replace(/\s+$/,''),ex:ex};
}
function plStr(p){
  const n=plLines(p.pl,p.v);
  if(p.dn.length===1)return(n.ex.trim()?'   '+n.ex+'\n':'')+'   '+n.txt;
  const d=plLines(p.dn,p.v),w=Math.max(n.txt.length,d.txt.length),cen=s=>' '.repeat(Math.floor((w-s.txt.length)/2));
  const L=[];const ne=n.ex.trim()?'   '+cen(n)+n.ex:null,de=d.ex.trim()?'   '+cen(d)+d.ex:null;
  if(ne)L.push(ne);L.push('   '+cen(n)+n.txt);L.push('   '+'-'.repeat(w));if(de)L.push(de);L.push('   '+cen(d)+d.txt);
  return L.join('\n');
}
function plFlat(p){
  const f=(c,v)=>c.map((x,k)=>x===0&&c.length>1?'':(k?(x<0?'-':'+'):(x<0?'-':''))+((Math.abs(x)===1&&k>0)?'':fmtPlain(Math.abs(x))+(k>0?'*':''))+(k>0?v+(k>1?'^'+k:''):'')).filter(Boolean).join('').replace(/^\+/,'');
  const n=f(p.pl,p.v);return p.dn.length===1?n:'('+n+')/('+f(p.dn,p.v)+')';
}
const elem60=elem,matmul60=matmul,power60=power,compare60=compare,tr60=transpose,hcat60=hcat,vcat60=vcat,indexM60=indexM;
elem=function(a,b,f){
  if(isPl(a)||isPl(b)){
    if(f===Math.pow){if(isPl(a)&&isS(b)&&!isPl(b))return plPow(a,b.d[0]);throw Error('polynomial exponent must be a real integer');}
    const o=f(6,2),op=o===8?'add':o===4?'sub':o===12?'mul':o===3?'div':null;if(!op)throw Error('operation not defined for polynomials');
    return plOp(op,a,b);
  }
  return elem60(a,b,f);
};
matmul=function(a,b){if(isPl(a)||isPl(b)){if((isPl(a)?false:!isS(a))||(isPl(b)?false:!isS(b)))throw Error('polynomial matrices are not supported');return plOp('mul',a,b);}return matmul60(a,b);};
power=function(a,b){if(isPl(a)||isPl(b)){if(isPl(a)&&isS(b)&&!isPl(b))return plPow(a,b.d[0]);throw Error('polynomial exponent must be a real integer');}return power60(a,b);};
compare=function(op,l,r){
  if(isPl(l)||isPl(r)){if(op!=='=='&&op!=='~='&&op!=='<>')throw Error('comparison '+op+' is not defined for polynomials');
    const x=toRat(l),y=toRat(r),e=x.n.length===y.n.length&&x.d.length===y.d.length&&x.n.every((q,i)=>q===y.n[i])&&x.d.every((q,i)=>q===y.d[i]);return BOOL((op==='==')===e);}
  return compare60(op,l,r);
};
transpose=function(a){return isPl(a)?a:tr60(a);};
hcat=function(l){if(l.some(isPl))throw Error('polynomial matrices are not supported');return hcat60(l);};
vcat=function(l){if(l.some(isPl))throw Error('polynomial matrices are not supported');return vcat60(l);};
indexM=function(m,args){if(isPl(m))throw Error('indexing polynomials is not supported; use coeff(p, k) or horner(p, x)');return indexM60(m,args);};
const fmtBody60=fmtBody,dispStr60=dispStr,varVal60=varVal,varType60=varType;
fmtBody=function(m){return isPl(m)?plStr(m):fmtBody60(m);};
dispStr=function(v){return isPl(v)?plStr(v):dispStr60(v);};
varVal=function(v){return isPl(v)?plFlat(v):varVal60(v);};
varType=function(v){return isPl(v)?(v.dn.length===1?'polynomial':'rational'):varType60(v);};
CONSTS['%s']=()=>PLV([0,1],[1],'s');CONSTS['%z']=()=>PLV([0,1],[1],'z');
const cEval=(p,x)=>{const xi=IM(x),re=[],im=[];x.d.forEach((xr,k)=>{let r=[0,0];for(let j=p.length-1;j>=0;j--){const t=cop.mul(r[0],r[1],xr,xi[k]);r=[t[0]+p[j],t[1]];}re.push(r[0]);im.push(r[1]);});return{re:re,im:im};};
function plHorner(p,x){
  if(!x||isStr(x)||x.fn||isPl(x))throw Error('horner: numeric values expected');
  const a=cEval(p.pl,x);if(p.dn.length===1)return CX(x.r,x.c,a.re,a.im);
  const b=cEval(p.dn,x),re=[],im=[];a.re.forEach((_,k)=>{const z=cop.div(a.re[k],a.im[k],b.re[k],b.im[k]);re.push(z[0]);im.push(z[1]);});
  return CX(x.r,x.c,re,im);
}
const asVec=c=>M(1,c.length,c.slice());
const needPoly=(p,nm)=>{if(!isPl(p))throw Error(nm+': a polynomial is expected');return p;};
const poly0=F.poly;
const PF={
  typeof:a=>STR(isPl(a[0])?(a[0].dn.length===1?'polynomial':'rational'):'constant'),
  string:a=>STR(plFlat(a[0])),
  roots:a=>{const p=needPoly(a[0],'roots');return F.roots([asVec(p.pl.slice().reverse())]);},
  coeff:a=>{const p=needPoly(a[0],'coeff');if(p.dn.length>1)throw Error('coeff: use numer(r) and denom(r) for rational functions');if(a[1]){const k=num(a[1],'coeff');return S(p.pl[k]||0);}return asVec(p.pl);},
  degree:a=>{const p=needPoly(a[0],'degree');if(p.dn.length>1)throw Error('degree: not defined for rational functions');return S(p.pl.length-1);},
  horner:a=>plHorner(a[0],a[1]),
  varn:a=>STR(needPoly(a[0],'varn').v),
  numer:a=>PLV(needPoly(a[0],'numer').pl,[1],a[0].v),
  denom:a=>PLV(needPoly(a[0],'denom').dn,[1],a[0].v),
  derivat:a=>{const p=needPoly(a[0],'derivat'),d=c=>pTrim(c.slice(1).map((x,k)=>x*(k+1)));if(p.dn.length===1)return PLV(d(p.pl),[1],p.v);const n=pAdd(pMul(d(p.pl),p.dn),pNeg(pMul(p.pl,d(p.dn))));return PLV(n,pMul(p.dn,p.dn),p.v);},
  clean:a=>{const p=needPoly(a[0],'clean'),tol=a[1]?num(a[1],'clean'):1e-10,f=c=>{const m=NLMXMAX(c.map(Math.abs));return c.map(x=>Math.abs(x)<=tol*Math.max(1,m)?0:x);};return PLV(f(p.pl),f(p.dn),p.v);},
  simp:a=>{const p=needPoly(a[0],'simp');if(p.dn.length===1)return p;const g=pGcd(p.pl,p.dn);return PLV(pDiv(p.pl,g)[1],pDiv(p.dn,g)[1],p.v);},
  isreal:()=>BOOL(true), iscomplex:()=>BOOL(false)
};
['horner','coeff','degree','varn','numer','denom','derivat','clean','simp'].forEach(n=>{const o=PF[n];F[n]=a=>{if(!isPl(a[0])&&n!=='horner')throw Error(n+': a polynomial is expected');return o(a);};});
F.horner=a=>{if(a.length<2)throw Error('horner: horner(p, x)');if(!isPl(a[0])){if(isPl(a[1]))throw Error('horner: horner(p, x) with a polynomial first');return F.polyval([a[0],a[1]]);}return plHorner(a[0],a[1]);};
F.poly=a=>{
  if(a.length>=2&&isStr(a[1])){
    const v=a[1].str,flag=a[2]&&isStr(a[2])?a[2].str[0]:'r';
    if(!a[0]||isStr(a[0])||a[0].fn||hasIm(a[0]))throw Error('poly: real numeric argument expected');
    const co=flag==='c'?a[0].d.slice():poly0([a[0]]).d.slice().reverse();
    return PLV(co,[1],v);
  }
  return poly0(a);
};
FM.pdiv=a=>{if(a.length<2)throw Error('[r, q] = pdiv(p1, p2)');const x=toRat(a[0]),y=toRat(a[1]);if(x.d.length>1||y.d.length>1)throw Error('pdiv: polynomials expected');const v=x.v||y.v,r=pDiv(x.n,y.n);return[PLV(r[0],[1],v),PLV(r[1],[1],v)];};
F.pdiv=a=>FM.pdiv(a)[1];
F.isrational=a=>BOOL(isPl(a[0])&&a[0].dn.length>1);
F.ispolynomial=a=>BOOL(isPl(a[0])&&a[0].dn.length===1);
addHelp(`cat:Polynomials (type)
%s/%z|%s, %z|Predefined polynomial variables. Combine them with + - * / ^ to build polynomials and rational functions.|p = %s^2 + 3*%s + 2
poly|poly(a, "x") / poly(a, "x", "coeff")|With a variable name: polynomial with the given roots (or coefficients, ascending, with "coeff"). Without it: coefficient vector.|p = poly([1 2], "s")
roots|roots(p)|Roots of a polynomial (also accepts a coefficient vector).|roots(%s^2 + 1)
coeff|coeff(p) / coeff(p, k)|Coefficients in ascending order.|coeff(1 + 2*%s + 3*%s^2)
degree|degree(p)|Degree of a polynomial.|degree(%s^3 + 1)
horner|horner(p, x)|Evaluate a polynomial or rational function at x (scalar or matrix, real or complex).|horner(%s^2 + 1, 3)
derivat|derivat(p)|Derivative of a polynomial or rational function.|derivat(%s^3)
numer/denom|numer(r), denom(r)|Numerator and denominator of a rational function.|r = %s/(%s+1); numer(r)
simp|simp(r)|Cancel common factors of a rational function.|simp((%s^2-1)/(%s-1))
clean|clean(p, tol)|Remove coefficients smaller than tol.|clean(1e-14*%s + 1)
pdiv|[r, q] = pdiv(p1, p2)|Polynomial long division: p1 = q*p2 + r.|[r, q] = pdiv(%s^3 + 1, %s + 1)
varn|varn(p)|Name of the polynomial variable.|varn(%z + 1)
`);
addDemo('demo_polynomials.sce',String.raw`// Step 60: polynomials and rational functions
s = %s;
p = s^2 + 3*s + 2
q = (s + 1) * (s - 4)
disp(roots(p)')
disp(horner(p, 2))
disp(coeff(q))
dp = derivat(p)
[r, k] = pdiv(s^3 + 1, s + 1)
r1 = (s^2 - 1) / (s - 1)
r2 = simp(r1)
H = 1 / (s^2 + 2*s + 5)
disp(roots(denom(H)))
disp(horner(H, 1 + %i))
t = poly([1 2 3], "x")
disp(typeof(p), typeof(H))
`);
addNews('Step 60 – Polynomials','Polynomial and rational types: %s and %z, + - * / ^, Scilab-style display, roots, coeff, degree, horner, derivat, numer/denom, simp, pdiv, clean, poly(a,"x"). See demo_polynomials.sce.');

