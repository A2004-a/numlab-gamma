/* ===== Step 190 (3D plan III, step 6/20): audit fixes – [X,Y,Z]=peaks(...), waterfall/bar3 with meshgrid matrices, 21 named colormaps (parula, turbo, hsv, magma, ...) as jet(n)-style functions and xxxcolormap(n) matrices ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const pk=(x,y)=>3*(1-x)**2*Math.exp(-x*x-((y+1)**2))-10*(x/5-x**3-y**5)*Math.exp(-x*x-y*y)-Math.exp(-((x+1)**2)-y*y)/3;
const lin=n=>Array.from({length:n},(_,i)=>-3+6*i/Math.max(n-1,1));
FM.peaks=(a,nout)=>{
  const n=a.filter(num);let X,Y,x,y;
  if(n.length===0){x=lin(49);y=x;}
  else if(n.length===1){const v=n[0];
    if(v.d.length===1){const m=Math.round(v.d[0]);if(!(m>=2))throw Error('peaks: n must be an integer >= 2');x=lin(m);y=x;}
    else if(v.r===1||v.c===1){x=v.d.slice();y=x;}
    else throw Error('peaks: usage peaks(), peaks(n), peaks(v), peaks(x,y) or peaks(X,Y)');}
  else if(n.length===2){const p=n[0],q=n[1];
    if(p.r>1&&p.c>1){if(q.r!==p.r||q.c!==p.c)throw Error('peaks: X and Y must have the same size');
      const Z=M(p.r,p.c,p.d.map((u,i)=>pk(u,q.d[i])));return nout>=3?[p,q,Z]:[Z];}
    x=p.d.slice();y=q.d.slice();}
  else throw Error('peaks: usage peaks(), peaks(n), peaks(v), peaks(x,y) or peaks(X,Y)');
  const nx=x.length,ny=y.length,Xd=[],Yd=[],Zd=[];
  for(let i=0;i<ny;i++)for(let j=0;j<nx;j++){Xd.push(x[j]);Yd.push(y[i]);Zd.push(pk(x[j],y[i]));}
  const Z=M(ny,nx,Zd);
  if(nout>=3)return[M(ny,nx,Xd),M(ny,nx,Yd),Z];
  if(nout===2)return[M(ny,nx,Xd),M(ny,nx,Yd)];
  return[Z];};
const p0=F.peaks;F.peaks=a=>FM.peaks(a,1)[0];

/* ---- waterfall / bar3 / bar3d accept meshgrid matrices X, Y ---- */
const vecGrid=a=>{const n=a.filter(num);
  if(n.length>=3&&n[0].r>1&&n[0].c>1&&n[1].r>1&&n[1].c>1&&n[2].r===n[0].r&&n[2].c===n[0].c){
    const X=n[0],Y=n[1],x=M(1,X.c,Array.from({length:X.c},(_,j)=>X.d[j])),y=M(1,Y.r,Array.from({length:Y.r},(_,i)=>Y.d[i*Y.c]));
    return[x,y].concat(a.slice(2));}
  return a;};
['waterfall','bar3','bar3d'].forEach(nm=>{const f=F[nm];if(typeof f==='function')F[nm]=a=>f(vecGrid(a));});

/* ---- more colormaps ---- */
const MORE={
 jet:[[0,0,143],[0,0,255],[0,127,255],[0,255,255],[127,255,127],[255,255,0],[255,127,0],[255,0,0],[127,0,0]],
 parula:[[53,42,135],[15,92,221],[18,125,216],[7,156,207],[21,177,180],[89,189,140],[165,190,107],[225,185,82],[252,206,46],[249,251,14]],
 turbo:[[48,18,59],[70,107,227],[40,188,235],[48,240,160],[163,252,60],[237,208,58],[251,128,34],[210,49,5],[122,4,3]],
 hsv:[[255,0,0],[255,255,0],[0,255,0],[0,255,255],[0,0,255],[255,0,255],[255,0,0]],
 autumn:[[255,0,0],[255,255,0]],winter:[[0,0,255],[0,255,128]],summer:[[0,128,102],[255,255,102]],
 copper:[[0,0,0],[255,159,101]],pink:[[30,0,0],[121,69,69],[194,126,126],[232,198,157],[255,255,255]],
 magma:[[0,0,4],[81,18,124],[183,55,121],[252,137,97],[252,253,191]],
 inferno:[[0,0,4],[87,16,110],[188,55,84],[249,142,9],[252,255,164]],
 plasma:[[13,8,135],[126,3,168],[204,71,120],[248,149,64],[240,249,33]],
 cividis:[[0,32,77],[66,92,111],[124,123,120],[188,175,111],[255,234,70]],
 coolwarm:[[59,76,192],[141,176,254],[221,221,221],[244,154,123],[180,4,38]],
 rainbow:[[150,0,90],[0,0,200],[0,25,255],[0,152,255],[44,255,150],[151,255,0],[255,234,0],[255,111,0],[255,0,0]]};
Object.keys(MORE).forEach(k=>{CMAPS[k]=MORE[k];});
const NAMES=['jet','hot','gray','cool','bone','spring','summer','autumn','winter','copper','pink','hsv','parula','turbo','viridis','magma','inferno','plasma','cividis','coolwarm','rainbow'];
const sampleMap=(name,n)=>{const C=CMAPS[name],o=[],L=C.length-1;
  for(let k=0;k<n;k++){const t=n<2?0:k/(n-1)*L,i=Math.min(L-1,Math.floor(t)),f=t-i;for(let j=0;j<3;j++)o.push(Math.round(C[i][j]+(C[i+1][j]-C[i][j])*f)/255);}
  return M(n,3,o);};
