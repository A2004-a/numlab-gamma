/* ===== Step 93 (plan step 1/20): grand() random generators (bet bin chi def exp f gam geom mn mul nbn nor poi prm unf uin lgi), seeds, rand("normal"), correl, covar ===== */
(function(){
const NUM=(v,n)=>{if(!v||isStr(v)||!v.d||v.d.length<1)throw Error(n+': numeric argument expected');return v.d[0];};
let gen='clcg4',rmode='uniform',lastSeed=0;
const gam1=(k)=>{ // Marsaglia-Tsang, shape k, rate 1
  if(k<1){const u=rnd();return gam1(k+1)*Math.pow(u<=0?1e-300:u,1/k);}
  const d=k-1/3,c=1/Math.sqrt(9*d);
  for(;;){let x,v;do{x=rndn();v=1+c*x;}while(v<=0);v=v*v*v;const u=rnd();
    if(u<1-0.0331*x*x*x*x)return d*v;if(Math.log(u<=0?1e-300:u)<0.5*x*x+d*(1-v+Math.log(v)))return d*v;}
};
const beta1=(a,b)=>{const x=gam1(a),y=gam1(b);return x/(x+y);};
const pois1=(mu)=>{
  if(mu<=0)return 0;
  if(mu<30){const L=Math.exp(-mu);let k=0,p=1;do{k++;p*=rnd();}while(p>L);return k-1;}
  // PTRS (Hormann) transformed rejection
  const sm=Math.sqrt(mu),b=0.931+2.53*sm,a=-0.059+0.02483*b,ia=1.1239+1.1328/(b-3.4),vr=0.9277-3.6224/(b-2);
  for(;;){const u=rnd()-0.5,v=rnd(),us=0.5-Math.abs(u),k=Math.floor((2*a/us+b)*u+mu+0.43);
    if(us>=0.07&&v<=vr)return k;if(k<0||(us<0.013&&v>us))continue;
    if(Math.log(v)+Math.log(ia)-Math.log(a/(us*us)+b)<=-mu+k*Math.log(mu)-gammalnN(k+1))return k;}
};
const binom1=(n,p)=>{
  n=Math.round(n);if(p<=0)return 0;if(p>=1)return n;let k=0;
  while(n>50){const a=1+Math.floor(n/2),b=1+n-a,x=beta1(a,b);
    if(x>=p){n=a-1;p=p/x;}else{k+=a;n=n-a;p=(p-x)/(1-x);}}
  for(let i=0;i<n;i++)if(rnd()<p)k++;return k;
};
const chol=(C,m)=>{const L=new Array(m*m).fill(0);
  for(let i=0;i<m;i++)for(let j=0;j<=i;j++){let s=C[i*m+j];for(let k=0;k<j;k++)s-=L[i*m+k]*L[j*m+k];
    if(i===j){if(s<-1e-10)throw Error('grand: covariance matrix must be symmetric positive semi-definite');L[i*m+i]=Math.sqrt(Math.max(s,0));}
    else L[i*m+j]=L[j*m+j]===0?0:s/L[j*m+j];}
  return L;};
const dimRC=(a)=>{if(a.length<2||isStr(a[0])||isStr(a[1]))throw Error('grand: wrong number of input arguments');return [NUM(a[0],'grand'),NUM(a[1],'grand')];};
const fill=(r,c,f)=>M(r,c,Array.from({length:r*c},f));
F.grand=a=>{
  if(!a.length)throw Error('grand: wrong number of input arguments');
  // state commands
  if(isStr(a[0])){
    const k=a[0].str;
    if(k==='setsd'){lastSeed=a.length>1?NUM(a[1],'grand'):0;setSeed(lastSeed);return null;}
    if(k==='getsd')return M(1,4,[lastSeed,lastSeed+1,lastSeed+2,lastSeed+3]);
    if(k==='setgen'){gen=a[1]&&isStr(a[1])?a[1].str:gen;return null;}
    if(k==='getgen')return STR(gen);
    if(k==='phrase'||k==='setall'||k==='setcgn'||k==='getcgn'||k==='initgn'||k==='setsd2'||k==='advnst')return k==='getcgn'?S(1):null;
    throw Error('grand: unknown command "'+k+'"');
  }
  // distribution given as 2nd arg  -> (n,"prm",v) (n,"mn",mean,cov) (n,"mul",nb,P) (n,"markov"...)
  if(a.length>=2&&isStr(a[1])){
    const n=NUM(a[0],'grand'),k=a[1].str;
    if(k==='prm'){const v=a[2];if(!v||isStr(v))throw Error('grand: prm needs a vector');
      const len=v.d.length;return M(len,n,Array.from({length:len*n},()=>0)).d&&(()=>{const out=new Array(len*n);
        for(let j=0;j<n;j++){const p=v.d.slice();for(let i=len-1;i>0;i--){const q=Math.floor(rnd()*(i+1));[p[i],p[q]]=[p[q],p[i]];}
          for(let i=0;i<len;i++)out[i*n+j]=p[i];}return M(len,n,out);})();}
    if(k==='mn'){const mu=a[2],C=a[3];if(!mu||!C||isStr(mu)||isStr(C))throw Error('grand: mn needs Mean and Cov');
      const m=mu.d.length;if(C.r!==m||C.c!==m)throw Error('grand: Cov must be '+m+'x'+m);
      const L=chol(C.d,m),out=new Array(m*n);
      for(let j=0;j<n;j++){const z=Array.from({length:m},rndn);for(let i=0;i<m;i++){let s=mu.d[i];for(let q=0;q<=i;q++)s+=L[i*m+q]*z[q];out[i*n+j]=s;}}
      return M(m,n,out);}
    if(k==='mul'){const nb=NUM(a[2],'grand'),P=a[3];if(!P||isStr(P))throw Error('grand: mul needs P');
      const nc=P.d.length+1,out=new Array(nc*n);
      for(let j=0;j<n;j++){let left=nb,rem=1;for(let i=0;i<nc-1;i++){const pi=rem>0?Math.min(1,P.d[i]/rem):0;const x=binom1(left,pi);out[i*n+j]=x;left-=x;rem-=P.d[i];}out[(nc-1)*n+j]=left;}
      return M(nc,n,out);}
    throw Error('grand: unknown distribution "'+k+'"');
  }
  // (m,n,"dist",...)
  if(a.length<3||!isStr(a[2]))throw Error('grand: wrong number of input arguments');
  const [r,c]=dimRC(a),k=a[2].str,P=i=>NUM(a[3+i],'grand');
  const need=n=>{if(a.length<3+n)throw Error('grand: '+k+' needs '+n+' parameter(s)');};
  switch(k){
    case 'def':return fill(r,c,rnd);
    case 'unf':need(2);{const lo=P(0),hi=P(1);if(lo>hi)throw Error('grand: unf: Low must be <= High');return fill(r,c,()=>lo+(hi-lo)*rnd());}
    case 'uin':need(2);{const lo=P(0),hi=P(1);if(lo>hi)throw Error('grand: uin: Low must be <= High');return fill(r,c,()=>lo+Math.floor(rnd()*(hi-lo+1)));}
    case 'lgi':return fill(r,c,()=>Math.floor(rnd()*4294967296));
    case 'nor':need(2);{const mu=P(0),sd=P(1);if(sd<0)throw Error('grand: nor: Sd must be >= 0');return fill(r,c,()=>mu+sd*rndn());}
    case 'exp':need(1);{const av=P(0);if(av<0)throw Error('grand: exp: Av must be >= 0');return fill(r,c,()=>-av*Math.log(1-rnd()));}
    case 'gam':need(2);{const sh=P(0),rate=P(1);if(sh<=0||rate<=0)throw Error('grand: gam: shape and rate must be > 0');return fill(r,c,()=>gam1(sh)/rate);}
    case 'chi':need(1);{const df=P(0);if(df<=0)throw Error('grand: chi: Df must be > 0');return fill(r,c,()=>2*gam1(df/2));}
    case 'nch':need(2);{const df=P(0),xnon=P(1);return fill(r,c,()=>{const z=rndn()+Math.sqrt(xnon);return z*z+(df>1?2*gam1((df-1)/2):0);});}
    case 'bet':need(2);{const A=P(0),B=P(1);if(A<=0||B<=0)throw Error('grand: bet: A and B must be > 0');return fill(r,c,()=>beta1(A,B));}
    case 'f':need(2);{const d1=P(0),d2=P(1);return fill(r,c,()=>(2*gam1(d1/2)/d1)/(2*gam1(d2/2)/d2));}
    case 'poi':need(1);{const mu=P(0);if(mu<0)throw Error('grand: poi: mu must be >= 0');return fill(r,c,()=>pois1(mu));}
    case 'bin':need(2);{const N=P(0),p=P(1);if(p<0||p>1)throw Error('grand: bin: p must be in [0,1]');return fill(r,c,()=>binom1(N,p));}
    case 'geom':need(1);{const p=P(0);if(p<=0||p>1)throw Error('grand: geom: p must be in (0,1]');return fill(r,c,()=>p>=1?1:Math.max(1,Math.ceil(Math.log(1-rnd())/Math.log(1-p))));}
    case 'nbn':need(2);{const n=P(0),p=P(1);if(p<=0||p>1)throw Error('grand: nbn: p must be in (0,1]');return fill(r,c,()=>p>=1?0:pois1(gam1(n)*(1-p)/p));}
    case 'nnc':return fill(r,c,()=>rndn());
    default:throw Error('grand: unknown distribution "'+k+'"');
  }
};
// rand("seed"[,s]) / rand("normal") / rand("uniform") / rand("info")
const oldRand=F.rand,oldRandn=F.randn;
F.rand=a=>{
  if(a.length&&isStr(a[0])){const k=a[0].str;
    if(k==='seed'){if(a.length>1){lastSeed=NUM(a[1],'rand');setSeed(lastSeed);return null;}return S(lastSeed);}
    if(k==='normal'){rmode='normal';return null;} if(k==='uniform'){rmode='uniform';return null;}
    if(k==='info')return STR(rmode);}
  if(rmode==='normal'&&!(a.length&&isStr(a[0])))return oldRandn(a);
  return oldRand(a);};
F.randn=a=>{if(a.length&&isStr(a[0])&&a[0].str==='seed'&&a.length===1)return S(lastSeed);return oldRandn(a);};
const pair=(a,nm)=>{if(a.length<2||isStr(a[0])||isStr(a[1]))throw Error(nm+': two numeric vectors expected');
  const x=a[0].d,y=a[1].d;if(x.length!==y.length)throw Error(nm+': inconsistent vector sizes');return [x,y];};
F.covar=a=>{const [x,y]=pair(a,'covar'),n=x.length,mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;
  let s=0;for(let i=0;i<n;i++)s+=(x[i]-mx)*(y[i]-my);return S(s/n);};
F.correl=a=>{const [x,y]=pair(a,'correl'),n=x.length,mx=x.reduce((s,v)=>s+v,0)/n,my=y.reduce((s,v)=>s+v,0)/n;
  let sxy=0,sxx=0,syy=0;for(let i=0;i<n;i++){sxy+=(x[i]-mx)*(y[i]-my);sxx+=(x[i]-mx)**2;syy+=(y[i]-my)**2;}
  return S(sxy/Math.sqrt(sxx*syy));};
['grand','correl','covar'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Random numbers (step 93)
grand|grand(m,n,"dist",p1,p2)|Scilab random generator. Distributions: def unf uin lgi nor exp gam chi nch bet f poi bin geom nbn. Also grand(n,"prm",v), grand(n,"mn",Mean,Cov), grand(n,"mul",nb,P), grand("setsd",s).|grand(1,5,"nor",0,1)
correl|correl(x,y)|Correlation coefficient of two vectors.|correl([1 2 3],[2 4 7])
covar|covar(x,y)|Covariance of two vectors (divides by n).|covar([1 2 3],[2 4 7])
`);
[['grand("setsd",3); x=grand(1,1000,"nor",0,1); disp(abs(mean(x))<0.2)','T'],
 ['grand("setsd",3); x=grand(1,2000,"unf",2,4); disp(min(x)>=2 & max(x)<4)','T'],
 ['grand("setsd",3); x=grand(1,3000,"exp",2); disp(abs(mean(x)-2)<0.3)','T'],
 ['grand("setsd",3); x=grand(1,3000,"poi",4); disp(abs(mean(x)-4)<0.3)','T'],
 ['grand("setsd",3); x=grand(1,3000,"poi",100); disp(abs(mean(x)-100)<2)','T'],
 ['grand("setsd",3); x=grand(1,3000,"bin",10,0.3); disp(abs(mean(x)-3)<0.2)','T'],
 ['grand("setsd",3); x=grand(1,3000,"bin",500,0.3); disp(abs(mean(x)-150)<3)','T'],
 ['grand("setsd",3); x=grand(1,3000,"gam",3,2); disp(abs(mean(x)-1.5)<0.15)','T'],
 ['grand("setsd",3); x=grand(1,3000,"chi",4); disp(abs(mean(x)-4)<0.4)','T'],
 ['grand("setsd",3); x=grand(1,3000,"bet",2,2); disp(abs(mean(x)-0.5)<0.05)','T'],
 ['grand("setsd",3); x=grand(1,3000,"geom",0.5); disp(abs(mean(x)-2)<0.2)','T'],
 ['grand("setsd",3); x=grand(1,100,"uin",1,6); disp(min(x)>=1 & max(x)<=6)','T'],
 ['grand("setsd",1); p=grand(2,"prm",(1:5)\'); disp(size(p)); disp(sum(p(:,1)))','15'],
 ['grand("setsd",1); m=grand(2000,"mn",[1;2],[1 0;0 4]); disp(abs(mean(m(2,:))-2)<0.4)','T'],
 ['grand("setsd",1); m=grand(5,"mul",10,[0.2;0.3]); disp(sum(m(:,1)))','10'],
 ['grand("setsd",7); a=grand(1,3,"def"); grand("setsd",7); b=grand(1,3,"def"); disp(isequal(a,b))','T'],
 ['disp(correl([1 2 3],[2 4 6]))','1'],['disp(covar([1 2 3],[1 2 3]))','0.666']].forEach(r=>nlTest('grand93',r[0],r[1]));
addNews('Step 93 – grand()','Scilab-style grand(): uniform, normal, exponential, gamma, chi-square, beta, F, Poisson, binomial, geometric, negative binomial, multinormal, multinomial, random permutations. Plus rand("seed"), rand("normal"), correl and covar.');

