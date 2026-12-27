//@ cat:Optimization (simplex and optimization objects)
//@ optimsimplex_new|s = optimsimplex_new(coords [, fun [, data]]) or optimsimplex_new(method, x0 [, fun, ...])|New simplex object. Methods: "axes", "spendley", "pfeffer", "randbounds" and "oriented".|optimsimplex_getallx(optimsimplex_new("axes",[1 1]))
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_computefv(optimsimplex_new([0 0;1 0;0 2]),sq); disp(s.fv'), disp(s.nbve) => 2.   1.   2.\n 3.
//! s=optimsimplex_new("axes",[1 1],[],2); disp(s.x) => 1.   1.\n 3.   1.\n 1.   3.
//! s=optimsimplex_new("spendley",[0 0]); x=s.x; disp(abs(norm(x(2,:))-1)<1e-12 & abs(norm(x(3,:)-x(2,:))-1)<1e-12) => T
//! s=optimsimplex_new("pfeffer",[2 0]); disp(s.x) => 2.   0.\n 2.1   0.\n 2.   0.0075
//! function y=sq(x), y=sum(x), endfunction; s=optimsimplex_new("randbounds",[0 0],sq,[-1 -1],[1 1],5); disp(size(s.x)), disp(max(abs(s.x))<=1) => 5.   2.\n T
//! function [y,d]=sq(x,d), y=sum(x); d=d+1; endfunction; [s,d]=optimsimplex_new([0 0;1 0;0 2],sq,0); disp(d) => 3.
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); s=optimsimplex_sort(s); t=optimsimplex_new("oriented",s,sq); disp(optimsimplex_size(t,"sigmaplus")<=optimsimplex_size(s,"sigmaplus")) => T
function [s,data]=optimsimplex_new(varargin)
  n=length(varargin); data=[]; s=tlist(["TSIMPLEX","verbose","x","fv","n","nbve"],0,[],[],0,0); if n==0 then return; end
  a=varargin(1); if type(a)<>10 then if size(a,1)<size(a,2)+1 then error("optimsimplex_new: the coordinates need at least n+1 rows"); end, [s,data]=%nl_osx(s,a,varargin,2); return; end
  if a=="oriented" then b=varargin(2); x=b.x; m=b.n; g=optimsimplex_gradientfv(b); g=g(:)'; sg=optimsimplex_size(b,"sigmaminus"); d=sign(g); d(d==0)=1; X=x(1,:); for k=1:m, v=x(1,:); v(k)=v(k)-sg*d(k)*0.5; X=[X;v]; end, [s,data]=%nl_osx(s,X,varargin,3); return; end
  x0=matrix(varargin(2),1,-1); m=length(x0); X=x0; p=[]; if n>3 then p=varargin(4); end
  select a
  case "axes" then if p==[] then p=1; end, if length(p)==1 then p=p*ones(1,m); end, for k=1:m, v=x0; v(k)=v(k)+p(k); X=[X;v]; end, nx=5;
  case "spendley" then if p==[] then p=1; end, c=p/(m*sqrt(2)); A=c*(m-1+sqrt(m+1)); B=c*(sqrt(m+1)-1); for k=1:m, v=x0+B; v(k)=x0(k)+A; X=[X;v]; end, nx=5;
  case "pfeffer" then if p==[] then p=0.05; end, z=0.0075; if n>4 then z=varargin(5); end, for k=1:m, v=x0; if v(k)==0 then v(k)=z; else v(k)=v(k)*(1+p); end, X=[X;v]; end, nx=6;
  case "randbounds" then lo=matrix(p,1,-1); hi=matrix(varargin(5),1,-1); q=m+1; if n>5 then q=varargin(6); end, for k=2:q, X=[X;lo+rand(1,m).*(hi-lo)]; end, nx=7;
  else error("optimsimplex_new: unknown method "+a); end
  L=list(X); if n>2 then L(2)=varargin(3); end, if n>=nx then L(3)=varargin(nx); end, [s,data]=%nl_osx(s,X,L,2);
