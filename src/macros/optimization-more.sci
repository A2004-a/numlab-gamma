//@ cat:Parameters module
//@ init_param|p = init_param([name1, value1, ...])|New list of named parameters.|p=init_param("minbound",[0 0])
//! p=init_param("a",1,"b","x"); disp(typeof(p)), disp(get_param(p,"b")) => "plist"\n "x"
function p=init_param(varargin)
  p=tlist("plist"); for k=1:2:length(varargin), p=add_param(p,varargin(k),varargin(k+1)); end
endfunction
//@ add_param/set_param|p = add_param(p, name [, value])|Adds a parameter; set_param changes one that exists.|p=add_param(init_param(),"minbound",[0 0])
//! p=add_param(init_param(),"m",[0 0 0]); p=set_param(p,"m",5); disp(get_param(p,"m")), [p,e]=set_param(p,"zz",1); disp(e) => 5.\n T
function [p,err]=add_param(p,name,value)
  err=%f; if argn(2)<3 then value=[]; end, if typeof(p)<>"plist" then err=%t; if argn(1)<2 then error("add_param: not a plist"); end, return; end
  if is_param(p,name) then p(name)=value; return; end, f=p(1); L=list(); for k=2:length(p), L($+1)=p(k); end, L($+1)=value; h=[matrix(f,1,-1) name]; p=tlist(h); for k=1:length(L), p(h(k+1))=L(k); end
endfunction
function [p,err]=set_param(p,name,value)
  err=typeof(p)<>"plist"; if ~err then err=~is_param(p,name); end, if err then if argn(1)<2 then warning("set_param: parameter "+name+" does not exist"); end, return; end, p(name)=value;
endfunction
//@ get_param|[value, err] = get_param(p, name [, default])|Value of a parameter, or the default when it is absent.|get_param(init_param("a",1),"b",7)
//! p=init_param("a",1); disp(get_param(p,"b",7)), [v,e]=get_param(p,"b"); disp(e) => 7.\n T
function [value,err]=get_param(p,name,def)
  if argn(2)<3 then def=[]; end, err=%f; value=def; if typeof(p)=="plist" then if is_param(p,name) then value=p(name); return; end, end
  if argn(2)<3 then err=%t; if argn(1)<2 then warning("get_param: parameter "+name+" not found"); end, end
endfunction
//@ is_param/list_param/remove_param|[r, err] = is_param(p, name) ; names = list_param(p) ; p = remove_param(p, name)|Tests, lists and removes parameters.|list_param(init_param("a",1,"b",2))
//! p=init_param("a",1,"b",2); disp(is_param(p,"b")), disp(list_param(p)), p=remove_param(p,"a"); disp(is_param(p,"a")), disp(p.b) => T\n "a"  "b"\n F\n 2.
function [r,err]=is_param(p,name)
  err=typeof(p)<>"plist"; r=%f; if err then if argn(1)<2 then error("is_param: not a plist"); end, return; end, f=p(1); r=or(matrix(f,1,-1)==name) & name<>"plist";
endfunction
function [names,err]=list_param(p)
  err=typeof(p)<>"plist"; names=[]; if err then return; end, f=p(1); f=matrix(f,1,-1); if size(f,"*")>1 then names=f(2:$); end
endfunction
function [p,err]=remove_param(p,name)
  err=typeof(p)<>"plist"; if err then return; end, if ~is_param(p,name) then err=%t; return; end, q=init_param(); n=list_param(p); for k=1:size(n,"*"), if n(k)<>name then q=add_param(q,n(k),p(n(k))); end, end, p=q;
endfunction
//@ cat:Optimization (annealing)
//@ accept_func_default/accept_func_vfsa|Level = accept_func_default(F_current, F_neigh, T)|Acceptance level of a neighbour in simulated annealing.|accept_func_default(1,2,10)
//! disp(accept_func_default(1,2,1)), disp(accept_func_vfsa(1,1,1)) => 0.3678794\n 0.5
function L=accept_func_default(a,b,T)
  L=exp(-(b-a)/max(T,%eps));
endfunction
function L=accept_func_vfsa(a,b,T)
  L=1/(1+exp(-(a-b)/max(T,%eps)));
