/* ===== Step 89 (plan step 5/20): frequency domain – freq, evalfr, bode, nyquist, rlocus/evans, margin, g_margin, p_margin, bandwidth ===== */
(function(){
const toTF=x=>{if(x&&x.ss)return F.ss2tf([x]);if(x&&x.pl)return x;throw Error('a system (syslin, tf or ss) is expected');};
const mkPoly=c=>({pl:c.slice(),dn:[1],v:'s',r:1,c:1,d:[NaN]});
const cev=(c,zr,zi)=>{let r=0,i=0;for(let k=c.length-1;k>=0;k--){const nr=r*zr-i*zi+c[k],ni=r*zi+i*zr;r=nr;i=ni;}return[r,i];};
const H=(g,zr,zi)=>{const n=cev(g.pl,zr,zi),d=cev(g.dn,zr,zi),q=d[0]*d[0]+d[1]*d[1];return[(n[0]*d[0]+n[1]*d[1])/q,(n[1]*d[0]-n[0]*d[1])/q];};
const isD=g=>g.dt!=='c'&&g.dt!==undefined;const TsOf=g=>typeof g.dt==='number'?g.dt:1;
const atW=(g,w)=>isD(g)?H(g,Math.cos(w*TsOf(g)),Math.sin(w*TsOf(g))):H(g,0,w);
function defW(g){
  const fr=[];try{[F.poles([g]),F.trzeros([g])].forEach(r=>{for(let k=0;k<r.d.length;k++){const m=Math.hypot(r.d[k],r.im?r.im[k]:0);if(m>1e-9)fr.push(m);}});}catch(e){}
  let lo=0.01,hi=100;if(fr.length){lo=Math.pow(10,Math.floor(Math.log10(NLMXMIN(fr)))-1);hi=Math.pow(10,Math.ceil(Math.log10(NLMXMAX(fr)))+1);}
  if(isD(g))hi=Math.PI/TsOf(g),lo=Math.min(lo,hi/1000);
  return{lo,hi};
}
const grid=(lo,hi,n)=>Array.from({length:n},(_,k)=>lo*Math.pow(hi/lo,k/(n-1)));
function resp(g,w){
  const mag=[],ph=[];let prev=null,off=0;
  w.forEach(x=>{const h=atW(g,x);mag.push(Math.hypot(h[0],h[1]));let a=Math.atan2(h[1],h[0])*180/Math.PI;
    if(prev!==null){while(a+off-prev>180)off-=360;while(a+off-prev<-180)off+=360;}a+=off;prev=a;ph.push(a);});
  return{mag,ph};
}
const getW=(g,a,i)=>{if(a[i]&&a[i+1]&&a[i].d.length===1&&a[i+1].d.length===1)return grid(a[i].d[0],a[i+1].d[0],400);if(a[i]&&a[i].d.length>1)return a[i].d.slice();if(a[i]&&a[i].d.length===1)return grid(a[i].d[0],a[i].d[0]*1e3,400);const r=defW(g);return grid(r.lo,r.hi,400);};
F.freq=a=>{
  let g,x;
  if(a.length===2){g=toTF(a[0]);x=a[1];}
  else{const mk=v=>v&&v.pl?v:mkPoly(v.d);const n=mk(a[0]),d=mk(a[1]);g={pl:n.pl,dn:d.pl};x=a[2];}
  const re=[],im=[];x.d.forEach((xr,k)=>{const h=H(g,xr,x.im?x.im[k]:0);re.push(h[0]);im.push(h[1]);});return CX(x.r,x.c,re,im);};
F.evalfr=a=>F.freq([a[0],a[1]]);
const PL={on:false};
const rs89=runStatement;
runStatement=function(s,sup){PL.on=/^\s*(bode|nyquist|rlocus|evans|nichols)\s*\(.*\)\s*;?\s*$/.test(s);try{return rs89(s,sup);}finally{PL.on=false;}};
const M1=v=>M(1,v.length,v);
function bodeCore(a){const g=toTF(a[0]),w=getW(g,a,1),r=resp(g,w);return{g,w,r};}
function plotBode(c){
  try{F.clf([]);F.subplot([S(2),S(1),S(1)]);F.semilogx([M1(c.w),M1(c.r.mag.map(m=>20*Math.log10(m)))]);F.ylabel([STR('Magnitude (dB)')]);F.xgrid([]);F.title([STR('Bode diagram')]);
    F.subplot([S(2),S(1),S(2)]);F.semilogx([M1(c.w),M1(c.r.ph)]);F.ylabel([STR('Phase (deg)')]);F.xlabel([STR('Frequency (rad/s)')]);F.xgrid([]);}catch(e){}}
F.bode=a=>{const c=bodeCore(a);if(PL.on){PL.on=false;plotBode(c);return null;}return M1(c.r.mag);};
FM.bode=Object.assign(a=>{const c=bodeCore(a);return[M1(c.r.mag),M1(c.r.ph),M1(c.w)];},{__w:1});
function nyqCore(a){const g=toTF(a[0]),w=getW(g,a,1),re=[],im=[];w.forEach(x=>{const h=atW(g,x);re.push(h[0]);im.push(h[1]);});return{re,im};}
F.nyquist=a=>{const c=nyqCore(a);if(PL.on){PL.on=false;try{F.clf([]);F.plot([M1(c.re),M1(c.im)]);F.plot([M1(c.re),M1(c.im.map(v=>-v))]);F.plot([S(-1),S(0),STR('r+')]);F.xgrid([]);F.title([STR('Nyquist diagram')]);F.xlabel([STR('Real axis')]);F.ylabel([STR('Imaginary axis')]);}catch(e){}return null;}return CX(1,c.re.length,c.re,c.im);};
FM.nyquist=Object.assign(a=>{const c=nyqCore(a);return[M1(c.re),M1(c.im)];},{__w:1});
/* root locus */
function locus(g,ks){
  const n=g.dn.length-1;if(n<1)throw Error('rlocus: the system must have at least one pole');
  const rows=Array.from({length:n},()=>({re:[],im:[]}));let prev=null;
  ks.forEach(k=>{const c=g.dn.map((q,i)=>q+k*(g.pl[i]||0));let r=F.roots([mkPoly(c)]);let cur=[];for(let i=0;i<n;i++)cur.push([r.d[i],r.im?r.im[i]:0]);
    if(prev){const used=new Array(n).fill(false),ord=new Array(n);for(let i=0;i<n;i++){let b=-1,bd=Infinity;for(let j=0;j<n;j++)if(!used[j]){const d=Math.hypot(cur[j][0]-prev[i][0],cur[j][1]-prev[i][1]);if(d<bd){bd=d;b=j;}}used[b]=true;ord[i]=cur[b];}cur=ord;}
    prev=cur;cur.forEach((z,i)=>{rows[i].re.push(z[0]);rows[i].im.push(z[1]);});});
  return rows;
}
function rlCore(a){const g=toTF(a[0]);let ks;
  if(a[1]&&a[1].d.length>1)ks=a[1].d.slice();else{const kmax=a[1]?a[1].d[0]:null;
    const n=g.dn.length,lead=Math.abs(g.pl[g.pl.length-1])||1,sc=Math.max(1,...g.dn.map(Math.abs))/lead;
    ks=kmax?Array.from({length:600},(_,i)=>kmax*i/599):[0].concat(grid(sc*1e-3,sc*1e3,799));}
  return{g,ks,rows:locus(g,ks)};}
const rl=a=>{const c=rlCore(a);
  if(PL.on){PL.on=false;try{F.clf([]);c.rows.forEach(r=>F.plot([M1(r.re),M1(r.im)]));
    const p=F.poles([c.g]),z=F.trzeros([c.g]);F.plot([M1(p.d),M1(p.im||p.d.map(()=>0)),STR('rx')]);if(z.d.length)F.plot([M1(z.d),M1(z.im||z.d.map(()=>0)),STR('bo')]);
    F.xgrid([]);F.title([STR('Root locus')]);F.xlabel([STR('Real axis')]);F.ylabel([STR('Imaginary axis')]);}catch(e){}return null;}
  const n=c.rows.length,K=c.ks.length,re=[],im=[];for(let i=0;i<n;i++)for(let k=0;k<K;k++){re.push(c.rows[i].re[k]);im.push(c.rows[i].im[k]);}return CX(n,K,re,im);};
F.rlocus=rl;F.evans=rl;
/* margins */
function margins(g){
  const r0=defW(g),w=grid(r0.lo/10,r0.hi*10,6000),R=resp(g,w);
  let wcg=NaN,gm=Infinity,wcp=NaN,pm=Infinity;
  const refine=(f,i)=>{let a=w[i],b=w[i+1],fa=f(a);for(let it=0;it<60;it++){const m=Math.sqrt(a*b),fm=f(m);if((fa<0)===(fm<0)){a=m;fa=fm;}else b=m;}return Math.sqrt(a*b);};
  const phf=x=>{const h=atW(g,x);return Math.atan2(h[1],h[0])*180/Math.PI;};
  for(let i=0;i<w.length-1;i++){
    if(isNaN(wcg)){const a=((R.ph[i]+180)%360+360)%360-180,b=a+(R.ph[i+1]-R.ph[i]);if(Math.sign(R.ph[i]+180)!==Math.sign(R.ph[i+1]+180)&&(R.ph[i]+180)*(R.ph[i+1]+180)<0){const fw=refine(x=>{const rr=resp(g,[w[0],x]);return rr.ph[1]+180;},i);wcg=fw;gm=1/Math.hypot(...atW(g,fw));}}
    if(isNaN(wcp)&&(R.mag[i]-1)*(R.mag[i+1]-1)<0){const fw=refine(x=>Math.hypot(...atW(g,x))-1,i);wcp=fw;const pr=resp(g,[w[0],fw]).ph[1];pm=((pr+180)%360+540)%360-180;}
  }
  return{gm,pm,wcg,wcp};
}
FM.margin=Object.assign(a=>{const m=margins(toTF(a[0]));return[S(m.gm),S(m.pm),S(m.wcg),S(m.wcp)];},{__w:1});
F.margin=a=>S(margins(toTF(a[0])).gm);
FM.g_margin=Object.assign(a=>{const m=margins(toTF(a[0]));return[S(20*Math.log10(m.gm)),S(m.wcg/(2*Math.PI))];},{__w:1});F.g_margin=a=>FM.g_margin(a)[0];
FM.p_margin=Object.assign(a=>{const m=margins(toTF(a[0]));return[S(m.pm),S(m.wcp/(2*Math.PI))];},{__w:1});F.p_margin=a=>FM.p_margin(a)[0];
F.bandwidth=a=>{const g=toTF(a[0]),r0=defW(g),w=grid(r0.lo/10,r0.hi*10,6000),R=resp(g,w),d0=R.mag[0],t=d0/Math.SQRT2;
  for(let i=0;i<w.length-1;i++)if((R.mag[i]-t)*(R.mag[i+1]-t)<=0)return S(w[i]);return S(Infinity);};
'freq evalfr bode nyquist rlocus evans margin g_margin p_margin bandwidth'.split(' ').forEach(n=>CPASS.add(n));
[['disp(abs(evalfr(tf(1,[1 1]),%i)))','0.7071'],['[m,ph,w]=bode(tf(1,[1 1]),[1 10]); disp(m(1))','0.7071'],['[m,ph,w]=bode(tf(1,[1 1]),[1 10]); disp(ph(1))','-45'],
 ['[gm,pm,wg,wp]=margin(tf(1,[1 3 3 1])); disp(gm)','8'],['[gm,pm,wg,wp]=margin(tf(1,[1 3 3 1])); disp(wg)','1.732'],['[gm,pm,wg,wp]=margin(tf([1],[1 1 0])); disp(round(pm))','52'],
 ['disp(bandwidth(tf(1,[1 1])))','0.99'],['r=rlocus(tf(1,[1 2 0]),[0 1 5]); disp(size(r))','3'],['x=freq(1,%s+1,%i); disp(abs(x))','0.7071'],
 ['[re,im]=nyquist(tf(1,[1 1]),[1]); disp(re)','0.5'],['disp(g_margin(tf(1,[1 3 3 1])))','18.06']].forEach(r=>nlTest('freqresp',r[0],r[1]));
addHelp(String.raw`cat:Frequency response (step 89)
freq|freq(N,D,x) / freq(sys,x)|Frequency response of N/D (or a system) at the complex points x.|freq(1,%s+1,%i)
evalfr|evalfr(sys,x)|Value of the transfer function at the complex point x.|evalfr(tf(1,[1 1]),%i)
bode|[mag,phase,w]=bode(sys[,w | wmin,wmax])|Bode diagram. As a statement it plots magnitude (dB) and phase (deg); with outputs it returns absolute magnitude, unwrapped phase in degrees and w.|bode(tf(1,[1 1 1]))
nyquist|[re,im]=nyquist(sys[,w])|Nyquist diagram (statement plots, with the critical point -1).|nyquist(tf(1,[1 2 1]))
rlocus|rlocus(sys[,k]) / r=rlocus(sys,k)|Root locus of sys (evans is an alias). With an output, returns the n x K matrix of closed-loop roots.|rlocus(tf(1,[1 2 0]))
margin|[Gm,Pm,Wcg,Wcp]=margin(sys)|Gain margin (absolute), phase margin (deg) and their frequencies (rad/s).|margin(tf(1,[1 3 3 1]))
g_margin|[gm,fr]=g_margin(sys)|Gain margin in dB and its frequency in Hz (Scilab form).|g_margin(tf(1,[1 3 3 1]))
p_margin|[pm,fr]=p_margin(sys)|Phase margin in degrees and the gain-crossover frequency in Hz.|p_margin(tf(1,[1 1 0]))
bandwidth|bandwidth(sys)|-3 dB bandwidth in rad/s.|bandwidth(tf(1,[1 1]))`);
addDemo('demo_step89_freq.sce',String.raw`// Step 89: frequency response
g = tf(10, [1 3 3 1]);
bode(g)                      // statement: plots magnitude and phase
[Gm, Pm, Wcg, Wcp] = margin(g)
scf(1); nyquist(g)
scf(2); rlocus(tf(1, [1 3 2 0]))
`);
addNews('Step 89 – Frequency response','freq / evalfr, bode (plot or [mag,phase,w] data), nyquist, rlocus / evans (branch-tracked), margin / g_margin / p_margin, bandwidth. Works for tf, syslin and ss systems, continuous and discrete. See demo_step89_freq.sce.');
})();