endfunction
function [s,data]=%nl_osx(s,X,L,k)
  s.x=X; s.n=size(X,2); s.nbve=size(X,1); data=[]; if length(L)<k then return; end, f=L(k); if type(f)==1 then return; end
  if length(L)>k then [s,data]=optimsimplex_computefv(s,f,L(k+1)); else s=optimsimplex_computefv(s,f); end
endfunction
//@ optimsimplex_computefv/optimsimplex_compsomefv|[s, data] = optimsimplex_computefv(s, fun [, data]) ; optimsimplex_compsomefv(s, fun, indices [, data])|Computes the function values at all the vertices, or at some of them.|function y=sq(x),y=sum(x.^2),endfunction; s=optimsimplex_computefv(optimsimplex_new([0 0;1 0;0 2]),sq)
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); s=optimsimplex_setallfv(s,[0;0;0]); s=optimsimplex_compsomefv(s,sq,[1 3]); disp(s.fv') => 2.   0.   2.
function [s,data]=optimsimplex_computefv(s,fun,data)
  if argn(2)<3 then s=optimsimplex_compsomefv(s,fun,1:s.nbve); data=[]; else [s,data]=optimsimplex_compsomefv(s,fun,1:s.nbve,data); end
endfunction
function [s,data]=optimsimplex_compsomefv(s,fun,ind,data)
  x=s.x; fv=s.fv; if fv==[] then fv=zeros(s.nbve,1); end
  for k=matrix(ind,1,-1), if argn(2)<4 then fv(k)=%nl_cal(fun,x(k,:)); else [y,data]=fun(x(k,:),data); fv(k)=y; end, end, s.fv=fv; if argn(2)<4 then data=[]; end
endfunction
//@ optimsimplex_getx/optimsimplex_getfv/optimsimplex_getve/optimsimplex_getn/optimsimplex_getnbve/optimsimplex_getallx/optimsimplex_getallfv/optimsimplex_getall|optimsimplex_getx(s, ive) ; optimsimplex_getallx(s) ...|Reads the vertices, the function values or the sizes of a simplex.|optimsimplex_getx(optimsimplex_new([0 0;1 0;0 2]),2)
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); disp(optimsimplex_getx(s,2)), disp(optimsimplex_getfv(s,2)), v=optimsimplex_getve(s,3); disp(v.x), disp([optimsimplex_getn(s) optimsimplex_getnbve(s)]), disp(optimsimplex_getall(s)), disp(size(optimsimplex_getallx(s))), disp(optimsimplex_getallfv(s)) => 1.   0.\n 1.\n 0.   2.\n 2.   3.\n 2.   0.   0.\n 1.   1.   0.\n 2.   0.   2.\n 3.   2.\n 2.   1.   2.
function x=optimsimplex_getx(s,i)
  x=s.x; x=x(i,:);
endfunction
function f=optimsimplex_getfv(s,i)
  f=s.fv; f=f(i);
endfunction
function v=optimsimplex_getve(s,i)
  v=tlist(["TSIMPLEXVERTEX","n","x","fv"],s.n,optimsimplex_getx(s,i),optimsimplex_getfv(s,i));
endfunction
function n=optimsimplex_getn(s)
  n=s.n;
endfunction
function n=optimsimplex_getnbve(s)
  n=s.nbve;
endfunction
function x=optimsimplex_getallx(s)
  x=s.x;
endfunction
function f=optimsimplex_getallfv(s)
  f=matrix(s.fv,1,-1);
endfunction
function m=optimsimplex_getall(s)
  m=[matrix(s.fv,-1,1) s.x];
