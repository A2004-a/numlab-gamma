/* ===== Step 96 (plan step 4/20): special functions – besselj/y/i/k, legendre, psi, expint, beta, erfcx ===== */
(function(){
const simpson=(f,a,b,n)=>{if(n%2)n++;const h=(b-a)/n;let s=f(a)+f(b);for(let i=1;i<n;i++)s+=f(a+i*h)*(i%2?4:2);return s*h/3;};
const trap=(f,n)=>{let s=0;for(let i=0;i<n;i++)s+=f(2*Math.PI*i/n);return s/n;};
const tailT=(x,nu)=>{let T=1;while(x*Math.sinh(T)-Math.abs(nu)*T<45&&T<60)T+=0.5;return T;};
const NI=x=>Math.max(400,Math.ceil(4*Math.abs(x))+200);
const J=(nu,x)=>{
  if(x===0)return nu===0?1:(nu>0?0:(Number.isInteger(nu)?0:Infinity));
  if(x<0){if(Number.isInteger(nu))return (nu%2?-1:1)*J(nu,-x);return NaN;}
  if(Number.isInteger(nu))return trap(t=>Math.cos(nu*t-x*Math.sin(t)),NI(x)+Math.abs(nu)*4);
  const a=simpson(t=>Math.cos(nu*t-x*Math.sin(t)),0,Math.PI,NI(x)*2)/Math.PI;
  const T=tailT(x,nu),b=simpson(t=>Math.exp(-x*Math.sinh(t)-nu*t),0,T,4000)*Math.sin(nu*Math.PI)/Math.PI;
  return a-b;};
const Y=(nu,x)=>{
  if(x<=0)return x===0?-Infinity:NaN;
  const a=simpson(t=>Math.sin(x*Math.sin(t)-nu*t),0,Math.PI,NI(x)*2)/Math.PI;
  const T=tailT(x,nu),c=Math.cos(nu*Math.PI);
  const b=simpson(t=>(Math.exp(nu*t)+Math.exp(-nu*t)*c)*Math.exp(-x*Math.sinh(t)),0,T,6000)/Math.PI;
  return a-b;};
const I=(nu,x)=>{
  if(x===0)return nu===0?1:0;
  if(x<0){if(Number.isInteger(nu))return (nu%2?-1:1)*I(nu,-x);return NaN;}
  const a=simpson(t=>Math.exp(x*Math.cos(t))*Math.cos(nu*t),0,Math.PI,NI(x)*2)/Math.PI;
  if(Number.isInteger(nu))return a;
  const b=simpson(t=>Math.exp(-x*Math.cosh(t)-nu*t),0,Math.max(3,tailT(x,0)),4000)*Math.sin(nu*Math.PI)/Math.PI;
  return a-b;};
const K=(nu,x)=>{
  if(x<=0)return x===0?Infinity:NaN;
  let T=1;while(x*Math.cosh(T)-Math.abs(nu)*T<45&&T<60)T+=0.5;
  return simpson(t=>Math.exp(-x*Math.cosh(t))*Math.cosh(nu*t),0,T,6000);};
const bes=(nm,f)=>a=>{
  if(a.length<2||isStr(a[0])||isStr(a[1]))throw Error(nm+': '+nm+'(nu, x) expected');
  const nu=a[0],x=a[1];
  if(isS(nu))return map(x,v=>f(nu.d[0],v));
  if(isS(x))return map(nu,v=>f(v,x.d[0]));
  if(nu.r!==x.r||nu.c!==x.c)throw Error(nm+': inconsistent dimensions');
  return M(x.r,x.c,x.d.map((v,i)=>f(nu.d[i],v)));};
F.besselj=bes('besselj',J);F.bessely=bes('bessely',Y);F.besseli=bes('besseli',I);F.besselk=bes('besselk',K);
// digamma
const psi1=x=>{
  if(x<=0&&Number.isInteger(x))return NaN;
  if(x<0)return psi1(1-x)-Math.PI/Math.tan(Math.PI*x);
  let r=0;while(x<10){r-=1/x;x+=1;}
  const f=1/(x*x);
  return r+Math.log(x)-0.5/x-f*(1/12-f*(1/120-f*(1/252-f*(1/240-f*(1/132-f*(691/32760-f/12))))));};
F.psi=a=>{if(a.length>1&&!isStr(a[0])&&!isStr(a[1])&&isS(a[0])&&a[0].d[0]>0){ // psi(k,x): polygamma by differencing is inexact; support k=0 and 1
    const k=a[0].d[0];if(k===1)return map(a[1],x=>{let r=0;while(x<10){r+=1/(x*x);x+=1;}const f=1/(x*x);return r+1/x+f/2+f/x*(1/6-f*(1/30-f*(1/42-f/30)));});
    throw Error('psi: only psi(x) and psi(1,x) are available');}
  if(!a.length||isStr(a[0]))throw Error('psi: numeric argument expected');return map(a[0],psi1);};
// exponential integral E1
const E1=x=>{
  if(x<0)return NaN;if(x===0)return Infinity;
  if(x<=1){let s=-0.5772156649015329-Math.log(x),t=1;for(let k=1;k<60;k++){t*=-x/k;s-=t/k;if(Math.abs(t/k)<1e-17)break;}return s;}
  let b=x+1,c=1e300,d=1/b,h=d;
  for(let i=1;i<300;i++){const an=-i*i;b+=2;d=1/(an*d+b);c=b+an/c;const del=c*d;h*=del;if(Math.abs(del-1)<1e-16)break;}
  return h*Math.exp(-x);};
F.expint=a=>{if(!a.length||isStr(a[0]))throw Error('expint: numeric argument expected');return map(a[0],E1);};
F.beta=a=>{if(a.length<2)throw Error('beta: beta(a, b) expected');
  return elem(a[0],a[1],(p,q)=>Math.exp(gammalnN(p)+gammalnN(q)-gammalnN(p+q)));};
F.erfcx=a=>{if(!a.length||isStr(a[0]))throw Error('erfcx: numeric argument expected');
  return map(a[0],x=>{if(x<20)return Math.exp(x*x)*erfcN(x);let s=1,t=1;const y=1/(2*x*x);for(let k=1;k<8;k++){t*=-(2*k-1)*y;s+=t;}return s/(x*Math.sqrt(Math.PI));});};
// associated Legendre functions P_n^m(x), m=0..n  (Condon-Shortley phase, as in Matlab)
F.legendre=a=>{
  /* Scilab: legendre(n, m, x [, "norm"]), one row per degree or order; legendre(n, x) gives all the orders */
  if(a.length>2&&!isStr(a[2])){const ns=a[0].d,ms=a[1].d,X=a[2],nr=a[3]&&isStr(a[3])&&/^n/.test(a[3].str);
    if(ns.length>1&&ms.length>1)throw Error('legendre: Wrong values for input arguments: n and m cannot both be vectors.');if(ns.some(n=>!Number.isInteger(n)||n<0)||ms.some(m=>!Number.isInteger(m)||m<0))throw Error('legendre: n and m must be non-negative integers');
    const o=[];ns.forEach(n=>ms.forEach(m=>{if(m>n){X.d.forEach(()=>o.push(0));return;}const P=F.legendre([S(n),M(1,X.d.length,X.d.slice())]);let c=1;if(nr){let q=1;for(let k=n-m+1;k<=n+m;k++)q*=k;c=(m%2?-1:1)*Math.sqrt((n+0.5)/q);}for(let k=0;k<X.d.length;k++)o.push(c*P.d[m*P.c+k]);}));
    return M(ns.length*ms.length,X.d.length,o);}
  if(a.length<2)throw Error('legendre: legendre(n, x) expected');
  const n=a[0].d[0],x=a[1].d;if(!Number.isInteger(n)||n<0)throw Error('legendre: n must be a non-negative integer');
  const rows=[];for(let m=0;m<=n;m++)rows.push(x.map(xv=>{
    if(Math.abs(xv)>1)return NaN;
    let pmm=1;if(m>0){const s=Math.sqrt((1-xv)*(1+xv));let f=1;for(let i=1;i<=m;i++){pmm*=-f*s;f+=2;}}
    if(n===m)return pmm;let pm1=xv*(2*m+1)*pmm;if(n===m+1)return pm1;
    let pl=0;for(let l=m+2;l<=n;l++){pl=(xv*(2*l-1)*pm1-(l+m-1)*pmm)/(l-m);pmm=pm1;pm1=pl;}return pl;}));
  const d=[];rows.forEach(r=>r.forEach(v=>d.push(v)));return M(n+1,x.length,d);};
['besselj','bessely','besseli','besselk','psi','expint','beta','erfcx','legendre'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Special functions (step 96)
besselj|besselj(nu,x)|Bessel function of the first kind J_nu(x), real order.|besselj(0,1)
bessely|bessely(nu,x)|Bessel function of the second kind Y_nu(x), x>0.|bessely(0,1)
besseli|besseli(nu,x)|Modified Bessel function of the first kind I_nu(x).|besseli(0,1)
besselk|besselk(nu,x)|Modified Bessel function of the second kind K_nu(x), x>0.|besselk(0,1)
psi|psi(x)|Digamma function. psi(1,x) is the trigamma function.|psi(1)
expint|expint(x)|Exponential integral E1(x), x>=0.|expint(1)
beta|beta(a,b)|Beta function.|beta(2,3)
erfcx|erfcx(x)|Scaled complementary error function exp(x^2)*erfc(x).|erfcx(2)
legendre|legendre(n,x)|Associated Legendre functions P_n^m(x) for m=0..n; returns (n+1)-by-length(x).|legendre(2,0.5)
`);
[['disp(abs(besselj(0,1)-0.7651976866)<1e-8)','T'],['disp(abs(besselj(1,2)-0.5767248078)<1e-8)','T'],
 ['disp(abs(besselj(0,30)-(-0.0863679835))<1e-7)','T'],['disp(abs(besselj(0.5,2)-0.5130161365)<1e-7)','T'],
 ['disp(abs(bessely(0,1)-0.0882569642)<1e-7)','T'],['disp(abs(bessely(1,3)-0.3246744248)<1e-7)','T'],
 ['disp(abs(besseli(0,1)-1.2660658778)<1e-8)','T'],['disp(abs(besseli(1,2)-1.5906368546)<1e-8)','T'],
 ['disp(abs(besselk(0,1)-0.4210244382)<1e-7)','T'],['disp(abs(besselk(1,2)-0.1398658818)<1e-7)','T'],
 ['disp(abs(psi(1)+0.5772156649)<1e-8)','T'],['disp(abs(psi(0.5)+1.9635100260)<1e-8)','T'],
 ['disp(abs(psi(1,1)-1.6449340668)<1e-7)','T'],['disp(abs(expint(1)-0.2193839344)<1e-9)','T'],
 ['disp(abs(expint(3)-0.0130483810)<1e-9)','T'],['disp(abs(beta(2,3)-1/12)<1e-12)','T'],
 ['disp(abs(erfcx(1)-0.4275835762)<1e-8)','T'],
 ['p=legendre(2,0.5); disp(abs(p(1)+0.125)<1e-12 & abs(p(2)+1.2990381057)<1e-9 & abs(p(3)-2.25)<1e-12)','T'],
 ['b=besselj(0,[0 1 2]); disp(size(b))','3']].forEach(r=>nlTest('special96',r[0],r[1]));
addNews('Step 96 – Special functions','besselj, bessely, besseli, besselk (real order), psi / trigamma, expint, beta, erfcx and associated Legendre functions legendre(n,x).');

