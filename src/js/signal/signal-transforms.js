/* ===== Step 100 (plan step 3/20): signal processing II – fft2/ifft2, hilbert, dct/idct, ifftshift, convol, window codes (re tr hn hm kr), periodogram, pwelch ===== */
(function(){
function fftCore(re,im,inv){
  const n=re.length,sg=inv?1:-1;if(n<=1)return[re.slice(),im.slice()];
  if((n&(n-1))===0){
    const R=re.slice(),I=im.slice();
    for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=R[i];R[i]=R[j];R[j]=t;t=I[i];I[i]=I[j];I[j]=t;}}
    for(let len=2;len<=n;len<<=1){const ang=sg*2*Math.PI/len,wr=Math.cos(ang),wi=Math.sin(ang);
      for(let i=0;i<n;i+=len){let cr=1,ci=0;for(let k=0;k<len/2;k++){
        const a=i+k,b=i+k+len/2,xr=R[b]*cr-I[b]*ci,xi=R[b]*ci+I[b]*cr;
        R[b]=R[a]-xr;I[b]=I[a]-xi;R[a]+=xr;I[a]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t;}}}
    if(inv)for(let i=0;i<n;i++){R[i]/=n;I[i]/=n;}
    return[R,I];}
  const cs=[];for(let k=0;k<n;k++)cs.push(Math.cos(2*Math.PI*k/n));
  const R=new Array(n),I=new Array(n);
  for(let k=0;k<n;k++){let sr=0,si=0;for(let t=0;t<n;t++){const q=(k*t)%n,c=cs[q],s=sg*Math.sin(2*Math.PI*q/n);sr+=re[t]*c-im[t]*s;si+=re[t]*s+im[t]*c;}
    R[k]=inv?sr/n:sr;I[k]=inv?si/n:si;}
  return[R,I];}
const imOf=m=>m.im?m.im.slice():new Array(m.d.length).fill(0);
function clean(r,c,re,im,force){
  const sc=Math.max(1e-300,...re.map(Math.abs),...im.map(Math.abs));
  if(force||im.every(v=>Math.abs(v)<=1e-13*sc))return M(r,c,re);
  return CX(r,c,re,im);}
function need(a,fn){if(!a.length||isStr(a[0])||!a[0].d)throw Error(fn+': numeric argument expected');return a[0];}
function fft2d(m,inv){
  const r=m.r,c=m.c;let re=m.d.slice(),im=imOf(m);
  for(let i=0;i<r;i++){const o=fftCore(re.slice(i*c,i*c+c),im.slice(i*c,i*c+c),inv);for(let j=0;j<c;j++){re[i*c+j]=o[0][j];im[i*c+j]=o[1][j];}}
  for(let j=0;j<c;j++){const cr=[],ci=[];for(let i=0;i<r;i++){cr.push(re[i*c+j]);ci.push(im[i*c+j]);}const o=fftCore(cr,ci,inv);for(let i=0;i<r;i++){re[i*c+j]=o[0][i];im[i*c+j]=o[1][i];}}
  return[re,im];}
F.fft=(o=>a=>{const m=a[0],s=a[1];if(m&&m.d&&!isStr(m)&&m.r>1&&m.c>1&&(a.length===1||(a.length===2&&isS(s)&&Math.abs(s.d[0])===1)))return s&&s.d[0]===1?F.ifft2([m]):F.fft2([m]);return o(a);})(F.fft);
F.ifft=(o=>a=>{const m=a[0];return a.length===1&&m&&m.d&&!isStr(m)&&m.r>1&&m.c>1?F.ifft2([m]):o(a);})(F.ifft);
F.fft2=a=>{const m=need(a,'fft2'),o=fft2d(m,false);return CX(m.r,m.c,o[0],o[1]);};
F.ifft2=a=>{const m=need(a,'ifft2'),o=fft2d(m,true);return clean(m.r,m.c,o[0],o[1]);};
// analytic signal
F.hilbert=a=>{const m=need(a,'hilbert'),n=m.d.length;if(n<2)throw Error('hilbert: a vector with at least 2 samples is expected');
  const o=fftCore(m.d.slice(),imOf(m),false),h=new Array(n).fill(0);
  h[0]=1;if(n%2===0){h[n/2]=1;for(let i=1;i<n/2;i++)h[i]=2;}else for(let i=1;i<=(n-1)/2;i++)h[i]=2;
  const p=fftCore(o[0].map((v,i)=>v*h[i]),o[1].map((v,i)=>v*h[i]),true);
  return CX(m.r,m.c,p[0],p[1]);};
