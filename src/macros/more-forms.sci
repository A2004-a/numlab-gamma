//@ cat:Control systems
//@ gainplot/phaseplot|gainplot(h [,fmin,fmax] [,step] [,names]) ; phaseplot(...)|Magnitude (or phase) against the frequency in Hz; h may hold several systems [h1;h2] with one name each.|s=%s; h=syslin("c",1/(s+1)); gainplot([h;h/2],0.01,10,["a";"b"])
//! s=%s; h=syslin("c",1/(s+1)); clf(); gainplot([h;h/2],0.01,10,["a";"b"]); disp(size(gca().children)) => 3. 1.
//! s=%s; h=syslin("c",1/(s+1)); clf(); phaseplot(h,0.01,10); [f,r]=repfreq(h,0.01,10); d=gca().children(1).data; disp(norm(d(:,2)'-atan(imag(r),real(r))*180/%pi)<1d-9) => T
function gainplot(varargin)
  [f,r,names]=%nl_fr(varargin); [p,d]=phasemag(r); %nl_multi(f,d,names,"ln","dB");
endfunction
function phaseplot(varargin)
  [f,r,names]=%nl_fr(varargin); p=phasemag(r); %nl_multi(f,p,names,"ln","degrees");
endfunction
// frequencies, response and names out of (sys [,fmin,fmax] [,step] [,names]) or (frq, repf [,names]) or (frq,db,phi)
function [f,r,names]=%nl_fr(L)
  names=[]; n=length(L); if n>0 & type(L(n))==10 then names=L(n); L(n)=null(); n=n-1; end
  if type(L(1))==1 & n>1 then f=L(1); if n>2 then r=exp(log(10)*L(2)/20+%i*%pi/180*L(3)); else r=L(2); end, if size(f,1)<>size(r,1) & size(f,1)==1 then f=ones(size(r,1),1)*f; end
  elseif n==1 then [f,r]=repfreq(L(1),0.001,1000); elseif n==2 then [f,r]=repfreq(L(1),L(2)); elseif n==3 then [f,r]=repfreq(L(1),L(2),L(3)); else [f,r]=repfreq(L(1),L(2),L(3),L(4)); end
endfunction
function %nl_multi(f,y,names,lg,yl)
  held=ishold(); hold("on"); for k=1:size(y,1), plot(lg,f(min(k,size(f,1)),:),y(k,:)); end, if ~held then hold("off"); end
  xlabel("Frequency (Hz)"); ylabel(yl); xgrid(); if names<>[] then legend(names); end
endfunction
//@ black/nicholschart|black(h [,fmin,fmax] [,step] [,names]) ; nicholschart(gains, phases, colors)|Black (Nichols) plot: gain against phase, for one or several systems; nicholschart draws the lines of constant closed-loop gain and phase.|s=%s; h=syslin("c",1/(s*(s+1))); black(h,0.01,10); nicholschart()
//! s=%s; h=syslin("c",1/(s+1)); clf(); black([h;2*h],0.01,10,["a";"b"]); disp(size(gca().children)) => 3. 1.
//! clf(); c=nicholschart([-6 3],[-20 -90],["khaki" "paleturquoise"]); disp(size(c.phaseLines),size(c.gainLines)) => 2. 1.
function black(varargin)
  [f,r,names]=%nl_fr(varargin); [p,d]=phasemag(r); held=ishold(); hold("on");
  for k=1:size(p,1), q=p(k,:); if q(1)>0 then q=q-360; end, plot(q,d(k,:)); end
  if ~held then hold("off"); end, xlabel("Phase (degrees)"); ylabel("Magnitude (dB)"); xgrid(); if names<>[] then legend(names); end
