/* ===== Step 187 (3D plan III, step 3/20): 2-D histograms and layouts – histcounts2, histogram2, hist3, tiledlayout / nexttile ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isTxt=v=>!!v&&isStr(v);
function edgesFor(v,nb,bw,nm){
  const f=v.filter(isFinite);if(!f.length)throw Error(nm+': no finite data.');
  let lo=NLMXMIN(f),hi=NLMXMAX(f);if(lo===hi){lo-=.5;hi+=.5;}
  if(bw){const n=Math.max(1,Math.ceil((hi-lo)/bw-1e-12));const e=[];for(let i=0;i<=n;i++)e.push(lo+i*bw);return e;}
  const n=nb||Math.max(3,Math.min(20,Math.ceil(1+Math.log2(f.length))));
  return Array.from({length:n+1},(_,i)=>lo+(hi-lo)*i/n);}
const binOf=(e,v)=>{const n=e.length-1;if(!(v>=e[0])||v>e[n])return -1;if(v===e[n])return n-1;let lo=0,hi=n;while(hi-lo>1){const m=(lo+hi)>>1;if(e[m]<=v)lo=m;else hi=m;}return lo;};
function h2(nm,a){
  const x=a[0],y=a[1];
  if(!num(x)||!num(y))throw Error(nm+': usage '+nm+'(x, y [,nbins | xedges, yedges] [,\"Name\",value])');
  if(x.d.length!==y.d.length)throw Error(nm+': x and y must have the same number of elements.');
  let nb=null,xe=null,ye=null,bw=null,norm='count';const rest=[];
  for(let q=2;q<a.length;q++)rest.push(a[q]);
  let q=0;const pos=[];while(q<rest.length&&!isTxt(rest[q])){pos.push(rest[q]);q++;}
  if(pos.length===1){const p=pos[0].d;nb=p.length===1?[p[0],p[0]]:p.slice(0,2);if(nb.length!==2)throw Error(nm+': nbins must be a number or [nx ny]');}
  else if(pos.length===2){xe=pos[0].d.slice();ye=pos[1].d.slice();}
  else if(pos.length>2)throw Error(nm+': too many numeric arguments');
  for(;q<rest.length;q+=2){const k=isTxt(rest[q])?rest[q].str.toLowerCase():'';const v=rest[q+1];
    if(v===undefined)throw Error(nm+': missing value for \"'+k+'\"');
    if(k==='numbins'){nb=v.d.length===1?[v.d[0],v.d[0]]:v.d.slice(0,2);}
    else if(k==='xbinedges')xe=v.d.slice();else if(k==='ybinedges')ye=v.d.slice();
    else if(k==='binwidth')bw=v.d.length===1?[v.d[0],v.d[0]]:v.d.slice(0,2);
    else if(k==='normalization')norm=v.str.toLowerCase();
    else if(k==='facecolor'||k==='edgecolor'||k==='facealpha'||k==='displayname'||k==='showemptybins'){}
    else throw Error(nm+': unknown option \"'+(isTxt(rest[q])?rest[q].str:'?')+'\"');}
  if(!xe)xe=edgesFor(x.d,nb&&nb[0],bw&&bw[0],nm);
  if(!ye)ye=edgesFor(y.d,nb&&nb[1],bw&&bw[1],nm);
  for(const e of[xe,ye]){if(e.length<2||e.some((v,i)=>i&&!(v>e[i-1])))throw Error(nm+': bin edges must be increasing, with at least two values');}
  const nx=xe.length-1,ny=ye.length-1,N=new Array(nx*ny).fill(0);let tot=0;
  for(let i=0;i<x.d.length;i++){const bx=binOf(xe,x.d[i]),by=binOf(ye,y.d[i]);if(bx<0||by<0)continue;N[by*nx+bx]++;tot++;}
  if(norm!=='count'){
    if(!['probability','pdf','countdensity','cumcount','cdf'].includes(norm))throw Error(nm+': Normalization must be count, probability, countdensity, pdf, cumcount or cdf');
    if(norm==='cumcount'||norm==='cdf'){const C=new Array(nx*ny).fill(0);
      for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){let s=0;for(let a1=0;a1<=i;a1++)for(let b1=0;b1<=j;b1++)s+=N[a1*nx+b1];C[i*nx+j]=norm==='cdf'?s/(tot||1):s;}
      for(let k=0;k<N.length;k++)N[k]=C[k];}
    else for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){const ar=(xe[j+1]-xe[j])*(ye[i+1]-ye[i]);
      N[i*nx+j]=norm==='probability'?N[i*nx+j]/(tot||1):norm==='countdensity'?N[i*nx+j]/ar:N[i*nx+j]/((tot||1)*ar);}}
  return{N:M(ny,nx,N),xe,ye,nx,ny};}
FM.histcounts2=(a,nout)=>{const r=h2('histcounts2',a);const o=[r.N];if(nout>=2)o.push(M(1,r.xe.length,r.xe));if(nout>=3)o.push(M(1,r.ye.length,r.ye));return o;};
F.histcounts2=a=>FM.histcounts2(a,1)[0];
function draw2(nm,r){
  const xc=r.xe.slice(0,-1).map((v,i)=>(v+r.xe[i+1])/2),yc=r.ye.slice(0,-1).map((v,i)=>(v+r.ye[i+1])/2);
  F.bar3([M(1,r.nx,xc),M(1,r.ny,yc),r.N,S(1)]);
  try{F.xlabel([STR('x')]);F.ylabel([STR('y')]);}catch(e){}return null;}
F.histogram2=a=>draw2('histogram2',h2('histogram2',a));
/* hist3(X [,nbins]) – MATLAB form for an n-by-2 data matrix; draws when no output is wanted */
function h3(a){const X=a[0];if(!num(X)||X.c!==2)throw Error('hist3: usage hist3(X [,nbins]) with X an n-by-2 matrix');
  const x=[],y=[];for(let i=0;i<X.r;i++){x.push(X.d[i*2]);y.push(X.d[i*2+1]);}
  return h2('hist3',[M(x.length,1,x),M(y.length,1,y)].concat(a.slice(1)));}
