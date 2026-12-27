//@ cat:Control systems (geometric approach and frequency tools)
function Q=%nl_im(M)
  // orthonormal basis of the image
  Q=zeros(size(M,1),0); if M==[] | size(M,2)==0 then return; end, [u,s]=svd(M); s=diag(s); if size(M,1)==1 | size(M,2)==1 then s=norm(M); end, r=sum(s>1e-9*max(1,max(s))); Q=u(:,1:r);
endfunction
function N=%nl_ker(M)
  n=size(M,2); if size(M,1)==0 then N=eye(n,n); return; end, [u,s,v]=svd([M;zeros(max(0,n-size(M,1)),n)]); s=svd(M); r=sum(s>1e-9*max(1,max(s))); N=v(:,r+1:n);
endfunction
function V=%nl_vstar(A,B,C,D)
  // largest V with A*V in V+Im B and an input that keeps the output at zero
  n=size(A,1); V=eye(n,n); p=size(C,1);
  while %t, k=size(V,2); if k==0 then return; end, Q=%nl_im([V B;zeros(p,k) D]); P=eye(n+p,n+p)-Q*Q'; W=%nl_ker(P*[A;C]*V); V=%nl_im(V*W); if size(V,2)==k then return; end, end
endfunction
function K=%nl_pp(A,B,p)
  // real pole placement of the controllable pair (A,B); p is repeated when it is too short
  n=size(A,1); if n==0 then K=zeros(size(B,2),0); return; end, p=p(:).'; q=p; while length(q)<n, q=[q p]; end, q=q(1:n); if imag(sum(q))>1e-10 then q=q(1)*ones(1,n); q=real(q); end
  K=-%nl_place1(A,B,q);
endfunction
function K=%nl_place1(A,B,q)
  // eigenvalue assignment through a single random input, with a first feedback that makes the pair cyclic
  n=size(A,1); m=size(B,2); best=%inf; K=zeros(m,n);
  for t=1:12, if m==1 then F=zeros(1,n); g=1; else F=(rand(m,n)-0.5)*(t>1); g=rand(m,1)-0.5; if t==1 then g=ones(m,1); end, end
    A1=A-B*F; b=B*g; C=b; for k=2:n, C=[C A1*C(:,$)]; end, if rcond(C)<1e-14 then continue; end
    c=real(coeff(poly(q,"x"))); P=zeros(n,n); for k=n+1:-1:1, P=P*A1+c(k)*eye(n,n); end, e=zeros(1,n); e(n)=1; f=(e/C)*P; H=F+g*f; r=norm(gsort(real(spec(A-B*H)))-gsort(real(q(:))))+1e-9*norm(H); if r<best then best=r; K=H; end, end