endfunction
//@ neigh_func_default/neigh_func_csa/neigh_func_fsa/neigh_func_vfsa|x_neigh = neigh_func_default(x_current, T [, param])|Random neighbour of a point: uniform, Gaussian (csa), Cauchy (fsa) or very fast annealing (vfsa).|neigh_func_default([1;2],10)
//! x=[1;2]; r=%t; for k=1:50, y=neigh_func_default(x,1); r=r & max(abs(y-x))<=0.1; end, disp(r), disp(size(neigh_func_csa(x,1))), disp(size(neigh_func_fsa(x,1))), disp(size(neigh_func_vfsa(x,1))) => T\n 2.   1.\n 2.   1.\n 2.   1.
function y=neigh_func_default(x,T,param)
  y=x; if type(x)==10 then k=1+int(rand(1,1)*length(x)); c=part(x,k); if c=="1" then c="0"; else c="1"; end, y=part(x,1:k-1)+c+part(x,k+1:length(x)); return; end
  n=length(x); if argn(2)<3 then param=[-0.1*ones(n,1) 0.1*ones(n,1)]; elseif param==[] then param=[-0.1*ones(n,1) 0.1*ones(n,1)]; end
  lo=param(:,1); hi=param(:,2); y=x+matrix((hi-lo).*rand(n,1)+lo,size(x,1),size(x,2));
endfunction
function y=neigh_func_csa(x,T,param)
  if argn(2)<3 then param=ones(size(x,1),size(x,2)); elseif param==[] then param=ones(size(x,1),size(x,2)); end, y=x+param.*(sqrt(2)*sqrt(T)*rand(size(x,1),size(x,2),"normal"));
endfunction
function y=neigh_func_fsa(x,T,param)
  if argn(2)<3 then param=ones(size(x,1),size(x,2)); elseif param==[] then param=ones(size(x,1),size(x,2)); end, y=x+param.*(T*tan(%pi*(rand(size(x,1),size(x,2))-0.5)));
endfunction
function y=neigh_func_vfsa(x,T,param)
  if argn(2)<3 then param=0.1*ones(size(x,1),size(x,2)); elseif param==[] then param=0.1*ones(size(x,1),size(x,2)); end, u=rand(size(x,1),size(x,2)); y=x+param.*(sign(u-0.5).*T.*((1+1/T).^abs(2*u-1)-1));
endfunction
//@ temp_law_default/temp_law_csa/temp_law_fsa/temp_law_huang/temp_law_vfsa|T_next = temp_law_default(T, step_mean, step_var, temp_stage, n [, param])|Temperature of the next annealing stage.|temp_law_default(10,0,1,1,2)
//! disp(temp_law_default(10,0,1,1,2)), disp(temp_law_huang(10,0,0,1,2)), disp(temp_law_csa(10,0,1,1,2)<10 & temp_law_fsa(10,0,1,1,2)<10 & temp_law_vfsa(10,0,1,1,2)<10) => 9.\n 10.\n T
function T=temp_law_default(T,m,v,s,n,param)
  if argn(2)<6 then param=0.9; elseif param==[] then param=0.9; end, T=param*T;
endfunction
function T=temp_law_csa(T,m,v,s,n,param)
  T=T*log(s+1)/log(s+2);
endfunction
function T=temp_law_fsa(T,m,v,s,n,param)
  T=T*(s+1)/(s+2);
endfunction
function T=temp_law_huang(T,m,v,s,n,param)
  if argn(2)<6 then param=0.01; elseif param==[] then param=0.01; end, if v>0 then T=T*exp(-param*T/sqrt(v)); end
endfunction
function T=temp_law_vfsa(T,m,v,s,n,param)
  if argn(2)<6 then param=0.01; elseif param==[] then param=0.01; end, T=T*exp(-param*(s^(1/n)-(s-1)^(1/n)));
endfunction
//@ compute_initial_temp|T0 = compute_initial_temp(x0, f, proba_init, ItMX [, param])|Initial annealing temperature for a given probability of accepting a worse point.|function y=fq(x),y=sum(x.^2),endfunction; compute_initial_temp([2 2],fq,0.7,100)
//! function y=fq(x),y=sum(x.^2),endfunction; rand("seed",0); T=compute_initial_temp([2 2],fq,0.7,200); disp(T>0 & T<10) => T
function T=compute_initial_temp(x0,f,p,n,param)
  if argn(2)<5 then param=init_param(); end, g=get_param(param,"neigh_func",neigh_func_default); q=get_param(param,"param_neigh_func",[]); [s,e]=get_param(param,"type_accept"); if e then s="sa"; end
  x=x0; fx=%nl_cal(f,x); d=[]; for k=1:n, y=%nl_ng(g,x,1,q); fy=%nl_cal(f,y); if fy>fx then d=[d fy-fx]; end, x=y; fx=fy; end
  if d==[] then T=1; elseif s=="vfsa" then T=abs(mean(d)/log(1/p-1)); else T=-mean(d)/log(p); end
endfunction
function y=%nl_ng(g,x,T,q)
  if q==[] then y=g(x,T); else y=g(x,T,q); end
endfunction
function y=%nl_cal(f,x)
  // f(x), or f(1)(x,p1,p2,...) for f = list(fun,p1,p2,...)
  if type(f)==15 then h=f(1); select length(f), case 1 then y=h(x); case 2 then y=h(x,f(2)); case 3 then y=h(x,f(2),f(3)); case 4 then y=h(x,f(2),f(3),f(4)); else y=h(x,f(2),f(3),f(4),f(5)); end, else y=f(x); end
