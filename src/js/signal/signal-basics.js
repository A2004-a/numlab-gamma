/* ---- Step 51: signal processing ---- */
function fftRec(re,im,sg){
  const n=re.length;if(n===1)return[re.slice(),im.slice()];
  if(n%2===0){
    const er=[],ei=[],or=[],oi=[];for(let i=0;i<n;i+=2){er.push(re[i]);ei.push(im[i]);or.push(re[i+1]);oi.push(im[i+1]);}
    const E=fftRec(er,ei,sg),O=fftRec(or,oi,sg),R=new Array(n),I=new Array(n);
    for(let k=0;k<n/2;k++){const ang=sg*2*Math.PI*k/n,c=Math.cos(ang),s=Math.sin(ang),tr=c*O[0][k]-s*O[1][k],ti=c*O[1][k]+s*O[0][k];R[k]=E[0][k]+tr;I[k]=E[1][k]+ti;R[k+n/2]=E[0][k]-tr;I[k+n/2]=E[1][k]-ti;}
    return[R,I];
  }
  const R=new Array(n).fill(0),I=new Array(n).fill(0);
  for(let k=0;k<n;k++)for(let t=0;t<n;t++){const ang=sg*2*Math.PI*((k*t)%n)/n,c=Math.cos(ang),s=Math.sin(ang);R[k]+=re[t]*c-im[t]*s;I[k]+=re[t]*s+im[t]*c;}
  return[R,I];
}
const vecArg=(v,nm)=>{if(!v||isStr(v)||v.fn)throw Error(nm+': numeric vector expected');if(v.r>1&&v.c>1)throw Error(nm+': a vector is expected, not a matrix');return v;};
function fftOf(a,inv,nm){
  const x=vecArg(a[0],nm),im=a[1]&&!isStr(a[1])?vecArg(a[1],nm).d:x.d.map(()=>0);
  if(im.length!==x.d.length)throw Error(nm+': real and imaginary parts must have the same length');
  const r=fftRec(x.d,im,inv?1:-1);if(inv){r[0]=r[0].map(v=>v/x.d.length);r[1]=r[1].map(v=>v/x.d.length);}
  const sc=Math.max(1,...r[0].map(Math.abs),...r[1].map(Math.abs)),sn=v=>Math.abs(v-Math.round(v))<1e-12*sc?Math.round(v)+0:v;
  return[M(x.r,x.c,r[0].map(sn)),M(x.r,x.c,r[1].map(sn))];
}
const movF=(a,nm,f)=>{const x=vecArg(a[0],nm),k=num(a[1],nm),n=x.d.length;return M(x.r,x.c,x.d.map((_,i)=>{const lo=Math.max(0,i-Math.floor(k/2)),hi=Math.min(n-1,i-Math.floor(k/2)+k-1);return f(x.d.slice(lo,hi+1));}));};
const winF=(nm,g)=>a=>{const n=num(a[0],nm);if(n<1||!Number.isInteger(n))throw Error(nm+': a positive integer is required');return M(1,n,Array.from({length:n},(_,k)=>n===1?1:g(2*Math.PI*k/(n-1))));};
Object.assign(F,{
  filter:a=>{
    const b=vecArg(a[0],'filter').d.slice(),aa=vecArg(a[1],'filter').d.slice(),x=vecArg(a[2],'filter');
    if(!aa.length||aa[0]===0)throw Error('filter: the first element of a must be non-zero');
    const a0=aa[0],n=Math.max(b.length,aa.length),nb=b.map(v=>v/a0),na=aa.map(v=>v/a0);while(nb.length<n)nb.push(0);while(na.length<n)na.push(0);
    const z=new Array(n).fill(0),y=[];
    x.d.forEach(xi=>{const yi=nb[0]*xi+z[0];for(let i=1;i<n;i++)z[i-1]=(i<n-1?z[i]:0)+nb[i]*xi-na[i]*yi;y.push(yi);});
    return M(x.r,x.c,y);
  },
  diff:a=>{
    const m=a[0],ord=a[1]?num(a[1],'diff'):1;if(!m||isStr(m)||m.fn)throw Error('diff: numeric argument expected');
    let cur=m;for(let k=0;k<ord;k++){
      if(cur.r===1||cur.c===1){const r=[];for(let i=1;i<cur.d.length;i++)r.push(cur.d[i]-cur.d[i-1]);cur=cur.r===1?M(1,r.length,r):M(r.length,1,r);}
      else{const R=rowsOf(cur),o=[];for(let i=1;i<R.length;i++)o.push(R[i].map((v,j)=>v-R[i-1][j]));cur=o.length?fromRows(o):M(0,cur.c,[]);}
      if(!cur.d.length)break;
    }
    return cur;
  },
  movsum:a=>movF(a,'movsum',sumf),
  movmax:a=>movF(a,'movmax',d=>NLMXMAX(d)),
  movmin:a=>movF(a,'movmin',d=>NLMXMIN(d)),
  movmedian:a=>movF(a,'movmedian',medf),
  findpeaks:a=>FM.findpeaks(a)[0],
  hann:winF('hann',t=>0.5-0.5*Math.cos(t)),hanning:winF('hanning',t=>0.5-0.5*Math.cos(t)),
  hamming:winF('hamming',t=>0.54-0.46*Math.cos(t)),
  blackman:winF('blackman',t=>0.42-0.5*Math.cos(t)+0.08*Math.cos(2*t)),
  fft:a=>{const r=fftOf(a,false,'fft');return M(r[0].r,r[0].c,r[0].d.map((v,i)=>Math.hypot(v,r[1].d[i])));},
  ifft:a=>fftOf(a,true,'ifft')[0],
  fftshift:a=>{const x=vecArg(a[0],'fftshift'),n=x.d.length,h=Math.ceil(n/2);return M(x.r,x.c,x.d.slice(h).concat(x.d.slice(0,h)));},
  xcorr:a=>FM.xcorr(a)[0],
  detrend:a=>{
    const x=vecArg(a[0],'detrend'),n=x.d.length;if(n<2)return x;
    const tm=(n-1)/2,ym=sumf(x.d)/n;let sxy=0,sxx=0;x.d.forEach((v,i)=>{sxy+=(i-tm)*(v-ym);sxx+=(i-tm)*(i-tm);});const sl=sxy/sxx;
    return M(x.r,x.c,x.d.map((v,i)=>v-(ym+sl*(i-tm))));
  },
  downsample:a=>{const x=vecArg(a[0],'downsample'),k=num(a[1],'downsample'),o=[];for(let i=0;i<x.d.length;i+=k)o.push(x.d[i]);return x.r===1?M(1,o.length,o):M(o.length,1,o);},
  upsample:a=>{const x=vecArg(a[0],'upsample'),k=num(a[1],'upsample'),o=[];x.d.forEach(v=>{o.push(v);for(let j=1;j<k;j++)o.push(0);});return x.r===1?M(1,o.length,o):M(o.length,1,o);}
});
FM.fft=a=>fftOf(a,false,'fft');FM.ifft=a=>fftOf(a,true,'ifft');
FM.findpeaks=a=>{
  const x=vecArg(a[0],'findpeaks').d,h=a[1]&&!isStr(a[1])?num(a[1],'findpeaks'):-Infinity,p=[],l=[];
  for(let i=1;i<x.length-1;i++)if(x[i]>x[i-1]&&x[i]>x[i+1]&&x[i]>=h){p.push(x[i]);l.push(i+1);}
  return[p.length?M(1,p.length,p):M(0,0,[]),l.length?M(1,l.length,l):M(0,0,[])];
};
FM.xcorr=a=>{
  const x=vecArg(a[0],'xcorr').d,y=a[1]&&!isStr(a[1])?vecArg(a[1],'xcorr').d:x,n=x.length,m=y.length,c=[],lg=[];
  for(let lag=-(m-1);lag<=n-1;lag++){let s=0;for(let i=0;i<m;i++){const j=i+lag;if(j>=0&&j<n)s+=x[j]*y[i];}c.push(s);lg.push(lag);}
  return[M(1,c.length,c),M(1,lg.length,lg)];
};
addHelp(String.raw`cat:Signal processing (step 51)
filter|y = filter(b, a, x)|Apply the digital filter with numerator b and denominator a to x (direct form II transposed). filter(1, [1 -0.5], x) is a one-pole smoother.|filter(1, [1 -0.5], [1 0 0 0])
diff|diff(x, n)|n-th order differences of a vector, or down the columns of a matrix.|diff([1 4 9 16 25], 2)
movsum/movmax/movmin/movmedian|movsum(x, k)|Moving sum, maximum, minimum or median over a window of k points (shorter at the ends).|movmax([1 5 2 8 3], 3)
findpeaks|[pks, locs] = findpeaks(x, minh)|Values and positions of the strict local maxima of x, optionally above the height minh.|[p, k] = findpeaks([1 3 2 5 1 4 0])
hann/hamming/blackman|hamming(n)|Window functions of length n, as a row vector.|hamming(5)
fft|fft(x)|Discrete Fourier transform (complex result). Use abs(fft(x)) for the magnitude, or [re, im] = fft(x) for both parts.|fft([1 2 3 4])
ifft|x = ifft(X)|Inverse transform; real when the result has no imaginary part. ifft(re, im) is also accepted.|ifft(fft([1 2 3 4]))
fftshift|fftshift(x)|Move the zero-frequency bin to the centre of a spectrum.|fftshift(0:5)
xcorr|[c, lags] = xcorr(x, y)|Cross-correlation of x and y at lags -(m-1)..(n-1). xcorr(x) is the autocorrelation.|xcorr([1 2 3])
detrend|detrend(x)|Remove the best-fit straight line from a vector.|detrend([1 2 3 4 5] + [0 1 0 1 0])
downsample/upsample|downsample(x, k)|Keep every k-th sample, or insert k-1 zeros after each sample.|upsample([1 2 3], 2)
`);
addDemo('demo_signal.sce',String.raw`// Step 51: signal processing - noisy tone, filter and spectrum
rng(3);
fs = 64; t = (0:fs-1)/fs;
x = sin(2*%pi*5*t) + 0.5*sin(2*%pi*12*t) + 0.3*randn(1, fs);
y = filter(ones(1,5)/5, 1, x);
spec = abs(fft(x .* hamming(fs)));
f = (0:fs-1);
clf();
subplot(2, 1, 1);
plot(t, x, 'b'); plot(t, y, 'r');
title('Noisy signal and 5-point moving average'); legend('x', 'filtered');
subplot(2, 1, 2);
bar(f(1:fs/2), spec(1:fs/2));
title('Magnitude spectrum (Hz)');
[p, k] = findpeaks(spec(1:fs/2), 8)
`);
addNews('Step 51 – Signal processing','filter, diff of any order, moving sum/max/min/median, findpeaks, hamming/hann/blackman windows, fft/ifft (magnitude or [re,im]), xcorr, detrend, down/upsample. See demo_signal.sce.');