endfunction
function [X,dims,F,U,k,Z]=%nl_abi(A,B,C,D,alfa,beta,flag)
  n=size(A,1); m=size(B,2); p=size(C,1); V=%nl_vstar(A,B,C,D); nv=size(V,2);
  if nv>0 then W=-pinv([V B;zeros(p,nv) D])*[A*V;C*V]; F=W(nv+1:nv+m,:)*V'; else F=zeros(m,n); end
  T=eye(n,n)-V*V'; if nv==0 then T=eye(n,n); end, U0=%nl_ker([T*B;D]); k=m-size(U0,2); U=[U0 %nl_ker(U0')]; if size(U0,2)==0 then U=eye(m,m); end
  // R*: reachable part inside V
  Af=A+B*F; R=zeros(n,0); if size(U0,2)>0 & nv>0 then R=%nl_im(B*U0); for q=1:n, R=%nl_im([R Af*R]); end, end, nr=size(R,2);
  if nr>0 then Bu=R'*B*U0; F=F+U0*%nl_pp(R'*Af*R,Bu,alfa)*R'; Af=A+B*F; end
  // the fixed modes in V: stable ones first
  Vr=V; if nr>0 & nv>nr then Vr=%nl_im(V-R*(R'*V)); elseif nr==nv then Vr=zeros(n,0); end, ns=0;
  if nv>nr then [q,ns]=schur(Vr'*Af*Vr,part(%nl_dt,1)); Vr=Vr*q; end
  nvg=nr+ns; X=[R Vr]; b=nv; if flag=="st" then b=nvg; elseif flag=="pp" then b=nr; end
  X=X(:,1:b); if b<nv then F=F*(X*X'); if b==0 then F=zeros(m,n); end, end
  // outside: controllable part gets beta, then stable and unstable uncontrollable modes
  if b==0 then N=eye(n,n); else N=%nl_ker(X'); end, noc=b; nos=b;
  if b<n then Af=A+B*F; A2=N'*Af*N; B2=N'*B; R2=%nl_im(B2); for q=1:n, R2=%nl_im([R2 A2*R2]); end, nc=size(R2,2);
    if nc>0 then F=F+%nl_pp(R2'*A2*R2,R2'*B2,beta)*R2'*N'; end, A2=N'*(A+B*F)*N; noc=b+nc; nos=noc; Q=R2;
    if nc<n-b then if nc==0 then Q2=eye(n-b,n-b); else Q2=%nl_ker(R2'); end, [q,ns]=schur(Q2'*A2*Q2,part(%nl_dt,1)); Q=[Q Q2*q]; nos=noc+ns; end, X=[X N*Q]; end
  F=clean(F,1e-13); dims=[nr nvg nv noc nos]; if flag=="st" then dims=[nr nvg noc nos]; elseif flag=="pp" then dims=[nr noc nos]; end
  Z=syslin(%nl_dt,A+B*F,B*U,F,U);
endfunction
//@ abinv|[X, dims, F, U, k, Z] = abinv(Sys [, alpha [, beta [, flag]]])|Output nulling subspace of a state-space system. dims = [dimR, dimVg, dimV, noc, nos]; F is a feedback that makes X(:,1:dimV) invariant with zero output; flag: "ge", "st" or "pp".|[X,dims,F]=abinv(syslin("c",[0 1;0 0],[0;1],[1 0]))
//! A=diag(1:6);A(2,2)=-7;A(5,5)=-9;B=[1,2;0,3;0,4;0,5;0,0;0,0]; C=[zeros(3,3),eye(3,3)];D=[0,1;0,2;0,3]; [X,d,F,U,k,Z]=abinv(syslin("c",A,B,C,D),-1,-2); disp(d), disp(k), V=X(:,1:d(3)); disp(norm((C+D*F)*V)<1e-9 & norm(X(:,d(3)+1:6)'*(A+B*F)*V)<1e-9 & norm(X'*X-eye(6,6))<1e-9) => 1.   2.   3.   4.   5.\n 1.\n T
//! S=ssrand(4,3,7,list("on",2,3,3,5,2)); [X,d,F,U,k,Z]=abinv(S,-1,-2); [A,B,C,D]=abcd(S); X0=X(:,3:5); a=gsort(real(spec(X0'*(A+B*F)*X0))); t=gsort(real(trzeros(S))); disp(norm(a(:)-t(:))<1e-5), e=spec(A+B*F); disp(sum(abs(e+1)<1e-2)), disp(sum(abs(e+2)<1e-2)), H=S*Z; w=horner(H,1.7); disp(norm(w(:,1))<1e-6 & norm(w(:,2:3))>1e-3) => T\n 2.\n 2.\n T
function [X,dims,F,U,k,Z]=abinv(Sys,alfa,beta,flag)
  n=argn(2); if n<2 then alfa=-1; end, if n<3 then beta=-1; end, if n<4 then flag="ge"; end, if type(alfa)==10 then flag=alfa; alfa=-1; end, if type(beta)==10 then flag=beta; beta=-1; end
  if and(flag<>["ge" "st" "pp"]) then error("abinv: flag must be ""ge"", ""st"" or ""pp"""); end
  S=%nl_ss(Sys); %nl_dt=%nl_dom(S); [X,dims,F,U,k,Z]=%nl_abi(S.A,S.B,S.C,S.D,alfa,beta,flag);
endfunction
function z=%nl_tz(S)
  // zeros of a non square system: fixed modes inside the output nulling subspace
  [X,d,F]=abinv(S); if d(3)>d(1) then X0=X(:,d(1)+1:d(3)); z=spec(X0'*(S.A+S.B*F)*X0); else z=[]; end
endfunction
//@ cainv|[X, dims, J, Y, k, Z] = cainv(Sl [, alfa [, beta [, flag]]])|Dual of abinv: smallest (C,A) invariant subspace containing the image of B, with the output injection J. dims = [nd1, nu1, dimS, dimSg, dimN].|[X,dims,J]=cainv(syslin("c",[0 1;0 0],[0;1],[1 0]))
//! A=diag(1:6);A(2,2)=-7;A(5,5)=-9;B=[1,2;0,3;0,4;0,5;0,0;0,0]; C=[zeros(3,3),eye(3,3)];D=[0,1;0,2;0,3]; S=syslin("c",A',C',B',D'); [X,d,J,Y,k]=cainv(S,-1,-2); disp(d), [A,B,C,D]=abcd(S); M=X'*(A+J*C)*X; N=X'*(B+J*D); disp(norm(tril(M(4:6,1:3)))<1e-9 & norm(N(4:6,:))<1e-9), T=Y*D; disp(norm(T(k+1:$,:))<1e-9) => 1.   2.   3.   4.   5.\n T\n T
function [X,dims,J,Y,k,Z]=cainv(Sl,alfa,beta,flag)
  n=argn(2); if n<2 then alfa=-1; end, if n<3 then beta=-1; end, if n<4 then flag="ge"; end, if type(alfa)==10 then flag=alfa; alfa=-1; end, if type(beta)==10 then flag=beta; beta=-1; end
  S=%nl_ss(Sl); [X,d,F,U,k,Z]=abinv(S',beta,alfa,flag); nx=size(X,1); X=X(:,nx:-1:1); dims=nx-d($:-1:1); J=F'; m=size(U,2); Y=U(:,[m-k+1:m 1:m-k])'; Z=Z';
endfunction
//@ ddp|[Closed, F, G] = ddp(Sys, zeroed, B1, D1 [, flag, alfa, beta])|Exact disturbance decoupling: feedback u = F*x+G*w such that the outputs "zeroed" do not depend on w. Closed is the system from w to the other outputs.|
//! rand("seed",0); A=diag(1:6);A(2,2)=-7;A(5,5)=-9;B2=[1,2;0,3;0,4;0,5;0,0;0,0]; C1=[zeros(3,3),eye(3,3)];D12=[0,1;0,2;0,3]; C=[C1;rand(1,6)];D2=[D12;rand(1,2)]; G1=rand(2,3);B1=-B2*G1;D1=[-D12*G1;rand(1,3)]; [K,F,G]=ddp(syslin("c",A,B2,C,D2),1:3,B1,D1,"ge",-1,-2); H=syslin("c",A+B2*F,B1+B2*G,C1+D12*F,D1(1:3,:)+D12*G); disp(norm(horner(H,0.7))<1e-8), disp(size(K)) => T\n 1.   3.
function [Closed,F,G]=ddp(Sys,zeroed,B1,D1,flag,alfa,beta)
  n=argn(2); if n<5 then flag="st"; end, if n<6 then alfa=-1; end, if n<7 then beta=-1; end
  S=%nl_ss(Sys); A=S.A; B2=S.B; C=S.C; D2=S.D; keep=setdiff(1:size(C,1),zeroed); C1=C(zeroed,:); D12=D2(zeroed,:); C2=C(keep,:); D22=D2(keep,:); D11=D1(zeroed,:); D21=D1(keep,:);
  [X,dims,F]=abinv(syslin(%nl_dom(S),A,B2,C1,D12),alfa,beta,flag); select flag, case "ge" then nv=dims(3); case "st" then nv=dims(2); else nv=dims(1); end
  if nv==size(A,1) then P=zeros(0,nv); else P=X(:,nv+1:$)'; end, M=[P*B2;D12]; Q=[P*B1;D11]; G=-pinv(M)*Q; if norm(M*G+Q)>1e-7*max(1,norm(Q)) then warning("ddp: no solution to the disturbance decoupling problem with this flag"); Closed=[]; F=[]; G=[]; return; end
  if length(keep)==0 then Closed=[]; else Closed=syslin(%nl_dom(S),A+B2*F,B1+B2*G,C2+D22*F,D21+D22*G); end
endfunction
//@ ui_observer|[UIobs, J, N] = ui_observer(Sys, reject, C1, D1 [, flag, alfa, beta])|Unknown input observer (u,y) -> zhat of z = C1*x+D1*(w,u), where the inputs "reject" of Sys are unknown.|
//! A=diag([3,-3,7,4,-4,8]); B=[eye(3,3);zeros(3,3)]; C=[0,0,1,2,3,4;0,0,0,0,0,1]; D=[1,2,3;0,0,0]; B=[B,matrix(1:18,6,3)];D=[D,matrix(-(1:6),2,3)]; N1=[-2,-3];C1=-N1*C;D1=-N1*D; [O,J,N]=ui_observer(syslin("c",A,B,C,D),1:3,C1,D1,"ge"); s=0.37; P=syslin("c",A,B,C,D); W=[zeros(3,3) eye(3,3);horner(P,s)]; disp(norm(horner(O,s)*W-horner(syslin("c",A,B,C1,D1),s))<1e-6) => T
function [UIobs,J,N]=ui_observer(Sys,reject,C1,D1,flag,alfa,beta)
  n=argn(2); if n<5 then flag="st"; end, if n<6 then alfa=-1; end, if n<7 then beta=-1; end
  S=%nl_ss(Sys); A=S.A; B=S.B; C2=S.C; D=S.D; known=setdiff(1:size(B,2),reject); [K,F,G]=ddp(S',reject,C1',D1',flag,alfa,beta); if F==[] then UIobs=[]; J=[]; N=[]; return; end
  J=F'; N=G'; UIobs=syslin(%nl_dom(S),A+J*C2,[B(:,known)+J*D(:,known) -J],C1+N*C2,[D1(:,known)+N*D(:,known) -N]);
endfunction
function h=%nl_tf(S)
  // transfer function with its time domain
  if typeof(S)=="state-space" then h=ss2tf(S); elseif typeof(S)=="zpk" then h=zpk2tf(S); else h=S; end, if typeof(h)=="polynomial" | type(h)==1 then h=syslin("c",h,1); end, if h.dt==[] then h=syslin("c",h); end
endfunction
//@ krac2|g = krac2(sys)|Gains g such that sys/.g has two equal real poles (break points of the root locus).|krac2(syslin("c",1/(%s*(%s+2))))
//! disp(krac2(syslin("c",1/(%s*(%s+2))))) => 1.
//! h=syslin("c",352*poly(-5,"s")/poly([0,0,2000,200,25,1],"s","c")); g=krac2(h); r=[]; for k=g(:)', z=roots(h.den+k*h.num); d=abs(z*ones(1,5)-ones(5,1)*z.')+10*eye(5,5); r=[r min(d)]; end, disp(max(r)<1e-3 & g<>[]) => T
function [g,s]=krac2(sys)
  sys=%nl_tf(sys); n=sys.num; d=sys.den; r=roots(n*derivat(d)-derivat(n)*d); g=[]; s=[]; for k=1:length(r), if abs(imag(r(k)))<=1e-7*max(1,abs(r(k))) then x=real(r(k)); v=horner(n,x); if abs(v)>1e-12 then g=[g;-horner(d,x)/v]; s=[s;x]; end, end, end, [g,k]=gsort(g,"g","i"); if g<>[] then s=s(k); end 
endfunction
//@ freson|fr = freson(h)|Resonance frequencies (Hz) where the gain of a one-input one-output system has a local maximum.|freson(syslin("c",1/(1+0.2*%s+%s^2)))
//! disp(abs(freson(syslin("c",1/(1+0.2*%s+%s^2)))*2*%pi-sqrt(1-0.02))<1e-8) => T
//! h=syslin("c",-1+%s,(3+2*%s+%s^2)*(50+0.1*%s+%s^2)); f=freson(h); disp(abs(max(f)-sqrt(50)/2/%pi)<1e-3), hd=dscr(h,0.05); f=freson(hd); disp(abs(max(f)-sqrt(50)/2/%pi)<1e-2) => T\n T
function fr=freson(h)
  h=%nl_tf(h); n=h.num; d=h.den; fr=[];
  if h.dt=="c" then m=%nl_mag2(n); p=%nl_mag2(d); r=roots(derivat(m)*p-m*derivat(p)); for k=1:length(r), if abs(imag(r(k)))<1e-8*max(1,abs(r(k))) & real(r(k))>1e-14 then fr=[fr;sqrt(real(r(k)))/2/%pi]; end, end, T=0;
  else T=h.dt; if type(T)<>1 then T=1; end // gain on a fine grid, then golden refinement
    t=linspace(0,%pi,4001); g=%nl_gz(n,d,t); for k=2:4000, if g(k)>g(k-1) & g(k)>=g(k+1) then a=t(k-1); b=t(k+1); q=(sqrt(5)-1)/2; while b-a>1e-11, x=b-q*(b-a); y=a+q*(b-a); if %nl_gz(n,d,x)>%nl_gz(n,d,y) then b=y; else a=x; end, end, fr=[fr;(a+b)/2/(2*%pi*T)]; end, end, return; end
  // keep the maxima
  k=[]; for q=1:length(fr), w=2*%pi*fr(q); e=1e-3*w; c=abs(horner(h,%i*w)); if c>=abs(horner(h,%i*(w-e))) & c>=abs(horner(h,%i*(w+e))) then k=[k q]; end, end, fr=gsort(fr(k),"g","i"); fr=fr(:);
endfunction
function g=%nl_gz(n,d,t)
  z=exp(%i*t); g=abs(horner(n,z)./horner(d,z));
endfunction
function p=%nl_mag2(q)
  // |q(i*w)|^2 as a polynomial in x=w^2
  c=coeff(q); n=length(c); e=zeros(1,n); o=zeros(1,n); for k=0:n-1, s=(-1)^int(k/2); if modulo(k,2)==0 then e(k/2+1)=s*c(k+1); else o((k-1)/2+1)=s*c(k+1); end, end, a=poly(e,"x","coeff"); b=poly(o,"x","coeff"); p=a*a+poly(0,"x")*b*b;
endfunction
//@ nyquistfrequencybounds|[fmin, fmax] = nyquistfrequencybounds(H, bounds)|Lowest and highest frequencies (Hz) for which the Nyquist locus is inside the rectangle [Rmin Imin;Rmax Imax].|[a,b]=nyquistfrequencybounds(syslin("c",1/(1+%s)),[0.4 -1;2 1])
//! [a,b]=nyquistfrequencybounds(syslin("c",1/(1+%s)),[0.5 -1;2 1]); disp(a), disp(abs(b*2*%pi-1)<1e-6), [a,b]=nyquistfrequencybounds(syslin("c",1/(1+%s)),[-1 -1;0.5 1]); disp(abs(a*2*%pi-1)<1e-6), disp(b), [a,b]=nyquistfrequencybounds(syslin("c",1/(1+%s)),[5 5;6 6]); disp(a) => 0.\n T\n T\n Inf\n []
function [fmin,fmax]=nyquistfrequencybounds(H,bounds)
  S=%nl_ss(H); c=%nl_dom(S)=="c"; if c then f=[0 logspace(-6,8,2801)]; else T=1; if type(S.dt)==1 then T=S.dt; end, f=linspace(0,0.5/T,2001); end
  v=[]; for k=1:length(f), v=[v %nl_inr(S,f(k),bounds,c)]; end, i=find(v); if i==[] then fmin=[]; fmax=[]; return; end
  a=i(1); b=i($); if a==1 then fmin=f(1); else fmin=%nl_bis(S,f(a-1),f(a),bounds,c); end, if b==length(f) then if c then fmax=%inf; else fmax=f(b); end, else fmax=%nl_bis(S,f(b+1),f(b),bounds,c); end
endfunction
function r=%nl_bis(S,o,i,b,c)
  for k=1:60, m=(o+i)/2; if %nl_inr(S,m,b,c) then i=m; else o=m; end, end, r=i;
endfunction
function t=%nl_inr(S,f,b,c)
  if c then z=2*%i*%pi*f; else T=1; if type(S.dt)==1 then T=S.dt; end, z=exp(2*%i*%pi*f*T); end
  M=z*eye(S.A)-S.A; if size(S.A,1)==0 then g=S.D; elseif rcond(M)<1e-15 then g=%inf*ones(S.D); else g=S.C*(M\S.B)+S.D; end, t=or(real(g)>=b(1,1)&real(g)<=b(2,1)&imag(g)>=b(1,2)&imag(g)<=b(2,2));
endfunction
//@ svplot|SVM = svplot(sl [, w])|Singular values of the frequency response at the pulsations w: one column per frequency.|svplot(syslin("c",-1,1,1,0),[0 1])
//! disp(svplot(syslin("c",-1,1,1,0),[0 1])) => 1.   0.7071068
//! disp(size(svplot(ssrand(2,2,4)))) => 2.   50.
function SVM=svplot(sl,w)
  S=%nl_ss(sl); c=%nl_dom(S)=="c"; T=1; if ~c & type(S.dt)==1 then T=S.dt; end, if argn(2)<2 then if c then w=logspace(-3,3); else w=logspace(-3,log10(%pi)); end, end
  SVM=[]; for k=1:length(w), if c then z=%i*w(k); else z=exp(%i*w(k)*T); end, g=horner(S,z); if length(g)==1 then s=abs(g); else s=svd(g); end, SVM=[SVM s(:)]; end
endfunction
//@ plzr|plzr(sl)|Pole-zero plot of a linear system.|plzr(syslin("c",(1+%s)/(1+%s+%s^2)))
//! hold("on"); clf(); plzr(syslin("c",(1+%s)/(1+%s+%s^2))); disp(length(gca().children)>=2) => T
function plzr(sl)
  S=%nl_ss(sl); p=spec(S.A); z=trzeros(S); plot(real(p),imag(p),"x"); l=["Poles"]; if z<>[] then plot(real(z),imag(z),"o"); l=["Poles" "Zeros"]; end
  if %nl_dom(S)<>"c" then t=linspace(0,2*%pi,100); plot(cos(t),sin(t),"--"); end, xgrid(); xlabel("Real axis"); ylabel("Imaginary axis"); title("Transmission zeros and poles"); legend(l);
endfunction
//@ bode_asymp|bode_asymp(sl [, wmin, wmax])|Adds the asymptotes of the gain and phase to a Bode plot, for pulsations wmin to wmax (rad/s).|h=syslin("c",10/(1+%s)); clf(); bode(h,0.01,100); bode_asymp(h)
//! [w,g]=%nl_asy(syslin("c",10/(1+%s)),0.01,100); disp(w), disp(g) => 0.01   1.   100.\n 20.   20.  -20.
//! h=syslin("c",10/(1+%s)); clf(); bode(h,0.01,100); n=length(gcf().children); bode_asymp(h); disp(length(gcf().children)==n) => T
function bode_asymp(sl,wmin,wmax)
  if argn(2)<3 then wmin=2*%pi*1e-3; wmax=2*%pi*1e3; end, S=%nl_tf(sl); f=gcf(); c=f.children;
  for k=1:size(S,"*"), if size(S,"*")==1 then h=S; else h=S(k); end, [w,g,wp,p]=%nl_asy(h,wmin,wmax); u=1/(2*%pi);
    if length(c)>=2 then subplot(2,1,1); plot(w*u,g,"--"); subplot(2,1,2); plot(wp*u,p,"--"); else plot(w*u,g,"--"); end, end
endfunction
function [w,g,wp,p]=%nl_asy(h,wmin,wmax)
  // piecewise linear gain (dB) and stepwise phase (degrees)
  z=roots(h.num); q=roots(h.den); cn=coeff(h.num); cd=coeff(h.den); k0=cn(max(find(cn<>0)))/cd(max(find(cd<>0))); e=1e-10; r=[abs(z(:));abs(q(:))]; s=[ones(z(:));-ones(q(:))]; b=gsort(unique(clean(r(r>e))),"g","i"); b=b(:)'; b=b(b>wmin&b<wmax); w=[wmin b wmax]; g=[];
  for x=w, v=20*log10(abs(k0)); for j=1:length(r), v=v+s(j)*20*log10(max(r(j),x)); end, g=[g v]; end
  if argn(1)>2 then wp=[]; p=[]; for j=1:length(w)-1, x=sqrt(w(j)*w(j+1)); a=0; if k0<0 then a=-180; end, y=[z(:);q(:)]; for l=1:length(y), if r(l)<x then a=a+90*s(l); else if real(y(l))>0 then a=a+180*s(l); end, end, if r(l)<x & real(y(l))>0 then a=a+0; end, end, wp=[wp w(j) w(j+1)]; p=[p a a]; end, end
endfunction
//@ linmeq|X = linmeq(1, A, B, C [, flag, trans]) or X = linmeq(2 or 3, A, C [, flag, trans])|Sylvester (1), Lyapunov (2) and Cholesky-factor Lyapunov (3) equations; flag(1) = 1 selects the discrete form, trans the transposition.|linmeq(2,[-1 0;0 -2],[2 0;0 4])
//! rand("seed",0); A=rand(5,5);B=rand(4,4);C=rand(5,4); X=linmeq(1,A,B,C); Y=linmeq(1,A,B,C,[1 0 0]); Z=linmeq(1,A,B,C,[0 0 0],2); disp(norm(A*X+X*B-C)<1e-9 & norm(A*Y*B+Y-C)<1e-9 & norm(A'*Z+Z*B-C)<1e-9) => T
//! rand("seed",0); A=rand(5,5);C=rand(5,5);C=C+C'; X=linmeq(2,A,C); Y=linmeq(2,A,C,[1 0]); disp(norm(A'*X+X*A-C)<1e-9 & norm(A'*Y*A-Y-C)<1e-9), A=A-(max(real(spec(A)))+1)*eye(5,5); X=linmeq(3,A,C); disp(norm(A'*X'*X+X'*X*A+C'*C)<1e-8), A=A/(1.5*max(abs(spec(A)))); X=linmeq(3,A,C,[1 0]); disp(norm(A'*X'*X*A-X'*X+C'*C)<1e-8) => T\n T\n T
function [X,sep]=linmeq(task,A,B,C,flag,trans,sch)
  n=argn(2);
  if task==1 then if n<5 then flag=0; end, if n<6 then trans=0; end, if trans==1|trans==2 then A=A'; end, if trans==1|trans==3 then B=B'; end
    p=size(A,1); m=size(B,1); if argn(1)<2 then K=[]; elseif flag(1)==0 then K=eye(m,m).*.A+B.'.*.eye(p,p); else K=B.'.*.A+eye(p*m,p*m); end, if flag(1)==0 then X=sylv(A,B,C,"c"); else X=sylv(A,B,C,"d"); end, if argn(1)>1 then sep=min(svd(K)); end, return; end
  // tasks 2 and 3: arguments are (task, A, C, flag, trans)
  if n<5 then tr=0; else tr=flag; end, if n<4 then fl=0; else fl=C; end, C=B; if tr==1 then A=A'; end, p=size(A,1); I=eye(p,p);
  if argn(1)>1 then if fl(1)==0 then K=I.*.A'+A'.*.I; else K=A'.*.A'-eye(p*p,p*p); end, sep=min(svd(K)); end
  if task==2 then if fl(1)==0 then X=sylv(A',A,C,"c"); else X=sylv(-A',A,-C,"d"); end, return; end
  if task<>3 then error("linmeq: task must be 1, 2 or 3"); end, if tr==1 then Q=C*C'; else Q=C'*C; end
  e=spec(A); if fl(1)==0 & max(real(e))>=0 | fl(1)<>0 & max(abs(e))>=1 then error("linmeq: A must be stable for task 3"); end
  if fl(1)==0 then P=-sylv(A',A,Q,"c"); else P=sylv(-A',A,Q,"d"); end, P=(P+P')/2; if tr==1 then w=chol(P(p:-1:1,p:-1:1)); X=w(p:-1:1,p:-1:1)'; X=X'; X=chol(P)'; else X=chol(P); end
endfunction
//@ mucomp|[BOUND, D, G] = mucomp(Z, K, T)|Upper bound of the structured singular value of a complex matrix. K: block sizes; T: 1 for a real block, 2 for a complex block.|mucomp([1 2;3 4]+0*%i,[1 1],[2 2])
//! disp(abs(mucomp([1 2;3 4]+0*%i,[1 1],[2 2])-max(abs(spec([1 2;3 4]))))<1e-3), disp(abs(mucomp([1 2;3 4]+0*%i,2,2)-norm([1 2;3 4]))<1e-6) => T\n T
//! Z=[-1+%i*6,2-%i*3,3+%i*8,3+%i*8,-5-%i*9,-6+%i*2;4+%i*2,-2+%i*5,-6-%i*7,-4+%i*11,8-%i*7,12-%i;5-%i*4,-4-%i*8,1-%i*3,-6+%i*14,2-%i*5,4+%i*16]; Z=[Z;Z]; [B,D,G]=mucomp(Z,[1,1,2,1,1],[1,1,2,2,2]); disp(abs(B-41.7475)<0.02), H=Z'*diag(D)^2*Z+%i*(diag(G)*Z-Z'*diag(G))-B^2*diag(D)^2; disp(max(real(spec(H)))<1e-4*B^2) => T\n T
function [BOUND,D,G]=mucomp(Z,K,T)
  n=size(Z,1); K=K(:)'; T=T(:)'; m=length(K); if sum(K)<>n | length(T)<>m then error("mucomp: the block sizes must add up to the size of Z"); end, if or(T==1&K>1) then error("mucomp: real blocks must have size 1"); end
  if m==1 & T(1)==2 then BOUND=norm(Z); D=ones(1,n); G=zeros(1,n); return; end
  E=zeros(n,m); s=0; for k=1:m, E(s+1:s+K(k),k)=1; s=s+K(k); end, r=find(T==1); x=0*ones(m-1+length(r),1);
  // smoothed largest eigenvalue, sharpened step by step, minimized by BFGS
  if x<>[] then for t=[5 30 200 1500 10000 60000], H=eye(length(x),length(x)); [f,g]=%nl_mu(x,t);
    for it=1:300, p=-H*g; if p'*g>=0 then H=eye(H); p=-g; end, a=1; ok=%f; for q=1:40, y=x+a*p; [f1,g1]=%nl_mu(y,t); if f1<=f+1e-4*a*(p'*g) then ok=%t; break; end, a=a/2; end, if ~ok then break; end
      s=y-x; w=g1-g; d=f-f1; x=y; f=f1; g=g1; c=s'*w; if c>1e-14 then V=eye(H)-s*w'/c; H=V*H*V'+s*s'/c; end, if d<1e-10*abs(f) then break; end, end, end, end
  [f,g,l]=%nl_mu(x,1e9); BOUND=sqrt(max(l,0)); D=exp(E*[0;x(1:m-1)])'; G=zeros(1,n); if r<>[] then h=E(:,r)*x(m:$); G=(h'.*D.^2)*norm(Z); end
endfunction
function [f,g,l]=%nl_mu(x,t)
  // H(d,h) = Zd'*Zd + i*(Gd*Zd-Zd'*Gd), eigenvalues relative to norm(Z)^2
  d=exp(E*[0;x(1:m-1)]); c=norm(Z); W=(d*(1 ./d)').*Z; y=zeros(n,1); if r<>[] then y=E(:,r)*x(m:$)*c; end
  P=(y*ones(1,n)).*W; M=W'*W+%i*(P-P'); M=(M+M')/2; [U,L]=spec(M); L=real(diag(L)); l=max(L); u=(L-l)/c^2*t; e=exp(u); q=e/sum(e); f=l/c^2+log(sum(e))/t;
  A=W*U; g=0*x; for k=1:n, if q(k)>1e-14 then a=A(:,k); b=U(:,k); // derivatives for log d and h
      gd=2*abs(a).^2-2*real(conj(b).*(W'*a)); z1=%i*(conj(b).*y.*a); gd=gd+2*real(z1)-2*real(%i*(conj(W'*(y.*b)).*b)); g(1:m-1)=g(1:m-1)+q(k)*(E(:,2:m)'*gd)/c^2;
      if r<>[] then gh=2*real(%i*conj(b).*a)*c; g(m:$)=g(m:$)+q(k)*(E(:,r)'*gh)/c^2; end, end, end
endfunction
