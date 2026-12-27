//@ cat:Matrix functions and utilities
//@ sinhm/coshm/tanhm/tanm|sinhm(X)|Matrix hyperbolic sine, cosine, tangent, and matrix tangent of a square matrix.|sinhm([0 1;1 0])
//! disp(norm(coshm([1 2;0 1])^2-sinhm([1 2;0 1])^2-eye(2,2))<1e-9) => T
//! disp(abs(tanhm(0.5)-tanh(0.5))<1e-12) => T
//! disp(norm(tanm([0.1 0.2;0 0.3])*cosm([0.1 0.2;0 0.3])-sinm([0.1 0.2;0 0.3]))<1e-10) => T
function y=sinhm(x)
  y=(expm(x)-expm(-x))/2;
endfunction
function y=coshm(x)
  y=(expm(x)+expm(-x))/2;
endfunction
function y=tanhm(x)
  y=coshm(x)\sinhm(x);
endfunction
function y=tanm(x)
  y=cosm(x)\sinm(x);
endfunction
//@ asinm/acosm/atanm/asinhm/acoshm/atanhm|asinm(X)|Inverse matrix functions of a diagonalizable square matrix.|asinm([0.1 0.2;0.2 0.3])
//! A=[0.3 0.1;0.2 0.4]; disp(norm(atanm(sinm(A)*inv(cosm(A)))-A)<1d-9), disp(norm(acoshm(coshm(A))-A)<1d-9) => T\n T
//! A=[0.1 0.2;0.2 0.3]; disp(norm(sinm(asinm(A))-A)<1e-9) => T
//! A=[0.1 0.2;0.2 0.3]; disp(norm(cosm(acosm(A))-A)<1e-9) => T
//! A=[0.1 0.2;0.2 0.3]; disp(norm(tanhm(atanhm(A))-A)<1e-9) => T
//! A=[0.1 0.2;0.2 0.3]; disp(norm(sinhm(asinhm(A))-A)<1e-9) => T
function y=%nl_eigfun(x,f)
  if size(x,1)<>size(x,2) then error(20,"Wrong type for input argument: Square matrix expected."); end
  [v,d]=spec(x); s=diag(d); w=s;
  for k=1:length(s), w(k)=f(s(k)); end
  y=v*diag(w)*inv(v);
  if isreal(x) then if max(abs(imag(y)))<1e-10*(1+max(abs(real(y)))) then y=real(y); end, end
endfunction
function y=asinm(x)
  y=%nl_eigfun(x,asin);
endfunction
function y=acosm(x)
  y=%nl_eigfun(x,acos);
endfunction
function y=atanm(x)
  y=%nl_eigfun(x,atan);
endfunction
function y=asinhm(x)
  y=%nl_eigfun(x,asinh);
endfunction
function y=acoshm(x)
  y=%nl_eigfun(x,acosh);
endfunction
function y=atanhm(x)
  y=%nl_eigfun(x,atanh);
endfunction
//@ signm|signm(X)|Matrix sign function: every eigenvalue is replaced by its sign.|signm([2 1;1 -3])
//! A=[2 1;1 -3]; S=signm(A); disp(norm(S*S-eye(2,2))<1e-9) => T
function y=signm(x)
  y=%nl_eigfun(x,sign);
endfunction
//@ cothm|cothm(X)|Matrix hyperbolic cotangent.|cothm([1 0;0 2])
//! disp(abs(cothm(1)-1/tanh(1))<1e-10) => T
function y=cothm(x)
  y=sinhm(x)\coshm(x);
endfunction
//@ dec2oct/oct2dec|dec2oct(n)|Convert between integers and octal text.|dec2oct(64)
//! disp(dec2oct(64)) => "100"
//! disp(oct2dec("100")) => 64.
function s=dec2oct(n)
  s=dec2base(n,8);
endfunction
function n=oct2dec(s)
  n=base2dec(s,8);
endfunction
//@ pertrans|pertrans(A)|Transpose along the anti-diagonal.|pertrans([1 2;3 4])
//! disp(pertrans([1 2;3 4])) => 4.   2.
function r=pertrans(a)
  r=a.'; r=r($:-1:1,$:-1:1);
