//@ cat:Signal processing III
//@ chepol|chepol(n, v)|Chebyshev polynomial of degree n in the variable named v.|chepol(3,"x")
//! disp(horner(chepol(3,"x"),2)) => 26.
function T=chepol(n,v)
  if argn(2)<2 then v="x"; end
  x=poly(0,v); a=1+0*x; T=x; if n==0 then T=a; return; end
  for k=2:n, b=2*x*T-a; a=T; T=b; end
endfunction
//@ buttmag/cheb1mag/cheb2mag|h = buttmag(n, wc, w)|Squared magnitude of Butterworth, Chebyshev type 1 (n, wc, epsilon, w) and type 2 (n, wr, A, w) filters.|buttmag(2,1,[0 1 2])
//! disp(buttmag(2,1,[0 1])) => 1.    0.5
//! disp(cheb1mag(3,1,0.5,1)) => 0.8
//! disp(abs(cheb2mag(3,1,10,1)-0.01)<1e-12) => T
function h=buttmag(n,wc,w)
  h=ones(w)./(1+(w/wc).^(2*n));
endfunction
function y=%nl_cheb(n,x)
  y=real(cosh(n*acosh(x+0*%i)));
endfunction
function h=cheb1mag(n,wc,e,w)
  T=chepol(n,"x"); f=horner(T,w/wc); h=ones(w)./(1+e^2*f.^2);
endfunction
function h=cheb2mag(n,wr,A,w)
  T=chepol(n,"x"); f=horner(T,wr./w); h=ones(w)./(1+(A^2-1)./(f.^2));
endfunction
//@ zpbutt/zpch1/zpch2|[pols, gain] = zpbutt(n, wc)|Poles and gain of analog filters: zpbutt(n,wc), [p,g]=zpch1(n,epsilon,wc), [z,p,g]=zpch2(n,A,wr).|zpbutt(2,1)
//! [p,g]=zpbutt(3,2); disp(abs(abs(g/prod(2*%i-p))-sqrt(0.5))<1e-10) => T
//! [p,g]=zpch1(3,0.5,1); disp(abs(abs(g/prod(%i-p))^2-0.8)<1e-10) => T
//! [z,p,g]=zpch2(3,10,1); disp(abs(abs(g*prod(%i-z)/prod(%i-p))-0.1)<1e-8) => T
function [pols,gain]=zpbutt(n,wc)
  k=1:n; pols=wc*exp(%i*%pi*(0.5+(2*k-1)/(2*n))); gain=real(wc^n);
endfunction
function [pols,gain]=zpch1(n,e,wc)
  g=((1+sqrt(1+e^2))/e)^(1/n); a=(g-1/g)/2; b=(g+1/g)/2; t=%pi*(2*(1:n)-1)/(2*n);
  pols=wc*(-a*sin(t)+%i*b*cos(t)); gain=abs(real(prod(-pols))); if modulo(n,2)==0 then gain=gain/sqrt(1+e^2); end
endfunction
function [zers,pols,gain]=zpch2(n,A,wr)
  g=(A+sqrt(A^2-1))^(1/n); a=(g-1/g)/2; b=(g+1/g)/2; t=%pi*(2*(1:n)-1)/(2*n);
  q=-a*sin(t)+%i*b*cos(t); pols=wr*ones(q)./q; zers=[];
  for k=1:n, if abs(cos(t(k)))>1e-12 then zers=[zers %i*wr/cos(t(k))]; end, end
  gain=abs(prod(-pols)/prod(-zers));
endfunction
//@ iir|hz = iir(n, ftype, fdesign, frq, delta)|Digital filter by the bilinear transform. ftype: "lp", "hp", "bp", "sb"; frq: cut-off frequencies, 0 < f < 0.5.|iir(2,"lp","butt",[0.2 0],[0 0])
//! h=iir(3,"lp","butt",[0.2 0],[0 0]); disp(abs(abs(horner(h,exp(2*%i*%pi*0.2)))-sqrt(0.5))<1e-8) => T
//! h=iir(2,"hp","butt",[0.1 0],[0 0]); disp(abs(abs(horner(h,exp(2*%i*%pi*0.1)))-sqrt(0.5))<1e-8) => T
//! h=iir(2,"bp","butt",[0.1 0.2],[0 0]); disp(abs(abs(horner(h,exp(2*%i*%pi*0.2)))-sqrt(0.5))<1e-8) => T
//! h=iir(3,"lp","ellip",[0.1 0],[.08 .03]); disp(abs(abs(horner(h,exp(2*%i*%pi*0.1)))-0.92)<1e-8) => T
//! h=iir(3,"lp","butt",[0.2 0],[0 0]); [p,z,g]=iir(3,"lp","butt",[0.2 0],[0 0]); disp(abs(g*prod(1-z)/prod(1-p)-1)<1e-6), disp(size(z,"*")) => T\n 3.
function [hz,zz,gg]=iir(n,ft,fd,frq,delta)
  if argn(2)<5 then delta=[0 0]; end
  if length(frq)>1 & (ft=="bp" | ft=="sb") then frq=gsort(frq,"g","i"); end
  w=tan(%pi*frq); hs=analpf(n,fd,delta,1); u=(%z-1); d=(%z+1);
  if ft=="lp" then a=u; b=w(1)*d;
  elseif ft=="hp" then a=w(1)*d; b=u;
  elseif ft=="bp" then a=u*u+w(1)*w(2)*d*d; b=(w(2)-w(1))*u*d;
  elseif ft=="sb" then a=(w(2)-w(1))*u*d; b=u*u+w(1)*w(2)*d*d;
  else error("iir: unknown filter type "+ft); end
  cn=coeff(numer(hs)); cd=coeff(denom(hs)); m=max(length(cn),length(cd))-1; N=0*%z; D=0*%z;
  for k=0:length(cn)-1, N=N+cn(k+1)*a^k*b^(m-k); end
  for k=0:length(cd)-1, D=D+cd(k+1)*a^k*b^(m-k); end
  g=coeff(D); g=g($); hz=(N/g)/(D/g);
  if argn(1)>1 then c=coeff(N); gg=c($)/g; zz=roots(N); hz=roots(D); end