endfunction
function sh=nicholschart(md,ph,colors)
  if ~isdef("md","l") then md=[-30 -20 -15 -12 -9 -6 -3 -2 -1 -0.5 -0.2 0.1 0.2 0.5 1 2 3 6 12]; end
  if ~isdef("ph","l") then ph=-[1 2 5 10 20 30 50 70 90 120 140 160 180]; end
  if ~isdef("colors","l") then colors=["gray" "gray"]; end, co=colors, if type(co)<>10 then if size(co,2)==3 then c2=[]; for k=1:size(co,1), c2(k)=color(255*co(k,1),255*co(k,2),255*co(k,3)); end, co=c2; end, else c2=[]; for k=1:size(co,"*"), c2(k)=color(co(k)); end, co=c2; end
  held=ishold(); hold("on"); t=linspace(0.005,2*%pi-0.005,361); sh=struct("phaseLines",[],"gainLines",[]); g=[]; h=[];
  for m=matrix(md(md<>0),1,-1), z=10^(m/20)*exp(%i*t); w=z./(1-z); p=atan(imag(w),real(w))*180/%pi; k=find(p>0); p(k)=p(k)-360; [q,k]=gsort(p,"g","i"); u=20*log10(abs(w)); e=plot2d(q,u(k),style=co(1)); e.line_style=3; g=[g;e]; end
  for a=matrix(ph,1,-1), z=logspace(-3,3,400)*exp(%i*%pi*a/180); w=z./(1-z); p=atan(imag(w),real(w))*180/%pi; k=find(p>0); p(k)=p(k)-360; u=20*log10(abs(w)); p(find(abs(diff(p))>180))=%nan; e=plot2d(p,u,style=co($)); e.line_style=3; h=[h;e]; end
  sh.gainLines=g; sh.phaseLines=h; if ~held then hold("off"); end
endfunction
//@ phasemag|[phi, db] = phasemag(z [,"c"|"m"])|Phase in degrees and magnitude in dB, one curve per row. "c" (default) keeps the phase continuous, "m" leaves it in ]-180,180].|[p,d]=phasemag(exp(%i*(0:0.5:7)))
//! p=phasemag(exp(%i*(0:0.5:7))); disp(p($)-7*180/%pi) => 0.
//! p=phasemag([1 -1;%i 2],"m"); disp(p) => 0. 180.\n 90. 0.
function [phi,db]=phasemag(z,md)
  phi=atan(imag(z),real(z))*180/%pi; db=20*log10(abs(z)+(z==0)*number_properties("tiny"));
  if argn(2)<2 then md="c"; end
  if md=="c" then for i=1:size(z,1), for k=2:size(z,2), phi(i,k)=phi(i,k)-360*round((phi(i,k)-phi(i,k-1))/360); end, end, end
endfunction
//@ repfreq|[frq, repf] = repfreq(sys, fmin, fmax [,step])|Frequency response, one row per input/output pair. Without step the frequencies are spaced on a logarithmic scale; a step is the largest relative change between two neighbours.|s=%s; h=syslin("c",1/(s+1)); [f,r]=repfreq(h,0.1,10,0.01); size(f)
//! s=%s; h=syslin("c",1/(s+1)); [f,r]=repfreq(h,1/2/%pi); disp(abs(r-1/(1+%i))<1d-12) => T
//! s=%s; h=syslin("c",1/(s+1)); [f,r]=repfreq(h,0.1,10,0.01); disp(max(abs(diff(r)))<0.011, f([1 $])) => T\n 0.1 10.
function [frq,r]=repfreq(S,f,b,st)
  if argn(2)<2 then f=logspace(-3,3,400); end
  if argn(2)>=3 then a=f; n=400; f=logspace(log10(a),log10(b),n); end
  T=%nl_ss(S); d=%nl_dom(S); r=%nl_rf(T,d,S,f);
  if argn(2)==4 then
    if st=="auto" then st=0.01; end
    while n<20000 & max(abs(diff(r,1,2)))>st, k=find(max(abs(diff(r,1,2)),"r")>st); f=gsort([f sqrt(f(k).*f(k+1))],"g","i"); n=length(f); r=%nl_rf(T,d,S,f); end
  end
  frq=f; if argn(1)<2 then frq=r; end
endfunction
function r=%nl_rf(T,d,S,f)
  [p,m]=size(T); r=zeros(p*m,length(f)); if type(S.dt)==1 then h=S.dt; else h=1; end
  for k=1:length(f), if d=="c" then z=2*%i*%pi*f(k); else z=exp(2*%i*%pi*h*f(k)); end, w=horner(T,z); r(:,k)=w(:); end
