//@ cat:Matrices and elementary functions II
//@ bitstring|str = bitstring(x)|Literal bit representation of numbers: 64 bits for a real number, as many as the type has for an integer.|bitstring(int8(-1))
//! disp(bitstring(int8(-1))) => 11111111
//! disp(bitstring(1)) => 0011111111110000000000000000000000000000000000000000000000000000
//! disp(bitstring([%t %f])) => "1"  "0"
//! disp(bitstring(-%inf)) => 1111111111110000000000000000000000000000000000000000000000000000
function str=bitstring(x)
  str=emptystr(size(x,1),size(x,2));
  for k=1:size(x,"*")
    v=x(k);
    if type(v)==4 then str(k)=string(bool2s(v));
    elseif type(v)==8 then
      n=8*modulo(inttype(v),10); v=double(v); s="";
      for j=n-1:-1:0, b=floor(v/2^j); s=s+string(pmodulo(b,2)); end
      str(k)=s;
    else str(k)=%nl_f64(v); end
  end
endfunction
function s=%nl_bin(v,n)
  s=""; for j=n-1:-1:0, b=floor(v/2^j); s=s+string(b); v=v-b*2^j; end
endfunction
function s=%nl_f64(v)
  if isnan(v) then s="0"+%nl_bin(2047,11)+"1"+%nl_bin(0,51); return, end
  g="0"; if v<0 | (v==0 & 1/v<0) then g="1"; end
  v=abs(v);
  if isinf(v) then s=g+%nl_bin(2047,11)+%nl_bin(0,52); return, end
  if v==0 then s=g+%nl_bin(0,63); return, end
  e=floor(log2(v)); if 2^e>v then e=e-1; end, if e<1023 & 2^(e+1)<=v then e=e+1; end
  if e<-1022 then m=(v*2^537)*2^537; s=g+%nl_bin(0,11)+%nl_bin(m,52); else s=g+%nl_bin(e+1023,11)+%nl_bin((v/2^e-1)*2^52,52); end
endfunction
//@ csgn|s = csgn(z)|Sign of a complex number: the sign of the real part, or of the imaginary part when the real part is zero. Zero gives %nan.|csgn([1 1+%i 0 -1 1-%i -1-%i])
//! disp(csgn([1 1+%i 0 -1 1-%i -1-%i])) => 1.   1.   Nan  -1.   1.  -1.
//! disp(csgn(-2*%i)) => -1.
function s=csgn(z)
  s=sign(real(z)); k=find(s==0); s(k)=sign(imag(z(k))); s(s==0)=%nan;
endfunction
//@ imult|y = imult(x)|Multiply by the imaginary unit, without the rounding of %i*x for infinite values.|imult(2+3*%i)
//! disp(imult(2+3*%i)) => -3. + 2.i
//! disp(imag(imult([1 2]))) => 1.   2.
function y=imult(x)
  y=complex(-imag(x),real(x));
endfunction
//@ blockdiag|r = blockdiag(a1, a2, ..., an)|Matrix with the given blocks (numbers, booleans, polynomials, strings or systems) on its diagonal.|blockdiag([1 0;0 1],[3 4 5;6 7 8],7)
//! disp(blockdiag([1 0;0 1],[3 4 5;6 7 8],7)) => 0.   0.   6.   7.   8.   0.
//! disp(size(blockdiag(["Scilab" "is"],"a"))) => 2.   3.
//! disp(blockdiag([%t %t],%t)) => F  F  T
function r=blockdiag(varargin)
  r=varargin(1);
  for k=2:length(varargin)
    b=varargin(k);
    if typeof(r)=="state-space" | typeof(b)=="state-space" | typeof(r)=="rational" | typeof(b)=="rational" then r=sysdiag(r,b);
    elseif type(r)==10 then r=[r emptystr(size(r,1),size(b,2)); emptystr(size(b,1),size(r,2)) b];
    elseif type(r)==4 & type(b)==4 then r=[bool2s(r) zeros(size(r,1),size(b,2)); zeros(size(b,1),size(r,2)) bool2s(b)]==1;
    else sp=issparse(r)|issparse(b); if sp then r=full(r); b=full(b); end, r=[r zeros(size(r,1),size(b,2)); zeros(size(b,1),size(r,2)) b]; if sp then r=sparse(r); end, end
  end
endfunction
//@ hilbm|h = hilbm(n)|Hilbert matrix: h(i,j) = 1/(i+j-1).|hilbm(4)
//! disp(hilbm(2)) => 0.5   0.3333333
function h=hilbm(n)
  [i,j]=ndgrid(1:n,1:n); h=1 ./(i+j-1);
endfunction
//@ frank|f = frank(n)|Frank matrix, whose determinant is 1 and whose eigenvalues are ill-conditioned.|frank(4)
//! disp(frank(3)) => 3.   2.   1.\n   2.   2.   1.\n   0.   1.   1.
//! disp(det(frank(5))) => 1.
function f=frank(n)
  [i,j]=ndgrid(1:n,1:n); f=n+1-max(i,j); f(j<i-1)=0;
