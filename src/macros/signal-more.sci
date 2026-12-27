//@ cat:Signal processing (filters and identification)
function A=%nl_yw(n,p,cov,d)
  // block Yule-Walker equations: R(p+j) = sum A(k) R(p+j-k), j=1..n ; R(-k)=R(k)'
  M=zeros(n*d,n*d); B=zeros(d,n*d);
  for j=1:n, B(:,(j-1)*d+1:j*d)=%nl_lag(cov,p+j,d); for k=1:n, M((k-1)*d+1:k*d,(j-1)*d+1:j*d)=%nl_lag(cov,p+j-k,d); end, end
  if rcond(M)>1e-14 then A=B/M; else A=B*pinv(M); end
endfunction
function R=%nl_lag(cov,k,d)
  if k>=0 then R=cov(k*d+1:(k+1)*d,:); else R=cov(-k*d+1:(1-k)*d,:)'; end
endfunction
function P=%nl_ywp(A,n,d)
  P=eye(d,d)*%z^n; for k=1:n, P=P-A(:,(k-1)*d+1:k*d)*%z^(n-k); end
endfunction
function [s,c]=%nl_cn(u,m)
  // sn and cn, with the sign of cn
  s=%sn(u,m); K=%k(m); q=pmodulo(u,4*K); c=sqrt(max(0,1-s.^2)); c(q>K & q<3*K)=-c(q>K & q<3*K);
endfunction
//@ casc|cels = casc(x [, vname])|Second order cells from a 4xN matrix: each column holds b0, b1, a0, a1.|casc([1 2;4 5;7 8;10 11],"s")
//! c=casc([1 2 3;4 5 6;7 8 9;10 11 12],"s"); disp(size(c)), disp(coeff(c(2).num)), disp(coeff(c(3).den)) => 1.   3.\n 2.   5.   1.\n 9.   12.   1.
function cels=casc(x,vname)
  if argn(2)<2 then vname="z"; end, z=poly(0,vname); cels=[]; for k=1:size(x,2), cels=[cels (x(1,k)+x(2,k)*z+z^2)/(x(3,k)+x(4,k)*z+z^2)]; end
endfunction
//@ find_freq|m = find_freq(epsilon, A, n)|Parameter m = (omegac/omegar)^2 that makes an elliptic filter of order n exact.|find_freq(0.1,10,5)
//! m=find_freq(0.1,10,5); m1=0.01/99; disp(abs(%k(1-m1)*%k(m)/(%k(m1)*%k(1-m))-5)<1e-9) => T
function m=find_freq(epsilon,A,n)
  m1=epsilon^2/(A^2-1); c=%k(1-m1)/%k(m1); a=-40; b=40; // m = 1/(1+exp(-t))
  for q=1:90, t=(a+b)/2; m=1/(1+exp(-t)); mc=1/(1+exp(t)); if c*%k(m)/%k(mc)<n then a=t; else b=t; end, end
endfunction
//@ zpell|[zeros, poles, gain] = zpell(epsilon, A, omegac, omegar)|Zeros, poles and gain of the prototype low-pass elliptic filter.|[z,p,g]=zpell(0.1,10,6,8)
//! e=0.1;A=10;m=find_freq(e,A,5); [z,p,g]=zpell(e,A,6,6/sqrt(m)); h=abs(g*prod(6*%i-z)/prod(6*%i-p)); w=6/sqrt(m)*%i; hr=abs(g*prod(w-z)/prod(w-p)); disp(abs(h-1/sqrt(1.01))<1e-8), disp(abs(hr-0.1)<1e-8), disp(length(p)) => T\n T\n 5.
function [zers,pols,gain]=zpell(epsilon,A,omegac,omegar)
  if epsilon<=0 | A<=1 | omegac>=omegar then error("zpell: epsilon>0, A>1 and omegac<omegar expected"); end
  m1=epsilon^2/(A^2-1); m=(omegac/omegar)^2; K=%k(m); K1=%k(m1); n=round(%k(1-m1)*K/(K1*%k(1-m)));
  j=(1-modulo(n,2)):2:n-1; [s,c]=%nl_cn(j*K/n,m); d=sqrt(1-m*s.^2);
  zers=[]; for q=1:length(s), if s(q)>1e-12 then w=omegac/(sqrt(m)*s(q)); zers=[zers %i*w -%i*w]; end, end
  v=K*delip(1/sqrt(1+epsilon^2),sqrt(1-m1))/(n*K1); [sv,cv]=%nl_cn(v,1-m); dv=sqrt(1-(1-m)*sv^2);
  p=-(c.*d*sv*cv+%i*s*dv)./(1-(d*sv).^2)*omegac; pols=[]; for q=1:length(p), if s(q)>1e-12 then pols=[pols p(q) conj(p(q))]; else pols=[pols real(p(q))]; end, end
  gain=real(prod(-pols)); if zers<>[] then gain=gain/real(prod(-zers)); end, if modulo(n,2)==0 then gain=gain/sqrt(1+epsilon^2); end
endfunction
//@ ell1mag|v = ell1mag(eps, m1, z)|Squared magnitude of an elliptic filter at the points z of the complex plane.|ell1mag(0.1,0.01,0.5)
//! disp(abs(ell1mag(0.1,0.01,%k(0.01))-1/1.01)<1e-10) => T
//! e=0.1;A=10;m1=e^2/(A^2-1);n=5;m=find_freq(e,A,n); al=%k(1-m1)/%k(1-m); z=al*delip([0.5 1 1/sqrt(m)],sqrt(m)); v=ell1mag(e,m1,z); disp(abs(v(2)-1/1.01)<1e-6), disp(abs(v(3)-0.01)<1e-6) => T\n T
function v=ell1mag(eps,m1,z)
  s=%sn(z,m1); u=ones(z); v=real(u./(u+eps*eps*s.*s));
