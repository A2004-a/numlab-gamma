//@ cat:Signal III
//@ dft|dft(x, flag)|Discrete Fourier transform from its definition: flag -1 direct, 1 inverse without the 1/n factor.|dft([1 2 3 4],-1)
//! disp(norm(dft([1 2 3 4],-1)(:)-fft([1 2 3 4])(:))<1e-10) => T
function y=dft(x,flag)
  n=length(x); k=(0:n-1)'; y=exp(flag*2*%i*%pi*(k*k')/n)*matrix(x,-1,1);
endfunction
//@ mfft|mfft(x, flag, dims)|Transform of a matrix given with its dimensions.|mfft(1:4,-1,[2 2])
//! disp(real(mfft(1:4,-1,[2 2]))) => 10.
function y=mfft(x,flag,dims)
  y=fft(matrix(x,dims(1),dims(2)),flag);
endfunction
//@ levin|[la, sig] = levin(n, cov)|Levinson recursion: predictor coefficients of order n (last column) and error variances from the autocorrelation cov.|levin(1,[1;0.5])
//! disp(levin(1,[1;0.5])) => -0.5
//! [la,s]=levin(2,[1;0.5;0.25;0.125]); disp(la(1)), disp(la(2)), disp(s(2)) => -0.5 + z\n 2\n -0.5z + z\n 0.75
//! A=[0.5 0.1;0 0.3]; P=lyap(A',-eye(2,2),"d"); P=matrix(inv(eye(4,4)-A.*.A)*matrix(eye(2,2),4,1),2,2); [la,s]=levin(1,[P;A*P;A*A*P]); disp(norm(coeff(la(1),0)+A)<1e-10), disp(norm(s(1)-eye(2,2))<1e-10) => T\n T
function [la,sig]=levin(n,cov)
  // la(k) = I*z^k - A1*z^(k-1) - ... - Ak, sig(k) = residual covariance
  d=size(cov,2); if d>size(cov,1) then cov=cov.'; d=size(cov,2); end
  if n>size(cov,1)/d-1 then error("levin: not enough covariances for this order"); end
  la=list(); sig=list(); for k=1:n, A=%nl_yw(k,0,cov,d); la(k)=%nl_ywp(A,k,d); S=cov(1:d,:); for q=1:k, S=S-A(:,(q-1)*d+1:q*d)*cov(q*d+1:(q+1)*d,:)'; end, sig(k)=S; end
endfunction
//@ cepstrum|cepstrum(w, mag)|Minimum phase response whose magnitude is mag on the full circle.|
//! m=[1 2 3 2]; disp(norm(abs(cepstrum([],m))-m)<1e-8) => T
function y=cepstrum(w,mag)
  m=matrix(mag,1,-1); n=length(m); c=real(ifft(log(m))); h=zeros(1,n); h(1)=c(1); k=int(n/2); for q=2:n, if q-1<n/2 then h(q)=2*c(q); elseif q-1==n/2 then h(q)=c(q); end, end, y=exp(fft(h));
endfunction
//@ mese|[sm, fr] = mese(x)|Maximum entropy spectral estimate.|mese(sin(1:64))
//! x=sin(2*%pi*0.2*(1:200)); [s,f]=mese(x,20); [m,k]=max(s); disp(abs(f(k)-0.2)<0.02) => T
function [sm,fr]=mese(x,p)
  if argn(2)<2 then p=min(20,length(x)-1); end
  n=length(x); x=matrix(x,1,-1); r=zeros(p+1,1); for k=0:p, r(k+1)=sum(x(1:n-k).*x(1+k:n))/n; end, r(1)=r(1)*(1+1e-9);
  [a,e]=levin(p,r); a=coeff(a(p)); a=a($:-1:1)'; e=e(p); fr=0:0.005:0.5; sm=zeros(fr); for k=1:length(fr), sm(k)=e/abs(sum(a'.*exp(-2*%i*%pi*fr(k)*(0:p))))^2; end
endfunction
//@ srkf|[x1, p1] = srkf(y, x0, p0, f, h, q, r)|One step of the square root Kalman filter; sskf(y,f,h,q,r,x0) is the steady-state filter.|
//! [x,p]=srkf(1,0,1,1,1,0,1); disp([x p]) => 0.5   0.5
function [x1,p1]=srkf(y,x0,p0,f,h,q,r)
  x=f*x0; p=f*p0*f'+q; k=p*h'*inv(h*p*h'+r); x1=x+k*(y-h*x); p1=p-k*h*p; p1=(p1+p1')/2;
