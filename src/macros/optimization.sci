//@ cat:Optimization and data II
function x=quadprog_nl(Q,p,C,b,me)
  n=size(Q,1); m=size(C,1); Aeq=[]; beq=[]; A=[]; h=[];
  if me>0 then Aeq=C(1:me,:); beq=b(1:me); end
  if m>me then A=C(me+1:m,:); h=b(me+1:m); end
  x=quadprog(Q,p(:),A,h,Aeq,beq);
endfunction
//@ list2vec|[bigv, varind] = list2vec(L)|Packs the matrices of a list in one column vector, and back with vec2list(v, varind).|list2vec(list(1,[2 3]))
function [v,ind]=list2vec(L)
  v=[]; ind=[]; for k=1:length(L), m=L(k); v=[v; matrix(m,-1,1)]; ind=[ind; size(m)]; end
endfunction
//@ fit_dat|[p, err] = fit_dat(G, p0, Z)|Least squares fit: G(p,z) is the error for one data column z of Z.|
//! function e=gd(p,z), e=z(2)-p(1)*z(1), endfunction; p=fit_dat(gd,1,[1 2 3;2 4 6]); disp(abs(p-2)<1e-4) => T
function [p,err]=fit_dat(G,p0,Z)
  p=p0(:); lam=1e-3; r=%nl_res(G,p,Z);
  for it=1:60, J=[]; for k=1:length(p), h=1e-6*(1+abs(p(k))); q=p; q(k)=q(k)+h; J=[J (%nl_res(G,q,Z)-r)/h]; end
    A=J'*J; d=-(A+lam*eye(A))\(J'*r); s=%nl_res(G,p+d,Z); if norm(s)<norm(r) then p=p+d; r=s; lam=lam/10; if norm(d)<1e-10 then break; end, else lam=lam*10; end, end
  err=sum(r.^2);
endfunction
function r=%nl_res(G,p,Z)
  r=[]; for k=1:size(Z,2), e=G(p,Z(:,k)); r=[r; e(:)]; end
endfunction
//@ linear_interpn|vp = linear_interpn(xp, x, v)|Linear interpolation on a 1-D grid, or on a 2-D grid with linear_interpn(xp,yp,x,y,v).|linear_interpn(1.5,[1 2],[10 20])
//! disp(linear_interpn(1.5,[1 2],[10 20])) => 15.
//! disp(linear_interpn(1.5,1.5,[1 2],[1 2],[0 1;1 2])) => 1.
function vp=linear_interpn(varargin)
  if length(varargin)<=4 then vp=interp1(varargin(2),varargin(3),varargin(1)); return; end
  xp=varargin(1); yp=varargin(2); x=varargin(3); y=varargin(4); v=varargin(5); vp=zeros(xp);
  for k=1:length(xp), i=max(1,min(length(x)-1,sum(x<=xp(k)))); j=max(1,min(length(y)-1,sum(y<=yp(k)))); a=(xp(k)-x(i))/(x(i+1)-x(i)); b=(yp(k)-y(j))/(y(j+1)-y(j));
    vp(k)=(1-a)*(1-b)*v(i,j)+a*(1-b)*v(i+1,j)+(1-a)*b*v(i,j+1)+a*b*v(i+1,j+1); end
endfunction
//@ ellipk/findm|ellipk(m)|Complete elliptic integral of the first kind with parameter m; findm(x) inverts the ratio K(1-m)/K(m).|ellipk(0)
//! disp(ellipk(0)) => 1.5707963
//! disp(findm(1)) => 0.5
function K=ellipk(m)
  K=zeros(m); for k=1:length(m), a=1; b=sqrt(1-m(k)); while abs(a-b)>1e-15*a, c=(a+b)/2; b=sqrt(a*b); a=c; if abs(a-b)<4*%eps*a then break; end, end, K(k)=%pi/(2*a); end
endfunction
function m=findm(x)
  a=1e-14; b=1-1e-14; for k=1:80, m=(a+b)/2; if ellipk(1-m)/ellipk(m)>x then a=m; else b=m; end, end
endfunction
//@ intl|intl(a, b, z0, r, f)|Integral of f along the arc z0+r*exp(%i*t), a<=t<=b, and along the straight line from a to b (intc(a,b,f)).|function y=fz(z),y=1/z,endfunction; intl(0,2*%pi,0,1,fz)
//! function y=fz(z), y=1/z, endfunction; disp(abs(intl(0,2*%pi,0,1,fz)-2*%i*%pi)<1e-8) => T
function s=intl(a,b,z0,r,f)
  n=400; h=(b-a)/n; s=0; for k=0:n, t=a+k*h; w=2+2*modulo(k,2); if k==0|k==n then w=1; end, s=s+w*f(z0+r*exp(%i*t))*%i*r*exp(%i*t); end, s=s*h/3;
endfunction