endfunction
//@ optim_sa|[x_best, f_best, mean_list, var_list, f_history, temp_list, x_history, iter] = optim_sa(x0, f, ItExt, ItInt, T0 [, Log, temp_law, param_temp_law, neigh_func, param_neigh_func])|Simulated annealing: ItExt temperature stages of ItInt iterations, starting at the temperature T0.|function y=fq(x),y=sum((x-1).^2),endfunction; optim_sa([2 2],fq,30,100,1)
//! rand("seed",1); function y=qq(x), y=sum((x-1).^2), endfunction; [x,f,m,v,h,T,X,n]=optim_sa([2 2],qq,60,200,1); disp(f<0.01), disp(length(m)), disp([length(h) length(X) n]), disp(T(2)/T(1)) => T\n 60.\n 60.   60.   60.\n 0.9
//! rand("seed",1); function y=qq(x,a), y=sum((x-a).^2), endfunction; [x,f]=optim_sa([2;2],list(qq,3),40,150,1,%f,temp_law_vfsa,[],neigh_func_csa); disp(f<0.5) => T
function [best,fb,ml,vl,fh,tl,xh,iter]=optim_sa(x0,f,ne,ni,T,Log,law,plaw,ng,png)
  n=argn(2); if n>5 then lg=Log; end
  if n==7 then if type(law)==17 | typeof(law)=="param" then png=get_param(law,"param_neigh_func",[]); ng=get_param(law,"neigh_func",neigh_func_default); plaw=get_param(law,"param_temp_law",[]); law=get_param(law,"temp_law",temp_law_default); n=10; end, end, if n<3 then ne=50; end, if n<4 then ni=100; end, if n<5 then T=compute_initial_temp(x0,f,0.7,100); end
  if n<6 then lg=%f; end, if n<7 then law=temp_law_default; end, if n<8 then plaw=[]; end, if n<9 then ng=neigh_func_default; end, if n<10 then png=[]; end
  x=x0; fx=%nl_cal(f,x); best=x; fb=fx; ml=[]; vl=[]; fh=list(); tl=[]; xh=list(); iter=0;
  for i=1:ne, F=zeros(1,ni); X=list();
    for j=1:ni, y=%nl_ng(ng,x,T,png); fy=%nl_cal(f,y); if fy<=fx | rand(1,1)<accept_func_default(fx,fy,T) then x=y; fx=fy; end, if fx<fb then best=x; fb=fx; end, F(j)=fx; if argn(1)>=7 then X($+1)=x; end, end
    m=mean(F); v=variance(F); ml=[ml m]; vl=[vl v]; tl=[tl T]; fh(i)=F; if argn(1)>=7 then xh(i)=X; end, iter=i; if lg then mprintf("optim_sa: temperature = %g, mean = %g, best = %g\n",T,m,fb); end
    if plaw==[] then T=law(T,m,v,i,length(x0)); else T=law(T,m,v,i,length(x0),plaw); end, end
endfunction
//@ cat:Optimization (genetic algorithms)
//@ init_ga_default|Pop = init_ga_default(popsize, param)|Random initial population (list) in the box minbound..maxbound.|init_ga_default(3,init_param("dimension",2))
//! P=init_ga_default(5,init_param("dimension",3,"minbound",[0 0 0],"maxbound",[1 1 1])); disp(length(P)), disp(size(P(1))), disp(max(P(2))<=1) => 5.\n 1.   3.\n T
function P=init_ga_default(n,param)
  if argn(2)<2 then param=init_param(); end, d=get_param(param,"dimension",2); lo=get_param(param,"minbound",-2*ones(1,d)); hi=get_param(param,"maxbound",2*ones(1,d)); d=length(lo); P=list(); for k=1:n, P(k)=(hi-lo).*matrix(rand(1,d),size(lo,1),size(lo,2))+lo; end
endfunction
//@ coding_ga_identity/coding_ga_binary|pop_out = coding_ga_binary(pop_in, direction, param)|Codes ("code") a list of points into binary strings, or back ("decode").|coding_ga_binary(list([0 1]),"code",init_param("binary_length",4,"minbound",[0 0],"maxbound",[1 1]))
//! L=coding_ga_identity(list([1 2],3),"code",[]); disp(L(1),length(L)) => 1. 2.\n 2.
//! p=init_param("binary_length",4,"minbound",[0 0],"maxbound",[1 1]); c=coding_ga_binary(list([0 1]),"code",p); disp(c(1)), d=coding_ga_binary(c,"decode",p); disp(d(1)) => "00001111"\n 0.   1.
function P=coding_ga_identity(P,direction,param)
endfunction
function Q=coding_ga_binary(P,direction,param)
  b=get_param(param,"binary_length",8); lo=get_param(param,"minbound",-2*ones(1,2)); hi=get_param(param,"maxbound",2*ones(1,2)); Q=list(); N=2^b-1;
  for k=1:length(P), x=P(k); if direction=="code" then s=""; for j=1:length(x), s=s+dec2bin(round((x(j)-lo(j))/(hi(j)-lo(j))*N),b); end, Q(k)=s; else v=[]; for j=1:length(lo), v(j)=lo(j)+(hi(j)-lo(j))*bin2dec(part(x,(j-1)*b+1:j*b))/N; end, Q(k)=matrix(v,size(lo,1),size(lo,2)); end, end