endfunction
//@ jmat|jmat(n, m)|Block exchange matrix with n blocks of size m.|jmat(2,1)
//! disp(jmat(2,1)) => 0.   1.
function J=jmat(n,m)
  J=zeros(n*m,n*m); for k=1:n, J((k-1)*m+1:k*m,(n-k)*m+1:(n-k+1)*m)=eye(m,m); end
endfunction
//@ %sn/%asn/%k|%sn(x, m)|Jacobi elliptic sine, its inverse %asn, and the complete elliptic integral %k(m).|%sn(0.5,0.3)
//! disp(%k(0)) => 1.5707963
//! disp(abs(%asn(%sn(0.5,0.3),0.3)-0.5)<1e-8) => T
//! disp(abs(%sn(0.5,0)-sin(0.5))<1e-12) => T
function y=%k(m)
  y=ellipk(m);
endfunction
function y=%sn(x,m)
  if ~isreal(x) then // sn(u+iv|m) from the real functions
    u=real(x); v=imag(x); s=%sn(u,m); s1=%sn(v,1-m); [w,c]=%nl_cn(u,m); [w,c1]=%nl_cn(v,1-m); d=sqrt(1-m*s.^2); d1=sqrt(1-(1-m)*s1.^2);
    y=(s.*d1+%i*(c.*d.*s1.*c1))./(1-(d.*s1).^2); return; end
  a=1; b=sqrt(1-m); c=sqrt(m); A=a; K=c; n=0; while abs(c)>1e-15 & n<30, q=(a-b)/2; t=(a+b)/2; b=sqrt(a*b); a=t; c=q; A=[A a]; K=[K c]; n=n+1; end
  p=2^n*a*x; for k=n+1:-1:2, p=(p+asin(K(k)/A(k)*sin(p)))/2; end, y=sin(p);
endfunction
function u=%asn(x,m)
  u=zeros(x); for q=1:length(x), f=asin(x(q)); n=400; h=f/n; s=0; for k=0:n, w=2+2*modulo(k,2); if k==0|k==n then w=1; end, s=s+w/sqrt(1-m*sin(k*h)^2); end, u(q)=s*h/3; end
endfunction
//@ strncat|strncat(a, b, n)|a followed by the first n characters of b.|strncat("ab","cdef",2)
//! disp(strncat("ab","cdef",2)) => "abcd"
function r=strncat(a,b,n)
  r=a+part(b,1:min(n,length(b)));
endfunction
//@ ode_discrete|x = ode_discrete(x0, k0, kvect, f)|Iterates x(k+1)=f(k,x(k)) and returns x for each k in kvect.|
//! function y=fd(k,x), y=2*x, endfunction; disp(ode_discrete(1,0,0:3,fd)) => 1.   2.   4.   8.
function y=ode_discrete(x0,k0,kv,f)
  y=[]; x=x0; k=k0; for q=1:length(kv), while k<kv(q), x=f(k,x); k=k+1; end, y=[y x]; end
endfunction
//@ dassl|r = dassl(x0, t0, t, res)|Implicit differential equation res(t,x,xdot)=0. x0 is x or [x xdot]; each column of r is [t; x; xdot].|
//! function r=rs(t,x,xd), r=xd+x, endfunction; r=dassl([1 -1],0,0:0.5:1,rs); disp(abs(r(2,$)-exp(-1))<1e-4) => T
function r=dassl(x0,t0,t,res)
  if size(x0,2)>1 then x=x0(:,1); xd=x0(:,2); else x=x0; xd=zeros(x); end
  xd=%nl_dn(res,t0,x,xd,1,0*x,0); r=[]; T=t0; n=length(x);
  for q=1:length(t), m=max(1,ceil((t(q)-T)/max(1e-3,(t($)-t0)/400))); h=(t(q)-T)/m;
    if h>0 then for s=1:m, a=x+h/2*xd; xn=%nl_dn(res,T+h,a,xd,0,0*x,h/2); x=a+h/2*xn; xd=xn; T=T+h; end, end, r=[r [t(q);x;xd]]; end
endfunction
function v=%nl_dn(res,t,a,v,md,z,g)
  n=length(a); for it=1:25, e=res(t,a+g*v,v); e=e(:); if norm(e)<1e-12 then return; end, J=[]; for k=1:n, d=z; dl=1e-7*(1+abs(v(k))); d(k)=dl; e2=res(t,a+g*(v+d),v+d); w=(e2(:)-e)/dl; J=[J w]; end, dv=pinv(J)*e; v=v-dv; if norm(dv)<1e-12*(1+norm(v)) then return; end, end
