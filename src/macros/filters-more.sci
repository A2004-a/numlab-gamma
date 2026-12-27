//@ cat:Filter optimization
function [g,gr,gt]=%nl_gdl(r,t,w)
  // group delay terms (1-r*cos)/(1+r^2-2*r*cos) of the root r*exp(i*t) and of its conjugate, with derivatives in r and t
  o=ones(w); R=r*o; g=0; gr=0; gt=0;
  for s=[1 -1]
    a=ones(r)*w-s*(t*o); c=cos(a); n=1-R.*c; k=1+R.^2-2*R.*c; g=g+n./k; gr=gr+(-c.*k-n.*(2*R-2*c))./k.^2;
    dc=s*sin(a); gt=gt+(-R.*dc.*k+n.*(2*R.*dc))./k.^2;
  end
endfunction
function [c,G]=%nl_lpc(p,e,wt,De)
  // weighted sum of e^(2p) and its gradient, De: one row for each parameter
  c=sum(wt.*e.^(2*p)); G=De*(2*p*wt.*e.^(2*p-1))';
endfunction
function v=%nl_spec1(v,n,d)
  // a specification as a row of n values
  v=matrix(v,1,-1); if v==[] then v=d; end, if size(v,"*")==1 then v=v*ones(1,n); end
  if size(v,"*")<>n then error("iirlp: Wrong size for input arguments: one value for each frequency expected."); end
endfunction
//@ iirgroup|[lt, grad] = iirgroup(p, r, theta, omega, wt, td)|Lp criterion sum(wt*(tau-td)^(2p)) of the group delay of an IIR filter and its gradient. r and theta are the modules and arguments of the zeros (first half) and of the poles (second half); each one goes with its conjugate. grad has the columns d/dr and d/dtheta.|[lt,g]=iirgroup(1,[1;0.8],[1;0.5],0.1:0.1:3,1,0)
//! w=0.1:0.1:3; [c,g]=iirgroup(1,[0;0.5],[0;0],w,1,0); tau=2*(1-0.5*cos(w))./(1.25-cos(w))-2; disp(abs(c-sum(tau.^2))<1d-9) => T
//! w=0.1:0.2:3; r=[1.1;0.7]; t=[1.5;0.6]; [c,g]=iirgroup(2,r,t,w,1,2); h=1d-6; n=[]; for k=1:2, d=zeros(2,1); d(k)=h; n=[n;[iirgroup(2,r+d,t,w,1,2)-iirgroup(2,r-d,t,w,1,2) iirgroup(2,r,t+d,w,1,2)-iirgroup(2,r,t-d,w,1,2)]/2/h]; end, disp(max(abs(n-g)./abs(g))<1d-3) => T
function [lt,grad]=iirgroup(p,r,theta,omega,wt,td)
  r=r(:); t=theta(:); w=matrix(omega,1,-1); n=size(w,"*"); m=size(r,"*")/2;
  if m<>int(m) | size(t,"*")<>2*m then error("iirgroup: Wrong size for input arguments #2 and #3: as many zeros as poles expected."); end
  [g,gr,gt]=%nl_gdl(r,t,w); s=[-ones(m,1);ones(m,1)]; o=ones(1,n);
  tau=s'*g; [lt,G1]=%nl_lpc(p,tau-%nl_spec1(td,n,0),%nl_spec1(wt,n,1),(s*o).*gr); [lt,G2]=%nl_lpc(p,tau-%nl_spec1(td,n,0),%nl_spec1(wt,n,1),(s*o).*gt); grad=[G1 G2];