FM.hist3=(a,nout)=>{const r=h3(a);if(nout<1){draw2('hist3',r);return[];}
  const C=[M(1,r.nx,r.xe.slice(0,-1).map((v,i)=>(v+r.xe[i+1])/2)),M(1,r.ny,r.ye.slice(0,-1).map((v,i)=>(v+r.ye[i+1])/2))];
  return[r.N,{ct:'cell',r:1,c:2,d:C}];};
F.hist3=a=>draw2('hist3',h3(a));

/* tiledlayout(m,n) / nexttile / nexttile(k) */
let TL=null;
F.tiledlayout=a=>{
  if(a.length<2||!num(a[0])||!num(a[1])||isTxt(a[0]))throw Error('tiledlayout: usage tiledlayout(m, n)');
  const m=Math.round(a[0].d[0]),n=Math.round(a[1].d[0]);
  if(!(m>=1&&n>=1))throw Error('tiledlayout: the grid size must be positive integers');
  try{F.clf([]);}catch(e){}TL={m,n,k:0};return S(1);};
F.nexttile=a=>{
  if(!TL)throw Error('nexttile: call tiledlayout(m, n) first');
  let k;if(a.length&&num(a[0])){k=Math.round(a[0].d[0]);if(!(k>=1&&k<=TL.m*TL.n))throw Error('nexttile: tile '+k+' is outside the '+TL.m+'-by-'+TL.n+' layout');}
  else{if(TL.k>=TL.m*TL.n)throw Error('nexttile: no more tiles in the '+TL.m+'-by-'+TL.n+' layout');k=TL.k+1;}
  TL.k=k;F.subplot([S(TL.m),S(TL.n),S(k)]);return S(k);};

