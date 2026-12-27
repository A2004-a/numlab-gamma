//@ cat:Statistics and clustering II
//@ pdist|d = pdist(X [,metric [,param]])|Distances between all pairs of rows of X, as a row vector. Metrics: euclidean, squaredeuclidean, seuclidean, mahalanobis, cityblock, minkowski, chebychev, cosine, correlation, hamming, jaccard, canberra, braycurtis.|pdist([0 0;1 0;0 2;1 2])
//! disp(pdist([0 0;1 0;0 2;1 2])) => 1.   2.   2.236068   2.236068   2.   1.
//! disp(pdist([1 0 2;2 4 6;3 7 1],"seuclidean",[0.5 2 1.5])) => 3.8873013   5.3567196   4.1666667
//! disp(pdist([1 0 2;2 4 6;3 7 1],"cityblock")), disp(pdist([1 2;3 5],"minkowski",3)) => 9.   10.   9.\n   3.2710663
//! disp(pdist([1 0;0 1;1 1],"cosine")), disp(pdist([1 0 1;1 1 1],"hamming")) => 1.   0.2928932   0.2928932\n   0.3333333
function d=pdist(X,metric,param)
  if argn(2)<2 then metric="euclidean"; end
  if argn(2)<3 then param=[]; end
  D=%nl_dist(X,X,metric,param); n=size(X,1); d=zeros(1,n*(n-1)/2); k=0;
  for i=1:n-1, d(k+1:k+n-i)=D(i,i+1:n); k=k+n-i; end
endfunction
//@ pdist2|D = pdist2(X, Y [,metric [,param]])|Distances between every row of X and every row of Y.|pdist2([0 0;1 1],[3 4])
//! disp(pdist2([0 0;3 0],[3 4;0 0])) => 5.   0.\n   4.   3.
//! disp(pdist2([1 2 3],[2 4 7],"correlation"),pdist2([1 2],[3 5],"braycurtis"),pdist2([1 2],[3 5],"canberra")) => 0.0066
function D=pdist2(X,Y,metric,param)
  if argn(2)<3 then metric="euclidean"; end
  if argn(2)<4 then param=[]; end
  D=%nl_dist(X,Y,metric,param);