endfunction
//@ optimsimplex_setx/optimsimplex_setfv/optimsimplex_setve/optimsimplex_setn/optimsimplex_setnbve/optimsimplex_setallx/optimsimplex_setallfv/optimsimplex_setall|s = optimsimplex_setx(s, ive, x) ; optimsimplex_setve(s, ive, fv, x) ...|Changes the vertices, the function values or the sizes of a simplex.|s=optimsimplex_setx(optimsimplex_new([0 0;1 0;0 2]),2,[5 5])
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); s=optimsimplex_setx(s,2,[5 5]); s=optimsimplex_setfv(s,1,9); s=optimsimplex_setve(s,3,7,[4 4]); disp(optimsimplex_getall(s)), s=optimsimplex_setall(s,[1 2 3;4 5 6;7 8 9]); disp(s.fv'), disp(s.x(3,:)) => 9.   0.   0.\n 1.   5.   5.\n 7.   4.   4.\n 1.   4.   7.\n 8.   9.
//! s=optimsimplex_new(); s=optimsimplex_setn(s,1); s=optimsimplex_setnbve(s,2); s=optimsimplex_setallx(s,[1;2]); s=optimsimplex_setallfv(s,[3 4]); optimsimplex_check(s); disp(s.fv') => 3.   4.
function s=optimsimplex_setx(s,i,x)
  X=s.x; X(i,:)=matrix(x,1,-1); s.x=X;
endfunction
function s=optimsimplex_setfv(s,i,f)
  F=s.fv; F(i)=f; s.fv=F(:);
endfunction
function s=optimsimplex_setve(s,i,f,x)
  s=optimsimplex_setfv(optimsimplex_setx(s,i,x),i,f);
endfunction
function s=optimsimplex_setn(s,n)
  s.n=n;
endfunction
function s=optimsimplex_setnbve(s,n)
  s.nbve=n;
endfunction
function s=optimsimplex_setallx(s,x)
  s.x=x; s.nbve=size(x,1); s.n=size(x,2);
endfunction
function s=optimsimplex_setallfv(s,f)
  s.fv=matrix(f,-1,1);
endfunction
function s=optimsimplex_setall(s,m)
  s.fv=m(:,1); s.x=m(:,2:$); s.nbve=size(m,1); s.n=size(m,2)-1;
endfunction
//@ optimsimplex_center/optimsimplex_xbar/optimsimplex_dirmat/optimsimplex_deltafv/optimsimplex_deltafvmax/optimsimplex_fvmean/optimsimplex_fvstdev/optimsimplex_fvvariance|optimsimplex_center(s) ; optimsimplex_xbar(s [, excluded]) ...|Center, centroid without the excluded vertices, direction matrix and statistics of the function values.|optimsimplex_center(optimsimplex_new([0 0;1 0;0 2]))
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); s=optimsimplex_setallfv(s,[1 2 6]); disp(optimsimplex_center(s)), disp(optimsimplex_xbar(s)), disp(optimsimplex_dirmat(s)), disp(optimsimplex_deltafv(s)'), disp(optimsimplex_deltafvmax(s)), disp(optimsimplex_fvmean(s)), disp(optimsimplex_fvvariance(s)), disp(optimsimplex_fvstdev(s)) => 0.3333333   0.6666667\n 0.5   0.\n 1.   0.\n 0.   2.\n 1.   5.\n 5.\n 3.\n 7.\n 2.6457513
function c=optimsimplex_center(s)
  c=mean(s.x,"r");
endfunction
function c=optimsimplex_xbar(s,ex)
  if argn(2)<2 then ex=s.nbve; end, k=setdiff(1:s.nbve,ex); x=s.x; c=mean(x(k,:),"r"); if length(k)==1 then c=x(k,:); end
endfunction
function D=optimsimplex_dirmat(s)
  x=s.x; D=(x(2:s.nbve,:)-ones(s.nbve-1,1)*x(1,:))';
endfunction
function d=optimsimplex_deltafv(s)
  f=s.fv; d=f(2:$)-f(1);
endfunction
function d=optimsimplex_deltafvmax(s)
  f=s.fv; d=f($)-f(1);
endfunction
function m=optimsimplex_fvmean(s)
  m=mean(s.fv);
endfunction
function v=optimsimplex_fvvariance(s)
  v=variance(s.fv);
endfunction
function v=optimsimplex_fvstdev(s)
  v=stdev(s.fv);
endfunction
//@ optimsimplex_size/optimsimplex_sort/optimsimplex_check/optimsimplex_destroy|optimsimplex_size(s [, method])|Size of the simplex ("sigmaplus", "sigmaminus", "Nash", "diameter"), sort by function value, consistency check, and release.|optimsimplex_size(optimsimplex_new([0 0;1 0;0 2]))
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); disp(optimsimplex_size(s)), disp(optimsimplex_size(s,"sigmaminus")), disp(optimsimplex_size(s,"Nash")), disp(optimsimplex_size(s,"diameter")), t=optimsimplex_sort(s); disp(t.fv'), disp(t.x(1,:)), t=optimsimplex_destroy(t); disp(t.x) => 2.\n 1.\n 3.\n 2.236068\n 1.   2.   2.\n 1.   0.\n []
//! s=optimsimplex_new([0 0;1 0;0 2]); s.nbve=4; try, optimsimplex_check(s); catch, disp(lasterror()), end => rows
function z=optimsimplex_size(s,method)
  if argn(2)<2 then method="sigmaplus"; end, x=s.x; n=s.nbve; d=x(2:n,:)-ones(n-1,1)*x(1,:);
  select method, case "sigmaplus" then z=max(sqrt(sum(d.^2,"c"))); case "sigmaminus" then z=min(sqrt(sum(d.^2,"c"))); case "Nash" then z=sum(sum(abs(d),"c")); case "diameter" then z=0; for i=1:n, for j=i+1:n, z=max(z,norm(x(i,:)-x(j,:))); end, end, else error("optimsimplex_size: unknown method "+method); end
endfunction
function s=optimsimplex_sort(s)
  [f,k]=gsort(s.fv,"g","i"); x=s.x; s.fv=f; s.x=x(k,:);
endfunction
function optimsimplex_check(s)
  if size(s.x,1)<>s.nbve then error("optimsimplex_check: the number of rows of x is not the number of vertices"); end, if size(s.x,2)<>s.n then error("optimsimplex_check: the number of columns of x is not n"); end
  if s.fv<>[] then if size(s.fv,1)<>s.nbve | size(s.fv,2)<>1 then error("optimsimplex_check: the size of fv is wrong"); end, end
endfunction
function s=optimsimplex_destroy(s)
  s.x=[]; s.fv=[]; s.n=0; s.nbve=0;
endfunction
//@ optimsimplex_reflect/optimsimplex_shrink/optimsimplex_gradientfv|s = optimsimplex_reflect(s, fun [, data]) ; optimsimplex_shrink(s, fun [, sigma [, data]]) ; g = optimsimplex_gradientfv(s [, fun, method [, data]])|Reflection about the first vertex, shrink toward it, and simplex gradient ("forward" or "centered").|function y=sq(x),y=sum(x.^2),endfunction; optimsimplex_gradientfv(optimsimplex_new([0 0;1 0;0 2],sq))
//! function y=sq(x), y=sum((x-1).^2), endfunction; s=optimsimplex_new([0 0;1 0;0 2],sq); r=optimsimplex_reflect(s,sq); disp(r.x), t=optimsimplex_shrink(s,sq); disp(t.x), disp(t.fv'), disp(optimsimplex_gradientfv(s)'), disp(optimsimplex_gradientfv(s,sq,"centered")') => 0.   0.\n -1.   0.\n 0.  -2.\n 0.   0.\n 0.5   0.\n 0.   1.\n 2.   1.25   1.\n -1.   0.\n -2.  -2.
function [r,data]=optimsimplex_reflect(s,fun,data)
  x=s.x; r=s; X=2*ones(s.nbve,1)*x(1,:)-x; r.x=X; k=2:s.nbve; if argn(2)<3 then r=optimsimplex_compsomefv(r,fun,k); data=[]; else [r,data]=optimsimplex_compsomefv(r,fun,k,data); end
endfunction
function [s,data]=optimsimplex_shrink(s,fun,sigma,data)
  if argn(2)<3 then sigma=0.5; end, x=s.x; k=2:s.nbve; x(k,:)=(1-sigma)*ones(length(k),1)*x(1,:)+sigma*x(k,:); s.x=x; if argn(2)<4 then s=optimsimplex_compsomefv(s,fun,k); data=[]; else [s,data]=optimsimplex_compsomefv(s,fun,k,data); end
endfunction
function [g,data]=optimsimplex_gradientfv(s,fun,method,data)
  n=argn(2); if n<3 then method="forward"; end, if n<4 then data=[]; end, g=optimsimplex_dirmat(s)'\matrix(optimsimplex_deltafv(s),-1,1); if method=="centered" then if n<4 then r=optimsimplex_reflect(s,fun); else [r,data]=optimsimplex_reflect(s,fun,data); end, g=(g+optimsimplex_dirmat(r)'\matrix(optimsimplex_deltafv(r),-1,1))/2; end