// orthonormal DCT-II / inverse
function dct1(x,inv){const N=x.length,out=new Array(N).fill(0),w=k=>k===0?Math.sqrt(1/N):Math.sqrt(2/N);
  for(let k=0;k<N;k++){let s=0;for(let n=0;n<N;n++){
    s+=inv?w(n)*x[n]*Math.cos(Math.PI*(2*k+1)*n/(2*N)):x[n]*Math.cos(Math.PI*(2*n+1)*k/(2*N));}
    out[k]=inv?s:w(k)*s;}
  return out;}
function colwise(m,f){if(m.r===1||m.c===1)return M(m.r,m.c,f(m.d));
  const d=new Array(m.d.length);for(let j=0;j<m.c;j++){const col=[];for(let i=0;i<m.r;i++)col.push(m.d[i*m.c+j]);const o=f(col);for(let i=0;i<m.r;i++)d[i*m.c+j]=o[i];}return M(m.r,m.c,d);}
F.dct=a=>colwise(need(a,'dct'),x=>dct1(x,false));
F.idct=a=>colwise(need(a,'idct'),x=>dct1(x,true));
F.ifftshift=a=>{const m=need(a,'ifftshift');const sh=n=>Math.ceil(n/2)%n;
  if(m.r===1||m.c===1){const n=m.d.length,s=Math.floor(n/2);return M(m.r,m.c,m.d.map((_,i)=>m.d[(i+s)%n]));}
  const d=[];const sr=Math.floor(m.r/2),sc=Math.floor(m.c/2);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d.push(m.d[((i+sr)%m.r)*m.c+(j+sc)%m.c]);return M(m.r,m.c,d);};
F.convol=a=>{if(a.length<2)throw Error('convol: convol(x,h)');return F.conv(a.slice(0,2));};
// Scilab window codes
const oldWin=F.window;
F.window=a=>{if(a.length&&isStr(a[0])){const code={re:'rect',tr:'bartlett',hn:'hanning',hm:'hamming',kr:'kaiser'}[a[0].str];if(code)return oldWin([STR(code)].concat(a.slice(1)));}return oldWin(a);};
// spectral estimates
const nextp2=n=>{let p=1;while(p<n)p<<=1;return p;};
function psdOne(x,w,nfft,fs){
  const n=w.length,re=new Array(nfft).fill(0),im=new Array(nfft).fill(0);for(let i=0;i<n;i++)re[i]=x[i]*w[i];
  const o=fftCore(re,im,false),U=w.reduce((s,v)=>s+v*v,0),half=Math.floor(nfft/2)+1,P=[];
  for(let k=0;k<half;k++){let v=(o[0][k]*o[0][k]+o[1][k]*o[1][k])/(fs*U);if(k>0&&!(nfft%2===0&&k===nfft/2))v*=2;P.push(v);}
  return P;}
const fax=(nfft,fs)=>Array.from({length:Math.floor(nfft/2)+1},(_,k)=>k*fs/nfft);
FM.periodogram=a=>{const m=need(a,'periodogram'),x=m.d,N=x.length,fs=a[1]&&a[1].d.length?a[1].d[0]:1;
  const nfft=a[2]&&a[2].d.length?a[2].d[0]:Math.max(256,nextp2(N)),P=psdOne(x,new Array(N).fill(1),nfft,fs),f=fax(nfft,fs);
  return[M(P.length,1,P),M(f.length,1,f)];};