endfunction
//@ bvode|z = bvode(xpoints, N, m, x_low, x_up, zeta, ipar, ltol, tol, fixpnt, fsub, dfsub, gsub)|Boundary value problem u^(m)=fsub(x,z) with conditions gsub(i,z)=0 at zeta(i), solved by shooting. bvodeS(x,m,n,a,b,fsub,gsub,zeta) is the short form.|
//! function f=fb(x,z), f=-z(1), endfunction; function g=gb(i,z), g=0; if i==1 then g=z(1); else g=z(1)-1; end, endfunction; z=bvodeS([0 %pi/4 %pi/2],2,1,0,%pi/2,fb,gb,[0 %pi/2]); disp(abs(z(1,2)-sqrt(0.5))<1e-6) => T
function z=bvode(xp,n,m,a,b,zeta,ipar,ltol,tol,fix,fsub,dfsub,gsub,dgsub,guess)
  z=bvodeS(xp,m,n,a,b,fsub,gsub,zeta);
endfunction
function z=bvodeS(xp,m,n,a,b,fsub,gsub,zeta)
  M=sum(m); s=zeros(M,1); for it=1:40, r=%nl_bv(s,m,a,b,fsub,gsub,zeta,xp,0); if norm(r)<1e-10 then break; end, J=[]; for k=1:M, h=1e-6*(1+abs(s(k))); q=s; q(k)=q(k)+h; w=(%nl_bv(q,m,a,b,fsub,gsub,zeta,xp,0)-r)/h; J=[J w]; end, s=s-J\r; end
  z=%nl_bv(s,m,a,b,fsub,gsub,zeta,xp,1);
endfunction
function r=%nl_bv(s,m,a,b,fsub,gsub,zeta,xp,md)
  z=s; x=a; if md==1 then g=xp; else g=zeta; end
  r=[]; for i=1:length(g), k=max(1,ceil((g(i)-x)/(b-a)*200)); h=(g(i)-x)/k;
    if h>0 then for q=1:k, k1=%nl_bd(x,z,m,fsub); k2=%nl_bd(x+h/2,z+h/2*k1,m,fsub); k3=%nl_bd(x+h/2,z+h/2*k2,m,fsub); k4=%nl_bd(x+h,z+h*k3,m,fsub); z=z+h/6*(k1+2*k2+2*k3+k4); x=x+h; end, end
    if md==1 then r=[r z]; else r=[r; gsub(i,z)]; end, end
endfunction
function d=%nl_bd(x,z,m,fsub)
  f=fsub(x,z); d=zeros(z); p=0; for k=1:length(m), for j=1:m(k)-1, d(p+j)=z(p+j+1); end, p=p+m(k); d(p)=f(k); end
endfunction
//@ graduate|[xi, xa, np] = graduate(xmin, xmax)|Pretty axis limits and the number of intervals.|graduate(0.2,9.7)
//! [a,b,n]=graduate(0.2,9.7); disp([a b n]) => 0.   10.   10.
function [xi,xa,np]=graduate(a,b)
  e=10^floor(log10((b-a)/5)); s=e; for k=[1 2 5 10], if (b-a)/(k*e)<=10 then s=k*e; break; end, end
  xi=floor(a/s)*s; xa=ceil(b/s)*s; np=round((xa-xi)/s);
endfunction
//@ who_user|who_user()|Lists your own variables.|x=1; who_user()
//! who_user(%t); disp(1) => 1.
function who_user(sorted)
  whos();
endfunction
//@ dirname|dirname(path)|Folder part of a path.|dirname("/a/b/c.sce")
//! disp(dirname("/a/b/c.sce")) => "/a/b"
function r=dirname(p)
  k=strindex(p,"/"); r="."; if length(k)>0 then r=part(p,1:k($)-1); end
endfunction
//@ sysconv|[a, b] = sysconv(s1, s2)|Converts two linear systems to the same representation (transfer functions).|
//! h=syslin("c",1/(%s+1)); [a,b]=sysconv(tf2ss(h),h); disp(typeof(a)==typeof(b)), disp(abs(horner(a,1)-0.5)<1d-12) => T\n T
function [a,b]=sysconv(a,b)
  if typeof(a)=="state-space" then a=ss2tf(a); end
  if typeof(b)=="state-space" then b=ss2tf(b); end
endfunction
//@ maxi/mini|maxi(x)|Old names of max and min.|maxi([1 5 2])
//! disp([maxi([1 5 2]) mini([1 5 2])]) => 5.   1.
function varargout=maxi(varargin)
  varargout=list(max(varargin(:)));
endfunction
function varargout=mini(varargin)
  varargout=list(min(varargin(:)));
endfunction
