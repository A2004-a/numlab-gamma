/* ===== Step 91 (plan step 7/20): filter design – butter, cheby1, cheby2, fir1, freqz, filtfilt, windows (kaiser, bartlett...), decimate, resample, tf2zp/zp2tf, medfilt1 ===== */
(function(){
const PI=Math.PI;
const cm=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],cdv=(a,b)=>{const q=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/q,(a[1]*b[0]-a[0]*b[1])/q];};
const csq=a=>{const m=Math.hypot(a[0],a[1]),r=Math.sqrt((m+a[0])/2),i=Math.sqrt(Math.max(0,(m-a[0])/2));return[r,a[1]<0?-i:i];};
const prodC=(zs,f)=>zs.reduce((s,z)=>cm(s,f(z)),[1,0]);
const poly=rs=>{let c=[[1,0]];rs.forEach(z=>{const n=c.map(()=>[0,0]);n.push([0,0]);c.forEach((q,i)=>{n[i][0]+=q[0];n[i][1]+=q[1];const t=cm(q,z);n[i+1][0]-=t[0];n[i+1][1]-=t[1];});c=n;});return c.map(q=>q[0]);}; // descending
const mkP=c=>({pl:c.slice(),dn:[1],v:'s',r:1,c:1,d:[NaN]});
const rootsOf=c=>{while(c.length>1&&c[0]===0)c=c.slice(1);if(c.length<2)return[];const r=F.roots([mkP(c.slice().reverse())]);return Array.from({length:r.d.length},(_,i)=>[r.d[i],r.im?r.im[i]:0]);};
const row=v=>M(1,v.length,v);
const cx=(re,im)=>CX(1,re.length,re,im);
function proto(kind,n,r1){
  const th=k=>(2*k-1)*PI/(2*n);let z=[],p=[],k0=1;
  if(kind==='butter'){for(let k=1;k<=n;k++){const a=PI*(2*k+n-1)/(2*n);p.push([Math.cos(a),Math.sin(a)]);}}
  else if(kind==='cheby1'){const e=Math.sqrt(Math.pow(10,r1/10)-1),v0=Math.asinh(1/e)/n;for(let k=1;k<=n;k++)p.push([-Math.sinh(v0)*Math.sin(th(k)),Math.cosh(v0)*Math.cos(th(k))]);
    k0=prodC(p,q=>[-q[0],-q[1]])[0]/(n%2===0?Math.sqrt(1+e*e):1);}
  else{const e=1/Math.sqrt(Math.pow(10,r1/10)-1),v0=Math.asinh(1/e)/n;for(let k=1;k<=n;k++){const q=[-Math.sinh(v0)*Math.sin(th(k)),Math.cosh(v0)*Math.cos(th(k))];p.push(cdv([1,0],q));const c=Math.cos(th(k));if(Math.abs(c)>1e-12)z.push([0,1/c]);}
    k0=cdv(prodC(p,q=>[-q[0],-q[1]]),prodC(z,q=>[-q[0],-q[1]]))[0];}
  return{z,p,k:k0};
}
function transform(pr,type,W){
  const wp=w=>4*Math.tan(PI*w/2);let z=pr.z.slice(),p=pr.p.slice(),k=pr.k;const dg=p.length-z.length;const neg=q=>[-q[0],-q[1]];
  const gainAdj=()=>cdv(prodC(pr.z,neg),prodC(pr.p,neg))[0];
  if(type==='low'){const o=wp(W[0]);z=z.map(q=>[q[0]*o,q[1]*o]);p=p.map(q=>[q[0]*o,q[1]*o]);k*=Math.pow(o,dg);}
  else if(type==='high'){const o=wp(W[0]);k*=gainAdj();z=z.map(q=>cdv([o,0],q));p=p.map(q=>cdv([o,0],q));for(let i=0;i<dg;i++)z.push([0,0]);}
  else{const o1=wp(W[0]),o2=wp(W[1]),bw=o2-o1,o0=Math.sqrt(o1*o2),sp=[],sz=[];
    if(type==='bandpass'){const split=q=>{const b=[q[0]*bw/2,q[1]*bw/2],d=csq([b[0]*b[0]-b[1]*b[1]-o0*o0,2*b[0]*b[1]]);return[[b[0]+d[0],b[1]+d[1]],[b[0]-d[0],b[1]-d[1]]];};
      z.forEach(q=>sz.push(...split(q)));p.forEach(q=>sp.push(...split(q)));for(let i=0;i<dg;i++)sz.push([0,0]);k*=Math.pow(bw,dg);}
    else{k*=gainAdj();const split=q=>{const b=cdv([bw/2,0],q),d=csq([b[0]*b[0]-b[1]*b[1]-o0*o0,2*b[0]*b[1]]);return[[b[0]+d[0],b[1]+d[1]],[b[0]-d[0],b[1]-d[1]]];};
      z.forEach(q=>sz.push(...split(q)));p.forEach(q=>sp.push(...split(q)));for(let i=0;i<dg;i++){sz.push([0,o0],[0,-o0]);}}
    z=sz;p=sp;}
  const g=cdv(prodC(z,q=>[4-q[0],-q[1]]),prodC(p,q=>[4-q[0],-q[1]]));k*=g[0];
  const zd=z.map(q=>cdv([4+q[0],q[1]],[4-q[0],-q[1]])),pd=p.map(q=>cdv([4+q[0],q[1]],[4-q[0],-q[1]]));
  for(let i=0;i<p.length-z.length;i++)zd.push([-1,0]);
  return{b:poly(zd).map(x=>x*k),a:poly(pd)};
}
const parseTy=(a,i,Wn)=>{let ty=Wn.d.length>1?'bandpass':'low';for(let j=i;j<a.length;j++)if(isStr(a[j])){const t=a[j].str.toLowerCase();ty=t==='stop'?'stop':t;}
  if(ty==='stop')ty='bandstop';return ty;};