endfunction
//@ optimbase_new/optimbase_configure/optimbase_cget|opt = optimbase_new() ; opt = optimbase_configure(opt, key, value) ; optimbase_cget(opt, key)|Creates and configures an optimization object. Keys: -x0, -function, -maxiter, -maxfunevals, -tolxrelative, -boundsmin, -boundsmax, -nbineqconst, -outputcommand, -storehistory, ...|o=optimbase_configure(optimbase_new(),"-maxiter",50)
//! o=optimbase_new(); disp(optimbase_cget(o,"-maxiter")), o=optimbase_configure(o,"-maxiter",7); disp(optimbase_cget(o,"-maxiter")), try, optimbase_cget(o,"-zz"); catch, disp(lasterror()), end => 100.\n 7.\n "optimbase_cget: Unknown key -zz"
function o=optimbase_new()
  o=tlist(["TOPTIM","x0","maxfunevals","maxiter","tolfunabsolute","tolfunrelative","tolfunmethod","tolxabsolute","tolxrelative","tolxmethod","function","nbineqconst","numberofvariables","boundsmin","boundsmax","verbose","verbosetermination","logfile","logstartup","withderivatives","storehistory","outputcommand","fopt","xopt","fx0","iterations","funevals","status","historyxopt","historyfopt"],[],100,100,0,%eps,%f,0,sqrt(%eps),%t,"",0,0,[],[],0,0,"",%f,%f,%f,"",0,[],0,0,0,"",list(),[]);
