//@ cat:Linear algebra
//@ im_inv|[X, dim, Y] = im_inv(A, B [,tol])|Inverse image A^(-1)(range(B)): the first dim columns of X span all x with A*x in the range of B. Y puts [Y*A*X, Y*B] in the block form [A11 A12; 0 A22], [B1; 0].|[X,d]=im_inv([1 0;0 1],[1;0])
//! A=[1 2 3;4 5 6;7 8 10]; B=[1;0;1]; [X,d,Y]=im_inv(A,B); W=Y*A*X; V=Y*B; disp(d), disp(norm(W(2:3,1:d))<1e-12), disp(norm(V(2:3))<1e-12), disp(norm(Y*Y'-eye(3,3))<1e-12) => 1.\n T\n T\n T
function [X,dim,Y]=im_inv(A,B,tol)
  if argn(2)<3 then tol=100*%eps; end
  m=size(B,1); n=size(A,2); [Y,rk]=rowcomp(B); R=Y*A; R=R(rk+1:m,:);
  if R==[] | norm(R,1)<=tol*max(1,norm(A,1)) then X=eye(n,n); dim=n; return; end
  [U,s,V]=svd(R); if min(size(s))==1 then s=s(1); else s=diag(s); end
  k=sum(s>tol*max(1,norm(A,1))); dim=n-k; X=[V(:,k+1:n) V(:,1:k)];
endfunction
function [Q,Z,m0,n0,mu,nu]=%nl_kst(E,A,tol)
  // top left block: the columns killed by E, step by step
  [m,n]=size(E); Q=eye(m,m); Z=eye(n,n); m0=0; n0=0; mu=[]; nu=[];
  while n0<n
    E1=E(m0+1:m,n0+1:n); c=n-n0; r=0; V=eye(c,c);
    if m0<m then [U,s,V]=svd(E1); if min(size(s))==1 then s=s(1); else s=diag(s); end, r=sum(s>tol); V=V(:,c:-1:1); end
    k=c-r; if k==0 then break; end
    Z(:,n0+1:n)=Z(:,n0+1:n)*V; E(:,n0+1:n)=E(:,n0+1:n)*V; A(:,n0+1:n)=A(:,n0+1:n)*V; if m0<m then E(m0+1:m,n0+1:n0+k)=0; end
    r=0;
    if m0<m then
      [U,s,W]=svd(A(m0+1:m,n0+1:n0+k)); if min(size(s))==1 then s=s(1); else s=diag(s); end, r=sum(s>tol);
      Q(m0+1:m,:)=U'*Q(m0+1:m,:); E(m0+1:m,:)=U'*E(m0+1:m,:); A(m0+1:m,:)=U'*A(m0+1:m,:); if m0+r<m then A(m0+r+1:m,n0+1:n0+k)=0; end
    end
    mu=[mu k]; nu=[nu r]; m0=m0+r; n0=n0+k;
  end
endfunction
function [Q,Z,m1,n1,mu,nu]=%nl_kstb(E,A,tol)
  // bottom right block: the rows killed by E, step by step
  [m,n]=size(E); [Zp,Qp,n0,m0,mu,nu]=%nl_kst(E($:-1:1,$:-1:1)',A($:-1:1,$:-1:1)',tol);
  Q=Qp($:-1:1,$:-1:1)'; Z=Zp($:-1:1,$:-1:1)'; m1=m0; n1=n0;
endfunction
//@ kroneck|[Q, Z, Qd, Zd, numbeps, numbeta] = kroneck(F)|Kronecker form of a matrix pencil F=s*E-A (or kroneck(E, A)): orthogonal Q and Z make Q*F*Z block triangular with the epsilon, infinite, finite and eta parts. Qd and Zd are their numbers of rows and columns.|F=randpencil([0,1],[2],[-1,0,1],[3]); [Q,Z,Qd,Zd]=kroneck(F); Qd, Zd
//! rand("seed",0); F=randpencil([1,1,2],[2,3],[-1,3,1],[0,3]); Q=rand(17,17); Z=rand(18,18); F=Q*F*Z; [Q,Z,Qd,Zd,ne,nt]=kroneck(F); disp(Qd), disp(Zd), disp(ne), disp(nt), W=Q*coeff(F,1)*Z; V=-Q*coeff(F,0)*Z; k=10:12; l=13:15; disp(clean(gsort(real(spec(W(k,l)\V(k,l))),"g","i")',1e-6)), disp(norm(tril(W(5:17,1:7)))<1e-9) => 4.   5.   3.   5.\n 7.   5.   3.   3.\n 0.   2.   1.\n 1.   0.   0.   1.\n -1.   1.   3.\n T
function [Q,Z,Qd,Zd,numbeps,numbeta]=kroneck(E,A)
  if argn(2)==1 then [E,A]=pen2ea(E); end
  [m,n]=size(E); tol=1e-10*max(1,norm([E A],1));
  [Q,Z,m0,n0,mu,nu]=%nl_kst(E,A,tol); E=Q*E*Z; A=Q*A*Z; numbeps=mu-nu;
  // the epsilon part and the infinite part
  me=0; ne=0;
  if n0>0 then
    mi=0; ni=0; if m0>0 then [q,z,mi,ni]=%nl_kstb(E(1:m0,1:n0),A(1:m0,1:n0),tol); Q(1:m0,:)=q*Q(1:m0,:); Z(:,1:n0)=Z(:,1:n0)*z; end
    me=m0-mi; ne=n0-ni;
  end
  // the finite part and the eta part
  mt=0; nt=0; numbeta=[];
  if m0<m then
    if n0<n then [q,z,mt,nt,mu,nu]=%nl_kstb(E(m0+1:m,n0+1:n),A(m0+1:m,n0+1:n),tol); Q(m0+1:m,:)=q*Q(m0+1:m,:); Z(:,n0+1:n)=Z(:,n0+1:n)*z; numbeta=mu-nu; else mt=m-m0; numbeta=mt; end
  end
  Qd=[me, m0-me, m-m0-mt, mt]; Zd=[ne, n0-ne, n-n0-nt, nt];
  while numbeps<>[], if numbeps($)<>0 then break; end, numbeps($)=[]; end
  while numbeta<>[], if numbeta($)<>0 then break; end, numbeta($)=[]; end
