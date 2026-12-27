//@ cat:Optimization (simplex and optimization objects)
//@ neldermead_new/neldermead_configure/neldermead_cget/neldermead_search/neldermead_get/neldermead_restart/neldermead_function/neldermead_destroy/neldermead_display|nm = neldermead_new() ; nm = neldermead_configure(nm, key, value) ; nm = neldermead_search(nm) ; x = neldermead_get(nm, "-xopt")|Direct search with a simplex, step by step or with your own settings. "-method": "fixed" (Spendley), "variable" (Nelder-Mead), "box" (bounds and constraints c >= 0) or "mine". The cost function is [f, index] = fun(x, index), or [f, c, index] with constraints.|function [f,index]=q(x,index), f=sum(x.^2), endfunction; nm=neldermead_new(); nm=neldermead_configure(nm,"-numberofvariables",2); nm=neldermead_configure(nm,"-function",q); nm=neldermead_configure(nm,"-x0",[1;1]); nm=neldermead_search(nm); neldermead_get(nm,"-fopt")<1e-10
//! function [f,index]=q(x,index), f=x(1)^2+x(2)^2, endfunction; global T; T=""; function stop=o(state,d), global T; stop=%f; if state=="iter" & or(d.iteration==[1:4 48:52]) then T=T+msprintf("%d %d %.3e %s;",d.iteration,d.funccount,d.fval,part(d.step,1:3)), end, endfunction; nm=neldermead_new(); nm=neldermead_configure(nm,"-numberofvariables",2); nm=neldermead_configure(nm,"-function",q); nm=neldermead_configure(nm,"-x0",[1;1]); nm=neldermead_configure(nm,"-outputcommand",o); nm=neldermead_search(nm); disp(T), disp(neldermead_get(nm,"-status")) => "1 5 2.000e+00 ini;2 6 2.000e+00 ref;3 8 5.000e-01 exp;4 9 5.000e-01 ref;48 92 8.557e-13 ref;49 94 7.893e-13 ins;50 96 1.601e-13 ins;51 98 1.291e-13 ins;52 100 3.139e-14 out;"\n "maxfuneval"
//! function [f,index]=r(x,index), f=100*(x(2)-x(1)^2)^2+(1-x(1))^2, endfunction; nm=neldermead_new(); nm=neldermead_configure(nm,"-numberofvariables",2); nm=neldermead_configure(nm,"-function",r); nm=neldermead_configure(nm,"-x0",[-1.2;1]); nm=neldermead_configure(nm,"-maxiter",200); nm=neldermead_configure(nm,"-maxfunevals",300); nm=neldermead_configure(nm,"-tolxrelative",10*%eps); function stop=o(st,d), stop=%f; if or(d.iteration==[4 5]) then mprintf("%d %d %.1e %s\n",d.iteration,d.funccount,d.fval,strcat(string(d.x)," ")), end, endfunction; nm=neldermead_configure(nm,"-outputcommand",o); nm=neldermead_search(nm); disp(neldermead_get(nm,"-fopt")<1e-25), disp(neldermead_get(nm,"-fx0")) => 4 11 1.0e+01 -1.0125 0.78125\n5 13 4.7e+00 -1.028125 1.1328125\n T\n 24.2
//! function [f,index]=q(x,index), f=x(1)^2+x(2)^2, endfunction; rand("seed",0); nm=neldermead_new(); nm=neldermead_configure(nm,"-numberofvariables",2); nm=neldermead_configure(nm,"-function",q); nm=neldermead_configure(nm,"-x0",[1.3;1.8]); nm=neldermead_configure(nm,"-method","box"); nm=neldermead_configure(nm,"-boundsmin",[1 1]); nm=neldermead_configure(nm,"-boundsmax",[2 2]); nm=neldermead_configure(nm,"-simplex0method","randbounds"); nm=neldermead_search(nm); disp(norm(neldermead_get(nm,"-xopt")-[1;1])<1e-3), disp(abs(neldermead_get(nm,"-fopt")-2)<1e-3) => T\n T
//! function [f,c,index]=p(x,index), f=[]; c=[]; if index==2|index==6 then f=-x(1)*x(2)*x(3); end, if index==5|index==6 then c1=x(1)+2*x(2)+2*x(3); c=[c1 72-c1]; end, endfunction; rand("seed",0); nm=neldermead_new(); K=list("-numberofvariables",3,"-function",p,"-x0",[1;1;1],"-maxiter",300,"-maxfunevals",300,"-method","box","-boundsmin",[0 0 0],"-boundsmax",[42 42 42],"-simplex0method","randbounds","-nbineqconst",2,"-tolxmethod",%f,"-tolsimplexizemethod",%f,"-boxtermination",%t,"-boxtolf",0.001,"-boxboundsalpha",0.0001); for k=1:2:length(K), nm=neldermead_configure(nm,K(k),K(k+1)); end, [nm,r]=neldermead_function(nm,[1;1;1]); disp(r), nm=neldermead_search(nm); disp(abs(neldermead_get(nm,"-fopt")+3456)<35), x=neldermead_get(nm,"-xopt"); disp(x(1)+2*x(2)+2*x(3)<=72) => -1.\n T\n T
//! function [f,index]=q(x,index,a,b), f=a*x(1)^2+b*x(2)^2, endfunction; nm=neldermead_new(); nm=neldermead_configure(nm,"-numberofvariables",2); nm=neldermead_configure(nm,"-function",list(q,1,2)); nm=neldermead_configure(nm,"-x0",[1;1]); nm=neldermead_configure(nm,"-storehistory",%t); nm=neldermead_search(nm); disp(norm(neldermead_get(nm,"-xopt"))<1e-5), h=neldermead_get(nm,"-historyfopt"); disp(length(h)==neldermead_get(nm,"-iterations")), h=neldermead_get(nm,"-historysimplex"); disp([size(h,2) size(h,3)]), nm=neldermead_destroy(nm); disp(neldermead_cget(nm,"-numberofvariables")) => T\n T\n 3.   2.\n 0.
//! function [f,index]=mk(x,index), if x(1)<=0 then f=2400*abs(x(1))^3+x(2)*(1+x(2)); else f=6*x(1)^3+x(2)*(1+x(2)); end, endfunction; K=list("-numberofvariables",2,"-function",mk,"-x0",[1;1],"-tolsimplexizerelative",1e-4,"-maxiter",200,"-maxfunevals",500,"-simplex0method","given","-coords0",[1 1;0 0;(1+sqrt(33))/8 (1-sqrt(33))/8]); nm=neldermead_new(); for k=1:2:length(K), nm=neldermead_configure(nm,K(k),K(k+1)); end, a=neldermead_search(nm); disp(norm(neldermead_get(a,"-xopt"))<1e-3), a=neldermead_restart(a); disp(abs(neldermead_get(a,"-fopt")+0.25)<1e-4), nm=neldermead_configure(nm,"-kelleystagnationflag",%t); nm=neldermead_configure(nm,"-restartflag",%t); nm=neldermead_configure(nm,"-restartdetection","kelley"); nm=neldermead_search(nm); disp(abs(neldermead_get(nm,"-fopt")+0.25)<1e-3), disp(neldermead_get(nm,"-restartnb")>0) => T\n T\n T\n T
//! function [f,index]=q(x,index), f=x(1)^2+x(2)^2-x(1)*x(2), endfunction; nm=neldermead_new(); K=list("-numberofvariables",2,"-function",q,"-x0",[2;2],"-tolxrelative",1e-8,"-simplex0method","spendley","-method","fixed"); for k=1:2:length(K), nm=neldermead_configure(nm,K(k),K(k+1)); end, nm=neldermead_search(nm); disp(neldermead_get(nm,"-fopt")<1e-6), disp(neldermead_cget(nm,"-method")), nm=execstr("neldermead_configure(nm,""-foo"",1)","errcatch"); disp(lasterror()) => T\n "fixed"\n "neldermead_configure: Unknown key -foo"
function this=neldermead_new()
  this=struct("numberofvariables",0,"function",[],"x0",[],"outputcommand",[],"storehistory",%f,"verbose",0,"verbosetermination",0,"boundsmin",[],"boundsmax",[],"nbineqconst",0);
  this.simplex0method="axes"; this.coords0=[]; this.simplex0length=1; this.simplex0deltausual=0.05; this.simplex0deltazero=0.0075; this.maxfunevals=100; this.maxiter=100;
  this.tolfunabsolute=0; this.tolfunrelative=%eps; this.tolfunmethod=%f; this.tolxabsolute=0; this.tolxrelative=sqrt(%eps); this.tolxmethod=%t; this.tolsimplexizemethod=%t; this.tolsimplexizeabsolute=0; this.tolsimplexizerelative=%eps; this.tolssizedeltafvmethod=%f; this.toldeltafv=%eps; this.tolvarianceflag=%f; this.tolabsolutevariance=0; this.tolrelativevariance=%eps;
  this.method="variable"; this.mymethod=[]; this.rho=1; this.chi=2; this.gamma=0.5; this.sigma=0.5; this.scalingsimplex0="tox0"; this.boxnbpoints=[]; this.boxineqscaling=0.5; this.guinalphamin=1e-5; this.boxreflect=1.3; this.boxtermination=%f; this.boxtolf=1e-5; this.boxnbmatch=5; this.boxboundsalpha=1e-6;
  this.kelleystagnationflag=%f; this.kelleynormalizationflag=%t; this.kelleystagnationalpha0=1e-4; this.restartflag=%f; this.restartdetection="oneill"; this.restartmax=3; this.restarteps=%eps; this.restartstep=1; this.restartsimplexmethod="oriented";
  this.simplexfn=""; this.fbarfn=""; this.foptfn=""; this.sigmafn=""; this.r=struct("funevals",0,"iterations",0,"xopt",[],"fopt",[],"historyxopt",[],"historyfopt",[],"fx0",[],"status","","historysimplex",[],"simplex0",[],"simplexopt",[],"restartnb",0);
