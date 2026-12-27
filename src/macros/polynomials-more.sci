//@ cat:Polynomial matrices
//@ inv_coeff|P = inv_coeff(C [,d [,varname]])|Polynomial matrix from its coefficient matrix [C0 C1 ... Cd].|inv_coeff([1 2 3 4;5 6 7 8],1)
//! A=[1 2 3 4;5 6 7 8]; P=inv_coeff(A,1); disp(P), disp(norm(coeff(P)-A)) => 1 + 3x   2 + 4x\n 5 + 7x   6 + 8x\n 0.
function P=inv_coeff(C,d,varname)
  [r,c]=size(C); if argn(2)<2 then d=c/r-1; end, if argn(2)<3 then varname="x"; end
  w=c/(d+1); if w<>int(w) then error("inv_coeff: the degree is not compatible with the size of the matrix"); end
  x=poly(0,varname); P=C(:,1:w)+0*x; for k=1:d, P=P+C(:,k*w+1:(k+1)*w)*x^k; end
endfunction
//@ coffg|[tC, d] = coffg(M)|Transposed cofactor matrix and determinant: inv(M) = tC/d.|[a,d]=coffg([%s 1;1 %s])
//! a=[%s,%s^2+1;%s,%s^2-1]; [t,d]=coffg(a); disp(d), disp(norm(horner(t,3)/horner(d,3)-inv(horner(a,3)))<1e-12) => -2s\n T
//! [t,d]=coffg([1 2;3 4]); disp(t), disp(d) => 4.  -2.\n  -3.   1.\n -2.
function [tC,d]=coffg(M)
  [n,m]=size(M); if n<>m then error("coffg: Wrong size for input argument #1: A square matrix expected."); end
  d=det(M); if n==1 then tC=1; return; end
  tC=0*M; for i=1:n, for j=1:n, a=1:n; a(i)=[]; b=1:n; b(j)=[]; tC(j,i)=(-1)^(i+j)*det(M(a,b)); end, end
