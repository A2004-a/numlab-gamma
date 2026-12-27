//@ cat:Robust control and factorizations
// stabilizing solution of A'*X+X*A-X*G*X+Q=0 by the matrix sign function (G may be indefinite)
function [X,ok]=%nl_are(A,G,Q)
  n=size(A,1); ok=%t; if n==0 then X=[]; return; end
  Z=[A -G;-Q -A'];
  if min(abs(real(spec(Z))))<1e-10*(1+norm(Z,1)) then X=zeros(n,n); ok=%f; return; end
  for it=1:100
    c=abs(det(Z))^(-1/(2*n)); if c==0 | isinf(c) | isnan(c) then c=1; end
    Y=(c*Z+inv(Z)/c)/2; e=norm(Y-Z,1); Z=Y; if e<1e-14*norm(Z,1) then break; end
  end
  I=eye(n,n); u=1:n; v=n+1:2*n; X=-pinv([Z(u,v);Z(v,v)+I])*[Z(u,u)+I;Z(v,u)]; X=(X+X')/2;
  ok=max(real(spec(A-G*X)))<0 & norm(A'*X+X*A-X*G*X+Q,1)<1e-5*(1+norm(X,1)*(norm(A,1)+norm(G,1)*norm(X,1)));
endfunction
// K such that the controllable eigenvalues of A+B*K are the poles p (repeated when too few are given)
function K=%nl_fb(A,B,p)
  n=size(A,1); [k,U]=contr(A,B); K=zeros(size(B,2),n); if k==0 then return; end
  p=matrix(p,1,-1); while size(p,"*")<k, p=[p p($)]; end
  V=U(:,1:k); K=-ppol(V'*A*V,V'*B,p(1:k))*V';
endfunction
function [A,B1,B2,C1,C2,D11,D12,D21,D22]=%nl_std(P,r)
  [A,B,C,D]=abcd(P); [p,m]=size(D); a=1:p-r(1); b=p-r(1)+1:p; c=1:m-r(2); d=m-r(2)+1:m;
  B1=B(:,c); B2=B(:,d); C1=C(a,:); C2=C(b,:); D11=D(a,c); D12=D(a,d); D21=D(b,c); D22=D(b,d);
endfunction
function r=%nl_like(S,G)
  r=S; if typeof(G)=="rational" | typeof(G)=="polynomial" then r=ss2tf(S); end
endfunction
//@ fourplan|[P11, P12, P21, P22] = fourplan(P, r)|The four blocks of a partitioned plant P=[P11 P12;P21 P22] where P22 has the size r.|[a,b,c,d]=fourplan(ssrand(3,3,2),[1 1])
//! [a,b,c,d]=fourplan(ssrand(3,4,2),[1 2]); disp([size(a);size(b);size(c);size(d)]) => 2.   2.\n 2.   2.\n 1.   2.\n 1.   2.
function [P11,P12,P21,P22]=fourplan(P,r)
  [p,m]=size(P); a=1:p-r(1); b=p-r(1)+1:p; c=1:m-r(2); d=m-r(2)+1:m;
  P11=P(a,c); P12=P(a,d); P21=P(b,c); P22=P(b,d);
endfunction
//@ h_cl|Acl = h_cl(P, r, K) or h_cl(P22, K)|Dynamics matrix of the closed loop of a plant and a controller; it must be stable.|h_cl(syslin("c",1,1,1,0),syslin("c",-3,1,-5,0))
//! P=syslin("c",1,1,1,0); K=syslin("c",-5,1,-10,0); disp(max(real(spec(h_cl(P,K))))<0) => T
function Acl=h_cl(P,r,K)
  if argn(2)==2 then K=r; r=size(P); end
  [A1,b1,B,c1,C,d11,d12,d21,D]=%nl_std(P,r); S=lft(syslin(%nl_dom(P),A1,B,C,D),%nl_ss(K)); Acl=S.A;
endfunction
//@ gtild|Gt = gtild(G [,"c"|"d"])|Para-conjugate: G(-s)' for continuous time ("c"), G(1/z)' for discrete time ("d"; multiplied by z^n for polynomials).|s=%s; gtild([s s^3;2+s^3 s^2-5],"c")
//! s=%s; G=[s,s^3;2+s^3,s^2-5]; disp(norm(coeff(gtild(G,"c")-horner(G,-s)'))) => 0.
//! s=%s; G=[s,s^3;2+s^3,s^2-5]; Gt=gtild(G,"d"); disp(norm(horner(Gt,2)-horner(G,1/2)'*8)<1e-12) => T
//! G=ssrand(2,2,3); Gt=gtild(G); disp(norm(horner(ss2tf(G),-0.7)'-horner(ss2tf(Gt),0.7))<1e-8) => T
//! G=syslin("d",[0.5 0.1;0 0.3],[1;1],[1 2],1); Gt=gtild(G); disp(abs(horner(ss2tf(G),1/5)-horner(ss2tf(Gt),5))<1e-10) => T
function Gt=gtild(G,flag)
  t=typeof(G); if argn(2)<2 then flag=%nl_dom(G); if type(flag)<>10 then flag="d"; end, end
  if type(G)==1 then Gt=G'; return; end
  if t=="state-space" then
    [A,B,C,D]=abcd(G); if flag=="c" then Gt=syslin(G.dt,-A',-C',B',D'); return; end
    if rcond(A)<1e-14 then error("gtild: G(1/z) is improper because the A matrix is singular"); end
    Ai=inv(A'); Gt=syslin(G.dt,Ai,Ai*C',-B'*Ai,D'-B'*Ai*C'); return;
  end
  if flag=="c" then Gt=horner(G,-poly(0,varn(G)))'; return; end
  z=poly(0,varn(G)); if t=="polynomial" then n=max(degree(G)); [r,c]=size(G); Gt=[]; for j=1:c, w=[]; for i=1:r, k=coeff(G(i,j)); w=[w poly([zeros(1,n+1-size(k,"*")) k($:-1:1)],varn(G),"c")]; end, Gt=[Gt;w]; end
  else Gt=horner(G,1/z)'; end
endfunction
//@ dtsi|[Ga, Gs, Gi] = dtsi(G [,tol])|Splits a system into antistable, stable and constant parts: G = Ga + Gs + Gi.|[Ga,Gs,Gi]=dtsi(syslin("c",[1 0;0 -2],[1;1],[1 1],3))
//! [Ga,Gs,Gi]=dtsi(syslin("c",[1 4;0 -2],[1;1],[1 1],3)); disp([spec(Ga.A) spec(Gs.A) Gi]) => 1.  -2.   3.
//! s=%s; G=syslin("c",(s+3)/((s-1)*(s+2))); [Ga,Gs,Gi]=dtsi(G); disp(abs(horner(Ga+Gs,2)-horner(G,2))<1e-10) => T
function [Ga,Gs,Gi]=dtsi(G,tol)
  if argn(2)<2 then tol=100*%eps; end
  S=%nl_ss(G); [A,B,C,D]=abcd(S); n=size(A,1); dom=S.dt; Gi=D; e=real(spec(A)); na=sum(e>tol); ns=n-na; z=zeros(D);
  if n==0 then Gs=syslin(dom,A,B,C,z); Ga=Gs; else
    if na==0 | ns==0 then V=eye(n,n); else
      Z=A; for k=1:100, Y=(Z+inv(Z))/2; q=norm(Y-Z,1); Z=Y; if q<1e-14*norm(Z,1) then break; end, end
      [U1,s1,v1]=svd(eye(n,n)+Z); [U2,s2,v2]=svd(eye(n,n)-Z); V=[U1(:,1:na) U2(:,1:ns)]; end
    W=inv(V); T=W*A*V; Bt=W*B; Ct=C*V; a=1:na; b=na+1:n;
    Ga=syslin(dom,T(a,a),Bt(a,:),Ct(:,a),z); Gs=syslin(dom,T(b,b),Bt(b,:),Ct(:,b),z);
  end
  Ga=%nl_like(Ga,G); Gs=%nl_like(Gs,G);
endfunction
//@ lcf|[N, M] = lcf(sl)|Normalized left coprime factorization sl = M^-1*N with N*N~ + M*M~ = I.|[N,M]=lcf(syslin("c",1,1,1,0))
//! [N,M]=lcf(syslin("c",1,1,1,0)); w=2*%i; disp(clean(horner(N,w)*horner(N,-w)+horner(M,w)*horner(M,-w))) => 1.
//! S=syslin("c",1,1,1,0); [N,M]=lcf(S); disp(abs(horner(N,3)/horner(M,3)-horner(S,3))<1e-10) => T
function [N,M]=lcf(sl)
  S=%nl_ss(sl); [A,B,C,D]=abcd(S); [p,m]=size(D); R=eye(p,p)+D*D'; Ri=inv(R); Ah=A-B*D'*Ri*C;
  Z=%nl_are(Ah',C'*Ri*C,B*(eye(m,m)-D'*Ri*D)*B'); H=-(B*D'+Z*C')*Ri; W=inv(sqrtm(R));
  N=%nl_like(syslin(S.dt,A+H*C,B+H*D,W*C,W*D),sl); M=%nl_like(syslin(S.dt,A+H*C,H,W*C,W),sl);
endfunction
//@ dcf|[N,M,X,Y,NT,MT,XT,YT] = dcf(G [,polf, polc [,tol]])|Doubly coprime factorization: eight stable systems with [XT -YT;-NT MT]*[M Y;N X] = I and G = N*M^-1 = MT^-1*NT.|[N,M,X,Y,NT,MT,XT,YT]=dcf(syslin("c",1,1,1,0))
//! G=syslin("c",[1 2;0 3],[1;0.5],[1 0],0); [N,M,X,Y,NT,MT,XT,YT]=dcf(G); T=[XT -YT;-NT MT]*[M Y;N X]; disp(norm(horner(T,0.7)-eye(2,2))<1e-9) => T
//! G=syslin("c",[1 2;0 3],[1;0.5],[1 0],0); [N,M]=dcf(G,-2,-3); disp(abs(horner(N,5)/horner(M,5)-horner(G,5))<1e-9 & max(real(spec(M.A)))<0) => T
function [N,M,X,Y,NT,MT,XT,YT]=dcf(G,polf,polc,tol)
  if argn(2)<3 then polf=-1; polc=-1; end
  S=%nl_ss(G); [A,B,C,D]=abcd(S); [p,m]=size(D); F=%nl_fb(A,B,polc); L=%nl_fb(A',C',polf)'; d=S.dt; Af=A+B*F; Al=A+L*C;
  if max(real([spec(Af);spec(Al)]))>=0 then error("dcf: the system must be stabilizable and detectable"); end
  M=%nl_like(syslin(d,Af,B,F,eye(m,m)),G); N=%nl_like(syslin(d,Af,B,C+D*F,D),G); Y=%nl_like(syslin(d,Af,-L,F,zeros(m,p)),G); X=%nl_like(syslin(d,Af,-L,C+D*F,eye(p,p)),G);
  XT=%nl_like(syslin(d,Al,-(B+L*D),F,eye(m,m)),G); YT=%nl_like(syslin(d,Al,-L,F,zeros(m,p)),G); NT=%nl_like(syslin(d,Al,B+L*D,C,D),G); MT=%nl_like(syslin(d,Al,L,C,eye(p,p)),G);
endfunction
//@ copfac|[N, M, XT, YT] = copfac(G [,polf, polc [,tol]])|Right coprime factorization G = N*M^-1 with the Bezout identity XT*M - YT*N = I.|[N,M,XT,YT]=copfac(syslin("c",1,1,1,0))
//! G=syslin("c",[0 1;2 1],[0;1],[1 3],0); [N,M,XT,YT]=copfac(G); T=XT*M-YT*N; disp(abs(horner(T,1.3)-1)<1e-9) => T
function [N,M,XT,YT]=copfac(G,polf,polc,tol)
  if argn(2)<3 then polf=-1; polc=-1; end
  [N,M,X,Y,NT,MT,XT,YT]=dcf(G,polf,polc);
endfunction
//@ specfact|[W0, L] = specfact(A, B, C, D)|Spectral factor W(s)=W0+L*(sI-A)^-1*B of the density D+D'+C*(sI-A)^-1*B+(...)~.|[W0,L]=specfact(-1,1,1,1)
//! A=diag([-1,-2]);B=[1;1];C=[1,1];D=1; [W0,L]=specfact(A,B,C,D); W1=syslin("c",A,B,C,D); W=syslin("c",A,B,L,W0); w=0.8*%i; disp(abs(horner(W,w)*horner(W,-w)-horner(W1,w)-horner(W1,-w))<1e-9) => T
function [W0,L]=specfact(A,B,C,D)
  R=D+D'; if min(real(spec(R)))<=0 then error("specfact: D+D'' must be positive definite"); end
  Ri=inv(R); W0=sqrtm(R); [X,ok]=%nl_are(A-B*Ri*C,-B*Ri*B',C'*Ri*C); if ~ok then error("specfact: the density is not positive on the imaginary axis"); end
  L=inv(W0)'*(C-B'*X);
endfunction
//@ fspec|gm = fspec(g)|Spectral factorization: g = gtild(gm)*gm with gm and its inverse stable.|gm=fspec(syslin("c",(4-%s^2)/(1-%s^2)))
//! s=%s; g=syslin("c",(4-s^2)/(1-s^2)); gm=fspec(g); disp(clean(numer(gm))), disp(clean(denom(gm))) => 2 + s\n 1 + s
function gm=fspec(g)
  S=%nl_ss(g); [Ga,Gs,Gi]=dtsi(S); [A,B,C]=abcd(Gs); [W0,L]=specfact(A,B,C,Gi/2); gm=%nl_like(syslin(S.dt,A,B,L,W0),g);
endfunction
// stable factor N of g: gtild(g)*g = gtild(N)*N
function N=%nl_mirror(S)
  [A,B,C,D]=abcd(S); if max([real(spec(A));-1])<0 then N=S; return; end
  X=%nl_are(A,B*B',zeros(A)); F=-B'*X; N=syslin(S.dt,A+B*F,B,C+D*F,D);
endfunction
function [Gb,F,Ri]=%nl_outer(S)
  [A,B,C,D]=abcd(S); R=D'*D; if rank(D)<size(D,2) then error("The D matrix must have full rank."); end
  Q=inv(R); X=%nl_are(A-B*Q*D'*C,B*Q*B',C'*C-C'*D*Q*D'*C); W=sqrtm(R); Ri=inv(W); F=-Q*(D'*C+B'*X); Gb=syslin(S.dt,A,B,-W*F,W);
endfunction
//@ fspecg|gm = fspecg(g)|Stable factor with a stable inverse such that gtild(g)*g = gtild(gm)*gm.|gm=fspecg(syslin("c",0.5,1,2,0))
//! gm=ss2tf(fspecg(syslin("c",0.5,1,2,0))); disp(gm) => 0.5 + s
//! g=syslin("c",(%s-3)/(%s-1)); gm=fspecg(tf2ss(g)); disp(clean(ss2tf(gm))) => 3 + s
function gm=fspecg(g)
  N=%nl_mirror(%nl_ss(g)); [A,B,C,D]=abcd(N);
  if rank(D)==size(D,2) then gm=%nl_outer(N); else
    z=trzeros(N); if max([real(z(:));-1])>0 then error("fspecg: a D matrix with full column rank is needed when the system has unstable zeros"); end, gm=N; end
  gm=%nl_like(gm,g);
endfunction
//@ rowinout|[Inn, X, Gbar] = rowinout(G)|Inner-outer factorization G = Inn*[Gbar;0] of a stable tall system whose D matrix has full column rank.|[Inn,X,Gbar]=rowinout(syslin("c",-1,1,[1;2],[1;1]))
//! G=syslin("c",[-1 1;0 -2],[1;1],[1 2;3 -4],[1;2]); [Inn,X,Gb]=rowinout(G); w=0.6*%i; T=horner(X*G,w); disp(abs(T(2))<1e-9 & norm(horner(Inn,w)'*horner(Inn,w)-eye(2,2))<1e-9 & norm(T(1)-horner(Gb,w))<1e-9) => T
//! G=syslin("c",(%s-1)/(%s+2)); [Inn,X,Gb]=rowinout(tf2ss(G)); disp(clean(ss2tf(Gb))) => 1 + s
function [Inn,X,Gbar]=rowinout(G)
  S=%nl_ss(G); [A,B,C,D]=abcd(S); [p,m]=size(D); if p<m then error("rowinout: the system must have at least as many outputs as inputs"); end
  [Gbar,F,Ri]=%nl_outer(S); Cf=C+D*F; Af=A+B*F; [U,s,V]=svd(D); Dp=U(:,m+1:p); P=lyap(Af,-Cf'*Cf,"c"); Bp=-pinv(P)*Cf'*Dp;
  Inn=syslin(S.dt,Af,[B*Ri Bp],Cf,[D*Ri Dp]); X=gtild(Inn,"c");
endfunction
//@ colinout|[Inn, X, Gbar] = colinout(G)|Dual of rowinout for wide systems: G = [Gbar 0]*Inn.|[Inn,X,Gbar]=colinout(syslin("c",-1,[1 2],1,[1 1]))
//! G=syslin("c",[-1 1;0 -2],[1 2;1 -1],[1 2],[1 2]); [Inn,X,Gb]=colinout(G); w=0.6*%i; T=horner(G*X,w); disp(abs(T(2))<1e-9 & abs(T(1)-horner(Gb,w))<1e-9) => T
function [Inn,X,Gbar]=colinout(G)
  [I,X,Gb]=rowinout(%nl_ss(G)'); Inn=I'; X=X'; Gbar=Gb';
endfunction
//@ sysfact|[S, Series] = sysfact(Sys, Gain, "post"|"pre")|System (A+B*Gain, B, Gain, I) and the minimal series system Sys*S ("post"), or (A+Gain*C, Gain, C, I) and S*Sys ("pre").|[S,W]=sysfact(syslin("c",0,1,1,1),-1,"post")
//! P=syslin("c",[0 1;2 -1],[0;1],[1 0;0 1;0 0],[0;0;1]); S=sysfact(P,lqr(P),"post"); W=P*S; w=0.9*%i; disp(abs(horner(W,w)'*horner(W,w)-1)<1e-9) => T
function [S,Series]=sysfact(Sys,Gain,flag)
  if argn(2)<3 then flag="post"; end
  [A,B,C,D]=abcd(Sys); if flag=="post" then S=syslin(Sys.dt,A+B*Gain,B,Gain,eye(size(B,2),size(B,2))); Series=minss(Sys*S); else S=syslin(Sys.dt,A+Gain*C,Gain,C,eye(size(C,1),size(C,1))); Series=minss(S*Sys); end
endfunction
//@ sensi|[Se, Re, Te] = sensi(G, K [,"o"|"i"])|Sensitivity functions: Se=(I+G*K)^-1, Re=K*Se, Te=G*K*Se; "i" gives the input ones with K*G.|[Se,Re,Te]=sensi(syslin("c",-1,1,1,0),syslin("c",-2,1,1,0))
//! G=ssrand(2,2,3); K=ssrand(2,2,2); [S,R,T]=sensi(G,K); g=horner(G,2); k=horner(K,2); s=inv(eye(2,2)+g*k); disp(norm(horner(S,2)-s)+norm(horner(R,2)-k*s)+norm(horner(T,2)-g*k*s)<1e-9) => T
//! G=ssrand(1,1,3); K=ssrand(1,1,2); [S,R,T]=sensi(G,K,"i"); g=horner(G,2); k=horner(K,2); disp(abs(horner(R,2)-g/(1+k*g))<1e-9) => T
function [Se,Re,Te]=sensi(G,K,flag)
  if argn(2)<3 then flag="o"; end
  if flag=="i" then P=G; Q=K; G=Q; K=P; end
  n=size(G,1); I=eye(n,n); L=%nl_ss(G)*%nl_ss(K); Se=minss(inv(I+L)); Re=minss(%nl_ss(K)*Se); Te=minss(L*Se); Se=%nl_like(Se,G); Re=%nl_like(Re,G); Te=%nl_like(Te,G);
endfunction
//@ obscont|K = obscont(P, Kc, Kf) or [J, r] = obscont(P, Kc, Kf)|Observer-based controller from a state gain Kc (A+B*Kc stable) and a filter gain Kf (A+Kf*C stable); with two outputs, the parametrization of all stabilizing controllers.|K=obscont(syslin("c",1,1,1,0),-3,-4)
//! P=syslin("c",[0 1;2 1],[0;1],[1 0],0); Kc=-ppol(P.A,P.B,[-1 -2]); Kf=-ppol(P.A',P.C',[-3 -4])'; K=obscont(P,Kc,Kf); cl=P/.(-K); disp(norm(gsort(real(spec(cl.A)))-[-1;-2;-3;-4])<1e-6) => T
//! P=ssrand(2,3,4); [A,B,C,D]=abcd(P); [J,r]=obscont(P,lqr(P,eye(4,4),eye(3,3)),lqe(P,eye(4,4),eye(2,2))); Q=syslin("c",-1,[1 2],[1;0;2],zeros(3,2)); disp(max(real(spec(h_cl(P,lft(J,r,Q)))))<0), disp(r) => T\n 2.   3.
function [J,r]=obscont(P,Kc,Kf)
  P=%nl_ss(P); [A,B,C,D]=abcd(P); [p,m]=size(D); Ac=A+B*Kc+Kf*C+Kf*D*Kc;
  if argn(1)<2 then J=syslin(P.dt,Ac,-Kf,Kc,zeros(m,p)); else
    r=[p m]; J=syslin(P.dt,Ac,[-Kf B+Kf*D],[Kc;-(C+D*Kc)],[zeros(m,p) eye(m,m);eye(p,p) -D]); end
endfunction
//@ lqg2stan|[P_aug, r] = lqg2stan(P, Qxu, Qwv)|Standard H2 plant of an LQG problem with state/input weights Qxu and noise covariances Qwv.|[Pa,r]=lqg2stan(syslin("c",-2,1,1,0),eye(2,2),eye(2,2))
//! [Pa,r]=lqg2stan(syslin("c",-2,1,1,0),eye(2,2),eye(2,2)); disp(r), disp(norm(Pa.D(1:2,3)'*Pa.D(1:2,3)-1)<1e-9) => 1.   1.\n T
function [P_aug,r]=lqg2stan(P,Qxu,Qwv)
  P=%nl_ss(P); [A,B,C,D]=abcd(P); [p,m]=size(D); n=size(A,1); r=[p m]; W=sqroot(Qxu)'; V=sqroot(Qwv); w=size(W,1); v=size(V,2);
  P_aug=syslin(P.dt,A,[V(1:n,:) B],[W(:,1:n);C],[zeros(w,v) W(:,n+1:n+m);V(n+1:n+p,:) D]);
endfunction
//@ lqg|K = lqg(P_aug, r) or lqg(P, Qxu, Qwv [,Qi [,dof]])|Linear quadratic Gaussian (H2) controller u = K*y; with Qi, a tracking controller with integral action (inputs [reference;output] for dof=2, the error for dof=1).|K=lqg(syslin("c",1,1,1,0),eye(2,2),eye(2,2))
//! P=syslin("c",1,1,1,0); K=lqg(P,eye(2,2),eye(2,2)); disp(norm(gsort(real(spec(h_cl(P,K))))+sqrt(2))<1e-6) => T
//! P=ssrand(2,2,3); Qx=eye(5,5); Qw=eye(5,5); [Pa,r]=lqg2stan(P,Qx,Qw); a=lqg(Pa,r); b=lqg(P,Qx,Qw); disp(norm(horner(a,1)-horner(b,1))<1e-7) => T
//! P=syslin("c",[0 1;0 -1],[0;1],[1 0],0); K=lqg(P,eye(3,3),eye(3,3),1,1); disp(max(real(spec(h_cl(P,-K))))<0 & abs(horner(P*K/.(1),1e-7)-1)<1e-4) => T
//! P=syslin("c",[0 1;0 -1],[0;1],[1 0],0); K=lqg(P,eye(3,3),eye(3,3),1); T=lft([0 0 1;1 0 0;0 1 0],[1 1],P); H=lft([syslin("c",[],zeros(0,3),zeros(1,0),[0 0 0]);K(:,1)*[1 0 0]],1); disp(size(K)) => 1.   2.
function K=lqg(P,Qxu,Qwv,Qi,dof)
  n=argn(2); P=%nl_ss(P); d=P.dt;
  if n==2 then [A,B1,B2,C1,C2,D11,D12,D21,D22]=%nl_std(P,Qxu); K=obscont(syslin(d,A,B2,C2,D22),lqr(syslin(d,A,B2,C1,D12)),lqe(syslin(d,A,B1,C2,D21))); return; end
  [A,B,C,D]=abcd(P); [p,m]=size(D); x=size(A,1); a=1:x; b=x+1:x+m; c=x+1:x+p; Kf=lqe(P,Qwv(a,a),Qwv(c,c),Qwv(a,c));
  if n==3 then K=obscont(P,lqr(P,Qxu(a,a),Qxu(b,b),Qxu(b,a)),Kf); return; end
  if n<5 then dof=2; end
  k=-lqi(P,blockdiag(Qxu(a,a),Qi),Qxu(b,b),[Qxu(a,b);zeros(p,m)]); Kx=k(:,a); Ki=k(:,c); if d=="c" then Ai=zeros(p,p); h=1; else Ai=eye(p,p); if type(d)==1 then h=d; else h=1; end, end
  Ak=[A+B*Kx+Kf*(C+D*Kx) B*Ki+Kf*D*Ki;zeros(p,x) Ai]; Ck=[Kx Ki];
  if dof==2 then K=syslin(d,Ak,[zeros(x,p) -Kf;h*eye(p,p) -h*eye(p,p)],Ck,zeros(m,2*p)); else K=syslin(d,Ak,[Kf;h*eye(p,p)],Ck,zeros(m,p)); end
endfunction
//@ lqi|[K, X] = lqi(P, Q, R [,S])|Linear quadratic integral gain: u = -K*[x;xi] where xi is the integral of reference minus output.|K=lqi(syslin("c",0,1,1,0),eye(2,2),1)
//! G=syslin("c",[0,32;-31.25,-0.4],[0;2.236068],[0.0698771,0]); K=lqi(G,blockdiag(100*G.C'*G.C,1),0.01); T=[G.A zeros(2,1);-G.C 0]-[G.B;0]*K; disp(max(real(spec(T)))<0) => T
//! [K,X]=lqi(syslin("c",0,1,1,0),eye(2,2),1); disp(norm(K-[sqrt(3) -1])<1e-8) => T
function [K,X]=lqi(P,Q,R,S)
  P=%nl_ss(P); [A,B,C,D]=abcd(P); [p,m]=size(D); n=size(A,1); if argn(2)<4 then S=zeros(n+p,m); end
  d=P.dt; if d=="c" then I=zeros(p,p); h=1; else I=eye(p,p); h=1; if type(d)==1 then h=d; end, end
  E=syslin(d,[A zeros(n,p);-h*C I],[B;-h*D],eye(n+p,n+p),zeros(n+p,m)); [K,X]=lqr(E,Q,R,S'); K=-K;
endfunction
//@ lqg_ltr|[kf, kc] = lqg_ltr(sl, mu, ro)|Filter and controller Kalman gains of the LQG/LTR method for small mu and ro.|[kf,kc]=lqg_ltr(syslin("c",0,1,1,0),1,1)
//! P=syslin("c",[0 1;2 1],[0;1],[1 0],0); [kf,kc]=lqg_ltr(P,0.1,0.1); disp(max(real([spec(P.A-kf*P.C);spec(P.A-P.B*kc)]))<0) => T
function [kf,kc]=lqg_ltr(sl,mu,ro)
  [a,b,c,d]=abcd(sl); X=%nl_are(a',c'*c/mu^2,b*b'); kf=X*c'/mu^2; Y=%nl_are(a,b*b'/ro^2,c'*c); kc=b'*Y/ro^2;
endfunction
//@ leqr|[K, X, err] = leqr(P12, Vx)|H-infinity LQ gain: the LQ gain with a disturbance term Vx (usually B1*B1'/gamma^2).|K=leqr(syslin("c",0,1,[1;0],[0;1]),0.1)
//! P=syslin("c",[0 1;2 1],[0;1],[1 0;0 1;0 0],[0;0;1]); [K,X,e]=leqr(P,0.01*eye(2,2)); disp(max(real(spec(P.A+P.B*K)))<0 & e<1e-8), disp(norm(leqr(P,zeros(2,2))-lqr(P))<1e-8) => T\n T
function [K,X,err]=leqr(P12,Vx)
  [A,B,C,D]=abcd(P12); Q=C'*C; S=C'*D; Ri=inv(D'*D); Ab=A-B*Ri*S'; Qb=Q-S*Ri*S'; G=B*Ri*B'-Vx; n=size(A,1);
  if P12.dt=="c" then [X,ok]=%nl_are(Ab,G,Qb); if ~ok then error("leqr: no stabilizing solution, Vx is too large"); end, K=-Ri*(B'*X+S'); err=norm(Ab'*X+X*Ab-X*G*X+Qb,1);
  else X=ricc(Ab,G,Qb,"disc"); W=X*inv(eye(n,n)+G*X); K=-Ri*(B'*W*Ab+S'); err=norm(Ab'*W*Ab+Qb-X,1); end
endfunction
//@ observer|Obs = observer(Sys, J) or [Obs, U, m] = observer(Sys [,"st"|"pp" [,alfa]])|State observer with inputs [u;y]: from an output injection J, or for the observable part with poles alfa (default -1).|Obs=observer(syslin("c",0,1,1,0),-2)
//! O=observer(syslin("c",0,1,1,0),-2); disp([O.A O.B O.C]) => -2.   1.   2.   1.
//! S=syslin("c",[1 1 0;0 2 0;0 1 -3],[1;1;1],[1 0 0],0); [O,U,m]=observer(S,"st",[-4 -5]); T=horner(O*[1;S],0.3)-U(:,m+1:$)'*horner(syslin("c",S.A,S.B,eye(3,3),zeros(3,1)),0.3); disp(norm(T)<1e-8), disp(m) => T\n 0.
//! S=syslin("c",[1 0;0 2],[1;1],[1 0],0); [O,U,m]=observer(S); disp(m), disp(O.A) => 1.\n -1.
function [Obs,U,m]=observer(Sys,flag,alfa)
  Sys=%nl_ss(Sys); [A,B,C,D]=abcd(Sys); [p,nu]=size(D); n=size(A,1); U=eye(n,n); m=0;
  if argn(2)>=2 then if type(flag)==1 then Obs=syslin(Sys.dt,A+flag*C,[B+flag*D -flag],eye(n,n),zeros(n,nu+p)); return; end, end
  if argn(2)<2 then flag="st"; end, if argn(2)<3 then alfa=-1; end
  if flag=="st" then [m,mu,U]=dt_ility(Sys); else [m,U]=unobs(A,C); end
  V=U(:,m+1:n); Ar=V'*A*V; Cr=C*V; J=%nl_fb(Ar',Cr',alfa)'; k=n-m; Obs=syslin(Sys.dt,Ar+J*Cr,[V'*B+J*D -J],eye(k,k),zeros(k,nu+p));
endfunction
//@ parrot|K = parrot(D, r)|Matrix K that minimizes the norm of [D11 D12;D21 D22+K].|parrot([1 2;2 0],[1 1])
//! D=[1 2;2 0]; K=parrot(D,[1 1]); disp(K), disp(abs(norm(D+[0 0;0 K])-sqrt(5))<1e-9) => -1.\n T
function K=parrot(D,r)
  [p,m]=size(D); a=1:p-r(1); b=p-r(1)+1:p; c=1:m-r(2); d=m-r(2)+1:m; D11=D(a,c); D12=D(a,d); D21=D(b,c);
  g=max(norm([D11 D12]),norm([D11;D21])); K=-D(b,d)-D21*pinv(g^2*eye(size(c,2),size(c,2))-D11'*D11,1e-9*g^2)*D11'*D12;
endfunction
//@ h_inf_st|[Kopt, gamaopt] = h_inf_st(D, r)|Static H-infinity problem: the matrix K that minimizes the norm of lft(D,r,K).|[K,g]=h_inf_st([1 2;2 0],[1 1])
//! D=[1 2 1;0 1 1;2 1 0.2]; [K,g]=h_inf_st(D,[1 1]); n=norm(lft(D,[1 1],K)); disp(abs(n-g)<1e-9 & n<norm(lft(D,[1 1],K+0.05)) & n<norm(lft(D,[1 1],K-0.05))) => T
function [Kopt,gamaopt]=h_inf_st(D,r)
  [p,m]=size(D); a=1:p-r(1); b=p-r(1)+1:p; c=1:m-r(2); d=m-r(2)+1:m; D11=D(a,c); D12=D(a,d); D21=D(b,c); D22=D(b,d);
  k=rank(D12); l=rank(D21); [U,s,V]=svd(D12); [W,t,Z]=svd(D21); E=U'*D11*Z; q=size(E,1); h=size(E,2);
  E=E([k+1:q 1:k],[l+1:h 1:l]); gamaopt=0; i=1:q-k; j=1:h-l; if q>k then gamaopt=norm(E(i,:)); end, if h>l then gamaopt=max(gamaopt,norm(E(:,j))); end
  X=-E(q-k+1:q,h-l+1:h); if q>k & h>l then X=X-E(q-k+1:q,j)*pinv(gamaopt^2*eye(h-l,h-l)-E(i,j)'*E(i,j),1e-9*gamaopt^2)*E(i,j)'*E(i,h-l+1:h); end
  Q=V(:,1:k)*inv(s(1:k,1:k))*X*inv(t(1:l,1:l))*W(:,1:l)'; Kopt=inv(eye(r(2),r(2))+Q*D22)*Q;
endfunction
// all solutions of the suboptimal H-infinity problem (Glover-Doyle formulas): M is the central controller with its two extra ports
function [M,ok]=%nl_hinf(P,r,g)
  [A,B1,B2,C1,C2,D11,D12,D21,D22]=%nl_std(P,r); M=[]; ok=%f; p1=size(D11,1); m1=size(D11,2); p2=r(1); m2=r(2); n=size(A,1);
  if rank(D12)<m2 | rank(D21)<p2 then error("H-infinity design: D12 must have full column rank and D21 full row rank"); end
  [U,s,V]=svd(D12); U=U(:,[m2+1:p1 1:m2]); Ru=V*inv(s(1:m2,1:m2)); [W,t,Z]=svd(D21); Z=Z(:,[p2+1:m1 1:p2]); Ry=inv(t(1:p2,1:p2))*W';
  D11=U'*D11*Z; C1=U'*C1; B1=B1*Z; B2=B2*Ru; C2=Ry*C2; D12=[zeros(p1-m2,m2);eye(m2,m2)]; D21=[zeros(p2,m1-p2) eye(p2,p2)];
  i=1:p1-m2; j=1:m1-p2; k=p1-m2+1:p1; l=m1-p2+1:m1; a=D11(i,j); b=D11(i,l); c=D11(k,j); d=D11(k,l); g2=g^2;
  if max([norm([a b]) norm([a;c]) 0])>=g then return; end
  Da=[D11 D12]; Db=[D11;D21]; R=Da'*Da; R(1:m1,1:m1)=R(1:m1,1:m1)-g2*eye(m1,m1); Rt=Db*Db'; Rt(1:p1,1:p1)=Rt(1:p1,1:p1)-g2*eye(p1,p1); B=[B1 B2]; C=[C1;C2]; Ri=inv(R); Rti=inv(Rt);
  [X,o1]=%nl_are(A-B*Ri*Da'*C1,B*Ri*B',C1'*C1-C1'*Da*Ri*Da'*C1); if ~o1 then return; end
  [Y,o2]=%nl_are((A-B1*Db'*Rti*C)',C'*Rti*C,B1*B1'-B1*Db'*Rti*Db*B1'); if ~o2 then return; end
  if n>0 then if min(real(spec(X)))<-1e-7*(1+norm(X)) | min(real(spec(Y)))<-1e-7*(1+norm(Y)) | max(real(spec(X*Y)))>=g2 then return; end, end
  F=-Ri*(Da'*C1+B'*X); L=-(B1*Db'+Y*C')*Rti; F12=F(l,:); F2=F(m1+1:m1+m2,:); L12=L(:,k); L2=L(:,p1+1:p1+p2);
  if size(i,"*")>0 & size(j,"*")>0 then
    q=g2*eye(size(i,"*"),size(i,"*"))-a*a'; h=g2*eye(size(j,"*"),size(j,"*"))-a'*a; e11=-c*a'*inv(q)*b-d; e12=chol(eye(m2,m2)-c*inv(h)*c')'; e21=chol(eye(p2,p2)-b'*inv(q)*b);
  else
    e11=-d; e12=eye(m2,m2); e21=eye(p2,p2); if size(j,"*")>0 then e12=chol(eye(m2,m2)-c*c'/g2)'; end, if size(i,"*")>0 then e21=chol(eye(p2,p2)-b'*b/g2); end
  end
  T=inv(eye(n,n)-Y*X/g2); Bh2=T*(B2+L12)*e12; Ch2=-e21*(C2+F12); Bh1=-T*L2+Bh2*inv(e12)*e11; Ch1=F2+e11*inv(e21)*Ch2; Ah=A+B*F+Bh1*inv(e21)*Ch2;
  M=syslin(P.dt,Ah,[Bh1*Ry Bh2],[Ru*Ch1;Ch2],[Ru*e11*Ry Ru*e12;e21*Ry zeros(p2,m2)]); ok=%t;
  if norm(D22)>0 then M=lft(syslin(P.dt,[],zeros(0,2*p2+m2),zeros(2*m2,0)*0,[zeros(m2,p2+m2) eye(m2,m2)]),[0 0],M); end
endfunction
function K=%nl_d22(M,D22,r)
  // central controller for a plant with a D22 term: K*(I+D22*K)^-1
  K=M(1:r(2),1:r(1)); if norm(D22)>0 then K=K/.D22; end
endfunction
//@ ccontrg|K = ccontrg(P, r, gamma)|Central H-infinity controller for the plant P and a gain bound gamma larger than the optimal one.|K=ccontrg(augment(syslin("c",-1,1,1,0),"SR"),[1 1],2)
//! P=syslin("c",[0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0]); K=ccontrg(P,[1 1],12); T=lft(P,[1 1],K); disp(max(real(spec(T.A)))<0 & h_norm(T)<12) => T
function K=ccontrg(P,r,gamma)
  S=%nl_ss(P); [a,b1,b2,c1,c2,d11,d12,d21,D22]=%nl_std(S,r); S.D=[d11 d12;d21 0*D22]; [M,ok]=%nl_hinf(S,r,gamma); if ~ok then error("ccontrg: gamma is smaller than the optimal gain"); end
  K=%nl_like(%nl_d22(M,D22,r),P);
endfunction
//@ gamitg|gopt = gamitg(G, r, prec [,"t"])|Optimal H-infinity gain by bisection with the relative accuracy prec; "t" traces the steps.|gamitg(syslin("c",[0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0]),[1 1],1e-3)
//! P=syslin("c",[0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0]); g=gamitg(P,[1 1],1e-4); T=lft(P,[1 1],ccontrg(P,[1 1],g*1.001)); disp(abs(h_norm(T)/g-1)<1e-2) => T
function gopt=gamitg(G,r,prec,options)
  S=%nl_ss(G); if argn(2)<3 then prec=1e-3; end
  [a,b1,b2,c1,c2,d11,d12,d21,D22]=%nl_std(S,r); S.D=[d11 d12;d21 0*D22]; t=argn(2)>3; lo=0; hi=1;
  for k=1:60, [M,ok]=%nl_hinf(S,r,hi); if ok then break; end, lo=hi; hi=2*hi; end
  if ~ok then error("gamitg: no admissible controller found"); end
  if lo==0 then lo=hi/2; for k=1:60, [M,ok]=%nl_hinf(S,r,lo); if ~ok then break; end, hi=lo; lo=lo/2; end, end
  while hi-lo>prec*hi, g=(lo+hi)/2; if t then mprintf("%12.6g %12.6g %12.6g\n",lo,hi,g); end, [M,ok]=%nl_hinf(S,r,g); if ok then hi=g; else lo=g; end, end
  gopt=hi;
endfunction
//@ h_inf|[Sk, ro] = h_inf(P, r, romin, romax, nmax) or [Sk, rk, ro] = h_inf(...)|H-infinity optimal controller by iteration on ro = 1/gamma^2 in [romin,romax]; with three outputs, all stabilizing controllers K=lft(Sk,r,PHI).|[K,ro]=h_inf(augment(syslin("c",-1,1,1,0),"SR"),[1 1],0,1,30)
//! P=syslin("c",[0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0]); [K,ro]=h_inf(P,[1 1],0,1,40); T=lft(P,[1 1],K); disp(max(real(spec(T.A)))<0 & h_norm(T)<=1.001/sqrt(ro)) => T
//! P=syslin("c",[0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0]); [S,rk,ro]=h_inf(P,[1 1],0,0.005,1); T=lft(P,[1 1],lft(S,rk,syslin("c",-1,1,5,0))); disp(h_norm(T)<1/sqrt(ro)), disp(rk) => T\n 1.   1.
function [Sk,rk,ro]=h_inf(P,r,romin,romax,nmax)
  S=%nl_ss(P); [a,b1,b2,c1,c2,d11,d12,d21,D22]=%nl_std(S,r); S.D=[d11 d12;d21 0*D22]; if argn(2)<5 then nmax=30; end
  lo=romin; hi=romax; best=[]; r0=lo; [M,ok]=%nl_hinf(S,r,1/sqrt(hi)); if ok then best=M; r0=hi; else for k=1:nmax, q=(lo+hi)/2; [M,ok]=%nl_hinf(S,r,1/sqrt(q)); if ok then lo=q; best=M; r0=q; else hi=q; end, end, end
  if best==[] then error("h_inf: no admissible controller for ro in [romin,romax]"); end
  if argn(1)<3 then rk=r0; Sk=%nl_like(%nl_d22(best,D22,r),P); else
    ro=r0; rk=r; if norm(D22)>0 then [p,m]=size(best); p1=r(1); m1=r(2); L=[zeros(m1,m1) zeros(m1,p1) eye(m1,m1) zeros(m1,m1);zeros(p1,m1) zeros(p1,p1) zeros(p1,m1) zeros(p1,m1)]; error("h_inf: the parametrization needs D22=0"); end
    Sk=%nl_like(best,P); end
endfunction
//@ hinf/dhinf|[AK,BK,CK,DK] = hinf(A,B,C,D,ncon,nmeas,gamma)|H-infinity controller matrices for a given gamma, in continuous (hinf) or discrete (dhinf) time.|[AK,BK,CK,DK]=hinf([0 1;2 1],[1 0 0;0 0 1],[1 0;0 0;1 1],[0 0 0;0 0 1;0 1 0],1,1,12)
//! A=[-1 0 4 5 -3 -2;-2 4 -7 -2 0 3;-6 9 -5 0 2 -1;-8 4 7 -1 -3 0;2 5 8 -9 1 -4;3 -5 8 0 2 -6]; B=[-3 -4 -2 1 0;2 0 1 -5 2;-5 -7 0 7 -2;4 -6 1 1 -2;-3 9 -8 0 5;1 -2 3 -6 -2]; C=[1 -1 2 -4 0 -3;-3 0 5 -1 1 1;-7 5 0 -8 2 -2;9 -3 4 0 3 7;0 1 -2 1 -6 -2]; D=[1 -2 -3 0 0;0 4 0 1 0;5 -3 -4 0 1;0 1 0 1 -3;0 0 1 7 1]; [AK,BK,CK,DK]=hinf(A,B,C,D,2,2,10.2); T=lft(syslin("c",A,B,C,D),[2 2],syslin("c",AK,BK,CK,DK)); disp(max(real(spec(T.A)))<0 & h_norm(T)<=10.21) => T
//! A=[-0.7 0 0.3 0 -0.5 -0.1;-0.6 0.2 -0.4 -0.3 0 0;-0.5 0.7 -0.1 0 0 -0.8;-0.7 0 0 -0.5 -1 0;0 0.3 0.6 -0.9 0.1 -0.4;0.5 -0.8 0 0 0.2 -0.9]; B=[-1 -2 -2 1 0;1 0 1 -2 1;-3 -4 0 2 -2;1 -2 1 0 -1;0 1 -2 0 3;1 0 3 -1 -2]; C=[1 -1 2 -2 0 -3;-3 0 1 -1 1 0;0 2 0 -4 0 -2;1 -3 0 0 3 1;0 1 -2 1 0 -2]; D=[1 -1 -2 0 0;0 1 0 1 0;2 -1 -3 0 1;0 1 0 1 -1;0 0 1 2 1]; [AK,BK,CK,DK]=dhinf(A,B,C,D,2,2,111.3); T=lft(syslin("d",A,B,C,D),[2 2],syslin("d",AK,BK,CK,DK)); disp(max(abs(spec(T.A)))<1 & h_norm(T)<=111.31) => T
function [AK,BK,CK,DK,RCOND]=hinf(A,B,C,D,ncon,nmeas,gamma)
  K=ccontrg(syslin("c",A,B,C,D),[nmeas ncon],gamma); [AK,BK,CK,DK]=abcd(K); RCOND=[rcond(D(1:$-nmeas,$-ncon+1:$)'*D(1:$-nmeas,$-ncon+1:$));rcond(D($-nmeas+1:$,1:$-ncon)*D($-nmeas+1:$,1:$-ncon)')];
endfunction
function [AK,BK,CK,DK,RCOND]=dhinf(A,B,C,D,ncon,nmeas,gamma)
  // the bilinear map z=(1+s)/(1-s) keeps the H-infinity norm
  P=bilin(syslin("c",A,B,C,D),[1 1 -1 1]); K=bilin(ccontrg(P,[nmeas ncon],gamma),[1 -1 1 1]); [AK,BK,CK,DK]=abcd(K); RCOND=rcond(eye(A)+A);
endfunction
//@ bilin|sl1 = bilin(sl, [a b c d])|Bilinear change of variable: H1(s) = H((a*s+b)/(c*s+d)).|bilin(syslin("c",-1,1,1,0),[2 3 -1 4])
//! w=ssrand(1,1,3); v=[2 3 -1 4]; b=bilin(w,v); disp(abs(horner(w,(2*0.3+3)/(-0.3+4))-horner(b,0.3))<1e-9) => T
//! w=ssrand(1,1,3); v=[2 3 -1 4]; b=bilin(bilin(w,v),[4 -3 1 2]); disp(abs(horner(w,0.3)-horner(b,0.3))<1e-8) => T
function sl1=bilin(sl,v)
  S=%nl_ss(sl); [A,B,C,D]=abcd(S); n=size(A,1); I=eye(n,n); E=inv(v(1)*I-v(3)*A); A1=E*(v(4)*A-v(2)*I);
  sl1=syslin(S.dt,A1,E*B,C*(v(3)*A1+v(4)*I),D+v(3)*C*E*B);
endfunction
// Hankel-norm approximation with k states kept (Glover)
function [S,sg]=%nl_glover(G,k)
  G=minss(G); [A,B,C,D]=abcd(G); [p,m]=size(D); q=max(p,m); n=size(A,1); P=ctr_gram(G); Q=obs_gram(G); R=chol((P+P')/2); [U,s,V]=svd(R*Q*R'); h=sqrt(diag(s)); T=R'*U*diag(ones(h)./sqrt(h)); Ti=inv(T); A=Ti*A*T; B=[Ti*B zeros(n,q-m)]; C=[C*T;zeros(q-p,n)];
  if k>=n then S=G; sg=0; return; end
  sg=h(k+1); j=find(abs(h-sg)<=1e-8*h(1)); i=1:n; i(j)=[]; M=-C(:,j)*B(j,:); [a,b,c]=svd(M); W=a*c';
  if size(i,"*")==0 then S=syslin("c",[],zeros(0,m),zeros(p,0),D-sg*W(1:p,1:m)); return; end
  H=diag(h(i)); g=inv(H^2-sg^2*eye(H)); A2=A(i,i); B2=B(i,:); C2=C(:,i);
  Ah=g*(sg^2*A2'+H*A2*H-sg*C2'*W*B2'); Bh=g*(H*B2+sg*C2'*W); Ch=C2*H+sg*W*B2'; S=syslin("c",Ah,Bh(:,1:m),Ch(1:p,:),D-sg*W(1:p,1:m));
endfunction
//@ nehari/bstap|X = nehari(R [,tol]), Q = bstap(Sl)|Best stable approximation of an antistable system: the distance is its Hankel norm.|X=nehari(syslin("c",1,1,1,0))
//! Q=bstap(syslin("c",1,1,1,0)); disp(typeof(Q)) => "state-space"
//! X=nehari(syslin("c",1,1,1,0)); disp(clean(X.D)) => -0.5
//! R=syslin("c",[1 1;0 3],[1;1],[1 -1],0); X=nehari(R); e=h_norm(R-X); g=hankelsv(syslin("c",-R.A,-R.B,R.C,0)); disp(abs(e-sqrt(g(1)))<1e-5), disp(max(real(spec(X.A)))<0) => T\n T
function X=nehari(R,tol)
  S=%nl_ss(R); [A,B,C,D]=abcd(S); if min([real(spec(A));1])<=0 then error("nehari: an antistable system is expected"); end
  G=%nl_glover(syslin("c",-A,-B,C,D),0); [a,b,c,d]=abcd(G); X=%nl_like(syslin("c",-a,-b,c,d),R);
endfunction
function Q=bstap(Sl)
  Q=nehari(Sl);
endfunction
//@ macglov|[P, r] = macglov(Sl)|Standard plant of the Glover-McFarlane robust stabilization problem; the optimal ro of h_inf is 1 - (Hankel norm of [N M])^2.|[P,r]=macglov(syslin("c",1/%s^3))
//! G=syslin("c",1/%s^3); [P,r]=macglov(tf2ss(G)); [K,ro]=h_inf(P,r,0,1,30); [N,M]=lcf(tf2ss(G)); h=hankelsv([N M]); disp(abs(ro-(1-h(1)))<1e-4) => T
function [P,r]=macglov(Sl)
  S=%nl_ss(Sl); [A,B,C,D]=abcd(S); [p,m]=size(D); r=[p m]; R=eye(p,p)+D*D'; Ri=inv(R); Z=%nl_are((A-B*D'*Ri*C)',C'*Ri*C,B*(eye(m,m)-D'*Ri*D)*B'); H=-(B*D'+Z*C')*Ri; W=sqrtm(R);
  P=%nl_like(syslin(S.dt,A,[-H*W B],[zeros(m,size(A,1));C;C],[zeros(m,p) eye(m,m);W D;W D]),Sl);
endfunction
//@ fstabst|J = fstabst(P, r)|All stabilizing controllers of a plant as K = lft(J, r, Q) with Q stable; J11 is the LQG regulator.|J=fstabst(lqg2stan(syslin("c",1,1,1,0),eye(2,2),eye(2,2)),[1 1])
//! P2=ssrand(2,3,4); [P,r]=lqg2stan(P2,eye(7,7),eye(6,6)); J=fstabst(P,r); Q=syslin("c",-1,[1 2],[1;0;2],zeros(3,2)); K=lft(J,r,Q); disp(max(real(spec(h_cl(P,r,K))))<0) => T
//! [P,r]=lqg2stan(syslin("c",1,1,1,0),eye(2,2),eye(2,2)); J=fstabst(P,r); T=lft(P,r,J,r); w=horner(T(1:2,3),0.7*%i); disp(abs(w'*w-1)<1e-9) => T
function J=fstabst(P,r)
  S=%nl_ss(P); d=S.dt; [A,B1,B2,C1,C2,D11,D12,D21,D22]=%nl_std(S,r); Kc=lqr(syslin(d,A,B2,C1,D12)); Kf=lqe(syslin(d,A,B1,C2,D21)); [J,k]=obscont(syslin(d,A,B2,C2,D22),Kc,Kf);
  a=inv(sqrtm(D12'*D12)); b=inv(sqrtm(D21*D21')); J=%nl_like(blockdiag(eye(r(2),r(2)),b)*J*blockdiag(eye(r(1),r(1)),a),P);
endfunction
//@ linf|linf(g [,eps [,tol]])|L-infinity norm: the largest singular value of g(j*w) over all frequencies.|linf(syslin("c",1/(%s+1)))
//! disp(abs(linf(syslin("c",2/(%s+1)))-2)<1e-8) => T
function n=linf(g,eps,tol)
  n=h_norm(g);
endfunction
//@ gfrancis|[L, M, T] = gfrancis(Plant, Model)|Solves the generalized Francis equations of model tracking: F*T+G*L=T*A, H*T+J*L=C, G*M=T*B, J*M=D.|[L,M,T]=gfrancis(syslin("c",-1,1,1,0),syslin("c",-2,1,1,0))
//! P=syslin("c",[-1 1 0;0 -2 1;1 0 -3],[1 0;0 1;1 1],[1 0 1],[0 0]); S=syslin("c",[0 1;-1 0],[0;0],[1 2],0); [L,M,T]=gfrancis(P,S); [F,G,H,J]=abcd(P); disp(norm(F*T+G*L-T*S.A)+norm(H*T+J*L-S.C)<1e-9) => T
function [L,M,T]=gfrancis(Plant,Model)
  [F,G,H,J]=abcd(Plant); [A,B,C,D]=abcd(Model); [y,u]=size(J); n=size(F,1); m=size(A,1); w=size(B,2); I=eye(m,m); Iw=eye(w,w);
  // unknowns T, L, M stacked by columns
  E=[kron(I,F)-kron(A',eye(n,n)) kron(I,G) zeros(n*m,u*w);kron(I,H) kron(I,J) zeros(y*m,u*w);-kron(B',eye(n,n)) zeros(n*w,u*m) kron(Iw,G);zeros(y*w,n*m) zeros(y*w,u*m) kron(Iw,J)];
  x=pinv(E)*[zeros(n*m,1);C(:);zeros(n*w,1);D(:)]; T=matrix(x(1:n*m),n,m); L=matrix(x(n*m+1:n*m+u*m),u,m); M=matrix(x(n*m+u*m+1:$),u,w);
endfunction