endfunction
//@ hallchart|sh = hallchart(gains, phases, colors)|Hall chart: circles of constant closed-loop gain (dB) and phase (degrees) on a Nyquist plot.|clf(); hallchart()
//! clf(); c=hallchart([-6 3],[-20 60]); disp(size(c.gainLines),size(c.phaseLines)) => 2. 1.\n 2. 1.
function sh=hallchart(md,ph,colors)
  if ~isdef("md","l") then md=[-20 -10 -6 -4 -2 2 4 6 10]; end
  if ~isdef("ph","l") then ph=[-90 -60 -40 -30 -25 -20 -15 -12 12 15 20 25 30 40 60 90]; end
  if ~isdef("colors","l") then colors=["gray" "gray"]; end, co=colors, if type(co)==10 then c2=[]; for k=1:size(co,"*"), c2(k)=color(co(k)); end, co=c2; end
  held=ishold(); hold("on"); t=linspace(0,2*%pi,121); g=[]; h=[]; sh=struct("gainLines",[],"phaseLines",[]);
  for k=matrix(md(md<>0),1,-1), m=10^(k/20); r=m/abs(1-m^2); c=m^2/(1-m^2); e=plot2d(c+r*cos(t),r*sin(t),style=co(1)); e.line_style=3; g=[g;e]; end
  for a=matrix(ph,1,-1), n=tand(a); r=sqrt(1/4+1/(4*n^2)); e=plot2d(-0.5+r*cos(t),1/(2*n)+r*sin(t),style=co($)); e.line_style=3; h=[h;e]; end
  sh.gainLines=g; sh.phaseLines=h; if ~held then hold("off"); end
endfunction
//@ routh_t|[r, num] = routh_t(p) ; r = routh_t(h, k [,normalized])|Routh's table of a polynomial, or of the closed loop of h with the gain k (a number, or poly(0,"k") for a formal table). num is the number of sign changes in the first column.|routh_t(5*%s^3-10*%s^2+7*%s+20)
//! disp(routh_t(5*%s^3-10*%s^2+7*%s+20)) => 5. 7.\n -10. 20.\n 17. 0.\n 20. 0.
//! [r,n]=routh_t(5*%s^3-10*%s^2+7*%s+20); disp(n) => 2.
//! [r,n]=routh_t(1/(%s^3+2*%s^2+3*%s),1); disp(n, r(:,1)') => 0.\n 1. 2. 2.5 1.
//! k=poly(0,"k"); r=routh_t(1/(%s^2+2*%s+3),k); disp(horner(r(3,1),2)) => 5.
//! k=poly(0,"k"); r=routh_t(1/(%s^3+2*%s^2+3*%s),k,%f); disp(r(3,1)) => 6 - k
function [r,num]=routh_t(h,k,nz)
  if argn(2)<3 then nz=%t; end
  if argn(2)<2 then c=coeff(h); fm=%f; else nu=coeff(numer(h)); de=coeff(denom(h)); n=max(length(nu),length(de)); nu(1,n+1)=0; de(1,n+1)=0; nu=nu(1,1:n); de=de(1,1:n); c=de+k*nu; fm=type(k)==2; end
  n=length(c)-1; c=c($:-1:1); m=int(n/2)+1; a=c(1:2:$); b=c(2:2:$); num=[];
  if fm then
    r=zeros(n+1,m)*k; for j=1:length(a), r(1,j)=a(j); end, for j=1:length(b), r(2,j)=b(j); end, if nz then r=r/(1+0*k); end
    for i=3:n+1, for j=1:m-1, w=r(i-1,1)*r(i-2,j+1)-r(i-2,1)*r(i-1,j+1); if nz then w=w/r(i-1,1); end, r(i,j)=w; end, end
    return
  end
  r=zeros(n+1,m); r(1,1:length(a))=a; r(2,1:length(b))=b; ep=%eps;
  for i=3:n+1
    if and(r(i-1,:)==0) then nn=n-i+3; for j=1:m, r(i-1,j)=r(i-2,j)*max(nn-2*(j-1),0); end, elseif r(i-1,1)==0 then r(i-1,1)=ep; end
    for j=1:m-1, r(i,j)=(r(i-1,1)*r(i-2,j+1)-r(i-2,1)*r(i-1,j+1))/r(i-1,1); end
  end
  num=sum(abs(diff(sign(r(:,1)))))/2;
