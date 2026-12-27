/* ===== Step 108 (plan step 4/20): control systems II – pole, zero, zpk, tf2zpk, c2d, d2c, dscr, dare, dlqr, lqe, riccati, cloop, pfss ===== */
(function(){
const isSys=v=>!!v&&(v.ss||v.pl);
const need=(v,fn)=>{if(!isSys(v))throw Error(fn+': a linear system (tf, ss or syslin) is expected');return v;};
const Zm=(r,c)=>M(r,c,new Array(r*c).fill(0));
const Im=n=>{const m=Zm(n,n);for(let i=0;i<n;i++)m.d[i*n+i]=1;return m;};
const tr=m=>{const d=new Array(m.d.length);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[j*m.r+i]=m.d[i*m.c+j];return M(m.c,m.r,d);};
const add=(a,b,k)=>M(a.r,a.c,a.d.map((x,i)=>x+(k===undefined?1:k)*b.d[i]));
const sc=(a,k)=>M(a.r,a.c,a.d.map(x=>x*k));
const inv=m=>F.inv([m]);
const toSS=s=>s.ss?s:F.tf2ss([s]);
const back=(ss,orig)=>orig.ss?ss:F.ss2tf([ss]);
const mkS=(A,B,C,D,dt)=>F.ss(typeof dt==='number'?[A,B,C,D,S(dt)]:[A,B,C,D]);
// ---- zero/pole/gain ----
F.pole=a=>F.poles(a);F.zero=a=>F.trzeros(a);F.tzero=F.zero;
const polyRoots=(re,im)=>{let cr=[1],ci=[0];for(let k=0;k<re.length;k++){const nr=new Array(cr.length+1).fill(0),ni=new Array(cr.length+1).fill(0);
  for(let i=0;i<cr.length;i++){nr[i]+=cr[i];ni[i]+=ci[i];const pr=cr[i]*re[k]-ci[i]*im[k],pi=cr[i]*im[k]+ci[i]*re[k];nr[i+1]-=pr;ni[i+1]-=pi;}cr=nr;ci=ni;}
  const mx=Math.max(1,...cr.map(Math.abs));if(ci.some(v=>Math.abs(v)>1e-9*mx))throw Error('zpk: complex roots must come in conjugate pairs');return cr;};
const rootsOfM=v=>{if(!v||isStr(v)||!v.d)throw Error('zpk: numeric roots expected');return[v.d,v.im||new Array(v.d.length).fill(0)];};
F.zpk=a=>{if(a.length<3)throw Error('zpk: zpk(z,p,k [,Ts])');const z=rootsOfM(a[0]),p=rootsOfM(a[1]),k=a[2].d[0];
  if(z[0].length>p[0].length)throw Error('zpk: the system must be proper (more zeros than poles)');
  const n=polyRoots(z[0],z[1]).map(x=>x*k),d=polyRoots(p[0],p[1]);return F.tf([M(1,n.length,n),M(1,d.length,d)].concat(a[3]?[a[3]]:[]));};
F.zpk2tf=F.zpk;
FM.tf2zpk=Object.assign(a=>{const g=a[0].ss?F.ss2tf([a[0]]):need(a[0],'tf2zpk');const k=g.pl[g.pl.length-1];return[F.trzeros([g]),F.poles([g]),S(k)];},{__w:1});F.tf2zpk=a=>FM.tf2zpk(a)[0];
FM.ss2zp=FM.tf2zpk;F.ss2zp=F.tf2zpk;
F.zp2ss=a=>F.tf2ss([F.zpk(a)]);
// ---- sampling ----
const c2dSS=(s,h,m)=>{const n=s.A.r;
  if(m==='tustin'){const W=inv(add(Im(n),s.A,-h/2));const Ad=matmul(W,add(Im(n),s.A,h/2)),Bd=sc(matmul(W,s.B),h),Cd=matmul(s.C,W),Dd=add(s.D,matmul(matmul(s.C,W),s.B),h/2);return mkS(Ad,Bd,Cd,Dd,h);}
  const m2=n+s.B.c,G=Zm(m2,m2);for(let i=0;i<n;i++){for(let j=0;j<n;j++)G.d[i*m2+j]=s.A.d[i*n+j]*h;for(let j=0;j<s.B.c;j++)G.d[i*m2+n+j]=s.B.d[i*s.B.c+j]*h;}
  const E=F.expm([G]),Ad=Zm(n,n),Bd=Zm(n,s.B.c);for(let i=0;i<n;i++){for(let j=0;j<n;j++)Ad.d[i*n+j]=E.d[i*m2+j];for(let j=0;j<s.B.c;j++)Bd.d[i*s.B.c+j]=E.d[i*m2+n+j];}
  return mkS(Ad,Bd,s.C,s.D,h);};
const mth=a=>{const m=a[2]&&isStr(a[2])?a[2].str.toLowerCase():'zoh';if(m!=='zoh'&&m!=='tustin'&&m!=='bilinear')throw Error('c2d: method must be "zoh" or "tustin"');return m==='bilinear'?'tustin':m;};
F.c2d=a=>{if(a.length<2)throw Error('c2d: c2d(sys,Ts,method)');const s=need(a[0],'c2d'),h=a[1].d[0];if(!(h>0))throw Error('c2d: sample time must be positive');
  if(s.dt!=='c')throw Error('c2d: the system is already discrete-time');const m=mth(a);return back(c2dSS(toSS(s),h,m),s);};
F.d2c=a=>{if(a.length<1)throw Error('d2c: d2c(sys,method)');const s=need(a[0],'d2c');if(typeof s.dt!=='number')throw Error('d2c: a discrete-time system with a sample time is expected');
  const m=a[1]&&isStr(a[1])?a[1].str.toLowerCase():'zoh';if(m!=='zoh'&&m!=='tustin')throw Error('d2c: method must be "zoh" or "tustin"');
  const ss=toSS(s),h=s.dt,n=ss.A.r;let A,B,C,D;
  if(m==='tustin'){A=sc(matmul(inv(add(ss.A,Im(n),1)),add(ss.A,Im(n),-1)),2/h);const Wm=add(Im(n),A,-h/2);B=sc(matmul(Wm,ss.B),1/h);C=matmul(ss.C,Wm);D=add(ss.D,matmul(ss.C,matmul(Wm,ss.B)),-0.5);}
  else{A=sc(F.logm([ss.A]),1/h);B=matmul(matmul(A,inv(add(ss.A,Im(n),-1))),ss.B);C=ss.C;D=ss.D;}
  return back(mkS(A,B,C,D,'c'),s);};
F.dscr=a=>F.c2d([a[0],a[1],a[2]||STR('zoh')]);
// ---- discrete Riccati, LQR, Kalman ----
const dareSolve=(A,B,Q,R)=>{const n=A.r;let X=Q;for(let it=0;it<20000;it++){const BXB=add(R,matmul(matmul(tr(B),X),B)),K=matmul(inv(BXB),matmul(matmul(tr(B),X),A));
  const Xn=add(add(matmul(matmul(tr(A),X),A),Q),matmul(matmul(tr(A),matmul(X,B)),K),-1);let df=0,nm=1e-300;for(let i=0;i<Xn.d.length;i++){df=Math.max(df,Math.abs(Xn.d[i]-X.d[i]));nm=Math.max(nm,Math.abs(Xn.d[i]));}X=Xn;if(df<1e-13*nm)return X;}
  throw Error('dare: the iteration did not converge (check stabilizability)');};
F.dare=a=>{if(a.length<3)throw Error('dare: dare(A,B,Q,R)');const A=a[0],B=a[1];if(A.r!==A.c||B.r!==A.r)throw Error('dare: inconsistent dimensions');return dareSolve(A,B,a[2],a[3]||M(1,1,[1]));};
FM.dlqr=a=>{if(a.length<3)throw Error('dlqr: dlqr(A,B,Q,R)');const A=a[0],B=a[1],Q=a[2],R=a[3]||M(1,1,[1]);if(A.r!==A.c||B.r!==A.r)throw Error('dlqr: inconsistent dimensions');
  const X=dareSolve(A,B,Q,R),K=matmul(inv(add(R,matmul(matmul(tr(B),X),B))),matmul(matmul(tr(B),X),A));return[K,X,F.spec([add(A,matmul(B,K),-1)])];};F.dlqr=a=>FM.dlqr(a)[0];
FM.lqe=a=>{let A,G,C,Q,R;if(a.length>=5){[A,G,C,Q,R]=a;}else if(a.length===4){[A,C,Q,R]=a;G=Im(A.r);}else throw Error('lqe: lqe(A,G,C,Q,R)');
  const P=F.care([tr(A),tr(C),matmul(matmul(G,Q),tr(G)),R]),L=matmul(matmul(P,tr(C)),inv(R));return[L,P,F.spec([add(A,matmul(L,C),-1)])];};F.lqe=a=>FM.lqe(a)[0];
// riccati(A,B,C,"c"|"d"): A'X+XA-XBX+C=0 (c) or X=A'XA-A'XB(R+B'XB)^-1B'XA+Q written with the Scilab data (A,B=G,C)
F.riccati=a=>{if(a.length<4)throw Error('riccati: riccati(A,B,C,"c"|"d")');const A=a[0],Bm=a[1],C=a[2],dom=a[3]&&isStr(a[3])?a[3].str:'';
  if(dom!=='c'&&dom!=='d')throw Error('riccati: domain must be "c" or "d"');if(A.r!==A.c||Bm.r!==A.r||Bm.c!==A.r||C.r!==A.r)throw Error('riccati: inconsistent dimensions');
  const n=A.r,ev=FM.spec?FM.spec([Bm]):null;let Bf;
  if(ev&&ev.length>1){const V=ev[0],D=ev[1];Bf=Zm(n,n);for(let i=0;i<n;i++)for(let j=0;j<n;j++)Bf.d[i*n+j]=V.d[i*n+j]*Math.sqrt(Math.max(D.d[j*n+j],0));}else Bf=Im(n);
  return dom==='c'?F.care([A,Bf,C,Im(n)]):dareSolve(A,Bf,C,Im(n));};
F.cloop=a=>F.feedback([a[0],S(1)]);
// ---- partial fractions of a SISO transfer function: list of first/second order terms ----
F.pfss=a=>{const g=a[0].ss?F.ss2tf([a[0]]):need(a[0],'pfss');const n=g.pl,d=g.dn,N=d.length-1;
  if(n.length>d.length)throw Error('pfss: the transfer function must be proper');
  const ev=(c,re,im)=>{let sr=0,si=0;for(let i=c.length-1;i>=0;i--){const tr_=sr*re-si*im+c[i],ti=sr*im+si*re;sr=tr_;si=ti;}return[sr,si];};
  const dd=d.slice(1).map((c,i)=>c*(i+1));const ro=F.roots([F.tf([M(1,1,[1]),M(1,d.length,d.slice().reverse())])].map(t=>({pl:t.dn,dn:[1],v:'s',r:1,c:1,d:[NaN]})));
  const pr=ro.d,pi=ro.im||new Array(pr.length).fill(0),out=[],used=new Array(pr.length).fill(false);
  const items=[];
  for(let i=0;i<pr.length;i++){if(used[i])continue;
    for(let j=i+1;j<pr.length;j++)if(Math.abs(pr[j]-pr[i])<1e-7&&Math.abs(pi[j]-pi[i])<1e-7)throw Error('pfss: repeated poles are not supported');
    const nu=ev(n,pr[i],pi[i]),de=ev(dd,pr[i],pi[i]),q=de[0]*de[0]+de[1]*de[1],cr=(nu[0]*de[0]+nu[1]*de[1])/q,ci=(nu[1]*de[0]-nu[0]*de[1])/q;
    if(Math.abs(pi[i])<1e-9){used[i]=true;items.push(F.tf([M(1,1,[cr]),M(1,2,[1,-pr[i]])]));}
    else{let k=-1;for(let j=0;j<pr.length;j++)if(!used[j]&&j!==i&&Math.abs(pr[j]-pr[i])<1e-7&&Math.abs(pi[j]+pi[i])<1e-7){k=j;break;}
      if(k<0)throw Error('pfss: complex poles must come in conjugate pairs');used[i]=used[k]=true;
      items.push(F.tf([M(1,2,[2*cr,-2*(cr*pr[i]+ci*pi[i])]),M(1,3,[1,-2*pr[i],pr[i]*pr[i]+pi[i]*pi[i]])]));}}
  if(n.length===d.length)items.push(F.tf([M(1,1,[n[n.length-1]/d[d.length-1]]),M(1,1,[1])]));
  return {ct:'list',r:1,c:1,items:items,names:null,d:[NaN]};};
'pole zero tzero zpk zpk2tf tf2zpk ss2zp zp2ss c2d d2c dscr dare dlqr lqe riccati cloop pfss'.split(' ').forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Control systems II (step 108)
pole/zero|pole(sys)|Poles and transmission zeros of a system (same as poles / trzeros).|pole(tf([1],[1 3 2]))
zpk/zpk2tf|zpk(z,p,k[,Ts])|Transfer function from zeros, poles and gain.|zpk([-1],[-2 -3],5)
tf2zpk/ss2zp|[z,p,k]=tf2zpk(sys)|Zeros, poles and gain of a system. zp2ss gives the state-space form.|[z,p,k]=tf2zpk(tf([1 1],[1 3 2]))
c2d|c2d(sys,Ts,"zoh"|"tustin")|Discretises a continuous system (exact zero-order hold or Tustin).|c2d(tf([1],[1 1]),0.1)
d2c|d2c(sys,"zoh"|"tustin")|Converts a discrete system with sample time back to continuous time.|d2c(c2d(tf([1],[1 1]),0.1))
dscr|dscr(sys,Ts)|Scilab name of c2d with zero-order hold.|dscr(tf([1],[1 1]),0.1)
dare|X=dare(A,B,Q,R)|Discrete algebraic Riccati equation.|dare(1,1,1,1)
dlqr|[K,X,E]=dlqr(A,B,Q,R)|Discrete LQR gain u=-Kx.|dlqr(1,1,1,1)
lqe|[L,P,E]=lqe(A,G,C,Q,R)|Kalman estimator gain for the continuous system.|lqe(0,1,1,1,1)
riccati|riccati(A,B,C,"c"|"d")|Scilab-style Riccati equation solver.|riccati(0,1,1,"c")
cloop|cloop(sys)|Unity negative feedback closed loop.|cloop(tf([1],[1 1]))
pfss|pfss(sys)|Partial-fraction expansion into first and second order terms (distinct poles).|pfss(tf([1],[1 3 2]))
`);
[['g=tf([1],[1 3 2]); p=pole(g); disp(gsort(p)(1))','-1'],['g=tf([1 1],[1 3 2]); disp(zero(g))','-1'],
 ['g=zpk([-1],[-2 -3],5); [z,p,k]=tf2zpk(g); disp(k)','5'],['g=zpk([],[-1 -2],2); disp(dcgain(g))','1'],['g=zpk([],[-1+%i -1-%i],2); disp(dcgain(g))','1'],
 ['gd=c2d(tf([1],[1 1]),0.1); disp(round(1e4*dcgain(gd))/1e4)','1'],['gd=c2d(tf([1],[1 1]),0.1); [z,p,k]=tf2zpk(gd); disp(round(1e5*p)/1e5)','0.90484'],
 ['gd=c2d(tf([1],[1 1]),0.1,"tustin"); disp(round(1e4*dcgain(gd))/1e4)','1'],['gd=c2d(tf([1],[1 1]),0.1,"tustin"); [z,p,k]=tf2zpk(gd); disp(round(1e4*p)/1e4)','0.9048'],
 ['g=tf([2],[1 3 2]); gc=d2c(c2d(g,0.05)); [z,p,k]=tf2zpk(gc); disp(round(1e3*gsort(p)(1))/1e3)','-1'],
 ['g=tf([2],[1 3 2]); gc=d2c(c2d(g,0.05,"tustin"),"tustin"); disp(round(1e3*dcgain(gc))/1e3)','1'],
 ['disp(round(1e4*dare(1,1,1,1))/1e4)','1.618'],['[K,X,E]=dlqr(1,1,1,1); disp(round(1e3*K)/1e3)','0.618'],
 ['[L,P,E]=lqe(0,1,1,1,1); disp(round(1e3*P)/1e3)','1'],['disp(round(1e3*riccati(0,1,1,"c"))/1e3)','1'],
 ['g=cloop(tf([1],[1 1])); disp(dcgain(g))','0.5'],
 ['l=pfss(tf([1],[1 3 2])); disp(size(l))','2'],['l=pfss(tf([1],[1 3 2])); disp(dcgain(l(1))+dcgain(l(2)))','0.5'],
 ['l=pfss(tf([1],[1 2 5])); disp(size(l))','1'],['l=pfss(tf([1],[1 2 5])); disp(round(1e4*dcgain(l(1)))/1e4)','0.2'],
 ['try, zpk([1 2 3],[1],1); catch, disp("err"); end','err'],['try, c2d(tf([1],[1 1]),-1); catch, disp("err"); end','err'],
 ['try, c2d(c2d(tf([1],[1 1]),1),1); catch, disp("err"); end','err'],['try, d2c(tf([1],[1 1])); catch, disp("err"); end','err'],['try, riccati(1,1,1,"x"); catch, disp("err"); end','err']].forEach(r=>nlTest('ctl108',r[0],r[1]));
addNews('Step 108 – Control systems II','pole/zero, zpk, tf2zpk, c2d/d2c (zoh and tustin), dscr, dare, dlqr, lqe, riccati, cloop and pfss.');

