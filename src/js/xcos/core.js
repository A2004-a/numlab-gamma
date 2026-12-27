/* ===== Step 138 (plan step 2/20): Xcos-lite core – block-diagram model and simulator (xc_new, xc_block, xc_link, xc_sim, xc_info) ===== */
try{(function(){
const XC=window.XC={blocks:[],links:[],nid:0,last:null,BL:{}};
const BL=XC.BL;
const P=(p,i,d)=>(p[i]!==undefined&&Array.isArray(p[i])&&p[i].length?p[i]:(d===undefined?[0]:[d]));
const def=(name,o)=>{o.name=name;BL[name]=o;};
/* sources */
def('CONST',{nin:0,nout:1,desc:'Constant [c]',init:[1],out:(u,x,t,p)=>[P(p,0,1)[0]]});
def('STEP',{nin:0,nout:1,desc:'Step [t0 initial final]',init:[1,0,1],out:(u,x,t,p)=>{const a=P(p,0,1)[0],i=P(p,0,1).length>1?p[0][1]:0,f=p[0]&&p[0].length>2?p[0][2]:1;return[t>=a?f:i];}});
def('SINE',{nin:0,nout:1,desc:'Sine [amp freq(Hz) phase bias]',init:[1,1,0,0],out:(u,x,t,p)=>{const q=P(p,0,1);return[q[0]*Math.sin(2*Math.PI*(q[1]!==undefined?q[1]:1)*t+(q[2]||0))+(q[3]||0)];}});
def('RAMP',{nin:0,nout:1,desc:'Ramp [slope t0 initial]',init:[1,0,0],out:(u,x,t,p)=>{const q=P(p,0,1),s=q[0],t0=q[1]||0,i0=q[2]||0;return[t>=t0?i0+s*(t-t0):i0];}});
/* math */
def('GAIN',{nin:1,nout:1,ft:1,desc:'Gain [k]',init:[1],out:(u,x,t,p)=>[P(p,0,1)[0]*u[0]]});
def('SUM',{nin:2,nout:1,ft:1,desc:'Sum with signs [1 -1 ...]',init:[1,1],nIn:p=>Math.max(1,P(p,0,1).length===1&&p[0]&&p[0].length===1?2:P(p,0,1).length),out:(u,x,t,p)=>{const s=P(p,0,1).length>1?p[0]:[1,1];let r=0;for(let i=0;i<u.length;i++)r+=(s[i]===undefined?1:s[i])*u[i];return[r];}});
def('PRODUCT',{nin:2,nout:1,ft:1,desc:'Product / division [1 -1 ...] (1 multiply, -1 divide)',init:[1,1],nIn:p=>Math.max(2,P(p,0,1).length),out:(u,x,t,p)=>{const s=P(p,0,1).length>1?p[0]:[1,1];let r=1;for(let i=0;i<u.length;i++)r=(s[i]===-1)?r/u[i]:r*u[i];return[r];}});
def('SAT',{nin:1,nout:1,ft:1,desc:'Saturation [lower upper]',init:[-1,1],out:(u,x,t,p)=>{const q=P(p,0,-1),lo=q[0],hi=q.length>1?q[1]:1;return[Math.min(hi,Math.max(lo,u[0]))];}});
def('ABS',{nin:1,nout:1,ft:1,desc:'Absolute value',init:[],out:u=>[Math.abs(u[0])]});
def('FCN',{nin:1,nout:1,ft:1,desc:'Expression of u and t, e.g. "sin(u)+u^2"',init:['u'],out:(u,x,t,p,b)=>{if(!b.fn){const e=String(p[0]===undefined?'u':p[0]).replace(/\^/g,'**').replace(/%pi/g,'Math.PI').replace(/%e/g,'Math.E');try{b.fn=new Function('u','t','with(Math){return ('+e+');}');}catch(er){throw Error('xc_sim: bad FCN expression "'+p[0]+'"');}}return[b.fn(u[0],t)];}});
/* dynamics */
def('INTEGRAL',{nin:1,nout:1,ns:1,desc:'Integrator [x0 lower upper] (limits optional)',init:[0],x0:p=>[P(p,0,0)[0]],out:(u,x)=>[x[0]],der:(u,x,t,p)=>{const q=P(p,0,0);if(q.length>2){if((x[0]>=q[2]&&u[0]>0)||(x[0]<=q[1]&&u[0]<0))return[0];}return[u[0]];}});
function tfSS(p){const num=(p[0]||[1]).slice(),den=(p[1]||[1,1]).slice();while(num.length>1&&num[0]===0)num.shift();while(den.length>1&&den[0]===0)den.shift();
  if(!den.length||den[0]===0)throw Error('xc_sim: TF denominator is zero');const a0=den[0],n=den.length-1;if(num.length>den.length)throw Error('xc_sim: TF is not proper');
  const d=den.map(v=>v/a0),nm=new Array(den.length).fill(0);for(let i=0;i<num.length;i++)nm[den.length-num.length+i]=num[i]/a0;
  const D=nm[0],c=[];for(let i=1;i<=n;i++)c.push(nm[i]-D*d[i]);/* controllable canonical: x'=Ax+Bu, y=Cx+Du */return{n,d,c,D};}
def('TF',{nin:1,nout:1,desc:'Transfer function: numerator, denominator (descending powers of s)',init:[[1],[1,1]],
  ns:(p,b)=>{b.ss=tfSS(p);return b.ss.n;},ftf:(p,b)=>{if(!b.ss)b.ss=tfSS(p);return b.ss.D!==0;},
  out:(u,x,t,p,b)=>{const s=b.ss;let y=s.D*(u?u[0]:0);for(let i=0;i<s.n;i++)y+=s.c[s.n-1-i]*x[i]*1;return[y];},
  der:(u,x,t,p,b)=>{const s=b.ss,n=s.n,dx=new Array(n);/* x[i] = i-th derivative of the internal variable */for(let i=0;i<n-1;i++)dx[i]=x[i+1];let last=u[0];for(let i=0;i<n;i++)last-=s.d[n-i]*x[i];if(n)dx[n-1]=last;return dx;}});
/* sinks */
def('SCOPE',{nin:1,nout:0,sink:1,ft:1,desc:'Scope [number of inputs]',init:[1],nIn:p=>Math.max(1,Math.round(P(p,0,1)[0])),out:()=>[]});
def('TOWS',{nin:1,nout:0,sink:1,ft:1,desc:'To workspace: variable name (matrix [t y])',init:['simout'],out:()=>[]});
XC.def=def;
XC.clear=()=>{XC.blocks.length=0;XC.links.length=0;XC.nid=0;XC.last=null;};
XC.add=(type,p,pos)=>{type=String(type).toUpperCase();const d=BL[type];if(!d)throw Error('xc_block: unknown block "'+type+'". Known: '+Object.keys(BL).join(', '));
  const b={id:++XC.nid,type,p:p||[],x:pos?pos.x:40+((XC.nid-1)%4)*150,y:pos?pos.y:40+Math.floor((XC.nid-1)/4)*90};
  if(!p||!p.length)b.p=(d.init.length&&d.init.every(v=>typeof v==='number'))?[d.init.slice()]:d.init.map(v=>typeof v==='string'?v:(Array.isArray(v)?v.slice():[v]));XC.blocks.push(b);return b;};
XC.byId=id=>XC.blocks.find(b=>b.id===id);
XC.nIn=b=>{const d=BL[b.type];return d.nIn?d.nIn(b.p):d.nin;};
XC.link=(s,d,dp,sp)=>{const sb=XC.byId(s),db=XC.byId(d);if(!sb)throw Error('xc_link: no block '+s);if(!db)throw Error('xc_link: no block '+d);
  if(BL[sb.type].nout<1)throw Error('xc_link: block '+s+' ('+sb.type+') has no output');const ni=XC.nIn(db);
  if(!dp){for(dp=1;dp<=ni;dp++)if(!XC.links.some(l=>l.to===d&&l.dp===dp))break;}
  if(dp>ni)throw Error('xc_link: block '+d+' ('+db.type+') has only '+ni+' input(s) and all are connected');
  if(XC.links.some(l=>l.to===d&&l.dp===dp))throw Error('xc_link: input '+dp+' of block '+d+' is already connected');
  const l={from:s,sp:sp||1,to:d,dp};XC.links.push(l);return l;};
XC.sim=(tf,dt)=>{
  const B=XC.blocks;if(!B.length)throw Error('xc_sim: the diagram is empty (use xc_block)');
  const idx=new Map(B.map((b,i)=>[b.id,i]));let ns=0;const off=[];
  B.forEach(b=>{const d=BL[b.type];b.fn=null;b.ss=null;const n=typeof d.ns==='function'?d.ns(b.p,b):(d.ns||0);b.n=n;off.push(ns);ns+=n;});
  const nin=B.map(b=>XC.nIn(b)),src=B.map((b,i)=>new Array(nin[i]).fill(null));
  XC.links.forEach(l=>{if(idx.has(l.to)&&idx.has(l.from))src[idx.get(l.to)][l.dp-1]=[idx.get(l.from),l.sp-1];});
  const ft=B.map(b=>{const d=BL[b.type];return d.ftf?d.ftf(b.p,b):!!d.ft;});
  /* topological order over feed-through edges */
  const order=[],st=new Array(B.length).fill(0);
  const vis=i=>{if(st[i]===2)return;if(st[i]===1)throw Error('xc_sim: algebraic loop at block '+B[i].id+' ('+B[i].type+') – add an INTEGRAL or TF in the loop');st[i]=1;
    if(ft[i])src[i].forEach(s=>{if(s)vis(s[0]);});st[i]=2;order.push(i);};
  B.forEach((_,i)=>vis(i));
  const y=B.map((b,i)=>new Array(Math.max(1,BL[b.type].nout)).fill(0)),U=B.map((b,i)=>new Array(nin[i]).fill(0));
  const X0=[];B.forEach((b,i)=>{const d=BL[b.type];const x0=d.x0?d.x0(b.p):new Array(b.n).fill(0);for(let k=0;k<b.n;k++)X0.push(x0[k]||0);});
  const evalAll=(t,x)=>{for(const i of order){const b=B[i],d=BL[b.type];
    for(let k=0;k<nin[i];k++){const s=src[i][k];U[i][k]=s?y[s[0]][s[1]]:0;}
    const o=d.out(U[i],x.slice(off[i],off[i]+b.n),t,b.p,b);for(let k=0;k<o.length;k++)y[i][k]=o[k];}};
  const deriv=(t,x)=>{evalAll(t,x);const dx=new Array(ns);B.forEach((b,i)=>{const d=BL[b.type];if(b.n){const r=d.der(U[i],x.slice(off[i],off[i]+b.n),t,b.p,b);for(let k=0;k<b.n;k++)dx[off[i]+k]=r[k];}});return dx;};
  const scopes=[];B.forEach((b,i)=>{if(b.type==='SCOPE'||b.type==='TOWS')scopes.push(i);});
  const N=Math.floor(tf/dt+1e-9)+1;if(N>2e6)throw Error('xc_sim: too many steps');
  const T=[],rec=scopes.map(()=>[]);let x=X0.slice();B.forEach(b=>{b.mem={};});
  for(let s=0;s<N;s++){const t=s*dt;
    evalAll(t,x);T.push(t);scopes.forEach((i,k)=>rec[k].push(U[i].slice()));B.forEach((b,i)=>{const d=BL[b.type];if(d.post)d.post(U[i],t,b,dt);});
    if(s===N-1)break;
    if(ns){const k1=deriv(t,x),k2=deriv(t+dt/2,x.map((v,j)=>v+dt/2*k1[j])),k3=deriv(t+dt/2,x.map((v,j)=>v+dt/2*k2[j])),k4=deriv(t+dt,x.map((v,j)=>v+dt*k3[j]));
      x=x.map((v,j)=>v+dt/6*(k1[j]+2*k2[j]+2*k3[j]+k4[j]));
      if(!x.every(Number.isFinite))throw Error('xc_sim: the solution diverged at t='+(t+dt).toPrecision(4));}}
  const cols=[];scopes.forEach((i,k)=>{if(B[i].type==='SCOPE')for(let c=0;c<nin[i];c++)cols.push(rec[k].map(r=>r[c]));});
  const res={t:T,scopes:scopes.map((i,k)=>({id:B[i].id,type:B[i].type,p:B[i].p,data:rec[k]})),cols,N};XC.last=res;return res;};
const num=(v)=>isStr(v)?v.str:v.d.slice();
F.xc_new=a=>{XC.clear();return S(1);};
F.xc_block=a=>{if(!a.length||!isStr(a[0]))throw Error('xc_block: usage id = xc_block("TYPE", params...)');
  const p=a.slice(1).map(num);return S(XC.add(a[0].str,p.length?p:null).id);};
F.xc_link=a=>{if(a.length<2)throw Error('xc_link: usage xc_link(from, to [, to_port [, from_port]])');
  XC.link(Math.round(a[0].d[0]),Math.round(a[1].d[0]),a[2]?Math.round(a[2].d[0]):0,a[3]?Math.round(a[3].d[0]):0);return S(XC.links.length);};
FM.xc_sim=(a,no)=>{const tf=a.length?a[0].d[0]:10,dt=a.length>1?a[1].d[0]:0.01;if(!(tf>0)||!(dt>0))throw Error('xc_sim: usage [t,y] = xc_sim(tfinal [, dt])');
  const r=XC.sim(tf,dt);
  XC.blocks.forEach(b=>{});
  r.scopes.forEach(s=>{if(s.type==='TOWS'){const nm=String(s.p[0]===undefined?'simout':s.p[0]);const d=new Array(r.N*2);for(let i=0;i<r.N;i++){d[i]=r.t[i];d[r.N+i]=s.data[i][0];}setVar(nm,M(r.N,2,d));}});
  const k=r.cols.length,Y=new Array(r.N*Math.max(k,0));r.cols.forEach((c,j)=>c.forEach((v,i)=>{Y[j*r.N+i]=v;}));
  if(no===0&&k){try{F.clf([]);r.cols.forEach((c,j)=>{F.plot([M(1,r.N,r.t.slice()),M(1,r.N,c.slice())]);if(F.xset)F.xset([STR('color'),S(j+2)]);});if(F.xgrid)F.xgrid([]);if(F.title)F.title([STR('xc_sim')]);}catch(e){}}
  return[M(r.N,1,r.t.slice()),M(r.N,k,Y)];};
F.xc_sim=a=>FM.xc_sim(a,1)[1];
F.xc_info=a=>{if(!XC.blocks.length)Hooks.emit(' (empty diagram)');
  XC.blocks.forEach(b=>Hooks.emit(' '+String(b.id).padStart(3)+'  '+b.type.padEnd(9)+JSON.stringify(b.p)));
  XC.links.forEach(l=>Hooks.emit('  '+l.from+'.'+l.sp+' -> '+l.to+'.'+l.dp));return null;};
F.xc_blocks=a=>{Object.values(BL).forEach(d=>Hooks.emit(' '+d.name.padEnd(9)+d.desc));return null;};
addHelp(String.raw`cat:Xcos-lite (step 138)
xc_new|xc_new()|Start an empty block diagram.|xc_new()
xc_block|id = xc_block("TYPE", params...)|Add a block (see xc_blocks()) and return its id. Params are numbers, or strings for FCN/TOWS; TF takes numerator and denominator.|g=xc_block("GAIN",2)
xc_link|xc_link(from, to [, to_port [, from_port]])|Connect an output of one block to an input of another.|xc_new(); a=xc_block("STEP"); b=xc_block("SCOPE"); xc_link(a,b)
xc_sim|[t,y] = xc_sim(tfinal [, dt])|Simulate the diagram with fixed-step RK4. y has one column per SCOPE input. Called as a statement it also plots. TOWS blocks store [t y] in their variable.|xc_new(); a=xc_block("STEP"); b=xc_block("SCOPE"); xc_link(a,b); [t,y]=xc_sim(5,0.01); size(t)
xc_info|xc_info()|List blocks and links of the current diagram.|xc_info()
xc_blocks|xc_blocks()|List the available block types.|xc_blocks()`);
addDemo('demo_xcos_lite.sce',String.raw`// Step 2: Xcos-lite – step response of 1/(s+1) built from blocks
xc_new();
s = xc_block("STEP", [1 0 1]);
h = xc_block("TF", [1], [1 1]);
o = xc_block("SCOPE");
xc_link(s, h); xc_link(h, o);
[t, y] = xc_sim(5, 0.01);
printf("y(5) = %.4f (exact %.4f)\n", y($), 1-exp(-5));
// feedback loop: integrator with gain -1 -> exp(-t)
xc_new();
c = xc_block("STEP", [0 1 1]);   // constant 1 from t=0
sm = xc_block("SUM", [1 -1]);
i = xc_block("INTEGRAL", 0);
sc = xc_block("SCOPE");
xc_link(c, sm); xc_link(sm, i); xc_link(i, sm, 2); xc_link(i, sc);
[t, y] = xc_sim(5, 0.01);
printf("y(5) = %.4f\n", y($));
`);
[['xc_new();a=xc_block("STEP",[0 0 1]);b=xc_block("TF",[1],[1 1]);c=xc_block("SCOPE");xc_link(a,b);xc_link(b,c);[t,y]=xc_sim(5,0.01);printf("%.3f",y($))','0.993'],
 ['xc_new();a=xc_block("SINE",[1 1 0 0]);b=xc_block("GAIN",3);c=xc_block("SCOPE");xc_link(a,b);xc_link(b,c);[t,y]=xc_sim(0.25,0.01);printf("%.3f",y($))','3.000'],
 ['xc_new();a=xc_block("CONST",2);b=xc_block("INTEGRAL",1);c=xc_block("SCOPE");xc_link(a,b);xc_link(b,c);[t,y]=xc_sim(3,0.1);printf("%g",y($))','7'],
 ['xc_new();a=xc_block("STEP",[0 1 1]);s=xc_block("SUM",[1 -1]);i=xc_block("INTEGRAL",0);o=xc_block("TOWS","w");xc_link(a,s);xc_link(s,i);xc_link(i,s,2);xc_link(i,o);xc_sim(5,0.01);printf("%.3f",w($,2))','0.993'],
 ['xc_new();a=xc_block("CONST",1);b=xc_block("SUM",[1 1]);xc_link(a,b);xc_link(b,b,2);try,xc_sim(1,0.1);catch,disp("loop");end','loop'],
 ['xc_new();a=xc_block("CONST",3);b=xc_block("FCN","u^2");c=xc_block("SCOPE");xc_link(a,b);xc_link(b,c);[t,y]=xc_sim(1,0.5);printf("%g",y(1))','9']
].forEach(r=>nlTest('xcos',r[0],r[1]));
addNews('Step 2 – Xcos-lite core','Block diagrams from the console: xc_block / xc_link / xc_sim with sources, GAIN, SUM, PRODUCT, SAT, ABS, FCN, INTEGRAL, TF and SCOPE/TOWS sinks; RK4 solver, algebraic-loop detection. See demo_xcos_lite.sce.');
})();}catch(e){console.error('step 138 failed',e);}