endfunction
//@ remezb|an = remezb(nc, fg, ds, wt)|Minimax approximation of the magnitude ds on the grid fg by nc cosines.|fg=0:0.01:0.49; remezb(5,fg,bool2s(fg<0.2),ones(fg))
//! nc=21;ngrid=nc*16; fg=.24*(0:ngrid/2-1)/(ngrid/2-1); fg=[fg fg+.26]; ds=[ones(1,ngrid/2) zeros(1,ngrid/2)]; an=remezb(nc,fg,ds,ones(fg)); h=an*cos(2*%pi*(0:nc-1)'*fg); e=max(abs(h-ds)); p=find(abs(h-ds)>e-1e-7); disp(e<0.2 & length(p)>=22) => T
function an=remezb(nc,fg,ds,wt)
  ng=length(fg); g=round(1:(ng-1)/(nc+1):ng); if length(g)<nc+2 then g(nc+2)=ng; end, an=remez(g(1:nc+2),ds,fg,wt);
endfunction
//@ eqfir|hn = eqfir(nf, bedge, des, wate)|Equal ripple (minimax) multi-band linear phase FIR filter of nf points. bedge: one row of edges (0 to 0.5) per band.|hn=eqfir(33,[0 .2;.25 .35;.4 .5],[0 1 0],[1 1 1])
//! hn=eqfir(33,[0 .2;.25 .35;.4 .5],[0 1 0],[1 1 1]); [hm,fr]=frmag(hn,501); s=max(hm(fr<=0.2)); p=max(abs(hm(fr>=0.25&fr<=0.35)-1)); q=max(hm(fr>=0.4)); disp(length(hn)), disp(norm(hn-hn($:-1:1))<1e-12), disp(s<0.1 & abs(p-s)<2e-3 & abs(q-s)<2e-3) => 33.\n T\n T
//! hn=eqfir(24,[0 .1;.2 .5],[1 0],[1 10]); [hm,fr]=frmag(hn,501); disp(max(abs(hm(fr<=0.1)-1))<0.03), disp(max(hm(fr>=0.2))<0.003) => T\n T
function hn=eqfir(nf,bedge,des,wate)
  odd=modulo(nf,2)==1; if odd then nc=(nf+1)/2; else nc=nf/2; end
  nb=size(bedge,1); fg=[]; ds=[]; wt=[]; dl=0.5/(16*nc);
  for k=1:nb, a=bedge(k,1); b=bedge(k,2); if ~odd & b>0.5-dl/2 then b=0.5-dl/2; end, n=max(2,ceil((b-a)/dl)+1); f=linspace(a,b,n); fg=[fg f]; ds=[ds des(k)*ones(f)]; wt=[wt wate(k)*ones(f)]; end
  if ~odd then c=cos(%pi*fg); ds=ds./c; wt=wt.*c; end
  an=remezb(nc,fg,ds,wt);
  if odd then hn=[an(nc:-1:2)/2 an(1) an(2:nc)/2]; else g=[an(nc:-1:2)/2 an(1) an(2:nc)/2]; hn=([g 0]+[0 g])/2; end
endfunction
//@ syredi|[fact, b2, b1, b0, c1, c0, zzeros, zpoles] = syredi(ityp, iapro, om, deltap, deltas)|IIR filter of minimal order as second order cells. ityp: 1 low, 2 high, 3 band pass, 4 stop band; iapro: 1 Butterworth, 2 elliptic, 3 Chebyshev 1, 4 Chebyshev 2.|[f,b2,b1,b0,c1,c0,z,p]=syredi(1,4,[2*%pi/10,4*%pi/10,0,0],0.02,0.001)
//! [f,b2,b1,b0,c1,c0]=syredi(1,4,[2*%pi/10,4*%pi/10,0,0],0.02,0.001); q=exp(%i*%pi/10*(0:0.05:10)); h=f*ones(q); for k=1:length(b0), h=h.*(b0(k)+b1(k)*q+b2(k)*q.^2)./(c0(k)+c1(k)*q+q.^2); end, h=abs(h); disp(min(h(1:41))>=0.98-1e-9 & max(h)<=1+1e-9), disp(max(h(81:$))<=0.001+1e-9) => T\n T
function [fact,b2,b1,b0,c1,c0,zz,zp]=syredi(ityp,iapro,om,deltap,deltas)
  w=tan(om/2); e=sqrt(1/(1-deltap)^2-1); A=1/deltas; se=sqrt(A^2-1)/e;
  select ityp
  case 1 then r=w(2)/w(1);
  case 2 then r=w(2)/w(1);
  case 3 then p=w(2)*w(3); B=w(3)-w(2); r=min(abs(w(1)^2-p)/(w(1)*B),abs(w(4)^2-p)/(w(4)*B));
  case 4 then p=w(1)*w(4); B=w(4)-w(1); r=min(w(2)*B/abs(w(2)^2-p),w(3)*B/abs(w(3)^2-p));
  else error("syredi: filter type 1 to 4 expected"); end
  // order of the normalized low-pass (passband edge 1, stop band edge r)
  select iapro
  case 1 then n=ceil(log(se)/log(r)-1e-9); [ps,g]=zpbutt(n,e^(-1/n)); zs=[];
  case 2 then m1=1/se^2; m=1/r^2; n=ceil(%k(1-m1)*%k(m)/(%k(m1)*%k(1-m))-1e-9); n=max(n,1); if n==1 then ps=-1/e; g=1/e; zs=[]; else m=find_freq(e,A,n); [zs,ps,g]=zpell(e,A,1,1/sqrt(m)); end
  case 3 then n=ceil(acosh(se)/acosh(r)-1e-9); [ps,g]=zpch1(n,e,1); zs=[];
  case 4 then n=ceil(acosh(se)/acosh(r)-1e-9); [zs,ps,g]=zpch2(n,A,r);
  else error("syredi: approximation 1 to 4 expected"); end
  // back to the z plane, root by root
  zz=[]; zp=[]; nz=length(zs); np=length(ps);
  zz=%nl_syr(zs,ityp,w); zp=%nl_syr(ps,ityp,w);
  for k=1:np-nz, // zeros at infinity of the prototype
    select ityp, case 1 then zz=[zz -1]; case 2 then zz=[zz 1]; case 3 then zz=[zz 1 -1]; else q=%i*sqrt(w(1)*w(4)); zz=[zz (1+q)/(1-q) (1-q)/(1+q)]; end, end
  // gain: the prototype at a passband point (s=0) is g*prod(-zs)/prod(-ps)
  h0=g*real(prod(-zs))/real(prod(-ps)); if nz==0 then h0=g/real(prod(-ps)); end
  select ityp, case 1 then z0=1; case 2 then z0=-1; case 3 then q=%i*sqrt(w(2)*w(3)); z0=(1+q)/(1-q); else z0=1; end
  fact=abs(h0)*abs(prod(z0-zp))/abs(prod(z0-zz)); fact=real(fact);
  [b1,b0,b2]=%nl_cells(zz); [c1,c0,c2]=%nl_cells(zp); fact=fact; 
