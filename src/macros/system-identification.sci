//@ cat:System identification and conversions
//@ armac|ar = armac(a, b, d, ny, nu, sig)|ARMAX process A(z^-1)y = B(z^-1)u + D(z^-1)*sig*e as a tlist of type "ar" with the fields a, b, d, ny, nu, sig.|ar=armac([1 -0.5],[0 1],1,1,1,0.1)
//! ar=armac([1,2],[3,4],1,1,1,1); disp(ar("a")), disp(ar.sig) => 1.   2.\n 1.
function ar=armac(a,b,d,ny,nu,sig)
  ar=tlist(["ar","a","b","d","ny","nu","sig"],a,b,d,ny,nu,sig);
endfunction
//@ arma2p/armap2p|[A, B, D] = arma2p(ar)|Polynomial matrices of an ARMAX process.|[A,B,D]=arma2p(armac([1 -0.5],[0 1],1,1,1,0.1))
//! ar=armac([1 -0.5],[0 1],1,1,1,0.1); [A,B,D]=armap2p(ar); [A1,B1,D1]=arma2p(ar); disp(abs(horner(A,2)/horner(B,2)-horner(A1,2)/horner(B1,2))<1d-9) => T
//! [A,B,D]=arma2p(armac([1 -0.5],[0 1],1,1,1,0.1)); disp(A), disp(B) => 1 - 0.5x\n x
//! a=[1,-2.851,2.717,-0.865].*.eye(2,2); b=[0,1,1,1].*.[1;1]; d=[1,0.7,0.2].*.eye(2,2); [A,B,D]=arma2p(armac(a,b,d,2,1,eye(2,2))); disp(coeff(A(1,1))), disp(size(B)) => 1.  -2.851   2.717  -0.865\n 2.   1.
function [A,B,D]=arma2p(ar)
  A=inv_coeff(ar.a); B=%nl_pmat(ar.b,ar.nu); D=inv_coeff(ar.d);
endfunction
function [A,B,D]=armap2p(ar)
  [A,B,D]=arma2p(ar);
endfunction
function P=%nl_pmat(b,nu)
  x=poly(0,"x"); P=b(:,1:nu)+0*x; for k=2:size(b,2)/nu, P=P+b(:,(k-1)*nu+1:k*nu)*x^(k-1); end
endfunction
//@ armap/armap_p|armap(ar)|Displays the equation of an ARMAX process; armap_p shows it with polynomial matrices.|armap(armac([1 -0.5],[0 1],1,1,1,0.1))
//! armap(armac([1 -0.5],[0 1],1,1,1,0.1)) => A(z^-1)y=B(z^-1)u + D(z^-1) e(t)
//! armap_p(armac([1 -0.5],[0 1],1,1,1,0.1)) => 1 - 0.5x
function armap(ar)
  mprintf("  A(z^-1)y=B(z^-1)u + D(z^-1) e(t)\n"); ny=ar.ny; nu=ar.nu;
  t=list("A",ar.a,ny,"B",ar.b,nu,"D",ar.d,ny);
  for k=1:3, m=t(3*k-1); w=t(3*k); for i=1:size(m,1), s=""; for j=1:size(m,2)/w, s=s+" | "+strcat(string(m(i,(j-1)*w+1:j*w))," ")+" |"; if j>1 then s=s+"z^-"+string(j-1); end, if j<size(m,2)/w then s=s+" +"; end, end, h="       "; if i==1 then h="  "+t(3*k-2)+"(x) ="; end, mprintf("%s\n",h+s); end, end
  mprintf("  e(t)=Sig*w(t); w(t) 1-dim white noise\n"); for i=1:size(ar.sig,1), mprintf("  Sig = | %s |\n",strcat(string(ar.sig(i,:))," ")); end
endfunction
function armap_p(ar)
  [A,B,D]=arma2p(ar); mprintf("  A(z^-1)y=B(z^-1)u + D(z^-1) e(t)\n"); disp(A), disp(B), disp(D), disp(ar.sig)