endfunction
//@ analpf|[hs, pols, zers, gain] = analpf(n, fdesign, rp, omega)|Analog low-pass filter: "butt", "cheb1", "cheb2" or "ellip"; rp gives the ripples, omega the cut-off in rad/s. hs is a continuous-time system.|h=analpf(3,"butt",[0 0],10)
//! h=analpf(3,"butt",[0 0],10); disp(h.dt, abs(abs(horner(h,10*%i))-1/sqrt(2))<1d-9) => "c"\n T
function [hs,pols,zers,gain]=analpf(n,fd,rp,omega)
  zers=[]; f=part(fd,1:4);
  if f=="butt" then [pols,gain]=zpbutt(n,omega);
  elseif fd=="cheb1" then [pols,gain]=zpch1(n,sqrt(1/(1-rp(1))^2-1),omega);
  elseif fd=="cheb2" then [zers,pols,gain]=zpch2(n,1/rp(2),omega);
  elseif f=="elli" then e=sqrt(1/(1-rp(1))^2-1); m=find_freq(e,1/rp(2),n); [zers,pols,gain]=zpell(e,1/rp(2),omega,omega/sqrt(m));
  else error("analpf: unknown design "+fd); end
  nu=%s^0; if length(zers)>0 then nu=poly(zers,"s"); end
  hs=syslin("c",real(gain)*nu,poly(pols,"s"));
endfunction
//@ cat:Statistics
//@ sample/samplef|s = sample(n, X [,"r"|"c"]) ; s = samplef(n, X, f [,"r"|"c"])|n random elements (or rows, or columns) of X with replacement; samplef draws them with the frequencies f.|sample(3,["a" "b" "c"])
//! s=sample(20,1:3); disp(size(s), and(s>=1&s<=3)) => 1. 20.\n T
//! s=sample(5,[1 2;3 4],"r"); disp(size(s), and(s(:,2)-s(:,1)==1)) => 5. 2.\n T
//! s=sample(4,["a" "b"],"c"); disp(size(s)) => 1. 4.
//! s=samplef(50,[1 2 3],[0 1 0]); disp(and(s==2)) => T
//! s=samplef(6,[1 2;3 4],[1 0],"r"); disp(and(s(:,1)==1)) => T
function s=sample(n,X,o)
  if argn(2)<3 then o="*"; end
  select o
  case {1,"r"} then s=X(grand(1,n,"uin",1,size(X,1)),:);
  case {2,"c"} then s=X(:,grand(1,n,"uin",1,size(X,2)));
  else s=X(grand(1,n,"uin",1,size(X,"*"))); s=matrix(s,1,-1);
  end
endfunction
function s=samplef(n,X,f,o)
  if argn(2)<4 then o="*"; end
  c=cumsum(matrix(f,1,-1)); u=grand(1,n,"unf",0,c($)); k=zeros(1,n); for i=1:n, k(i)=find(u(i)<c,1); end
  select o
  case {1,"r"} then s=X(k,:);
  case {2,"c"} then s=X(:,k);
  else s=matrix(X(k),1,-1);
  end
endfunction
//@ strange/nanmeanf|r = strange(x [,"r"|"c"]) ; m = nanmeanf(x, fre [,"r"|"c"])|Range max-min, and mean weighted by the frequencies fre where %nan is ignored; for each column with "r", each row with "c".|strange([1 5;2 9],"r")
//! disp(strange([1 5;2 9]), strange([1 5;2 9],"r"), strange([1 5;2 9],"c")) => 8.\n 1. 4.\n 4.\n 7.
//! disp(nanmeanf([1 %nan;3 5],[1 1;3 2]), nanmeanf([1 %nan;3 5],[1 1;3 2],1), nanmeanf([1 %nan;3 5],[1 1;3 2],"c")) => 3.3333333\n 2.5 5.\n 1.\n 3.8
function r=strange(x,o)
  if argn(2)<2 then o="*"; end
  select o
  case {1,"r"} then r=max(x,"r")-min(x,"r");
  case {2,"c"} then r=max(x,"c")-min(x,"c");
  else r=max(x)-min(x);
  end
endfunction
function m=nanmeanf(x,f,o)
  if argn(2)<3 then o="*"; end, if o==1 then o="r"; elseif o==2 then o="c"; end
  k=find(isnan(x)); x(k)=0; f(k)=0; m=sum(x.*f,o)./sum(f,o);