endfunction
function this=neldermead_destroy(this)
  this=neldermead_new();
endfunction
function k=%nl_nmkey(this,key,who)
  if type(key)<>10 then error(who+": Wrong type for input argument #2: a string expected."); end
  k=part(key,2:length(key)); if part(key,1)<>"-" | k=="r" | ~isfield(this,k) then error(who+": Unknown key "+key); end
endfunction
function this=neldermead_configure(this,key,value)
  k=%nl_nmkey(this,key,"neldermead_configure");
  select k
  case "method" then if ~or(value==["fixed" "variable" "box" "mine"]) then error("neldermead_configure: Unknown value "+value+" for the -method option"); end
  case "simplex0method" then if ~or(value==["given" "axes" "spendley" "pfeffer" "randbounds"]) then error("neldermead_configure: Unknown value "+value+" for the -simplex0method option"); end
  case "restartsimplexmethod" then if ~or(value==["given" "axes" "spendley" "pfeffer" "randbounds" "oriented"]) then error("neldermead_configure: Unknown value "+value+" for the -restartsimplexmethod option"); end
  case "restartdetection" then if ~or(value==["oneill" "kelley"]) then error("neldermead_configure: Unknown value "+value+" for the -restartdetection option"); end
  end
  this(k)=value;
endfunction
function value=neldermead_cget(this,key)
  value=this(%nl_nmkey(this,key,"neldermead_cget"));
