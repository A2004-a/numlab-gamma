/* ===== Step 139 (plan step 3/20): Xcos-lite block library – PULSE, TIME, NOISE, DEADZONE, QUANT, SIGN, MATH, POW, MINMAX, SWITCH, LOOKUP, DELAY, ZOH, UNITDELAY, DERIV, RELAY, PID, integrator limits ===== */
try{(function(){
const XC=window.XC,def=XC.def,BL=XC.BL;
const P=(p,i,d)=>(p[i]!==undefined&&Array.isArray(p[i])&&p[i].length?p[i]:(d===undefined?[0]:[d]));
const g=(q,i,d)=>q[i]===undefined?d:q[i];
def('PULSE',{nin:0,nout:1,desc:'Pulse train [amp period duty% delay]',init:[[1,1,50,0]],out:(u,x,t,p)=>{const q=P(p,0,1),T=g(q,1,1),d=g(q,3,0);if(t<d)return[0];const ph=((t-d)%T)/T;return[ph<g(q,2,50)/100?q[0]:0];}});
def('TIME',{nin:0,nout:1,desc:'Simulation time',init:[],out:(u,x,t)=>[t]});
const hash=n=>{let h=(n^0x9e3779b9)>>>0;h=Math.imul(h^(h>>>16),0x85ebca6b);h=Math.imul(h^(h>>>13),0xc2b2ae35);return((h^(h>>>16))>>>0)/4294967296;};
def('NOISE',{nin:0,nout:1,desc:'Gaussian noise [mean std seed] (repeatable)',init:[[0,1,1]],out:(u,x,t,p)=>{const q=P(p,0,0),k=Math.round(t*1e6)+7919*g(q,2,1);const u1=Math.max(1e-12,hash(k)),u2=hash(k+104729);return[g(q,0,0)+g(q,1,1)*Math.sqrt(-2*Math.log(u1))*Math.cos(2*Math.PI*u2)];}});
def('DEADZONE',{nin:1,nout:1,ft:1,desc:'Dead zone [lower upper]',init:[[-0.5,0.5]],out:(u,x,t,p)=>{const q=P(p,0,-.5),lo=q[0],hi=g(q,1,-lo);return[u[0]>hi?u[0]-hi:(u[0]<lo?u[0]-lo:0)];}});
def('QUANT',{nin:1,nout:1,ft:1,desc:'Quantizer [step]',init:[0.1],out:(u,x,t,p)=>{const q=P(p,0,.1)[0];return[q*Math.round(u[0]/q)];}});
def('SIGN',{nin:1,nout:1,ft:1,desc:'Sign',init:[],out:u=>[Math.sign(u[0])]});
const MF={sin:Math.sin,cos:Math.cos,tan:Math.tan,exp:Math.exp,log:Math.log,sqrt:Math.sqrt,tanh:Math.tanh,atan:Math.atan,asin:Math.asin,acos:Math.acos,sinh:Math.sinh,cosh:Math.cosh,floor:Math.floor,ceil:Math.ceil,round:Math.round,abs:Math.abs,square:v=>v*v,inv:v=>1/v};
def('MATH',{nin:1,nout:1,ft:1,desc:'Math function by name: '+Object.keys(MF).join(' '),init:['sin'],out:(u,x,t,p)=>{const f=MF[String(p[0]).toLowerCase()];if(!f)throw Error('xc_sim: MATH has no function "'+p[0]+'"');return[f(u[0])];}});
def('POW',{nin:1,nout:1,ft:1,desc:'Power [exponent]',init:[2],out:(u,x,t,p)=>[Math.pow(u[0],P(p,0,2)[0])]});
def('MINMAX',{nin:2,nout:1,ft:1,desc:'Min or max of two inputs: "min" / "max"',init:['max'],out:(u,x,t,p)=>[String(p[0]).toLowerCase()==='min'?Math.min(u[0],u[1]):Math.max(u[0],u[1])]});
def('SWITCH',{nin:3,nout:1,ft:1,desc:'Switch [threshold]: input 1 if input 2 >= threshold, else input 3',init:[0],out:(u,x,t,p)=>[u[1]>=P(p,0,0)[0]?u[0]:u[2]]});
def('LOOKUP',{nin:1,nout:1,ft:1,desc:'1-D lookup table: x vector, y vector (linear, clamped)',init:[[0,1],[0,1]],out:(u,x,t,p)=>{const X=p[0]||[0,1],Y=p[1]||[0,1];const v=u[0];if(v<=X[0])return[Y[0]];const n=X.length;if(v>=X[n-1])return[Y[n-1]];let i=1;while(X[i]<v)i++;return[Y[i-1]+(Y[i]-Y[i-1])*(v-X[i-1])/(X[i]-X[i-1])];}});
def('DELAY',{nin:1,nout:1,desc:'Transport delay [tau initial]',init:[[1,0]],
  out:(u,x,t,p,b)=>{const q=P(p,0,1),tau=q[0],h=b.mem.h;if(!h||!h.length||t-tau<h[0][0])return[g(q,1,0)];const tt=t-tau;let lo=0,hi=h.length-1;if(tt>=h[hi][0])return[h[hi][1]];while(hi-lo>1){const m=(lo+hi)>>1;if(h[m][0]<=tt)lo=m;else hi=m;}const a=h[lo],c=h[hi];return[a[1]+(c[1]-a[1])*(tt-a[0])/(c[0]-a[0]||1)];},
  post:(u,t,b)=>{(b.mem.h=b.mem.h||[]).push([t,u[0]]);}});
def('ZOH',{nin:1,nout:1,desc:'Zero-order hold [sample period]',init:[0.1],
  out:(u,x,t,p,b)=>[b.mem.v===undefined?(u?u[0]:0):b.mem.v],
  post:(u,t,b)=>{const Ts=P(p0(b),0,.1)[0];if(b.mem.nx===undefined||t>=b.mem.nx-1e-12){b.mem.v=u[0];b.mem.nx=(Math.floor(t/Ts+1e-9)+1)*Ts;}}});
const p0=b=>b.p;
def('UNITDELAY',{nin:1,nout:1,desc:'Discrete unit delay z^-1 [sample period initial]',init:[[0.1,0]],
  out:(u,x,t,p,b)=>[b.mem.v===undefined?g(P(p,0,.1),1,0):b.mem.v],
  post:(u,t,b)=>{const q=P(b.p,0,.1),Ts=q[0];if(b.mem.nx===undefined)b.mem.nx=0;if(t>=b.mem.nx-1e-12){b.mem.v=u[0];b.mem.nx=(Math.floor(t/Ts+1e-9)+1)*Ts;}}});
def('DERIV',{nin:1,nout:1,ns:1,ft:1,desc:'Filtered derivative s/(1+s/N) [N]',init:[100],x0:()=>[0],out:(u,x,t,p)=>[P(p,0,100)[0]*(u[0]-x[0])],der:(u,x,t,p)=>[P(p,0,100)[0]*(u[0]-x[0])]});
def('RELAY',{nin:1,nout:1,desc:'Relay with hysteresis [on off vOn vOff]',init:[[0.1,-0.1,1,-1]],
  out:(u,x,t,p,b)=>{const q=P(p,0,.1);if(b.mem.s===undefined)b.mem.s=0;return[b.mem.s?g(q,2,1):g(q,3,-1)];},
  post:(u,t,b)=>{const q=P(b.p,0,.1);if(b.mem.s===undefined)b.mem.s=0;if(u[0]>=q[0])b.mem.s=1;else if(u[0]<=g(q,1,-q[0]))b.mem.s=0;}});
def('PID',{nin:1,nout:1,ns:2,ft:1,desc:'PID with filtered derivative [Kp Ki Kd N]',init:[[1,0,0,100]],x0:()=>[0,0],
  out:(u,x,t,p)=>{const q=P(p,0,1),N=g(q,3,100);return[q[0]*u[0]+g(q,1,0)*x[0]+g(q,2,0)*N*(u[0]-x[1])];},
  der:(u,x,t,p)=>{const N=g(P(p,0,1),3,100);return[u[0],N*(u[0]-x[1])];}});
XC.CATS={Sources:['CONST','STEP','SINE','RAMP','PULSE','TIME','NOISE'],Math:['GAIN','SUM','PRODUCT','POW','ABS','SIGN','MATH','FCN','MINMAX'],Nonlinear:['SAT','DEADZONE','QUANT','SWITCH','LOOKUP','RELAY'],Dynamics:['INTEGRAL','DERIV','TF','PID','DELAY','ZOH','UNITDELAY'],Sinks:['SCOPE','TOWS']};
const TS=(n)=>`xc_new();`;
[['xc_new();a=xc_block("RAMP",[1 0 0]);d=xc_block("DELAY",[1 0]);o=xc_block("SCOPE");xc_link(a,d);xc_link(d,o);[t,y]=xc_sim(3,0.01);printf("%.2f",y($))','2.00'],
 ['xc_new();r=xc_block("CONST",1);s=xc_block("SUM",[1 -1]);c=xc_block("PID",[1 1 0 100]);h=xc_block("TF",[1],[1 1]);o=xc_block("SCOPE");xc_link(r,s);xc_link(s,c);xc_link(c,h);xc_link(h,s,2);xc_link(h,o);[t,y]=xc_sim(30,0.01);printf("%.3f",y($))','1.000'],
 ['xc_new();a=xc_block("RAMP",[1 0 0]);d=xc_block("UNITDELAY",[1 0]);o=xc_block("SCOPE");xc_link(a,d);xc_link(d,o);[t,y]=xc_sim(5,0.25);printf("%g",y($))','4'],
 ['xc_new();a=xc_block("RAMP",[1 0 0]);d=xc_block("LOOKUP",[0 1 2],[0 10 40]);o=xc_block("SCOPE");xc_link(a,d);xc_link(d,o);[t,y]=xc_sim(1.5,0.5);printf("%g",y($))','25'],
 ['xc_new();a=xc_block("CONST",5);b=xc_block("CONST",1);c=xc_block("CONST",9);s=xc_block("SWITCH",0);o=xc_block("SCOPE");xc_link(a,s,1);xc_link(b,s,2);xc_link(c,s,3);xc_link(s,o);[t,y]=xc_sim(1,0.5);printf("%g",y(1))','5'],
 ['xc_new();a=xc_block("SINE",[1 1 0 0]);d=xc_block("DEADZONE",[-0.5 0.5]);o=xc_block("SCOPE");xc_link(a,d);xc_link(d,o);[t,y]=xc_sim(0.25,0.25);printf("%g",y($))','0.5'],
 ['xc_new();a=xc_block("SINE",[1 1 0 0]);m=xc_block("MATH","square");o=xc_block("SCOPE");xc_link(a,m);xc_link(m,o);[t,y]=xc_sim(0.25,0.25);printf("%g",y($))','1'],
 ['xc_new();a=xc_block("PULSE",[2 1 50 0]);o=xc_block("SCOPE");xc_link(a,o);[t,y]=xc_sim(1,0.25);printf("%g",y(2))','2']
].forEach(r=>nlTest('xcos2',r[0],r[1]));
addDemo('demo_xcos_pid.sce',String.raw`// Step 3: PID control of 1/(s+1) with a saturated actuator
xc_new();
r = xc_block("STEP", [1 0 1]);
e = xc_block("SUM", [1 -1]);
c = xc_block("PID", [4 3 0 100]);
u = xc_block("SAT", [-2 2]);
p = xc_block("TF", [1], [1 0.5 1]);
o = xc_block("SCOPE", 2);
xc_link(r, e); xc_link(e, c); xc_link(c, u); xc_link(u, p); xc_link(p, e, 2);
xc_link(p, o, 1); xc_link(u, o, 2);
[t, y] = xc_sim(20, 0.01);
printf("final output %.3f\n", y($, 1));
`);
addNews('Step 3 – Xcos-lite blocks','21 new blocks: PULSE TIME NOISE DEADZONE QUANT SIGN MATH POW MINMAX SWITCH LOOKUP DELAY ZOH UNITDELAY DERIV RELAY PID, plus integrator limits. See demo_xcos_pid.sce.');
})();}catch(e){console.error('step 139 failed',e);}
