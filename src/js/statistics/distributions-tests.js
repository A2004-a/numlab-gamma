/* ---- Step 53: probability distributions and hypothesis tests ---- */
function gamP(x,a){
  if(Number.isNaN(x)||Number.isNaN(a))return NaN;
  if(x<=0)return 0;if(!isFinite(x))return 1;
  if(x<a+1){let sum=1/a,t=sum;for(let n=1;n<2000;n++){t*=x/(a+n);sum+=t;if(Math.abs(t)<Math.abs(sum)*1e-16)break;}return Math.min(1,sum*Math.exp(-x+a*Math.log(x)-gammalnN(a)));}
  let b=x+1-a,c=1e300,d=1/b,h=d;
  for(let i=1;i<2000;i++){const an=-i*(i-a);b+=2;d=an*d+b;if(Math.abs(d)<1e-300)d=1e-300;c=b+an/c;if(Math.abs(c)<1e-300)c=1e-300;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-16)break;}
  return Math.max(0,1-Math.exp(-x+a*Math.log(x)-gammalnN(a))*h);
}
function betacf(x,a,b){
  const tiny=1e-300,qab=a+b,qap=a+1,qam=a-1;let c=1,d=1-qab*x/qap;if(Math.abs(d)<tiny)d=tiny;d=1/d;let h=d;
  for(let m=1;m<1000;m++){
    const m2=2*m;let aa=m*(b-m)*x/((qam+m2)*(a+m2));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;h*=d*c;
    aa=-(a+m)*(qab+m)*x/((a+m2)*(qap+m2));
    d=1+aa*d;if(Math.abs(d)<tiny)d=tiny;c=1+aa/c;if(Math.abs(c)<tiny)c=tiny;d=1/d;const del=d*c;h*=del;if(Math.abs(del-1)<1e-15)break;
  }
  return h;
}
function betaI(x,a,b){
  if(Number.isNaN(x))return NaN;if(x<=0)return 0;if(x>=1)return 1;
  const bt=Math.exp(gammalnN(a+b)-gammalnN(a)-gammalnN(b)+a*Math.log(x)+b*Math.log(1-x));
  return x<(a+1)/(a+b+2)?bt*betacf(x,a,b)/a:1-bt*betacf(1-x,b,a)/b;
}
function invCdf(cdf,p,lb){
  if(Number.isNaN(p)||p<0||p>1)return NaN;
  if(p===0)return lb===null?-Infinity:lb;if(p===1)return Infinity;
  let lo,hi;
  if(lb===null){lo=-1;hi=1;while(cdf(lo)>p&&lo>-1e300)lo*=2;while(cdf(hi)<p&&hi<1e300)hi*=2;}
  else{lo=lb;hi=1;while(cdf(hi)<p&&hi<1e300)hi*=2;}
  for(let i=0;i<400;i++){const mid=(lo+hi)/2;if(cdf(mid)<p)lo=mid;else hi=mid;if(hi-lo<1e-14*(1+Math.abs(mid)))break;}
  return(lo+hi)/2;
}
const tcdfN=(t,v)=>{if(Number.isNaN(t))return NaN;if(!isFinite(t))return t>0?1:0;const I=betaI(v/(v+t*t),v/2,0.5);return t>0?1-0.5*I:0.5*I;};
const sc=(a,i,nm,d)=>a[i]===undefined?d:num(a[i],nm);
const dist=(nm,np,defs,f)=>a=>{if(!a[0]||isStr(a[0])||a[0].fn)throw Error(nm+': numeric argument expected');const ps=[];for(let i=0;i<np;i++){ps.push(a[i+1]===undefined?defs[i]:num(a[i+1],nm));if(ps[i]===undefined)throw Error(nm+': missing parameter');}return map(a[0],x=>f(x,...ps));};
const ranksOf=d=>{const idx=d.map((_,i)=>i).sort((p,q)=>d[p]-d[q]),r=new Array(d.length);for(let i=0;i<idx.length;){let j=i;while(j+1<idx.length&&d[idx[j+1]]===d[idx[i]])j++;const rk=(i+j)/2+1;for(let k=i;k<=j;k++)r[idx[k]]=rk;i=j+1;}return r;};
const mean1=d=>sumf(d)/d.length;
Object.assign(F,{
  gammainc:a=>elem(a[0],a[1],(x,p)=>gamP(x,p)),
  betainc:a=>{const p=num(a[1],'betainc'),q=num(a[2],'betainc');return map(a[0],x=>betaI(x,p,q));},
  chi2cdf:dist('chi2cdf',1,[],(x,k)=>gamP(x/2,k/2)),
  chi2pdf:dist('chi2pdf',1,[],(x,k)=>x<0?0:x===0?(k<2?Infinity:k===2?0.5:0):Math.exp((k/2-1)*Math.log(x)-x/2-(k/2)*Math.log(2)-gammalnN(k/2))),
  chi2inv:dist('chi2inv',1,[],(p,k)=>invCdf(x=>gamP(x/2,k/2),p,0)),
  tcdf:dist('tcdf',1,[],tcdfN),
  tpdf:dist('tpdf',1,[],(x,v)=>Math.exp(gammalnN((v+1)/2)-gammalnN(v/2))/Math.sqrt(v*Math.PI)*Math.pow(1+x*x/v,-(v+1)/2)),
  tinv:dist('tinv',1,[],(p,v)=>invCdf(t=>tcdfN(t,v),p,null)),
  fcdf:dist('fcdf',2,[],(x,d1,d2)=>x<=0?0:betaI(d1*x/(d1*x+d2),d1/2,d2/2)),
  finv:dist('finv',2,[],(p,d1,d2)=>invCdf(x=>x<=0?0:betaI(d1*x/(d1*x+d2),d1/2,d2/2),p,0)),
  expcdf:dist('expcdf',1,[1],(x,mu)=>x<0?0:1-Math.exp(-x/mu)),
  exppdf:dist('exppdf',1,[1],(x,mu)=>x<0?0:Math.exp(-x/mu)/mu),
  expinv:dist('expinv',1,[1],(p,mu)=>p<0||p>1?NaN:-mu*Math.log(1-p)),
  unifcdf:dist('unifcdf',2,[0,1],(x,lo,hi)=>x<=lo?0:x>=hi?1:(x-lo)/(hi-lo)),
  unifpdf:dist('unifpdf',2,[0,1],(x,lo,hi)=>x>=lo&&x<=hi?1/(hi-lo):0),
  unifinv:dist('unifinv',2,[0,1],(p,lo,hi)=>p<0||p>1?NaN:lo+p*(hi-lo)),
  gamcdf:dist('gamcdf',2,[undefined,1],(x,k,th)=>gamP(x/th,k)),
  gampdf:dist('gampdf',2,[undefined,1],(x,k,th)=>x<0?0:Math.exp((k-1)*Math.log(x)-x/th-k*Math.log(th)-gammalnN(k))),
  gaminv:dist('gaminv',2,[undefined,1],(p,k,th)=>invCdf(x=>gamP(x/th,k),p,0)),
  betacdf:dist('betacdf',2,[],(x,p,q)=>betaI(x,p,q)),
  betapdf:dist('betapdf',2,[],(x,p,q)=>x<0||x>1?0:Math.exp(gammalnN(p+q)-gammalnN(p)-gammalnN(q)+(p-1)*Math.log(x)+(q-1)*Math.log(1-x))),
  betainv:dist('betainv',2,[],(pr,p,q)=>invCdf(x=>betaI(x,p,q),pr,0)),
  weibcdf:dist('weibcdf',2,[1,1],(x,l,k)=>x<=0?0:1-Math.exp(-Math.pow(x/l,k))),
  weibpdf:dist('weibpdf',2,[1,1],(x,l,k)=>x<0?0:(k/l)*Math.pow(x/l,k-1)*Math.exp(-Math.pow(x/l,k))),
  binocdf:dist('binocdf',2,[],(k,n,p)=>{k=Math.floor(k);return k<0?0:k>=n?1:betaI(1-p,n-k,k+1);}),
  poisscdf:dist('poisscdf',1,[],(k,l)=>{k=Math.floor(k);return k<0?0:1-gamP(l,k+1);}),
  unifrnd:a=>{const lo=sc(a,0,'unifrnd',0),hi=sc(a,1,'unifrnd',1),d=dimsOf(a,2,'unifrnd');return M(d[0],d[1],Array.from({length:d[0]*d[1]},()=>lo+(hi-lo)*rnd()));},
  exprnd:a=>{const mu=sc(a,0,'exprnd',1),d=dimsOf(a,1,'exprnd');return M(d[0],d[1],Array.from({length:d[0]*d[1]},()=>-mu*Math.log(1-rnd())));},
  poissrnd:a=>{const l=sc(a,0,'poissrnd',1),d=dimsOf(a,1,'poissrnd'),one=()=>{if(l>30)return Math.max(0,Math.round(l+Math.sqrt(l)*rndn()));const L=Math.exp(-l);let k=0,p=1;do{k++;p*=rnd();}while(p>L);return k-1;};return M(d[0],d[1],Array.from({length:d[0]*d[1]},one));},
  binornd:a=>{const n=sc(a,0,'binornd',1),p=sc(a,1,'binornd',0.5),d=dimsOf(a,2,'binornd');return M(d[0],d[1],Array.from({length:d[0]*d[1]},()=>{let k=0;for(let i=0;i<n;i++)if(rnd()<p)k++;return k;}));},
  tiedrank:a=>{const x=vecArg(a[0],'tiedrank');return M(x.r,x.c,ranksOf(x.d));},
  spearman:a=>{const x=ranksOf(vecArg(a[0],'spearman').d),y=ranksOf(vecArg(a[1],'spearman').d);if(x.length!==y.length)throw Error('spearman: x and y must have the same length');const mx=mean1(x),my=mean1(y);let sxy=0,sxx=0,syy=0;x.forEach((v,i)=>{sxy+=(v-mx)*(y[i]-my);sxx+=(v-mx)**2;syy+=(y[i]-my)**2;});return S(sxy/Math.sqrt(sxx*syy));},
  ttest:a=>FM.ttest(a)[0],ttest2:a=>FM.ttest2(a)[0],
  confint:a=>{const x=vecArg(a[0],'confint').d,al=sc(a,1,'confint',0.05),n=x.length;if(n<2)throw Error('confint: at least 2 samples are required');const m=mean1(x),se=Math.sqrt(varf(x)/n),q=invCdf(t=>tcdfN(t,n-1),1-al/2,null);return M(1,2,[m-q*se,m+q*se]);}
});
F.tconfint=F.confint;
FM.ttest=a=>{const x=vecArg(a[0],'ttest').d,mu=sc(a,1,'ttest',0),n=x.length;if(n<2)throw Error('ttest: at least 2 samples are required');const t=(mean1(x)-mu)/Math.sqrt(varf(x)/n);return[S(2*(1-tcdfN(Math.abs(t),n-1))),S(t),S(n-1)];};
FM.ttest2=a=>{
  const x=vecArg(a[0],'ttest2').d,y=vecArg(a[1],'ttest2').d,n=x.length,m=y.length;if(n<2||m<2)throw Error('ttest2: each sample needs at least 2 values');
  const v1=varf(x)/n,v2=varf(y)/m,t=(mean1(x)-mean1(y))/Math.sqrt(v1+v2),df=(v1+v2)**2/(v1*v1/(n-1)+v2*v2/(m-1));
  return[S(2*(1-tcdfN(Math.abs(t),df))),S(t),S(df)];
};
addHelp(String.raw`cat:Distributions and tests (step 53)
gammainc/betainc|gammainc(x, a)|Regularised incomplete gamma function P(a, x) and incomplete beta function I_x(a, b).|gammainc(2, 3)
chi2cdf/chi2pdf/chi2inv|chi2cdf(x, k)|Chi-square distribution with k degrees of freedom.|chi2cdf(3.84, 1)
tcdf/tpdf/tinv|tcdf(t, v)|Student t distribution with v degrees of freedom.|tinv(0.975, 10)
fcdf/finv|fcdf(x, d1, d2)|F distribution.|fcdf(4.96, 1, 10)
expcdf/exppdf/expinv|expcdf(x, mu)|Exponential distribution with mean mu.|expcdf(2, 2)
unifcdf/unifpdf/unifinv|unifcdf(x, a, b)|Uniform distribution on [a, b] (default [0, 1]).|unifcdf(0.3)
gamcdf/gampdf/gaminv|gamcdf(x, k, theta)|Gamma distribution with shape k and scale theta (default 1).|gamcdf(2, 2)
betacdf/betapdf/betainv|betacdf(x, a, b)|Beta distribution.|betacdf(0.5, 2, 3)
weibcdf/weibpdf|weibcdf(x, lambda, k)|Weibull distribution.|weibcdf(1, 1, 2)
binocdf/poisscdf|binocdf(k, n, p)|Cumulative binomial (or Poisson, poisscdf(k, lambda)) probability P(X <= k).|binocdf(3, 10, 0.5)
unifrnd/exprnd/poissrnd/binornd|exprnd(mu, m, n)|Random samples from these distributions (repeatable with rng).|rng(1); exprnd(2, 1, 3)
tiedrank|tiedrank(x)|Ranks of the data, ties get the average rank.|tiedrank([10 20 10 30])
spearman|spearman(x, y)|Spearman rank correlation.|spearman(1:5, [1 4 9 16 25])
ttest/ttest2|[p, t, df] = ttest(x, mu0)|One-sample t-test (p-value two-sided); ttest2(x, y) is Welch's two-sample test.|[p, t, df] = ttest([5.1 4.9 5.6 5.8 6.0 5.2], 5)
confint|confint(x, alpha)|Confidence interval [lo hi] for the mean (alpha = 0.05 gives 95%).|confint([5.1 4.9 5.6 5.8 6.0 5.2])
`);
addDemo('demo_distributions.sce',String.raw`// Step 53: distributions and hypothesis tests
printf('chi2cdf(3.84,1) = %.4f\n', chi2cdf(3.84, 1));
printf('tinv(0.975,10)  = %.4f\n', tinv(0.975, 10));
printf('binocdf(3,10,.5) = %.6f\n', binocdf(3, 10, 0.5));
rng(11);
a = normrnd(10, 2, 1, 25);
b = normrnd(11, 2, 1, 25);
[p, t, df] = ttest2(a, b)
ci = confint(a)
clf(); x = linspace(-4, 4, 200);
plot(x, normpdf(x), 'k', x, tpdf(x, 3), 'r--', x, tpdf(x, 10), 'b-.');
legend('normal', 't (3 dof)', 't (10 dof)'); title('Normal vs Student t'); xgrid();
`);
addNews('Step 53 – Distributions & tests','Incomplete gamma/beta, chi2/t/F/exp/uniform/gamma/beta/Weibull/binomial/Poisson cdf, pdf and inverse functions, random generators, ttest/ttest2, confint, spearman. See demo_distributions.sce.');

