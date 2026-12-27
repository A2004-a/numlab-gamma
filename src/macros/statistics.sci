//@ cat:Statistics II
//@ msd/meanf/st_deviation|msd(x)|Mean squared deviation; weighted variance variancef(x,f); st_deviation is the old name of stdev.|msd([1 2 3])
//! disp(st_deviation([1 2 3 4])-stdev([1 2 3 4])) => 0.
//! disp(msd([1 2 3])) => 0.6666667
function s=msd(x,o)
  if argn(2)==2 then m=mean(x,o); if o=="r"|o==1 then s=mean((x-ones(size(x,1),1)*m).^2,o); else s=mean((x-m*ones(1,size(x,2))).^2,o); end, else s=mean((x(:)-mean(x(:))).^2); end
endfunction
function s=st_deviation(x,o)
  if argn(2)==2 then s=stdev(x,o); else s=stdev(x); end
endfunction
//@ mvvacov/mvcov/mvcorrel|mvvacov(x)|Covariance matrix with division by n (mvvacov) or n-1 (mvcov), and correlation matrix (mvcorrel) of the columns of x.|mvcorrel([1 2;2 4;3 7])
//! disp(norm(mvcov([1 2;2 4;3 7])-cov([1 2;2 4;3 7]))<1d-12) => T
//! disp(mvvacov([1 2;3 6])) => 1.   2.
//! C=mvcorrel([1 2;2 4;3 7]); disp(C(1,1)) => 1.
function v=mvvacov(x)
  n=size(x,1); c=x-ones(n,1)*mean(x,"r"); v=c'*c/n;
endfunction
function v=mvcov(x)
  n=size(x,1); v=mvvacov(x)*n/(n-1);