endfunction
//@ arma2ss|[S, Sn] = arma2ss(ar)|State-space form of an ARMAX process: input transfer S and noise transfer Sn.|S=arma2ss(armac([1 -0.5],[0 1],1,1,1,0.1))
//! S=arma2ss(armac([1 -0.5],[0 1],1,1,1,0.1)); disp(clean(horner(S,2)-1/(2-0.5))) => 0.
//! A=[eye(2,2),[-1.5 0.1;-0.2 1.5],[0.7 -0.3;0.1 0.7]]; B=[[0;0] [1;-1] [0.5;1.2]]; [S,Sn]=arma2ss(armac(A,B,eye(2,2),2,1,eye(2,2))); w=1/3; h=inv(A(:,1:2)+A(:,3:4)*w+A(:,5:6)*w^2); disp(norm(horner(S,3)-h*(B*[1;w;w^2]))<1e-9 & norm(horner(Sn,3)-h)<1e-9) => T
function [S,Sn]=arma2ss(Ar)
  ny=Ar.ny; nu=Ar.nu; a=Ar.a; b=[Ar.b Ar.d*blockdiag2(Ar.sig,size(Ar.d,2)/ny)]; kb=size(Ar.b,2)/nu; kd=size(Ar.d,2)/ny; r=size(a,2)/ny-1; q=max([r kb-1 kd-1]);
  // observer form: x_i(k+1) = x_(i+1)(k) - a_i*y(k) + b_i*u(k)
  a=[a zeros(ny,(q-r)*ny)]; B=[Ar.b zeros(ny,(q+1-kb)*nu)]; D=[b(:,kb*nu+1:$) zeros(ny,(q+1-kd)*ny)]; g=inv(a(:,1:ny)); a=g*a; B=g*B; D=g*D; n=q*ny; A=zeros(n,n); Bs=zeros(n,nu); Bn=zeros(n,ny); C=[eye(ny,ny) zeros(ny,max(n-ny,0))];
  if q==0 then S=syslin("d",[],zeros(0,nu),zeros(ny,0),B); Sn=syslin("d",[],zeros(0,ny),zeros(ny,0),D); return; end
  for i=1:q, u=(i-1)*ny+1:i*ny; ai=a(:,i*ny+1:(i+1)*ny); A(u,1:ny)=-ai; if i<q then A(u,u+ny)=eye(ny,ny); end, Bs(u,:)=B(:,i*nu+1:(i+1)*nu)-ai*B(:,1:nu); Bn(u,:)=D(:,i*ny+1:(i+1)*ny)-ai*D(:,1:ny); end
  S=syslin("d",A,Bs,C,B(:,1:nu)); Sn=syslin("d",A,Bn,C,D(:,1:ny));
endfunction
function m=blockdiag2(s,k)
  m=kron(eye(k,k),s);