endfunction
function D=%nl_dist(X,Y,metric,param)
  if typeof(metric)=="ce" then c=metric; metric=c{1}; if length(c)>1 then param=c{2}; end, end
  m=size(X,1); n=size(Y,1); p=size(X,2); if size(Y,2)<>p then error("pdist2: X and Y must have the same number of columns."); end
  D=zeros(m,n); metric=convstr(metric,"l");
  select metric
  case {"euclidean","euclid","eu","e"} then q=2;
  case {"squaredeuclidean","sqeuclidean","sqe","sqeuclid"} then q=-2;
  case {"seuclidean","se","s"} then q=2; if param==[] then param=stdev([X],"r"); end, w=matrix(param,1,-1); X=X./(ones(m,1)*w); Y=Y./(ones(n,1)*w);
  case {"mahalanobis","mahal","mah"} then q=2; if param==[] then param=cov(X); end, R=chol(param); X=X/R; Y=Y/R;
  case {"cityblock","city","city block","cblock","cb","c"} then q=1;
  case {"minkowski","mi","m"} then q=3; if param==[] then param=2; end
  case {"chebychev","chebyshev","cheby","cheb","ch"} then q=4;
  case {"cosine","cos"} then q=5;
  case {"correlation","co"} then q=5; X=X-mean(X,"c")*ones(1,p); Y=Y-mean(Y,"c")*ones(1,p);
  case {"hamming","hamm","ha","h"} then q=6;
  case {"jaccard","jacc","ja","j"} then q=7;
  case "canberra" then q=8;
  case "braycurtis" then q=9;
  else error("pdist: unknown metric "+metric); end
  if abs(q)==2 then
    for j=1:p, D=D+(X(:,j)*ones(1,n)-ones(m,1)*Y(:,j)').^2; end, if q==2 then D=sqrt(D); end
  elseif q==1 then for j=1:p, D=D+abs(X(:,j)*ones(1,n)-ones(m,1)*Y(:,j)'); end
  elseif q==3 then for j=1:p, D=D+abs(X(:,j)*ones(1,n)-ones(m,1)*Y(:,j)').^param; end, D=D.^(1/param);
  elseif q==4 then for j=1:p, D=max(D,abs(X(:,j)*ones(1,n)-ones(m,1)*Y(:,j)')); end
  elseif q==5 then nx=sqrt(sum(X.^2,2)); ny=sqrt(sum(Y.^2,2)); D=1-(X*Y')./(nx*ny');
  elseif q==6 then for j=1:p, D=D+bool2s((X(:,j)*ones(1,n))<>(ones(m,1)*Y(:,j)')); end, D=D/p;
  elseif q==7 then
    A=zeros(m,n); for j=1:p, a=X(:,j)*ones(1,n); b=ones(m,1)*Y(:,j)'; o=a<>0|b<>0; A=A+bool2s(o); D=D+bool2s(o&a<>b); end, A(A==0)=1; D=D./A;
  else
    B=zeros(m,n); for j=1:p, a=X(:,j)*ones(1,n); b=ones(m,1)*Y(:,j)'; if q==8 then s=abs(a)+abs(b); s(s==0)=1; D=D+abs(a-b)./s; else D=D+abs(a-b); B=B+abs(a+b); end, end
    if q==9 then B(B==0)=1; D=D./B; end
  end
endfunction
//@ squareform|y = squareform(x [,"tomatrix"|"tovector"])|Convert between the vector of pairwise distances and the square distance matrix.|squareform([1 2 10 3 9 8])
//! disp(squareform([1 2 10 3 9 8])) => 0.   1.    2.   10.\n   1.    0.   3.   9.\n   2.    3.   0.   8.
//! disp(squareform(squareform([1 2 10 3 9 8]))) => 1.   2.   10.   3.   9.   8.
function y=squareform(x,mode)
  if argn(2)<2 then if min(size(x))==1 & ~(length(x)==1 & x(1)==0) then mode="tomatrix"; else mode="tovector"; end, end
  if mode=="tomatrix" then
    n=(1+sqrt(1+8*length(x)))/2; if n<>round(n) then error("squareform: the vector must have n*(n-1)/2 elements."); end
    y=zeros(n,n); k=0; x=matrix(x,1,-1); for i=1:n-1, y(i,i+1:n)=x(k+1:k+n-i); k=k+n-i; end, y=y+y';
  else n=size(x,1); y=zeros(1,n*(n-1)/2); k=0; for i=1:n-1, y(k+1:k+n-i)=x(i,i+1:n); k=k+n-i; end, end
endfunction
//@ linkage|z = linkage(x [,method [,metric]])|Hierarchical clustering tree: each row gives the two merged clusters and their distance. Methods: single, complete, average, weighted, centroid, median, ward.|linkage([2 8 0;1 9 9;3 4 2;8 1 6;5 5 5;7 2 1])
//! disp(linkage([2 8 0;1 9 9;3 4 2;8 1 6;5 5 5;7 2 1])) => 3.   5.    3.7416574\n   1.   7.    4.5825757\n   6.   8.    4.5825757\n   4.   9.    5.0990195\n   2.   10.   6.9282032
//! disp(linkage([2 8 0;1 9 9;3 4 2;8 1 6;5 5 5;7 2 1],"average","cityblock")) => 8.   9.    11.166667\n   2.   10.   15.2
//! disp(linkage([2 8 0;1 9 9;3 4 2;8 1 6;5 5 5;7 2 1],"average",{"minkowski",3})) => 4.   8.    5.1802944\n   1.   9.    6.4984308\n   2.   10.   8.4813034
//! x=[0 0;0 1;5 5;5 7]; disp(linkage(x,"ward")), disp(linkage(x,"centroid")) => 5.   6.
function z=linkage(x,method,metric)
  if argn(2)<2 then method="single"; end
  if argn(2)<3 then metric="euclidean"; end
  if min(size(x))==1 & max(size(x))>1 then D=squareform(x,"tomatrix"); else D=%nl_dist(x,x,metric,[]); end
  n=size(D,1); z=zeros(n-1,3); id=1:n; sz=ones(1,n); sq=or(method==["centroid","median","ward"]); if sq then D=D.^2; end
  for i=1:n, D(i,i)=%inf; end
  for k=1:n-1
    m=size(D,1); [v,ij]=min(D); /* the first pair in row order */
    [r,c]=find(D==v&~tril(ones(m,m))); [q,o]=min(r*m+c); i=r(o); j=c(o); a=D(i,:); b=D(j,:); ni=sz(i); nj=sz(j);
    select method
    case "single" then d=min(a,b);
    case "complete" then d=max(a,b);
    case "average" then d=(ni*a+nj*b)/(ni+nj);
    case "weighted" then d=(a+b)/2;
    case "centroid" then d=(ni*a+nj*b)/(ni+nj)-ni*nj*v/(ni+nj)^2;
    case "median" then d=(a+b)/2-v/4;
    case "ward" then d=((ni+sz).*a+(nj+sz).*b-sz*v)./(ni+nj+sz);
    else error("linkage: unknown method "+method); end
    if sq then v=sqrt(max(0,v)); end
    z(k,:)=[gsort([id(i) id(j)],"g","i") v]; keep=setdiff(1:m,[i j]);
    D=[D(keep,keep) d(keep)';d(keep) %inf]; id=[id(keep) n+k]; sz=[sz(keep) ni+nj];
  end
endfunction
//@ agglomerative|labels = agglomerative(x, n_clusters [,method [,metric]])|Cluster labels (from 0) after merging the closest clusters until n_clusters remain. x may be data, distances or a linkage matrix.|agglomerative([0 0;0.2 0.1;5 5;5.2 5.1],2,"ward")
//! x=[0 0;0.2 0.1;-0.1 0.2;5 5;5.2 5.1;10 0;10.2 0.1]; l=agglomerative(x,3,"ward"); disp(l'), disp(size(unique(l),"*")) => 3.
//! x=[0 0;0.2 0.1;5 5;5.2 5.1]; l=agglomerative(linkage(x),2); disp(l(1)==l(2)&l(3)==l(4)&l(1)<>l(3)) => T
function labels=agglomerative(x,k,method,metric)
  if argn(2)<3 then method="single"; end
  if argn(2)<4 then metric="euclidean"; end
  isz=size(x,2)==3 & size(x,1)>=1; if isz then n=size(x,1)+1; for i=1:n-1, isz=isz&x(i,1)<x(i,2)&x(i,2)<n+i&x(i,1)>=1&x(i,1)==round(x(i,1))&x(i,2)==round(x(i,2)); end, end
  if isz then z=x; else z=linkage(x,method,metric); end
  n=size(z,1)+1; if k<1|k>n then error("agglomerative: the number of clusters must be between 1 and "+string(n)+"."); end
  own=1:n; for i=1:n-k, own(own==z(i,1)|own==z(i,2))=n+i; end
  u=unique(own); labels=zeros(n,1); for i=1:length(u), labels(own==u(i))=i-1; end
endfunction
//@ dbscan|[labels, core_idx] = dbscan(X, eps, min_samples [,metric [,param]])|Density-based clusters. Points that belong to no cluster get the label -1.|dbscan([0 0;0 0.1;0.1 0;5 5;5 5.1;5.1 5;9 0],0.5,3)
//! [l,c]=dbscan([0 0;0 0.1;0.1 0;5 5;5 5.1;5.1 5;9 0],0.5,3); disp(l'), disp(matrix(c,1,-1)) => 0.   0.   0.   1.   1.   1.  -1.\n   1.   2.   3.   4.   5.   6.
function [labels,core]=dbscan(X,ep,ms,metric,param)
  if argn(2)<2 then ep=0.5; end
  if argn(2)<3 then ms=5; end
  if argn(2)<4 then metric="euclidean"; end
  if argn(2)<5 then param=[]; end
  N=%nl_dist(X,X,metric,param)<=ep; n=size(X,1); isc=sum(bool2s(N),2)>=ms; labels=-ones(n,1); core=find(isc); k=0;
  for i=core
    if labels(i)>=0 then continue, end
    front=i; labels(i)=k;
    while front<>[]
      hit=sum(bool2s(N(front,:)),1)>0; new=find(hit&(labels'<0)); labels(new)=k; front=[]; if new<>[] then front=new(find(isc(new))); end
    end
    k=k+1;
  end
endfunction
//@ kmeans|[idx, c] = kmeans(X, k)|k clusters that minimize the squared distances to their centers.|[i,c]=kmeans([0 0;0 1;9 9;9 8],2)
//! rand("seed",1); [i,c]=kmeans([0 0;0 1;9 9;9 8],2); disp(i(1)==i(2)&i(3)==i(4)&i(1)<>i(3)), disp(gsort(c,"r","i")) => T\n   0.   0.5\n   9.   8.5
function [idx,c]=kmeans(X,k)
  n=size(X,1); if k<1|k>n then error("kmeans: k must be between 1 and the number of rows."); end
  best=%inf;
  for run=1:5
    q=int(rand()*n)+1; C=X(q,:); /* spread the starting centers */
    for j=2:k, d=min(%nl_dist(X,C,"sqe",[]),"c"); s=sum(d); if s==0 then q=j; else q=find(cumsum(d)>=rand()*s,1); if q==[] then q=n; end, end, C=[C;X(q,:)]; end
    old=[];
    for it=1:200
      [d,id]=min(%nl_dist(X,C,"sqe",[]),"c"); if isequal(id,old) then break, end, old=id;
      for j=1:k, w=find(id==j); if w<>[] then C(j,:)=mean(X(w,:),"r"); else [v,f]=max(d); C(j,:)=X(f(1),:); d(f(1))=0; end, end
    end
    s=sum(d); if s<best then best=s; idx=id; c=C; end
  end
endfunction
//@ silhouette|s = silhouette(X, labels [,metric [,param]])|Silhouette coefficient of every sample, from -1 (wrong cluster) to 1 (well separated).|silhouette([0 0;0 1;9 9;9 8],[1 1 2 2])
//! s=silhouette([0;1;10;12],[1 1 2 2]); disp(s') => 0.9090909   0.9   0.7894737   0.826087
function s=silhouette(X,labels,metric,param)
  if argn(2)<3 then metric="euclidean"; end
  if argn(2)<4 then param=[]; end
  D=%nl_dist(X,X,metric,param); n=size(X,1); u=matrix(unique(labels),1,-1); labels=matrix(labels,1,-1); s=zeros(n,1);
  if length(u)<2 then error("silhouette: at least two clusters are needed."); end
  M=zeros(n,length(u)); cnt=zeros(u); for k=1:length(u), w=find(labels==u(k)); cnt(k)=length(w); M(:,k)=sum(D(:,w),2); end
  for i=1:n, k=find(u==labels(i)); a=0; if cnt(k)>1 then a=M(i,k)/(cnt(k)-1); end, o=setdiff(1:length(u),k); b=min(M(i,o)./cnt(o)); if max(a,b)>0 then s(i)=(b-a)/max(a,b); end, end
endfunction
//@ estimate_bandwidth|bw = estimate_bandwidth(X [,quantile, n_samples, random_state])|Neighborhood radius for meanshift, from the distances to the nearest neighbors.|estimate_bandwidth([0 0;0 1;1 0;5 5;5 6;6 5])
//! disp(estimate_bandwidth([0;1;2;3],0.5)) => 1.
function bw=estimate_bandwidth(X,q,ns,seed)
  if argn(2)<2 then q=0.3; end
  if argn(2)<3 then ns=min(500,size(X,1)); end
  if argn(2)>3 then if seed>=0 then rand("seed",seed); end, end
  n=size(X,1); if ns<n then [v,p]=gsort(rand(n,1)); X=X(p(1:ns),:); n=ns; end
  k=max(1,int(n*q)); D=gsort(%nl_dist(X,X,"e",[]),"c","i"); bw=mean(D(:,k)); if k==1 then bw=mean(D(:,min(2,n))); end
endfunction
//@ meanshift|[centers, labels] = meanshift(X [,bandwidth [,opts]])|Clusters found by moving points towards the local mean. opts: max_iter, kernel ("flat" or "gaussian"), seeds, bin_seeding, min_bin_freq.|[c,l]=meanshift([0 0;0 1;1 0;8 8;8 9;9 8],3)
//! [c,l]=meanshift([0 0;0 1;1 0;8 8;8 9;9 8],3); disp(size(c)), disp(l(1)==l(3)&l(4)==l(6)&l(1)<>l(4)) => 2.   2.\n  T
function [centers,labels]=meanshift(X,bw,opts)
  if argn(2)<2 then bw=[]; end
  if bw==[] then bw=estimate_bandwidth(X); end
  mi=300; ker="flat"; S=X;
  if argn(2)>2 then
    if isfield(opts,"max_iter") then mi=opts.max_iter; end, if isfield(opts,"kernel") then ker=opts.kernel; end, if isfield(opts,"seeds") then S=opts.seeds; end
    if isfield(opts,"bin_seeding") then if opts.bin_seeding then
      B=round(X/bw); f=1; if isfield(opts,"min_bin_freq") then f=opts.min_bin_freq; end
      S=[]; done=zeros(size(B,1),1); for i=1:size(B,1), if ~done(i) then w=find(and(B==ones(size(B,1),1)*B(i,:),"c")); done(w)=1; if length(w)>=f then S=[S;B(i,:)*bw]; end, end, end
    end, end
  end
  m=size(S,1); C=S; cnt=zeros(m,1);
  for i=1:m
    x=S(i,:);
    for it=1:mi
      d=%nl_dist(x,X,"e",[]); if ker=="gaussian" then w=exp(-0.5*(d/bw).^2); else w=bool2s(d<=bw); end
      if sum(w)==0 then break, end, y=(w*X)/sum(w); if norm(y-x)<1e-3*bw then x=y; break, end, x=y;
    end
    C(i,:)=x; cnt(i)=sum(bool2s(%nl_dist(x,X,"e",[])<=bw));
  end
  [v,o]=gsort(cnt); C=C(o,:); centers=[];
  for i=1:m, if centers==[] then centers=C(i,:); elseif min(%nl_dist(C(i,:),centers,"e",[]))>=bw then centers=[centers;C(i,:)]; end, end
  [d,labels]=min(%nl_dist(X,centers,"e",[]),"c");
endfunction
//@ cmoment|mom = cmoment(x, ord [,"r"|"c"])|Central moment of the given order, of all elements or by columns or rows.|cmoment([1 2;3 5],2)
//! x=[0.2113249 0.0002211 0.6653811;0.7560439 0.3303271 0.6283918]; disp(cmoment(x,2,"r")) => 7.418D-02   2.724D-02   3.421D-04
//! disp(cmoment([1 2 3 6],3)) => 4.5
function mom=cmoment(x,ord,o)
  if argn(2)<3 then o="*"; end
  if o==1 then o="r"; elseif o==2 then o="c"; end
  select o
  case "*" then mom=mean((x-mean(x)).^ord);
  case "r" then mom=mean((x-ones(size(x,1),1)*mean(x,"r")).^ord,"r");
  case "c" then mom=mean((x-mean(x,"c")*ones(1,size(x,2))).^ord,"c"); end
endfunction
//@ nanreglin|[a, b] = nanreglin(x, y)|Linear regression y = a*x + b that ignores the points with missing values.|[a,b]=nanreglin([1 2 %nan 4],[3 5 7 9])
//! [a,b]=nanreglin([1 2 %nan 4 5],[3 5 7 9 %nan]); disp([a b]) => 2.   1.
function [a,b]=nanreglin(x,y)
  k=find(~isnan(sum([x;y],"r"))); [a,b]=reglin(x(:,k),y(:,k));
endfunction
//@ cdftnc|[P, Q] = cdftnc("PQ", T, Df, Pnonc); T = cdftnc("T", Df, Pnonc, P, Q); Df = cdftnc("Df", Pnonc, P, Q, T); Pnonc = cdftnc("Pnonc", P, Q, T, Df)|Distribution function of the non-central Student t distribution, and its inverses.|cdftnc("PQ",5,2,1)
//! [P,Q]=cdftnc("PQ",5,2,1); disp(P), disp(P+Q) => 0.9301738\n   1.
//! T=cdftnc("T",10,2,0.7,0.3); [P,Q]=cdftnc("PQ",T,10,2); disp(P) => 0.7
//! disp(abs(cdftnc("Pnonc",0.9301738,0.0698262,5,2)-1)<1e-5), disp(abs(cdftnc("Df",1,0.9301738,0.0698262,5)-2)<1e-5) => T\n T
//! disp(cdftnc("PQ",[-1 0 1],5,0)) => 0.1816087   0.5   0.8183913
function [r,q]=cdftnc(o,a,b,c,d)
  q=[]; N=max([size(a,"*") size(b,"*") size(c,"*")]);
  ref=a; if size(b,"*")==N then ref=b; end, if size(a,"*")==N then ref=a; end
  a=a(:).*ones(N,1); b=b(:).*ones(N,1); c=c(:).*ones(N,1); if argn(2)>4 then d=d(:).*ones(N,1); end
  r=zeros(N,1);
  for i=1:N
    select o
    case "PQ" then r(i)=%nl_nct(a(i),b(i),c(i));
    case "T" then lo=-1; hi=1; while %nl_nct(lo,a(i),b(i))>c(i), lo=lo*2; end, while %nl_nct(hi,a(i),b(i))<c(i), hi=hi*2; end
      for k=1:100, m=(lo+hi)/2; if %nl_nct(m,a(i),b(i))<c(i) then lo=m; else hi=m; end, if hi-lo<1e-13*max(1,abs(m)) then break, end, end, r(i)=(lo+hi)/2;
    case "Pnonc" then lo=-1; hi=1; while %nl_nct(c(i),d(i),lo)<a(i), lo=lo*2; end, while %nl_nct(c(i),d(i),hi)>a(i), hi=hi*2; end
      for k=1:100, m=(lo+hi)/2; if %nl_nct(c(i),d(i),m)>a(i) then lo=m; else hi=m; end, if hi-lo<1e-13*max(1,abs(m)) then break, end, end, r(i)=(lo+hi)/2;
    case "Df" then lo=1e-3; hi=1; s=sign(%nl_nct(d(i),1e3,a(i))-%nl_nct(d(i),0.1,a(i))); while s*(%nl_nct(d(i),hi,a(i))-b(i))<0 & hi<1e6, hi=hi*2; end
      for k=1:100, m=(lo+hi)/2; if s*(%nl_nct(d(i),m,a(i))-b(i))<0 then lo=m; else hi=m; end, if hi-lo<1e-12*m then break, end, end, r(i)=(lo+hi)/2;
    else error("cdftnc: the first argument must be PQ, T, Df or Pnonc."); end
  end
  if size(r,"*")==size(ref,"*") then r=matrix(r,size(ref,1),size(ref,2)); end
  if o=="PQ" then q=1-r; end
endfunction
function p=%nl_nct(t,v,d)
  if t<0 then p=1-%nl_nct(-t,v,-d); return, end
  p=0.5*erfc(d/sqrt(2)); if t==0 then return, end
  x=t^2/(v+t^2); L=d^2/2; K=int(L+12*sqrt(L+4)+30); j=0:K; lg=-L+j*log(max(L,1e-300))-gammaln(j+1); if L==0 then lg=[0 -%inf*ones(1,K)]; end
  pj=exp(lg); lq=-L+j*log(max(L,1e-300))-gammaln(j+1.5); if L==0 then lq=[-gammaln(1.5) -%inf*ones(1,K)]; end, qj=d/sqrt(2)*exp(lq);
  I1=cdfbet("PQ",x*ones(j),(1-x)*ones(j),j+0.5,v/2*ones(j)); I2=cdfbet("PQ",x*ones(j),(1-x)*ones(j),j+1,v/2*ones(j));
  p=p+0.5*sum(pj.*I1+qj.*I2);
endfunction
//@ show_pca|show_pca(lambda, facpr [,N])|Correlation circle and share of variance of a principal component analysis.|[c,s,l]=pca(rand(20,4)); show_pca(l,c)
//! [c,s,l]=pca(rand(20,4)); show_pca(l,c); f=gcf(); disp(size(f.children)) => 2.
function show_pca(lambda,facpr,N)
  if argn(2)<3 then N=[1 2]; end
  v=lambda(:,1); p=length(v); subplot(1,2,1); t=linspace(0,2*%pi,100); plot(cos(t),sin(t),"k"); x=facpr(:,N(1))*sqrt(v(N(1))); y=facpr(:,N(2))*sqrt(v(N(2))); plot(x,y,"bo");
  for i=1:length(x), xstring(x(i),y(i),"X"+string(i)); end
  title("Correlation circle"); xlabel("Axis "+string(N(1))); ylabel("Axis "+string(N(2)));
  subplot(1,2,2); bar(v/sum(v)); plot((1:p)',cumsum(v)/sum(v),"r-o"); title("Eigenvalues (share of the total)");
endfunction
