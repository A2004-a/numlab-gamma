//@ cat:Control III
//@ minss/contrss/obsvss|minss(S)|Removes uncontrollable (contrss) and unobservable (obsvss) states from a state-space system; minss does both.|minss(syslin("c",[-1 0;0 -2],[1;0],[1 1]))
//! T=contrss(syslin("c",[-1 0;0 -2],[1;0],[1 1])); disp(size(T.A)), disp(abs(horner(T,1)-0.5)<1d-12) => 1. 1.\n T
//! S=minss(syslin("c",[-1 0;0 -2],[1;0],[1 1],0)); disp(size(S.A)) => 1.   1.
//! S=obsvss(syslin("c",[-1 0;0 -2],[1;1],[1 0],0)); disp(S.A) => -1.
function S=contrss(S,tol)
  if argn(2)<2 then tol=1e-10; end
  A=S.A; B=S.B; C=S.C; K=[]; M=B; for k=1:size(A,1), K=[K M]; M=A*M; end
  [U,s,V]=svd(K); s=svd(K); r=sum(s>tol*max([s(:);1])); Q=U(:,1:r); S=syslin(S.dt,Q'*A*Q,Q'*B,C*Q,S.D);
endfunction
function S=obsvss(S,tol)
  if argn(2)<2 then tol=1e-10; end
  T=contrss(syslin(S.dt,S.A',S.C',S.B',S.D'),tol); S=syslin(S.dt,T.A',T.C',T.B',S.D);
endfunction
function S=minss(S,tol)
  if argn(2)<2 then tol=1e-10; end
  S=obsvss(contrss(S,tol),tol);
endfunction
//@ stabil|K = stabil(A, B [,alpha])|Feedback gain such that A+B*K is stable; alpha gives the wanted eigenvalues.|K=stabil([1 1;0 2],[0;1])
//! A=[1 1;0 2]; B=[0;1]; K=stabil(A,B); disp(max(real(spec(A+B*K)))<0) => T
//! disp(gsort(real(spec([1 1;0 2]+[0;1]*stabil([1 1;0 2],[0;1],[-3 -4]))))) => -3.
function K=stabil(A,B,al)
  n=size(A,1); if argn(2)<3 then al=-(1:n); end
  if length(al)<n then al=al(1)-(0:n-1)*0.1; end
  K=-ppol(A,B,al);
endfunction
//@ lin|[A, B, C, D] = lin(sim, x0, u0)|Linearization of [y,xdot]=sim(x,u) around a point.|
//! function [y,xd]=slin(x,u), y=x(1); xd=[x(2);-sin(x(1))+u], endfunction; [A,B]=lin(slin,[0;0],0); disp(norm(A-[0 1;-1 0])<1e-6) => T
function [A,B,C,D]=lin(sim,x0,u0)
  n=length(x0); m=length(u0); A=[]; B=[]; C=[]; D=[]; h=1e-5;
  for k=1:n, e=zeros(x0); e(k)=h; [y1,f1]=sim(x0+e,u0); [y2,f2]=sim(x0-e,u0); d1=(f1(:)-f2(:))/(2*h); d2=(y1(:)-y2(:))/(2*h); A=[A d1]; C=[C d2]; end
  for k=1:m, e=zeros(u0); e(k)=h; [y1,f1]=sim(x0,u0+e); [y2,f2]=sim(x0,u0-e); d1=(f1(:)-f2(:))/(2*h); d2=(y1(:)-y2(:))/(2*h); B=[B d1]; D=[D d2]; end
  if argn(1)<2 then A=syslin("c",A,B,C,D); end
endfunction
//@ equil/equil1|T = equil(P, Q)|Balancing: T*P*T' and inv(T)'*Q*inv(T) are equal and diagonal, for P and Q symmetric positive definite.|equil([2 0;0 1],[1 0;0 3])
//! P=[2 1;1 2]; Q=[3 0;0 1]; [T,siz]=equil1(P,Q); X=T*P*T'; Y=inv(T)'*Q*inv(T); disp(norm(X-Y)<1d-9, norm(X-diag(diag(X)))<1d-9) => T\n T
//! P=[2 1;1 2]; Q=[1 0;0 3]; T=equil(P,Q); disp(norm(T*P*T'-inv(T)'*Q*inv(T))<1e-9) => T
function T=equil(P,Q)
  R=chol(P); [U,S,V]=svd(R*Q*R'); T=diag(sqrt(sqrt(diag(S))))*U'*inv(R');
endfunction
function [T,siz]=equil1(P,Q,tol)
  T=equil(P,Q); siz=[size(P,1) 0 0 0];
endfunction
//@ show_margins|show_margins(h)|Bode plot with the gain and phase margins in the title.|clf(); show_margins(syslin("c",10/((1+%s)*(1+%s/5)*(1+%s/20))))
//! clf(); show_margins(syslin("c",10/((1+%s)*(1+%s/5)*(1+%s/20)))); disp(1) => 1.
function show_margins(h,md)
  bode(h); title("gain margin "+string(g_margin(h))+" dB, phase margin "+string(p_margin(h))+" deg");
endfunction
//@ prbs_a|u = prbs_a(n, nc [,ids])|Pseudo random binary sequence of length n with nc changes of sign.|prbs_a(20,5)
//! u=prbs_a(40,7); disp(sum(abs(u(2:$)-u(1:$-1)))/2) => 7.
function u=prbs_a(n,nc,ids)
  if argn(2)<3 then [v,k]=gsort(rand(1,n-1)); ids=k(1:nc)+1; end
  u=ones(1,n); for k=1:length(ids), u(ids(k):n)=-u(ids(k):n); end
endfunction
//@ des2tf|h = des2tf(A, B, C, D, E)|Transfer function of the descriptor system E*x'=A*x+B*u, y=C*x+D*u (one input, one output).|des2tf(-1,1,1,0,1)
//! disp(horner(des2tf(-1,1,1,0,2),0)) => 1.
function h=des2tf(A,B,C,D,E)
  if type(A)==15 then [A,B,C,D,E]=(A(2),A(3),A(4),A(5),A(6)); end, n=size(A,1);
  if size(D,"*")>1 then h=C*inv(%s*E-A)*B+D; return; end
  p=det(%s*E-A); q=det([%s*E-A B;-C D]); h=syslin("c",q,p);
endfunction
//@ zeropen|z = zeropen(S)|Invariant zeros of a one-input one-output state-space system.|zeropen(syslin("c",[0 1;-2 -3],[0;1],[1 1],0))
//! disp(zeropen(syslin("c",[0 1;-2 -3],[0;1],[1 1],0))) => -1.
function z=zeropen(S)
  n=size(S.A,1); z=roots(det([%s*eye(n,n)-S.A S.B;-S.C S.D]));
endfunction
//@ narsimul/arsimul|z = narsimul(a, b, d, sig, u)|Simulation of the ARMAX model a(q)y=b(q)u+sig*d(q)e.|narsimul([1 -0.5],[0 1],1,0,ones(1,4))
//! disp(narsimul([1 -0.5],[0 1],1,0,ones(1,4))) => 1.75
function z=narsimul(a,b,d,sig,u)
  if typeof(a)=="ar" then z=arsimul(a,b); return; end
  n=length(u); e=sig*rand(1,n,"normal"); z=zeros(1,n);
  for t=1:n, v=0; for k=1:length(b), if t-k+1>0 then v=v+b(k)*u(t-k+1); end, end
    for k=1:length(d), if t-k+1>0 then v=v+d(k)*e(t-k+1); end, end
    for k=2:length(a), if t-k+1>0 then v=v-a(k)*z(t-k+1); end, end, z(t)=v/a(1); end
endfunction
//! ar=armac([1 -0.5],[0 1],1,1,1,0); disp(arsimul(ar,ones(1,4))) => 1.75
//! A=[eye(2,2) [-0.5 0;0 -1]]; disp(arsimul(armac(A,[1;1],eye(2,2),2,1,zeros(2,2)),[1 1 1])) => 1.   1.5   1.75\n   1.   2.    3.
function z=arsimul(a,b,d,sig,u,up,yp,ep)
  n=argn(2); if typeof(a)=="ar" then ar=a; u=b; else ny=size(a,1); nu=size(u,1); ar=armac(a,b,d,ny,nu,sig); end
  ny=ar.ny; nu=ar.nu; N=size(u,2); a=ar.a; b=ar.b; d=ar.d; g=inv(a(:,1:ny)); e=ar.sig*rand(ny,N,"normal"); z=zeros(ny,N); if size(b,2)<nu then b=zeros(ny,nu); end
  for t=1:N, v=zeros(ny,1); for k=0:size(b,2)/nu-1, if t>k then v=v+b(:,k*nu+1:(k+1)*nu)*u(:,t-k); end, end
    for k=0:size(d,2)/ny-1, if t>k then v=v+d(:,k*ny+1:(k+1)*ny)*e(:,t-k); end, end
    for k=1:size(a,2)/ny-1, if t>k then v=v-a(:,k*ny+1:(k+1)*ny)*z(:,t-k); end, end, z(:,t)=g*v; end
endfunction