endfunction
//@ crossover_ga_default/crossover_ga_binary|[c1, c2, mix] = crossover_ga_default(a, b [, param])|Two children of two individuals.|[a,b]=crossover_ga_default([0 0],[1 1])
//! [a,b]=crossover_ga_default([0 1],[1 3]); disp(norm(a+b-[1 4])<1e-12), [a,b,m]=crossover_ga_binary("0000","1111"); disp(a==part("0000",1:m)+part("1111",m+1:4) & b==part("1111",1:m)+part("0000",m+1:4)) => T\n T
function [a,b,mix]=crossover_ga_default(u,v,param)
  if argn(2)<3 then param=init_param(); end, bt=get_param(param,"beta",0); lo=get_param(param,"minbound",-%inf*ones(u)); hi=get_param(param,"maxbound",%inf*ones(u)); mix=(1+2*bt)*rand(1,1)-bt; a=mix*u+(1-mix)*v; b=(1-mix)*u+mix*v;
  if ~isinf(max(abs(lo))) then a=max(a,lo); b=max(b,lo); end, if ~isinf(max(abs(hi))) then a=min(a,hi); b=min(b,hi); end
endfunction
function [a,b,mix]=crossover_ga_binary(u,v,param)
  if argn(2)<3 then param=init_param(); end, n=length(u); k=1; if get_param(param,"multi_cross",%f) then k=get_param(param,"multi_cross_nb",2); end, mix=gsort(1+int(rand(1,k)*n),"g","i"); a=u; b=v;
  for m=mix, x=part(a,1:m)+part(b,m+1:n); b=part(b,1:m)+part(a,m+1:n); a=x; end
endfunction
//@ mutation_ga_default/mutation_ga_binary|[y, pos] = mutation_ga_default(x [, param])|Mutation of an individual: uniform noise of amplitude delta, or flipped bits.|mutation_ga_default([1 2],init_param("delta",0.1))
//! r=%t; for k=1:30, r=r & max(abs(mutation_ga_default([1 2])-[1 2]))<=0.1; end, disp(r), [y,p]=mutation_ga_binary("00000"); disp(part(y,p)), disp(length(strsubst(y,"0",""))) => T\n "1"\n 1.
function [y,pos]=mutation_ga_default(x,param)
  if argn(2)<2 then param=init_param(); end, d=get_param(param,"delta",0.1); lo=get_param(param,"minbound",-%inf*ones(x)); hi=get_param(param,"maxbound",%inf*ones(x)); y=x+2*d*rand(size(x,1),size(x,2))-d; y=min(max(y,lo),hi); pos=1:length(x);
endfunction
function [y,pos]=mutation_ga_binary(x,param)
  if argn(2)<2 then param=init_param(); end, k=1; if get_param(param,"multi_mut",%f) then k=get_param(param,"multi_mut_nb",2); end, pos=unique(1+int(rand(1,k)*length(x))); y=x; for p=pos, if part(y,p)=="1" then c="0"; else c="1"; end, y=part(y,1:p-1)+c+part(y,p+1:length(y)); end
endfunction
//@ output_ga_default|stop = output_ga_default(gen, nb_generation, Pop, FObj_Pop, param)|Default display of a genetic algorithm step.|output_ga_default(1,10,list(0),[1 2],init_param())
//! output_ga_default(1,10,list(0,1),[1 2],init_param()); => 1/10
function stop=output_ga_default(g,n,P,F,param)
  stop=%t; if min(size(F))==1 then mprintf("Optimization iteration: %d/%d - min / max value found = %g / %g\n",g,n,min(F),max(F)); else mprintf("Optimization iteration: %d/%d\n",g,n); end
endfunction
//@ selection_ga_elitist/selection_ga_random|[Pop, FObj, Efficiency, MO] = selection_ga_elitist(Pop_in, Indiv1, Indiv2, FObj_Pop_in, FObj1, FObj2, MO_in, MO1, MO2, param)|Next population among parents and children: the best ones, or random ones.|
//! [P,F]=selection_ga_elitist(list(1,2),list(3),list(4),[5;1],[0],[9],[],[],[],init_param()); disp([P(1) P(2)]), disp(F') => 3.   2.\n 0.   1.
//! [P,F]=selection_ga_random(list(1,2),list(3),list(4),[1;2],[3],[4],[],[],[],init_param()); disp(P(1)==F(1) & P(2)==F(2)) => T
function [P,F,e,MO]=selection_ga_elitist(P0,A,B,Fp,Fa,Fb,Mp,Ma,Mb,param)
  [P,F,e,MO]=%nl_sel(P0,A,B,Fp,Fa,Fb,Mp,Ma,Mb,param,%t);