const kindMap={low:'low',high:'high',bandpass:'bandpass',bandstop:'bandstop'};
const design=(kind,a)=>{let n,r1=0,i;n=num(a[0],kind);if(kind==='butter'){i=1;}else{r1=num(a[1],kind);i=2;}
  const Wn=a[i];if(!Wn)throw Error(kind+': the cutoff frequency Wn (0..1, 1 = Nyquist) is required');
  const ty=kindMap[parseTy(a,i+1,Wn)];if(!ty)throw Error(kind+': unknown filter type');
  if(Wn.d.some(w=>w<=0||w>=1))throw Error(kind+': Wn must be between 0 and 1');
  if((ty==='bandpass'||ty==='bandstop')&&Wn.d.length<2)throw Error(kind+': Wn must be [w1 w2] for band filters');
  const r=transform(proto(kind,n,r1),ty,Wn.d);return[row(r.b),row(r.a)];};
['butter','cheby1','cheby2'].forEach(k=>{FM[k]=Object.assign(a=>design(k,a),{__w:1});F[k]=a=>design(k,a)[0];});
/* windows */
const i0=x=>{let s=1,t=1;for(let k=1;k<50;k++){t*=(x/(2*k))*(x/(2*k));s+=t;}return s;};
const col=(n,f)=>M(n,1,Array.from({length:n},(_,i)=>n===1?1:f(i,n-1)));
F.kaiser=a=>{const n=num(a[0],'kaiser'),b=a[1]?num(a[1],'kaiser'):0.5;return col(n,(i,N)=>i0(b*Math.sqrt(1-Math.pow(2*i/N-1,2)))/i0(b));};
F.bartlett=a=>col(num(a[0],'bartlett'),(i,N)=>1-Math.abs(2*i/N-1));
F.blackmanharris=a=>col(num(a[0],'blackmanharris'),(i,N)=>0.35875-0.48829*Math.cos(2*PI*i/N)+0.14128*Math.cos(4*PI*i/N)-0.01168*Math.cos(6*PI*i/N));
F.gausswin=a=>{const al=a[1]?num(a[1],'gausswin'):2.5;return col(num(a[0],'gausswin'),(i,N)=>Math.exp(-0.5*Math.pow(al*(2*i/N-1),2)));};
F.window=a=>{const nm=a[0].str.toLowerCase(),n=a[1];const map={hamming:'hamming',hann:'hanning',hanning:'hanning',blackman:'blackman',bartlett:'bartlett',triangular:'bartlett',kaiser:'kaiser',rect:null,rectangular:null,boxcar:null,gauss:'gausswin',gausswin:'gausswin',blackmanharris:'blackmanharris'};
  if(!(nm in map))throw Error('window: unknown window "'+nm+'"');if(map[nm]===null)return M(num(n,'window'),1,new Array(num(n,'window')).fill(1));return F[map[nm]]([n].concat(a.slice(2)));};