endfunction
//@ armax|[arc, la, lb, sig, resid] = armax(r, s, y, u [,b0f [,prf]])|Least-squares identification of A(z^-1)y = B(z^-1)u + sig*e with orders r and s (s=-1: no input).|arc=armax(1,1,[0 1 0.5 0.25],[1 0 0 0],0,0)
//! rand("seed",0); u=rand(1,1000,"normal"); y=arsimul(armac(1,[0,0.2],1,1,1,0.01),u); a=armax(0,1,y,u,0,0); disp(max(abs(a.b-[0 0.2]))<0.002), disp(abs(a.sig-0.01)<0.001) => T\n T
//! u=rand(2,300,"normal"); A=[eye(2,2) [-0.5 0.1;0 -0.3]]; B=[1 2;0 1]; y=arsimul(armac(A,B,eye(2,2),2,2,zeros(2,2)),u); a=armax(1,0,y,u,0,0); disp(norm(a.a-A)+norm(a.b-B)<1e-8) => T
function [arc,la,lb,sig,resid]=armax(r,s,y,u,b0f,prf)
  if argn(2)<5 then b0f=0; end, if argn(2)<6 then prf=1; end, if argn(2)<4 then u=[]; end
  [ny,N]=size(y); if s<0 | u==[] then nu=1; s=-1; else nu=size(u,1); if size(u,2)<>N then error("armax: y and u must have the same number of columns"); end, end
  t0=max(r,s)+1; t=t0:N; Z=[]; for k=1:r, Z=[Z;-y(:,t-k)]; end, for k=b0f:s, Z=[Z;u(:,t-k)]; end
  Y=y(:,t); if Z==[] then th=zeros(ny,0); resid=Y; else G=pinv(Z*Z'); th=Y*Z'*G; resid=Y-th*Z; end
  S=resid*resid'/size(t,"*"); sig=sqrtm(S); a=[eye(ny,ny) th(:,1:r*ny)]; b=th(:,r*ny+1:$); if b0f==1 & s>=0 then b=[zeros(ny,nu) b]; end, if s<0 then b=zeros(ny,1); end
  la=list(a); lb=list(b);
  if Z<>[] then e=sqrt(diag(S)*diag(G)'); ea=[zeros(ny,ny) e(:,1:r*ny)]; eb=e(:,r*ny+1:$); if b0f==1 & s>=0 then eb=[zeros(ny,nu) eb]; end, if s<0 then eb=0*b; end, la=list(a,a+ea,a-ea); lb=list(b,b+eb,b-eb); end
  if ny==1 then la=a; lb=b; end
  arc=armac(a,b,eye(ny,ny),ny,nu,sig); if prf==1 then armap(arc); end
endfunction
//@ armax1|[arc, resid] = armax1(r, s, q, y, u [,b0f])|Identification of A(z^-1)y = B(z^-1)u + D(z^-1)*sig*e with coloured noise by recursive extended least squares.|arc=armax1(1,1,1,rand(1,50),rand(1,50))
//! rand("seed",0); n=2000; u=rand(1,n,"normal"); y=arsimul([1 -0.8],[0 1],[1 0.5],0.1,u); a=armax1(1,1,1,y,u,1); disp(max(abs([a.a a.b a.d]-[1 -0.8 0 1 1 0.5]))<0.1) => T
function [arc,resid]=armax1(r,s,q,y,u,b0f)
  if argn(2)<6 then b0f=0; end
  y=y(:)'; u=u(:)'; N=size(y,"*"); nb=max(s+1-b0f,0); m=r+nb+q; th=zeros(m,1); P=1e4*eye(m,m); e=zeros(1,N); t0=max([r s q])+1;
  for t=t0:N
    z=[]; if r>0 then z=y(t-(1:r))'; end, if nb>0 then z=[z;u(t-(b0f:s))']; end, if q>0 then z=[z;e(t-(1:q))']; end
    if m>0 then k=P*z/(1+z'*P*z); th=th+k*(y(t)-z'*th); P=P-k*(z'*P); e(t)=y(t)-z'*th; else e(t)=y(t); end
  end
  resid=e(t0:N); a=[1 -th(1:r)']; b=[zeros(1,b0f) th(r+1:r+nb)']; if s<0 then b=0; end, d=[1 th(r+nb+1:m)']; sig=sqrt(sum(resid.^2)/size(resid,"*")); arc=armac(a,b,d,1,1,sig);
endfunction
//@ time_id|[H, err] = time_id(n, u, y)|Discrete transfer function of order n from the response y to the input u, "impuls" or "step", by least squares.|H=time_id(1,"step",[0 1 1.5 1.75 1.875])
//! z=%z; h=(1-2*z)/(z^2-0.5*z+0.5); rep=[0;ldiv(h.num,h.den,20)]; H=time_id(2,"impuls",rep); disp(abs(horner(H,3)-horner(h,3))<1e-10) => T
//! z=%z; h=syslin("d",(1-2*z)/(z^2-0.5*z+0.5)); u=ones(1,20); H=time_id(2,"step",flts(u,h)); disp(abs(horner(H,3)-horner(h,3))<1e-10) => T
function [H,err]=time_id(n,u,y)
  y=y(:); N=size(y,"*"); if type(u)==10 then if part(u,1)=="i" then u=[1;zeros(N-1,1)]; else u=ones(N,1); end, end, u=u(:);
  d=0; if y(1)<>0 then d=y(1)/u(1); end, w=y-d*u; Z=[]; for k=1:n, Z=[Z [zeros(k,1);-w(1:N-k)]]; end, for k=1:n, Z=[Z [zeros(k,1);u(1:N-k)]]; end
  x=pinv(Z)*w; z=poly(0,"z"); den=poly([x(n:-1:1)' 1],"z","c"); num=poly(x(2*n:-1:n+1)',"z","c"); H=syslin("d",num+d*den,den); err=norm(y-%nl_resp(H,u))^2;
endfunction
function y=%nl_resp(H,u)
  y=flts(u(:)',H)';
endfunction
//@ frep2tf|[h, err] = frep2tf(frq, repf, dg [,dom, tols, weight])|Transfer function of degree dg that fits a frequency response (frequencies in Hz).|h=frep2tf(0:0.05:3,repfreq(syslin("c",1/(1+%s)),0:0.05:3),1)
//! s=%s; h=syslin("c",(s-1)/(s^3+5*s+20)); f=0:0.05:3; [fr,r]=repfreq(h,f); g=frep2tf(f,r,3); disp(abs(horner(g,1)-horner(h,1))<1e-8) => T
//! z=%z; h=syslin(0.001,(z^2+0.5)/(z^3+0.1*z^2-0.5*z+0.08)); f=(0:0.01:0.5)/0.001; r=freq(h.num,h.den,exp(2*%i*%pi*0.001*f)); [g,e]=frep2tf(f,r,3,0.001); disp(abs(horner(g,2)-horner(h,2))<1e-8) => T
function [h,err]=frep2tf(frq,repf,dg,dom,tols,weight)
  n=argn(2); if n<4 then dom="c"; end, if n<5 then tols=[1e-2 1e-4 10]; end
  v="s"; if type(dom)==10 & dom=="c" then x=2*%i*%pi*frq(:); else v="z"; dt=1; if type(dom)<>10 then dt=dom; end, x=exp(2*%i*%pi*dt*frq(:)); end
  r=repf(:); N=size(r,"*"); if n<6 then w=ones(N,1); else w=weight(:); end
  sc=1; if v=="s" then sc=max(abs(x)); if sc==0 then sc=1; end, end, X=ones(N,1); for k=1:dg, X=[X X(:,k).*x/sc]; end
  old=%inf; best=zeros(dg+1,2);
  for it=1:tols(3)
    E=[X -X(:,1:dg).*(r*ones(1,dg))].*(w*ones(1,2*dg+1)); g=X(:,dg+1).*r.*w; c=pinv([real(E);imag(E)])*[real(g);imag(g)];
    b=c(1:dg+1); a=[c(dg+2:$);1]; e=sum(abs((X*b)./(X*a)-r).^2)/N; if e<old then best=[b a]; end
    if e<tols(2)^2 | (it>1 & abs(old-e)<=tols(1)*e*1e-6) then break; end, old=min(old,e); w=ones(N,1)./max(abs(X*a),1e-12); if n>=6 then w=w.*weight(:); end
  end
  q=sc.^(-(0:dg)); num=poly(best(:,1)'.*q,v,"c"); den=poly(best(:,2)'.*q,v,"c"); h=syslin(dom,num,den); err=sum(abs((X*best(:,1))./(X*best(:,2))-r).^2)/N;
endfunction
//@ arl2|h = arl2(y, den0, n [,imp] [,"all"]) or [den, num, err] = arl2(...)|Stable transfer function of degree n whose impulse response is the best L2 approximation of y.|h=arl2(0.5.^(0:20),poly(1,"z","c"),1)
//! [d,n,e]=arl2(0.5.^(0:40),poly(1,"z","c"),1); disp(abs(roots(d)-0.5)<1e-4 & e<1e-4) => T
//! [d,n,e]=arl2(ones(1,20),poly(1,"z","c"),1); [d2,n2,e2]=arl2(ones(1,20),d,3); disp(e2<e & max(abs(roots(d2)))<1) => T
function [den,num,err]=arl2(y,den0,n,imp,all)
  if type(y)==2 then y=coeff(y); y=y(2:$); end
  y=y(:); N=size(y,"*"); L=N+200; w=[y;zeros(L-N,1)]; best=%inf; b=[];
  // start: Hankel based model, then descent on the reflection coefficients (always stable)
  st=list(); k=min(int(N/2),40); if k>=n then H=hank(k,k,y(1:2*k-1)); [U,s,V]=svd(H); O=U(:,1:n)*diag(sqrt(s(1:n,1:n)*ones(n,1))); a=pinv(O(1:k-1,:))*O(2:k,:); st($+1)=real(coeff(poly(a,"z"))); end
  st($+1)=[zeros(1,n) 1]; if degree(den0)>0 & degree(den0)<=n then st($+1)=[zeros(1,n-degree(den0)) coeff(den0)/coeff(den0,degree(den0))]; end
  for q=1:length(st)
    r=%nl_refl(st(q)); f=%nl_l2(r,w); h=0.2; step=h*ones(1,n);
    for it=1:60*n
      moved=%f; for j=1:n, for sg=[1 -1], t=r; t(j)=t(j)+sg*step(j); if abs(t(j))<0.99999 then g=%nl_l2(t,w); if g<f then f=g; r=t; step(j)=step(j)*1.6; moved=%t; break; end, end, end, if ~moved then step(j)=step(j)*0.6; end, end
      if max(step)<1e-7 then break; end
    end
    if f<best then best=f; b=r; end
  end
  [e,a,c]=%nl_l2(b,w); den=poly(a($:-1:1),"z","c"); num=poly(c($:-1:1),"z","c"); err=sqrt(e); if argn(1)<2 then den=syslin("d",num,den); end
endfunction
function r=%nl_refl(c)
  // descending coefficients to reflection coefficients
  a=c($:-1:1); a=a/a(1); n=size(a,"*")-1; r=zeros(1,n); for k=n:-1:1, q=max(min(a(k+1),0.95),-0.95); r(k)=q; b=a(1:k); for j=2:k, b(j)=(a(j)-q*a(k+2-j))/(1-q^2); end, a=b; end
endfunction
function [e,a,c]=%nl_l2(r,w)
  a=1; for k=1:size(r,"*"), a=[a 0]+r(k)*[0 a($:-1:1)]; end
  n=size(r,"*"); L=size(w,"*"); h=filter(1,a,[1 zeros(1,L-1)])'; X=h; for k=1:n-1, X=[X [zeros(k,1);h(1:L-k)]]; end, c=(X\w)'; e=norm(w-X*c')^2;
endfunction
// ---- subspace identification ----
function [m,Ruu,Rf,R]=%nl_blk(S,L,R)
  m=size(R,1)/(2*S)-L;
endfunction
//@ findR/sorder|[R, N, SVAL, RCND] = findR(S, Y [,U, METH, ...])|Triangular factor of the block-Hankel input/output data (samples in rows) and the estimated order N of the system.|[R,N]=findR(3,rand(50,1),rand(50,1))
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0); u=rand(1,200,"normal"); y=flts(u,S0); [R,N]=findR(5,y',u'); disp(N) => 2.
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0); u=rand(1,200,"normal"); y=flts(u,S0); [R,N]=sorder(1,1,2,4,2,5,y',u'); disp(N) => 2.
function [R,N,SVAL,RCND]=findR(S,Y,U,METH,ALG,JOBD,TOL,PRINTW,Ri)
  n=argn(2); if n<3 then U=[]; end, if n<7 then TOL=-1; end, if n<9 then Ri=[]; end
  [t,L]=size(Y); if U==[] then m=0; U=zeros(t,0); else m=size(U,2); end
  c=t-2*S+1; if c<1 then error("findR: not enough samples"); end
  // columns: future inputs, past inputs, past outputs, future outputs
  W=[]; for k=S:2*S-1, W=[W U(k+1:k+c,:)]; end, for k=0:S-1, W=[W U(k+1:k+c,:)]; end, for k=0:S-1, W=[W Y(k+1:k+c,:)]; end, for k=S:2*S-1, W=[W Y(k+1:k+c,:)]; end
  [Q,R]=qr([Ri;W]); q=2*S*(m+L); if size(R,1)<q then R=[R;zeros(q-size(R,1),q)]; end, R=R(1:q,1:q);
  T=R(S*m+1:2*S*m+S*L,2*S*m+S*L+1:q); SVAL=svd(T); RCND=[1;1];
  if TOL>0 then N=sum(SVAL>=TOL*SVAL(1)); elseif SVAL(1)==0 then N=0; else
    z=SVAL(SVAL>S*%eps*SVAL(1)*10); N=size(z,"*"); if N==size(SVAL,"*") then g=log10(z(1:$-1))-log10(z(2:$)); if g==[] then N=1; else [v,N]=max(g); end, end, end
endfunction
function [Ro,n,sval,rcnd]=sorder(meth,alg,jobd,batch,conct,s,Y,U,tol,printw,ldwork,Ri)
  k=argn(2); if k<8 then U=[]; end, if k<9 then tol=-1; end, if k<12 then Ri=[]; end
  [Ro,n,sval,rcnd]=findR(s,Y,U,meth,alg,jobd,tol,0,Ri);
endfunction
// A, C, the extended observability matrix and the factor blocks
function [A,C,O,m]=%nl_ac(S,N,L,R)
  q=size(R,1); m=q/(2*S)-L; T=R(S*m+1:2*S*m+S*L,2*S*m+S*L+1:q); [U,s,V]=svd(T'); O=U(:,1:N)*diag(sqrt(s(1:N,1:N)*ones(N,1))); C=O(1:L,:); A=pinv(O(1:(S-1)*L,:))*O(L+1:S*L,:);
endfunction
function H=%nl_toep(A,B,C,D,S)
  L=size(C,1); m=size(D,2); H=zeros(S*L,S*m); G=D; for k=0:S-1, for j=1:S-k, H((j+k-1)*L+1:(j+k)*L,(j-1)*m+1:j*m)=G; end, if k==0 then P=B; else P=A*P; end, G=C*P; end
endfunction
function [B,D]=%nl_idbd(S,N,L,R,A,C,withD)
  // least squares on the part of the future outputs that the inputs explain
  q=size(R,1); m=q/(2*S)-L; if m==0 then B=zeros(N,0); D=zeros(L,0); return; end
  O=C; P=C; for k=2:S, P=P*A; O=[O;P]; end, [U,s,V]=svd(O); Up=U(:,N+1:S*L)'; u=1:S*m; y=2*S*m+S*L+1:q; K=Up*(R(u,y)')*pinv(R(u,u)');
  // Up*H(B,D)=K is linear in [D;B]
  E=[]; g=[]; Og=[zeros(L,N)]; for k=2:S, Og=[Og;O((k-2)*L+1:(k-1)*L,:)]; end
  for j=1:S, W=zeros(S*L,L+N); r=(j-1)*L+1:S*L; W((j-1)*L+1:j*L,1:L)=eye(L,L); W(r,L+1:L+N)=Og(1:size(r,"*"),:); E=[E;Up*W]; g=[g;K(:,(j-1)*m+1:j*m)]; end
  if withD then X=pinv(E)*g; D=X(1:L,:); B=X(L+1:L+N,:); else B=pinv(E(:,L+1:L+N))*g; D=zeros(L,m); end
endfunction
function [K,Q,Ry,Sw]=%nl_cov(S,N,L,R,A,B,C,D,t)
  q=size(R,1); m=q/(2*S)-L; O=C; P=C; for k=2:S, P=P*A; O=[O;P]; end
  // the rows of R act as compressed data: states before and after one step
  uf=R(:,1:S*m); up=R(:,S*m+1:2*S*m); yp=R(:,2*S*m+1:2*S*m+S*L); yf=R(:,2*S*m+S*L+1:q); r=1:2*S*m+S*L; Z=yf; Z(2*S*m+S*L+1:q,:)=0;
  H=%nl_toep(A,B,C,D,S); X=(Z-uf*H')*pinv(O)'; r2=[1:S*m]; W1=[uf up yp yf(:,1:L)]; s1=(S-1)*L; Y2=yf(:,L+1:S*L); Z2=W1*(pinv(W1)*Y2); H1=H(1:s1,1:(S-1)*m); X1=(Z2-uf(:,m+1:S*m)*H1')*pinv(O(1:s1,:))';
  E=[X1 yf(:,1:L)]-[X uf(:,1:m)]*[A B;C D]'; V=E'*E/t; a=1:N; b=N+1:N+L; Q=V(a,a); Ry=V(b,b); Sw=V(a,b); if norm(V)<1e-20 then K=zeros(N,L); else K=-lqe(syslin("d",A,zeros(N,1),C,zeros(L,1)),Q+1e-14*norm(V)*eye(Q),Ry+1e-12*norm(V)*eye(Ry),Sw); end
endfunction
//@ findAC|[A, C] = findAC(S, N, L, R [,METH, TOL, PRINTW])|Matrices A and C of a system of order N with L outputs from the factor R of findR.|x=1; [R,N]=findR(3,rand(50,1),rand(50,1)); [A,C]=findAC(3,2,1,R)
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0); u=rand(1,200,"normal"); y=flts(u,S0); [R,N]=findR(5,y',u'); [A,C]=findAC(5,2,1,R); disp(norm(gsort(real(spec(A)))-[0.5;-0.4])<1e-6) => T
function [A,C,RCND]=findAC(S,N,L,R,METH,TOL,PRINTW)
  [A,C,O]=%nl_ac(S,N,L,R); RCND=ones(4,1)/cond(O);
endfunction
//@ findBDK|[B, D, K, Q, Ry, S, RCND] = findBDK(S, N, L, R, A, C [,METH, JOB, NSMPL])|Matrices B and D (JOB=2) or B only (JOB=1), and the Kalman gain K when the number of samples NSMPL is given.|[R,N]=findR(3,rand(50,1),rand(50,1)); [A,C]=findAC(3,1,1,R); [B,D]=findBDK(3,1,1,R,A,C)
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0.7); u=rand(1,200,"normal"); y=flts(u,S0); [R,N]=findR(5,y',u'); [A,C]=findAC(5,2,1,R); [B,D]=findBDK(5,2,1,R,A,C); T=syslin("d",A,B,C,D); disp(abs(horner(T,2)-horner(S0,2))<1e-6) => T
function [B,D,K,Q,Ry,Sw,RCND]=findBDK(S,N,L,R,A,C,METH,JOB,NSMPL,TOL,PRINTW)
  n=argn(2); if n<8 then JOB=2; end, if n<9 then NSMPL=0; end, RCND=1; K=[]; Q=[]; Ry=[]; Sw=[];
  [B,D]=%nl_idbd(S,N,L,R,A,C,JOB==2); if NSMPL>0 then [K,Q,Ry,Sw]=%nl_cov(S,N,L,R,A,B,C,D,NSMPL); elseif argn(1)==3 then K=RCND; end
endfunction
//@ findABCD|[SYS, K, Q, Ry, S, RCND] = findABCD(S, N, L, R [,METH, NSMPL, TOL, PRINTW])|State-space model of order N from the factor R of findR; with NSMPL samples, also the Kalman gain and the noise covariances.|[R,N]=findR(3,rand(50,1),rand(50,1)); SYS=findABCD(3,1,1,R)
//! rand("seed",0); S0=syslin("d",[0.5,0.1,-0.1,0.2;0.1,0,-0.1,-0.1;-0.4,-0.6,-0.7,-0.1;0.8,0,-0.6,-0.6],[0.8;0.1;1;-1],[1 2 -1 0]); u=rand(1,300,"normal"); y=flts(u,S0); [R,N]=findR(10,y',u'); T=findABCD(10,4,1,R); disp(abs(horner(T,1.5)-horner(S0,1.5))<1e-6) => T
//! rand("seed",0); S0=syslin("d",0.7,1,1,0); u=rand(1,3000,"normal"); w=0.3*rand(1,3000,"normal"); y=flts(u+w,S0)+0.2*rand(1,3000,"normal"); [R,N]=findR(8,y',u'); [T,K,Q,Ry,Sw]=findABCD(8,1,1,R,3,3000); k=-lqe(S0,0.09,0.04); disp(abs(T.A-0.7)<0.1 & abs(K*T.C-k)<0.15) => T
function [SYS,K,Q,Ry,Sw,RCND]=findABCD(S,N,L,R,METH,NSMPL,TOL,PRINTW)
  if argn(2)<6 then NSMPL=0; end, [A,C]=findAC(S,N,L,R); [B,D]=%nl_idbd(S,N,L,R,A,C,%t); SYS=syslin("d",A,B,C,D); K=[]; Q=[]; Ry=[]; Sw=[]; RCND=1; if NSMPL>0 then [K,Q,Ry,Sw]=%nl_cov(S,N,L,R,A,B,C,D,NSMPL); end
endfunction
//@ sident|[A, C, B, D, K, Q, Ry, S, rcnd] = sident(meth, job, s, n, l, R [,tol, t, Ai, Ci, printw])|Subspace identification from the factor R of findR; job selects all matrices (1), A and C (2), B (3) or B and D (4).|[R,N]=findR(3,rand(50,1),rand(50,1)); [A,C,B,D]=sident(1,1,3,1,1,R)
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0.7); u=rand(1,200,"normal"); y=flts(u,S0); [R,N]=findR(5,y',u'); [A,C,B,D]=sident(1,1,5,2,1,R); [Bb,Dd]=sident(1,4,5,2,1,R,0,0,A,C); disp(norm(B-Bb)+norm(D-Dd)+abs(horner(syslin("d",A,B,C,D),2)-horner(S0,2))<1e-6) => T
function [a1,a2,a3,a4,a5,a6,a7,a8,a9]=sident(meth,job,s,n,l,R,tol,t,Ai,Ci,printw)
  if argn(2)<8 then t=0; end, K=[]; Q=[]; Ry=[]; Sw=[]; a5=[]; a6=[]; a7=[]; a8=[]; a9=1;
  if job<=2 then [A,C]=%nl_ac(s,n,l,R); else A=Ai; C=Ci; end
  if job==2 then a1=A; a2=C; a3=1; a4=[]; return; end
  [B,D]=%nl_idbd(s,n,l,R,A,C,job<>3); if t>0 | (job==1 & argn(1)>4) then [K,Q,Ry,Sw]=%nl_cov(s,n,l,R,A,B,C,D,max(t,1)); end
  if job==1 then a1=A; a2=C; a3=B; a4=D; a5=K; a6=Q; a7=Ry; a8=Sw; elseif job==3 then a1=B; a2=K; a3=Q; a4=Ry; a5=Sw; a6=1; else a1=B; a2=D; a3=K; a4=Q; a5=Ry; a6=Sw; a7=1; end
endfunction
//@ findx0BD|[X0, B, D, V, rcnd] = findx0BD(A, C, Y, U [,WITHX0, WITHD, TOL, PRINTW])|Initial state and matrices B, D of a discrete-time system with known A and C, by least squares on the data (samples in rows).|[x,B,D]=findx0BD(0.5,1,[1;1.5;1.75],[0;1;1])
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0.7); u=rand(1,40); y=flts(u,S0,[2;-1]); [x,B,D]=findx0BD(S0.A,S0.C,y',u'); disp(clean([x B]-[2 1;-1 1],1e-9)), disp(abs(D-0.7)<1e-9) => 0.   0.\n 0.   0.\n T
function [X0,B,D,V,rcnd]=findx0BD(A,C,Y,U,WITHX0,WITHD,TOL,PRINTW)
  k=argn(2); if k<5 then WITHX0=1; end, if k<6 then WITHD=1; end
  [t,l]=size(Y); m=size(U,2); n=size(A,1); E=zeros(t*l,n+n*m+l*m); g=matrix(Y',-1,1); P=eye(n,n); X=zeros(n,n*m);
  for q=1:t, r=(q-1)*l+1:q*l; E(r,1:n)=C*P; E(r,n+1:n+n*m)=C*X; E(r,n+n*m+1:$)=kron(U(q,:),eye(l,l)); X=A*X+kron(U(q,:),eye(n,n)); P=A*P; end
  w=1:size(E,2); if ~WITHD then w=1:n+n*m; end, if ~WITHX0 then w(1:n)=[]; end
  x=zeros(size(E,2),1); x(w)=pinv(E(:,w))*g; X0=x(1:n); B=matrix(x(n+1:n+n*m),n,m); D=matrix(x(n+n*m+1:$),l,m); [V,T]=schur(A); rcnd=1/cond(E(:,w));
endfunction
//@ inistate|X0 = inistate(SYS, Y, U) or inistate(A, B, C, Y, U) or inistate(A, C, Y)|Initial state of a discrete-time system from its output and input (samples in rows).|inistate(syslin("d",0.5,1,1,0),[2;1;0.5],[0;0;0])
//! disp(inistate(syslin("d",0.5,1,1,0),[2;2;2],[0;1;1])) => 2.
//! disp(inistate(0.5,1,[2;1;0.5])) => 2.
function [x0,V,rcnd]=inistate(a1,a2,a3,a4,a5)
  k=argn(2); if type(a1)<>1 then [A,B,C,D]=abcd(a1); Y=a2; U=a3; elseif k<=3 then A=a1; C=a2; Y=a3; U=zeros(size(Y,1),1); B=zeros(size(A,1),1); D=zeros(size(C,1),1); else A=a1; B=a2; C=a3; Y=a4; U=a5; D=zeros(size(C,1),size(U,2)); end
  w=flts(U',syslin("d",A,B,C,D)); [t,l]=size(Y); E=[]; P=C; for q=1:t, E=[E;P]; P=P*A; end, x0=pinv(E)*matrix(Y'-w,-1,1); [V,T]=schur(A); rcnd=1/cond(E);
endfunction
//@ findBD|[x0, B, D, V, rcnd] = findBD(jobx0, comuse, job, A, C, Y, U)|Initial state and/or the matrices B and D of a discrete-time system (jobx0=1: x0; comuse=1: compute, 2: use, 3: ignore B and D; job=1: D is zero, 2: B and D).|[x0,B,D]=findBD(1,1,2,0.5,1,[1;1.5;1.75],[0;1;1])
//! S0=syslin("d",[0.5 0.3;0 -0.4],[1;1],[1 0],0.7); u=rand(1,40); y=flts(u,S0,[2;-1]); [x,B,D]=findBD(1,1,2,S0.A,S0.C,y',u'); x2=findBD(1,2,2,S0.A,S0.B,S0.C,S0.D,y',u'); disp(norm(x-[2;-1])+norm(x2-[2;-1])+norm(B-[1;1])<1e-9) => T
function [r1,r2,r3,r4,r5]=findBD(jobx0,comuse,a1,a2,a3,a4,a5,a6,a7,a8)
  r1=[]; r2=[]; r3=[]; r4=[]; r5=[];
  if comuse==3 then if jobx0==2 then r1=0; r2=1; return; end, [r1,r2,r3]=inistate(a1,a2,a3); return; end
  if comuse==2 then if a1==1 then [r1,r2,r3]=inistate(a2,a3,a4,a5,a6); else [r1,r2,r3]=inistate(syslin("d",a2,a3,a4,a5),a6,a7); end, return; end
  [x,B,D,V,c]=findx0BD(a2,a3,a4,a5,bool2s(jobx0==1),bool2s(a1==2)); o=list(); if jobx0==1 then o($+1)=x; end, o($+1)=B; if a1==2 then o($+1)=D; end, o($+1)=V; o($+1)=c;
  r1=o(1); r2=o(2); r3=o(3); if length(o)>3 then r4=o(4); end, if length(o)>4 then r5=o(5); end
endfunction
//@ flts|y = flts(u, sl [,x0]) or [y, x] = flts(u, sl, x0) or y = flts(u, sl, past)|Response of a discrete-time system to the columns of u, from an initial state x0 (state space) or past values [u;y] (transfer form).|flts(1:5,syslin("d",1,1,1))
//! sl=syslin("d",1,1,1); u=1:10; y=flts(u,sl); disp(y($)), [y1,x1]=flts(u(1:5),sl); y2=flts(u(6:10),sl,x1); disp(norm(y-[y1,y2])) => 45.\n 0.
//! A=[1 2 3;0 2 4;0 0 1]; B=[1 0;0 0;0 1]; Sys=syslin("d",A,B,eye(3,3)); H=ss2tf(Sys); u=[1;-1]*(1:10); yh=flts(u,H); disp(norm(yh-flts(u,Sys),1)<1e-6), yh1=flts(u(:,1:4),H); yh2=flts(u(:,5:10),H,[u(:,2:4);yh(:,2:4)]); disp(norm([yh1,yh2]-yh,1)<1e-6) => T\n T
//! disp(flts([1 0 0],syslin("d",1/%z))) => 0.   1.   0.
function [y,x]=flts(u,sl,x0)
  k=argn(2); t=typeof(sl); N=size(u,2);
  if t=="state-space" then
    [A,B,C,D]=abcd(sl); n=size(A,1);
    if type(D)==2 then // polynomial D: y also depends on future inputs, so deg(D) steps are lost at the end
      d=max(degree(D)); if k<3 then sl=syslin(sl.dt,A,B,C,coeff(D,0)); [y,x]=flts(u,sl); else [y,x]=flts(u,syslin(sl.dt,A,B,C,coeff(D,0)),x0); end
      for j=1:d, y=y(:,1:N-j)+coeff(D,j)*u(:,1+j:N); N1=N; end, y=y(:,1:N-d); return
    end
    if k<3 then x0=sl.X0; if x0==[] then x0=zeros(n,1); end, end, y=zeros(size(C,1),N); x=x0(:,$);
    if n==0 then y=D*u; x=[]; return; end
    for q=1:N, y(:,q)=C*x+D*u(:,q); x=A*x+B*u(:,q); end, return;
  end
  if type(sl)==1 then y=sl*u; x=[]; return; end
  [p,m]=size(sl); y=zeros(p,N); x=[];
  for i=1:p
    d=1; for j=1:m, d=lcm([d denom(sl(i,j))]); end, a=coeff(d); n=size(a,"*")-1; a=a($:-1:1); g=a(1); a=a/g; v=zeros(1,N+n);
    if k==3 then np=size(x0,2); w=x0(m+i,:); w=[zeros(1,max(n-np,0)) w]; v(1:n)=w($-n+1:$); end
    f=zeros(1,N); for j=1:m, [r,q]=pdiv(numer(sl(i,j))*d,denom(sl(i,j))); b=coeff(q); b=[b zeros(1,n+1-size(b,"*"))]; b=b(n+1:-1:1)/g; w=zeros(1,n); if k==3 then w=x0(j,:); w=[zeros(1,max(n-np,0)) w]; w=w($-n+1:$); end, w=[w u(j,:)]; for s=0:n, f=f+b(s+1)*w(n+1-s:n+N-s); end, end
    for q=1:N, v(n+q)=f(q); if n>0 then v(n+q)=f(q)-sum(a(2:n+1).*v(n+q-1:-1:q)); end, end, y(i,:)=v(n+1:n+N);
  end
endfunction