endfunction
function o=optimbase_configure(o,key,value)
  %nl_okey(key,"optimbase_configure",%nl_ocfg()); k=part(key,2:length(key)); if k=="x0" then value=matrix(value,-1,1); if o.numberofvariables==0 then o.numberofvariables=length(value); end, end, o(k)=value;
endfunction
function v=optimbase_cget(o,key)
  %nl_okey(key,"optimbase_cget",%nl_ocfg()); k=part(key,2:length(key)); v=o(k);
endfunction
function %nl_okey(key,fn,keys)
  if ~or("-"+keys==key) then error(fn+": Unknown key "+key); end
endfunction
function k=%nl_ocfg()
  k=["x0","maxfunevals","maxiter","tolfunabsolute","tolfunrelative","tolfunmethod","tolxabsolute","tolxrelative","tolxmethod","function","nbineqconst","numberofvariables","boundsmin","boundsmax","verbose","verbosetermination","logfile","withderivatives","storehistory","outputcommand"];
endfunction
function k=%nl_ogs()
  k=["fopt","xopt","fx0","iterations","funevals","status","historyxopt","historyfopt"];
endfunction
//@ optimbase_get/optimbase_set/optimbase_histget/optimbase_histset/optimbase_incriter/optimbase_destroy|optimbase_get(opt, key) ; optimbase_histset(opt, iter, key, value) ...|Results (-xopt, -fopt, -iterations, -funevals, -status) and history of an optimization object.|optimbase_get(optimbase_new(),"-iterations")
//! o=optimbase_new(); o=optimbase_incriter(o); o=optimbase_incriter(o); disp(optimbase_get(o,"-iterations")), o=optimbase_set(o,"-fopt",5); disp(optimbase_get(o,"-fopt")), o=optimbase_configure(o,"-storehistory",%t); o=optimbase_histset(o,1,"-fopt",3); o=optimbase_histset(o,1,"-xopt",[1;2]); disp(optimbase_histget(o,1,"-fopt")), disp(optimbase_histget(o,1,"-xopt")'), o=optimbase_destroy(o); disp(o.historyfopt) => 2.\n 5.\n 3.\n 1.   2.\n []
function v=optimbase_get(o,key)
  %nl_okey(key,"optimbase_get",%nl_ogs()); k=part(key,2:length(key)); v=o(k);
endfunction
function o=optimbase_set(o,key,value)
  %nl_okey(key,"optimbase_set",%nl_ogs()); k=part(key,2:length(key)); o(k)=value;
