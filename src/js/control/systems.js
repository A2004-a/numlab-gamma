/* ===== Step 87 (plan step 3/20): control systems I – syslin, tf, ss, tf2ss, ss2tf, ssdata, tfdata, poles, trzeros, dcgain, damp, sys.num/.den/.A/.B/.C/.D/.dt ===== */
(function(){
const trim=c=>{c=c.slice();while(c.length>1&&c[c.length-1]===0)c.pop();return c.length?c:[0];};
const mkP=(c,v)=>({pl:trim(c),dn:[1],v:v||'s',r:1,c:1,d:[NaN]});
const mkR=(n,d,v,dt)=>{n=trim(n);d=trim(d);const l=d[d.length-1];if(l!==1){n=n.map(x=>x/l);d=d.map(x=>x/l);}return{pl:n,dn:d,v:v||'s',r:1,c:1,d:[NaN],cs:1,dt:dt===undefined?'c':dt};};
const Z=(r,c)=>M(r,c,new Array(r*c).fill(0));
const eyeN=n=>{const m=Z(n,n);for(let i=0;i<n;i++)m.d[i*n+i]=1;return m;};
const addM=(a,b,k)=>M(a.r,a.c,a.d.map((x,i)=>x+k*b.d[i]));
const trc=m=>{let t=0;for(let i=0;i<m.r;i++)t+=m.d[i*m.c+i];return t;};
const dtOf=x=>{if(isStr(x)){const t=x.str.trim().toLowerCase();return t==='d'||t==='c'?t:(()=>{throw Error('syslin: domain must be "c", "d" or a sample time')})();}return num(x,'syslin');};
const mkSS=(A,B,C,D,x0,dt)=>({ss:1,cs:1,A,B,C,D,x0:x0||Z(A.r,1),dt:dt===undefined?'c':dt,r:1,c:1,d:[NaN]});
const dtTxt=dt=>dt==='c'?'continuous-time':(dt==='d'?'discrete-time':'discrete-time (Ts='+dt+')');
F.syslin=a=>{
  if(a.length<2)throw Error('syslin: syslin(dom, N, D) | syslin(dom, H) | syslin(dom, A, B, C [,D [,x0]])');
  const dt=dtOf(a[0]);
  if(isPl(a[1])&&a.length===2)return mkR(a[1].pl,a[1].dn,a[1].v,dt);
  if(isPl(a[1])||isPl(a[2])){const n=isPl(a[1])?a[1]:mkP([a[1].d[0]]),d=isPl(a[2])?a[2]:mkP([a[2].d[0]]);return mkR(pm(n,d.dn[0]===1&&d.dn.length===1?[1]:[1]).n,d.pl,n.v,dt);}
  if(a.length>=4){const A=a[1],B=a[2],C=a[3],D=a[4]||Z(C.r,B.c);if(A.r!==A.c||B.r!==A.r||C.c!==A.c)throw Error('syslin: inconsistent dimensions of A, B, C');return mkSS(A,B,C,D,a[5],dt);}
  throw Error('syslin: invalid arguments');
};
const pm=(n)=>({n:n.pl});
F.tf=a=>{
  if(a.length===1&&isPl(a[0]))return mkR(a[0].pl,a[0].dn,a[0].v,'c');
  if(a.length<2)throw Error('tf: tf(num_coeffs, den_coeffs [,Ts]) with coefficients in descending powers');
  const n=a[0].d.slice().reverse(),d=a[1].d.slice().reverse();
  return mkR(n,d,a[2]?'z':'s',a[2]?num(a[2],'tf'):'c');
};
F.ss=a=>{const A=a[0],B=a[1],C=a[2],D=a[3]||Z(C.r,B.c);return mkSS(A,B,C,D,null,a[4]?num(a[4],'ss'):'c');};
const ratOf=g=>{if(!g||!g.pl)throw Error('a transfer function (rational) is expected');return g;};
const sisoCheck=(s,nm)=>{if(s.B.c!==1||s.C.r!==1)throw Error(nm+': only single-input single-output systems are supported');};
function tf2ss(g){
  g=ratOf(g);let n=g.pl.slice(),d=g.dn.slice();const N=d.length-1;
  if(n.length>d.length)throw Error('tf2ss: the transfer function must be proper');
  let Dv=0;
  if(n.length===d.length){Dv=n[n.length-1]/d[d.length-1];n=n.map((x,i)=>x-Dv*d[i]);n=trim(n);}
  if(N===0)return mkSS(M(0,0,[]),M(0,1,[]),M(1,0,[]),S(Dv),null,g.dt);
  const A=Z(N,N);for(let i=0;i<N-1;i++)A.d[i*N+i+1]=1;for(let j=0;j<N;j++)A.d[(N-1)*N+j]=-d[j]/d[N];
  const B=Z(N,1);B.d[N-1]=1;const C=Z(1,N);for(let j=0;j<N;j++)C.d[j]=(n[j]||0)/d[N];
  return mkSS(A,B,C,S(Dv),null,g.dt);
}
function ss2tf(sy){
  sisoCheck(sy,'ss2tf');const n=sy.A.r,v=sy.dt==='c'||typeof sy.dt==='number'&&false?'s':(sy.dt==='c'?'s':'z');
  const D=sy.D.d[0]||0;
  if(n===0)return mkR([D],[1],v,sy.dt);
  let Mk=eyeN(n),ak,den=new Array(n+1).fill(0);den[n]=1;let num=new Array(n+1).fill(0);
  for(let k=1;k<=n;k++){
    const cb=matmul(matmul(sy.C,Mk),sy.B).d[0];num[n-k]+=cb;
    ak=-trc(matmul(sy.A,Mk))/k;den[n-k]=ak;
    Mk=addM(matmul(sy.A,Mk),eyeN(n),ak);
  }
  num=num.map((x,i)=>x+D*den[i]);
  const cl=x=>x.map(q=>Math.abs(q)<1e-12?0:q);
  return mkR(cl(num),cl(den),v,sy.dt);
}
F.tf2ss=a=>tf2ss(a[0]);F.ss2tf=a=>ss2tf(a[0]);
F.ss2ss=a=>a[0];
FM.ssdata=Object.assign((a)=>{const y=a[0].ss?a[0]:tf2ss(a[0]);return[y.A,y.B,y.C,y.D,y.x0];},{__w:1});F.ssdata=a=>FM.ssdata(a)[0];
FM.tfdata=Object.assign((a)=>{const g=a[0].ss?ss2tf(a[0]):a[0];return[mkP(g.pl,g.v),mkP(g.dn,g.v)];},{__w:1});F.tfdata=a=>FM.tfdata(a)[0];
const asTf=x=>x.ss?ss2tf(x):ratOf(x);
const rootsOf=(c,v)=>c.length<2?M(0,0,[]):F.roots([mkP(c,v)]);
F.poles=a=>{const x=a[0];if(x.ss)return F.spec([x.A]);return rootsOf(ratOf(x).dn,x.v);};
F.trzeros=a=>{const g=asTf(a[0]);return rootsOf(g.pl,g.v);};

F.dcgain=a=>{const g=asTf(a[0]);const x0=g.dt==='c'?0:1,ev=c=>c.reduce((s,q,i)=>s+q*Math.pow(x0,i),0);const dn=ev(g.dn);return S(dn===0?Infinity*Math.sign(ev(g.pl)||1):ev(g.pl)/dn);};
'syslin tf ss tf2ss ss2tf ssdata tfdata poles trzeros dcgain issystem isproper __cf'.split(' ').forEach(n=>CPASS.add(n));
F.issystem=a=>BOOL(!!(a[0]&&a[0].cs));
F.isproper=a=>{const g=asTf(a[0]);return BOOL(g.pl.length<=g.dn.length);};
F.__cf=a=>{const x=a[0],f=a[1].str;
  if(x.ss){const m={A:x.A,B:x.B,C:x.C,D:x.D,X0:x.x0,x0:x.x0};if(f==='dt')return typeof x.dt==='number'?S(x.dt):STR(x.dt);if(m[f])return m[f];throw Error('Unknown field: '+f);}
  if(f==='num')return mkP(x.pl,x.v);if(f==='den')return mkP(x.dn,x.v);if(f==='dt')return typeof x.dt==='number'?S(x.dt):STR(x.dt);
  throw Error('Unknown field: '+f);};
const evM=evaluate;
evaluate=function(src,c){
  if(typeof src==='string'&&src.indexOf('.')>=0){let names=null;scope.forEach((v,k)=>{if(v&&v.cs)(names=names||[]).push(k);});
    if(names)names.forEach(k=>{src=src.replace(new RegExp('(^|[^\\w.%"\'])'+k+'\\.(num|den|dt|A|B|C|D|X0|x0)(?!\\w)','g'),(m0,p,f)=>p+'__cf('+k+',"'+f+'")');});}
  return evM(src,c);
};
const oTy=F.typeof,oVT=varType;
F.typeof=a=>a[0]&&a[0].ss?STR('state-space'):oTy(a);
varType=function(v){return v&&v.ss?'state-space':oVT(v);};
const ssText=y=>{const nu=y.B.c,ny=y.C.r;
  return '   '+dtTxt(y.dt)+' state-space system ('+nu+' input, '+ny+' output, '+y.A.r+' state'+(y.A.r===1?'':'s')+')\n\n   A =\n'+fmtBody(y.A)+'\n   B =\n'+fmtBody(y.B)+'\n   C =\n'+fmtBody(y.C)+'\n   D =\n'+(y.D.d?fmtBody(y.D):'')+'\n';};
const oFV=fmtVal,oDS=dispStr;
fmtVal=function(n,v){return v&&v.ss?' '+n+'  =\n\n'+ssText(v):oFV(n,v);};
dispStr=function(v){return v&&v.ss?ssText(v):oDS(v);};
const oSz=F.size;F.size=a=>a[0]&&a[0].ss&&a.length===1?M(1,2,[a[0].C.r,a[0].B.c]):oSz(a);
const near=(x,v)=>Math.abs(x-v)<1e-9;
[['s=%s; g=syslin("c",1/(s+1)); disp(g.dt)','c'],['s=%s; g=syslin("c",(s+3)/(s^2+3*s+2)); disp(g.den)','2'],
 ['sys=tf2ss(syslin("c",1/(%s^2+3*%s+2))); disp(sys.A)','-3'],['sys=syslin("c",[0 1;-2 -3],[0;1],[1 0]); g=ss2tf(sys); disp(g.den)','3'],
 ['s=%s; g=syslin("c",(s+3)/(s^2+3*s+2)); disp(dcgain(g))','1.5'],['g=tf([1 3],[1 3 2]); disp(poles(g))','-2'],['g=tf([1 3],[1 3 2]); disp(trzeros(g))','-3'],
 ['sys=ss([0 1;-2 -3],[0;1],[1 0],0); disp(typeof(sys))','state-space'],['sys=ss(-1,1,1,0); g=ss2tf(sys); disp(g.num)','1'],
 ['g=tf(2,[1 2]); sys=tf2ss(g); disp(sys.C)','2'],['[A,B,C,D]=ssdata(tf(1,[1 2])); disp(A)','-2'],['[N,D]=tfdata(ss(-1,1,1,0)); disp(D)','1'],['disp(issystem(tf(1,[1 1])))','T'],['sys=ss([0 1;-2 -3],[0;1],[1 0],0); disp(poles(sys))','-2']].forEach(r=>nlTest('control',r[0],r[1]));
addHelp(String.raw`cat:Control systems I (step 87)
syslin|syslin(dom,N,D) / syslin(dom,H) / syslin(dom,A,B,C[,D[,x0]])|Create a linear system: dom is "c", "d" or a sample time. Rational or state-space.|s=%s; g=syslin("c",1/(s+1))
tf|tf(num,den[,Ts])|Transfer function from coefficient vectors in descending powers.|tf([1 3],[1 3 2])
ss|ss(A,B,C,D)|State-space system.|ss([0 1;-2 -3],[0;1],[1 0],0)
tf2ss|sys=tf2ss(g)|Controllable canonical state-space realisation of a SISO transfer function.|tf2ss(tf(1,[1 3 2]))
ss2tf|g=ss2tf(sys)|Transfer function of a SISO state-space system (Faddeev-LeVerrier).|ss2tf(ss(-1,1,1,0))
ssdata|[A,B,C,D,x0]=ssdata(sys)|State-space matrices of a system.|[A,B,C,D]=ssdata(tf(1,[1 2]))
tfdata|[N,D]=tfdata(sys)|Numerator and denominator polynomials.|[N,D]=tfdata(ss(-1,1,1,0))
poles|poles(sys)|Poles of a system (roots of the denominator or eig(A)).|poles(tf(1,[1 3 2]))
trzeros|trzeros(sys)|Transmission zeros (roots of the numerator).|trzeros(tf([1 3],[1 3 2]))
dcgain|dcgain(sys)|DC gain: H(0) for continuous, H(1) for discrete systems.|dcgain(tf(3,[1 2]))
issystem|issystem(x)|%t for a syslin or ss system.|issystem(tf(1,[1 1]))`);
addDemo('demo_step87_control.sce',String.raw`// Step 87: control systems - construction and conversion
s = %s;
g = syslin("c", (s+3)/(s^2+3*s+2))
disp(g.num); disp(g.den); disp(g.dt)
sys = tf2ss(g)
disp(poles(g)); disp(trzeros(g)); disp(dcgain(g))
g2 = ss2tf(sys)
h = tf([1 0],[1 4 4])
`);
addNews('Step 87 – Control systems I','syslin("c",N/D) and syslin(dom,A,B,C,D), tf(num,den), ss(A,B,C,D), tf2ss / ss2tf, ssdata, tfdata, poles, trzeros, dcgain, isproper, issystem, field access g.num/.den/.dt/sys.A/.B/.C/.D. See demo_step87_control.sce.');
})();