endfunction
function [P,F,e,MO]=selection_ga_random(P0,A,B,Fp,Fa,Fb,Mp,Ma,Mb,param)
  [P,F,e,MO]=%nl_sel(P0,A,B,Fp,Fa,Fb,Mp,Ma,Mb,param,%f);
endfunction
function [P,F,e,MO]=%nl_sel(P0,A,B,Fp,Fa,Fb,Mp,Ma,Mb,param,best)
  n=length(P0); W=list(); for k=1:n, W($+1)=P0(k); end, for k=1:length(A), W($+1)=A(k); end, for k=1:length(B), W($+1)=B(k); end, G=[Fp(:);Fa(:);Fb(:)]; M=[Mp;Ma;Mb];
  if best then [s,i]=gsort(G,"g","i"); else [s,i]=gsort(rand(length(G),1),"g","i"); end, i=i(1:n); P=list(); for k=1:n, P(k)=W(i(k)); end, F=G(i); if M==[] then MO=[]; else MO=M(i,:); end, e=%nl_eff(F,param);
endfunction
function e=%nl_eff(F,param)
  p=get_param(param,"pressure",0.05); a=min(F); b=max(F); if b-a<%eps then e=ones(F); else e=(1-p)*(b-F)/(b-a)+p; end
endfunction
//@ optim_ga|[pop_opt, fobj_pop_opt, pop_init, fobj_pop_init] = optim_ga(ga_f, pop_size, nb_generation, p_mut, p_cross, Log, param)|Genetic algorithm; the best individuals come first. See init_param for the options.|function y=fq(x),y=sum((x-0.5).^2),endfunction; [P,f]=optim_ga(fq,40,15,0.1,0.7,%f,init_param("dimension",2)); P(1)
//! rand("seed",2); function y=qg(x), y=sum((x-0.5).^2), endfunction; [P,f,P0,f0]=optim_ga(qg,60,25,0.1,0.7,%f,init_param("dimension",2,"minbound",[-2 -2],"maxbound",[2 2])); disp(f(1)<1e-3), disp(length(P)), disp(norm(P(1)-0.5)<0.05), disp(f(1)<=min(f0)) => T\n 60.\n T\n T
//! rand("seed",2); function y=qg(x), y=sum((x-0.5).^2), endfunction; p=init_param("dimension",2,"minbound",[-2 -2],"maxbound",[2 2],"binary_length",10,"codage_func",coding_ga_binary,"crossover_func",crossover_ga_binary,"mutation_func",mutation_ga_binary); [P,f]=optim_ga(qg,50,20,0.1,0.7,%f,p); disp(f(1)<0.02) => T
function [P,F,P0,F0]=optim_ga(f,np,ng,pm,pc,lg,param)
  n=argn(2); if n<2 then np=100; end, if n<3 then ng=10; end, if n<4 then pm=0.1; end, if n<5 then pc=0.7; end, if n<6 then lg=%f; end, if n<7 then param=init_param(); end
  [P,F,P0,F0]=%nl_ga("ga",f,np,ng,pm,pc,lg,param,[],[]);
endfunction
//@ optim_moga/optim_nsga/optim_nsga2|[pop_opt, fobj_pop_opt, pop_init, fobj_pop_init] = optim_moga(ga_f, pop_size, nb_generation, p_mut, p_cross, Log, param)|Multi-objective genetic algorithms: ga_f returns a row of objectives. optim_nsga has two more arguments, sigma and pow.|
//! rand("seed",0); function y=mo(x), y=[x(1)^2+x(2)^2, (x(1)-1)^2+x(2)^2]; endfunction; p=init_param("dimension",2,"minbound",[-2 -2],"maxbound",[2 2]); r=[]; for m=1:3, if m==1 then [P,F]=optim_moga(mo,40,15,0.1,0.7,%f,p); elseif m==2 then [P,F]=optim_nsga(mo,40,15,0.1,0.7,%f,p,0.1,2); else [P,F]=optim_nsga2(mo,40,15,0.1,0.7,%f,p); end, G=pareto_filter(F); e=sqrt(G(:,1))+sqrt(G(:,2))-1; r=[r size(F,1)==40 & mean(abs(e))<0.15]; end, disp(r) => T T T
function [P,F,P0,F0]=optim_moga(f,np,ng,pm,pc,lg,param)
  n=argn(2); if n<2 then np=100; end, if n<3 then ng=10; end, if n<4 then pm=0.1; end, if n<5 then pc=0.7; end, if n<6 then lg=%f; end, if n<7 then param=init_param(); end
  [P,F,P0,F0]=%nl_ga("moga",f,np,ng,pm,pc,lg,param,[],[]);