endfunction
function [la,grad]=%nl_iirmod(p,r,t,w,wa,ad)
  // the same criterion for the amplitude
  r=r(:); t=t(:); w=matrix(w,1,-1); n=size(w,"*"); m=size(r,"*")/2; o=ones(1,n); s=[ones(m,1);-ones(m,1)]; L=0; gr=0; gt=0;
  for q=[1 -1], a=ones(r)*w-q*(t*o); c=cos(a); R=r*o; k=1+R.^2-2*R.*c; L=L+log(max(k,1d-300))/2; gr=gr+(R-c)./max(k,1d-300); gt=gt-R.*(q*sin(a))./max(k,1d-300); end
  H=exp(s'*L); e=H-%nl_spec1(ad,n,0); [la,G1]=%nl_lpc(p,e,%nl_spec1(wa,n,1),(s*o).*gr.*(ones(r)*H)); [la,G2]=%nl_lpc(p,e,%nl_spec1(wa,n,1),(s*o).*gt.*(ones(r)*H)); grad=[G1 G2];
endfunction
//@ iirlp|[cost, grad, ind] = iirlp(x, ind, p [, flag], lambda, omega, ad, wa, td, wt)|Lp criterion for the design of IIR filters. x has one row [module argument] for each zero (first half) and each pole (second half). flag "a": amplitude, "gd": group delay; without flag: lambda*amplitude + (1-lambda)*group delay. Use it as the cost function of optim.|[c,g,ind]=iirlp([1 1;0.8 0.5],4,1,0.5,0.1:0.1:3,1,1,0,1)
//! w=0.1:0.1:3; x=[0.9 1.5;0.7 0.5]; a=iirlp(x,4,1,"a",0.3,w,1,1,2,1); b=iirlp(x,4,1,"gd",0.3,w,1,1,2,1); c=iirlp(x,4,1,0.3,w,1,1,2,1); disp(abs(c-0.3*a-0.7*b)<1d-10) => T
//! w=0.1:0.1:3; x=[0.9 1.5;0.7 0.5]; z=exp(%i*w); H=abs((z-0.9*exp(1.5*%i)).*(z-0.9*exp(-1.5*%i))./(z-0.7*exp(0.5*%i))./(z-0.7*exp(-0.5*%i))); disp(abs(iirlp(x,4,2,"a",1,w,1,1,0,1)-sum((H-1).^4))/sum((H-1).^4)<1d-10) => T
//! w=0.1:0.2:3; x=[0.9 1.5;0.7 0.5]; [c,g]=iirlp(x,4,1,"a",1,w,1,1,0,1); h=1d-7; n=zeros(2,2); for i=1:2, for j=1:2, y=x; y(i,j)=y(i,j)+h; n(i,j)=(iirlp(y,4,1,"a",1,w,1,1,0,1)-c)/h; end, end, disp(max(abs(n-g)./abs(g))<1d-3) => T
//! w=linspace(0.05,3,40); ad=bool2s(w<1); deff("[f,g,i]=cst(x,i)","[f,g,i]=iirlp(x,i,1,""a"",1,w,ad,1,0,1)"); x0=[1 2;0.5 0.5]; f0=cst(x0,4); [f,x]=optim(cst,x0); disp(f<f0/5) => T
function [cost,grad,ind]=iirlp(x,ind,p,varargin)
  L=varargin; if type(L(1))==10 then flag=L(1); L(1)=null(); else flag="both"; end
  if length(L)<>6 then error("iirlp: Wrong number of input arguments: 9 or 10 expected."); end
  lambda=L(1); w=L(2); ad=L(3); wa=L(4); td=L(5); wt=L(6); r=x(:,1); t=x(:,2);
  select flag
  case "a" then [cost,grad]=%nl_iirmod(p,r,t,w,wa,ad);
  case "gd" then [cost,grad]=iirgroup(p,r,t,w,wt,td);
  else
    [ca,ga]=%nl_iirmod(p,r,t,w,wa,ad); [ct,gt]=iirgroup(p,r,t,w,wt,td); cost=lambda*ca+(1-lambda)*ct; grad=lambda*ga+(1-lambda)*gt;
  end
endfunction
//@ lattp|[la, lb] = lattp(n, p, cov)|MA part of a vector ARMA(n,p) process: for each order k = 1 to p of the MA part, la(k) is the AR polynomial of degree n that fits the covariances after lag k, and lb(k) its residual.|[la,lb]=lattp(2,1,0.5.^(0:9)')
//! c=0.5.^(0:9)'; c(1)=3; [la,lb]=lattp(1,3,c); disp(length(la)), disp(la(3)), disp(abs(lb(2))<1d-10) => 3.\n  -0.5 + z\n  T
//! r=[4;2.9;1.6;0.65;0.075]; for k=6:12, r(k)=1.1*r(k-1)-0.4*r(k-2); end, la=lattp(2,3,r); disp(norm(coeff(la(3))-[0.4 -1.1 1])<1d-8) => T
function [la,lb]=lattp(n,p,cov)
  d=size(cov,2); if d>size(cov,1) then cov=cov.'; d=size(cov,2); end
  if n+p>size(cov,1)/d-1 then error("lattp: not enough covariances for this order"); end
  la=list(); lb=list(); for k=1:p, A=%nl_yw(n,k,cov,d); la(k)=%nl_ywp(A,n,d); S=%nl_lag(cov,k,d); for q=1:n, S=S-A(:,(q-1)*d+1:q*d)*%nl_lag(cov,k-q,d); end, lb(k)=S; end
endfunction
//@ fstair|[AE, EE, QE, ZE, nblcks, muk, nuk, muk0, nuk0, mnei] = fstair(A, E, Q, Z, stair, rk, tol)|Staircase form of the pencil s*E-A, where [E,Q,Z,stair,rk]=ereduc(E0,tol) and A=Q*A0*Z. QE and ZE include Q and Z. muk0, nuk0: column and row sizes of the blocks of the (epsilon,infinite) part; muk, nuk: of the epsilon part; mnei: rows and columns of the epsilon part, then of the infinite part.|A0=[1 2 3;4 5 6]; [E,Q,Z,st,rk]=ereduc([1 0 0;0 0 0],1d-12); [AE,EE,QE,ZE]=fstair(Q*A0*Z,E,Q,Z,st,rk,1d-12)
//! rand("seed",0); F=randpencil([1,2],[2],[-1,3],[1]); [m,n]=size(F); F=rand(m,m)*F*rand(n,n); [E0,A0]=pen2ea(F); [E,Q,Z,st,rk]=ereduc(E0,1d-10); [AE,EE,QE,ZE,nb,mu,nu,mu0,nu0,mn]=fstair(Q*A0*Z,E,Q,Z,st,rk,1d-9); disp(norm(QE*E0*ZE-EE)+norm(QE*A0*ZE-AE)<1d-9), disp(norm(QE*QE'-eye(m,m))<1d-10), disp(mn), disp([sum(mu0) sum(nu0)]), disp([sum(mu) sum(nu)]), disp(norm(AE(6:m,1:7))+norm(EE(6:m,1:7))<1d-8) => T\n T\n 3. 5. 2. 2.\n 7. 5.\n 5. 3.\n T
function [AE,EE,QE,ZE,nblcks,muk,nuk,muk0,nuk0,mnei]=fstair(A,E,Q,Z,stair,rk,tol)
  [m,n]=size(E); [q,z,m0,n0,muk0,nuk0]=%nl_kst(E,A,tol); EE=q*E*z; AE=q*A*z; nblcks=size(nuk0,"*"); mi=0; ni=0;
  if m0>0 & n0>0 then
    [q1,z1,mi,ni]=%nl_kstb(EE(1:m0,1:n0),AE(1:m0,1:n0),tol);
    q(1:m0,:)=q1*q(1:m0,:); z(:,1:n0)=z(:,1:n0)*z1; EE=q*E*z; AE=q*A*z;
  end
  me=m0-mi; ne=n0-ni; muk=[]; nuk=[]; if ne>0 then [q2,z2,a,b,muk,nuk]=%nl_kst(EE(1:me,1:ne),AE(1:me,1:ne),tol); if me>0 then q(1:me,:)=q2*q(1:me,:); end, z(:,1:ne)=z(:,1:ne)*z2; EE=q*E*z; AE=q*A*z; end
  EE=clean(EE,tol); AE=clean(AE,tol); QE=q*Q; ZE=Z*z; mnei=[me ne mi ni];
endfunction
//@ wfir_gui|[ftype, forder, cfreq, wtype, fpar] = wfir_gui()|Asks for the parameters of a windowed FIR filter, draws its frequency response and returns the parameters for wfir. Empty results when cancelled.|[ft,n,cf,wt,fp]=wfir_gui()
function [ftype,forder,cfreq,wtype,fpar]=wfir_gui()
  ftype=[]; forder=[]; cfreq=[]; wtype=[]; fpar=[]; v=["lp";"21";"0.2 0";"hm";"0 0"]; t=["Windowed FIR filter"];
  while %t
    r=x_mdialog(t,["Type: lp, hp, bp or sb";"Order (odd for hp and sb)";"Cut-off frequencies between 0 and 0.5";"Window: re, tr, hm, hn, kr or ch";"Window parameters"],v);
    if r==[] then return; end
    v=r; n=evstr(v(2)); cf=evstr("["+v(3)+"]"); fp=evstr("["+v(5)+"]"); m=[];
    if ~or(v(1)==["lp" "hp" "bp" "sb"]) then m=[m;"The type must be lp, hp, bp or sb."]; end
    if ~or(v(4)==["re" "tr" "hm" "hn" "kr" "ch"]) then m=[m;"The window must be re, tr, hm, hn, kr or ch."]; end
    if size(n,"*")<>1 | n<1 | n<>int(n) then m=[m;"The order must be a positive integer."]; elseif or(v(1)==["hp" "sb"]) & modulo(n,2)==0 then m=[m;"The order must be odd for hp and sb."]; end
    if size(cf,"*")==1 then cf=[cf 0]; end, if size(fp,"*")<2 then fp=[fp 0 0]; fp=fp(1:2); end
    if min(cf)<0 | max(cf)>0.5 then m=[m;"The frequencies must be between 0 and 0.5."]; elseif or(v(1)==["bp" "sb"]) & cf(2)<=cf(1) then m=[m;"The second frequency must be larger than the first."]; end
    if m==[] then break; end, t=["Windowed FIR filter";m];
  end
  ftype=v(1); forder=n; cfreq=cf; wtype=v(4); fpar=fp; [w,h,f]=wfir(ftype,forder,cfreq,wtype,fpar); clf(); plot(f,h); xgrid(); xtitle("Windowed FIR filter","normalized frequency","magnitude");
endfunction
