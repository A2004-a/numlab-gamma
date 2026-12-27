//@ cat:Polynomials II
//@ cmndred|[N, D] = cmndred(num, den)|Common denominator form of a row or column of fractions num./den.|[N,D]=cmndred([1 1],[%s %s+1])
//! [N,D]=cmndred([1 1],[%s %s+1]); disp(horner(N(1,1)/D,2)) => 0.5
function [N,D]=cmndred(num,den)
  n=size(num,"*"); D=den(1); for k=2:n, D=D*numer(simp(den(k)/gcd([D den(k)]))); end
  N=num; for k=1:n, N(k)=numer(simp(num(k)*(D/den(k)))); end
endfunction
//@ residu|residu(P, Q1, Q2)|Sum of the residues of P/(Q1*Q2) at the roots of Q1 (simple roots).|residu(1,%s-1,%s-3)
//! disp(residu(%s^0,%s-1,%s-3)) => -0.5
//! s=%s; H=[s/(s+1)^2,1/(s+2)]; N=H.num; D=H.den; w=residu(N.*horner(N,-s),D,horner(D,-s)); disp(sum(w)) => 0.5
//! s=%s; p=(s-1)*(s+1)*(s+2)*(s+10); a=(s-5)*(s-1)*(s*s)*((s+1/2)^2); b=(s-3)*(s+2/5)*(s+3); disp(abs(residu(p,a,b)+531863/4410)<1e-6) => T
function v=residu(P,Q1,Q2)
  if size(P,"*")>1 then v=zeros(size(P,1),size(P,2)); for k=1:size(P,"*"), v(k)=residu(P(k),Q1(k),Q2(k)); end, return, end
  if type(P)==1 then P=P*Q1^0; end, if type(Q2)==1 then Q2=Q2*Q1^0; end, n=degree(Q1); if n==0 then v=0; return, end
  // P/(Q1*Q2) = U/Q2 + V/Q1 with Q2*V = P modulo Q1; the sum of the residues at the roots of Q1 is the ratio of the leading terms of V and Q1
  c=coeff(Q1); T=zeros(n,n); m=n; q=pmodulo(Q2,Q1); for j=0:n-1, r=coeff(pmodulo(q*varn(%s,varn(Q1))^j,Q1)); T(1:length(r),j+1)=r(:); end
  r=coeff(pmodulo(P,Q1)); y=zeros(n,1); y(1:length(r))=r(:); v=T\y; v=v(n)/c(n+1);
endfunction
//@ diophant|[x, err] = diophant([p1 p2], b)|Polynomials x with p1*x(1)+p2*x(2)=b.|[x,e]=diophant([%s %s+1],1)
//! x=diophant([%s %s+1],1); disp(horner(%s*x(1)+(%s+1)*x(2),7)) => 1.
function [x,err]=diophant(p,b)
  [g,u,v]=bezout(p(1),p(2)); [r,q]=pdiv(b,g); err=norm(coeff(r)); x=[u*q; v*q];
endfunction
//@ pol2str|pol2str(p)|Text form of a polynomial.|pol2str(1+%s^2)
//! disp(pol2str(1+2*%s)) => 1+2*s
function s=pol2str(p)
  s=string(p);
endfunction
//@ polfact|polfact(p)|Factors of a real polynomial, the leading coefficient first.|polfact(2*(%s-1)*(%s^2+1))
//! F=polfact(2*(%s-1)*(%s^2+1)); disp(F(1)) => 2
function f=polfact(p)
  c=coeff(p); L=factors(p/c($)); f=c($)*%s^0; for k=1:length(L), f=[f L(k)]; end
endfunction
//@ pol2des|[N, B, C] = pol2des(P)|Descriptor form of a scalar polynomial: P = C*inv(%s*N-eye)*B.|[N,B,C]=pol2des(1+%s)
//! [N,B,C]=pol2des(1+%s+3*%s^2); disp(abs(C*inv(2*N-eye(N))*B-15)<1e-10) => T
function [N,B,C]=pol2des(P)
  c=coeff(P); n=length(c); N=diag(ones(1,n-1),1); if n==1 then N=0; end
  B=zeros(n,1); B(n)=1; C=-c($:-1:1); C=zeros(1,n); for k=1:n, C(n-k+1)=-c(k); end
endfunction
//@ systmat|systmat(sys)|System matrix [-%s*eye+A B; C D] of a state-space system.|systmat(tf2ss(1/(%s+1)))
//! M=systmat(syslin("c",-1,1,1,0)); disp(horner(det(M),3)) => -1.
function M=systmat(S)
  A=S.A; n=size(A,1); M=[A-%s*eye(n,n) S.B; S.C S.D];
endfunction
//@ hrmt|[g, U] = hrmt(v)|Greatest common divisor of a row of polynomials, by Euclid's algorithm.|hrmt([%s*(%s+1) %s])
//! disp(hrmt([%s*(%s+1) %s])) => s
function [g,U]=hrmt(v)
  g=gcd(v); U=[];
endfunction