endfunction
function y=%nl_ap(A,x,varargin)
  if type(A)==15 then f=A(1); r=A; r(1)=null(); y=f(x,r(:)); elseif type(A)==13 | type(A)==11 then y=A(x,varargin(:)); else y=A*x; end
endfunction
function y=%nl_pr(M,x,varargin)
  if type(M)==15 | type(M)==13 | type(M)==11 then y=%nl_ap(M,x,varargin(:)); elseif M==[] then y=x; else y=M\x; end
endfunction
//@ conjgrad|[x, flag, err, iter, res] = conjgrad(A, b [,method, tol, maxIter, M, M2, x0, verbose])|Solves A*x=b by conjugate gradients: method "pcg", "cgs", "bicg" or "bicgstab" (default). A can be a matrix, a function x -> A*x or a list(function, arguments). Named arguments work.|conjgrad([4 1;1 3],[1;2],"pcg")
//! A=[10 1 0;1 8 2;0 2 9]; b=[1;2;3]; for m=["pcg" "cgs" "bicg" "bicgstab"], [x,fl,er,it,re]=conjgrad(A,b,m,1d-12,15); disp([norm(A*x-b)<1e-9, fl==0, it<=3, size(re,1)==it+1]), end => T  T  T  T\n T  T  T  T\n T  T  T  T\n T  T  T  T
//! function y=Ax(x,k), y=k*[4 1;1 3]*x; endfunction; x=conjgrad(list(Ax,2),[2;4],maxIter=10,tol=1d-12); disp(norm([4 1;1 3]*x-[1;2])<1e-9) => T
function [x,flag,err,iter,res]=conjgrad(A,b,method,tol,maxIter,M,M2,x0,verbose)
  if ~isdef("method","l") then method="bicgstab"; end
  if ~isdef("tol","l") then tol=1d-8; end
  if ~isdef("maxIter","l") then maxIter=size(b,1); end
  if ~isdef("M","l") then M=[]; end
  if ~isdef("M2","l") then M2=[]; end
  if ~isdef("x0","l") then x0=zeros(b); end
  if ~isdef("verbose","l") then verbose=0; end
  if and(method<>["pcg" "cgs" "bicg" "bicgstab"]) then error(msprintf("%s: Wrong value for input argument #%d: ""%s"" expected.","conjgrad",3,"pcg, cgs, bicg or bicgstab")); end
  if x0==[] then x0=zeros(b); end
  x=x0; nb=norm(b); if nb==0 then x=zeros(b); flag=0; err=0; iter=0; res=0; return; end
  r=b-%nl_ap(A,x); err=norm(r)/nb; res=err; iter=0; flag=1; r1=r; p=[]; rho0=1; al=1; om=1; q=[]; u=[]; pt=[]; v=zeros(b);
  while iter<maxIter & err>tol
    iter=iter+1;
    select method
    case "pcg" then
      z=%nl_pr(M2,%nl_pr(M,r)); rho=r'*z; if iter==1 then p=z; else p=z+(rho/rho0)*p; end
      w=%nl_ap(A,p); al=rho/(p'*w); x=x+al*p; r=r-al*w; rho0=rho;
    case "cgs" then
      rho=r1'*r; if rho==0 then break; end
      if iter==1 then u=r; p=u; else be=rho/rho0; u=r+be*q; p=u+be*(q+be*p); end
      w=%nl_ap(A,%nl_pr(M2,%nl_pr(M,p))); al=rho/(r1'*w); q=u-al*w; t=%nl_pr(M2,%nl_pr(M,u+q)); x=x+al*t; r=r-al*%nl_ap(A,t); rho0=rho;
    case "bicg" then
      if type(A)<>1 & type(A)<>5 then error("conjgrad: the method ""bicg"" needs a matrix A."); end
      z=%nl_pr(M2,%nl_pr(M,r)); if M==[] then zt=r1; else zt=M'\r1; end, if M2<>[] then zt=M2'\zt; end
      rho=z'*r1; if rho==0 then break; end
      if iter==1 then p=z; pt=zt; else be=rho/rho0; p=z+be*p; pt=zt+be*pt; end
      w=A*p; wt=A'*pt; al=rho/(pt'*w); x=x+al*p; r=r-al*w; r1=r1-al*wt; rho0=rho;
    case "bicgstab" then
      rho=r1'*r; if rho==0 then break; end
      if iter==1 then p=r; else p=r+(rho/rho0)*(al/om)*(p-om*v); end
      ph=%nl_pr(M2,%nl_pr(M,p)); v=%nl_ap(A,ph); al=rho/(r1'*v); t=r-al*v; x=x+al*ph; r=t;
      if norm(t)/nb>tol then sh=%nl_pr(M2,%nl_pr(M,t)); w=%nl_ap(A,sh); om=(w'*t)/(w'*w); x=x+om*sh; r=t-om*w; end
      rho0=rho; if om==0 then break; end
    end
    err=norm(r)/nb; res=[res;err]; if verbose then mprintf("Iteration #%d: relative residual %e\n",iter,err); end
  end
  if err<=tol then flag=0; end
endfunction
//@ qmr|[x, flag, err, iter, res] = qmr(A, b [,x0, M1, M2, maxi, tol])|Solves A*x=b for a general square matrix by the quasi minimal residual method. A can be a function y=A(x,t) with t="notransp" or "transp".|qmr([4 1;2 3],[1;2])
//! A=[10 1 0;1 8 2;3 2 9]; b=[1;2;3]; [x,flag,er,it,re]=qmr(A,b,zeros(3,1),eye(3,3),eye(3,3),10,1d-12); disp([norm(A*x-b)<1e-9, flag==0, it<=4]) => T  T  T
//! function y=At(x,t), A=[4 1;2 3]; if t=="notransp" then y=A*x; else y=A'*x; end, endfunction; [x,flag]=qmr(At,[1;2]); disp(flag), disp(norm([4 1;2 3]*x-[1;2])<1e-9) => 0.\n T
function [x,flag,err,iter,res]=qmr(A,b,x0,M1,M2,maxi,tol)
  n=size(b,1); if ~isdef("x0","l") then x0=zeros(n,1); end
  if ~isdef("M1","l") then M1=eye(n,n); end
  if ~isdef("M2","l") then M2=eye(n,n); end
  if ~isdef("maxi","l") then maxi=n; end
  if ~isdef("tol","l") then tol=1000*%eps; end
  if type(A)==13 then fa=A; else deff("y=fa(x,t)","if t==""notransp"" then y=A*x; else y=A''*x; end"); end
  if type(M1)==13 then f1=M1; else deff("y=f1(x,t)","if t==""notransp"" then y=M1\x; else y=M1''\x; end"); end
  if type(M2)==13 then f2=M2; else deff("y=f2(x,t)","if t==""notransp"" then y=M2\x; else y=M2''\x; end"); end
  x=x0; flag=0; iter=0; nb=norm(b); if nb==0 then nb=1; end
  r=b-fa(x,"notransp"); err=norm(r)/nb; res=err; if err<=tol then return; end
  vt=r; y=f1(vt,"notransp"); rho=norm(y); wt=r; z=f2(wt,"transp"); xi=norm(z); g=1; eta=-1; th=0; ep=1; p=[]; q=[]; d=zeros(n,1); s=d; flag=1;
  for iter=1:maxi
    if rho==0 then flag=-1; break; end
    if xi==0 then flag=-2; break; end
    v=vt/rho; y=y/rho; w=wt/xi; z=z/xi; de=z'*y; if de==0 then flag=-3; break; end
    yt=f2(y,"notransp"); zt=f1(z,"transp");
    if iter>1 then p=yt-(xi*de/ep)*p; q=zt-(rho*de/ep)*q; else p=yt; q=zt; end
    pt=fa(p,"notransp"); ep=q'*pt; if ep==0 then flag=-4; break; end
    be=ep/de; if be==0 then flag=-5; break; end
    vt=pt-be*v; y=f1(vt,"notransp"); rho1=rho; rho=norm(y); wt=fa(q,"transp")-be*w; z=f2(wt,"transp"); xi=norm(z);
    g1=g; th1=th; th=rho/(g1*abs(be)); g=1/sqrt(1+th^2); if g==0 then flag=-6; break; end
    eta=-eta*rho1*g^2/(be*g1^2); d=eta*p+(th1*g)^2*d; s=eta*pt+(th1*g)^2*s; x=x+d; r=r-s; err=norm(r)/nb; res=[res;err];
    if err<=tol then flag=0; break; end
  end
endfunction
//@ cat:Optimization
//@ qp_solve/qld|[x, iact, iter, f] = qp_solve(Q, p, C, b, me)|Minimizes 0.5*x'*Q*x-p'*x subject to C'*x>=b, the first me constraints being equalities; iact lists the active constraints. [x, lagr, info] = qld(Q,p,C,b,ci,cs,me) minimizes 0.5*x'*Q*x+p'*x with C*x<=b and bounds; lagr holds the Lagrange multipliers.|x=qp_solve(eye(2,2),[1;1],[1;1],[1],1)
//! C1=[1,-1,2;-1,0,5;1,-3,3;0,-4,0;3,5,1;1,6,0]; C2=[0,1;-1,0;0,-2;-1,-1;-2,-1;1,0]; p=[-1;-2;-3;-4;-5;-6]; Q=eye(6,6); [x,ia,it,f]=qp_solve(Q,p,[C1 C2],[1;2;3;1;-2.5],3); disp(ia(ia<>0)'), disp(norm(C1'*x-[1;2;3])<1e-7), disp(abs(f-(0.5*x'*Q*x-p'*x))<1e-9) => 1.   2.   3.   4.\n T\n T
//! C=[1,-1,1,0,3,1;-1,0,-3,-4,5,6;2,5,3,0,1,0;0,1,0,1,2,-1;-1,0,2,1,1,0]; b=[1;2;3;-1;2.5]; ci=[-1000;-10000;0;-1000;-1000;-1000]; cs=[10000;100;1.5;100;100;1000]; p=(1:6)'; Q=eye(6,6); [x,l]=qld(Q,p,C,b,ci,cs,3); disp(size(l)), disp(norm(Q*x+p+C'*l(1:5))<1e-6), disp(abs(l(5))<1e-9), disp(l(4)>0) => 17.   1.\n T\n T\n T
//! x=qld([1 0;0 1],[-1;-1],[],[],[-5;-5],[0.5;5],0); disp(abs(x(1)-0.5)+abs(x(2)-1)<1e-6) => T
function [x,iact,iter,f,info]=qp_solve(Q,p,C,b,me)
  C=full(C); b=b(:); m=length(b); x=quadprog_nl(Q,-p(:),-C',-b,me); k=(1:me)'; info=0; f=0.5*x'*Q*x-p(:)'*x;
  l=%nl_mult(Q,-p(:),-C',-b,me,x); on=find(l<>0); on=on(on>me)'; iact=[k;on;zeros(m-me-length(on),1)]; iter=[1+me+length(on);0];
endfunction
function l=%nl_mult(Q,p,C,b,me,x)
  // multipliers of C*x<=b (first me: equalities) at the solution x
  m=length(b); l=zeros(m,1); g=-(Q*x+p); a=(1:m)<=me; if m==0 then return; end
  r=(b-C*x)'; a=a | (abs(r)<=1e-6*(1+abs(b')));
  while or(a)
    k=find(a); v=pinv(C(k,:)')*g; bad=find(v'<-1e-9 & k>me); if bad==[] then l(k)=v; break; end
    [w,i]=min(v(bad)); a(k(bad(i)))=%f;
  end
  l(find(abs(l)<1e-10))=0;
endfunction
function [x,lagr,info]=qld(Q,p,C,b,ci,cs,me,tol)
  n=size(Q,1); A=C; h=b(:); info=0; e=eye(n,n); if cs<>[] then A=[A;e]; h=[h;cs(:)]; end, if ci<>[] then A=[A;-e]; h=[h;-ci(:)]; end
  x=quadprog_nl(Q,p(:),A,h,me); l=%nl_mult(Q,p(:),A,h,me,x); k=length(b);
  if ci==[] & cs==[] then lagr=l; else lc=zeros(n,1); lu=lc; j=k; if cs<>[] then lu=l(j+1:j+n); j=j+n; end, if ci<>[] then lc=l(j+1:j+n); end, lagr=[l(1:k);lc;lu]; end
endfunction
//@ cat:CACSD
//@ calfrq|[frq, bnds, split] = calfrq(h, fmin, fmax)|Frequencies (Hz) suited to a response plot of h: a log grid refined near the poles and zeros. bnds=[Rmin Rmax Imin Imax] bounds the response; split gives the start of each piece between singularities.|calfrq(syslin("c",1/(1+%s)),0.01,10)
//! [f,b,k]=calfrq(syslin("c",1/(1+%s)),0.001,100); disp(min(f)), disp(k), disp(abs(b(2)-1)<1e-4), disp(abs(b(3)+0.5)<1e-3) => 0.001\n 1.\n T\n T
//! [f,b,k]=calfrq(syslin("c",1/(4*%pi^2+%s^2)),0.01,10); disp(size(k,"*")), disp(f(k(2)-1)<1 & f(k(2))>1) => 2.\n T
function [f,bnds,split]=calfrq(h,a,b)
  if typeof(h)=="state-space" then h=ss2tf(h); elseif typeof(h)=="zpk" then h=zpk2tf(h); end
  f=logspace(log10(a),log10(b),200); sg=[]; dt=h.dt; if dt=="d" then dt=1; end
  for i=1:size(h,1)
    hi=h(i,1); po=roots(hi.den); r=[po;roots(hi.num)];
    for k=1:length(r)
      if dt=="c" | dt==[] then w=abs(r(k))/(2*%pi); ax=abs(real(r(k)))<1e-10*max(1,abs(r(k))); else w=abs(atan(imag(r(k)),real(r(k))))/(2*%pi*dt); ax=abs(abs(r(k))-1)<1e-10; end
      if w>a & w<b then f=[f w*(1+linspace(-0.05,0.05,21))]; if ax & k<=length(po) then sg=[sg w]; end, end
    end
  end
  f=unique(f(f>=a&f<=b)); sg=unique(sg); split=1;
  for w=sg, f=f(abs(f-w)>1e-6*w); f=gsort([f w*(1-1e-3) w*(1+1e-3)],"g","i"); split=[split find(f>w,1)]; end
  if argn(1)>1 then rf=repfreq(h,f); bnds=[min(real(rf)) max(real(rf)) min(imag(rf)) max(imag(rf))]; end
endfunction
//@ augment|[P, r] = augment(G [,flag1 ,flag2])|Augmented plant for the sensitivity functions chosen by the letters of flag1 ("SRT" by default); flag2 "o" (output) or "i" (input). lft(P,r,K) closes the loop; r is the size of G.|[P,r]=augment(syslin("c",-1,1,1,0),"S")
//! P=augment(syslin("c",-1,1,1,0),"S"); disp(size(P.C)) => 2.   1.
//! rand("seed",0); G=ssrand(2,3,2); K=ssrand(3,2,2); for f=["o" "i"], [P,r]=augment(G,"SRT",f); T=horner(lft(P,r,K),0.3); g=horner(G,0.3); k=horner(K,0.3); if f=="o" then S=inv(eye(2,2)+g*k); W=[S;k*S;g*k*S]; else S=inv(eye(3,3)+k*g); W=[S;g*S;k*g*S]; end, disp(r), disp(norm(T-W)<1e-9), end => 2.   3.\n T\n 2.   3.\n T
function [P,r]=augment(G,flag1,flag2)
  if argn(2)<2 then flag1="SRT"; end
  if argn(2)<3 then flag2="o"; end
  g=G; if typeof(g)<>"state-space" then g=tf2ss(g); end
  [p,m]=size(g.D); Ip=eye(p,p); Im=eye(m,m); r=[p m]; k=[]; L=list();
  if flag2=="o" then
    P1=[Ip;zeros(m,p);zeros(p,p);Ip]; P2=[zeros(p,m);Im;zeros(p,m);zeros(p,m)]; W=[-Ip;zeros(m,p);Ip;-Ip]; V=[zeros(m,p) Im]; n1=p; n2=m; n3=p;
  else
    P1=[Im;zeros(p,m);zeros(m,m);zeros(p,m)]; P2=[-Im;zeros(p,m);Im;zeros(p,m)]; W=[zeros(m,p);Ip;zeros(m,p);Ip]; V=[Im -Im]; n1=m; n2=p; n3=m;
  end
  if grep(flag1,"S")<>[] then k=[k 1:n1]; end
  if grep(flag1,"R")<>[] then k=[k n1+(1:n2)]; end
  if grep(flag1,"T")<>[] then k=[k n1+n2+(1:n3)]; end
  k=[k n1+n2+n3+(1:p)]; D=[P1 P2]+W*g.D*V; C=W*g.C;
  P=syslin(g.dt,g.A,g.B*V,C(k,:),D(k,:)); if typeof(G)<>"state-space" then P=ss2tf(P); end
endfunction
//@ arhnk|slm = arhnk(sl, ord [,tol])|Optimal Hankel-norm approximation of order ord of a stable continuous-time system.|arhnk(syslin("c",diag([-1 -2 -3]),[1;1;1],[1 1 1]),2)
//! sl=syslin("c",diag([-1 -2 -3]),[1;1;1],[1 1 1]); [sm,W]=arhnk(sl,2); disp(size(sm.A)), disp(size(W)) => 2.   2.\n 3.   3.
function [slm,W]=arhnk(sl,ord,tol)
  S=%nl_ss(sl); G=%nl_glover(S,ord); [Ga,Gs,Gi]=dtsi(G); Gs.D=S.D; slm=%nl_like(Gs,sl); W=ctr_gram(S)*obs_gram(S);
endfunction
//@ hankelsv|[nk2, W] = hankelsv(sl [,tol])|Squared Hankel singular values of a system and W, the product of its controllability and observability gramians.|hankelsv(syslin("c",-1,1,1,0))
//! disp(hankelsv(syslin("c",-1,1,1,0))) => 0.25
//! [n,W]=hankelsv(syslin("c",diag([-1 -2]),[1;1],[1 1])); disp(norm(gsort(real(spec(W)))-n)<1e-12) => T
function [nk2,W]=hankelsv(sl,tol)
  if typeof(sl)<>"state-space" then sl=tf2ss(sl); end
  W=ctr_gram(sl)*obs_gram(sl); nk2=gsort(real(spec(W)));
endfunction
//@ canon|[Ac, Bc, U, ind] = canon(A, B)|Controllable canonical form of the pair (A,B): Ac=inv(U)*A*U, Bc=inv(U)*B; ind holds the controllability indices.|[a,b]=canon([1 2;3 4],[1;0])
//! A=[1,2,3,4,5;1,0,0,0,0;0,1,0,0,0;6,7,8,9,0;0,0,0,1,0]; B=[1,2;0,0;0,0;2,1;0,0]; X=eye(5,5)+tril(ones(5,5)); A=X*A*inv(X); B=X*B; [Ac,Bc,U,ind]=canon(A,B); disp(ind), disp(clean(Ac([2 3 5],:),1e-8)), disp(norm(Bc([2 3 5],:))<1e-9), disp(norm(U*Ac-A*U)<1e-7) => 3.   2.\n 1.   0.   0.   0.   0.\n 0.   1.   0.   0.   0.\n 0.   0.   0.   1.   0.\n T\n T
function [Ac,Bc,U,ind]=canon(A,B)
  n=size(A,1); m=size(B,2); tol=1e-10; S=[]; cnt=zeros(1,m); on=ones(1,m); V=B;
  // independent vectors in the order b1..bm, A*b1..A*bm, ...
  for i=1:n
    for j=1:m
      if on(j) then v=V(:,j); w=v; if S<>[] then w=v-S*(S'*v); w=w-S*(S'*w); end
        if norm(w)>tol*max(1,norm(v)) & size(S,2)<n then S=[S w/norm(w)]; cnt(j)=cnt(j)+1; else on(j)=0; end, end
    end
    V=A*V;
  end
  if sum(cnt)<n then error("canon: the pair (A,B) is not controllable."); end
  [ind,k]=gsort(cnt); k=k(ind>0); ind=ind(ind>0); C=[]; e=[]; for j=1:length(k), v=B(:,k(j)); for i=1:ind(j), C=[C v]; v=A*v; end, e=[e size(C,2)]; end
  Ci=inv(C); T=[]; for j=1:length(k), q=Ci(e(j),:); R=[]; for i=1:ind(j), R=[q;R]; q=q*A; end, T=[T;R]; end
  U=inv(T); Ac=clean(T*A*U); Bc=clean(T*B);
endfunction
//@ projsl|slp = projsl(sl, Q, M)|Projected system (M*A*Q, M*B, C*Q, D), where Q*M is a full rank factorization of the projection.|projsl(syslin("c",[-1 0;0 -2],[1;1],[1 1],0),[1;0],[1 0])
//! S=projsl(syslin("c",[-1 0;0 -2],[1;1],[1 1],0),[1;0],[1 0]); disp(S.A) => -1.
function slp=projsl(sl,Q,M)
  slp=syslin(sl.dt,M*sl.A*Q,M*sl.B,sl.C*Q,sl.D);
endfunction
//@ cat:Signal processing
//@ kalm|[x1, p1, x, p] = kalm(y, x0, p0, f, g, h, q, r)|One step of the Kalman filter for x(k+1)=f*x+g*u, y=h*x+v: x, p are the corrected estimate and its covariance, x1, p1 the prediction.|[x1,p1]=kalm(1,0,1,1,1,1,0.1,1)
//! [x1,p1,x,p]=kalm(1,0,1,1,1,1,0.1,1); disp([x1 p1 x p]) => 0.5   0.6   0.5   0.5
//! [x1,p1,x,p]=kalm(2,[0;0],diag([1000 0]),[1 1;0 1],0,[1 0],0,1); disp(size(p1)), disp(abs(x(1)-2000/1001)<1e-12) => 2.   2.\n T
function [x1,p1,x,p]=kalm(y,x0,p0,f,g,h,q,r)
  s=h*p0*h'+r; k=(p0*h')/s; x=x0+k*(y-h*x0); p=p0-k*h*p0; x1=f*x; p1=f*p*f'; w=g*q*g'; if size(w,"*")==1 then w=w*eye(p1); end, p1=p1+w;