endfunction
//@ gallery|g = gallery(name, n1, ...)|Test matrices: "cauchy", "circul", "minij", "moler", "ris", or gallery(3) and gallery(5).|gallery("circul",[4 8 -1])
//! disp(gallery("cauchy",1:3,2:4)) => 0.2    0.1666667   0.1428571
//! disp(gallery("circul",[4 8 -1])) => 8.  -1.   4.
//! disp(gallery("moler",5)) => -1.   0.   1.   4.   2.
//! disp(gallery("ris",3)) => 0.3333333   1.  -1.
//! disp(gallery("minij",3)) => 1.   2.   3.
//! disp(gallery(3)) => -149.  -50.  -154.
function g=gallery(name,varargin)
  if type(name)==1 then
    if name==3 then g=[-149 -50 -154;537 180 546;-27 -9 -25];
    elseif name==5 then g=[-9 11 -21 63 -252;70 -69 141 -421 1684;-575 575 -1149 3451 -13801;3891 -3891 7782 -23345 93365;1024 -1024 2048 -6144 24572];
    else error("gallery: only 3 and 5 are defined."); end
    return
  end
  n=varargin(1);
  select name
  case "cauchy" then
    if length(n)==1 then x=1:n; else x=n; end, y=x; if length(varargin)>1 then y=varargin(2); end
    [a,b]=ndgrid(x(:),y(:)); g=1 ./(a+b);
  case "circul" then
    if length(n)==1 then v=1:n; else v=matrix(n,1,-1); end, m=length(v); g=zeros(m,m); for k=1:m, g(k,pmodulo((0:m-1)+k-1,m)+1)=v; end
  case "minij" then [i,j]=ndgrid(1:n,1:n); g=min(i,j);
  case "moler" then [i,j]=ndgrid(1:n,1:n); g=min(i,j)-2; g=g-diag(diag(g))+diag(1:n);
  case "ris" then [i,j]=ndgrid(1:n,1:n); g=0.5 ./(n-i-j+1.5);
  else error("gallery: unknown matrix name "+name); end
endfunction
//@ bernstein|b = bernstein(n, t)|Bernstein polynomials of order n at the points t (or at t points between 0 and 1): one row per point.|bernstein(3,linspace(0,1,5))
//! disp(bernstein(2,3)) => 0.25   0.5   0.25
function b=bernstein(n,t)
  if length(t)==1 then t=linspace(0,1,t); end
  t=t(:); b=zeros(length(t),n+1); for k=0:n, b(:,k+1)=nchoosek(n,k)*(t.^k).*((1-t).^(n-k)); end
endfunction
//@ bezier|z = bezier(p, t [,w])|Points of the Bezier curve with the control points p (one per row, 2-D or 3-D), with optional weights.|bezier([0 0;1 2;2 0;-1 0],5)
//! disp(bezier([0 0;1 2;2 0],3)) => 1.   1.
//! disp(bezier([0 0;1 2;2 0],3,[1;3;1])) => 1.   1.5
function z=bezier(p,t,w)
  b=bernstein(size(p,1)-1,t);
  if argn(2)<3 then z=b*p; else z=(b*(p.*(w(:)*ones(1,size(p,2)))))./((b*w(:))*ones(1,size(p,2))); end
endfunction
//@ pbig/psmall|[Q, M] = pbig(A, thres, flag)|Projection Q*M on the eigenspace with real part ("c") or modulus ("d") at least thres; psmall keeps the ones below thres.|[Q,M]=pbig(diag([1 2 3]),1.5,"d")
//! [Q,M]=pbig([1 5 2;0 2 1;0 0 3],1.5,"d"); disp(gsort(real(spec(M*[1 5 2;0 2 1;0 0 3]*Q)),"g","i")) => 2.\n   3.
//! [Q,M]=psmall([1 5 2;0 2 1;0 0 3],1.5,"c"); disp(round(1000*M*[1 5 2;0 2 1;0 0 3]*Q)/1000) => 1.
function [Q,M]=pbig(A,thres,flag)
  [Q,M]=%nl_pspl(A,thres,flag,%t);
endfunction
function [Q,M]=psmall(A,thres,flag)
  [Q,M]=%nl_pspl(A,thres,flag,%f);
endfunction
function [Q,M]=%nl_pspl(A,thres,flag,big)
  n=size(A,1); e=spec(A); if flag=="d" then v=abs(e); else v=real(e); end
  if big then k=v>=thres; else k=v<thres; end
  if ~or(k) then Q=zeros(n,0); M=zeros(0,n); return, end
  if and(k) then Q=eye(n,n); M=Q; return, end
  I=eye(n,n); P1=I; for x=e(~k).', P1=P1*(A-x*I); end
  P2=I; for x=e(k).', P2=P2*(A-x*I); end
  Q=orth(real(P1)); N=orth(real(P2)); Q=Q(:,1:min(size(Q,2),sum(k))); N=N(:,1:min(size(N,2),n-size(Q,2))); if size(Q,2)+size(N,2)<n then [u,s1]=svd(real(P1)); Q=u(:,1:sum(k)); [u,s1]=svd(real(P2)); N=u(:,1:n-sum(k)); end, T=inv([Q N]); M=T(1:size(Q,2),:);
