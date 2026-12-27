//@ cat:Control systems III
//@ cont_mat/obsv_mat|cont_mat(A, B)|Controllability matrix [B A*B ...] and observability matrix [C; C*A; ...]; both also accept a linear system.|cont_mat([0 1;0 0],[0;1])
//! disp(cont_mat([0 1;0 0],[0;1])) => 0.   1.
//! disp(obsv_mat([0 1;0 0],[1 0])) => 0.   1.
function c=cont_mat(a,b)
  if argn(2)==1 then b=a.B; a=a.A; end
  c=b; t=b; for k=2:size(a,1), t=a*t; c=[c t]; end
endfunction
function o=obsv_mat(a,c)
  if argn(2)==1 then c=a.C; a=a.A; end
  o=c; t=c; for k=2:size(a,1), t=t*a; o=[o;t]; end
endfunction
function X=%nl_lyap(A,Q,dom)
  n=size(A,1); I=eye(n,n); q=matrix(Q,n*n,1);
  if dom=="c" then X=matrix(-(kron(I,A)+kron(conj(A),I))\q,n,n); else X=matrix((eye(n*n,n*n)-kron(conj(A),A))\q,n,n); end
  X=(X+X')/2;
endfunction
function d=%nl_dom(S)
  d="c"; if typeof(S)=="rational" | typeof(S)=="state-space" then t=S.dt; if type(t)==10 then d=t; elseif length(t)>0 then d="d"; end, end
endfunction
function S=%nl_ss(S)
  if typeof(S)<>"state-space" then S=tf2ss(S); end
endfunction
//@ ctr_gram/obs_gram|ctr_gram(sys)|Controllability and observability gramians of a stable system.|ctr_gram(syslin("c",-1,1,1,0))
//! disp(ctr_gram(syslin("c",-1,1,1,0))) => 0.5
//! disp(obs_gram(syslin("c",-1,1,2,0))) => 2.
function G=ctr_gram(a,b,dom)
  if argn(2)==1 then S=%nl_ss(a); dom=%nl_dom(a); a=S.A; b=S.B; elseif argn(2)<3 then dom="c"; end
  G=%nl_lyap(a,b*b',dom);
endfunction
function G=obs_gram(a,c,dom)
  if argn(2)==1 then S=%nl_ss(a); dom=%nl_dom(a); a=S.A; c=S.C; elseif argn(2)<3 then dom="c"; end
  G=%nl_lyap(a',c'*c,dom);
endfunction
//@ balreal|[slb, U] = balreal(sys)|Balanced realization: both gramians become the same diagonal matrix.|balreal(tf2ss(syslin("c",1/((%s+1)*(%s+2)))))
//! S=balreal(tf2ss(syslin("c",1/((%s+1)*(%s+2))))); disp(norm(ctr_gram(S)-obs_gram(S))<1e-8) => T
function [B,U]=balreal(S)
  S=%nl_ss(S); R=chol(ctr_gram(S)); [V,D,W]=svd(R*obs_gram(S)*R'); s=diag(D).^(1/4); U=R'*V*diag(ones(s)./s); Ui=inv(U);
  B=syslin(%nl_dom(S),Ui*S.A*U,Ui*S.B,S.C*U,S.D);
endfunction
//@ h2norm|h2norm(sys)|H2 norm of a stable strictly proper system.|h2norm(syslin("c",1/(%s+1)))
//! disp(abs(h2norm(syslin("c",1/(%s+1)))-sqrt(0.5))<1e-10) => T
function n=h2norm(S)
  S=%nl_ss(S); n=sqrt(sum(diag(S.C*ctr_gram(S)*S.C')));
endfunction
//@ h_norm/linfn/dhnorm|[g, w] = h_norm(sys)|H-infinity norm: the largest gain over all frequencies.|h_norm(syslin("c",1/(%s^2+0.2*%s+1)))
//! S=syslin("c",1/(%s^2+0.2*%s+1)); disp(abs(linfn(S)-h_norm(S))<1d-3), disp(abs(dhnorm(syslin("d",1/(%z-0.5)))-2)<1d-2) => T\n T
//! g=h_norm(syslin("c",1/(%s^2+0.2*%s+1))); disp(abs(g-1/(0.2*sqrt(1-0.01)))<1e-4) => T
function [g,wm]=h_norm(S,tol)
  T=%nl_ss(S); d=%nl_dom(S); if d=="c" then w=[0 logspace(-4,5,900)]; else w=linspace(0,%pi,900); end
  h=zeros(w); for k=1:length(w), h(k)=%nl_gain(T,w(k),d); end
  [g,k]=max(h); a=w(max(1,k-1)); b=w(min(length(w),k+1)); r=(sqrt(5)-1)/2;
  for q=1:60, c=b-r*(b-a); e=a+r*(b-a); if %nl_gain(T,c,d)>%nl_gain(T,e,d) then b=e; else a=c; end, end
  wm=(a+b)/2; g=max(g,%nl_gain(T,wm,d));
endfunction
function g=%nl_gain(T,w,d)
  if d=="c" then z=%i*w; else z=exp(%i*w); end
  n=size(T.A,1); g=norm(T.C*((z*eye(n,n)-T.A)\T.B)+T.D);
endfunction
function [g,w]=linfn(S,tol)
  [g,w]=h_norm(S);
endfunction
function g=dhnorm(S,tol,normax)
  g=h_norm(S);
endfunction
//@ damp|[wn, z] = damp(sys)|Natural frequencies and damping factors of the poles of a system, a polynomial or a list of roots.|[wn,z]=damp(%s^2+0.4*%s+4)
//! [wn,z]=damp(%s^2+0.4*%s+4); disp(z(1)) => 0.1
function [wn,z]=damp(S,dt)
  if type(S)==1 then p=S(:); elseif typeof(S)=="polynomial" then p=roots(S); elseif typeof(S)=="state-space" then p=spec(S.A); else p=roots(denom(S)); end
  wn=abs(p); z=-real(p)./wn;
endfunction
//@ dbphi|[db, phi] = dbphi(repf)|Decibels and phase in degrees of a complex response.|[d,p]=dbphi(10*%i)
//! [d,p]=dbphi(10*%i); disp([d p]) => 20.   90.
function [db,phi]=dbphi(r)
  db=20*log10(abs(r)); phi=atan(imag(r),real(r))*180/%pi;
endfunction
//@ kpure|K = kpure(sys)|Gains for which the closed loop has purely imaginary poles.|kpure(syslin("c",1/(%s*(%s+1)*(%s+2))))
//! disp(abs(kpure(syslin("c",1/(%s*(%s+1)*(%s+2))))-6)<1e-6) => T
//! [K,Y]=kpure(syslin("c",1/(%s*(%s+1)*(%s+2)))); disp(K), disp(clean(abs(imag(Y))-sqrt(2),1d-6)) => 6.\n 0.
function [K,Y]=kpure(S)
  n=coeff(numer(S)); d=coeff(denom(S)); m=max(length(n),length(d)); n(m+1)=0; d(m+1)=0;
  Rn=0;In=0;Rd=0;Id=0; w=poly(0,"w");
  for k=0:m, q=%i^k; Rn=Rn+real(q)*n(k+1)*w^k; In=In+imag(q)*n(k+1)*w^k; Rd=Rd+real(q)*d(k+1)*w^k; Id=Id+imag(q)*d(k+1)*w^k; end
  P=Rd*In-Id*Rn; K=[]; Y=[]; if degree(P)<1 then return; end
  r=roots(P);
  for k=1:length(r), if abs(imag(r(k)))<1e-6*(1+abs(r(k))) & real(r(k))>1e-8 then x=real(r(k)); nn=horner(Rn,x)+%i*horner(In,x); if abs(nn)>1e-12 then g=real(-(horner(Rd,x)+%i*horner(Id,x))/nn); if g>0 then K=[K g]; Y=[Y %i*x]; end, end, end, end
endfunction
//@ lft|lft(P, r, K)|Linear fractional transformation of a constant matrix P (r = [ny nu] of the inner channel) with a gain K.|lft([1 2;3 4],[1 1],0.1)
//! disp(lft([1 2;3 4],[1 1],0.1)) => 2.
function M=lft(P,r,K)
  [n,m]=size(P); a=1:n-r(1); b=1:m-r(2); c=n-r(1)+1:n; d=m-r(2)+1:m; M=P(a,b)+P(a,d)*K*inv(eye(r(1),r(1))-P(c,d)*K)*P(c,b);
endfunction
//@ ltitr/rtitr|[X, xf] = ltitr(A, B, U [,x0])|States of x(k+1)=A*x(k)+B*u(k), one column per step; rtitr(num,den,u) is the output of a discrete transfer function.|ltitr(0.5,1,[1 1 1])
//! disp(ltitr(0.5,1,[1 1 1])) => 0.    1.    1.5
//! disp(rtitr(1+0*%z,%z-0.5,[1 1 1])) => 0.     1.     1.5    1.75
function [X,xf]=ltitr(A,B,U,x0)
  n=size(A,1); if argn(2)<4 then x0=zeros(n,1); end
  x=x0; X=zeros(n,size(U,2)); for k=1:size(U,2), X(:,k)=x; x=A*x+B*U(:,k); end, xf=x;
endfunction
//! z=%z; y=rtitr(1,1+z,ones(1,9),1,0); disp(y) => 1. 0. 1. 0. 1. 0. 1. 0. 1. 0.
//! z=%z; d=(1+z)*diag([1 0.5]); y=rtitr([1 3 1;2 4 1],d,ones(3,10)); disp(y(:,1:4)) => 0. 5. 0. 5.\n 0. 14. 0. 14.
function y=rtitr(num,den,u,up,yp)
  if size(num,"*")>1|size(den,"*")>1|argn(2)>3 then
    p=size(den,1); [l,m]=size(num); if type(num)==1 then num=num*den(1)^0; end, if size(den,"*")==1 & l>1 then den=den*eye(l,l); p=l; end
    // Dn*y(k+n)+...+D0*y(k) = Nm*u(k+m)+...+N0*u(k)
    n=max(degree(den)); q=max(degree(num)); D=list(); for j=0:n, D(j+1)=matrix(coeff(den,j),p,p); end, Nk=list(); for j=0:q, Nk(j+1)=matrix(coeff(num,j),p,m); end
    if argn(2)<5 then up=zeros(m,n); yp=zeros(p,n); end, h=size(up,2); U=[zeros(m,max(n-h,0)) up u]; Y=[zeros(p,max(n-size(yp,2),0)) yp]; o=size(U,2)-size(u,2)-n; N=size(u,2)+n-q; if argn(2)>4 then N=size(u,2)+n-q; end
    Y=Y(:,$-n+1:$); U=U(:,o+1:$); Z=Y; first=0; if argn(2)<5 then Y=zeros(p,n); Z=Y; end
    for k=1:size(U,2)-q, r=zeros(p,1); for j=0:q, r=r+Nk(j+1)*U(:,k+j); end, for j=0:n-1, r=r-D(j+1)*Z(:,k+j); end, Z=[Z D(n+1)\r]; end
    y=Z(:,n+1:$); if argn(2)<5 then U0=[zeros(m,2*n) u]; W=zeros(p,n); for k=1:size(U0,2)-q, r=zeros(p,1); for j=0:q, r=r+Nk(j+1)*U0(:,k+j); end, for j=0:n-1, r=r-D(j+1)*W(:,k+j); end, W=[W D(n+1)\r]; end, y=W(:,2*n+1-0:$); y=y(:,$-(size(u,2)+n-q)+1:$); end
    return
  end
  a=coeff(den); b=coeff(num); n=length(a)-1; m=length(b)-1; N=length(u); y=zeros(1,N+n-m);
  for k=1:N+n-m, s=0; for j=0:m, i=k-n+j; if i>=1 & i<=N then s=s+b(j+1)*u(i); end, end, for j=0:n-1, i=k-n+j; if i>=1 then s=s-a(j+1)*y(i); end, end, y(k)=s/a(n+1); end
endfunction
//@ st_ility/dt_ility|[ns, nc, U, Slo] = st_ility(sys) or [k, n, U, Sld] = dt_ility(sys)|Dimensions of the stabilizable and controllable subspaces with a basis U, or of the undetectable and unobservable ones.|[ns,nc,U]=st_ility(syslin("c",-1,0,1,0))
//! disp(st_ility(syslin("c",[1 0;0 -1],[0;1],[1 1],0))) => 1.
function [ns,nc,U,Slo]=st_ility(S,tol)
  S=%nl_ss(S); A=S.A; n=size(A,1); [nc,U]=contr(A,S.B); r=nc+1:n; V=U(:,r); [ns,W]=%nl_stab(V'*A*V,S.dt); U=[U(:,1:nc) V*W]; ns=ns+nc;
  Slo=syslin(S.dt,U'*A*U,U'*S.B,S.C*U,S.D);
endfunction
//! [k,n,U]=dt_ility(syslin("c",[1 0 0;0 2 0;0 0 -1],[1;1;1],[1 0 0],0)); disp([k n]), disp(abs(U(2,1))) => 1.   2.\n 1.
function [k,n,U,Sld]=dt_ility(S,tol)
  S=%nl_ss(S); A=S.A; m=size(A,1); [n,U]=unobs(A,S.C); r=1:n; V=U(:,r); [s,W]=%nl_stab(V'*A*V,S.dt,%t); k=n-s; U=[V*W U(:,n+1:m)];
  Sld=syslin(S.dt,U'*A*U,U'*S.B,S.C*U,S.D);
endfunction
// orthogonal basis whose first s vectors span the stable invariant subspace (or, with last=%t, the unstable one)
function [s,W]=%nl_stab(A,d,last)
  n=size(A,1); s=0; W=eye(n,n); if n==0 then W=[]; return; end
  I=eye(n,n); e=spec(A); if d=="c" then st=real(e)<-1e-12; Z=A; else st=abs(e)<1-1e-12; Z=(A-I)*pinv(A+I); end
  s=sum(bool2s(st)); if s==0 | s==n then return; end
  if d=="c" & min(abs(real(e)))<1e-12 then Z=A-1e-9*norm(A)*I; end
  for k=1:100, Y=(Z+inv(Z))/2; q=norm(Y-Z,1); Z=Y; if q<1e-14*norm(Z,1) then break; end, end
  if argn(2)>2 then [W,t,v]=svd(I+Z); else [W,t,v]=svd(I-Z); end
endfunction
//@ contr/unobs|[n, U] = contr(A, B)|Controllable subspace: its dimension and an orthonormal basis; unobs(A,C) gives the unobservable subspace.|contr([1 0;0 2],[1;0])
//! disp(contr([1 0;0 2],[1;0])) => 1.
//! disp(unobs([1 0;0 2],[1 0])) => 1.
function [n,U]=contr(A,B,tol)
  [W,n]=rowcomp(cont_mat(A,B)); U=W';
endfunction
function [n,U]=unobs(A,C,tol)
  [W,k]=colcomp(obsv_mat(A,C)); m=size(A,1); n=m-k; U=[W(:,k+1:m) W(:,1:k)];
endfunction
//@ abcd|[A,B,C,D] = abcd(sys)|State-space matrices of a system.|[A,B,C,D]=abcd(syslin("c",-1,1,1,0))
//! [A,B,C,D]=abcd(syslin("c",-1,2,3,4)); disp([A B C D]) => -1.   2.   3.   4.
function [A,B,C,D]=abcd(S)
  S=%nl_ss(S); A=S.A; B=S.B; C=S.C; D=S.D;
endfunction
//@ syssize|[r, nx] = syssize(sys)|Outputs, inputs and states of a system.|[r,n]=syssize(syslin("c",-1,1,1,0))
//! [r,n]=syssize(syslin("c",-1,1,1,0)); disp([r n]) => 1.   1.   1.
function [r,nx]=syssize(S)
  S=%nl_ss(S); r=[size(S.C,1) size(S.B,2)]; nx=size(S.A,1);
endfunction
//@ ricc|X = ricc(A, B, C, "cont" or "disc")|Stabilizing solution of A'*X+X*A-X*B*X+C=0, or of the discrete Riccati equation.|ricc(1,1,1,"cont")
//! disp(abs(ricc(1,1,1,"cont")-(1+sqrt(2)))<1e-9) => T
function X=ricc(A,B,C,typ)
  n=size(A,1); if typ=="disc" then P=A'; Q=eye(n,n); X=C; for k=1:500, Y=A'*X*inv(Q+B*X)*A+C; if norm(Y-X)<1e-13*(1+norm(X)) then break; end, X=Y; end, X=Y; return; end
  H=[A -B;-C -A']; [v,d]=spec(H); k=find(real(diag(d))<0); V=v(:,k); X=real(V(n+1:2*n,:)*inv(V(1:n,:))); X=(X+X')/2;
endfunction
//@ gcare/gfare|[X, F] = gcare(sys)|Control and filter Riccati solutions used in normalized coprime factorization.|gcare(syslin("c",-1,1,1,0))
//! A=[0 1;-2 -3]; C=[1 1]; [Z,H]=gfare(syslin("c",A,[0;1],C,0)); disp(norm(A*Z+Z*A'-Z*C'*C*Z+[0;1]*[0 1])<1d-8), disp(norm(H+Z*C')<1d-8) => T\n T
//! disp(abs(gcare(syslin("c",0,1,1,0))-1)<1e-9) => T
function [X,F]=gcare(S)
  S=%nl_ss(S); n=size(S.D'*S.D,1); R=inv(eye(n,n)+S.D'*S.D); A=S.A-S.B*R*S.D'*S.C; m=size(S.D,1);
  X=ricc(A,S.B*R*S.B',S.C'*inv(eye(m,m)+S.D*S.D')*S.C,"cont"); F=-R*(S.D'*S.C+S.B'*X);
endfunction
function [Z,H]=gfare(S)
  S=%nl_ss(S); [Z,F]=gcare(syslin("c",S.A',S.C',S.B',S.D')); H=F';
endfunction
//@ cls2dls|sl1 = cls2dls(sys, T)|Discrete system by the bilinear (Tustin) transform with sampling period T.|cls2dls(syslin("c",-1,1,1,0),0.1)
//! S=cls2dls(syslin("c",-1,1,1,0),0.2); disp(abs(S.A-0.9/1.1)<1e-12) => T
function D=cls2dls(S,T)
  S=%nl_ss(S); n=size(S.A,1); I=eye(n,n); M=inv(I-S.A*T/2); D=syslin(T,M*(I+S.A*T/2),M*S.B*sqrt(T),S.C*M*sqrt(T),S.D+S.C*M*S.B*T/2);
endfunction
//@ invsyslin|invsyslin(sys)|Inverse of a system whose D matrix is invertible.|invsyslin(syslin("c",-1,1,1,1))
//! S=invsyslin(syslin("c",-1,1,1,1)); disp([S.A S.D]) => -2.   1.
function T=invsyslin(S)
  E=inv(S.D); T=syslin(%nl_dom(S),S.A-S.B*E*S.C,S.B*E,-E*S.C,E);
endfunction
//@ markp2ss|S = markp2ss(M, n, ny, nu)|State-space realization from Markov parameters [C*B C*A*B ...] by the Ho-Kalman method.|markp2ss([1 0.5 0.25 0.125],1,1,1)
//! S=markp2ss([1 0.5 0.25 0.125],1,1,1); disp(abs(S.A-0.5)<1e-10) => T
function S=markp2ss(M,n,ny,nu)
  k=int(size(M,2)/nu/2); H=[]; K=[]; if k*min(ny,nu)<n | size(M,2)<2*k*nu then M=[M zeros(ny,nu)]; k=int(size(M,2)/nu/2); end
  for i=1:k, r=[]; q=[]; for j=1:k, a=(i+j-2)*nu; r=[r M(:,a+1:a+nu)]; q=[q M(:,a+nu+1:a+2*nu)]; end, H=[H;r]; K=[K;q]; end
  [U,s,V]=svd(H); n=min([n size(H)]); R=sqrt(s(1:n,1:n)); O=U(:,1:n)*R; Q=R*V(:,1:n)'; A=pinv(O)*K*pinv(Q); S=syslin("d",A,Q(:,1:nu),O(1:ny,:),zeros(ny,nu));
endfunction
//@ imrep2ss|S = imrep2ss(v)|State-space realization of a scalar impulse response v (v(1) is D*0, v(2) = C*B ...).|imrep2ss([0 1 0.5 0.25 0.125 0.0625])
//! S=imrep2ss([0 1 0.5 0.25 0.125 0.0625]); disp(abs(S.A(1,1)-0.5)<1e-8) => T
function S=imrep2ss(v)
  w=v(2:$); k=int(length(w)/2); n=max(1,rank(hank(k,k,w))); S=markp2ss(w,n,1,1);
endfunction
//@ sgrid/zgrid|sgrid()|Lines of constant damping and natural frequency for the s plane or the z plane.|sgrid()
//! clf(); zgrid(); disp(size(gca().children,"*")>3) => T
//! clf(); sgrid("red"); disp(gca().children(1).foreground==color("red")), clf(); zgrid([0 0.5],1,["blue" "red"]); disp(size(gca().children,"*")>=3) => T\n T
//! clf(); sgrid(); a=gca(); disp(length(a.children)>5) => T
function varargout=%nl_grid(L)
  // damping, frequencies, colors and "new" in any call of sgrid and zgrid
  z=[]; w=[]; co=[]; p=0;
  for k=1:length(L), v=L(k); if type(v)==10 then if or(v=="new") then delete(gca().children); else co=[]; for q=matrix(v,1,-1), co=[co color(q)]; end, end, else p=p+1; if p==1 then z=v; elseif p==2 then w=v; else co=v; end, end, end
  if co==[] then co=color("gray60"); end, varargout=list(z,w,co);
endfunction
function sgrid(varargin)
  [z,w,co]=%nl_grid(varargin);
  held__=ishold(); hold("on");
  if z==[] then z=0:0.2:0.8; end
  if w==[] then w=1:5; end
  m=max(w); for q=z, t=%pi/2+asin(q); e=plot([0 m*cos(t)],[0 m*sin(t)],":"); e.foreground=co($); e=plot([0 m*cos(t)],[0 -m*sin(t)],":"); e.foreground=co($); end
  t=linspace(%pi/2,3*%pi/2,60); for q=w, e=plot(q*cos(t),q*sin(t),":"); e.foreground=co(1); end
  if ~held__ then hold("off"); end
endfunction
function zgrid(varargin)
  [z,w,co]=%nl_grid(varargin);
  held__=ishold(); hold("on");
  if z==[] then z=0:0.2:0.8; end
  if w==[] then w=%pi*(0.2:0.2:1); end
  t=linspace(0,2*%pi,120); plot(cos(t),sin(t),"k-");
  for q=z, r=linspace(0,%pi/sqrt(1-q^2),60); p=exp((-q+%i*sqrt(1-q^2))*r); e=plot(real(p),imag(p),":"); e.foreground=co($); e=plot(real(p),-imag(p),":"); e.foreground=co($); end
  for q=w, r=linspace(0,1,40); p=exp((-r+%i*sqrt(1-r.^2))*q); e=plot(real(p),imag(p),":"); e.foreground=co(1); e=plot(real(p),-imag(p),":"); e.foreground=co(1); end
  if ~held__ then hold("off"); end
endfunction