endfunction
//@ lcmdiag|[N, D] = lcmdiag(H [,"row"|"col"])|Factorization of a rational matrix with a diagonal of least common denominators: H=N*D^-1 ("col") or D^-1*N ("row").|[N,D]=lcmdiag([1/%s 1;2 1/(%s+1)])
//! s=%s; H=[1/s,(s+2)/s/(s+1)^2;1/(s^2*(s+2)),2/(s+2)]; [N,D]=lcmdiag(H); disp(norm(horner(N,2)*inv(horner(D,2))-horner(H,2))<1e-12), [N,D]=lcmdiag(H,"row"); disp(norm(inv(horner(D,2))*horner(N,2)-horner(H,2))<1e-12) => T\n T
function [N,D]=lcmdiag(H,flag)
  if argn(2)<2 then flag="col"; end
  if part(flag,1)=="r" then [N,D]=lcmdiag(H.'); N=N.'; return; end
  [r,c]=size(H); x=poly(0,varn(H)); D=[]; N=[];
  for j=1:c, d=1+0*x; for i=1:r, d=lcm([d denom(H(i,j))]); end, D=[D d]; w=[]; for i=1:r, [q,k]=pdiv(d,denom(H(i,j))); w=[w;numer(H(i,j))*k]; end, N=[N w]; end, D=diag(D);
endfunction
// column operations with polynomials: A*U is triangular, the zero columns come first
function [A,U,rk]=%nl_coltri(A)
  [m,n]=size(A); v=varn(A); x=poly(0,v); A=A+0*x; U=eye(n,n)+0*x; c=n; t=1e-10*max(abs(coeff(A)));
  for i=m:-1:1
    if c<1 then break; end
    while %t
      k=0; g=%inf; nz=0; for j=1:c, p=coeff(A(i,j)); if max(abs(p))>t then nz=nz+1; d=max(find(abs(p)>t)); if d<g then g=d; k=j; end, end, end
      if nz==0 then break; end
      if k<>c then w=A(:,k); A(:,k)=A(:,c); A(:,c)=w; w=U(:,k); U(:,k)=U(:,c); U(:,c)=w; end
      if nz==1 then break; end
      for j=1:c-1, p=A(i,j); if max(abs(coeff(p)))>t then [r,q]=pdiv(p,A(i,c)); A(:,j)=A(:,j)-q*A(:,c); U(:,j)=U(:,j)-q*U(:,c); A(i,j)=clean(A(i,j),t); end, end
    end
    if nz>0 then c=c-1; end
  end
  rk=n-c; A=clean(A,t);
endfunction
//@ htrianr|[Ar, U, rk] = htrianr(A)|Triangularization of a polynomial matrix by a unimodular matrix: Ar = A*U; rk is the normal rank.|[Ar,U,rk]=htrianr([1 %s;%s %s^2])
//! x=poly(0,"x"); M=[x;x^2;2+x^3]*[1,x-2,x^4]; [Mu,U,rk]=htrianr(M); disp(rk), disp(degree(det(U))), disp(max(abs(coeff(M*U-Mu)))<1e-9), disp(max(abs(coeff(M*U(:,1:2))))<1e-9) => 1.\n 0.\n T\n T
function [Ar,U,rk]=htrianr(A)
  [Ar,U,rk]=%nl_coltri(A);
endfunction
//@ hermit|[Ar, U] = hermit(A)|Hermite form Ar = A*U with a unimodular matrix U.|[Ar,U]=hermit([1 %s;%s 1])
//! s=%s; p=[s,s*(s+1)^2,2*s^2+s^3]; [Ar,U]=hermit(p'*p); disp(max(abs(coeff(p'*p*U-Ar)))<1e-9), disp(abs(abs(horner(det(U),2))-1)<1e-9), disp(Ar(1,3)) => T\n T\n 2\n s
function [Ar,U]=hermit(A)
  [Ar,U,rk]=%nl_coltri(A); [m,n]=size(Ar); x=poly(0,varn(Ar)); r=m;
  for j=n:-1:n-rk+1
    while max(abs(coeff(Ar(r,j))))==0 & r>1, r=r-1; end
    c=coeff(Ar(r,j)); k=1; c=c($); if c<>0 then k=1/c; end, if j>n-rk+1 | rk==n | %t then Ar(:,j)=Ar(:,j)*k; U(:,j)=U(:,j)*k; if n>rk then U(:,1)=U(:,1)/k; end, end
    for l=j+1:n, [q0,q]=pdiv(Ar(r,l),Ar(r,j)); Ar(:,l)=Ar(:,l)-q*Ar(:,j); U(:,l)=U(:,l)-q*U(:,j); end
    r=max(r-1,1);
  end
  Ar=clean(Ar);
endfunction
//@ colcompr/rowcompr|[Y, rk, Ac] = colcompr(A), [X, rk, Ac] = rowcompr(A)|Column or row compression of a polynomial matrix by a unimodular matrix: Ac = A*Y or Ac = X*A.|[Y,rk,Ac]=colcompr([%s;1]*[1 %s])
//! s=%s; p=[s;s*(s+1)^2;2*s^2+s^3]; [Y,rk,ac]=colcompr(p*p'); disp(rk), disp(max(abs(coeff(ac(:,1:2))))) => 1.\n 0.
//! s=%s; p=[s;s*(s+1)^2;2*s^2+s^3]; [X,rk,ac]=rowcompr(p*p'); disp(rk), disp(max(abs(coeff(X*p*p'-ac)))<1e-9), disp(degree(det(X))) => 1.\n T\n 0.
function [Y,rk,ac]=colcompr(A)
  [ac,Y,rk]=%nl_coltri(A);
endfunction
function [X,rk,ac]=rowcompr(A)
  [ac,X,rk]=%nl_coltri(A.'); ac=ac.'; X=X.'; n=size(X,1); X=X(n:-1:1,:); ac=ac(n:-1:1,:);
endfunction
//@ sfact|F = sfact(P)|Discrete spectral factorization: P(z) = F(z)*F(1/z)'*z^n for a palindromic polynomial or matrix that is positive on the unit circle.|sfact((%z-1/2)*(2-%z))
//! z=%z; p=(z-1/2)*(2-z); w=sfact(p); disp(max(abs(coeff(w*gtild(w,"d")-p)))<1e-10), disp(abs(abs(roots(w))-2)<1e-9) => T\n T
//! z=%z; F1=[z-1/2,z+1/2,z^2+2;1,z,-z;z^3+2*z,z,1/2-z]; P=F1*gtild(F1,"d"); F=sfact(P); disp(max(abs(coeff(P-F*gtild(F,"d"))))<1e-6), disp(min(abs(roots(det(F))))>1-1e-6) => T\n T
function F=sfact(P)
  n=max(degree(P))/2; [r,c]=size(P); if r<>c then error("sfact: A square matrix expected."); end, v=varn(P);
  if n<>int(n) then error("sfact: the degree must be even"); end
  // block Toeplitz Cholesky factorization (Bauer) solved by a Riccati iteration with quadratic convergence
  C=list(); for k=0:n, C(k+1)=coeff(P,n+k); end, if n==0 then F=chol(C(1))'+0*poly(0,v); return; end
  N=n*r; A=zeros(N,N); if n>1 then A(1:N-r,r+1:N)=eye(N-r,N-r); end, H=[eye(r,r) zeros(r,N-r)]; G=[]; for k=1:n, G=[G;C(k+1)]; end
  R0=C(1); Ri=inv(R0); Ak=(A-G*Ri*H)'; Gk=-H'*Ri*H; Hk=-G*Ri*G';  Gk=H'*Ri*H; Hk=G*Ri*G'; X=Hk; Q=Hk;
  // X = A*X*A' + (G-A*X*H')*inv(R0-H*X*H')*(G-A*X*H')'
  X=zeros(N,N); a=(A-G*Ri*H)'; g=-H'*Ri*H; h=G*Ri*G'; I=eye(N,N);
  for it=1:60, W=inv(I+g*h); a1=a*W*a; g1=g+a*W*g*a'; h1=h+a'*h*W*a; e=norm(h1-h,1); a=a1; g=(g1+g1')/2; h=(h1+h1')/2; if e<1e-15*(1+norm(h,1)) then break; end, end
  X=h; R=R0-H*X*H'; L=chol((R+R')/2)'; K=(G-A*X*H')*inv(L)';
  // causal factor L + K1*z^-1 + ... ; F(z) = z^0*L + ... reversed so that its roots are outside the unit circle
  z=poly(0,v); F=L+0*z; for k=1:n, F=F+K((k-1)*r+1:k*r,:)*z^k; end
