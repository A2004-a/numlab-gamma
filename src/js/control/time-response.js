/* ===== Step 88 (plan step 4/20): time responses – csim, step, impulse, lsim, dsimul, stepinfo (exact zero-order-hold simulation) ===== */
(function(){
const rowsOf2=m=>{const o=[];for(let i=0;i<m.r;i++)o.push(m.d.slice(i*m.c,i*m.c+m.c));return o;};
const fromR=(R,r,c)=>M(r,c,[].concat(...R));
const mmul=(A,B)=>A.map(r=>B[0].map((_,j)=>r.reduce((s,x,k)=>s+x*B[k][j],0)));
const toSS=x=>{if(x&&x.ss)return x;if(x&&x.pl)return F.tf2ss([x]);throw Error('a system (syslin, tf or ss) is expected');};
const isDisc=sy=>sy.dt!=='c';
const Ts=sy=>typeof sy.dt==='number'?sy.dt:1;
function defGrid(sy){
  if(isDisc(sy)){const N=50;return M(1,N,Array.from({length:N},(_,k)=>k*Ts(sy)));}
  let tend=10;
  try{const p=F.poles([sy]);const m=p.d.filter(x=>x<-1e-9).map(x=>-x);if(m.length)tend=Math.min(1e4,Math.max(5,10/NLMXMIN(m)));}catch(e){}
  const N=501;return M(1,N,Array.from({length:N},(_,k)=>tend*k/(N-1)));
}
function uSig(u,t,nu){
  const N=t.length;
  if(isStr(u)){const k=u.str.toLowerCase();if(k==='step')return Array.from({length:nu},()=>new Array(N).fill(1));
    if(k==='impulse')return Array.from({length:nu},()=>t.map((_,i)=>i===0?1:0));throw Error('csim: unknown input "'+u.str+'"');}
  if(u.fn){return [t.map(x=>{const r=callFn(u,[S(x)]);return r.d[0];})];}
  if(u.r===1||u.c===1){if(u.d.length!==N)throw Error('the input and time vectors must have the same length');return [u.d.slice()];}
  if(u.c!==N)throw Error('the input must have one column per time sample');return rowsOf2(u);
}
function simulate(sy,u,t,x0){
  const A=rowsOf2(sy.A),B=rowsOf2(sy.B),C=rowsOf2(sy.C),D=rowsOf2(sy.D.d?sy.D:S(0)),n=A.length,nu=sy.B.c||1,ny=sy.C.r||1,N=t.length;
  let x=(x0||(sy.x0&&sy.x0.d?sy.x0.d:new Array(n).fill(0))).slice();
  const U=uSig(u,t,nu),Y=Array.from({length:ny},()=>new Array(N).fill(0)),X=Array.from({length:n},()=>new Array(N).fill(0));
  const out=(k)=>{for(let i=0;i<ny;i++){let v=0;for(let j=0;j<n;j++)v+=C[i][j]*x[j];for(let j=0;j<nu;j++)v+=(D[i]&&D[i][j]||0)*(U[j]||U[0])[k];Y[i][k]=v;}for(let j=0;j<n;j++)X[j][k]=x[j];};
  const imp=isStr(u)&&u.str.toLowerCase()==='impulse';
  if(isDisc(sy)){for(let k=0;k<N;k++){out(k);const nx=A.map((r,i)=>r.reduce((s,a,j)=>s+a*x[j],0)+B[i].reduce((s,b,j)=>s+b*(U[j]||U[0])[k],0));x=nx;}return{Y,X};}
  const cache=new Map();
  const disc=h=>{const key=h.toPrecision(12);if(cache.has(key))return cache.get(key);
    const m=n+nu,Z=[];for(let i=0;i<m;i++){Z.push([]);for(let j=0;j<m;j++)Z[i].push(i<n?(j<n?A[i][j]:B[i][j-n])*h:0);}
    const E=rowsOf2(F.expm([fromR(Z,m,m)]));const r={Ad:E.slice(0,n).map(r=>r.slice(0,n)),Bd:E.slice(0,n).map(r=>r.slice(n))};cache.set(key,r);return r;};
  if(imp){ // y(t)=C e^{At} B (+ D delta ignored), integrate the free response from x=B
    x=new Array(n).fill(0).map((_,i)=>B[i][0]);
    for(let k=0;k<N;k++){out(k);for(let i=0;i<ny;i++)Y[i][k]=C[i].reduce((s,c,j)=>s+c*x[j],0);if(k<N-1){const{Ad}=disc(t[k+1]-t[k]);x=Ad.map(r=>r.reduce((s,a,j)=>s+a*x[j],0));}}
    return{Y,X};}
  const stepIn=isStr(u);
  const foh=h=>{const key='f'+h.toPrecision(12);if(cache.has(key))return cache.get(key);
    const m=n+2*nu,Z=[];for(let i=0;i<m;i++){Z.push([]);for(let j=0;j<m;j++){let v=0;if(i<n){if(j<n)v=A[i][j];else if(j<n+nu)v=B[i][j-n];}else if(i<n+nu&&j===i+nu)v=1;Z[i].push(v*h);}}
    const E=rowsOf2(F.expm([fromR(Z,m,m)]));const r={Ad:E.slice(0,n).map(r=>r.slice(0,n)),B0:E.slice(0,n).map(r=>r.slice(n,n+nu)),B1:E.slice(0,n).map(r=>r.slice(n+nu))};cache.set(key,r);return r;};
  for(let k=0;k<N;k++){out(k);if(k<N-1){const h=t[k+1]-t[k];
    if(stepIn){const{Ad,Bd}=disc(h);x=Ad.map((r,i)=>r.reduce((s,a,j)=>s+a*x[j],0)+Bd[i].reduce((s,b,j)=>s+b*(U[j]||U[0])[k],0));}
    else{const{Ad,B0,B1}=foh(h);x=Ad.map((r,i)=>r.reduce((s,a,j)=>s+a*x[j],0)+B0[i].reduce((s,b,j)=>s+b*(U[j]||U[0])[k],0)+B1[i].reduce((s,b,j)=>s+b*(((U[j]||U[0])[k+1]-(U[j]||U[0])[k])/h),0));}}}
  return{Y,X};
}
const toM=(R,N)=>fromR(R,R.length,N);
let PLOTNEXT=false;
const doPlot=(t,y,title)=>{try{F.clf([]);F.plot([M(1,t.length,t.slice()),M(1,y.length,y.slice())]);if(F.xgrid)F.xgrid([]);if(F.title)F.title([STR(title)]);}catch(e){}};
const rs88=runStatement;
runStatement=function(s,sup){PLOTNEXT=/^\s*(step|impulse|lsim|csim|dsimul)\s*\(.*\)\s*;?\s*$/.test(s);try{return rs88(s,sup);}finally{PLOTNEXT=false;}};
const run=(kind,a)=>{
  let sy,u,t,x0;
  if(kind==='csim'){u=a[0];t=a[1];sy=toSS(a[2]);x0=a[3];}
  else if(kind==='lsim'){sy=toSS(a[0]);u=a[1];t=a[2];x0=a[3];}
  else {sy=toSS(a[0]);t=a[1];u=STR(kind);}
  if(kind==='dsimul'){u=a[1];t=M(1,a[1].d.length,Array.from({length:a[1].d.length},(_,k)=>k));}
  if(!t){t=defGrid(sy);}else if(t.d.length===1&&kind!=='dsimul'){const tf=t.d[0],N=isDisc(sy)?Math.round(tf/Ts(sy))+1:501;t=M(1,N,Array.from({length:N},(_,k)=>tf*k/(N-1)));}
  const T=t.d.slice(),r=simulate(sy,u,T,x0&&x0.d);
  return{y:toM(r.Y,T.length),x:toM(r.X,T.length),t:M(1,T.length,T)};
};
const defn=(n,kind)=>{
  const f=a=>{const r=run(kind,a);if(PLOTNEXT&&!['csim'].includes(kind)){doPlot(r.t.d,r.y.d.slice(0,r.t.d.length),kind);PLOTNEXT=false;return null;}return r.y;};
  F[n]=f;CPASS.add(n);
  FM[n]=Object.assign((a)=>{const r=run(kind,a);return kind==='csim'?[r.y,r.x]:[r.y,r.t,r.x];},{__w:1});
};
defn('csim','csim');defn('step','step');defn('impulse','impulse');defn('lsim','lsim');defn('dsimul','dsimul');
F.step.__w=0;
F.stepinfo=a=>{
  const sy=toSS(a[0]);let t,y;{const r=run('step',[sy].concat(a[1]?[a[1]]:[]));t=r.t.d;y=r.y.d.slice(0,t.length);}
  const yf=y[y.length-1],yp=NLMXMAX(y.map(Math.abs)),ip=y.findIndex(v=>Math.abs(v)===yp);
  const cross=f=>{const i=y.findIndex(v=>v>=f*yf);return i<0?NaN:t[i];};
  let ts=t[0];for(let i=y.length-1;i>=0;i--){if(Math.abs(y[i]-yf)>0.02*Math.abs(yf||1)){ts=t[Math.min(i+1,t.length-1)];break;}}
  return F.struct([STR('RiseTime'),S(cross(0.9)-cross(0.1)),STR('SettlingTime'),S(ts),STR('Overshoot'),S(yf!==0?Math.max(0,(yp-Math.abs(yf))/Math.abs(yf)*100):0),STR('Peak'),S(yp),STR('PeakTime'),S(t[ip]),STR('SteadyState'),S(yf)]);
};
CPASS.add('stepinfo');
[['s=%s; g=syslin("c",1/(s+1)); y=csim("step",0:0.5:5,g); disp(y($))','0.9932'],
 ['g=tf(1,[1 1]); y=step(g,5); disp(y($))','0.9932'],['g=tf(1,[1 1]); y=impulse(g,1); disp(y($))','0.3678'],
 ['g=tf(1,[1 1]); t=0:0.1:1; y=lsim(g,t,t); disp(y($))','0.3678'],['g=tf(2,[1 3 2]); y=step(g); disp(y($))','1'],
 ['g=ss(-2,1,1,0); [y,t]=step(g,2); disp(size(y))','501'],['g=tf(1,[1 1]); y=csim(ones(1,6),0:1:5,g); disp(y(3))','0.8646'],
 ['g=syslin("d",tf(1,[1 -0.5]),0); y=dsimul(tf2ss(syslin("d",1/(%z-0.5))),ones(1,5)); disp(y($))','1.875'],
 ['g=tf([1],[1 2 1]); s=stepinfo(g); disp(s.Overshoot)','0'],['g=tf(1,[1 0.4 1]); s=stepinfo(g); disp(s.Peak>1.2)','T']].forEach(r=>nlTest('timeresp',r[0],r[1]));
addHelp(String.raw`cat:Time response (step 88)
csim|[y,x]=csim(u,t,sys[,x0])|Simulate a continuous system. u is "step", "impulse", a vector, a matrix (one row per input) or a function handle u(t).|csim("step",0:0.1:5,syslin("c",1/(%s+1)))
step|[y,t,x]=step(sys[,tfinal|t])|Step response. Called as a statement it plots the response.|step(tf(1,[1 1 1]))
impulse|[y,t,x]=impulse(sys[,tfinal|t])|Impulse response (y=C*exp(A*t)*B). As a statement it plots.|impulse(tf(1,[1 2 1]))
lsim|[y,t,x]=lsim(sys,u,t[,x0])|Response to an arbitrary input signal.|t=0:0.01:5; lsim(tf(1,[1 1]),sin(t),t)
dsimul|y=dsimul(sys,u)|Simulate a discrete-time system for the input samples u.|dsimul(tf2ss(syslin("d",1/(%z-0.5))),ones(1,5))
stepinfo|s=stepinfo(sys)|Rise time, settling time (2%), overshoot (%), peak, peak time and final value of the step response.|stepinfo(tf(1,[1 0.4 1]))`);
addDemo('demo_step88_timeresp.sce',String.raw`// Step 88: time responses
g = tf(1, [1 0.6 1]);           // second-order system
t = 0:0.05:20;
y = csim("step", t, syslin("c", 1/(%s^2+0.6*%s+1)));
clf(); plot(t, y); xgrid(); title("Step response");
s = stepinfo(g)
[yi, ti] = impulse(g, 20);
printf("peak impulse response = %.4f\n", max(yi));
`);
addNews('Step 88 – Time responses','csim / step / impulse / lsim / dsimul simulate continuous and discrete systems exactly (zero-order hold via the matrix exponential). Called as a statement, step(g) and impulse(g) plot the response; [y,t]=step(g,tfinal) returns data. stepinfo(g) reports rise/settling time, overshoot and peak. See demo_step88_timeresp.sce.');
})();