/* FIR design */
F.fir1=a=>{
  const n=num(a[0],'fir1'),Wn=a[1],ty=parseTy(a,2,Wn),N=n+1,Mc=n/2;let win=null;for(let j=2;j<a.length;j++)if(!isStr(a[j])&&a[j].d.length===N)win=a[j].d;
  if(!win)win=Array.from({length:N},(_,i)=>0.54-0.46*Math.cos(2*PI*i/n));
  const sinc=x=>x===0?1:Math.sin(PI*x)/(PI*x),lp=(w,i)=>w*sinc(w*(i-Mc)),dl=i=>i===Mc?1:0;
  if((ty==='high'||ty==='stop')&&n%2)throw Error('fir1: high-pass and band-stop filters need an even order');
  let h=Array.from({length:N},(_,i)=>{const w=Wn.d;if(ty==='low')return lp(w[0],i);if(ty==='high')return dl(i)-lp(w[0],i);if(ty==='bandpass')return lp(w[1],i)-lp(w[0],i);if(ty==='stop'||ty==='bandstop')return dl(i)+lp(w[0],i)-lp(w[1],i);throw Error('fir1: unknown type');});
  h=h.map((x,i)=>x*win[i]);
  const fw=ty==='low'||ty==='stop'||ty==='bandstop'?0:(ty==='high'?PI:PI*(Wn.d[0]+Wn.d[1])/2);
  let re=0,im=0;h.forEach((x,i)=>{re+=x*Math.cos(fw*i);im-=x*Math.sin(fw*i);});const sc=Math.hypot(re,im);
  return row(h.map(x=>x/sc));
};
/* frequency response of digital filters */
const resp=(b,a,w)=>{const re=[],im=[];w.forEach(x=>{const f=c=>{let r=0,i=0;c.forEach((q,k)=>{r+=q*Math.cos(x*k);i-=q*Math.sin(x*k);});return[r,i];};const h=cdv(f(b),f(a));re.push(h[0]);im.push(h[1]);});return{re,im};};
const frArgs=a=>{const b=a[0].d,aa=a[1]?a[1].d:[1];let w;if(a[2]&&a[2].d.length>1)w=a[2].d.slice();else{const N=a[2]?num(a[2],'freqz'):512;w=Array.from({length:N},(_,i)=>PI*i/N);}return{b,a:aa,w};};
const PL={on:false};const rs91=runStatement;
runStatement=function(s,sup){PL.on=/^\s*freqz\s*\(.*\)\s*;?\s*$/.test(s);try{return rs91(s,sup);}finally{PL.on=false;}};
F.freqz=a=>{const c=frArgs(a),r=resp(c.b,c.a,c.w);
  if(PL.on){PL.on=false;try{const mg=r.re.map((x,i)=>20*Math.log10(Math.hypot(x,r.im[i])||1e-16));let off=0,pv=null;const ph=r.re.map((x,i)=>{let q=Math.atan2(r.im[i],x);if(pv!==null){while(q+off-pv>PI)off-=2*PI;while(q+off-pv<-PI)off+=2*PI;}q+=off;pv=q;return q;});
    F.clf([]);F.subplot([S(2),S(1),S(1)]);F.plot([row(c.w.map(x=>x/PI)),row(mg)]);F.ylabel([STR('Magnitude (dB)')]);F.xgrid([]);F.title([STR('Frequency response')]);
    F.subplot([S(2),S(1),S(2)]);F.plot([row(c.w.map(x=>x/PI)),row(ph)]);F.ylabel([STR('Phase (rad)')]);F.xlabel([STR('Normalized frequency (x pi rad/sample)')]);F.xgrid([]);}catch(e){}return null;}
  return cx(r.re,r.im);};