endfunction
//@ ffilt|x = ffilt(ft, n, fl, fh)|Coefficients of a truncated ideal FIR filter of length n: "lp", "hp", "bp" or "sb".|ffilt("lp",5,0.1)
//! disp(ffilt("lp",5,0.1)) => 0.2
function x=ffilt(ft,n,fl,fh)
  if argn(2)<4 then fh=0; end
  t=(0:n-1)-(n-1)/2; lp=%nl_ideal(t,fl); d=bool2s(t==0);
  select ft
  case "lp" then x=lp;
  case "hp" then x=d-lp;
  case "bp" then x=%nl_ideal(t,fh)-lp;
  case "sb" then x=d-%nl_ideal(t,fh)+lp;
  else error("ffilt: unknown filter type "+ft); end
endfunction
function h=%nl_ideal(t,f)
  h=zeros(t); for k=1:length(t), if t(k)==0 then h(k)=2*f; else h(k)=sin(2*%pi*f*t(k))/(%pi*t(k)); end, end
endfunction
//@ wfir|[wft, wfm, fr] = wfir(ftype, n, cfreq, wtype, fpar)|Windowed FIR filter of length n; wtype is "re", "tr", "hm", "hn", "kr" or "ch".|wfir("lp",21,[0.2 0],"hm",[0 0])
//! [w,m,f]=wfir("lp",21,[0.2 0],"hm",[0 0]); disp(abs(sum(w)-1)<0.01) => T
//! [w,m,f]=wfir("lp",21,[0.2 0],"hm",[0 0]); disp(size(m)) => 1.   256.
function [wft,wfm,fr]=wfir(ft,n,cf,wt,fp)
  if argn(2)<5 then fp=[0 0]; end
  if argn(2)<4 then wt="re"; end
  if length(cf)<2 then cf(2)=0; end
  h=ffilt(ft,n,cf(1),cf(2)); if wt=="kr" then w=window(wt,n,fp(1)); else w=window(wt,n); end
  wft=h.*matrix(w,1,-1); [wfm,fr]=frmag(wft,256);
endfunction
//@ frmag|[xm, fr] = frmag(h, npts)|Magnitude of the frequency response of an FIR filter h, or of num/den with frmag(num,den,npts), for 0 <= f <= 0.5.|frmag([1 1],3)
//! [m,f]=frmag([1 1],3); disp(m(1)) => 2.
//! h=(1+%z)/(2-%z); m=frmag(h,5); disp(m(1)) => 2.
function [xm,fr]=frmag(a,b,c)
  if argn(2)==2 then n=b; d=1; else d=b; n=c; end
  if type(a)==16|typeof(a)=="rational" then d=a.den; a=a.num; end
  if type(a)<>1 then a=coeff(a); end
  if type(d)<>1 then d=coeff(d); end
  fr=linspace(0,0.5,n); z=exp(-2*%i*%pi*fr); N=zeros(1,n); D=zeros(1,n);
  for k=1:length(a), N=N+a(k)*z.^(k-1); end
  for k=1:length(d), D=D+d(k)*z.^(k-1); end
  xm=abs(N./D);
endfunction
//@ czt|czt(x, m, w, phi, a, theta)|Chirp z-transform: m points spaced on the spiral a*exp(%i*theta)*(w*exp(%i*phi))^k.|czt([1 2 3],3,1,2*%pi/3,1,0)
//! disp(norm(czt([1 2 3 4],4,1,%pi/2,1,0)-fft([1 2 3 4]))<1e-10) => T
function y=czt(x,m,w,phi,a,theta)
  k=0:m-1; z=a*exp(%i*theta)*(w*exp(%i*phi)).^k; y=zeros(1,m); for j=1:length(x), y=y+x(j)*z.^(-(j-1)); end
endfunction
//@ convol2d|convol2d(h, x)|Two-dimensional convolution.|convol2d([1 1;1 1],[1 2;3 4])
//! disp(convol2d([1 1;1 1],[1 2;3 4])) => 10.
function y=convol2d(h,x)
  y=conv2(h,x);
