/* ===== Step 99 (plan step 2/20): probability distributions – cdfnor cdfbin cdfpoi cdfchi cdft cdff cdfgam cdfbet (P,Q and inverse forms), erfcinv, betaln ===== */
(function(){
const LG=[676.5203681218851,-1259.1392167224028,771.32342877765313,-176.61502916214059,12.507343278686905,-0.13857109526572012,9.9843695780195716e-6,1.5056327351493116e-7];
function lgam(x){
  if(x<0.5)return Math.log(Math.PI/Math.abs(Math.sin(Math.PI*x)))-lgam(1-x);
  x-=1;let a=0.99999999999980993;const t=x+7.5;
  for(let i=0;i<8;i++)a+=LG[i]/(x+i+1);
  return 0.5*Math.log(2*Math.PI)+(x+0.5)*Math.log(t)-t+Math.log(a);}
// regularised incomplete gamma: P(a,x) and Q(a,x)
function gser(a,x){let ap=a,s=1/a,d=s;for(let n=0;n<1000;n++){ap++;d*=x/ap;s+=d;if(Math.abs(d)<Math.abs(s)*1e-16)break;}return s*Math.exp(-x+a*Math.log(x)-lgam(a));}
function gcf(a,x){const T=1e-300;let b=x+1-a,c=1/T,d=1/b,h=d;
  for(let i=1;i<1000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<T)d=T;c=b+an/c;if(Math.abs(c)<T)c=T;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-16)break;}
  return Math.exp(-x+a*Math.log(x)-lgam(a))*h;}
const gP=(a,x)=>x<=0?0:(x===Infinity?1:(x<a+1?gser(a,x):1-gcf(a,x)));
const gQ=(a,x)=>x<=0?1:(x===Infinity?0:(x<a+1?1-gser(a,x):gcf(a,x)));
// regularised incomplete beta I_x(a,b)
function bcf(x,a,b){const T=1e-300;let qab=a+b,qap=a+1,qam=a-1,c=1,d=1-qab*x/qap;if(Math.abs(d)<T)d=T;d=1/d;let h=d;
  for(let m=1;m<1000;m++){const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));d=1+aa*d;if(Math.abs(d)<T)d=T;c=1+aa/c;if(Math.abs(c)<T)c=T;d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));d=1+aa*d;if(Math.abs(d)<T)d=T;c=1+aa/c;if(Math.abs(c)<T)c=T;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-16)break;}
  return h;}