FM.freqz=Object.assign(a=>{const c=frArgs(a),r=resp(c.b,c.a,c.w);return[cx(r.re,r.im),row(c.w)];},{__w:1});
/* zero-phase filtering, rate conversion */
const filt=(b,a,x)=>F.filter([row(b),row(a),row(x)]).d;
F.filtfilt=a=>{const b=a[0].d,aa=a[1].d,x=a[2],v=x.d,n=v.length,ed=Math.min(n-1,3*(Math.max(b.length,aa.length)-1));
  const pad=[...Array.from({length:ed},(_,i)=>2*v[0]-v[ed-i]),...v,...Array.from({length:ed},(_,i)=>2*v[n-1]-v[n-2-i])];
  let y=filt(b,aa,pad).reverse();y=filt(b,aa,y).reverse();y=y.slice(ed,ed+n);return M(x.r,x.c,y);};
F.upsample=a=>{const v=a[0].d,r=num(a[1],'upsample'),o=[];v.forEach(x=>{o.push(x);for(let i=1;i<r;i++)o.push(0);});return row(o);};
F.downsample=a=>{const v=a[0].d,r=num(a[1],'downsample');return row(v.filter((_,i)=>i%r===0));};
F.resample=a=>{const v=a[0].d,p=num(a[1],'resample'),q=num(a[2],'resample'),n=v.length,no=Math.ceil(n*p/q),c=Math.min(1,p/q),hw=10,o=[];
  for(let m=0;m<no;m++){const t=m*q/p;let s=0;for(let k=Math.max(0,Math.ceil(t-hw/c));k<=Math.min(n-1,Math.floor(t+hw/c));k++){const u=(t-k)*c,w=0.5+0.5*Math.cos(PI*(t-k)/(hw/c)),sx=u===0?1:Math.sin(PI*u)/(PI*u);s+=v[k]*c*sx*w;}o.push(s);}return a[0].c===1&&a[0].r>1?M(no,1,o):row(o);};
F.decimate=a=>{const r=num(a[1],'decimate');const pp=F.resample([a[0],S(1),S(r)]);return pp;};
F.medfilt1=a=>{const v=a[0].d,k=a[1]?num(a[1],'medfilt1'):3,h=Math.floor(k/2),o=v.map((_,i)=>{const w=[];for(let j=i-h;j<=i-h+k-1;j++)w.push(j<0||j>=v.length?0:v[j]);w.sort((x,y)=>x-y);return k%2?w[h]:(w[k/2-1]+w[k/2])/2;});return M(a[0].r,a[0].c,o);};
FM.tf2zp=Object.assign(a=>{const b=a[0].d.slice(),aa=a[1].d.slice(),zs=rootsOf(b),ps=rootsOf(aa);const lb=b.find(x=>x!==0),la=aa.find(x=>x!==0);
  const colv=v=>CX(v.length,1,v.map(q=>q[0]),v.map(q=>q[1]));return[colv(zs),colv(ps),S(lb/la)];},{__w:1});F.tf2zp=a=>FM.tf2zp(a)[0];
FM.zp2tf=Object.assign(a=>{const rs=m=>Array.from({length:m.d.length},(_,i)=>[m.d[i],m.im?m.im[i]:0]),k=a[2]?num(a[2],'zp2tf'):1;return[row(poly(rs(a[0])).map(x=>x*k)),row(poly(rs(a[1])))];},{__w:1});F.zp2tf=a=>FM.zp2tf(a)[0];
'butter cheby1 cheby2 kaiser bartlett blackmanharris gausswin window fir1 freqz filtfilt upsample downsample resample decimate medfilt1 tf2zp zp2tf'.split(' ').forEach(n=>CPASS.add(n));
[['[b,a]=butter(2,0.3); disp(b)','0.1311'],['[b,a]=butter(2,0.3); disp(a)','0.2722'],['[b,a]=cheby1(2,1,0.3); h=freqz(b,a,[0 0.5]); disp(abs(h))','0.8912'],
 ['[b,a]=butter(3,0.4,"high"); h=freqz(b,a,[%pi %pi]); disp(abs(h))','1'],['[b,a]=butter(2,[0.2 0.4]); disp(size(a))','5'],['[b,a]=cheby2(3,40,0.5); h=freqz(b,a,[0 0.5]); disp(abs(h))','1'],
 ['disp(sum(fir1(10,0.3)))','1'],['h=fir1(20,[0.2 0.4]); disp(size(h))','21'],['[b,a]=butter(2,0.3); y=filtfilt(b,a,ones(1,30)); disp(y(15))','1'],
 ['disp(size(resample(1:10,2,1)))','20'],['disp(size(decimate(1:20,2)))','10'],['[z,p,k]=tf2zp([1 3],[1 3 2]); disp(k)','1'],['disp(medfilt1([1 9 2 8 3],3))','8'],
 ['disp(kaiser(5,0)(3))','1'],['disp(size(window("hann",8)))','8']].forEach(r=>nlTest('filters',r[0],r[1]));