endfunction
function v=optimbase_histget(o,i,key)
  %nl_okey(key,"optimbase_histget",["xopt","fopt"]); if i<1 | i>length(o.historyfopt) then error("optimbase_histget: the iteration number is out of range"); end, if key=="-fopt" then h=o.historyfopt; else h=o.historyxopt; end, v=h(i);
endfunction
function o=optimbase_histset(o,i,key,value)
  %nl_okey(key,"optimbase_histset",["xopt","fopt"]); if ~o.storehistory then error("optimbase_histset: History disabled ; enable -storehistory option"); end, if key=="-fopt" then h=o.historyfopt; h(i)=value; o.historyfopt=h; else h=o.historyxopt; h(i)=value; o.historyxopt=h; end
endfunction
function o=optimbase_incriter(o)
  o.iterations=o.iterations+1;
endfunction
function o=optimbase_destroy(o)
  o.historyxopt=list(); o.historyfopt=[]; o.logstartup=%f;
endfunction
//@ optimbase_hasbounds/optimbase_hasnlcons/optimbase_hasconstraints/optimbase_isinbounds/optimbase_isinnonlincons/optimbase_isfeasible/optimbase_proj2bnds|[opt, r] = optimbase_isinbounds(opt, x) ...|Bounds and constraints of an optimization object: tests and projection of a point.|[o,p]=optimbase_proj2bnds(optimbase_configure(optimbase_configure(optimbase_new(),"-boundsmin",[0;0]),"-boundsmax",[1;1]),[2;-1])
//! o=optimbase_new(); function [f,g,c,gc,ind]=co(x,ind), f=sum(x.^2); g=2*matrix(x,1,-1); c=[]; gc=[]; endfunction; o=optimbase_configure(o,"-boundsmin",[0;0]); o=optimbase_configure(o,"-boundsmax",[1;1]); [o,a]=optimbase_hasbounds(o); [o,b]=optimbase_hasnlcons(o); [o,c]=optimbase_hasconstraints(o); disp([a b c]), [o,p]=optimbase_proj2bnds(o,[2;-1]); disp(p'), [o,a]=optimbase_isinbounds(o,[2;0]); disp(a), [o,a]=optimbase_isfeasible(o,[0.5;0.5]); disp(a) => T F T\n 1.   0.\n F\n 1.
//! function [f,c,ind]=cn(x,ind), f=sum(x); c=[x(1)-1, 5-x(2)]; endfunction; o=optimbase_configure(optimbase_new(),"-function",cn); o=optimbase_configure(o,"-nbineqconst",2); [o,a]=optimbase_isinnonlincons(o,[2;3]); [o,b]=optimbase_isfeasible(o,[0;3]); disp(a), disp(b) => T\n -1.
function [o,r]=optimbase_hasbounds(o)
  r=o.boundsmin<>[] | o.boundsmax<>[]; r=or(r);
endfunction
function [o,r]=optimbase_hasnlcons(o)
  r=o.nbineqconst>0;
endfunction
function [o,r]=optimbase_hasconstraints(o)
  [o,a]=optimbase_hasbounds(o); [o,b]=optimbase_hasnlcons(o); r=a|b;
endfunction
function [o,r]=optimbase_isinbounds(o,x)
  r=%t; x=x(:); if o.boundsmax<>[] then r=r&and(x<=matrix(o.boundsmax,-1,1)); end, if o.boundsmin<>[] then r=r&and(x>=matrix(o.boundsmin,-1,1)); end
endfunction
function [o,r]=optimbase_isinnonlincons(o,x)
  r=%t; if o.nbineqconst>0 then [o,f,c]=optimbase_function(o,x,6); r=and(c>=0); end
endfunction
function [o,r]=optimbase_isfeasible(o,x)
  [o,a]=optimbase_isinbounds(o,x); if ~a then r=0; else [o,b]=optimbase_isinnonlincons(o,x); if b then r=1; else r=-1; end, end
endfunction
function [o,p]=optimbase_proj2bnds(o,x)
  p=x; if o.boundsmax<>[] then p=min(p,matrix(o.boundsmax,size(x,1),size(x,2))); end, if o.boundsmin<>[] then p=max(p,matrix(o.boundsmin,size(x,1),size(x,2))); end