endfunction
function z=%nl_syr(s,t,w)
  z=[]; for k=1:length(s), v=s(k);
    select t, case 1 then q=v*w(1); case 2 then q=w(2)/v; case 3 then B=w(3)-w(2); d=sqrt((v*B)^2-4*w(2)*w(3)+0*%i); q=[(v*B+d)/2 (v*B-d)/2]; else B=(w(4)-w(1))/v; d=sqrt(B^2-4*w(1)*w(4)+0*%i); q=[(B+d)/2 (B-d)/2]; end
    z=[z (1+q)./(1-q)]; end
endfunction
function [c1,c0,c2]=%nl_cells(r)
  // conjugate pairs (then real roots two by two) as z^2+c1*z+c0; a single real root gives a cell with a root at 0
  r=r(:).'; t=1e-9; u=r(imag(r)>t); x=gsort(real(r(abs(imag(r))<=t)),"g","i"); [q,k]=gsort(abs(u)); u=u(k);
  c1=-2*real(u); c0=abs(u).^2; if modulo(length(x),2)==1 then x=[x 0]; end
  for j=1:2:length(x), c1=[c1 -(x(j)+x(j+1))]; c0=[c0 x(j)*x(j+1)]; end, c2=ones(c0);
endfunction
//@ eqiir|[cells, fact, zzeros, zpoles] = eqiir(ftype, approx, om, deltap, deltas)|IIR filter of minimal order. ftype: "lp", "hp", "bp", "sb"; approx: "butt", "cheb1", "cheb2", "ellip"; om: band edges in radians.|[cells,fact,z,p]=eqiir("lp","ellip",[2*%pi/10,4*%pi/10],0.02,0.001)
//! function r=chk(t,a,om,pb,sb), [c,f,z,p]=eqiir(t,a,om,0.02,0.001); r=max(abs(p))<1; for w=pb, q=exp(%i*w); h=abs(f*prod(q-z)/prod(q-p)); r=r & h>0.98-1e-7 & h<1+1e-7; end, for w=sb, q=exp(%i*w); r=r & abs(f*prod(q-z)/prod(q-p))<0.001+1e-7; end, endfunction; r=[]; for a=["butt" "cheb1" "cheb2" "ellip"], r=[r chk("lp",a,[0.6 1.2],0:0.1:0.6,1.2:0.1:3.1) chk("hp",a,[0.6 1.2],1.2:0.1:3.1,0:0.1:0.6) chk("bp",a,[0.5 0.8 1.4 2],0.8:0.1:1.4,[0:0.1:0.5 2:0.1:3.1]) chk("sb",a,[0.5 0.8 1.4 2],[0:0.1:0.5 2:0.1:3.1],0.8:0.1:1.4)]; end, disp(and(r)), disp(size(r)) => T\n 1.   16.
//! [c,f,z,p]=eqiir("lp","ellip",[2*%pi/10,4*%pi/10],0.02,0.001); disp(length(p)), w=%i; h=f; for k=1:size(c,"*"), h=h*horner(c(k),w); end, disp(abs(h-f*prod(w-z)/prod(w-p))<1e-9) => 5.\n T
function [cells,fact,zz,zp]=eqiir(ftype,approx,om,deltap,deltas)
  t=find(part(convstr(ftype),1)==["l" "h" "b" "s"]); a=find(part(approx,1:5)==["butt " "ellip" "cheb1" "cheb2"]); if part(approx,1:2)=="bu" then a=1; end
  if t==[] | a==[] then error("eqiir: unknown filter type or approximation"); end
  if length(om)<4 then om(4)=0; end, om=matrix(om,1,-1);
  [fact,b2,b1,b0,c1,c0,zz,zp]=syredi(t,a,om,deltap,deltas);
  cells=[]; for k=1:length(b0), cells=[cells (b0(k)+b1(k)*%z+b2(k)*%z^2)/(c0(k)+c1(k)*%z+%z^2)]; end
endfunction
//@ fsfirlin|hst = fsfirlin(hd, flag)|Linear phase FIR design by frequency sampling: continuous response on a dense grid of [0, 0.5).|fsfirlin([1 1 1 0 0],1)
//! hd=[zeros(1,15) ones(1,10) zeros(1,39)]; h1=fsfirlin(hd,1); hd(15)=.5; hd(26)=.5; h2=fsfirlin(hd,1); n=length(h1); f=(0:n-1)/n*.5; k=f>0.3; disp(max(abs(h2(k)))<max(abs(h1(k)))/3) => T
function hst=fsfirlin(hd,flag)
  n=length(hd); N=2*n-1; m=(0:n-1)'; f=(0:n-1)/N; if flag==2 then N=2*n; f=((0:n-1)+0.5)/N; end
  w=2*ones(f); if flag<>2 then w(1)=1; end
  a=cos(2*%pi*m*f)*(w.*matrix(hd,1,-1))'/N; b=2*a; b(1)=a(1); g=0.5*(0:16*n-1)/(16*n); hst=b'*cos(2*%pi*m*g);
endfunction
//@ faurre|[P, R, T] = faurre(n, H, F, G, R0)|Minimal solution of the filter Riccati equation by n fixed-point iterations; R and T are the filter gains.|[P,R,T]=faurre(50,1,0.5,1,2)
//! [P,R,T]=faurre(100,1,0.5,1,2); disp(abs(P-0.25*P-(1-0.5*P)^2/(2-P))<1e-12), disp(abs(R-(2-P))<1e-12) => T\n T
function [P,R,T]=faurre(n,H,F,G,R0)
  P=G*inv(R0)*G'; for k=1:n, D=G-F*P*H'; P=F*P*F'+D*inv(R0-H*P*H')*D'; P=(P+P')/2; end
  R=R0-H*P*H'; T=(G-F*P*H')*inv(R);