endfunction
//@ hank|hank(m, n, cov)|Hankel matrix of size m-by-n from a covariance sequence.|hank(2,2,[1 2 3])
//! disp(hank(2,2,[1 2 3])) => 2.   3.
//! disp(hank(2,1,[1 2 5 6;3 4 7 8])) => 1.   2.\n 3.   4.\n 5.   6.\n 7.   8.
function H=hank(m,n,c)
  d=min(size(c)); if size(c,1)>size(c,2) then c=c.'; end, H=zeros(m*d,n*d); for i=1:m, for j=1:n, H((i-1)*d+1:i*d,(j-1)*d+1:j*d)=c(:,(i+j-2)*d+1:(i+j-1)*d); end, end
endfunction
//@ sincd|sincd(n, f)|Dirichlet function sin(n*%pi*f)/sin(%pi*f).|sincd(5,0)
//! disp(sincd(5,0)) => 5.
function y=sincd(n,f)
  y=zeros(f); for k=1:length(f), if abs(sin(%pi*f(k)))<1e-12 then y(k)=n*(-1)^(round(f(k))*(n-1)); else y(k)=sin(n*%pi*f(k))/sin(%pi*f(k)); end, end
endfunction
//@ filt_sinc|x = filt_sinc(n, fl)|Samples of the sinc function: an ideal low-pass filter of length n with cut-off fl.|filt_sinc(5,0.1)
//! disp(filt_sinc(5,0.1)) => 0.2
function x=filt_sinc(n,fl)
  x=ffilt("lp",n,fl);
endfunction
//@ lev/levin|[ar, sigma2, rc] = lev(r)|Levinson recursion: AR coefficients, residual variance and reflection coefficients of a covariance sequence r.|lev([1 0.5 0.25])
//! [a,s,k]=lev([1 0.5 0.25]); disp(norm(a(:)-[-0.5;0])<1e-12) => T
function [ar,sigma2,rc]=lev(r)
  n=length(r)-1; ar=[]; sigma2=r(1); rc=[];
  for k=1:n, s=r(k+1); for j=1:k-1, s=s+ar(j)*r(k+1-j); end, q=-s/sigma2; rc=[rc;q]; b=ar; for j=1:k-1, b(j)=ar(j)+q*ar(k-j); end, ar=[b;q]; sigma2=sigma2*(1-q^2); end
endfunction
//@ dst|dst(x [,1])|Discrete sine transform (type I, orthonormal); its own inverse.|dst([1 2 3])
//! disp(norm(dst(dst([1 2 3]))-[1 2 3])<1e-10) => T
function y=dst(x,s)
  n=length(x); y=zeros(x); for k=1:n, t=0; for j=1:n, t=t+x(j)*sin(%pi*k*j/(n+1)); end, y(k)=t*sqrt(2/(n+1)); end
endfunction
//@ group|[tg, fr] = group(npts, h)|Group delay of an FIR filter h, in samples, for 0 <= f <= 0.5.|group(3,[1 2 1])
//! tg=group(4,[1 2 3 2 1]); disp(abs(tg(1)-2)<1e-10) => T
//! h=1/(%z-0.5); tg=group(4,h); disp(abs(tg(1)-2)<1d-9) => T
function [tg,fr]=group(npts,h)
  if typeof(h)=="state-space" then h=ss2tf(h); end
  if typeof(h)=="rational" then // group delay -d(phase)/dw = real(z*(D'/D - N'/N))
    n=numer(h); d=denom(h); fr=(0:npts-1)*0.5/npts; z=exp(2*%i*%pi*fr); tg=real(z.*horner(derivat(d),z)./horner(d,z))-real(z.*horner(derivat(n),z)./horner(n,z)); return
  end
  if type(h)<>1 then h=coeff(h); end
  fr=(0:npts-1)*0.5/npts; z=exp(-2*%i*%pi*fr); N=zeros(1,npts); D=N;
  for k=1:length(h), N=N+(k-1)*h(k)*z.^(k-1); D=D+h(k)*z.^(k-1); end, tg=real(N./D);
endfunction
//@ cspect|[sm, cwp] = cspect(nlags, npts, wtype, x)|Power spectrum of a real signal by the correlation method.|
//! x=sin(2*%pi*0.25*(0:255)); s=cspect(32,64,"hm",x); [m,k]=max(s(1:32)); disp(k) => 17.
function [sm,cwp]=cspect(nlags,npts,wt,x,y)
  if argn(2)<5 then y=x; end
  n=length(x); r=zeros(1,2*nlags-1); for k=-(nlags-1):nlags-1, s=0; if k>=0 then s=sum(x(1:n-k).*y(1+k:n)); else s=sum(x(1-k:n).*y(1:n+k)); end, r(k+nlags)=s/n; end
  w=matrix(window(wt,2*nlags-1),1,-1); r=r.*w; f=(0:npts-1)/npts; sm=zeros(1,npts);
  for k=-(nlags-1):nlags-1, sm=sm+r(k+nlags)*exp(-2*%i*%pi*f*k); end, sm=real(sm); cwp=sum(w.^2)/(2*nlags-1);
endfunction
