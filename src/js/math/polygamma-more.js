/* ===== Step 151 (plan step 3/20): more math – psi(k,x) polygamma of any order, sinint, cosint, signum, ldexp, modf, logm for non-diagonalizable matrices, chebyshevt/hermiteh/laguerre ===== */
try{(function(){
const mapM=(m,f)=>({r:m.r,c:m.c,d:m.d.map(f)});
const FACT=n=>{let r=1;for(let i=2;i<=n;i++)r*=i;return r;};
const B2=[1/6,-1/30,1/42,-1/30,5/66,-691/2730,7/6,-3617/510,43867/798,-174611/330];
function polyg(n,x){
  if(Number.isNaN(x))return NaN;
  if(x<=0&&Number.isInteger(x))return Infinity;
  if(x<0.5){ /* reflection is only simple for n<=1; use upward recurrence instead */ }
  let acc=0;
  while(x<25){acc+=Math.pow(-1,n+1)*FACT(n)/Math.pow(x,n+1);x+=1;}
  let t=FACT(n-1)/Math.pow(x,n)+FACT(n)/(2*Math.pow(x,n+1));
  for(let k=1;k<=B2.length;k++)t+=B2[k-1]*FACT(2*k+n-1)/(FACT(2*k)*Math.pow(x,2*k+n));
  return acc+Math.pow(-1,n+1)*t;
}
const oPsi=F.psi;
F.psi=a=>{
  if(a.length===2&&!isStr(a[0])&&!isStr(a[1])&&a[0].d.length===1){
    const n=a[0].d[0];
    if(!Number.isInteger(n)||n<0)throw Error('psi: Wrong value for input argument #1: nonnegative integer expected.');
    if(n===0)return oPsi([a[1]]);
    return mapM(a[1],x=>polyg(n,x));
  }
  return oPsi(a);
};
F.polygamma=a=>F.psi(a.length===2?a:[S(0),a[0]]);
/* sine and cosine integrals by composite Gauss-Legendre quadrature */
const GX=[0.0950125098376374,0.2816035507792589,0.4580167776572274,0.6178762444026438,0.755404408355003,0.8656312023878318,0.9445750230732326,0.9894009349916499];
const GW=[0.1894506104550685,0.1826034150449236,0.1691565193950025,0.1495959888165767,0.1246289712555339,0.0951585116824928,0.0622535239386479,0.0271524594117541];
function gl(f,a,b){const m=(a+b)/2,h=(b-a)/2;let s=0;for(let i=0;i<8;i++){s+=GW[i]*(f(m+h*GX[i])+f(m-h*GX[i]));}return s*h;}
function comp(f,a,b){const n=Math.max(1,Math.ceil(Math.abs(b-a)/2));let s=0;for(let i=0;i<n;i++)s+=gl(f,a+(b-a)*i/n,a+(b-a)*(i+1)/n);return s;}
const sinc0=t=>Math.abs(t)<1e-8?1-t*t/6:Math.sin(t)/t;
const cosm=t=>Math.abs(t)<1e-4?-t/2+t*t*t/24:(Math.cos(t)-1)/t;
const Si=x=>{if(x===Infinity)return Math.PI/2;if(x===-Infinity)return -Math.PI/2;if(x<0)return -Si(-x);return x>1e4?Math.PI/2-Math.cos(x)/x*(1-2/(x*x))-Math.sin(x)/(x*x):comp(sinc0,0,x);};
const Ci=x=>{if(x===Infinity)return 0;if(Number.isNaN(x)||x<0)return NaN;if(x===0)return -Infinity;if(x>1e4)return Math.sin(x)/x*(1-2/(x*x))-Math.cos(x)/(x*x);return 0.5772156649015329+Math.log(x)+comp(cosm,0,x);};
F.sinint=a=>mapM(a[0],Si);
F.cosint=a=>mapM(a[0],Ci);
F.ldexp=a=>{const m=a[0],e=a[1];const n=Math.max(m.d.length,e.d.length);const d=[];for(let i=0;i<n;i++)d.push(m.d[m.d.length===1?0:i]*Math.pow(2,e.d[e.d.length===1?0:i]));return {r:m.d.length>=e.d.length?m.r:e.r,c:m.d.length>=e.d.length?m.c:e.c,d};};
F.modf=a=>{const x=a[0];return [mapM(x,v=>Math.abs(v)-Math.floor(Math.abs(v))).d.map((f,i)=>x.d[i]<0?-f:f),mapM(x,v=>Math.trunc(v)).d].length?{r:x.r,c:x.c,d:x.d.map(v=>v-Math.trunc(v))}:null;};
const src=`
function y=signum(x), y=sign(x); endfunction
function y=chebyshevt(n,x)
  t0=x.^0; if n==0 then y=t0; return; end
  t1=x; for k=2:n, t2=2*x.*t1-t0; t0=t1; t1=t2; end; y=t1;
endfunction
function y=hermiteh(n,x)
  h0=x.^0; if n==0 then y=h0; return; end
  h1=2*x; for k=2:n, h2=2*x.*h1-2*(k-1)*h0; h0=h1; h1=h2; end; y=h1;
endfunction
function y=laguerre(n,x)
  l0=x.^0; if n==0 then y=l0; return; end
  l1=1-x; for k=2:n, l2=((2*k-1-x).*l1-(k-1)*l0)/k; l0=l1; l1=l2; end; y=l1;
endfunction
function L=logm(A)
  n=size(A,1); X=A; k=0; I=eye(n,n);
  while norm(X-I,1)>0.25 & k<60
    Y=X; Z=I;
    for it=1:40
      Yn=(Y+inv(Z))/2; Zn=(Z+inv(Y))/2; d=norm(Yn-Y,1); Y=Yn; Z=Zn;
      if d<1e-15*max(1,norm(Y,1)) then break; end
    end
    X=Y; k=k+1;
  end
  Zs=(X-I)*inv(X+I); Z2=Zs*Zs; T=Zs; S=Zs;
  for j=3:2:61, T=T*Z2; S=S+T/j; end
  L=2^(k+1)*S;
endfunction
`;
const saved=scope;try{execText(src);}finally{scope=saved;}
addHelp(`cat:Special functions
psi|psi([k,] x)|Polygamma function: psi(x) digamma, psi(k,x) k-th derivative of digamma (any k>=0), element-wise.|psi(2,0.5)
polygamma|polygamma(k,x)|Same as psi(k,x).|polygamma(1,1)
sinint|sinint(x)|Sine integral Si(x) = integral of sin(t)/t from 0 to x.|sinint(1)
cosint|cosint(x)|Cosine integral Ci(x), x>0.|cosint(1)
chebyshevt|chebyshevt(n,x)|Chebyshev polynomial of the first kind T_n(x), element-wise.|chebyshevt(3,0.5)
hermiteh|hermiteh(n,x)|Hermite polynomial H_n(x) (physicists), element-wise.|hermiteh(3,0.5)
laguerre|laguerre(n,x)|Laguerre polynomial L_n(x), element-wise.|laguerre(2,1)
cat:Elementary math
signum|signum(x)|Sign of x (z/abs(z) for complex).|signum(-3)
ldexp|ldexp(m,e)|m*2^e, the inverse of frexp.|ldexp(0.5,4)
modf|modf(x)|Fractional part of x, with the sign of x.|modf(-2.75)
logm|logm(A)|Matrix logarithm, also for non-diagonalizable matrices.|logm(expm([1 2;0 1]))`);
nlTest('step151','disp(psi(2,0.5))','-16.828797');
nlTest('step151','disp(psi(1,1))','1.6449341');
nlTest('step151','disp(psi(3,2))','0.4939394');
nlTest('step151','disp(sinint(1))','0.9460831');
nlTest('step151','disp(sinint(10))','1.6583476');
nlTest('step151','disp(cosint(1))','0.3374039');
nlTest('step151','disp(cosint(10))','-0.0454564');
nlTest('step151','disp(signum(-3))','-1.');
nlTest('step151','disp(ldexp(0.5,4))','8.');
nlTest('step151','disp(modf(-2.75))','-0.75');
nlTest('step151','disp(chebyshevt(3,0.5))','-1.');
nlTest('step151','disp(hermiteh(3,0.5))','-5.');
nlTest('step151','disp(laguerre(2,1))','-0.5');
nlTest('step151','L=logm(expm([1 2;0 1])); disp(round(L*1e6)/1e6)','2.');
nlTest('step151','A=[2 1;1 3]; disp(norm(expm(logm(A))-A)<1e-9)','T');
addNews('Step 151 – More math','psi(k,x) for any order (polygamma), sinint, cosint, signum, ldexp, modf, chebyshevt, hermiteh, laguerre; logm now works for non-diagonalizable matrices.');
})();}catch(e){console.error('step 151 failed',e);}