endfunction
//@ cont_frm|sl = cont_frm(NUM, den)|Controllable state-space form of the transfer NUM/den.|cont_frm([1+%s,%s],%s^2-5*%s+1)
//! s=%s; NUM=[1+s;s]; den=s^2-5*s+1; sl=cont_frm(NUM,den); disp(sl.B'), disp(norm(horner(sl,2)-horner(NUM,2)/horner(den,2))<1e-12) => 0.   1.\n T
//! s=%s; NUM=[1+s,s]; den=s^2-5*s+1; sl=cont_frm(NUM,den); disp(norm(horner(sl,2)-horner(NUM,2)/horner(den,2))<1e-12) => T
function sl=cont_frm(NUM,den)
  [p,m]=size(NUM); if m>1 then
    if p==1 then sl=cont_frm(NUM.',den)'; else sl=[]; for j=1:m, sl=[sl cont_frm(NUM(:,j),den)]; end, end, return; end
  a=coeff(den); n=size(a,"*")-1; a=a/a(n+1); g=coeff(den,n); C=zeros(p,n); D=zeros(p,1); for i=1:p, b=coeff(NUM(i))/g; b=[b zeros(1,n+1-size(b,"*"))]; if size(b,"*")>n+1 then error("cont_frm: the transfer must be proper"); end, D(i)=b(n+1); C(i,:)=b(1:n)-D(i)*a(1:n); end
  A=[zeros(n-1,1) eye(n-1,n-1);-a(1:n)]; sl=syslin("c",A,[zeros(n-1,1);1],C,D);
endfunction
//@ zpk2ss|S = zpk2ss(sys)|State-space form of a zero-pole-gain system.|zpk2ss(zpk([2;1],[0;-3-%i;-3+%i],2.5))
//! S=zpk2ss(zpk([2;1],[0;-3-%i;-3+%i],2.5)); disp(typeof(S)), disp(abs(horner(S,3)-2.5*2/(3*37))<1e-12) => "state-space"\n T
function S=zpk2ss(sys)
  S=tf2ss(sys);
endfunction
//@ sm2ss/sm2des|Sl = sm2ss(Sm), Des = sm2des(Sm)|Linear or descriptor system list("des",A,B,C,D,E) from a system matrix pencil.|sm2ss(systmat(syslin("c",-1,1,1,0)))
//! S=syslin("c",[0 1;2 3],[1;0],[1 1],5); T=sm2ss(systmat(S)); disp(norm(T.A-S.A)+norm(T.B-S.B)+norm(T.C-S.C)+norm(T.D-S.D)) => 0.
//! s=%s; D=sm2des([1-2*s 1;1 0]); disp(D(6)) => 2.
function Des=sm2des(Sm)
  [p,m]=size(Sm); K=coeff(Sm); if size(K,2)>m then E=-K(:,m+1:2*m); K=K(:,1:m); else E=zeros(p,m); end
  n=max([rank(E) 0 max(find(sum(abs(E),"r")>0)) max(find(sum(abs(E),"c")'>0))]); a=1:n; r=n+1:p; c=n+1:m; Des=list("des",K(a,a),K(a,c),K(r,a),K(r,c),E(a,a));
endfunction
function Sl=sm2ss(Sm)
  d=sm2des(Sm); g=1; if size(d(6),1)>0 then g=d(6)(1,1); end, E=inv(d(6)); Sl=syslin("c",E*d(2),E*d(3),d(4)*sign(g),d(5));
endfunction
// descriptor form (s*E-A) of the polynomial part D0+D1*s+...+Dk*s^k
//@ tf2des/ss2des|S = tf2des(G [,"withD"]), S = ss2des(Sl [,"withD"])|Descriptor form list("des",A,B,C,D,E) of a transfer matrix, proper or not, or of a system; D is zero unless "withD" is given.|S=tf2des([1/(%s-1) %s])
//! s=%s; G=[1/(s-1),s;1,2/s^3]; S1=tf2des(G); T=horner(des2tf(S1),2); disp(norm(T-horner(G,2))<1e-9), S2=tf2des(G,"withD"); disp(norm(horner(des2tf(S2),2)-horner(G,2))<1e-9), disp(S2(5)) => T\n T\n 0.   0.\n   1.   0.
//! D=ss2des(syslin("c",-1,1,1,3)); disp(D(5)), disp(abs(horner(des2tf(D),1)-3.5)<1e-10) => 0.\n T
function S=tf2des(G,flag)
  if argn(2)<2 then flag=""; end
  if typeof(G)=="state-space" then S=ss2des(G,flag); return; end
  [p,m]=size(G); x=poly(0,varn(G)); P=zeros(p,m)+0*x; H=G; for i=1:p, for j=1:m, [r,q]=pdiv(numer(G(i,j)),denom(G(i,j))); P(i,j)=q; H(i,j)=r/denom(G(i,j)); end, end
  S=%nl_des(minss(tf2ss(H)),P,flag=="withD");
endfunction
function S=ss2des(Sl,flag)
  if argn(2)<2 then flag=""; end, D=Sl.D; T=Sl; T.D=0*D; S=%nl_des(T,D+0*poly(0,"s"),flag=="withD");
endfunction
function S=%nl_des(Sp,P,wd)
  [A,B,C]=abcd(Sp); [p,m]=size(P); k=max(degree(P)); Dk=coeff(P); D=zeros(p,m); if wd then D=Dk(:,1:m); Dk(:,1:m)=0; end
  n=size(A,1); E=eye(n,n);
  if max(abs(Dk))>0 then q=(k+1)*m; N=zeros(q,q); if k>0 then N(1:k*m,m+1:q)=eye(k*m,k*m); end, Cn=[]; for i=k:-1:0, Cn=[Cn -Dk(:,i*m+1:(i+1)*m)]; end
    A=blockdiag(A,eye(q,q)); E=blockdiag(E,N); B=[B;zeros(k*m,m);eye(m,m)]; C=[C Cn]; end
  S=list("des",A,B,C,D,E);
endfunction
//@ des2ss|Sl = des2ss(Des) or des2ss(A, B, C, D, E [,tol])|State-space form of a proper descriptor system E*x' = A*x+B*u, y = C*x+D*u.|des2ss(-1,1,1,0,2)
//! S=des2ss(-1,1,1,0,2); disp([S.A S.B]) => -0.5   0.5
//! S=des2ss([1 2;3 4],[1;2],[1 1],5,[1 0;0 0]); disp(abs(horner(S,2)-(5+[1 1]*inv(2*[1 0;0 0]-[1 2;3 4])*[1;2]))<1e-10), disp(size(S.A,1)) => T\n 1.
function Sl=des2ss(A,B,C,D,E,tol)
  if type(A)==15 then d=A; A=d(2); B=d(3); C=d(4); D=d(5); E=d(6); end
  n=size(A,1); if rcond(E)>1e-12 then Sl=syslin("c",inv(E)*A,inv(E)*B,C,D); return; end
  a=0.7315; for k=1:9, M=a*E-A; if rcond(M)>1e-10 then break; end, a=a*1.37+0.21; end, if rcond(M)<=1e-14 then error("des2ss: the pencil s*E-A is not regular"); end
  // (s*E-A)^-1 = (I+(s-a)*T)^-1*M^-1 with T = M^-1*E: its zero eigenvalues are the poles at infinity
  T=inv(M)*E; P=T; for k=1:n, P=P*T; end, [U,s,V]=svd(P); r=sum(svd(P)>1e-10*max([svd(P);1e-300])); if norm(P)<1e-13 then r=0; end
  W=[U(:,1:r) V(:,r+1:n)]; Wi=inv(W); Tt=Wi*T*W; b=Wi*inv(M)*B; c=C*W; i=1:r; j=r+1:n; N=Tt(j,j); w=c(:,j)*N; for k=1:n-r, if norm(w*b(j,:))>1e-8*(1+norm(C)*norm(B)) then error("des2ss: the system is not proper; use des2tf"); end, w=w*N; end
  F=inv(Tt(i,i)); Sl=syslin("c",a*eye(r,r)-F,F*b(i,:),c(:,i),D+c(:,j)*b(j,:));
endfunction
//@ ssprint|ssprint(sl [,out])|Prints a state-space system as equations.|ssprint(syslin("c",[1 1;0 1],[0 1;1 0],[1 1],[3 2]))
//! ssprint(syslin("c",[1 1;0 1],[0 1;1 0],[1 1],[3 2])) => x =| 1  1 |x + | 0  1 |u
function ssprint(sl,out)
  [A,B,C,D]=abcd(sl); d=sl.dt; if type(d)==10 & d=="c" then l="."; else l="+"; end
  mprintf("%s\n",l); %nl_eqn("x =",A,"x +",B,"u"); mprintf("\n"); %nl_eqn("y =",C,"x +",D,"u");
endfunction
function %nl_eqn(a,A,b,B,c)
  n=max(size(A,1),size(B,1)); f=string(A); g=string(B); w1=max(length(f)); w2=max(length(g)); m=int((n+1)/2);
  for i=1:n, s=""; for j=1:size(A,2), s=s+part(f(i,j),1:w1); if j<size(A,2) then s=s+"  "; end, end, t=""; for j=1:size(B,2), t=t+part(g(i,j),1:w2); if j<size(B,2) then t=t+"  "; end, end
    if i==m then mprintf("%s| %s |%s | %s |%s\n",a,s,b,t,c); else mprintf("   | %s |   %s| %s |\n",s," ",t); end, end
endfunction
//@ lsslist|sl = lsslist(A, B, C, D, X0, dt)|State-space system from its matrices without checks.|lsslist(-1,1,1,0,0,"c")
//! S=lsslist(-1,1,1,0,0,"c"); disp(typeof(S)) => "state-space"
function sl=lsslist(A,B,C,D,X0,dt)
  n=argn(2); if n<1 then A=[]; end, if n<2 then B=[]; end, if n<3 then C=[]; end, if n<4 then D=zeros(size(C,1),size(B,2)); end, if n<5 then X0=zeros(size(A,1),1); end, if n<6 then dt="c"; end, sl=syslin(dt,A,B,C,D,X0);
endfunction
//@ colregul/rowregul|[Stmp, Ws] = colregul(Sl, alfa, beta), rowregul(Sl, alfa, beta)|Filter Ws such that Stmp = Sl*Ws (colregul) or Ws*Sl (rowregul) is proper with a full-rank D matrix: poles and zeros at infinity move to alfa and beta.|[S,W]=colregul(syslin("c",-1,1,1,0),-1,-2)
//! s=%s; w=[1/s,0;s/(s^3+2),2/s]; [S,W]=rowregul(tf2ss(w),-1,-2); disp(rank(S.D)), disp(norm(horner(S,1.7)-horner(W,1.7)*horner(w,1.7))<1e-8) => 2.\n T
//! [S,W]=colregul([%s 0;0 1/%s^2],-1,-2); disp(rank(S.D)), disp(norm(horner(S,1.7)-[1.7 0;0 1/1.7^2]*horner(W,1.7))<1e-8) => 2.\n T
function [Stmp,Ws]=colregul(Sl,alfa,beta)
  s=%s; m=size(Sl,2); Ws=eye(m,m)+0*s;
  if typeof(Sl)<>"state-space" then k=0; for i=1:size(Sl,1), for j=1:m, k=max(k,degree(numer(Sl(i,j)))-degree(denom(Sl(i,j)))); end, end, if k>0 then Sl=Sl/(s-alfa)^k; Ws=Ws/(s-alfa)^k; end, Sl=minss(tf2ss(Sl)); end
  for it=1:200
    [A,B,C,D]=abcd(Sl); r=rank(D); if r==m then break; end, if it==200 then error("colregul: the system is not left invertible"); end
    [U,q,V]=svd(D); c=r+1:m; n=size(A,1); B=B*V; D=D*V; Ws=Ws*V; Ws(:,c)=Ws(:,c)*(s-beta);
    // (s-beta)*C*(sI-A)^-1*b = C*b + C*(sI-A)^-1*(A-beta*I)*b
    D(:,c)=C*B(:,c); B(:,c)=(A-beta*eye(n,n))*B(:,c); Sl=syslin(Sl.dt,A,B,C,D);
  end
  Stmp=Sl;
endfunction
function [Stmp,Ws]=rowregul(Sl,alfa,beta)
  if typeof(Sl)<>"state-space" then Sl=Sl.'; else Sl=Sl'; end, [S,W]=colregul(Sl,alfa,beta); Stmp=S'; Ws=W.';
endfunction
//@ bloc2ss|sl = bloc2ss(blocd)|State-space system of a block diagram given as list("blocd", list("transfer",...), list("link",...), ...).|S1=1/(%s+1); sl=bloc2ss(list("blocd",list("transfer","S1"),list("link","U",[-1],[2,1]),list("link","Y",[2,1],[-1])))
//! s=%s; S1=1/(s+1); S2=1/s; d=list("blocd",list("transfer","S1"),list("transfer","S2"),list("transfer",["1","1"]),list("link","U1",[-1],[4,1]),list("link"," ",[4,1],[2,1]),list("link"," ",[2,1],[3,1]),list("link","Y",[3,1],[-1],[4,2])); g=ss2tf(bloc2ss(d)); disp(clean(denom(g))) => 2\n -1 + s + s
function sl=bloc2ss(blocd)
  n=length(blocd); ni=zeros(n,1); no=zeros(n,1); S=[]; dt="c"; first=%t; u=0; y=0;
  for k=2:n, b=blocd(k); if b(1)=="transfer" then g=b(2); if type(g)==10 then g=evstr(g); end, if type(g)<>1 then g=%nl_ss(g); dt=g.dt; end
      ni(k)=u; no(k)=y; [p,m]=size(g); u=u+m; y=y+p; if first then S=g; first=%f; else S=sysdiag(S,g); end, end, end
  F=zeros(u,y); G=[]; H=[]; for k=2:n, b=blocd(k); if b(1)=="link" then a=b(3);
      for j=4:length(b), t=b(j); if a(1)<0 & t(1)<0 then error("bloc2ss: a link from an input to an output needs a block"); end
        if a(1)<0 then G(ni(t(1))+t(2),-a(1))=1; elseif t(1)<0 then H(-t(1),no(a(1))+a(2))=1; else F(ni(t(1))+t(2),no(a(1))+a(2))=1; end, end, end, end
  g=zeros(u,size(G,2)); g(1:size(G,1),:)=G; h=zeros(size(H,1),y); h(:,1:size(H,2))=H; S=%nl_ss(S); sl=minss(h*(S/.(-F))*g);
endfunction
//@ trfmod|h = trfmod(h [,"p"|"f"])|Shows the gain and the pole-zero factors of a transfer function ("f": with natural frequency and damping).|trfmod(syslin("c",(%s+2)/(%s^2+%s+4)))
//! trfmod(syslin("c",(%s+2)/(%s^2+%s+4)),"f") => 2.   0.25
function hm=trfmod(h,job)
  if argn(2)<2 then job="p"; end, hm=h; if typeof(h)=="state-space" then h=ss2tf(h); end
  t=list(numer(h),denom(h)); w=["Zeros","Poles"]; g=coeff(t(1)); d=coeff(t(2)); mprintf("Gain : %s\n",string(g($)/d($)));
  for k=1:2, mprintf("%s :\n",w(k)); r=roots(t(k)); for i=1:size(r,"*"), if abs(imag(r(i)))<1e-9*(1+abs(r(i))) then if job=="f" then mprintf("  %s\n",string(real(r(i)))); else mprintf("  %s\n",string(-real(r(i)))+" + s"); end
      elseif imag(r(i))>0 then a=abs(r(i)); if job=="f" then mprintf("  %s   %s\n",string(a)+".",string(-real(r(i))/a)); else mprintf("  %s\n",string(a^2)+" + "+string(-2*real(r(i)))+"*s + s^2"); end, end, end, end
endfunction