function bI(x,a,b){if(x<=0)return 0;if(x>=1)return 1;
  const bt=Math.exp(lgam(a+b)-lgam(a)-lgam(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2)?bt*bcf(x,a,b)/a:1-bt*bcf(1-x,b,a)/b;}
// distribution table: vars in CDFLIB order; each gives [P,Q] from a value object v
const nrm=(z)=>[0.5*gQ(0.5,z*z/2)*(z<0?2-0:0)||0,0];
function PhiPQ(z){const t=0.5*gQ(0.5,z*z/2);return z>=0?[1-t,t]:[t,1-t];}
const D={
 nor:{vars:['X','Mean','Std'],lo:{Std:1e-300},pq:v=>PhiPQ((v.X-v.Mean)/v.Std)},
 bin:{vars:['S','Xn','Pr','Ompr'],disc:'S',lo:{Xn:0,Pr:0,Ompr:0},hi:{Pr:1,Ompr:1},
  pq:v=>{const s=Math.floor(v.S),n=v.Xn;if(s<0)return[0,1];if(s>=n)return[1,0];return[bI(v.Ompr,n-s,s+1),bI(v.Pr,s+1,n-s)];}},
 poi:{vars:['S','Xlam'],disc:'S',lo:{Xlam:1e-300},pq:v=>{const s=Math.floor(v.S);if(s<0)return[0,1];return[gQ(s+1,v.Xlam),gP(s+1,v.Xlam)];}},
 chi:{vars:['X','Df'],lo:{X:0,Df:1e-12},pq:v=>[gP(v.Df/2,v.X/2),gQ(v.Df/2,v.X/2)]},
 t:{vars:['T','Df'],lo:{Df:1e-12},pq:v=>{const t=v.T,n=v.Df,w=0.5*bI(n/(n+t*t),n/2,0.5);return t>=0?[1-w,w]:[w,1-w];}},
 f:{vars:['F','Dfn','Dfd'],lo:{F:0,Dfn:1e-12,Dfd:1e-12},pq:v=>{if(v.F<=0)return[0,1];const x=v.Dfn*v.F/(v.Dfn*v.F+v.Dfd);return[bI(x,v.Dfn/2,v.Dfd/2),bI(1-x,v.Dfd/2,v.Dfn/2)];}},
 gam:{vars:['X','Shape','Scale'],lo:{X:0,Shape:1e-12,Scale:1e-300},pq:v=>[gP(v.Shape,v.X*v.Scale),gQ(v.Shape,v.X*v.Scale)]},
 bet:{vars:['X','Y','A','B'],lo:{X:0,Y:0,A:1e-12,B:1e-12},hi:{X:1,Y:1},pq:v=>[bI(v.X,v.A,v.B),bI(v.Y,v.B,v.A)]}
};
function solve(g,lo,hi){ // monotone g on [lo,hi] with a sign change; bisection
  let a=lo,b=hi;
  if(!isFinite(a)){a=Math.min(-1,b-1);for(let i=0;i<200&&Math.sign(g(a))===Math.sign(g(b));i++)a=b-(b-a)*2;}
  if(!isFinite(b)){b=Math.max(1,a+1);for(let i=0;i<200&&Math.sign(g(a))===Math.sign(g(b));i++)b=a+(b-a)*2;}
  let ga=g(a),gb=g(b);
  if(ga===0)return a;if(gb===0)return b;
  if(Math.sign(ga)===Math.sign(gb))throw Error('cdf: the requested value cannot be found (no solution in the valid range)');
  for(let i=0;i<300;i++){const m=0.5*(a+b),gm=g(m);if(gm===0||(b-a)<1e-15*Math.max(1,Math.abs(m)))return m;if(Math.sign(gm)===Math.sign(ga)){a=m;ga=gm;}else b=m;}
  return 0.5*(a+b);}
function ew(args,fn){ // element-wise over scalars / equal-size matrices
  let n=1,sh=null;args.forEach(m=>{if(isStr(m)||!m.d)throw Error('numeric arguments expected');if(m.d.length>1){if(sh&&(sh.r!==m.r||sh.c!==m.c))throw Error('Inconsistent dimensions of the arguments');sh=m;n=m.d.length;}});
  const out=[];for(let i=0;i<n;i++)out.push(fn(args.map(m=>m.d.length===1?m.d[0]:m.d[i])));
  return sh?{r:sh.r,c:sh.c,out}:{r:1,c:1,out};}
function mkcdf(key){
  const dist=D[key],fname='cdf'+key,vars=dist.vars,all=['P','Q'].concat(vars);
  return a=>{
    if(!a.length||!isStr(a[0]))throw Error(fname+': first argument must be the "which" string');
    const which=a[0].str,rest=a.slice(1);
    const wantsPQ=which==='PQ';let unk;
    if(!wantsPQ){unk=which.split(',').map(s=>s.trim());
      if(key==='bet'&&which==='XY')unk=['X','Y'];
      unk.forEach(u=>{if(!vars.includes(u))throw Error(fname+': unknown "which" string "'+which+'"');});
      if(unk.length!==(key==='bin'&&which==='Pr,Ompr'||key==='bet'&&which==='XY'?2:1))throw Error(fname+': unknown "which" string "'+which+'"');}
    // argument order
    let order;
    if(wantsPQ)order=vars.slice();
    else{const idx=NLMXMAX(unk.map(u=>all.indexOf(u)));order=[];for(let k=1;k<all.length;k++){const nm=all[(idx+k)%all.length];if(!unk.includes(nm))order.push(nm);}}
    if(rest.length!==order.length)throw Error(fname+': wrong number of input arguments: '+order.length+' values expected after "'+which+'"');
    const e=ew(rest,vals=>{
      const v={};order.forEach((nm,i)=>v[nm]=vals[i]);
      if(wantsPQ){const r=dist.pq(v);return[r[0],r[1]];}
      const use=(x)=>x;
      const pq=(vv)=>dist.pq(vv);
      const p=v.P,q=v.Q;const useQ=p>0.5;const target=useQ?q:p;const pick=r=>useQ?r[1]:r[0];
      const lo0=(dist.lo||{}),hi0=(dist.hi||{});
      if(unk.length===2){
        if(which==='Pr,Ompr'){const x=solve(pr=>{const w=Object.assign({},v,{Pr:pr,Ompr:1-pr});return pick(pq(w))-target;},0,1);return[x,1-x];}
        const x=solve(xx=>{const w=Object.assign({},v,{X:xx,Y:1-xx});return pick(pq(w))-target;},0,1);return[x,1-x];}
      const u=unk[0];
      if(dist.disc===u){ // smallest integer s with P(S<=s)>=p
        let s=0;const lim=1e7;while(s<lim&&dist.pq(Object.assign({},v,{[u]:s}))[0]<p-1e-14)s++;return[s];}
      const lo=lo0[u]!==undefined?lo0[u]:-Infinity,hi=hi0[u]!==undefined?hi0[u]:Infinity;
      const x=solve(z=>{const w=Object.assign({},v,{[u]:z});if(key==='bin'&&u==='Xn'){}return pick(pq(w))-target;},lo,hi);
      return[x];});
    const nout=e.out[0].length;const res=[];
    for(let k=0;k<nout;k++)res.push(M(e.r,e.c,e.out.map(o=>o[k])));
    return res;};}
Object.keys(D).forEach(k=>{const f=mkcdf(k);FM['cdf'+k]=f;F['cdf'+k]=a=>f(a)[0];CPASS.add('cdf'+k);});
F.betaln=a=>{if(a.length<2)throw Error('betaln: betaln(a,b)');return ew([a[0],a[1]],v=>lgam(v[0])+lgam(v[1])-lgam(v[0]+v[1])).out.length===1?S(lgam(a[0].d[0])+lgam(a[1].d[0])-lgam(a[0].d[0]+a[1].d[0])):(()=>{const e=ew([a[0],a[1]],v=>lgam(v[0])+lgam(v[1])-lgam(v[0]+v[1]));return M(e.r,e.c,e.out);})();};
F.erfcinv=a=>{if(!a.length)throw Error('erfcinv: argument expected');return map(a[0],y=>{if(y<=0)return Infinity;if(y>=2)return-Infinity;
  const p=y/2;return -solve(z=>PhiPQ(z)[0]-p,-Infinity,Infinity)/Math.SQRT2;});};
CPASS.add('betaln');CPASS.add('erfcinv');
})();
addHelp(String.raw`cat:Probability distributions (step 99)
cdfnor|[P,Q]=cdfnor("PQ",X,Mean,Std)|Normal distribution. Also [X]=cdfnor("X",Mean,Std,P,Q), [Mean]=cdfnor("Mean",Std,P,Q,X), [Std]=cdfnor("Std",P,Q,X,Mean).|[P,Q]=cdfnor("PQ",1.96,0,1)
cdfbin|[P,Q]=cdfbin("PQ",S,Xn,Pr,Ompr)|Binomial distribution: P=Prob(successes<=S) in Xn trials. Also "S","Xn","Pr,Ompr" forms.|[P,Q]=cdfbin("PQ",3,10,0.5,0.5)
cdfpoi|[P,Q]=cdfpoi("PQ",S,Xlam)|Poisson distribution. Also "S" and "Xlam" forms.|cdfpoi("PQ",2,3)
cdfchi|[P,Q]=cdfchi("PQ",X,Df)|Chi-square distribution. Also "X" and "Df" forms.|cdfchi("X",1,0.95,0.05)
cdft|[P,Q]=cdft("PQ",T,Df)|Student t distribution. Also "T" and "Df" forms.|cdft("T",10,0.975,0.025)
cdff|[P,Q]=cdff("PQ",F,Dfn,Dfd)|F distribution. Also "F","Dfn","Dfd" forms.|cdff("F",5,10,0.95,0.05)
cdfgam|[P,Q]=cdfgam("PQ",X,Shape,Scale)|Gamma distribution (Scale is the rate). Also "X","Shape","Scale" forms.|cdfgam("PQ",2,3,1)
cdfbet|[P,Q]=cdfbet("PQ",X,Y,A,B)|Beta distribution (Y=1-X). Also "XY" and "A"/"B" forms.|cdfbet("PQ",0.5,0.5,2,2)
erfcinv|x=erfcinv(y)|Inverse complementary error function.|erfcinv(0.5)
betaln|y=betaln(a,b)|Natural log of the beta function.|betaln(2,3)
`);
[['[P,Q]=cdfnor("PQ",0,0,1); disp(abs(P-0.5)<1e-12 & abs(Q-0.5)<1e-12)','T'],
 ['P=cdfnor("PQ",1.96,0,1); disp(abs(P-0.9750021)<1e-6)','T'],
 ['x=cdfnor("X",0,1,0.975,0.025); disp(abs(x-1.959964)<1e-5)','T'],
 ['m=cdfnor("Mean",1,0.975,0.025,1.959964); disp(abs(m)<1e-4)','T'],
 ['P=cdfbin("PQ",3,10,0.5,0.5); disp(abs(P-0.171875)<1e-12)','T'],
 ['P=cdfpoi("PQ",2,3); disp(abs(P-0.4231901)<1e-6)','T'],
 ['P=cdfchi("PQ",3.841459,1); disp(abs(P-0.95)<1e-6)','T'],
 ['x=cdfchi("X",1,0.95,0.05); disp(abs(x-3.841459)<1e-5)','T'],
 ['P=cdft("PQ",2.228139,10); disp(abs(P-0.975)<1e-6)','T'],
 ['x=cdft("T",10,0.975,0.025); disp(abs(x-2.228139)<1e-5)','T'],
 ['x=cdff("F",5,10,0.95,0.05); disp(abs(x-3.325835)<1e-4)','T'],
 ['P=cdfgam("PQ",2,3,1); disp(abs(P-0.3233236)<1e-6)','T'],
 ['P=cdfbet("PQ",0.5,0.5,2,2); disp(abs(P-0.5)<1e-12)','T'],
 ['s=cdfbin("S",10,0.5,0.5,0.171875,0.828125); disp(s)','3'],
 ['P=cdfnor("PQ",[0 1.96],0,1); disp(size(P,2))','2'],
 ['disp(abs(erfcinv(0.5)-0.4769363)<1e-6)','T'],['disp(abs(betaln(2,3)-log(1/12))<1e-12)','T']].forEach(r=>nlTest('cdf99',r[0],r[1]));
addNews('Step 99 – Probability distributions','New cdfnor, cdfbin, cdfpoi, cdfchi, cdft, cdff, cdfgam and cdfbet with Scilab-style "PQ" and inverse forms, plus erfcinv and betaln.');