endfunction
function [P,F,P0,F0]=optim_nsga(f,np,ng,pm,pc,lg,param,sigma,pow)
  n=argn(2); if n<2 then np=100; end, if n<3 then ng=10; end, if n<4 then pm=0.1; end, if n<5 then pc=0.7; end, if n<6 then lg=%f; end, if n<7 then param=init_param(); end, if n<8 then sigma=0.1; end, if n<9 then pow=2; end
  [P,F,P0,F0]=%nl_ga("nsga",f,np,ng,pm,pc,lg,param,sigma,pow);
endfunction
function [P,F,P0,F0]=optim_nsga2(f,np,ng,pm,pc,lg,param)
  n=argn(2); if n<2 then np=100; end, if n<3 then ng=10; end, if n<4 then pm=0.1; end, if n<5 then pc=0.7; end, if n<6 then lg=%f; end, if n<7 then param=init_param(); end
  [P,F,P0,F0]=%nl_ga("nsga2",f,np,ng,pm,pc,lg,param,[],[]);
endfunction
function r=%nl_rank(F,mode)
  // 1 + number of dominating points (moga), or index of the non dominated front
  n=size(F,1); D=zeros(n,n); for i=1:n, w=ones(n,1)*F(i,:); D(:,i)=bool2s(and(F<=w,"c")&or(F<w,"c")); end
  if mode=="moga" then r=1+sum(D,"r")'; return; end, r=zeros(n,1); k=0; while or(r==0), k=k+1; q=find(r==0); m=sum(D(q,q),"r"); j=q(m==0); r(j)=k; end
endfunction
function c=%nl_crowd(F,r)
  n=size(F,1); c=zeros(n,1); for k=1:max(r), q=find(r==k); for j=1:size(F,2), [s,i]=gsort(F(q,j),"g","i"); i=q(i); w=max(s)-min(s); if w==0 then w=1; end, c(i(1))=%inf; c(i($))=%inf; for t=2:length(i)-1, c(i(t))=c(i(t))+(s(t+1)-s(t-1))/w; end, end, end
endfunction
function v=%nl_fit(mode,F,X,sigma,pow)
  // one value to minimize per individual
  if mode=="ga" then v=F(:,1); return; end, r=%nl_rank(F,mode); if mode=="moga" then v=r; return; end
  if mode=="nsga2" then c=%nl_crowd(F,r); v=r-0.9*(1-1 ./(1+min(c,1e9))); return; end
  // niche sharing inside each front
  n=length(r); v=r; for i=1:n, d=sqrt(sum((X-ones(n,1)*X(i,:)).^2,"c")); s=d<sigma & r==r(i); m=sum((1-(d(s)/sigma).^pow)); v(i)=r(i)-0.9/max(m,1); end
endfunction
function [P,F,P0,F0]=%nl_ga(mode,f,np,ng,pm,pc,lg,param,sigma,pow)
  cod=get_param(param,"codage_func",coding_ga_identity); ini=get_param(param,"init_func",init_ga_default); crs=get_param(param,"crossover_func",crossover_ga_default); mut=get_param(param,"mutation_func",mutation_ga_default); nc=get_param(param,"nb_couples",100); out=get_param(param,"output_func",output_ga_default); vec=get_param(param,"use_vectorized",%f); [sel,nosel]=get_param(param,"selection_func");
  P=ini(np,param); X=[]; for k=1:np, x=P(k); X=[X;matrix(x,1,-1)]; end, F=%nl_ev(f,X,vec,P(1)); P0=P; F0=F; shp=P(1);
  for g=1:ng, v=%nl_fit(mode,F,X,sigma,pow); e=%nl_eff(v,param); w=cumsum(e)/sum(e); A=list(); B=list(); C=cod(P,"code",param);
    for k=1:nc, i=find(w>=rand(1,1)); i=i(1); j=find(w>=rand(1,1)); j=j(1); a=C(i); b=C(j); if rand(1,1)<pc then [a,b]=crs(a,b,param); end, if rand(1,1)<pm then a=mut(a,param); end, if rand(1,1)<pm then b=mut(b,param); end, A(k)=a; B(k)=b; end
    A=cod(A,"decode",param); B=cod(B,"decode",param); Y=[]; for k=1:nc, x=A(k); Y=[Y;matrix(x,1,-1)]; end, Z=[]; for k=1:nc, x=B(k); Z=[Z;matrix(x,1,-1)]; end, G=[F;%nl_ev(f,Y,vec,shp);%nl_ev(f,Z,vec,shp)]; W=[X;Y;Z];
    if ~nosel & mode=="ga" then [P,F]=sel(P,A,B,F,G(np+1:np+nc),G(np+nc+1:$),[],[],[],param); F=F(:); X=[]; for k=1:np, x=P(k); X=[X;matrix(x,1,-1)]; end
    else v=%nl_fit(mode,G,W,sigma,pow); [s,i]=gsort(v,"g","i"); i=i(1:np); X=W(i,:); F=G(i,:); P=list(); for k=1:np, P(k)=matrix(X(k,:),size(shp,1),size(shp,2)); end, end
    if lg then st=out(g,ng,P,F,param); if ~st then break; end, end, end