addHelp(`cat:3D histograms and layouts
histcounts2|[N,xedges,yedges] = histcounts2(x, y [,nbins | xedges, yedges] [,\"Name\",value])|Counts of points per 2-D bin without drawing. N has one row per y bin and one column per x bin. Options: NumBins, XBinEdges, YBinEdges, BinWidth, Normalization (count, probability, countdensity, pdf, cumcount, cdf).|[N,xe,ye]=histcounts2(rand(1,100),rand(1,100),[4 3]); disp(size(N))
histogram2|histogram2(x, y [,nbins | xedges, yedges] [,\"Name\",value])|3-D bar histogram of the points (x, y), touching bars.|histogram2(rand(1,200),rand(1,200),[5 5])
hist3|hist3(X [,nbins]) / [N,C] = hist3(X [,nbins])|MATLAB-style 2-D histogram of an n-by-2 matrix. Draws when no output is requested.|hist3(rand(300,2),[6 6])
tiledlayout|tiledlayout(m, n)|Starts an m-by-n grid of tiles in a cleared figure; fill it with nexttile.|tiledlayout(1,2); nexttile; surf(peaks(20)); nexttile; mesh(peaks(20))
nexttile|nexttile / nexttile(k)|Makes the next tile (or tile k) of the tiled layout current.|tiledlayout(2,2); nexttile(3); plot(1:5)
`);
if(window.nlTest){[
 ['[N,xe,ye]=histcounts2([1 2 3 3],[1 2 3 3],[0 1.5 3.5],[0 1.5 3.5]); disp(N(2,2))','3'],
 ['[N,xe,ye]=histcounts2([1 2 3 3],[1 2 3 3],[0 1.5 3.5],[0 1.5 3.5]); disp(N(1,1)+N(1,2)+N(2,1))','1'],
 ['N=histcounts2(3.5,3.5,[0 1.5 3.5],[0 1.5 3.5]); disp(sum(N(:)))','1'],
 ['N=histcounts2(9,1,[0 1.5 3.5],[0 1.5 3.5]); disp(sum(N(:)))','0'],
 ['[N,xe,ye]=histcounts2(1:10,1:10,[2 3]); disp(size(N))','3.'],
 ['[N,xe,ye]=histcounts2(1:10,1:10,[2 3]); disp(size(xe,2))','3'],
 ['N=histcounts2(1:10,1:10,\"NumBins\",[5 5]); disp(sum(N(:)))','10'],
 ['N=histcounts2(rand(1,50),rand(1,50),4,\"Normalization\",\"probability\"); disp(sum(N(:)))','1'],
 ['[N,xe]=histcounts2(0:10,0:10,\"BinWidth\",5); disp(xe)','10'],
 ['N=histcounts2([1 1],[1 1],[0 2],[0 2],\"Normalization\",\"cdf\"); disp(N)','1'],
 ['try, histcounts2([1 2],[1 2 3]); catch, disp(lasterror()); end','same number'],
 ['try, histcounts2([1 2],[1 2],\"Colour\",1); catch, disp(lasterror()); end','unknown option'],
 ['try, histcounts2([1 2],[1 2],[3 1],[0 1]); catch, disp(lasterror()); end','increasing'],
 ['clf(); histogram2(rand(1,100),rand(1,100),[4 4]); disp(1)','1'],
 ['clf(); hist3(rand(100,2),[3 3]); disp(1)','1'],
 ['[N,C]=hist3([1 1;2 2;3 3],[3 3]); disp(sum(N(:)))','3'],
 ['clf(); t=tiledlayout(1,2); nexttile; surf(peaks(10)); nexttile; mesh(peaks(10)); disp(1)','1'],
 ['clf(); tiledlayout(1,1); nexttile; try, nexttile; catch, disp(lasterror()); end','no more tiles'],
 ['clf(); tiledlayout(2,2); try, nexttile(5); catch, disp(lasterror()); end','outside'],
].forEach(r=>nlTest('3d-plan3-step3',r[0],r[1]));}
addDemo('demo_step187_histogram2.sce',`// Step 187: 2-D histogram and tiled layout
x=rand(1,2000)+rand(1,2000); y=rand(1,2000)-rand(1,2000);
tiledlayout(1,2);
nexttile; histogram2(x,y,[12 12]); title("count");
nexttile; histogram2(x,y,[12 12],"Normalization","pdf"); title("pdf");
`);
addNews('Step 187 – 3D plan III 3/20: 2-D histograms and tiled layouts','histcounts2 (counts, edges, normalizations), histogram2 and hist3 (3-D bar histograms) and tiledlayout / nexttile. See demo_step187_histogram2.sce.');
}catch(err){console.error('step187 patch',err);}
})();