F.periodogram=a=>FM.periodogram(a)[0];
FM.pwelch=a=>{const m=need(a,'pwelch'),x=m.d,N=x.length;
  const nw=a[1]&&a[1].d.length?a[1].d[0]:Math.max(8,Math.floor(N/4.5)),no=a[2]&&a[2].d.length?a[2].d[0]:Math.floor(nw/2);
  const nfft=a[3]&&a[3].d.length?a[3].d[0]:Math.max(256,nextp2(nw)),fs=a[4]&&a[4].d.length?a[4].d[0]:1;
  if(nw>N)throw Error('pwelch: window length exceeds the signal length');if(no>=nw)throw Error('pwelch: overlap must be smaller than the window length');
  const w=Array.from({length:nw},(_,i)=>0.54-0.46*Math.cos(2*Math.PI*i/(nw-1))),step=nw-no;let acc=null,cnt=0;
  for(let s=0;s+nw<=N;s+=step){const P=psdOne(x.slice(s,s+nw),w,nfft,fs);acc=acc?acc.map((v,i)=>v+P[i]):P;cnt++;}
  const P=acc.map(v=>v/cnt),f=fax(nfft,fs);return[M(P.length,1,P),M(f.length,1,f)];};
F.pwelch=a=>FM.pwelch(a)[0];
['fft2','ifft2','hilbert','dct','idct','ifftshift','convol','periodogram','pwelch'].forEach(n=>CPASS.add(n));
})();
addHelp(String.raw`cat:Signal processing II (step 100)
fft2|Y = fft2(A)|Two-dimensional discrete Fourier transform (rows then columns).|fft2([1 2;3 4])
ifft2|A = ifft2(Y)|Inverse 2-D FFT.|ifft2(fft2([1 2;3 4]))
hilbert|z = hilbert(x)|Analytic signal x + i*H(x) computed with the FFT.|abs(hilbert(cos(2*%pi*(0:63)/16)))
dct|Y = dct(x)|Orthonormal discrete cosine transform (type II). Matrices are transformed column by column.|dct([1 1 1 1])
idct|x = idct(Y)|Inverse orthonormal DCT.|idct(dct([1 2 3 4]))
ifftshift|y = ifftshift(x)|Inverse of fftshift.|ifftshift(fftshift(1:5))
convol|y = convol(x,h)|Convolution of two vectors (same as conv).|convol([1 2],[1 3])
window|w = window(type,n [,par])|Window vector. Types: "re" rectangular, "tr" triangular, "hn" Hanning, "hm" Hamming, "kr" Kaiser (names such as "hamming" also work).|window("hm",8)
periodogram|[Pxx,f] = periodogram(x [,fs,nfft])|One-sided power spectral density estimate of a real signal.|[P,f]=periodogram(sin(2*%pi*50*(0:999)/1000),1000)
pwelch|[Pxx,f] = pwelch(x [,nwin,noverlap,nfft,fs])|Welch averaged power spectral density (Hamming windows, 50% overlap by default).|[P,f]=pwelch(rand(1,2000,"normal"),256,128,256,1000)
`);
[['A=fft2([1 2;3 4]); disp(A(1,1)); disp(A(2,1))','-4'],['A=fft2([1 2;3 4]); disp(A(1,1))','10'],
 ['B=ifft2(fft2([1 2 3;4 5 6])); disp(norm(B-[1 2 3;4 5 6])<1e-12)','T'],
 ['z=hilbert(cos(2*%pi*(0:63)/16)); disp(norm(imag(z)-sin(2*%pi*(0:63)/16))<1e-9)','T'],
 ['y=dct([1 1 1 1]); disp(abs(y(1)-2)<1e-12 & abs(y(2))<1e-12)','T'],
 ['x=[3 1 4 1 5 9]; disp(norm(idct(dct(x))-x)<1e-12)','T'],
 ['x=rand(1,7); disp(abs(norm(dct(x))-norm(x))<1e-12)','T'],
 ['disp(ifftshift(fftshift(1:5)))','5'],['disp(convol([1 2],[1 3]))','6'],
 ['w=window("hm",8); disp(abs(w(1)-0.08)<1e-9)','T'],['w=window("re",4); disp(sum(w))','4'],
 ['t=(0:999)/1000; [P,f]=periodogram(sin(2*%pi*50*t),1000,1000); [m,i]=max(P); disp(f(i))','50'],
 ['t=(0:1999)/1000; [P,f]=pwelch(sin(2*%pi*100*t),256,128,256,1000); [m,i]=max(P); disp(abs(f(i)-100)<4)','T']].forEach(r=>nlTest('sig100',r[0],r[1]));
addNews('Step 100 – Signal processing II','New fft2, ifft2, hilbert, dct, idct, ifftshift, convol, periodogram and pwelch; window now accepts the Scilab codes "re", "tr", "hn", "hm", "kr".');

