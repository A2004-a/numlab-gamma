/* ===== Step 90 (plan step 6/20): control design – feedback, series, parallel, minreal, ctrb, obsv, place/ppol/acker, care, lqr ===== */
(function(){
const trim=c=>{c=c.slice();while(c.length>1&&c[c.length-1]===0)c.pop();return c.length?c:[0];};
const pm=(a,b)=>{const r=new Array(a.length+b.length-1).fill(0);a.forEach((x,i)=>b.forEach((y,j)=>{r[i+j]+=x*y;}));return r;};
const pa=(a,b,k)=>Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0)+k*(b[i]||0));
const mkR=(n,d,v,dt)=>{n=trim(n);d=trim(d);const l=d[d.length-1];return{pl:n.map(x=>x/l),dn:d.map(x=>x/l),v:v||'s',r:1,c:1,d:[NaN],cs:1,dt:dt===undefined?'c':dt};};
const mkPoly=c=>({pl:c.slice(),dn:[1],v:'s',r:1,c:1,d:[NaN]});
const asR=x=>{if(x&&x.ss)return F.ss2tf([x]);if(x&&x.pl)return x;if(x&&x.d&&x.d.length===1&&!isStr(x))return{pl:[x.d[0]],dn:[1],v:null,dt:'c'};throw Error('a system or a scalar gain is expected');};
const meta=(a,b)=>({v:a.v||b.v||'s',dt:a.dt!==undefined&&a.dt!=='c'?a.dt:(b.dt!==undefined?b.dt:'c')});
F.series=a=>{const x=asR(a[0]),y=asR(a[1]),m=meta(x,y);return mkR(pm(x.pl,y.pl),pm(x.dn,y.dn),m.v,m.dt);};
F.parallel=a=>{const x=asR(a[0]),y=asR(a[1]),m=meta(x,y);return mkR(pa(pm(x.pl,y.dn),pm(y.pl,x.dn),1),pm(x.dn,y.dn),m.v,m.dt);};
F.feedback=a=>{const g=asR(a[0]),h=a[1]?asR(a[1]):{pl:[1],dn:[1],v:null,dt:'c'},sg=a[2]?num(a[2],'feedback'):-1,m=meta(g,h);
  return mkR(pm(g.pl,h.dn),pa(pm(g.dn,h.dn),pm(g.pl,h.pl),-sg),m.v,m.dt);};
const rootsC=c=>{c=trim(c);if(c.length<2)return[];const r=F.roots([mkPoly(c)]);return Array.from({length:r.d.length},(_,i)=>[r.d[i],r.im?r.im[i]:0]);};
const fromRoots=(rs,lead)=>{let c=[[lead,0]];rs.forEach(z=>{const n=new Array(c.length+1).fill(0).map(()=>[0,0]);c.forEach((q,i)=>{n[i+1][0]+=q[0];n[i+1][1]+=q[1];n[i][0]-=q[0]*z[0]-q[1]*z[1];n[i][1]-=q[0]*z[1]+q[1]*z[0];});c=n;});return c.map(q=>q[0]);};
F.minreal=a=>{const g=asR(a[0]),tol=a[1]?num(a[1],'minreal'):1e-6;let zn=rootsC(g.pl),zd=rootsC(g.dn);
  const ln=g.pl[g.pl.length-1],ld=g.dn[g.dn.length-1];
  for(let i=zn.length-1;i>=0;i--){const j=zd.findIndex(q=>Math.hypot(q[0]-zn[i][0],q[1]-zn[i][1])<=tol*Math.max(1,Math.hypot(q[0],q[1])));if(j>=0){zn.splice(i,1);zd.splice(j,1);}}
  const r=mkR(fromRoots(zn,ln),fromRoots(zd,ld),g.v,g.dt);return r;};
const rows=m=>{const o=[];for(let i=0;i<m.r;i++)o.push(m.d.slice(i*m.c,i*m.c+m.c));return o;};
const fromR=(R,r,c)=>M(r,c,[].concat(...R));
const mm=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,x,k)=>s+x*B[k][j],0)));
const AB=x=>x&&x.ss?[x.A,x.B,x.C]:null;
F.ctrb=a=>{const sy=AB(a[0]),A=rows(sy?sy[0]:a[0]),B=rows(sy?sy[1]:a[1]),n=A.length;let cur=B,out=B.map(r=>r.slice());
  for(let k=1;k<n;k++){cur=mm(A,cur);cur.forEach((r,i)=>out[i].push(...r));}return fromR(out,n,B[0].length*n);};