endfunction
//@ lindquist|[P, R, T] = lindquist(n, H, F, G, R0)|Same Riccati solution as faurre, by the Lindquist recursion on the gains.|[P,R,T]=lindquist(50,1,0.5,1,2)
//! F=[0.5 0.1;0 0.3]; H=[1 0]; G=[1;0.4]; [P,R,T]=lindquist(60,H,F,G,2); [p,r,t]=faurre(60,H,F,G,2); disp(norm(P-p)<1e-10 & abs(R-r)<1e-10 & norm(T-t)<1e-10) => T
function [P,R,T]=lindquist(n,H,F,G,R0)
  // P(k+1)-P(k) = L*inv(Q)*L' keeps the rank of the observation
  R=R0; K=G; P=zeros(size(F,1),size(F,1)); L=G; Q=R0;
  for k=1:n+1, P=P+L*inv(Q)*L'; Y=L'*H'; K1=K-F*L*inv(Q)*Y; R1=R-Y'*inv(Q)*Y; L=F*L-K*inv(R)*Y'; Q=Q-Y*inv(R)*Y'; K=K1; R=R1; end
  T=K*inv(R); P=(P+P')/2;
endfunction
//@ srfaur|[p, s, t, l, rt, tt] = srfaur(h, f, g, r0, n [, p, s, t, l])|Riccati solution by a square-root algorithm; s, t and l restart the recursion.|[p,s,t,l,rt,tt]=srfaur(1,0.5,1,2,50)
//! F=[0.5 0.1;0 0.3]; H=[1 0]; G=[1;0.4]; [P,s,t,l,Rt,Tt]=srfaur(H,F,G,2,60); [p,r,q]=faurre(60,H,F,G,2); disp(norm(P-p)<1e-9 & abs(Rt-r)<1e-9 & norm(Tt-q)<1e-9) => T
//! F=[0.5 0.1;0 0.3]; H=[1 0]; G=[1;0.4]; [P,s,t,l]=srfaur(H,F,G,2,4); P=srfaur(H,F,G,2,5,P,s,t,l); p=srfaur(H,F,G,2,9); disp(norm(P-p)<1e-12) => T
function [p,s,t,l,rt,tt]=srfaur(h,f,g,r0,n,p,s,t,l)
  // s'*s = R, t'*s = gain*R, l'*l = increment of p ; hyperbolic update s'*s - (l*h')'*(l*h')
  if argn(2)<6 then r0=(r0+r0')/2; s=chol(r0); t=(g/s)'; l=t; p=l'*l; end
  for k=1:n, a=l*h'; b=l*f'; R=s'*s-a'*a; N=(t'*s-b'*a); s1=chol((R+R')/2); t1=(N/s1)'; if norm(l)<1e-150 then break; end
    W=chol(eye(a*a')+ (a/(R))*a'); l=W*(b-(a/(s'*s))*(s'*t)); 
    M=b-a*inv(s'*s)*s'*t; Q=eye(a*a')-a*inv(s'*s)*a'; l=chol(inv((Q+Q')/2))*M; s=s1; t=t1; p=p+l'*l; end
  a=l*h'; rt=s'*s-a'*a; tt=(t'*s-(l*f')'*a)/rt;
endfunction
//@ phc|[H, F, G] = phc(hk, d, r)|Markovian model of order r of a process with d observations, from the Hankel matrix of its covariances.|[H,F,G]=phc(hank(4,4,0.5.^(0:7)),1,1)
//! [H,F,G]=phc(hank(4,4,0.5.^(0:7)),1,1); disp(abs(F-0.5)<1e-10 & abs(H*G-1)<1e-10) => T
//! t=0:.1:100; c=cos(2*%pi*(0:63)*.1)+cos(4*%pi*(0:63)*.1); [H,F,G]=phc(hank(20,20,c),1,4); w=gsort(abs(imag(log(spec(F))))/2/%pi/.1); disp(norm(w(:)-[2;2;1;1])<1e-8) => T
function [H,F,G]=phc(hk,d,r)
  [u,s,v]=svd(hk); s=diag(s); q=diag(sqrt(s(1:r))); if r==1 then q=sqrt(s(1)); end, O=u(:,1:r)*q; C=q*v(:,1:r)';
  H=O(1:d,:); G=C(:,1:d); F=O(1:$-d,:)\O(d+1:$,:);
endfunction
//@ lattn|[la, lb] = lattn(n, p, cov)|AR part (poles) of a vector ARMA(n,p) process from its covariances; p = -1 or 0 is the Levinson recursion. la: polynomials of degree 1 to n, lb: residuals.|[la,lb]=lattn(2,0,[1;0.5;0.25;0.125])
//! c=(0.5.^(0:9))'; c(1)=3; la=lattn(1,1,c); disp(la(1)) => -0.5 + z
//! [la,lb]=lattn(2,-1,[1;0.5;0.25;0.125]); [l2,s2]=levin(2,[1;0.5;0.25;0.125]); disp(norm(coeff(la(2)-l2(2)))), disp(lb(2)-s2(2)) => 0.\n 0.
function [la,lb]=lattn(n,p,cov)
  d=size(cov,2); if d>size(cov,1) then cov=cov.'; d=size(cov,2); end, p=max(p,0);
  if n+p>size(cov,1)/d-1 then error("lattn: not enough covariances for this order"); end
  la=list(); lb=list(); for k=1:n, A=%nl_yw(k,p,cov,d); la(k)=%nl_ywp(A,k,d); S=%nl_lag(cov,p,d); for q=1:k, S=S-A(:,(q-1)*d+1:q*d)*%nl_lag(cov,p-q,d); end, lb(k)=S; end
endfunction
//@ sgolay|[B, C] = sgolay(k, nf [, w])|Savitzky-Golay smoothing filters of degree k and odd length nf. The middle row of B is the steady filter; C holds the differentiation filters.|B=sgolay(2,5)
//! B=sgolay(2,5); disp(35*B(3,:)) => -3.   12.   17.   12.  -3.
//! [B,C]=sgolay(2,5); disp(10*C(:,2)') => -2.  -1.          0.   1.   2.
function [B,C]=sgolay(k,nf,w)
  if modulo(nf,2)==0 | nf<=k+1 then error("sgolay: nf must be odd and greater than k+1"); end
  if argn(2)<3 then w=ones(1,nf); end, h=(nf-1)/2; S=ones(nf,1); x=(-h:h)'; for q=1:k, S=[S x.^q]; end, W=diag(w); C=W*S*inv(S'*W*S); C=clean(C,1e-14); B=clean(S*C',1e-14);
endfunction
//@ sgolayfilt|xf = sgolayfilt(X, B) or sgolayfilt(X, k, nf [, w])|Savitzky-Golay smoothing of a vector or of each column.|sgolayfilt((1:9).^2,2,5)
//! x=(1:9).^2; disp(norm(sgolayfilt(x,2,5)-x)<1e-10) => T
//! disp(sgolayfilt([0 0 0 1 0 0 0]',2,5)') => 0.3428571   0.4857143   0.3428571
function xf=sgolayfilt(X,B,nf,w)
  if argn(2)==3 then B=sgolay(B,nf); elseif argn(2)==4 then B=sgolay(B,nf,w); end
  nf=size(B,1); h=(nf-1)/2; sz=size(X); if sz(1)==1 then X=X(:); end, n=size(X,1); if n<nf then error("sgolayfilt: the signal must be longer than the filter"); end
  xf=zeros(X); for j=1:size(X,2), xf(1:h+1,j)=B(1:h+1,:)*X(1:nf,j); xf(n-h:n,j)=B(h+1:nf,:)*X(n-nf+1:n,j); for i=h+2:n-h-1, xf(i,j)=B(h+1,:)*X(i-h:i+h,j); end, end
  xf=matrix(xf,sz(1),sz(2));
endfunction
//@ sgolaydiff|D = sgolaydiff(X, order, C) or sgolaydiff(X, order, k, nf [, w])|Derivative of given order by Savitzky-Golay filters (unit sample step).|sgolaydiff((1:9).^2,1,2,5)
//! D=sgolaydiff((1:9).^2,1,2,5); disp(norm(D(3:7)-2*(3:7))<1e-10) => T
//! D=sgolaydiff((1:9)'.^2,2,3,5); disp(size(D)), disp(abs(D(5)-2)<1e-10) => 9.   1.\n T
function D=sgolaydiff(X,order,C,nf,w)
  if argn(2)==4 then [b,C]=sgolay(C,nf); elseif argn(2)==5 then [b,C]=sgolay(C,nf,w); end
  nf=size(C,1); h=(nf-1)/2; if order>=size(C,2) then error("sgolaydiff: order must be less than the degree of the polynomial"); end
  sz=size(X); if sz(1)==1 then X=X(:); end, n=size(X,1); D=zeros(X); g=C(:,order+1)*gamma(order+1);
  for j=1:size(X,2), x=X(:,j); y=[2*x(1)-x(h+1:-1:2);x;2*x(n)-x(n-1:-1:n-h)]; for i=1:n, D(i,j)=g'*y(i:i+nf-1); end, end, D=matrix(D,sz(1),sz(2));
endfunction
//@ system|[x1, y] = system(x0, f, g, h, q, r)|Next state and observation of a noisy linear system: x1=f*x0+g*u, y=h*x0+v, with u of covariance q and v of covariance r.|[x1,y]=system([1;1],eye(2,2),eye(2,2),[1 0],1e-9*eye(2,2),1e-9)
//! rand("seed",3); [x1,y]=system([1;2],[1 1;0 1],eye(2,2),[1 0],1e-16*eye(2,2),1e-16); disp(norm(x1-[3;2])<1e-6 & abs(y-1)<1e-6) => T
function [x1,y]=system(x0,f,g,h,q,r)
  u=chol(q)'*rand(size(q,1),1,"normal"); v=chol(r)'*rand(size(r,1),1,"normal"); x1=f*x0+g*u; y=h*x0+v;
endfunction
//@ trans|hzt = trans(hz, tr_type, frq) or [pt, zt, gt] = trans(pd, zd, gd, tr_type, frq)|Transforms a standard low-pass digital filter (cut-off 0.25) into "lp", "hp", "bp" or "sb".|trans(iir(2,"lp","butt",[0.25 0],[0 0]),"hp",[0.1 0])
//! H=iir(3,"lp","butt",[0.25 0],[0 0]); r=[]; for c=list(list("lp",[0.1 0]),list("hp",[0.1 0]),list("bp",[0.1 0.2]),list("sb",[0.1 0.2])), h=trans(H,c(1),c(2)); r=[r abs(abs(horner(h,exp(2*%i*%pi*0.1)))-sqrt(0.5))<1e-6]; end, disp(r) => T T T T
//! h=trans(iir(3,"lp","butt",[0.25 0],[0 0]),"bp",[0.1 0.2]); disp(abs(horner(h,1))<1e-8), [p,z,g]=trans(iir(3,"lp","butt",[0.25 0],[0 0]),"lp",[0.1 0]); disp(abs(g*prod(1-z)/prod(1-p)-1)<1e-6) => T\n T
function [pt,zt,gt]=trans(pd,zd,gd,tr_type,frq)
  if argn(2)==3 then hz=pd; tr_type=zd; frq=gd; pd=roots(hz.den); zd=roots(hz.num); a=coeff(hz.num); b=coeff(hz.den); gd=a($)/b($); end
  pd=pd(:).'; zd=zd(:).'; if length(frq)>1 & (tr_type=="bp" | tr_type=="sb") then frq=gsort(frq,"g","i"); end, fc=%pi*frq(1);
  // z^-1 = N(w)/D(w) with w = z^-1 of the new filter, so z = D/N (allpass)
  select tr_type
  case "lp" then al=sin(%pi/4-fc)/sin(%pi/4+fc); N=[-al 1]; D=[1 -al];
  case "hp" then al=-cos(%pi/4+fc)/cos(%pi/4-fc); N=-[al 1]; D=[1 al];
  case "bp" then fu=%pi*frq(2); k=tan(%pi/4)/tan(fu-fc); al=cos(fu+fc)/cos(fu-fc); N=-[(k-1)/(k+1) -2*al*k/(k+1) 1]; D=[1 -2*al*k/(k+1) (k-1)/(k+1)];
  case "sb" then fu=%pi*frq(2); k=tan(%pi/4)*tan(fu-fc); al=cos(fu+fc)/cos(fu-fc); N=[(1-k)/(1+k) -2*al/(1+k) 1]; D=[1 -2*al/(1+k) (1-k)/(1+k)];
  else error("trans: ""lp"", ""hp"", ""bp"" or ""sb"" expected"); end
  // 1 - p*N/D = (D-p*N)/D, coefficients in rising powers of w
  P=[]; Z=[]; g=gd; for q=pd, c=D-q*N; g=g/c(1); P=[P %nl_rt(c)]; end, for q=zd, c=D-q*N; g=g*c(1); Z=[Z %nl_rt(c)]; end
  m=length(pd)-length(zd); if m>0 then for k=1:m, if N(1)==0 then error("trans: the numerator degree must equal the denominator degree"); end, g=g*N(1); Z=[Z %nl_rt(N)]; end, end
  gt=real(g); if argn(1)>1 then pt=P; zt=Z; else pt=gt*%nl_rp(poly(Z,"z"))/%nl_rp(poly(P,"z")); end
endfunction
function p=%nl_rp(p)
  p=poly(real(coeff(p)),varn(p),"coeff");
endfunction
function r=%nl_rt(c)
  // roots in z of c(1)+c(2)/z+c(3)/z^2
  if length(c)==2 then r=-c(2)/c(1); else d=sqrt(c(2)^2-4*c(1)*c(3)+0*%i); r=[(-c(2)+d) (-c(2)-d)]/(2*c(1)); end
endfunction
//@ wiener|[xs, ps, xf, pf] = wiener(y, x0, p0, f, g, h, q, r)|Smoothed (xs, ps) and filtered (xf, pf) state estimates by the forward-backward Kalman filter. f, g, h, q, r hold one matrix per step, side by side.|[xs,ps,xf,pf]=wiener([1 1.1 0.9],0,1,[1 1 1],[1 1 1],[1 1 1],[.1 .1 .1],[1 1 1])
//! [xs,ps,xf,pf]=wiener([1 1 1],0,1,[1 1 1],[1 1 1],[1 1 1],[0 0 0],[1 1 1]); disp(xs), disp(ps), disp(xf) => 0.75   0.75   0.75\n 0.25   0.25   0.25\n 0.5   0.6666667   0.75
function [xs,ps,xf,pf]=wiener(y,x0,p0,f,g,h,q,r)
  [m,N]=size(y); n=size(x0,1); nq=size(q,1); x=x0; p=p0; xf=[]; pf=[]; X=list(); P=list();
  for k=1:N, c=(k-1)*n+1:k*n; H=h(:,c); R=r(:,(k-1)*m+1:k*m); K=p*H'*inv(H*p*H'+R); X(k)=x; P(k)=p; x=x+K*(y(:,k)-H*x); p=p-K*H*p; xf=[xf x]; pf=[pf p];
    F=f(:,c); G=g(:,(k-1)*nq+1:k*nq); Q=q(:,(k-1)*nq+1:k*nq); x=F*x; p=F*p*F'+G*Q*G'; end
  xs=xf; ps=pf; for k=N-1:-1:1, c=(k-1)*n+1:k*n; F=f(:,c); A=pf(:,c)*F'*inv(P(k+1)); xs(:,k)=xf(:,k)+A*(xs(:,k+1)-X(k+1)); ps(:,c)=pf(:,c)+A*(ps(:,k*n+1:(k+1)*n)-P(k+1))*A'; end
endfunction
//@ wigner|tab = wigner(x, h, deltat, zp)|Time-frequency Wigner spectrum; rows are times, deltat samples apart, with FFT length zp (frequency step %pi/zp).|wigner(sin(1:64),ones(1,8),4,16)
//! x=exp(2*%i*%pi*0.125*(0:255)); w=wigner(x,ones(1,32),8,64); [m,k]=max(abs(w(10,:))); disp(k-1), disp(size(w,2)) => 16.\n 64.
function tab=wigner(x,h,deltat,zp)
  // discrete Wigner distribution: frequency bin k stands for the pulsation k*%pi/zp
  n=length(x); L=length(h); x=matrix(x,1,-1); h=matrix(h,1,-1); if isreal(x) then x=hilbert(x); x=matrix(x,1,-1); end, tab=[];
  for t=L:deltat:n-L+1, k=0:L-1; f=x(t+k).*conj(x(t-k)).*h.*conj(h); c=zeros(1,zp); c(1:min(L,zp))=f(1:min(L,zp)); y=fft(c); tab=[tab;2*(2*real(y)-real(f(1)))]; end
endfunction
//@ yulewalk|Hz = yulewalk(N, frq, mag)|IIR filter of order N whose magnitude follows (frq, mag); frq goes from 0 to 1 (half the sample rate).|Hz=yulewalk(8,[0,0.4,0.4,0.6,0.6,1],[0,0,1,1,0,0])
//! f=[0,0.4,0.4,0.6,0.6,1]; H=[0,0,1,1,0,0]; Hz=yulewalk(8,f,H); [q,r]=repfreq(Hz,[0.05 0.25 0.45]); r=abs(r); disp(r(1)<0.15 & abs(r(2)-1)<0.15 & r(3)<0.15), disp(max(abs(roots(Hz.den)))<1) => T\n T
function Hz=yulewalk(N,frq,mag)
  n=512; f=(0:n)/n; m=zeros(f); for k=1:n+1, j=max(find(frq<=f(k)+1e-12)); if j>=length(frq) then m(k)=mag($); else m(k)=mag(j)+(mag(j+1)-mag(j))*(f(k)-frq(j))/(frq(j+1)-frq(j)); end, end
  M=[m m(n:-1:2)]; R=real(ifft(M.^2)); nr=min(4*N,n);
  // denominator: modified Yule-Walker equations on the lags after N
  A=[]; for i=N+1:nr, A=[A;R(i-(1:N)+1)]; end, a=[1;-pinv(A)*R(N+2:nr+1)']; r=roots(poly(a($:-1:1)',"z","coeff")); k=abs(r)>1; r(k)=ones(r(k))./conj(r(k)); a=real(coeff(poly(r,"z"))); a=a($:-1:1);
  // numerator (Friedlander-Porat): additive part q/a of the correlation, its spectral factor, then least squares
  w=exp(-%i*%pi*(0:2*n-1)/n); D=zeros(w)+0*%i; for k=0:N, D=D+a(k+1)*w.^k; end
  L=nr; R=R(1:L).*(0.54+0.46*cos(%pi*(0:L-1)/(L-1))); R(1)=R(1)/2; q=%nl_nump(R,a); Q=zeros(w)+0*%i; for k=0:N, Q=Q+q(k+1)*w.^k; end
  S=2*real(Q./D); S=max(abs(S),1e-10*max(abs(S))); h=real(ifft(cepstrum([],sqrt(S)))); b=%nl_nump(h(1:L),a);
  Hz=syslin("d",poly(b($:-1:1),"z","coeff")/poly(a($:-1:1),"z","coeff"));
endfunction
function b=%nl_nump(h,a)
  // least squares numerator b such that b/a has the impulse response h
  L=length(h); m=length(a); u=zeros(1,L); for t=1:L, v=bool2s(t==1); for k=2:min(m,t), v=v-a(k)*u(t-k+1); end, u(t)=v; end
  T=zeros(L,m); for i=1:L, for j=1:min(i,m), T(i,j)=u(i-j+1); end, end, b=(T\matrix(h,-1,1))';
endfunction
//@ frfit|sys = frfit(w, fresp, order [, weight]) or [num, den] = frfit(...)|Stable transfer function of given order whose frequency response at w (Hz) fits fresp.|w=0.01:0.01:2; frfit(w,repfreq(syslin("c",1/(1+%s)),w),1)
//! w=0.01:0.01:2; s=%s; G=syslin("c",2*(s^2+0.1*s+2),(s^2+s+1)*(s^2+0.3*s+1)); [f,r]=repfreq(G,w); Gi=frfit(w,r,4); [f,q]=repfreq(Gi,w); disp(norm(q-r)<1e-6), disp(degree(Gi.den)) => T\n 4.
function [num,den]=frfit(w,fresp,order,weight)
  if argn(2)<4 then weight=ones(w); end, w=matrix(w,1,-1); r=matrix(fresp,1,-1); g=matrix(weight,1,-1); w0=2*%pi*max(w); p=%i*2*%pi*w/w0; n=order;
  // Sanathanan-Koerner iterations with orthogonalization by scaling
  v=ones(p); for it=1:25, V=ones(p); for k=1:n, V=[V;p.^k]; end, q=g./abs(v); M=[V.*(ones(n+1,1)*q); -V(1:n,:).*(ones(n,1)*(q.*r))].'; y=(q.*r.*V(n+1,:)).';
    X=[real(M);imag(M)]\[real(y);imag(y)]; b=X(1:n+1)'; a=[X(n+2:$)' 1]; v1=a*V; if norm(v1-v)<1e-12*norm(v1) then break; end, v=v1; end
  z=roots(poly(a,"s","coeff")); if or(real(z)>0) then z=-abs(real(z))+%i*imag(z); a=real(coeff(poly(z,"s"))); q=g./abs(a*V); M=(V.*(ones(n+1,1)*q)).'; y=(q.*r.*(a*V)).'; b=([real(M);imag(M)]\[real(y);imag(y)])'; end
  c=w0.^(n:-1:0); b=clean(b,1e-12).*c; a=a.*c; num=poly(b,"s","coeff"); den=poly(a,"s","coeff"); if argn(1)<2 then num=syslin("c",num,den); end
endfunction
//@ mrfit|sys = mrfit(w, mag, order [, weight]) or [num, den] = mrfit(...)|Stable, minimum phase transfer function whose magnitude at w (Hz) fits mag.|w=0.01:0.01:2; mrfit(w,abs(repfreq(syslin("c",1/(1+%s)),w)),1)
//! w=0.01:0.01:2; s=%s; G=syslin("c",2*(s^2+0.1*s+2),(s^2+s+1)*(s^2+0.3*s+1)); [f,r]=repfreq(G,w); mag=abs(r); Gi=mrfit(w,mag,4); [f,q]=repfreq(Gi,w); disp(max(abs(abs(q)-mag))<1e-3), disp(max(real(roots(Gi.den)))<0) => T\n T
function [num,den]=mrfit(w,mag,order,weight)
  if argn(2)<4 then weight=ones(w); end, w=matrix(w,1,-1); m=matrix(mag,1,-1).^2; g=matrix(weight,1,-1); w0=2*%pi*max(w); x=(2*%pi*w/w0).^2; n=order;
  // |G|^2 is a rational function of x=omega^2: fit it, then take the stable factors
  v=ones(x); for it=1:25, V=ones(x); for k=1:n, V=[V;x.^k]; end, q=g./(abs(v).*max(m,1e-12*max(m))); M=[V.*(ones(n+1,1)*q); -V(1:n,:).*(ones(n,1)*(q.*m))]'; y=(q.*m.*V(n+1,:))'; X=M\y; b=X(1:n+1)'; a=[X(n+2:$)' 1]; v1=a*V; if norm(v1-v)<1e-12*norm(v1) then break; end, v=v1; end
  if or(isnan(a)) then error("mrfit: the fit did not converge"); end
  da=%nl_sqf(a); nb=%nl_sqf(clean(b,1e-9)); c=w0.^(length(da)-1:-1:0); da=da.*c; nb=nb.*w0.^(length(da)-1:-1:length(da)-length(nb));
  num=poly(nb,"s","coeff"); den=poly(da,"s","coeff"); r=abs(freq(num,den,%i*2*%pi*w)); k=sum(r.*sqrt(m).*g)/sum(r.*r.*g); num=k*num; if argn(1)<2 then num=syslin("c",num,den); end