endfunction
function value=neldermead_get(this,key)
  k=part(key,2:length(key)); r=this.r; if ~isfield(r,k) then error("neldermead_get: Unknown key "+key); end, value=r(k);
endfunction
function this=neldermead_display(this)
  f=fieldnames(this); for k=1:size(f,"*"), if f(k)<>"r" then v=this(f(k)); if or(type(v)==[1 4 10]) then mprintf("%s : %s\n",f(k),strcat(string(matrix(v,1,-1))," ")); end, end, end
  r=this.r; mprintf("Status : %s\nIterations : %d\nFunction evaluations : %d\n",r.status,r.iterations,r.funevals); if r.xopt<>[] then mprintf("Xopt : %s\nFopt : %s\n",strcat(string(r.xopt')," "),string(r.fopt)); end
endfunction
function [this,result,c]=neldermead_function(this,x,index)
  if argn(2)<3 then index=2; end, f=this("function"); a=list(); c=[]; if type(f)==15 then g=f(1); for k=2:length(f), a($+1)=f(k); end, f=g; end, x=matrix(x,-1,1);
  if type(f)==1 then error("neldermead_function: Empty function (use -function option)."); end
  if this.nbineqconst>0 then [result,c,ii]=f(x,index,a(:)); if index==5 then result=c; end, else result=f(x,index,a(:)); end
  this.r.funevals=this.r.funevals+1; if this.verbose then mprintf("Function Evaluation #%d, index=%d, x= [%s]\n",this.r.funevals,index,strcat(string(x')," ")); end
endfunction
//! nm=neldermead_new(); nm=neldermead_display(nm); => numberofvariables : 0
//@ neldermead_defaultoutput|stop = neldermead_defaultoutput(state, data)|Output function that prints a line at every iteration: nm = neldermead_configure(nm, "-outputcommand", neldermead_defaultoutput).|
//! d=struct("x",[1;1],"fval",0.5,"iteration",3,"funccount",8,"step","expansion"); neldermead_defaultoutput("iter",d); => Iter. #3, Feval #8, Fval = 0.5 -- expansion
function stop=neldermead_defaultoutput(state,data)
  stop=%f; if state=="init" then mprintf("Initialization\n"); elseif state=="done" then mprintf("=================================\nEnd of Optimization\n"); end
  mprintf("Iter. #%d, Feval #%d, Fval = %s -- %s\n",data.iteration,data.funccount,string(data.fval),data.step);
endfunction
function stop=%nl_nmout(this,state,s,step)
  stop=%f; f=this.outputcommand; if type(f)==1 then return; end, a=list(); if type(f)==15 then g=f(1); for k=2:length(f), a($+1)=f(k); end, f=g; end
  F=s.fv; X=s.x; d=struct("x",X(1,:)',"fval",F(1),"iteration",this.r.iterations,"funccount",this.r.funevals,"simplex",s,"step",step); stop=f(state,d,a(:)); if type(stop)<>4 then stop=%f; end
endfunction
function [this,s]=%nl_nmfv(this,s,ind)
  X=s.x; F=s.fv; if F==[] then F=zeros(s.nbve,1); end, for k=ind, [this,f]=neldermead_function(this,X(k,:),2); F(k)=f; end, s.fv=F;
endfunction
function [this,ok]=%nl_nmok(this,x)
  ok=%t; x=matrix(x,1,-1); if this.boundsmin<>[] then ok=and(x>=matrix(this.boundsmin,1,-1)) & and(x<=matrix(this.boundsmax,1,-1)); end
  if ok & this.nbineqconst>0 then [this,c]=neldermead_function(this,x,5); ok=and(c>=0); end
endfunction
function x=%nl_nmbnd(this,x)
  if this.boundsmin<>[] then lo=matrix(this.boundsmin,1,-1); hi=matrix(this.boundsmax,1,-1); a=this.boxboundsalpha; k=x<lo; x(k)=lo(k)+a; k=x>hi; x(k)=hi(k)-a; end
endfunction
function [this,x,ok]=%nl_nmscale(this,x,ref)
  // moves x toward the reference point until the constraints hold
  x=%nl_nmbnd(this,x); a=1; y=x; [this,ok]=%nl_nmok(this,y); while ~ok & a>this.guinalphamin, a=a*this.boxineqscaling; y=(1-a)*ref+a*x; [this,ok]=%nl_nmok(this,y); end, x=y;
endfunction
function [this,s]=%nl_nmsimplex(this,x0,method)
  x0=matrix(x0,1,-1); n=this.numberofvariables; np=this.boxnbpoints; if np==[] then np=2*n; end
  select method
  case "given" then if this.coords0==[] then error("neldermead: the -coords0 option is empty"); end, s=optimsimplex_new(this.coords0);
  case "axes" then s=optimsimplex_new("axes",x0,[],matrix(this.simplex0length,1,-1));
  case "spendley" then s=optimsimplex_new("spendley",x0,[],this.simplex0length);
  case "pfeffer" then s=optimsimplex_new("pfeffer",x0,[],this.simplex0deltausual,this.simplex0deltazero);
  case "randbounds" then if this.boundsmin==[] | this.boundsmax==[] then error("neldermead: the ""randbounds"" method needs -boundsmin and -boundsmax"); end, s=optimsimplex_new("randbounds",x0,[],matrix(this.boundsmin,1,-1),matrix(this.boundsmax,1,-1),np);
  case "oriented" then o=this.r.simplexopt; g=optimsimplex_gradientfv(o); z=optimsimplex_size(o,"sigmaminus"); d=sign(matrix(g,1,-1)); d(d==0)=1; X=x0; for k=1:n, v=x0; v(k)=v(k)-0.5*z*d(k); X=[X;v]; end, s=optimsimplex_new(X);
  end
  if this.method=="box" then X=s.x; for k=2:s.nbve, if this.scalingsimplex0=="tocenter" then ref=mean(X(1:k-1,:),"r"); else ref=x0; end, [this,v,ok]=%nl_nmscale(this,X(k,:),ref); if ~ok then error("neldermead: Impossible to scale the vertex #"+string(k)+" into the constraints"); end, X(k,:)=v; end, s.x=X; end
  [this,s]=%nl_nmfv(this,s,1:s.nbve);
endfunction
function [this,t,st,m]=%nl_nmstop(this,s,p,m)
  // the rules of the documentation, in the same order; p: values of the previous iteration
  t=%t; st="continue"; r=this.r; F=s.fv; z=optimsimplex_size(s); if this.verbosetermination then mprintf("  > iterations=%d >= maxiter=%d\n  > funevals=%d >= maxfunevals=%d\n  > simplex size=%.3e\n",r.iterations,this.maxiter,r.funevals,this.maxfunevals,z); end
  if r.iterations>=this.maxiter then st="maxiter"; return; end
  if r.funevals>=this.maxfunevals then st="maxfuneval"; return; end
  if this.tolfunmethod then if abs(F(1))<this.tolfunrelative*abs(p.f)+this.tolfunabsolute then st="tolf"; return; end, end
  if p.go then
    if this.tolxmethod then c=optimsimplex_center(s); if norm(c-p.c)<this.tolxrelative*norm(c)+this.tolxabsolute then st="tolx"; return; end, end
    if this.tolsimplexizemethod then if z<this.tolsimplexizerelative*p.z0+this.tolsimplexizeabsolute then st="tolsize"; return; end, end
    if this.tolssizedeltafvmethod then if z<this.tolsimplexizeabsolute & abs(F($)-F(1))<this.toldeltafv then st="tolsizedeltafv"; return; end, end
    if this.kelleystagnationflag then sg=matrix(optimsimplex_gradientfv(s),-1,1); if mean(F)>p.m-p.alpha*(sg'*sg) then st="kelleystagnation"; return; end, end
    if this.boxtermination then if abs(F($)-F(1))<this.boxtolf then m=m+1; if m>=this.boxnbmatch then st="tolboxf"; return; end, else m=0; end, end
    if this.tolvarianceflag then if variance(F)<this.tolrelativevariance*p.v0+this.tolabsolutevariance then st="tolvariance"; return; end, end
  end
  t=%f;
endfunction
function this=%nl_nmalgo(this,s)
  if this.method=="mine" then this.r.simplexopt=s; f=this.mymethod; this=f(this); return; end
  s=optimsimplex_sort(s); n=this.numberofvariables; step="init"; m=0; p=struct("go",%f,"f",this.r.fx0,"c",[],"m",0,"z0",optimsimplex_size(s),"v0",variance(s.fv),"alpha",this.kelleystagnationalpha0); if this.kelleystagnationflag & this.kelleynormalizationflag then nsg=norm(optimsimplex_gradientfv(s)); if nsg>0 then p.alpha=p.alpha*p.z0/nsg; end, end
  st="continue"; if %nl_nmout(this,"init",s,step) then st="userstop"; end
  while st=="continue"
    this.r.iterations=this.r.iterations+1; X=s.x; F=s.fv; nv=s.nbve; if this.storehistory then i=this.r.iterations; h=this.r.historyxopt; if i==1 then h=list(); end, h(i)=X(1,:)'; this.r.historyxopt=h; h=this.r.historyfopt; h(i)=F(1); this.r.historyfopt=h; H=this.r.historysimplex; H(i,1:nv,1:n)=matrix(X,1,nv,n); this.r.historysimplex=H; end
    if this.simplexfn+this.fbarfn+this.foptfn+this.sigmafn<>"" then %nl_nmfiles(this,s); end
    if this.verbose then mprintf("Iteration #%d\nFunction Eval #%d\nXopt : [%s]\nFopt : %s\nSize : %s\n",this.r.iterations,this.r.funevals,strcat(string(X(1,:))," "),string(F(1)),string(optimsimplex_size(s))); end
    if %nl_nmout(this,"iter",s,step) then st="userstop"; break; end
    [this,t,st,m]=%nl_nmstop(this,s,p,m); if t then break; end, p.go=%t; p.f=F(1); p.c=optimsimplex_center(s); p.m=mean(F);
    b=optimsimplex_xbar(s); xh=X(nv,:); fh=F(nv);
    select this.method
    case "variable" then
      xr=(1+this.rho)*b-this.rho*xh; [this,fr]=neldermead_function(this,xr); sh=%f;
      if fr>=F(1) & fr<F(nv-1) then X(nv,:)=xr; F(nv)=fr; step="reflection";
      elseif fr<F(1) then q=this.rho*this.chi; xe=(1+q)*b-q*xh; [this,fe]=neldermead_function(this,xe); if fe<fr then X(nv,:)=xe; F(nv)=fe; step="expansion"; else X(nv,:)=xr; F(nv)=fr; step="reflection"; end
      elseif fr<fh then q=this.rho*this.gamma; xc=(1+q)*b-q*xh; [this,fc]=neldermead_function(this,xc); if fc<=fr then X(nv,:)=xc; F(nv)=fc; step="outsidecontraction"; else sh=%t; end
      else xc=(1-this.gamma)*b+this.gamma*xh; [this,fc]=neldermead_function(this,xc); if fc<fh then X(nv,:)=xc; F(nv)=fc; step="insidecontraction"; else sh=%t; end
      end
    case "fixed" then
      xr=(1+this.rho)*b-this.rho*xh; [this,fr]=neldermead_function(this,xr); sh=%f;
      if fr<fh then X(nv,:)=xr; F(nv)=fr; step="reflection";
      else b2=optimsimplex_xbar(s,nv-1); xr=(1+this.rho)*b2-this.rho*X(nv-1,:); [this,fr]=neldermead_function(this,xr); if fr<fh then X(nv-1,:)=xr; F(nv-1)=fr; step="reflectionnext"; else sh=%t; end, end
    case "box" then
      sh=%f; xr=(1+this.boxreflect)*b-this.boxreflect*xh; [this,xr,ok]=%nl_nmscale(this,xr,b); if ok then [this,fr]=neldermead_function(this,xr); a=1; x1=xr; while fr>=fh & a>this.guinalphamin, a=a*this.boxineqscaling; xr=(1-a)*b+a*x1; [this,in]=%nl_nmok(this,xr); if in then [this,fr]=neldermead_function(this,xr); end, end, ok=fr<fh; end
      if ok then X(nv,:)=xr; F(nv)=fr; step="boxreflection"; else st="impossibleimprovement"; end
    end
    if sh then for k=2:nv, X(k,:)=(1-this.sigma)*X(1,:)+this.sigma*X(k,:); [this,f]=neldermead_function(this,X(k,:)); F(k)=f; end, step="shrink"; end
    s.x=X; s.fv=F; s=optimsimplex_sort(s);
  end
  X=s.x; F=s.fv; this.r.xopt=X(1,:)'; this.r.fopt=F(1); this.r.status=st; this.r.simplexopt=s; %nl_nmout(this,"done",s,"done");
endfunction
function again=%nl_nmagain(this)
  again=%f; if this.restartdetection=="kelley" then again=this.r.status=="kelleystagnation"; return; end
  x=this.r.xopt; h=matrix(this.restartstep,1,-1); if length(h)==1 then h=h*ones(1,length(x)); end
  for k=1:length(x), for d=[1 -1], y=x; y(k)=y(k)+d*h(k)*this.restarteps; [t,f]=neldermead_function(this,y); if f<this.r.fopt then again=%t; return; end, end, end
endfunction
function this=neldermead_search(this,warn)
  n=this.numberofvariables; if n==0 then error("neldermead_search: The number of variables is zero (use -numberofvariables)."); end, if length(this.x0)<>n then error("neldermead_search: The number of variables "+string(n)+" does not match the size of the initial guess "+string(length(this.x0))+"."); end
  if this.method=="box" then [this,ok]=%nl_nmok(this,this.x0); if ~ok then error("neldermead_search: The initial guess does not satisfy the bounds and the constraints."); end, end
  c=neldermead_new(); this.r=c.r; [this,f]=neldermead_function(this,this.x0); [this,f]=neldermead_function(this,this.x0); this.r.fx0=f; [this,s]=%nl_nmsimplex(this,this.x0,this.simplex0method); this.r.simplex0=s; fn=[this.simplexfn this.fbarfn this.foptfn this.sigmafn]; for k=1:4, if fn(k)<>"" then fd=mopen(fn(k),"w"); mclose(fd); end, end
  this=%nl_nmalgo(this,s); if this.restartflag then while this.r.restartnb<this.restartmax & ~or(this.r.status==["maxiter" "maxfuneval" "userstop"]), if ~%nl_nmagain(this) then break; end, this=neldermead_restart(this); end, end
endfunction
function this=neldermead_restart(this)
  if this.r.xopt==[] then error("neldermead_restart: run neldermead_search first."); end
  [this,s]=%nl_nmsimplex(this,this.r.xopt,this.restartsimplexmethod); this.r.restartnb=this.r.restartnb+1; this=%nl_nmalgo(this,s);
endfunction
function %nl_nmfiles(this,s)
  fn=[this.simplexfn this.fbarfn this.foptfn this.sigmafn]; F=s.fv; X=s.x; L=[strcat(string(matrix(X',1,-1))," ") string(mean(F)) string(F(1)) string(optimsimplex_size(s))];
  for k=1:4, if fn(k)<>"" then fd=mopen(fn(k),"a"); mfprintf(fd,"%s\n",string(this.r.iterations)+" "+L(k)); mclose(fd); end, end
endfunction
//@ nmplot_new/nmplot_configure/nmplot_cget/nmplot_search/nmplot_get/nmplot_restart/nmplot_function/nmplot_display/nmplot_destroy|nm = nmplot_new() ; nm = nmplot_configure(nm, key, value) ; nm = nmplot_search(nm)|neldermead with files that keep the history of the simplex ("-simplexfn"), of the mean and minimum value ("-fbarfn", "-foptfn") and of the size ("-sigmafn").|
//@ nmplot_contour/nmplot_simplexhistory/nmplot_historyplot|[nm, x, y, z] = nmplot_contour(nm, xmin, xmax, ymin, ymax, nx, ny) ; nmplot_simplexhistory(nm) ; nmplot_historyplot(nm, file, title, xlabel, ylabel)|Level curves of the cost function, all the simplices of the search, or one history curve.|
//! function [y,index]=q(x,index), y=x(1)^2+x(2)^2-x(1)*x(2); endfunction; nm=nmplot_new(); K=list("-numberofvariables",2,"-function",q,"-x0",[2;2],"-maxiter",100,"-maxfunevals",300,"-tolxrelative",1e-8,"-simplex0method","spendley","-method","fixed","-simplexfn","h.simplex.txt","-foptfn","h.fopt.txt"); for k=1:2:length(K), nm=nmplot_configure(nm,K(k),K(k+1)); end, nm=nmplot_search(nm); disp(size(mgetl("h.fopt.txt"),1)==nmplot_get(nm,"-iterations")), clf(); [nm,x,y,z]=nmplot_contour(nm,-2,4,-2,4,20,15); disp(size(z)), nmplot_simplexhistory(nm); a=gca(); n=size(a.children,"*"); disp(n>1), clf(); nmplot_historyplot(nm,"h.fopt.txt","T","it"); a=gca(); disp(a.title.text), disp(nmplot_cget(nm,"-method")), nm=nmplot_restart(nm); disp(nmplot_get(nm,"-restartnb")), [nm,r]=nmplot_function(nm,[1;0]); disp(r), nm=nmplot_destroy(nm); disp(nmplot_cget(nm,"-maxiter")), mdelete("h.simplex.txt"); mdelete("h.fopt.txt"); => T\n 20.   15.\n T\n "T"\n "fixed"\n 1.\n 1.\n 100.
//! nm=nmplot_new(); nm=nmplot_display(nm); => numberofvariables : 0
function this=nmplot_new()
  this=neldermead_new();
endfunction
function this=nmplot_destroy(this)
  this=neldermead_new();
endfunction
function this=nmplot_configure(this,key,value)
  this=neldermead_configure(this,key,value);
endfunction
function value=nmplot_cget(this,key)
  value=neldermead_cget(this,key);
endfunction
function value=nmplot_get(this,key)
  value=neldermead_get(this,key);
endfunction
function this=nmplot_display(this)
  this=neldermead_display(this);
endfunction
function this=nmplot_search(this)
  this=neldermead_search(this);
endfunction
function this=nmplot_restart(this)
  this=neldermead_restart(this);
endfunction
function [this,result]=nmplot_function(this,x,index)
  if argn(2)<3 then index=2; end, [this,result]=neldermead_function(this,x,index);
endfunction
function [this,xdata,ydata,zdata]=nmplot_contour(this,xmin,xmax,ymin,ymax,nx,ny)
  xdata=linspace(xmin,xmax,nx); ydata=linspace(ymin,ymax,ny); zdata=zeros(nx,ny); for i=1:nx, for j=1:ny, [t,f]=neldermead_function(this,[xdata(i);ydata(j)]); zdata(i,j)=f; end, end, contour(xdata,ydata,zdata,10);
endfunction
function this=nmplot_simplexhistory(this,colorforeground,markforeground,markstyle)
  if argn(2)<2 then colorforeground=5; end, if argn(2)<3 then markforeground=3; end, if argn(2)<4 then markstyle=9; end
  if this.numberofvariables<>2 then error("nmplot_simplexhistory: two variables expected."); end, L=mgetl(this.simplexfn); P=[]; Q=[];
  for k=1:size(L,1), v=strtod(strsplit(L(k)," ")); v=matrix(v(2:$),2,-1); P=[P v(1,:) v(1,1) %nan]; Q=[Q v(2,:) v(2,1) %nan]; end
  plot2d(P,Q,colorforeground); e=gce(); if e.type=="Compound" then e=e.children(1); end, e.mark_mode="on"; e.mark_style=markstyle; e.mark_foreground=markforeground;
endfunction
function this=nmplot_historyplot(this,datafile,mytitle,myxlabel,myylabel)
  if argn(2)<2 then datafile=this.foptfn; end, if argn(2)<3 then mytitle=""; end, if argn(2)<4 then myxlabel=""; end, if argn(2)<5 then myylabel=""; end
  L=mgetl(datafile); X=[]; Y=[]; for k=1:size(L,1), v=strtod(strsplit(L(k)," ")); X(k)=v(1); Y(k)=v(2); end, plot(X,Y); xtitle(mytitle,myxlabel,myylabel);
endfunction