endfunction
//@ optimbase_function/optimbase_checkbounds/optimbase_checkx0/optimbase_checkcostfun|[opt, f, index] = optimbase_function(opt, x, index) ; with g, c and gc for the other forms|Calls the cost function of the object (and counts the call); the other functions check the problem and raise an error.|function [f,ind]=co(x,ind),f=sum(x.^2),endfunction; [o,f]=optimbase_function(optimbase_configure(optimbase_new(),"-function",co),[1;2],2)
//! function [f,ind]=co(x,ind), f=sum(x.^2), endfunction; o=optimbase_configure(optimbase_new(),"-function",co); o=optimbase_configure(o,"-x0",[1;2]); [o,f,i]=optimbase_function(o,[1;2],2); disp(f), disp(optimbase_get(o,"-funevals")), o=optimbase_checkcostfun(o); o=optimbase_checkx0(o); o=optimbase_configure(o,"-boundsmin",[3;3]); o=optimbase_configure(o,"-boundsmax",[1;1]); try, optimbase_checkbounds(o); catch, disp(lasterror()), end => 5.\n 1.\n "optimbase_checkbounds: The max bound
//! function [f,ind,a]=co(x,ind,a), f=sum(x)*a, endfunction; o=optimbase_configure(optimbase_new(),"-function",list(co,10)); [o,f,i]=optimbase_function(o,[1;2],2); disp(f) => 30.
function varargout=optimbase_function(o,x,ind)
  o.funevals=o.funevals+1; f=o("function"); L=list(); if type(f)==15 then for k=2:length(f), L($+1)=f(k); end, f=f(1); end, if type(f)==10 then error("optimbase_function: Empty function (use -function option)."); end
  n=argn(1)-1; varargout=list(o);
  select n
  case 1 then if length(L)==0 then a=f(x,ind); else a=f(x,ind,L(:)); end, varargout(2)=a;
  case 2 then if o.nbineqconst>0 then if length(L)==0 then [a,b]=f(x,ind); else [a,b]=f(x,ind,L(:)); end, varargout(2)=a; varargout(3)=b; else if length(L)==0 then [a,b]=f(x,ind); else [a,b]=f(x,ind,L(:)); end, varargout(2)=a; varargout(3)=b; end
  case 3 then if length(L)==0 then [a,b,c]=f(x,ind); else [a,b,c]=f(x,ind,L(:)); end, varargout(2)=a; varargout(3)=b; varargout(4)=c;
  else if length(L)==0 then [a,b,c,d,e]=f(x,ind); else [a,b,c,d,e]=f(x,ind,L(:)); end, varargout(2)=a; varargout(3)=b; varargout(4)=c; varargout(5)=d; varargout(6)=e; end
endfunction
function o=optimbase_checkbounds(o)
  a=o.boundsmin; b=o.boundsmax; n=o.numberofvariables; if a<>[] & length(a)<>n | b<>[] & length(b)<>n then error("optimbase_checkbounds: The number of bounds is not the number of variables "+string(n)); end
  if a<>[] & b<>[] then if or(a>b) then error("optimbase_checkbounds: The max bound is lower than the min bound"); end, end
endfunction
function o=optimbase_checkx0(o)
  [o,r]=optimbase_isfeasible(o,o.x0); if r<>1 then error("optimbase_checkx0: Initial guess is not feasible."); end
endfunction
function o=optimbase_checkcostfun(o)
  if o.nbineqconst>0 then [o,f,c,i]=optimbase_function(o,o.x0,6); if length(c)<>o.nbineqconst then error("optimbase_checkcostfun: The matrix c has not the expected size"); end, else [o,f]=optimbase_function(o,o.x0,2); end
  if type(f)<>1 | length(f)<>1 then error("optimbase_checkcostfun: The cost function must return a scalar"); end