endfunction
function c=%nl_sqf(a)
  // a(omega^2) = |c(i*omega)|^2, roots of c in the left half plane
  while length(a)>1 & a($)==0, a=a(1:$-1); end, if length(a)==1 then c=sqrt(abs(a)); return; end
  r=roots(poly(a,"x","coeff")); s=-sqrt(-r+0*%i); s=-abs(real(s))+%i*imag(s); c=real(coeff(poly(s,"s")))*sqrt(abs(a($)));
endfunction
//@ rpem|[w1, v] = rpem(w0, u0, y0 [, lambda [, k [, c]]])|Recursive prediction error estimation of an ARMAX model. w0 = list(theta, p, l, phi, psi); w1(1) is the new estimate [a b c].|
//! rand("seed",0); N=3000; u=rand(1,N,"normal"); y=zeros(1,N); for t=2:N, y(t)=0.7*y(t-1)+0.5*u(t-1)+0.05*rand(1,1,"normal"); end, z=zeros(1,3); w=rpem(list(z,eye(3,3),z,z,z),u,y,[0.95 0.99 0.01],[0.95 0.99 0.01]); disp(norm(w(1)(1:2)-[-0.7 0.5])<0.03) => T
function [w1,v]=rpem(w0,u0,y0,lambda,k,c)
  n=argn(2); if n<4 then lambda=[1 1 0]; end, if n<5 then k=[1 1 0]; end, if n<6 then c=1000; end
  if length(lambda)<3 then lambda=[lambda(1) 1 0]; end, if length(k)<3 then k=[k(1) 1 0]; end
  th=w0(1); P=w0(2); l=w0(3); phi=w0(4); psi=w0(5); m=length(th)/3; ia=1:m; ib=m+1:2*m; ic=2*m+1:3*m; L=lambda(1); K=k(1); v=0;
  for t=1:length(u0)-1
    // regression vector: past outputs, inputs and residuals
    f=[-y0(t) phi(1:m-1) u0(t) phi(m+1:2*m-1) l(1) phi(2*m+1:3*m-1)]; cc=th(ic).*K.^(1:m); q=psi;
    s=[f(1)-cc*q(ia)' f(m+1)-cc*q(ib)' f(2*m+1)-cc*q(ic)']; psi=[s(1) q(1:m-1) s(2) q(m+1:2*m-1) s(3) q(2*m+1:3*m-1)]; phi=f;
    e=y0(t+1)-th*phi'; h=P*psi'; d=L+psi*h; g=h/d; P=(P-g*h')/L; P=(P+P')/2; if trace(P)>c*size(P,1) then P=P*(c*size(P,1)/trace(P)); end
    old=th; th=th+(g*e)'; r=roots(poly([1 th(ic)]($:-1:1),"z","coeff")); if or(abs(r)>1) then th(ic)=old(ic); end
    l=[y0(t+1)-th*phi' l(1:$-1)]; v=v+e^2; L=lambda(2)*L+lambda(3); K=k(2)*K+k(3); end
  w1=list(th,P,l,phi,psi);
endfunction
//@ pspect|[sm, cwp] = pspect(sec_step, sec_leng, wtype, x [, y] [, wpar])|Power (or cross) spectrum by averaging windowed periodograms, on sec_leng points of [0, 1).|sm=pspect(16,32,"re",sin(1:256))
//! rand("seed",0); x=rand(1,4096,"normal"); sm=pspect(100,200,"tr",x); disp(length(sm)), disp(abs(mean(sm)-1)<0.1) => 200.\n T
//! x=sin(2*%pi*0.25*(1:512)); sm=pspect(32,64,"hm",x); [m,k]=max(sm); disp(k) => 17.
function [sm,cwp]=pspect(sec_step,sec_leng,wtype,x,y,wpar)
  n=argn(2); if n==5 & (wtype=="kr" | wtype=="ch") then wpar=y; y=x; elseif n<5 then y=x; end
  if wtype=="kr" | wtype=="ch" then [w,cwp]=window(wtype,sec_leng,wpar); else w=window(wtype,sec_leng); cwp=[]; end, w=matrix(w,1,-1);
  usr=length(x)==1; if usr then N=x; else N=length(x); x=matrix(x,1,-1); y=matrix(y,1,-1); mx=mean(x); my=mean(y); end
  ns=int((N-sec_leng)/sec_step)+1; if ns<1 then error("pspect: the signal is shorter than a section"); end, sm=zeros(1,sec_leng);
  if usr then mx=0; my=0; for k=1:ns, mx=mx+mean(getx(sec_leng,1+(k-1)*sec_step))/ns; if n>=5 then my=my+mean(gety(sec_leng,1+(k-1)*sec_step))/ns; end, end, end
  for k=1:ns, i=(k-1)*sec_step+1; if usr then a=getx(sec_leng,i); if n>=5 then b=gety(sec_leng,i); else b=a; my=mx; end, else a=x(i:i+sec_leng-1); b=y(i:i+sec_leng-1); end
    A=fft(w.*(a-mx)); B=fft(w.*(b-my)); sm=sm+A.*conj(B); end
  sm=sm/(ns*sum(w.^2)); if n<5 | isreal(sm,1e-15) then sm=real(sm); end
endfunction
//@ intdec|y = intdec(x, lom)|Changes the sampling rate of a signal by the factor lom (or [rows, columns] for an image), by Fourier interpolation.|intdec([1 2 3 2],2)
//! t=(0:49)'/50; y=intdec(sin(2*%pi*2*t),1.4); u=(0:69)'/70; disp(size(y)), disp(norm(y-sin(2*%pi*2*u))<1e-10) => 70.   1.\n T
//! disp(size(intdec(ones(4,6),[2 0.5]))), disp(norm(intdec(ones(4,6),[2 0.5])-1)<1e-12) => 8.   3.\n T
function y=intdec(x,lom)
  if min(size(x))==1 & length(lom)==1 then y=%nl_rsmp(x(:),lom); if size(x,1)==1 then y=y.'; end, return; end
  if length(lom)==1 then lom=[lom lom]; end, y=[]; for j=1:size(x,2), y=[y %nl_rsmp(x(:,j),lom(1))]; end, z=y; y=[]; for i=1:size(z,1), y=[y;%nl_rsmp(z(i,:).',lom(2)).']; end
endfunction
function y=%nl_rsmp(x,r)
  n=length(x); m=round(n*r); X=fft(x); X=X(:); Y=zeros(m,1)+0*%i; k=min(n,m); p=ceil(k/2); Y(1:p)=X(1:p); q=k-p; if modulo(k,2)==0 then q=q-1; if n==m then Y(p+1)=X(p+1); elseif m>n then Y(p+1)=X(p+1)/2; Y(m-p+1)=X(p+1)/2; else Y(p+1)=(X(p+1)+X(n-p+1))/2; end, end
  if q>0 then Y(m-q+1:m)=X(n-q+1:n); end, y=ifft(Y)*m/n; if isreal(x) then y=real(y); end
endfunction