endfunction
//@ cat:Linear algebra
//@ genmarkov|M = genmarkov(rec, tr [,"perm"])|Random Markov matrix with recurrent classes of the sizes rec and tr transient states; "perm" shuffles the states.|M=genmarkov([2,1],2)
//! M=genmarkov([2,1],2,"perm"); disp(norm(sum(M,"c")-1)<1d-12) => T
//! M=genmarkov([2,1],2); disp(size(M), M(1,3:5)) => 5. 5.\n 0. 0. 0.
function M=genmarkov(rec,tr,fl)
  n=sum(rec)+tr; M=zeros(n,n); k=0;
  for q=matrix(rec,1,-1), B=rand(q,q)+0.1; M(k+1:k+q,k+1:k+q)=B./(sum(B,"c")*ones(1,q)); k=k+q; end
  if tr>0 then B=rand(tr,n)+0.1; M(k+1:n,:)=B./(sum(B,"c")*ones(1,n)); end
  if argn(2)==3 then p=grand(1,"prm",(1:n)'); M=M(p,p); end
endfunction
//@ adj2sp|A = adj2sp(xadj, iadj, v [,mn])|Sparse matrix from its column-by-column (compressed) form: rows iadj, values v, column starts xadj, size mn.|adj2sp([1 2 3],[2 1],[5 6],[3 2])
//! A=adj2sp([1 2 3],[2 1],[5 6],[3 2]); disp(full(A)) => 0. 6.\n 5. 0.\n 0. 0.
//! xadj=[1 3 4 5 6]; iadj=[1 2 1 3 2]; v=[1 2 3 4 5]; A=adj2sp(xadj,iadj,v); disp(full(A)) => 1. 3. 0. 0.\n 2. 0. 0. 5.\n 0. 0. 4. 0.
function A=adj2sp(xadj,iadj,v,mn)
  n=size(xadj,"*")-1; if argn(2)<4 then mn=[max(iadj) n]; end
  j=[]; for k=1:n, j=[j; k*ones(xadj(k+1)-xadj(k),1)]; end
  A=sparse([iadj(:) j],v(:),mn);
endfunction
//@ vec2list|L = vec2list(big, sizes [,ind])|List of matrices: the k-th one is made of the k-th column of big with the size sizes(k,:); ind gives the path of each one in a list of lists.|vec2list(1:2,[2 1;1 2])
//! L=vec2list([1 5;2 6],[2 1;1 2]); disp(L(1),L(2)) => 1.\n 2.\n 5. 6.
//! L=vec2list(1:4,ones(4,2),list(1,2,[3,1],[3,2,1])); disp(length(L), L(3)(1), L(3)(2)(1)) => 3.\n 3.\n 4.
function L=vec2list(v,sz,ind)
  L=list(); n=size(sz,1); if argn(2)<3 then ind=list(); for k=1:n, ind(k)=k; end, end
  for k=1:n, m=sz(k,1)*sz(k,2); if size(v,1)==1 then x=v(1,k)*ones(m,1); else x=v(1:m,k); end, L=%nl_lput(L,ind(k),matrix(x,sz(k,1),sz(k,2))); end
endfunction
function L=%nl_lput(L,p,x)
  if length(p)==1 then L(p)=x; else if length(L)>=p(1) then q=L(p(1)); else q=list(); end, L(p(1))=%nl_lput(q,p(2:$),x); end
endfunction
// extra outputs of functions written in JavaScript
function [x1,x2,res]=%nl_ricc(A,B,C,dom)
  n=size(A,1); if argn(2)==1 then H=A; n=n/2; A=H(1:n,1:n); B=-H(1:n,n+1:$); C=-H(n+1:$,1:n); dom="c"; end
  if dom=="c" then H=[A -B;-C -A']; [V,D]=spec(H); d=diag(D); k=find(real(d)<0); else H=[A+B*(A'\C) -B/A';-A'\C inv(A')]; [V,D]=spec(H); d=diag(D); k=find(abs(d)<1); end
  if length(k)<>n then error("riccati: no stabilizing solution: eigenvalues on the boundary."); end
  W=[real(V(:,k)) imag(V(:,k))]; [Q,R,E]=qr(W); Q=Q(:,1:n); x1=Q(n+1:2*n,:); x2=Q(1:n,:); X=x1/x2;
  if dom=="c" then res=norm(A'*X+X*A-X*B*X+C,1)/max(norm(X,1),%eps); else res=norm(A'*X*inv(eye(n,n)+B*X)*A-X+C,1)/max(norm(X,1),%eps); end
endfunction
function [S1,right,left]=%nl_ss2ss(S,T,F,G,fl)
  [A,B,C,D]=abcd(S); [n,m]=size(B); p=size(C,1); d=S.dt; ar=argn(2); if ar<3 then F=zeros(m,n); end, if ar<4 then G=zeros(n,p); end, if ar<5 then fl=0; end
  Ti=inv(T);
  if fl==0 then
    right=syslin(d,A+B*F,B,F,eye(m,m)); A1=A+B*F; C1=C+D*F; left=syslin(d,A1+G*C1,G,C1,eye(p,p)); S1=syslin(d,Ti*(A1+G*C1)*T,Ti*(B+G*D),C1*T,D);
  elseif fl==1 then
    Ae=A+G*C; Be=[B+G*D,-G]; De=[D,zeros(p,p)]; S1=syslin(d,Ti*(Ae+Be*F)*T,Ti*Be,(C+De*F)*T,De);
    left=syslin(d,Ae,[G,-G],C,[eye(p,p),zeros(p,p)]); right=syslin(d,Ae+Be*F,Be,F,eye(m+p,m+p));
  else
    A1=A+B*F; C1=C+D*F; S1=syslin(d,Ti*(A1+G*C1)*T,Ti*[B+G*D,-G],C1*T,[D,zeros(p,p)]);
    right=syslin(d,A1,B,F,eye(m,m)); left=syslin(d,A1+G*C1,[G,-G],C1,[eye(p,p),zeros(p,p)]);
  end
endfunction
function [Ds,NUM,chi]=%nl_ss2tf3(S)
  [A,B,C,D]=abcd(S); s=poly(0,"s"); if type(S.dt)<>10|S.dt<>"c" then s=poly(0,"z"); end
  Ds=D; chi=poly(A,varn(s)); h=ss2tf(syslin(S.dt,A,B,C,0*D)); [p,m]=size(D); NUM=zeros(p,m)*s;
  for i=1:p, for j=1:m, [r,q]=pdiv(chi*numer(h(i,j)),denom(h(i,j))); NUM(i,j)=clean(q,1d-9); end, end
endfunction
function [nt,dt,rk]=%nl_tz3(S)
  nt=trzeros(S); dt=ones(nt); if typeof(S)=="state-space" then T=S; else T=tf2ss(S); end
  w=0.7131+0.3577*%i; rk=rank(horner(T,w),1d-8);
endfunction
// minimal state-space realization by balancing: keep the states that are both reached and seen
function r=%nl_minss(s,tol)
  [A,B,C,D]=abcd(s); n=size(A,1); r=s; if n==0 then return, end
  for pass=1:2
    n=size(A,1); if n==0 then break, end
    K=B; X=B; for k=2:n, X=A*X/max(1,norm(A)); K=[K X]; end
    [U,q]=svd(K); if size(q,1)==1|size(q,2)==1 then q=q(1); else q=diag(q); end, k=sum(q>tol*max([q(:);1]));
    if k==0 then A=[]; B=zeros(0,size(B,2)); C=zeros(size(C,1),0); break, end
    U=U(:,1:k); W=A; A=(U'*W*U)'; W=B; B=(C*U)'; C=(U'*W)';
  end
  if A==[] then r=syslin(s.dt,[],[],[],D); else r=syslin(s.dt,A,B,C,D); end
endfunction
function [a,b,sig]=%nl_reglin(x,y)
  [n,p]=size(x); [m,q]=size(y); if p<>q then error("reglin: Wrong size for input arguments #1 and #2: Same column dimensions expected."); end
  xm=mean(x,"c"); ym=mean(y,"c"); X=x-xm*ones(1,p); Y=y-ym*ones(1,p); a=(X'\Y')'; b=ym-a*xm; sig=stdev(Y-a*X,"c");
endfunction
function yi=%nl_smooth(xy,st)
  x=xy(1,:); y=xy(2,:); if st==[] then st=(max(x)-min(x))/100; end, d=splin(x,y); xi=x(1):st:x($); if xi($)<x($) then xi=[xi x($)]; end, yi=[xi;interp(xi,x,y,d)];
endfunction