endfunction
function F=%nl_ev(f,X,vec,shp)
  if vec then F=%nl_cal(f,X); return; end, F=[]; for k=1:size(X,1), y=%nl_cal(f,matrix(X(k,:),size(shp,1),size(shp,2))); F=[F;matrix(y,1,-1)]; end
endfunction
//@ pareto_filter|[F_out, X_out, Ind_out] = pareto_filter(F_in [, X_in])|Non dominated rows of a set of objective values.|pareto_filter([1 2;2 1;2 2])
//! [F,X,i]=pareto_filter([1 2;2 1;2 2],[10;20;30]); disp(F), disp(X'), disp(i) => 1.   2.\n 2.   1.\n 10.   20.\n 1.   2.
function [F,X,ind]=pareto_filter(F,X)
  r=%nl_rank(F,"moga"); ind=find(r==1); F=F(ind,:); if argn(2)<2 then X=[]; elseif type(X)==15 then Y=list(); for k=1:length(ind), Y(k)=X(ind(k)); end, X=Y; else X=X(ind,:); end
endfunction
//@ cat:Optimization (matrix inequalities)
//@ NDcost|[f, g, ind] = NDcost(x, ind, fun [, p1, ...])|Cost function for optim with a numerical gradient: optim(list(NDcost,fun,p1,...),x0).|function y=fq(x),y=sum((x-1).^2),endfunction; optim(list(NDcost,fq),[4;5])
//! function y=fq(x,a),y=sum((x-a).^2),endfunction; [f,g]=NDcost([3;4],4,fq,1); disp(f), disp(round(1e4*g')/1e4) => 13.\n 4.   6.
//! function y=fq(x,a),y=sum((x-a).^2),endfunction; [f,x]=optim(list(NDcost,fq,2),[4;5]); disp(norm(x-2)<1e-4) => T
function [f,g,ind]=NDcost(x,ind,fun,varargin)
  L=list(fun); for k=1:length(varargin), L($+1)=varargin(k); end, f=%nl_cal(L,x); g=0*x; for k=1:length(x), h=1e-5*max(1,abs(x(k))); a=x; a(k)=x(k)+h; b=x; b(k)=x(k)-h; g(k)=(%nl_cal(L,a)-%nl_cal(L,b))/(2*h); end
endfunction
//@ aplat/recons|[lf, ind] = aplat(l [, r]) ; l = recons(lf, ind)|Flattens nested lists; ind holds the path of each leaf and recons rebuilds the list.|[f,i]=aplat(list(1,list(2,3)))
//! [f,i]=aplat(list(1,list(2,list(3,4)))); disp(length(f)), disp(i(4)), l=recons(f,i); disp(l(2)(2)(1)) => 4.\n 2.   2.   2.\n 3.
function [lf,ind]=aplat(l,r)
  if argn(2)<2 then r=list(); end, lf=list(); for k=1:length(r), lf(k)=r(k); end, ind=list(); if type(l)<>15 then lf($+1)=l; ind(1)=[]; return; end
  for k=1:length(l), if type(l(k))==15 then [a,b]=aplat(l(k)); for j=1:length(a), lf($+1)=a(j); ind($+1)=[k b(j)]; end, else lf($+1)=l(k); ind($+1)=k; end, end
endfunction
function l=recons(fl,ind)
  l=list(); n=0; for k=1:length(ind), if ind(k)==[] then l=fl(k); return; end, n=max(n,ind(k)(1)); end
  for j=1:n, f=list(); p=list(); leaf=%f; for k=1:length(ind), v=ind(k); if v(1)==j then f($+1)=fl(k); if length(v)==1 then leaf=%t; else p($+1)=v(2:$); end, end, end, if leaf then l(j)=f(1); else l(j)=recons(f,p); end, end
