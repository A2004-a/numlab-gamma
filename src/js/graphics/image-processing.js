/* ===== Step 126 (plan step 8/20): image processing – imread/imload/imwrite, imshow (RGB + gray), rgb2gray, im2double/im2uint8, mat2gray, fspecial, imfilter, medfilt2, edge, imresize, im2bw/graythresh, imhist ===== */
(function(){
const IMGS={};window.NLIMGS=IMGS;
function mkImg(R,C,f){const d=new Array(R*C*3);for(let i=0;i<R;i++)for(let j=0;j<C;j++){const p=f(i,j);for(let k=0;k<3;k++)d[i*C*3+k*C+j]=Math.max(0,Math.min(255,Math.round(p[k])));}
  const o=M(R,C*3,d);o.dims=[R,C,3];o.it='uint8';return o;}
const BUILT={
  peppers:()=>mkImg(128,128,(i,j)=>{const a=[[40,40,28,[200,30,30]],[88,50,26,[40,170,60]],[64,92,30,[240,200,40]],[100,100,20,[230,120,20]]];
    for(const[ci,cj,r,c]of a){const d=Math.hypot(i-ci,j-cj);if(d<r){const s=1-0.5*d/r;return c.map(v=>v*s);}}return[30+i*0.4,40+j*0.3,70];}),
  gradient:()=>mkImg(64,64,(i,j)=>[j*4,i*4,255-j*4]),
  checker:()=>mkImg(64,64,(i,j)=>((i>>3)+(j>>3))%2?[230,230,230]:[30,30,30])};
F.imread=a=>{if(!a.length||!isStr(a[0]))throw Error('imread: image name expected');
  const nm=a[0].str,base=nm.replace(/^.*[\\/]/,'');
  if(IMGS[base]){const g=IMGS[base],o=mkImg(g.r,g.c,(i,j)=>{const q=(i*g.c+j)*4;return[g.px[q],g.px[q+1],g.px[q+2]];});return o;}
  const k=base.replace(/\.\w+$/,'').toLowerCase();if(BUILT[k])return BUILT[k]();
  throw Error("imread: cannot find '"+nm+"'. Run imload() to pick an image file from your device, or use 'peppers', 'gradient' or 'checker'.");};
F.imload=a=>{const inp=document.createElement('input');inp.type='file';inp.accept='image/*';
  inp.onchange=()=>{const f=inp.files[0];if(!f)return;const u=URL.createObjectURL(f),im=new Image();
    im.onload=()=>{const c=document.createElement('canvas'),m=Math.min(1,1024/Math.max(im.width,im.height));c.width=Math.round(im.width*m);c.height=Math.round(im.height*m);
      const x=c.getContext('2d');x.drawImage(im,0,0,c.width,c.height);IMGS[f.name]={r:c.height,c:c.width,px:x.getImageData(0,0,c.width,c.height).data};
      Hooks.emit(" imload: '"+f.name+"' ready ("+c.height+"x"+c.width+"). Use I=imread('"+f.name+"')");URL.revokeObjectURL(u);};
    im.onerror=()=>Hooks.emit(' imload: cannot read that file as an image');im.src=u;};
  inp.click();Hooks.emit(' imload: choose an image file...');return null;};
function split(I,nm){if(!I||isStr(I)||!I.d||I.fn)throw Error(nm+': image (matrix) expected');const D=I.dims||[I.r,I.c],R=D[0],C=D[1],ch=D[2]||1;
  if(D.length>3||(ch!==1&&ch!==3))throw Error(nm+': image must be M-by-N or M-by-N-by-3');
  const pl=[];for(let k=0;k<ch;k++){const q=new Float64Array(R*C);for(let i=0;i<R;i++)for(let j=0;j<C;j++)q[i*C+j]=ch===1?I.d[i*C+j]:I.d[i*C*ch+k*C+j];pl.push(q);}
  return{R,C,ch,pl,it:I.it,b:I.b};}
function join(R,C,pl,it){const ch=pl.length;let o;
  if(it==='uint8'||it==='uint16'){const mx=it==='uint8'?255:65535;pl=pl.map(q=>q.map(v=>Math.max(0,Math.min(mx,Math.round(v)))));}
  if(ch===1)o=M(R,C,Array.from(pl[0]));else{const d=new Array(R*C*ch);for(let k=0;k<ch;k++)for(let i=0;i<R;i++)for(let j=0;j<C;j++)d[i*C*ch+k*C+j]=pl[k][i*C+j];o=M(R,C*ch,d);o.dims=[R,C,ch];}
  if(it==='uint8'||it==='uint16')o.it=it;return o;}
const peak=I=>I.it==='uint8'?255:I.it==='uint16'?65535:1;
F.im2double=a=>{const s=split(a[0],'im2double'),k=s.it?peak(s):1;return join(s.R,s.C,s.pl.map(q=>q.map(v=>v/k)),null);};
F.im2uint8=a=>{const s=split(a[0],'im2uint8');if(s.it==='uint8')return a[0];const k=s.it==='uint16'?1/257:255;return join(s.R,s.C,s.pl.map(q=>q.map(v=>v*k)),'uint8');};
F.mat2gray=a=>{const s=split(a[0],'mat2gray');let lo=Infinity,hi=-Infinity;s.pl.forEach(q=>q.forEach(v=>{if(isFinite(v)){lo=Math.min(lo,v);hi=Math.max(hi,v);}}));
  if(a[1]&&a[1].d.length===2){lo=a[1].d[0];hi=a[1].d[1];}const sp=hi-lo||1;return join(s.R,s.C,s.pl.map(q=>q.map(v=>Math.max(0,Math.min(1,(v-lo)/sp)))),null);};
F.rgb2gray=a=>{const s=split(a[0],'rgb2gray');if(s.ch!==3)throw Error('rgb2gray: M-by-N-by-3 RGB image expected');
  const g=s.pl[0].map((v,i)=>0.2989*v+0.587*s.pl[1][i]+0.114*s.pl[2][i]);return join(s.R,s.C,[g],s.it);};
F.imcomplement=a=>{const s=split(a[0],'imcomplement'),k=peak(s);return join(s.R,s.C,s.pl.map(q=>q.map(v=>k-v)),s.it);};
F.imshow=a=>{const s=split(a[0],'imshow'),k=s.it?peak(s):(NLMXMAX(s.pl.map(q=>Math.max(...q)))>1?255:1);const ax=AX();
  const px=new Array(s.R*s.C*3);for(let t=0;t<s.R*s.C;t++)for(let c=0;c<3;c++)px[t*3+c]=Math.max(0,Math.min(255,Math.round(255*s.pl[s.ch===3?c:0][t]/k)));
  ax.image={r:s.R,c:s.C,d:px.filter((_,i)=>i%3===0),rgb:px};ax.equal=true;Hooks.fig();return null;};
F.imwrite=a=>{if(a.length<2||!isStr(a[1]))throw Error('imwrite: usage imwrite(I, "file.png")');F.imshow([a[0]]);const ax=AX().image,c=document.createElement('canvas');c.width=ax.c;c.height=ax.r;
  const x=c.getContext('2d'),id=x.createImageData(ax.c,ax.r);for(let t=0;t<ax.r*ax.c;t++){id.data[t*4]=ax.rgb[t*3];id.data[t*4+1]=ax.rgb[t*3+1];id.data[t*4+2]=ax.rgb[t*3+2];id.data[t*4+3]=255;}
  x.putImageData(id,0,0);c.toBlob(b=>{const l=document.createElement('a');l.href=URL.createObjectURL(b);l.download=a[1].str.replace(/^.*[\\/]/,'');l.click();},'image/png');return null;};
F.fspecial=a=>{const t=a.length&&isStr(a[0])?a[0].str:'';const p=a[1]&&!isStr(a[1])?a[1].d:[];let R,C,d;
  if(t==='average'){R=p[0]||3;C=p[1]||R;d=new Array(R*C).fill(1/(R*C));}
  else if(t==='gaussian'){const n=p[0]||3,sg=a[2]?a[2].d[0]:0.5,h=(n-1)/2;R=C=n;d=[];let s=0;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=Math.exp(-((i-h)**2+(j-h)**2)/(2*sg*sg));d.push(v);s+=v;}d=d.map(v=>v/s);}
  else if(t==='sobel'){R=C=3;d=[1,2,1,0,0,0,-1,-2,-1];}else if(t==='prewitt'){R=C=3;d=[1,1,1,0,0,0,-1,-1,-1];}
  else if(t==='laplacian'){const al=p.length?p[0]:0.2;R=C=3;const q=al/(al+1);d=[q,(1-al)/(al+1),q,(1-al)/(al+1),-4/(al+1),(1-al)/(al+1),q,(1-al)/(al+1),q];}
  else if(t==='unsharp'){const al=p.length?p[0]:0.2;R=C=3;const q=-al/(al+1);d=[q,(al-1)/(al+1),q,(al-1)/(al+1),(al+5)/(al+1),(al-1)/(al+1),q,(al-1)/(al+1),q];}
  else throw Error("fspecial: type must be 'average', 'gaussian', 'sobel', 'prewitt', 'laplacian' or 'unsharp'");
  return M(R,C,d);};
function corr(q,R,C,h,hr,hc,mode,flip){const o=new Float64Array(R*C),cr=Math.floor((hr-1)/2),cc=Math.floor((hc-1)/2);
  const at=(i,j)=>{if(i<0||i>=R||j<0||j>=C){if(mode==='zero')return 0;
    if(mode==='replicate'){i=Math.max(0,Math.min(R-1,i));j=Math.max(0,Math.min(C-1,j));}
    else if(mode==='circular'){i=((i%R)+R)%R;j=((j%C)+C)%C;}
    else{const f=(n,N)=>{const p=2*N;n=((n%p)+p)%p;return n<N?n:p-1-n;};i=f(i,R);j=f(j,C);}}return q[i*C+j];};
  for(let i=0;i<R;i++)for(let j=0;j<C;j++){let s=0;for(let u=0;u<hr;u++)for(let v=0;v<hc;v++){const w=flip?h[(hr-1-u)*hc+(hc-1-v)]:h[u*hc+v];if(w)s+=w*at(i+u-cr,j+v-cc);}o[i*C+j]=s;}return o;}
F.imfilter=a=>{if(a.length<2)throw Error('imfilter: usage imfilter(I, h [, option])');const s=split(a[0],'imfilter'),h=a[1];if(!h||isStr(h)||!h.d)throw Error('imfilter: filter must be a numeric matrix');
  let mode='zero',flip=false;a.slice(2).forEach(o=>{if(isStr(o)){const t=o.str;if(t==='conv')flip=true;else if(['replicate','symmetric','circular'].includes(t))mode=t;}});
  return join(s.R,s.C,s.pl.map(q=>corr(q,s.R,s.C,h.d,h.r,h.c,mode,flip)),s.it);};
F.medfilt2=a=>{const s=split(a[0],'medfilt2'),sz=a[1]&&a[1].d.length?(a[1].d.length>1?a[1].d:[a[1].d[0],a[1].d[0]]):[3,3],[hr,hc]=sz;
  const cr=Math.floor((hr-1)/2),cc=Math.floor((hc-1)/2);
  return join(s.R,s.C,s.pl.map(q=>{const o=new Float64Array(s.R*s.C);for(let i=0;i<s.R;i++)for(let j=0;j<s.C;j++){const w=[];
    for(let u=0;u<hr;u++)for(let v=0;v<hc;v++){const y=i+u-cr,x=j+v-cc;w.push(y<0||y>=s.R||x<0||x>=s.C?0:q[y*s.C+x]);}w.sort((p,r)=>p-r);o[i*s.C+j]=w.length%2?w[(w.length-1)/2]:(w[w.length/2-1]+w[w.length/2])/2;}return o;}),s.it);};
const gray1=(I,nm)=>{const s=split(I,nm);return s.ch===3?split(F.rgb2gray([I]),nm):s;};
F.edge=a=>{const s=gray1(a[0],'edge'),m=a[1]&&isStr(a[1])?a[1].str:'sobel';if(m!=='sobel'&&m!=='prewitt')throw Error("edge: method must be 'sobel' or 'prewitt'");
  const w=m==='sobel'?2:1,gx=[-1,0,1,-w,0,w,-1,0,1],gy=[-1,-w,-1,0,0,0,1,w,1],q=s.pl[0];
  const X=corr(q,s.R,s.C,gx,3,3,'replicate',false),Y=corr(q,s.R,s.C,gy,3,3,'replicate',false),mag=X.map((v,i)=>Math.hypot(v,Y[i]));
  let t=a[2]&&!isStr(a[2])&&a[2].d.length?a[2].d[0]:null;if(t===null){let sum=0;mag.forEach(v=>sum+=v);t=2*sum/mag.length;if(!t)t=Infinity;}
  const k=s.it?peak(s):1,tt=t*(a[2]&&a[2].d.length?1:1);const d=Array.from(mag,v=>v>tt?1:0);return M(s.R,s.C,d,true);};
F.imresize=a=>{if(a.length<2)throw Error('imresize: usage imresize(I, scale | [rows cols] [, method])');const s=split(a[0],'imresize'),z=a[1].d;
  const R2=z.length===1?Math.max(1,Math.round(s.R*z[0])):z[0],C2=z.length===1?Math.max(1,Math.round(s.C*z[0])):z[1],m=a[2]&&isStr(a[2])?a[2].str:'bilinear';
  return join(R2,C2,s.pl.map(q=>{const o=new Float64Array(R2*C2);for(let i=0;i<R2;i++)for(let j=0;j<C2;j++){const y=(i+0.5)*s.R/R2-0.5,x=(j+0.5)*s.C/C2-0.5;
    if(m==='nearest'){o[i*C2+j]=q[Math.max(0,Math.min(s.R-1,Math.round(y)))*s.C+Math.max(0,Math.min(s.C-1,Math.round(x)))];continue;}
    const y0=Math.floor(y),x0=Math.floor(x),fy=y-y0,fx=x-x0,g=(yy,xx)=>q[Math.max(0,Math.min(s.R-1,yy))*s.C+Math.max(0,Math.min(s.C-1,xx))];
    o[i*C2+j]=(1-fy)*((1-fx)*g(y0,x0)+fx*g(y0,x0+1))+fy*((1-fx)*g(y0+1,x0)+fx*g(y0+1,x0+1));}return o;}),s.it);};
F.graythresh=a=>{const s=gray1(a[0],'graythresh'),k=s.it?peak(s):1,h=new Array(256).fill(0);s.pl[0].forEach(v=>{h[Math.max(0,Math.min(255,Math.round(v/k*255)))]++;});
  const N=s.R*s.C;let sumAll=0;h.forEach((c,i)=>sumAll+=i*c);let wb=0,sb=0,best=-1,bt=0;
  for(let t=0;t<256;t++){wb+=h[t];if(!wb)continue;const wf=N-wb;if(!wf)break;sb+=t*h[t];const mb=sb/wb,mf=(sumAll-sb)/wf,v=wb*wf*(mb-mf)**2;if(v>best){best=v;bt=t;}}
  return S(bt/255);};
F.im2bw=a=>{const s=gray1(a[0],'im2bw'),lv=a[1]&&!isStr(a[1])?a[1].d[0]:0.5,k=s.it?peak(s):1;return M(s.R,s.C,Array.from(s.pl[0],v=>v/k>lv?1:0),true);};
F.imbinarize=a=>F.im2bw([a[0],a[1]||F.graythresh([a[0]])]);
F.imhist=a=>{const s=gray1(a[0],'imhist'),n=a[1]&&!isStr(a[1])?a[1].d[0]:256,k=s.it?peak(s):1,h=new Array(n).fill(0);
  s.pl[0].forEach(v=>{h[Math.max(0,Math.min(n-1,Math.floor(v/k*n-1e-9)))]++;});return M(n,1,h);};
addHelp(String.raw`cat:Image processing (step 126)
imread|I = imread(name)|Read an image as a uint8 M-by-N-by-3 array. Built-in: 'peppers', 'gradient', 'checker'; run imload() first to use your own file.|I=imread('peppers'); imshow(I)
imload|imload()|Open a file picker (PNG/JPG/GIF/WebP); afterwards imread('filename') returns the picture.|imload()
imwrite|imwrite(I,"file.png")|Save an image as a PNG download.|imwrite(imread('peppers'),'p.png')
imshow|imshow(I)|Show an RGB or gray image (uint8 0-255, double 0-1) with true colours.|imshow(imread('peppers'))
rgb2gray|G = rgb2gray(I)|Luminance of an RGB image (0.2989 R + 0.5870 G + 0.1140 B).|G=rgb2gray(imread('peppers'))
im2double|D = im2double(I)|Convert to double in 0..1.|im2double(imread('checker'))
im2uint8|U = im2uint8(I)|Convert to uint8 in 0..255.|im2uint8([0 .5 1])
mat2gray|G = mat2gray(A [,[lo hi]])|Scale a matrix to 0..1.|mat2gray([1 2 3])
imcomplement|C = imcomplement(I)|Photographic negative.|imshow(imcomplement(imread('peppers')))
fspecial|h = fspecial(type, ...)|Filter kernels: average, gaussian, sobel, prewitt, laplacian, unsharp.|fspecial('gaussian',5,1)
imfilter|J = imfilter(I,h,opts)|Filter an image with kernel h; options replicate, symmetric, circular, conv. Works per colour channel.|imfilter(rand(8,8),fspecial('average',3),'replicate')
medfilt2|J = medfilt2(A,[m n])|2-D median filter.|medfilt2(rand(8,8))
edge|BW = edge(I,'sobel',thr)|Edge map (sobel or prewitt) as a boolean matrix.|imshow(edge(rgb2gray(imread('peppers'))))
imresize|J = imresize(I,scale | [r c], method)|Resize with 'nearest' or 'bilinear' (default).|imresize(imread('peppers'),0.5)
graythresh|t = graythresh(I)|Otsu threshold in 0..1.|graythresh(rgb2gray(imread('peppers')))
im2bw|BW = im2bw(I,level)|Threshold to a boolean image.|im2bw(rgb2gray(imread('peppers')),0.5)
imhist|h = imhist(A,n)|Histogram counts of a gray image.|imhist(rgb2gray(imread('peppers')))`);
addNews('Step 126 – image processing','imread (built-in test pictures or your own file via imload), imshow in true colour, rgb2gray, fspecial/imfilter, medfilt2, edge, imresize, graythresh/im2bw, imhist, imwrite.');
nlTest('step126','I=imread("peppers"); disp(size(I))','128.   128.     3.');
nlTest('step126','G=rgb2gray(imread("checker")); disp(size(G))','64.   64.');
nlTest('step126','h=fspecial("average",3); disp(sum(h))','1');
nlTest('step126','B=imfilter(ones(5,5),fspecial("average",3),"replicate"); disp(B(3,3))','1');
nlTest('step126','A=zeros(5,5);A(3,3)=1; disp(sum(medfilt2(A)))','0');
nlTest('step126','A=[zeros(4,4) ones(4,4)]; disp(sum(im2bw(A,0.5)))','16');
nlTest('step126','disp(size(imresize(ones(4,4),2)))','8.   8.');
nlTest('step126','A=[zeros(6,3) ones(6,3)]; E=edge(A); disp(sum(E)>0)','T');
nlTest('step126','imshow(imread("peppers")); disp(1)','1');
})();