addHelp(String.raw`cat:Filter design (step 91)
butter|[b,a]=butter(n,Wn[,"high"|"low"|"stop"])|Butterworth IIR filter (bilinear transform). Wn in 0..1 (1 = Nyquist); Wn=[w1 w2] gives a band-pass (order 2n) or, with "stop", a band-stop.|[b,a]=butter(4,0.25)
cheby1|[b,a]=cheby1(n,Rp,Wn[,type])|Chebyshev type I filter with Rp dB passband ripple.|[b,a]=cheby1(4,1,0.3)
cheby2|[b,a]=cheby2(n,Rs,Wn[,type])|Chebyshev type II filter with Rs dB stopband attenuation (Wn = stopband edge).|[b,a]=cheby2(4,40,0.4)
fir1|b=fir1(n,Wn[,type][,window])|Windowed-sinc FIR filter of order n (n+1 taps), Hamming window by default.|b=fir1(30,[0.2 0.5])
freqz|[h,w]=freqz(b,a,n) / freqz(b,a)|Digital filter response at n points on [0,pi); as a statement it plots magnitude and phase.|freqz(fir1(20,0.3),1)
filtfilt|y=filtfilt(b,a,x)|Zero-phase forward-backward filtering.|[b,a]=butter(2,0.2); x=sin(0:0.1:6); size(filtfilt(b,a,x))
kaiser|kaiser(n,beta)|Kaiser window (column). Also bartlett, blackmanharris, gausswin and window("name",n).|kaiser(32,6)
resample|y=resample(x,p,q)|Resample by p/q with windowed-sinc interpolation.|resample(1:10,2,1)
decimate|y=decimate(x,r)|Reduce the sample rate by r (with anti-alias interpolation).|x=sin(0:0.05:20); size(decimate(x,4))
upsample|upsample(x,r)|Insert r-1 zeros between samples. downsample(x,r) keeps every r-th sample.|upsample(1:3,2)
medfilt1|medfilt1(x,k)|Running median filter of length k.|medfilt1([1 9 2 8 3],3)
tf2zp|[z,p,k]=tf2zp(b,a)|Zeros, poles and gain of b/a (zp2tf is the inverse).|[z,p,k]=tf2zp([1 3],[1 3 2])`);
addDemo('demo_step91_filters.sce',String.raw`// Step 91: filter design
fs = 1000; t = 0:1/fs:1-1/fs;
x = sin(2*%pi*20*t) + 0.5*sin(2*%pi*200*t);
[b, a] = butter(4, 50/(fs/2));          // 50 Hz low-pass
y = filtfilt(b, a, x);                  // zero-phase result keeps the 20 Hz tone
clf(); plot(t(1:300), x(1:300), t(1:300), y(1:300));
h = fir1(40, [0.1 0.3]);                // FIR band-pass
scf(1); freqz(h, 1)
`);
addNews('Step 91 – Filter design','butter / cheby1 / cheby2 (low, high, band-pass, band-stop via bilinear transform), fir1, freqz (plots when called as a statement), filtfilt, kaiser / bartlett / blackmanharris / gausswin / window, resample, decimate, upsample/downsample, medfilt1, tf2zp/zp2tf. See demo_step91_filters.sce.');
})();