endfunction
function r=mvcorrel(x)
  v=mvvacov(x); d=sqrt(diag(v)); r=v./(d*d');
endfunction
//@ wcenter|wcenter(x [,orient])|Centered and reduced data: (x-mean)/stdev.|wcenter([1 2 3])
//! disp(wcenter([1;2;3])) => -1.
function s=wcenter(x,o)
  if argn(2)<2 then s=(x-mean(x(:)))/stdev(x(:)); elseif o=="r"|o==1 then n=size(x,1); s=(x-ones(n,1)*mean(x,"r"))./(ones(n,1)*stdev(x,"r")); else n=size(x,2); s=(x-mean(x,"c")*ones(1,n))./(stdev(x,"c")*ones(1,n)); end
endfunction
//@ thrownan|[nonan, idx] = thrownan(x)|The values that are not %nan and their positions.|thrownan([1 %nan 3])
//! disp(thrownan([1 %nan 3])) => 1.   3.
function [y,k]=thrownan(x)
  k=find(~isnan(x)); y=x(k);
endfunction
//@ nand2mean|nand2mean(a, b)|Difference of two means, ignoring %nan; nanmeanf(x,f) is a weighted mean.|nand2mean([1 2 3],[1 %nan 1])
//! disp(nand2mean([1 2 3],[1 %nan 1])) => 1.
function d=nand2mean(a,b)
  d=mean(thrownan(a))-mean(thrownan(b));
endfunction
//@ nfreq|m = nfreq(x)|Distinct values with their counts and relative frequencies.|nfreq([1 1 2])
//! disp(nfreq([1 1 2])) => 2.
function m=nfreq(x)
  v=unique(x(:)); m=[]; n=length(x); for k=1:length(v), c=sum(x(:)==v(k)); m=[m; v(k) c c/n]; end
endfunction
//@ princomp|[lambda, facpr, comprinc] = pca(x)|Principal components of standardized data: eigenvalues with their share, factors and scores. princomp(x) works on centered data.|pca(rand(10,3))
//! [f,s,l]=princomp([1 2;2 4.1;3 5.9;4 8.2]); disp(norm(f'*f-eye(2,2))<1e-10) => T
function [facpr,comprinc,lambda,tsquare]=princomp(x,eco)
  n=size(x,1); c=x-ones(n,1)*mean(x,"r"); [U,S,V]=svd(c/sqrt(n-1)); lambda=svd(c/sqrt(n-1)).^2; facpr=V; comprinc=c*V; tsquare=[];
  for i=1:n, t=0; for j=1:length(lambda), if lambda(j)>1e-14 then t=t+comprinc(i,j)^2/lambda(j); end, end, tsquare=[tsquare;t]; end
endfunction
//@ regress|c = regress(x, y)|Intercept and slope of the least squares line.|regress([1 2 3],[3 5 7])
//! disp(regress([1 2 3],[3 5 7])) => 2.
function c=regress(x,y)
  mx=mean(x(:)); my=mean(y(:)); b=sum((x(:)-mx).*(y(:)-my))/sum((x(:)-mx).^2); c=[my-b*mx; b];
endfunction
//@ samwr|sample(n, x)|Random samples: with replacement (sample), with weights f (samplef(n,x,f)), or numsamp samples without replacement (samwr(size,numsamp,x)).|samwr(2,3,1:5)
//! disp(size(unique(samwr(3,1,1:3)),"*")) => 3.
function s=samwr(m,ns,x)
  s=[]; n=length(x); for k=1:ns, [v,p]=gsort(rand(1,n)); s=[s matrix(x(p(1:m)),-1,1)]; end
endfunction
//@ ftest/ftuneq|[f, p] = ftest(samples)|Fisher ratio for samples in columns, and its p value; ftuneq takes samples of different sizes as separate arguments.|[f,p]=ftest([1 4;2 5;3 6])
//! f=ftest([1 4;2 5;3 6]); disp(f) => 13.5
//! f=ftuneq([1;2;3],[4;5;6]); disp(f) => 13.5
function [f,p]=ftest(s)
  [n,r]=size(s); m=mean(s,"r"); g=mean(s(:)); b=n*sum((m-g).^2)/(r-1); w=sum((s-ones(n,1)*m).^2)/(r*(n-1)); f=b/w; [P,p]=cdff("PQ",f,r-1,r*(n-1));
endfunction
function [f,p]=ftuneq(varargin)
  r=length(varargin); a=[]; b=0; w=0; for k=1:r, a=[a; matrix(varargin(k),-1,1)]; end
  g=mean(a); n=length(a); for k=1:r, x=varargin(k); x=x(:); b=b+length(x)*(mean(x)-g)^2; w=w+sum((x-mean(x)).^2); end
  f=(b/(r-1))/(w/(n-r)); [P,p]=cdff("PQ",f,r-1,n-r);
endfunction
//@ cdfchn/cdffnc/cdfnbn|[P,Q] = cdfchn("PQ", x, df, pnonc)|Noncentral chi-square, noncentral F ("PQ", f, dfn, dfd, pnonc) and negative binomial ("PQ", s, xn, pr, ompr) distributions.|cdfchn("PQ",2,2,0)
//! disp(abs(cdfchn("PQ",2,2,0)-(1-exp(-1)))<1e-10) => T
//! disp(abs(cdffnc("PQ",2,3,7,0)-cdff("PQ",2,3,7))<1e-10) => T
//! disp(cdfnbn("PQ",1,2,0.5,0.5)) => 0.5
function [P,Q]=cdfchn(o,x,df,nc)
  if o<>"PQ" then error("cdfchn: only the PQ option is supported."); end
  P=zeros(x); for q=1:length(x), t=exp(-nc/2); k=0; c=0; while c<1-1e-15 & k<1000, P(q)=P(q)+t*cdfchi("PQ",x(q),df+2*k); c=c+t; k=k+1; t=t*nc/2/k; end, end, Q=1-P;
endfunction
function [P,Q]=cdffnc(o,f,n,d,nc)
  if o<>"PQ" then error("cdffnc: only the PQ option is supported."); end
  if length(f)>1 & length(n)==length(f) & length(f)==max([length(n) length(d) length(nc)]) then P=zeros(f); for q=1:length(f), P(q)=cdffnc(o,f(q),n(q),d(min(q,$)),nc(min(q,$))); end, Q=1-P; return, end
  P=zeros(f); for q=1:length(f), x=n*f(q)/(n*f(q)+d); t=exp(-nc/2); k=0; c=0; while c<1-1e-15 & k<1000, P(q)=P(q)+t*cdfbet("PQ",x,1-x,n/2+k,d/2); c=c+t; k=k+1; t=t*nc/2/k; end, end, Q=1-P;
endfunction
function [P,Q]=cdfnbn(o,s,xn,pr,om)
  if o<>"PQ" then error("cdfnbn: only the PQ option is supported."); end
  P=zeros(s); for q=1:length(s), t=pr^xn; a=t; for k=1:s(q), t=t*(xn+k-1)/k*(1-pr); a=a+t; end, P(q)=a; end, Q=1-P;
endfunction