endfunction
//@ pack/unpack|[CA, sel] = pack(A, blocksizes) ; A = unpack(CA, blocksizes)|Compressed storage of symmetric block-diagonal matrices, one per column, for semidef.|pack([1;2;2;3],2)
//! Z=[1;2;2;3;4;5;6;5;7;8;6;8;9;10]; [c,s]=pack(Z,[2,3,1]); disp(c'), disp(norm(unpack(c,[2,3,1])-Z)) => 1.   2.   3.   4.   5.   6.   7.   8.   9.   10.\n 0.
function [CA,sel]=pack(A,bs)
  sel=[]; p=0; for n=matrix(bs,1,-1), for j=1:n, sel=[sel p+(j-1)*n+(j:n)]; end, p=p+n^2; end, CA=A(sel,:);
endfunction
function A=unpack(CA,bs)
  A=[]; p=0; for n=matrix(bs,1,-1), T=zeros(n*n,size(CA,2)); for j=1:n, for i=j:n, p=p+1; T((j-1)*n+i,:)=CA(p,:); T((i-1)*n+j,:)=CA(p,:); end, end, A=[A;T]; end
endfunction
//@ lmisolver|[XLISTF, OPT] = lmisolver(XLIST0, evalfunc [, options])|Linear matrix inequalities: finds the matrices of XLIST that minimize OBJ with LME = 0 and LMI >= 0, where [LME,LMI,OBJ] = evalfunc(XLIST). options = [Mbound, abstol, nu, maxiters, reltol].|
//! rand("seed",0); n=2; A1=rand(n,n); A2=rand(n,n); Xs=diag(1:n); Q1=-(A1'*Xs+Xs*A1+0.1*eye(2,2)); Q2=-(A2'*Xs+Xs*A2+0.2*eye(2,2)); function [E,I,O]=evalf(L), X=L(1); E=X-diag(diag(X)); I=list(-(A1'*X+X*A1+Q1),-(A2'*X+X*A2+Q2)); O=-sum(diag(X)); endfunction; X=lmisolver(list(zeros(2,2)),evalf); [Y,Z,c]=evalf(X); disp(norm(Y)<1e-9), disp(min([spec(Z(1));spec(Z(2))])>-1e-6), disp(-c>=3) => T\n T\n T
//! function [E,I,O]=ev(L), X=L(1); E=X-X'; A=[-1 2;0 -3]; I=list(-(A'*X+X*A)-eye(2,2),X); O=[]; endfunction; X=lmisolver(list(zeros(2,2)),ev); X=X(1); disp(min(spec(X))>0), disp(max(spec([-1 2;0 -3]'*X+X*[-1 2;0 -3]))<-0.9) => T\n T
function [X,OPT]=lmisolver(X0,evalfunc,options)
  if argn(2)<3 then options=[1e3,1e-10,10,100,1e-10]; end, [v,ix]=%nl_flat(X0); m=length(v); o=zeros(m,1);
  [E0,I0,O0]=%nl_lme(evalfunc,X0,o,ix); G=zeros(length(E0),m); F=zeros(length(I0),m); c=zeros(m,1); bs=I0(2:1+I0(1)); I0=I0(2+length(bs):$); F=zeros(length(I0),m);
  for k=1:m, u=o; u(k)=1; [E,I,O]=%nl_lme(evalfunc,X0,u,ix); G(:,k)=E-E0; F(:,k)=I(2+length(bs):$)-I0; c(k)=O-O0; end
  // equalities: v = p+N*z
  if length(E0)==0 then p=v(:); N=eye(m,m); else p=v(:)-pinv(G)*(G*v(:)+E0); if norm(G*p+E0)>1e-7*(1+norm(E0)) then error("lmisolver: the equality constraints are not feasible"); end, N=kernel(G); end
  if size(N,2)==0 then z=[]; x=p; else [z,st]=nl_lmi__(bs,[I0+F*p F*N],N'*c,options(1),options(2),options(4),options(5)); if st<>0 then error("lmisolver: the inequality constraints are not feasible"); end, x=p+N*z; end
  X=%nl_unflat(X0,x,ix); OPT=O0+c'*x;
endfunction
function [v,ix]=%nl_flat(L)
  if type(L)<>15 then L=list(L); end, f=aplat(L); [v,ix]=list2vec(f); v=v(:);
endfunction
function X=%nl_unflat(X0,x,ix)
  [f,ind]=aplat(X0); X=recons(vec2list(x,ix),ind);
endfunction
function [E,I,O]=%nl_lme(fun,X0,x,ix)
  // evaluates the user function; I = [number of blocks; sizes; entries]
  [e,i,O]=fun(%nl_unflat(X0,x,ix)); if type(e)<>15 then e=list(e); end, if type(i)<>15 then i=list(i); end, if O==[] then O=0; end
  e=aplat(e); i=aplat(i); E=zeros(0,1); for k=1:length(e), if e(k)<>[] then E=[E;matrix(e(k),-1,1)]; end, end, n=[]; I=[]; for k=1:length(i), if i(k)<>[] then n=[n;size(i(k),1)]; I=[I;matrix(i(k),-1,1)]; end, end, I=[length(n);n;I];
endfunction