endfunction
//@ optimbase_terminate/optimbase_log/optimbase_stoplog/optimbase_outstruct/optimbase_outputcmd|[opt, terminate, status] = optimbase_terminate(opt, previousfopt, currentfopt, previousxopt, currentxopt)|Termination rules, log messages and output callback of an optimization object.|[o,t,s]=optimbase_terminate(optimbase_new(),1,0.5,[1;1],[1;1])
//! o=optimbase_new(); [o,t,s]=optimbase_terminate(o,1,0.5,[1;1],[2;1]); disp(t), disp(s), [o,t,s]=optimbase_terminate(o,1,0.5,[1;1],[1;1]); disp(s), o=optimbase_configure(o,"-maxiter",0); [o,t,s]=optimbase_terminate(o,1,0.5,[1;1],[1;1]); disp(s) => F\n "continue"\n "tolx"\n "maxiter"
//! o=optimbase_configure(optimbase_new(),"-verbose",1); o=optimbase_log(o,"hello"); d=optimbase_outstruct(o); disp(d.iteration), o=optimbase_configure(o,"-verbosetermination",1); o=optimbase_stoplog(o,"bye"); => hello\n 0.\n bye
//! function s=of(st,d), disp(st), s=%t; endfunction; o=optimbase_configure(optimbase_new(),"-outputcommand",of); s=optimbase_outputcmd(o,"init",optimbase_outstruct(o)); disp(s) => "init"\n T
function [o,t,st]=optimbase_terminate(o,pf,cf,px,cx)
  t=%f; st="continue"; if o.iterations>=o.maxiter then t=%t; st="maxiter"; end, if ~t & o.funevals>=o.maxfunevals then t=%t; st="maxfuneval"; end
  if ~t & o.tolfunmethod then if abs(cf)<o.tolfunrelative*abs(pf)+o.tolfunabsolute then t=%t; st="tolf"; end, end, if ~t & o.tolxmethod then if norm(cx-px)<o.tolxrelative*norm(cx)+o.tolxabsolute then t=%t; st="tolx"; end, end
  if o.verbosetermination>0 then o=optimbase_stoplog(o,"  > Terminate = "+string(t)+", status = "+st); end
endfunction
function o=optimbase_log(o,msg)
  if o.verbose>0 then if o.logfile<>"" then [fd,e]=mopen(o.logfile,"at"); mfprintf(fd,"%s\n",msg); mclose(fd); else mprintf("%s\n",msg); end, end
endfunction
function o=optimbase_stoplog(o,msg)
  if o.verbosetermination>0 then v=o.verbose; o.verbose=1; o=optimbase_log(o,msg); o.verbose=v; end
endfunction
function d=optimbase_outstruct(o)
  d=tlist(["T_OPTDATA","x","fval","iteration","funccount"],o.xopt,o.fopt,o.iterations,o.funevals);
endfunction
function r=optimbase_outputcmd(o,state,data)
  f=o.outputcommand; r=%f; if type(f)==10 then return; end, if type(f)==15 then g=f(1); L=list(); for k=2:length(f), L($+1)=f(k); end, r=g(state,data,L(:)); else r=f(state,data); end
endfunction
//@ optimplotfval/optimplotfunccount/optimplotx|optimplotfval(x, optimValues, state)|Plot functions for the "PlotFcns" option of optimset.|optimplotx([1 2],struct("iteration",0,"funccount",1,"fval",3),"init")
//! clf(); optimplotfval([1 2],struct("iteration",0,"funccount",1,"fval",3),"init"); optimplotfval([1 2],struct("iteration",1,"funccount",3,"fval",2),"iter"); disp(gca().title.text), optimplotfunccount([1 2],struct("iteration",1,"funccount",3,"fval",2),"iter"); disp(gca().title.text), optimplotx([1 2],[],"iter"); disp(gca().title.text) => Current Function Value: 2"\n "Total Function Evaluations: 3"\n "Current Point"
function optimplotfval(x,v,state)
  if state=="init" then clf(); end, plot(v.iteration,v.fval,"m+"); xlabel("Iteration"); ylabel("Function value"); title("Current Function Value: "+string(v.fval));
endfunction
function optimplotfunccount(x,v,state)
  if state=="init" then clf(); end, plot(v.iteration,v.funccount,"m+"); xlabel("Iteration"); ylabel("Function evaluations"); title("Total Function Evaluations: "+string(v.funccount));
endfunction
function optimplotx(x,v,state)
  clf(); bar(1:length(x),matrix(x,1,-1)); xlabel("Variable number"); ylabel("Current value"); title("Current Point");
endfunction