endfunction
//@ rankqr|[Q, R, JPVT, RANK, SVAL] = rankqr(A [,RCOND])|Rank-revealing QR factorization with column pivoting: A(:,JPVT) = Q*R. SVAL holds estimates of the extreme singular values.|[Q,R,jpvt,rk]=rankqr([1 2 3;2 4 6;1 0 1])
//! A=[1 2 3;2 4 6;1 0 1]; [Q,R,j,rk,s]=rankqr(A); disp(rk), disp(norm(A(:,j)-Q*R)<1e-12), disp(length(s)) => 2.\n  T\n   3.
function [Q,R,JPVT,RANK,SVAL]=rankqr(A,RCOND,JP)
  if argn(2)<2 then RCOND=%eps*max(size(A)); end
  [m,n]=size(A); JPVT=1:n; first=[]; if argn(2)>2 then first=find(JP(:)'<>0); JPVT=[first setdiff(1:n,first)]; end
  Q=eye(m,m); R=A(:,JPVT); nf=length(first);
  for k=1:min(m-1,n)
    if k>nf then
      nn=sum(abs(R(k:m,k:n)).^2,1); [v,i]=max(nn); i=i+k-1; p=1:n; p([k i])=p([i k]); R=R(:,p); JPVT=JPVT(p);
    end
    x=R(k:m,k); a=norm(x); if a==0 then continue, end
    u=x; if x(1)==0 then u(1)=a; else u(1)=x(1)+a*x(1)/abs(x(1)); end, u=u/norm(u);
    R(k:m,:)=R(k:m,:)-2*u*(u'*R(k:m,:)); Q(:,k:m)=Q(:,k:m)-2*(Q(:,k:m)*u)*u'; R(k+1:m,k)=0;
  end
  RANK=0; SVAL=[0 0 0]; q=min(m,n);
  for k=1:q, s=svd(R(1:k,1:k)); if s(1)==0 | s($)/s(1)<=RCOND then SVAL(3)=s($); break, end, RANK=k; SVAL=[s(1) s($) s($)]; end
endfunction
//@ spantwo|[Xp, dima, dimb, dim] = spantwo(A, B [,tol])|Basis adapted to the ranges of A and B and to their intersection and sum.|[Xp,a,b,d]=spantwo([1 0;0 1;0 0],[0;1;1])
//! [Xp,a,b,d]=spantwo([1 0;0 1;0 0],[0 0;1 0;0 1]); disp([a b d]), W=clean(Xp*[1 0 0 0;0 1 1 0;0 0 0 1]); disp(norm(W(1,3:4))+norm(W(3,1:2))) => 2.   2.   3.\n   0.
function [Xp,dima,dimb,dim]=spantwo(A,B,tol)
  if argn(2)<3 then tol=1e-10; end
  n=size(A,1); Qa=%nl_orth(A,tol); Qb=%nl_orth(B,tol); dima=size(Qa,2); dimb=size(Qb,2);
  dim=size(%nl_orth([Qa Qb],tol),2); ni=dima+dimb-dim;
  I=zeros(n,0); if ni>0 then [U,S,V]=svd(Qa'*Qb); I=Qa*U(:,1:ni); end
  A1=%nl_compl(I,Qa,dima-ni,tol); B1=%nl_compl(I,Qb,dimb-ni,tol); X=[A1 I B1];
  if dim<n then [U,S,V]=svd(X); X=[X U(:,dim+1:n)]; end
  Xp=inv(X);
endfunction
function Q=%nl_orth(A,tol)
  if A==[] then Q=zeros(size(A,1),0); return, end
  [U,S,V]=svd(A); s=S(:); if min(size(S))>1 then s=diag(S); else s=S(1); end
  Q=U(:,1:sum(s>tol*max(1,s(1))));
endfunction
function C=%nl_compl(I,Q,k,tol)
  C=zeros(size(Q,1),0); if k<=0 then return, end
  P=Q; if size(I,2)>0 then P=Q-I*(I'*Q); end, [U,S,V]=svd(P); C=U(:,1:k);
endfunction
//@ pen2ea|[E, A] = pen2ea(Fs)|Matrices of the pencil Fs = s*E - A.|[E,A]=pen2ea([%s-1 2;0 3*%s])
//! [E,A]=pen2ea([%s-1 2;0 3*%s]); disp(E), disp(A) => 1.   0.\n   0.   3.\n   1.  -2.\n   0.   0.
function [E,A]=pen2ea(Fs)
  if type(Fs)==1 then E=zeros(Fs); A=-Fs; else E=coeff(Fs,1); A=-coeff(Fs,0); end
endfunction
//@ glever|[Bfs, Bis, chis] = glever(E, A [,s])|Inverse of a pencil by the generalized Leverrier algorithm: inv(s*E-A) = Bfs/chis - Bis.|[Bfs,Bis,chis]=glever([1 0;0 0],[2 0;0 1])
//! [Bf,Bi,c]=glever([1 0;0 0],[2 0;0 1]); x=3; disp(clean(horner(Bf,x)/horner(c,x)-horner(Bi,x)-inv(x*[1 0;0 0]-[2 0;0 1]))) => 0.   0.\n   0.   0.
//! E=[0 1;0 0]; [Bf,Bi,c]=glever(E,eye(2,2)); x=3; disp(clean(horner(Bf,x)/horner(c,x)-horner(Bi,x)-inv(x*E-eye(2,2)))) => 0.   0.\n   0.   0.
function [Bfs,Bis,chis]=glever(E,A,v)
  if argn(2)==1 then [E,A]=pen2ea(E); end
  if argn(2)<3 then v="s"; end
  s=poly(0,v); n=size(E,1); [Q,M,i1]=pencan(E,A);
  Bfs=zeros(n,n)*s; chis=1+0*s; Bis=zeros(n,n)*s;
  if i1>0 then Ar=M(1:i1,:)*A*Q(:,1:i1); [num,den]=nlev(Ar,v); chis=den; Bfs=Q(:,1:i1)*num*M(1:i1,:); end
  if i1<n then N=M(i1+1:n,:)*E*Q(:,i1+1:n); T=eye(n-i1,n-i1); for k=0:n-i1-1, Bis=Bis+(Q(:,i1+1:n)*T*M(i1+1:n,:))*s^k; T=T*N; end, end
  Bis=clean(Bis); Bfs=clean(Bfs);
endfunction
//@ nlev|[num, den] = nlev(A, z)|Numerator and denominator of inv(z*eye()-A).|[num,den]=nlev([1 2;3 4],"x")
//! [N,d]=nlev([1 2;3 4],"x"); disp(horner(N,2)/horner(d,2)-inv(2*eye(2,2)-[1 2;3 4])) => 0.   0.\n   0.   0.
function [num,den]=nlev(A,z,rmax)
  n=size(A,1); x=poly(0,z); B=eye(n,n); num=B*x^(n-1); c=1; den=x^n;
  for k=1:n, T=A*B; c=-trace(T)/k; den=den+c*x^(n-k); B=T+c*eye(n,n); if k<n then num=num+B*x^(n-k-1); end, end
endfunction
//@ pencan|[Q, M, i1] = pencan(E, A)|Canonical form of a regular pencil: M*(s*E-A)*Q = diag(s*I-Ar, s*N-I) with N nilpotent; i1 is the size of the first block.|[Q,M,i1]=pencan([1 0;0 0],[2 0;0 1])
//! F=randpencil([],[1,2],[1,2],[]); [E,A]=pen2ea(F); T=eye(5,5)+ones(5,5); [Q,M,k]=pencan(T*E,T*A); disp(k), W=M*T*E*Q; disp(norm(W(1:2,1:2)-eye(2,2))+norm(W(3:5,3:5)^2)<1e-6) => 2.\n  T
function [Q,M,i1]=pencan(E,A)
  if argn(2)==1 then [E,A]=pen2ea(E); end
  n=size(E,1); r=-1; c=0;
  for t=[0 0.31415 -1.2345 2.7182 -5.4321], x=rcond(t*E-A); if x>r then r=x; c=t; end, end
  if r<1e-14 then error("pencan: the pencil is not regular."); end
  K=inv(c*E-A); Eh=K*E; /* K*(s*E-A) = I + (s-c)*Eh */
  P=Eh^n; [U,S,V]=svd(P); s1=diag(S); if n==1 then s1=S; end
  e=spec(Eh); i1=sum(abs(e)>1e-4*max(1,max(abs(e)))/n);
  if s1(1)==0 then i1=0; end
  X1=U(:,1:i1); X2=V(:,i1+1:n); Q=[X1 X2]; Qi=inv(Q); W=Qi*Eh*Q; M=Qi*K;
  if i1>0 then M(1:i1,:)=inv(W(1:i1,1:i1))*M(1:i1,:); end
  if i1<n then M(i1+1:n,:)=inv(c*W(i1+1:n,i1+1:n)-eye(n-i1,n-i1))*M(i1+1:n,:); end
endfunction
//@ penlaur|[Si, Pi, Di, order] = penlaur(E, A)|First Laurent coefficients at infinity: inv(s*E-A) = ... + Si/s - Pi - s*Di + ...|[Si,Pi,Di,o]=penlaur([1 0;0 0],[2 0;0 1])
//! [Si,Pi,Di,o]=penlaur([1 0;0 0],[2 0;0 1]); disp(Si), disp(Pi), disp(o) => 1.   0.\n   0.   0.\n   0.   0.\n   0.   1.\n   0.
//! [Si,Pi,Di,o]=penlaur([0 1;0 0],eye(2,2)); disp(Di), disp(o) => 0.   1.\n   0.   0.\n   1.
function [Si,Pi,Di,order]=penlaur(E,A)
  if argn(2)==1 then [E,A]=pen2ea(E); end
  n=size(E,1); [Q,M,k]=pencan(E,A); q=k+1:n; Si=Q(:,1:k)*M(1:k,:); Pi=zeros(n,n); Di=Pi; order=-1;
  if k==0 then Si=zeros(n,n); end
  if k<n then
    N=M(q,:)*E*Q(:,q); Pi=Q(:,q)*M(q,:); Di=Q(:,q)*N*M(q,:); T=eye(n-k,n-k);
    for j=0:n-k-1, if norm(T)<1e-8 then break, end, order=j; T=T*N; end
  end
  Si=clean(Si); Pi=clean(Pi); Di=clean(Di);
endfunction
//@ rowshuff|[Ws, Fs1] = rowshuff(Fs [,alfa])|Shuffle a regular pencil: Ws*Fs = Fs1 = s*E1-A1 with E1 invertible. The infinite poles are moved to alfa.|[Ws,F1]=rowshuff([%s-1 0;0 1],-1)
//! F=[%s-1 0;2 1]; [W,F1]=rowshuff(F,-1); E1=pen2ea(F1); disp(rank(E1)), disp(norm(horner(W,3)*horner(F,3)-horner(F1,3))<1e-10) => 2.\n  T
function [Ws,Fs1]=rowshuff(Fs,alfa)
  if argn(2)<2 then alfa=0; end
  [E,A]=pen2ea(Fs); n=size(E,1); s=poly(0,varn(Fs)); Ws=eye(n,n)+0*s;
  for it=1:n+1
    [U,S,V]=svd(E); d=diag(S); if n==1 then d=S; end, r=sum(d>1e-9*max(1,d(1)));
    if r==n then break, end
    E=U'*E; A=U'*A; Ws=U'*Ws; q=r+1:n;
    /* rows q are constant: multiply them by (s - alfa) */
    E(q,:)=-A(q,:); A(q,:)=-alfa*A(q,:); Ws(q,:)=(s-alfa)*Ws(q,:);
  end
  if r<n then error("rowshuff: the pencil is not regular."); end
  Fs1=s*E-A;
endfunction
//@ ereduc|[E, Q, Z, stair, rk] = ereduc(X, tol)|Column echelon form E = Q*X*Z with orthogonal Q and Z, and the rank.|[E,Q,Z,st,rk]=ereduc([1 2 3;4 5 6],1d-15)
//! X=[1 2 3;4 5 6]; [E,Q,Z,st,rk]=ereduc(X,1d-15); disp(rk), disp(norm(Q*X*Z-E)+norm(E(:,1))<1e-12), disp(st) => 2.\n  T\n   2.   3.
function [E,Q,Z,stair,rk]=ereduc(X,tol)
  [m,n]=size(X); E=X; Q=eye(m,m); Z=eye(n,n); j=n; stair=zeros(1,m);
  for i=m:-1:1
    if j>0 then
      /* bring up the row with the largest part left of the staircase */
      nn=sqrt(sum(E(1:i,1:j).^2,2)); if norm(E(i,1:j))<=tol then [v,p]=max(nn); if v>tol then q=1:m; q(p)=[]; q=[q(1:i-1) p q(i:m-1)]; E=E(q,:); Q=Q(q,:); end, end
      x=E(i,1:j)'; a=norm(x);
      if a>tol then
        u=x; if x(j)>=0 then u(j)=x(j)+a; else u(j)=x(j)-a; end, u=u/norm(u);
        E(:,1:j)=E(:,1:j)-2*(E(:,1:j)*u)*u'; Z(:,1:j)=Z(:,1:j)-2*(Z(:,1:j)*u)*u'; if j>1 then E(i,1:j-1)=0; end
        stair(i)=j; j=j-1; continue
      end
      E(i,1:j)=0;
    end
    stair(i)=-min(j+1,n);
  end
  rk=n-j;
endfunction
//@ quaskro|[Q, Z, Qd, Zd, numbeps, numbeta] = quaskro(E, A [,tol])|Quasi-Kronecker form: orthogonal Q and Z that put the pencil s*E-A into block triangular form with its epsilon, infinite and remaining blocks.|[Q,Z,Qd,Zd]=quaskro([%s -1 0;0 0 %s-2])
//! F=randpencil([1],[2],[3],[]); [Q,Z,Qd,Zd,ne]=quaskro(F); disp(Qd), disp(Zd), disp(ne) => 1.   2.   1.\n   2.   2.   1.\n   0.   1.
//! F=randpencil([0 1],[1],[4 5],[1]); [Q,Z,Qd,Zd,ne]=quaskro(F); disp(Qd), disp(Zd), W=Q*horner(F,7)*Z; disp(norm(W(3:6,1:4))<1e-10) => 1.   1.   4.\n   3.   1.   3.\n  T
function [Q,Z,Qd,Zd,numbeps,numbeta]=quaskro(E,A,tol)
  if argn(2)==1 then [E,A]=pen2ea(E); tol=1e-10; elseif argn(2)==2 & type(E)==2 then tol=A; [E,A]=pen2ea(E); elseif argn(2)<3 then tol=1e-10; end
  [m,n]=size(E); [Q,Z,mu,nu]=%nl_stair(E,A,tol); r=sum(nu); c=sum(mu);
  if c>0 then
    E1=Q*E*Z; A1=Q*A*Z;
    if r>0 then [Q1,Z1,mu1,nu1]=%nl_stair(A1(1:r,1:c),E1(1:r,1:c),tol); else Q1=zeros(0,0); Z1=eye(c,c); mu1=c; nu1=0; end
    if r>0 then Q=sysdiag(Q1,eye(m-r,m-r))*Q; end, Z=Z*sysdiag(Z1,eye(n-c,n-c));
  else mu1=0; nu1=0; end
  Qd=[sum(nu1) r-sum(nu1) m-r]; Zd=[sum(mu1) c-sum(mu1) n-c];
  numbeps=mu1-nu1; if and(numbeps==0) then numbeps=[]; end
  E2=Q*E*Z; A2=Q*A*Z; numbeta=[];
  if m-r>n-c then [q,z,mu2,nu2]=%nl_stair(A2(r+1:m,c+1:n)'+0.123*E2(r+1:m,c+1:n)',E2(r+1:m,c+1:n)',tol); numbeta=mu2-nu2; end
endfunction
function [Q,Z,mu,nu]=%nl_stair(E,A,tol)
  [m,n]=size(E); Q=eye(m,m); Z=eye(n,n); r=0; c=0; mu=[]; nu=[];
  while c<n
    if r<m then [U,S,V]=svd(E(r+1:m,c+1:n)); s=diag(S); if min(m-r,n-c)==1 then s=S(1); end, rk=sum(s>tol*max(1,norm(E))); else V=eye(n-c,n-c); rk=0; end
    k=n-c-rk; if k==0 then break, end
    V=[V(:,rk+1:n-c) V(:,1:rk)]; T=sysdiag(eye(c,c),V); if c==0 then T=V; end
    E=E*T; A=A*T; Z=Z*T; mu=[mu k]; g=0;
    if r<m then
      [U,S,W]=svd(A(r+1:m,c+1:c+k)); s=diag(S); if min(m-r,k)==1 then s=S(1); end, g=sum(s>tol*max(1,norm(A)));
      T=U'; if r>0 then T=sysdiag(eye(r,r),U'); end, E=T*E; A=T*A; Q=T*Q;
    end
    nu=[nu g]; r=r+g; c=c+k;
  end
endfunction
//@ calerf|y = calerf(x, erfType)|Error function (0), complementary error function (1) or scaled complementary error function (2).|calerf(1,0)
//! disp(calerf(1,0)), disp(calerf(1,1)), disp(calerf(1,2)) => 0.8427008\n 0.1572992\n 0.4275836
function y=calerf(x,erfType)
  select erfType, case 0 then y=erf(x); case 1 then y=erfc(x); case 2 then y=erfcx(x); else error("calerf: the type must be 0, 1 or 2."); end
endfunction
function w=%nl_faddeeva(z)
  N=40; M=2*N; L=sqrt(N/sqrt(2)); k=(-M+1:M-1)'; t=L*tan(k*%pi/M/2); f=[0;exp(-t.^2).*(L^2+t.^2)];
  a=zeros(N,1); th=(-M:M-1)'*%pi/M; for j=1:N, a(j)=sum(f.*cos(j*th))/(2*M); end
  w=zeros(z); low=imag(z)<0; zz=z; zz(low)=-z(low); Z=(L+%i*zz)./(L-%i*zz); p=a(N); for j=N-1:-1:1, p=p.*Z+a(j); end
  w=2*p./(L-%i*zz).^2+(1/sqrt(%pi))./(L-%i*zz); if or(low) then w(low)=2*exp(-z(low).^2)-w(low); end
endfunction
//@ dawson|y = dawson(z)|Dawson function exp(-z^2) times the integral of exp(t^2) from 0 to z, for real or complex z.|dawson([0 0.01 1 100])
//! disp(dawson([0 0.01 1 100])) => 0.009999333   0.5380795     0.00500025
//! disp(dawson(1-%i)) => 0.9903731 + 0.6388731i
//! disp(dawson(2*%i)) => 48.160012i
function y=dawson(z)
  y=zeros(z); s=abs(z)<0.3; b=~s;
  if or(b) then
    x=z(b);
    if isreal(z) then y(b)=sqrt(%pi)/2*imag(%nl_faddeeva(x+0*%i)); else v=sqrt(%pi)/2*%i*(exp(-x.^2)-%nl_faddeeva(x)); y=complex(real(y),imag(y)); y(b)=v; end
  end
  if or(s) then x=z(s); t=x; r=x; for k=1:14, t=-2*t.*x.^2/(2*k+1); r=r+t; end, y(s)=r; end
endfunction
//@ erfi|y = erfi(z)|Imaginary error function -%i*erf(%i*z).|erfi([0.1 1])
//! disp(erfi([0.1 1])) => 0.1132152   1.6504258
//! disp(erfi(1.234)) => 2.5
function y=erfi(z)
  y=2/sqrt(%pi)*exp(z.^2).*dawson(z);
endfunction
//@ delip|r = delip(x, ck)|Elliptic integral of the first kind from 0 to x with parameter ck. It is complex for x above 1.|delip([1,2],0.5)
//! disp(delip(1,0.5)), disp(delip(0.5,0.5)) => 1.6857504\n 0.5294286
//! disp(delip(2,0.5)) => 1.6857504 + 2.1565156i
function r=delip(x,ck)
  k=abs(ck); r=zeros(x); K=0; Kp=0; kp=sqrt(1-k^2); K=%nl_ellf(1,k);
  for j=1:size(x,"*")
    t=x(j);
    if t<=1 then r(j)=%nl_ellf(t,k);
    elseif k*t<=1 then r(j)=K+%i*%nl_ellf(min(1,sqrt((t^2-1)/(t^2*kp^2))),kp);
    else r(j)=%nl_ellf(1/(k*t),k)+%i*%nl_ellf(1,kp); end
  end
endfunction
function f=%nl_ellf(s,k)
  /* Carlson RF(1-s^2, 1-k^2 s^2, 1) * s */
  if s==0 then f=0; return, end
  a=1-s^2; b=1-k^2*s^2; c=1; if a==0 & b==0 then f=%inf; return, end
  for n=1:60, l=sqrt(a*b)+sqrt(b*c)+sqrt(a*c); a=(a+l)/4; b=(b+l)/4; c=(c+l)/4; m=(a+b+c)/3; if max(abs([a b c]-m))<1e-4*m then break, end, end
  X=1-a/m; Y=1-b/m; Z=-X-Y; e2=X*Y-Z^2; e3=X*Y*Z; f=s*(1-e2/10+e3/14+e2^2/24-3*e2*e3/44)/sqrt(m);
endfunction
//@ lsq_splin|[y, d] = lsq_splin(xd, yd [,wd], x)|Least-squares cubic spline with the breakpoints x: values y and slopes d, to be evaluated with interp.|[y,d]=lsq_splin(0:10,(0:10).^2,[0 5 10])
//! [y,d]=lsq_splin(0:10,(0:10).^2,[0 5 10]); disp(clean(y)), disp(clean(d)) => 0.   25.   100.\n   0.   10.   20.
function [y,d]=lsq_splin(xd,yd,wd,x)
  if argn(2)==3 then x=wd; wd=ones(xd); end
  X=matrix(x,1,-1); n=length(X); xd=xd(:); yd=yd(:); wd=wd(:); k=find(xd>=X(1)&xd<=X(n)); xd=xd(k); yd=yd(k); wd=wd(k);
  /* basis: 1, t, t^2, t^3 and (t-x_i)_+^3, scaled to [0,1] */
  h=X(n)-X(1); t=(xd-X(1))/h; q=(X-X(1))/h; q=q(:); B=ones(t); D=zeros(q); C=ones(q);
  B=[ones(t) t t.^2 t.^3]; C=[ones(q) q q.^2 q.^3]; D=[zeros(q) ones(q) 2*q 3*q.^2];
  for i=2:n-1, u=max(t-q(i),0); v=max(q-q(i),0); B=[B u.^3]; C=[C v.^3]; D=[D 3*v.^2]; end
  w=sqrt(wd); c=lsq(B.*(w*ones(1,size(B,2))),yd.*w); y=matrix(C*c,size(x,1),size(x,2)); d=matrix(D*c/h,size(x,1),size(x,2));
endfunction
function t=%nl_knots(x,k)
  x=matrix(x,1,-1); n=length(x); m=n-k;
  if modulo(k,2)==0 then in=x(k/2+1:k/2+m); else j=(k+1)/2; in=(x(j:j+m-1)+x(j+1:j+m))/2; end
  if m<=0 then in=[]; end
  t=[x(1)*ones(1,k) in x(n)*ones(1,k)];
endfunction
function B=%nl_bspl(t,k,x,der)
  /* values (or derivative of order der) of every B-spline of order k at the points x */
  x=x(:); n=length(t)-1; B=zeros(length(x),n);
  for i=1:n, if t(i+1)>t(i) then B(:,i)=bool2s(x>=t(i)&(x<t(i+1)|(x==t($)&t(i+1)==t($)))); end, end
  for j=2:k
    N=zeros(length(x),n-j+1); dd=j>k-der;
    for i=1:n-j+1
      a=t(i+j-1)-t(i); b=t(i+j)-t(i+1);
      if dd then
        if a>0 then N(:,i)=N(:,i)+(j-1)*B(:,i)/a; end, if b>0 then N(:,i)=N(:,i)-(j-1)*B(:,i+1)/b; end
      else
        if a>0 then N(:,i)=N(:,i)+(x-t(i)).*B(:,i)/a; end, if b>0 then N(:,i)=N(:,i)+(t(i+j)-x).*B(:,i+1)/b; end
      end
    end
    B=N;
  end
endfunction
//@ splin3d/interp3d/bsplin3val|tl = splin3d(x, y, z, v [,order]); [fp, dx, dy, dz] = interp3d(xp, yp, zp, tl [,out_mode]); bsplin3val(xp, yp, zp, tl, der)|Tensor spline through values on a 3-D grid, and its values and derivatives at any point.|x=linspace(0,1,5); [X,Y,Z]=ndgrid(x,x,x); tl=splin3d(x,x,x,X.^2+Y.*Z); interp3d(0.3,0.4,0.5,tl)
//! x=linspace(0,1,5); [X,Y,Z]=ndgrid(x,x,x); tl=splin3d(x,x,x,X.^3+Y.*Z); [f,a,b,c]=interp3d(0.3,0.4,0.5,tl); disp([f a b c]) => 0.227   0.27   0.5   0.4
//! x=linspace(0,1,6); [X,Y,Z]=ndgrid(x,x,x); tl=splin3d(x,x,x,X.^2.*Y.*Z,[5 4 3]); disp(bsplin3val(0.3,0.4,0.5,tl,[1 1 1])) => 0.6
//! x=linspace(0,1,5); [X,Y,Z]=ndgrid(x,x,x); tl=splin3d(x,x,x,X+Y+Z); disp(interp3d([2 0.5],[0.5 0.5],[0.5 0.5],tl)), disp(interp3d(2,0.5,0.5,tl,"by_zero")) => 2.   1.5\n   0.
function tl=splin3d(x,y,z,v,order)
  if argn(2)<5 then order=[4 4 4]; end
  nx=length(x); ny=length(y); nz=length(z);
  if min([nx ny nz])<3 | or(order<2) | or(order>=[nx ny nz]) then error("splin3d: each order must be at least 2 and below the number of grid points."); end
  tx=%nl_knots(x,order(1)); ty=%nl_knots(y,order(2)); tz=%nl_knots(z,order(3));
  c=matrix(v(:),nx,ny*nz); c=%nl_bspl(tx,order(1),x,0)\c;
  c=matrix(permute(matrix(c,nx,ny,nz),[2 1 3]),ny,nx*nz); c=%nl_bspl(ty,order(2),y,0)\c;
  c=permute(matrix(c,ny,nx,nz),[3 2 1]); c=%nl_bspl(tz,order(3),z,0)\matrix(c,nz,nx*ny);
  tl=tlist(["splin3d","tx","ty","tz","order","bcoef","xyzminmax"],tx,ty,tz,order,permute(matrix(c,nz,nx,ny),[2 3 1]),[x(1) x(nx) y(1) y(ny) z(1) z(nz)]);
endfunction
function r=bsplin3val(xp,yp,zp,tl,der)
  if argn(2)<5 then der=[0 0 0]; end
  b=tl.xyzminmax; o=tl.order; C=tl.bcoef; s=size(C); r=zeros(xp); x=xp(:); y=yp(:); z=zp(:);
  Bx=%nl_bspl(tl.tx,o(1),x,der(1)); By=%nl_bspl(tl.ty,o(2),y,der(2)); Bz=%nl_bspl(tl.tz,o(3),z,der(3)); q=zeros(x);
  for k=1:s(3), q=q+sum((Bx*matrix(C(:,:,k),s(1),s(2))).*By,2).*Bz(:,k); end
  q(x<b(1)|x>b(2)|y<b(3)|y>b(4)|z<b(5)|z>b(6))=0; r=matrix(q,size(xp,1),size(xp,2));
endfunction
function [fp,dx,dy,dz]=interp3d(xp,yp,zp,tl,out_mode)
  if argn(2)<5 then out_mode="C0"; end
  b=tl.xyzminmax; x=xp; y=yp; z=zp; bad=x<b(1)|x>b(2)|y<b(3)|y>b(4)|z<b(5)|z>b(6);
  if out_mode=="periodic" then x=b(1)+pmodulo(x-b(1),b(2)-b(1)); y=b(3)+pmodulo(y-b(3),b(4)-b(3)); z=b(5)+pmodulo(z-b(5),b(6)-b(5));
  else x=max(b(1),min(b(2),x)); y=max(b(3),min(b(4),y)); z=max(b(5),min(b(6),z)); end
  fp=bsplin3val(x,y,z,tl,[0 0 0]); dx=[]; dy=[]; dz=[];
  if argn(1)>1 then dx=bsplin3val(x,y,z,tl,[1 0 0]); dy=bsplin3val(x,y,z,tl,[0 1 0]); dz=bsplin3val(x,y,z,tl,[0 0 1]); end
  if or(out_mode==["by_zero","by_nan"]) then v=0; if out_mode=="by_nan" then v=%nan; end, fp(bad)=v; if argn(1)>1 then dx(bad)=v; dy(bad)=v; dz(bad)=v; end, end
endfunction