endfunction
//@ sskf|[xe, pe] = sskf(y, f, h, q, r, x0)|Steady-state Kalman filter of the data y=[y0,y1,...]: estimated states and steady-state error covariance.|[xe,pe]=sskf([1 1 1],1,1,0.1,1,0)
//! [xe,pe]=sskf([1 1 1],1,1,0.1,1,0); k=pe; disp(abs((pe+0.1)/(pe+0.1+1)-k)<1e-10) => T
function [xe,pe]=sskf(y,f,h,q,r,x0)
  p=eye(size(f,1),size(f,1)); for i=1:2000, m=f*p*f'+q; k=m*h'*inv(h*m*h'+r); n=m-k*h*m; if norm(n-p)<1e-14 then break; end, p=n; end
  pe=p; x=x0; xe=[]; for i=1:size(y,2), x=f*x; x=x+k*(y(:,i)-h*x); xe=[xe x]; end
endfunction
//@ bilt|[npl, nzr, ngn] = bilt(pl, zr, gn, num, den)|Poles, zeros and gain after the change of variable z -> num(z)/den(z) (degree 1 or 2).|[p,z,g]=bilt(0.5,-1,1,%z-0.3,1-0.3*%z)
//! [p,z,g]=bilt([0.5;0.2],[-1;0.4],2,%z-0.3,1-0.3*%z); H=g*poly(z,"z")/poly(p,"z"); w=horner((%z-0.3)/(1-0.3*%z),0.7); disp(abs(horner(H,0.7)-2*(w+1)*(w-0.4)/((w-0.5)*(w-0.2)))<1e-10) => T
//! [p,z,g]=bilt(-1,[],1,2*(%z-1),%z+1); disp(clean(p)), disp(z), disp(abs(g-1/3)<1e-12) => 0.3333333\n -1.\n T
function [npl,nzr,ngn]=bilt(pl,zr,gn,num,den)
  np=length(pl); nz=length(zr); npl=[]; nzr=[]; ngn=gn; dn=degree(num); 
  for k=1:nz, q=real(zr(k)); w=imag(zr(k)); c=coeff(num,0:dn)-(q+%i*w)*coeff(den,0:dn); [r,l]=%nl_croots(c); nzr=[nzr;r]; ngn=ngn*l; end
  for k=1:np, q=pl(k); c=coeff(num,0:dn)-q*coeff(den,0:dn); [r,l]=%nl_croots(c); npl=[npl;r]; ngn=ngn/l; end
  rd=roots(den); ld=coeff(den,degree(den)); for k=1:(np-nz), nzr=[nzr;rd]; ngn=ngn*ld; end, for k=1:(nz-np), npl=[npl;rd]; ngn=ngn/ld; end
  ngn=real(ngn);
endfunction
function [r,l]=%nl_croots(c)
  // roots of c(1)+c(2)*x+... with complex coefficients, and its leading coefficient
  n=length(c); while abs(c(n))<1e-14*max(abs(c)) & n>1, n=n-1; end
  l=c(n); r=[]; if n==2 then r=-c(1)/c(2); elseif n==3 then d=sqrt(c(2)^2-4*c(1)*c(3)+0*%i); r=[(-c(2)+d)/(2*c(3));(-c(2)-d)/(2*c(3))]; end
endfunction
//@ cat:Differential equations
//@ intc|[y, err] = intc(a, b, f [,abserr ,relerr])|Integral of the complex function f along the straight line from a to b; err is the estimated absolute error.|intc(0,1+%i,exp)
//! function y=f(z), y=z^2; endfunction; [r,e]=intc(1+%i,4-%i,f); disp(abs(r-((4-%i)^3-(1+%i)^3)/3)<1e-10), disp(e<1e-6), disp(clean(intc(0,%i*%pi,exp))) => T\n T\n -2.
function [y,err]=intc(a,b,f,abserr,relerr)
  if argn(2)<4 then abserr=1d-13; end
  if argn(2)<5 then relerr=1d-8; end
  d=b-a; [r,e1]=intg(0,1,%nl_ire,abserr,relerr); [s,e2]=intg(0,1,%nl_iim,abserr,relerr); y=r+%i*s; if s==0 then y=r; end, err=sqrt(e1^2+e2^2);
endfunction
function v=%nl_ire(t)
  v=real(f(a+t*d)*d);
endfunction
function v=%nl_iim(t)
  v=imag(f(a+t*d)*d);
endfunction
//@ cat:Matrix pencils
//@ randpencil|F = randpencil(eps, infi, fin, eta)|Pencil s*E-A with a chosen Kronecker structure: epsilon blocks, infinite blocks, finite eigenvalues (numbers or monic polynomials) and eta blocks.|F=randpencil([0,1],[2],[-1,0,1],[3])
//! disp(size(randpencil([0,1],[2],[-1,0,1],[3]))) => 10.   11.
//! s=poly(0,"s"); disp(coeff(clean(det(randpencil([],[1,2],s^3-2,[]))))) => 2.   0.   0.  -1.
function F=randpencil(ep,infi,fin,eta)
  s=poly(0,"s"); E=[]; A=[]; nz=sum(ep==0); nr=sum(eta==0); L=list();
  for e=ep(:)', if e>0 then L($+1)=[eye(e,e) zeros(e,1)]; L($+1)=[zeros(e,1) eye(e,e)]; end, end
  for e=infi(:)', L($+1)=diag(ones(1,e-1),1); if e==1 then L($)=0; end, L($+1)=eye(e,e); end
  if fin<>[] then
    if type(fin)==1 then L($+1)=eye(length(fin),length(fin)); L($+1)=diag(fin); else for k=1:size(fin,"*"), a=companion(fin(k)); L($+1)=eye(a); L($+1)=a; end, end
  end
  for e=eta(:)', if e>0 then L($+1)=[eye(e,e);zeros(1,e)]; L($+1)=[zeros(1,e);eye(e,e)]; end, end
  m=0; n=nz; for k=1:2:length(L), m=m+size(L(k),1); n=n+size(L(k),2); end
  E=zeros(m+nr,n); A=E; i=0; j=nz;
  for k=1:2:length(L), [p,q]=size(L(k)); E(i+1:i+p,j+1:j+q)=L(k); A(i+1:i+p,j+1:j+q)=L(k+1); i=i+p; j=j+q; end
  F=s*E-A;
endfunction
//@ cat:Statistics
//@ variancef|[s, m] = variancef(x, fre [,orien [,m]])|Variance and mean of values x counted fre times, over all the elements ("*"), the columns ("r") or the rows ("c"). A known mean m, or %nan, divides by the count instead of count-1.|[s,m]=variancef([1 2 3],[1 2 1])
//! [s,m]=variancef([1 2 3],[1 2 1]); disp([s m]), x=[1 2;3 4]; f=[1 2;3 1]; [s,m]=variancef(x,f,"r"); disp(s), disp(m), disp(variancef(x,f,"c")'), disp(variancef(x,f,"*",%nan)) => 0.6666667   2.\n 1.   1.3333333\n 2.5   2.6666667\n 0.3333333   0.25\n 0.8163265
//! x=[1 2 2 3 3 3]; [a,b]=variancef([1 2 3],[1 2 3]); [c,d]=variance(x); disp(abs(a-c)+abs(b-d)<1e-12) => T
function [s,mc]=variancef(x,fre,orien,m)
  if argn(2)<2 then fre=ones(x); end
  if argn(2)<3 then orien="*"; end
  if x==[] then s=%nan; mc=%nan; return; end
  if orien==1 then orien="r"; elseif orien==2 then orien="c"; end
  if orien=="*" then n=sum(fre); mc=sum(x.*fre)/n; elseif orien=="r" then n=sum(fre,"r"); mc=sum(x.*fre,"r")./n; else n=sum(fre,"c"); mc=sum(x.*fre,"c")./n; end
  k=n-1; u=mc; if argn(2)>3 then k=n; if ~isnan(m(1)) then u=m; end, end
  if orien=="r" then if length(u)==1 then u=u*ones(1,size(x,2)); end, d=abs(x-ones(size(x,1),1)*u).^2; s=sum(d.*fre,"r")./k;
  elseif orien=="c" then if length(u)==1 then u=u*ones(size(x,1),1); end, d=abs(x-u*ones(1,size(x,2))).^2; s=sum(d.*fre,"c")./k;
  else s=sum(abs(x-u).^2.*fre)/k; end
endfunction
//@ pca|[comprinc, score, lambda, tsquare, explained, mu] = pca(X [,Name, Value])|Principal component analysis of the observations in the rows of X: principal directions, scores, variances, Hotelling's T2, percentage explained and means. Options: "Algorithm" "svd" or "eig", "Centered", "Economy", "NumComponents", "Weights", "VariableWeights".|[c,s,l]=pca(rand(10,3))
//! X=[1 2;2 4.1;3 5.9;4 8.2]; [c,s,l,t,e,mu]=pca(X); disp(norm(s*c'+ones(4,1)*mu-X)<1e-12), disp(abs(sum(e)-100)<1e-10), disp(norm(variance(s,"r")'-l)<1e-12), disp(abs(sum(t)-6)<1e-10), [c2,s2,l2]=pca(X,"Algorithm","eig"); disp(norm(l-l2)<1e-12) => T\n T\n T\n T\n T
//! X=[1 2 1;2 4.1 0;3 5.9 5;4 8.2 2]; [c,s,l]=pca(X,"NumComponents",2); disp(size(c)), disp(size(s)), [c,s,l]=pca(X,"VariableWeights","variance"); disp(abs(sum(l)-3)<1e-10) => 3.   2.\n 4.   2.\n T
function [comprinc,score,lambda,tsquare,explained,mu]=pca(X,varargin)
  [n,p]=size(X); alg="svd"; cen=%t; nc=p; w=ones(1,n); vw=[]; eco=%t;
  for i=1:2:length(varargin)
    v=varargin(i+1);
    select convstr(varargin(i))
    case "algorithm" then alg=v; case "centered" then cen=v; case "economy" then eco=v; case "numcomponents" then nc=v; case "weights" then w=v; case "variableweights" then vw=v;
    else error(msprintf("pca: Unknown option ""%s"".",varargin(i))); end
  end
  w=w(:)'; mu=zeros(1,p); if cen then mu=(w*X)/sum(w); end
  Y=X-ones(n,1)*mu; if type(vw)==10 then vw=1 ./((w*(Y.^2))/(n-1)); end, d=ones(1,p); if vw<>[] then d=sqrt(vw(:)'); end
  Z=(sqrt(w)'*d).*Y; df=n-1; if ~cen then df=n; end
  if alg=="eig" then [V,D]=spec(Z'*Z/df); [lambda,k]=gsort(real(diag(D))); V=V(:,k); else [U,S,V]=svd(Z); s=zeros(p,1); q=min(n,p); for i=1:q, s(i)=S(i,i); end, lambda=s.^2/df; end
  comprinc=V; if vw<>[] then comprinc=diag(1 ./d)*V; end
  score=((ones(n,1)*d).*Y)*V; explained=100*lambda/sum(lambda);
  nc=min(nc,p); if eco & n-bool2s(cen)<nc then nc=n-bool2s(cen); end
  comprinc=comprinc(:,1:nc); score=score(:,1:nc); lambda=lambda(1:nc); explained=explained(1:nc);
  k=find(lambda>max(size(X))*%eps*lambda(1)); tsquare=zeros(n,1); for i=k, tsquare=tsquare+score(:,i).^2/lambda(i); end
endfunction