F.obsv=a=>{const sy=AB(a[0]),A=rows(sy?sy[0]:a[0]),C=rows(sy?sy[2]:a[1]),n=A.length;let cur=C,out=C.map(r=>r.slice());
  for(let k=1;k<n;k++){cur=mm(cur,A);out.push(...cur.map(r=>r.slice()));}return fromR(out,out.length,n);};
F.isctrb=a=>BOOL(F.rank([F.ctrb(a)]).d[0]===(AB(a[0])?a[0].A.r:a[0].r));
F.isobsv=a=>BOOL(F.rank([F.obsv(a)]).d[0]===(AB(a[0])?a[0].A.r:a[0].r));
function place(A,B,p){
  if(B.c!==1)throw Error('place: only single-input systems are supported (use ppol for SISO)');
  const n=A.r;if(p.d.length!==n)throw Error('place: '+n+' poles are required');
  const C=F.ctrb([A,B]);if(F.rank([C]).d[0]<n)throw Error('place: the pair (A,B) is not controllable');
  let c=[[1,0]];for(let k=0;k<n;k++){const z=[p.d[k],p.im?p.im[k]:0],nn=new Array(c.length+1).fill(0).map(()=>[0,0]);
    c.forEach((q,i)=>{nn[i+1][0]+=q[0];nn[i+1][1]+=q[1];nn[i][0]-=q[0]*z[0]-q[1]*z[1];nn[i][1]-=q[0]*z[1]+q[1]*z[0];});c=nn;}
  const co=c.map(q=>q[0]); // ascending: co[0] + ... + co[n]*s^n
  const Ar=rows(A);let Pw=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0)),phi=Array.from({length:n},()=>new Array(n).fill(0));
  for(let k=0;k<=n;k++){phi=phi.map((r,i)=>r.map((x,j)=>x+co[k]*Pw[i][j]));Pw=mm(Pw,Ar);}
  const e=fromR([Array.from({length:n},(_,j)=>j===n-1?1:0)],1,n),Ci=F.inv([C]);
  return fromR(mm(mm(rows(e),rows(Ci)),phi),1,n);
}
F.place=a=>{const sy=a[0]&&a[0].ss;return sy?place(a[0].A,a[0].B,a[1]):place(a[0],a[1],a[2]);};
F.ppol=a=>place(a[0],a[1],a[2]);F.acker=F.ppol;
const T=m=>transpose(m);
function care(A,B,Q,R){
  const n=A.r,Ri=F.inv([R]),G=matmul(matmul(B,Ri),T(B));
  const Hm=[];const Ar=rows(A),Gr=rows(G),Qr=rows(Q);
  for(let i=0;i<n;i++)Hm.push([...Ar[i],...Gr[i].map(x=>-x)]);for(let i=0;i<n;i++)Hm.push([...Qr[i].map(x=>-x),...Ar.map(r=>-r[i])]);
  let Z=fromR(Hm,2*n,2*n);
  for(let it=0;it<200;it++){const Zi=F.inv([Z]);const det=Math.abs(F.det([Z]).d[0]),c=Math.pow(det,-1/(2*n));
    const Zn=M(Z.r,Z.c,Z.d.map((x,k)=>0.5*(c*x+Zi.d[k]/c)));const diff=Zn.d.reduce((s,x,k)=>s+Math.abs(x-Z.d[k]),0);Z=Zn;if(diff<1e-13*(1+n))break;}
  const Zr=rows(Z),S11=Zr.slice(0,n).map(r=>r.slice(0,n)),S12=Zr.slice(0,n).map(r=>r.slice(n)),S21=Zr.slice(n).map(r=>r.slice(0,n)),S22=Zr.slice(n).map(r=>r.slice(n));
  const I=(i,j)=>i===j?1:0;
  const Mt=[...S12,...S22.map((r,i)=>r.map((x,j)=>x+I(i,j)))],Rh=[...S11.map((r,i)=>r.map((x,j)=>-(x+I(i,j)))),...S21.map(r=>r.map(x=>-x))];
  const P=matmul(F.pinv([fromR(Mt,2*n,n)]),fromR(Rh,2*n,n));
  return M(n,n,P.d.map((x,k)=>{const i=Math.floor(k/n),j=k%n;return 0.5*(x+P.d[j*n+i]);}));
}
F.care=a=>care(a[0],a[1],a[2],a[3]||M(1,1,[1]));
FM.lqr=Object.assign(a=>{let A,B,Q,R;if(a[0]&&a[0].ss){A=a[0].A;B=a[0].B;Q=a[1];R=a[2]||M(1,1,[1]);}else{A=a[0];B=a[1];Q=a[2];R=a[3]||M(1,1,[1]);}
  const P=care(A,B,Q,R),K=matmul(matmul(F.inv([R]),T(B)),P),E=F.spec([M(A.r,A.c,A.d.map((x,k)=>x-matmul(B,K).d[k]))]);return[K,P,E];},{__w:1});