endfunction
//@ squarewave|squarewave(t [,percent])|Square wave of period 2*%pi and amplitude 1; percent is the share of the period that is positive (default 50).|squarewave([1 4])
//! disp(squarewave([1 4])) => 1.  -1.
function x=squarewave(t,p)
  if argn(2)<2 then p=50; end
  u=pmodulo(t,2*%pi); x=2*bool2s(u<2*%pi*p/100)-1;
endfunction
//@ trisolve|x = trisolve(A, b)|Solve A*x=b for an upper or lower triangular matrix A.|trisolve([2 1;0 4],[4;8])
//! disp(trisolve([2 1;0 4],[4;8])) => 2.
function x=trisolve(A,b)
  n=size(A,1); x=zeros(b);
  if norm(tril(A,-1),1)==0 then
    for i=n:-1:1, x(i,:)=(b(i,:)-A(i,i+1:n)*x(i+1:n,:))/A(i,i); if i==n then x(i,:)=b(i,:)/A(i,i); end, end
  else
    x(1,:)=b(1,:)/A(1,1);
    for i=2:n, x(i,:)=(b(i,:)-A(i,1:i-1)*x(1:i-1,:))/A(i,i); end
  end
endfunction
//@ sylm|sylm(a, b)|Sylvester matrix of two polynomials in one variable.|sylm(%s+1,%s+2)
//! disp(det(sylm((%s-1)*(%s-2),%s-3))) => 2.
function s=sylm(a,b)
  na=degree(a); nb=degree(b); n=na+nb; s=zeros(n,n); ca=coeff(a); cb=coeff(b);
  for i=1:nb, s(i:i+na,i)=ca.'; end
  for i=1:na, s(i:i+nb,nb+i)=cb.'; end
endfunction
//@ amell|amell(u, k)|Jacobi amplitude function am(u,k), with modulus 0 <= k <= 1.|amell(1,0.5)
//! disp(abs(sin(amell(0.8,0.6))-ellipj(0.8,0.36))<1e-9) => T
function phi=amell(u,k)
  phi=zeros(u);
  for q=1:length(u)
    a=1; b=sqrt(1-k^2); c=k; A=a; C=c; n=0;
    while abs(c)>1e-16 & n<40, an=(a+b)/2; c=(a-b)/2; b=sqrt(a*b); a=an; n=n+1; A(n+1)=a; C(n+1)=c; end
    p=2^n*a*u(q);
    for j=n:-1:1, p=(p+asin(max(-1,min(1,C(j+1)/A(j+1)*sin(p)))))/2; end
    phi(q)=p;
  end