const nArg=(a,nm)=>{if(!a.length)return 64;if(!num(a[0])||a[0].d.length!==1||!(a[0].d[0]>=1&&a[0].d[0]<=1e6)||Math.round(a[0].d[0])!==a[0].d[0])throw Error(nm+': the number of colours must be a positive integer');return a[0].d[0];};
NAMES.forEach(nm=>{
  F[nm]=a=>sampleMap(nm,nArg(a,nm));
  const old=F[nm+'colormap'];
  F[nm+'colormap']=a=>{if(a.length)return sampleMap(nm,nArg(a,nm+'colormap'));return old?old(a):(F.colormap([STR(nm)]),null);};});
const cm0=F.colormap;F.colormap=a=>{if(a.length&&isStr(a[0])){const s=a[0].str.toLowerCase();return cm0([STR(s)].concat(a.slice(1)));}return cm0(a);};

addHelp(`cat:3D test surfaces
colormap functions|c = jet(n) / parula(n) / turbo(n) / hsv(n) / ... , c = jetcolormap(n)|21 named maps (jet hot gray cool bone spring summer autumn winter copper pink hsv parula turbo viridis magma inferno plasma cividis coolwarm rainbow) as n-by-3 RGB matrices (default 64). colormap("name") and colormap(parula) both work; jetcolormap() without a number still selects the map.|surf(peaks(30)); colormap(turbo); disp(size(turbo(16)))
peaks (3 outputs)|[X,Y,Z] = peaks / peaks(n) / peaks(v) / peaks(x,y) / peaks(X,Y)|The classic two-variable test surface. With three outputs you also get the grid X, Y (default 49-by-49 over -3..3).|[X,Y,Z]=peaks(30); surf(X,Y,Z)
`);
if(window.nlTest){[
 ['[X,Y,Z]=peaks(20); disp(size(Z))','20.'],
 ['[X,Y,Z]=peaks(20); disp(size(X)==size(Y))','T'],
 ['[X,Y,Z]=peaks(20); disp(X(1,1)+Y(1,1))','-6'],
 ['[X,Y,Z]=peaks(); disp(size(Z))','49.'],
 ['[X,Y,Z]=peaks(-1:.5:1); disp(size(Z))','5.'],
 ['[X,Y,Z]=peaks(-1:.5:1,0:1); disp(size(Z))','2.'],
 ['[X,Y]=meshgrid(-1:.5:1); [a,b,Z]=peaks(X,Y); disp(Z(3,3)-peaks(0,0))','0'],
 ['Z=peaks(20); disp(size(Z))','20.'],
 ['[X,Y,Z]=peaks(30); [a,b,c]=peaks(30); disp(max(abs(Z(:)-c(:))))','0'],
 ['clf(); [X,Y,Z]=peaks(25); surf(X,Y,Z); disp(\"OK\")','OK'],
 ['clf(); [X,Y,Z]=peaks(25); surfc(X,Y,Z); disp(\"OK\")','OK'],
 ['try, peaks(1); catch, disp(lasterror()); end','integer'],

 ['[X,Y,Z]=peaks(10); clf(); waterfall(X,Y,Z); disp(\"OK\")','OK'],
 ['[X,Y,Z]=peaks(10); clf(); bar3(X,Y,Z); disp(\"OK\")','OK'],
 ['clf(); waterfall(-1:1,-1:1,magic(3)); disp(\"OK\")','OK'],
 ['c=jet(8); disp(size(c))','8.'],
 ['c=parula(64); disp(size(c))','64.'],
 ['c=jet(); disp(size(c))','64.'],
 ['c=hot(5); disp(c(5,:))','1.'],
 ['c=gray(3); disp(c(2,1))','0.5'],
 ['c=turbo(4); disp(max(c(:))<=1)','T'],
 ['c=jetcolormap(10); disp(size(c))','10.'],
 ['c=viridis(2); disp(size(c))','2.'],
 ['clf(); surf(peaks(20)); colormap(parula); disp(\"OK\")','OK'],
 ['clf(); surf(peaks(20)); colormap(turbo(32)); disp(\"OK\")','OK'],
 ['clf(); surf(peaks(20)); colormap(\"Magma\"); disp(\"OK\")','OK'],
 ['clf(); surf(peaks(20)); colormap hsv; disp(\"OK\")','OK'],
 ['try, jet(0); catch, disp(lasterror()); end','positive integer'],
 ['try, colormap(\"nosuchmap\"); catch, disp(lasterror()); end','unknown map'],
].forEach(r=>nlTest('3d-plan3-step6',r[0],r[1]));}
addNews('Step 190 – 3D plan III 6/20: audit fix for peaks','[X,Y,Z]=peaks(n) (also peaks(), peaks(v), peaks(x,y), peaks(X,Y)) now returns the grid with the surface, so the standard 3-D examples run: surf(X,Y,Z), contour3(X,Y,Z), waterfall(X,Y,Z) and so on.');
}catch(err){console.error('step190 patch',err);}
})();