F.lqr=a=>FM.lqr(a)[0];
'series parallel feedback minreal ctrb obsv isctrb isobsv place ppol acker care lqr'.split(' ').forEach(n=>CPASS.add(n));
[['disp(poles(feedback(tf(1,[1 1]),1)))','-2'],['g=parallel(tf(1,[1 1]),tf(1,[1 2])); disp(dcgain(g))','1.5'],['g=series(tf(2,[1 1]),tf(3,[1 2])); disp(dcgain(g))','3'],
 ['g=feedback(tf(1,[1 2 0]),1); disp(poles(g))','-1'],['g=minreal(tf([1 1],[1 3 2])); disp(size(poles(g)))','1'],['disp(size(ctrb([0 1;0 0],[0;1])))','2'],
 ['disp(obsv([0 1;0 0],[1 0]))','1'],['K=place([0 1;0 0],[0;1],[-1 -2]); disp(K)','2'],['K=place([0 1;0 0],[0;1],[-1 -2]); disp(K)','3'],
 ['K=lqr([0 1;0 0],[0;1],eye(2,2),1); disp(K)','1.7321'],['[K,P,E]=lqr(0,1,1,1); disp(P)','1'],['disp(isctrb([0 1;0 0],[0;1]))','T'],
 ['sys=ss([0 1;0 0],[0;1],[1 0],0); K=place(sys,[-3 -4]); disp(K)','12']].forEach(r=>nlTest('design',r[0],r[1]));
addHelp(String.raw`cat:Control design (step 90)
feedback|feedback(G[,H[,sign]])|Closed-loop G/(1+G*H) (negative feedback by default; sign=+1 for positive).|feedback(tf(1,[1 2 0]),1)
series|series(G1,G2)|Cascade G1*G2.|series(tf(1,[1 1]),tf(1,[1 2]))
parallel|parallel(G1,G2)|Parallel connection G1+G2.|parallel(tf(1,[1 1]),tf(1,[1 2]))
minreal|minreal(G[,tol])|Cancel common poles and zeros of a transfer function.|minreal(tf([1 1],[1 3 2]))
ctrb|ctrb(A,B) / ctrb(sys)|Controllability matrix [B AB A^2B ...].|ctrb([0 1;0 0],[0;1])
obsv|obsv(A,C) / obsv(sys)|Observability matrix [C;CA;CA^2...].|obsv([0 1;0 0],[1 0])
isctrb|isctrb(A,B)|%t if the pair is controllable.|isctrb([0 1;0 0],[0;1])
place|K=place(A,B,p) / K=place(sys,p)|Single-input pole placement (Ackermann): eig(A-B*K)=p. ppol and acker are aliases.|place([0 1;0 0],[0;1],[-1 -2])
care|P=care(A,B,Q[,R])|Solution of the continuous algebraic Riccati equation A'P+PA-PBR^-1B'P+Q=0.|care(0,1,1,1)
lqr|[K,P,E]=lqr(A,B,Q,R)|Linear-quadratic regulator: u=-Kx, closed-loop eigenvalues E.|lqr([0 1;0 0],[0;1],eye(2,2),1)`);
addDemo('demo_step90_design.sce',String.raw`// Step 90: feedback and state feedback design
G = tf(1, [1 2 0]);
T = feedback(G, 1)          // unity negative feedback
disp(poles(T))
A = [0 1; 0 0]; B = [0; 1];
K = place(A, B, [-2 -3])    // put the poles at -2, -3
disp(spec(A - B*K))
[Kl, P, E] = lqr(A, B, eye(2,2), 1)
disp(isctrb(A, B))
`);
addNews('Step 90 – Control design','feedback, series, parallel, minreal, ctrb/obsv (+isctrb/isobsv), place/ppol/acker pole placement, care (algebraic Riccati) and lqr. See demo_step90_design.sce.');
})();