endfunction
//@ ssrand|sys = ssrand(ny, nu, nx)|Random stable continuous linear system with the given sizes.|ssrand(1,1,2)
//! S=ssrand(1,1,3); disp(max(real(spec(S.A)))<0) => T
//! [Sl,U]=ssrand(2,3,8,list("st",2,5,6)); w=ss2ss(Sl,inv(U)); disp(norm(w.A(3:8,1:2))<1e-8 & norm(w.B(3:8,:))<1e-8), e=spec(w.A(3:5,3:5)); disp(max(real(e))<0), [n,nc]=st_ility(Sl); disp([nc n]) => T\n T\n 2.   5.
//! S=ssrand(2,2,6,list("co",4)); disp(rank(cont_mat(S))), S=ssrand(2,2,6,list("uo",2)); disp(rank(obsv_mat(S))) => 4.\n 4.
//! S=ssrand(4,3,7,list("on",2,3,3,5,2)); [X,d,F]=abinv(S); disp(d(1:3)), disp(norm((S.C+S.D*F)*X(:,1:5))<1e-6) => 2.   3.   5.\n T
function [s,U]=ssrand(ny,nu,nx,flag)
  if argn(2)<4 then a=rand(nx,nx)-0.5; a=a-(max(real(spec(a)))+0.5)*eye(nx,nx); s=syslin("c",a,rand(nx,nu),rand(ny,nx),zeros(ny,nu)); U=eye(nx,nx); return; end
  k=flag(1); g=%nl_l2v(flag); A=rand(nx,nx)-0.5; B=rand(nx,nu); C=rand(ny,nx); D=zeros(ny,nu);
  select k
  case "co" then n=g(1); A(n+1:nx,1:n)=0; B(n+1:nx,:)=0;
  case "uo" then n=g(1); A(n+1:nx,1:n)=0; C(:,1:n)=0;
  case "ncno" then // controllable unobservable, neither, controllable observable, observable only
    d=cumsum([0 matrix(g,1,-1)]); r=list(); for q=1:4, r(q)=d(q)+1:d(q+1); end
    A([r(2) r(4)],[r(1) r(3)])=0; A([r(3) r(4)],[r(1) r(2)])=0; B([r(2) r(4)],:)=0; C(:,[r(1) r(2)])=0;
  case "st" then n=g(1); m=g(2); o=g(3); A(n+1:nx,1:n)=0; A(m+1:nx,n+1:m)=0; A(o+1:nx,m+1:o)=0; B(n+1:nx,:)=0;
    A(n+1:m,n+1:m)=%nl_place(m-n,-1); A(m+1:o,m+1:o)=zeros(o-m,o-m); A(o+1:nx,o+1:nx)=%nl_place(nx-o,1);
  case "dt" then s1=ssrand(nu,ny,nx,list("st",nx-g(3),nx-g(2),nx-g(1))); s=s1'; U=eye(nx,nx); return;
  case "on" then [A,B,C,D]=%nl_onr(ny,nu,nx,g);
  case "ui" then [A,B,C,D]=%nl_onr(nu,ny,nx,[g(4) g(3) g(3) g(2) g(5)]); [A,B,C,D]=(A',C',B',D');
  else error("ssrand: unknown flag "+k); end
  U=orth(rand(nx,nx)); U=U*diag(1+rand(1,nx)); s=syslin("c",inv(U)*A*U,inv(U)*B,C*U,D);
endfunction
function v=%nl_l2v(l)
  v=[]; for q=2:length(l), v=[v l(q)]; end
endfunction
function A=%nl_place(n,s)
  // random matrix with eigenvalues of the sign s
  A=[]; if n>0 then A=triu(rand(n,n),1)+diag(s*(0.5+rand(1,n))); T=rand(n,n)+n*eye(n,n); A=T*A*inv(T); end
endfunction
function [A,B,C,D]=%nl_onr(ny,nu,nx,g)
  // output nulling structure: dims nr<=ng<=ng0<=nv, rk = rank of the inputs acting outside
  nr=g(1); ng=g(2); ng0=g(3); nv=g(4); rk=g(5); i=nu-rk; A=rand(nx,nx)-0.5; A(nv+1:nx,1:nv)=0; A(nr+1:nv,1:nr)=0; A(ng+1:nv,nr+1:ng)=0; A(ng0+1:nv,ng+1:ng0)=0;
  A(nr+1:ng,nr+1:ng)=%nl_place(ng-nr,-1); A(ng+1:ng0,ng+1:ng0)=zeros(ng0-ng,ng0-ng); A(ng0+1:nv,ng0+1:nv)=%nl_place(nv-ng0,1);
  B=rand(nx,nu); B(nr+1:nx,1:i)=0; C=[zeros(ny,nv) rand(ny,nx-nv)]; D=zeros(ny,nu);
  W=rand(nu,nx)-0.5; V=rand(nu,nu)+nu*eye(nu,nu); A=A+B*W; C=C+D*W; B=B*V; D=D*V;
endfunction
//@ isequalbitwise|isequalbitwise(a, b)|%t when both values have the same type, size and content, with %nan equal to %nan.|isequalbitwise(%nan,%nan)
//! disp(isequalbitwise([1 %nan],[1 %nan])) => T
function r=isequalbitwise(a,b)
  r=%f; if typeof(a)<>typeof(b) then return; end
  if or(size(a)<>size(b)) then return; end
  if type(a)==1 & isreal(a) & isreal(b) then r=and((a==b)|(isnan(a)&isnan(b))); else r=isequal(a,b); end
endfunction
