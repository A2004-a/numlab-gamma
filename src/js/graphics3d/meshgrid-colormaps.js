/* ===== Step 179 (new 3D plan, step 1/20): audit fixes – N-d meshgrid/ndgrid, real colormap matrices (jet/hot/hsv/… n-by-3), full-resolution colormap(M), f.color_map, [az,el]=view(), meshz, surfnorm ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const to3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const clamp=x=>Math.max(0,Math.min(1,x));
/* ---- N-d grids: [X,Y,Z]=meshgrid(x,y,z) and [X1,..,Xn]=ndgrid(x1,..,xn) as hypermatrices ---- */
function mkND(D,fn){D=D.slice();const n1=D[0],tot=D.reduce((p,x)=>p*x,1),C=tot/n1,d=new Array(tot);
  const co=new Array(D.length);
  for(let t=0;t<tot;t++){let u=t;for(let k=0;k<D.length;k++){co[k]=u%D[k];u=Math.floor(u/D[k]);}
    d[(t%n1)*C+Math.floor(t/n1)]=fn(co);}
  const o=M(n1,C,d);if(D.length>2)o.dims=D;else{o.r=D[0];o.c=D[1];}return o;}
const vecs=(a,nm,n)=>{const v=a.filter(num);if(!v.length)throw Error(nm+': usage '+(nm==='meshgrid'?'[X,Y,Z] = meshgrid(x, y, z)':'[X1,...,Xn] = ndgrid(x1,...,xn)'));
  while(v.length<n)v.push(v[0]);return v.slice(0,Math.max(n,v.length));};
const fm0=FM.meshgrid;
FM.meshgrid=(a,n)=>{const v=a.filter(num);
  if(v.length>=3||n>=3){const w=vecs(a,'meshgrid',3),x=w[0].d,y=w[1].d,z=w[2].d,D=[y.length,x.length,z.length];
    return[mkND(D,c=>x[c[1]]),mkND(D,c=>y[c[0]]),mkND(D,c=>z[c[2]])];}
  return fm0(a,n);};
const nd0=FM.ndgrid;
FM.ndgrid=(a,n)=>{const v=a.filter(num),k=Math.max(v.length,n||0);
  if(k>=3){const w=vecs(a,'ndgrid',k),D=w.map(q=>q.d.length);return w.map((q,i)=>mkND(D,c=>q.d[c[i]]));}
  return nd0(a,n);};
F.ndgrid=a=>FM.ndgrid(a,1)[0];

/* ---- colormaps ---- */
const hsv2=(h,s,v)=>{h=((h%1)+1)%1*6;const i=Math.floor(h),f=h-i,p=v*(1-s),q=v*(1-s*f),t=v*(1-s*(1-f));
  return[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];};
const hot=t=>[clamp(t/0.375),clamp((t-0.375)/0.375),clamp((t-0.75)/0.25)];
const GEN={
 jet:t=>[clamp(1.5-Math.abs(4*t-3)),clamp(1.5-Math.abs(4*t-2)),clamp(1.5-Math.abs(4*t-1))],
 hot:hot,gray:t=>[t,t,t],white:()=>[1,1,1],
 cool:t=>[t,1-t,1],spring:t=>[1,t,1-t],summer:t=>[t,0.5+t/2,0.4],autumn:t=>[1,t,0],winter:t=>[0,t,1-t/2],
 copper:t=>[clamp(1.25*t),0.7812*t,0.4975*t],
 bone:t=>{const h=hot(t);return[(7*t+h[2])/8,(7*t+h[1])/8,(7*t+h[0])/8];},
 pink:t=>{const h=hot(t);return h.map(q=>Math.sqrt((2*t+q)/3));},
 ocean:t=>[clamp(3*t-2),clamp((3*t-1)/2),clamp(t*1.0)],
};
const rows=(nm,n)=>{const g=GEN[nm],o=[];for(let k=0;k<n;k++){const t=n>1?k/(n-1):0;g(t).forEach(q=>o.push(clamp(q)));}return o;};
const hsvRows=n=>{const o=[];for(let k=0;k<n;k++)hsv2(k/n,1,1).forEach(q=>o.push(q));return o;};
const rainbowRows=n=>{const o=[];for(let k=0;k<n;k++){hsv2((n>1?k/(n-1):0)*0.8333,1,1).forEach(q=>o.push(q));}return o;};
const cnt=(a,nm)=>{if(!a.length)return 32;const v=a[0];if(!num(v)||v.d.length!==1||!(v.d[0]>=1&&v.d[0]<=1e6)||Math.floor(v.d[0])!==v.d[0])throw Error(nm+': the number of colours must be a positive integer.');return v.d[0];};
Object.keys(GEN).forEach(k=>{F[k+'colormap']=a=>{const n=cnt(a,k+'colormap');return M(n,3,rows(k,n));};});
F.hsvcolormap=a=>{const n=cnt(a,'hsvcolormap');return M(n,3,hsvRows(n));};
F.rainbowcolormap=a=>{const n=cnt(a,'rainbowcolormap');return M(n,3,rainbowRows(n));};
/* full-resolution custom colormap */
const setCustom=(v,nm)=>{
  if(!num(v)||v.c!==3||v.r<1)throw Error(nm+': a colormap must be an N-by-3 matrix of RGB values.');
  const mx=NLMXMAX(v.d),mn=NLMXMIN(v.d);
  if(mn<0||mx>255||v.d.some(q=>!isFinite(q)))throw Error(nm+': RGB values must be between 0 and 1.');
  const k=mx>1?1:255,rs=[];for(let i=0;i<v.r;i++)rs.push([0,1,2].map(j=>Math.round(v.d[i*3+j]*k)));
  if(rs.length===1)rs.push(rs[0].slice());
  CMAPS.custom=rs;setCmap('custom');};
cmap=function(t){const C=CMAPS[cmapName]||CMAPS.viridis,n=C.length-1;t=Math.max(0,Math.min(1,isFinite(t)?t:0))*n;
  const i=Math.min(n-1,Math.floor(t)),f=t-i,A=C[i],B=C[i+1];return'rgb('+A.map((c,k)=>Math.round(c+(B[k]-c)*f)).join(',')+')';};
F.colormap=a=>{if(!a.length)return STR(cmapName);const v=a[0];
  if(isStr(v)){setCmap(v.str);return null;}
  setCustom(v,'colormap');return null;};
window.NLCM={
 get:()=>{const C=CMAPS[cmapName]||CMAPS.viridis;
  if(cmapName==='custom')return M(C.length,3,[].concat(...C.map(r=>r.map(q=>q/255))));
  const n=32,o=[];for(let k=0;k<n;k++){const t=k/(n-1)*(C.length-1),i=Math.min(C.length-2,Math.floor(t)),f=t-i;
    for(let j=0;j<3;j++)o.push((C[i][j]+(C[i+1][j]-C[i][j])*f)/255);}return M(n,3,o);},
 set:v=>{if(isStr(v))setCmap(v.str);else setCustom(v,'color_map');}};

/* ---- [az,el] = view() ---- */
FM.view=(a,n)=>{if(a.length)F.view(a);const ax=to3(AX());return[S(ax.az==null?-37.5:ax.az),S(ax.el==null?30:ax.el)];};

/* ---- meshz: mesh with a curtain down to the minimum z ---- */
const mat2=(v,nm)=>{if(!num(v)||v.r<2||v.c<2)throw Error(nm+': Z must be a real matrix of at least 2-by-2.');return v;};
const grid3=(a,nm)=>{const n=a.filter(num);let X,Y,Z;
  if(n.length===1){Z=mat2(n[0],nm);X=[];Y=[];for(let i=0;i<Z.r;i++)for(let j=0;j<Z.c;j++){X.push(j+1);Y.push(i+1);}}
  else if(n.length>=3){Z=mat2(n[2],nm);const x=n[0],y=n[1];
    if(x.d.length===Z.r*Z.c&&y.d.length===Z.r*Z.c){X=x.d.slice();Y=y.d.slice();}
    else if(x.d.length===Z.c&&y.d.length===Z.r){X=[];Y=[];for(let i=0;i<Z.r;i++)for(let j=0;j<Z.c;j++){X.push(x.d[j]);Y.push(y.d[i]);}}
    else throw Error(nm+': X and Y must be vectors matching the columns/rows of Z, or matrices the size of Z.');}
  else throw Error(nm+': usage '+nm+'(Z) or '+nm+'(X, Y, Z)');
  return{X:X,Y:Y,Z:Z.d.slice(),r:Z.r,c:Z.c};};
F.meshz=a=>{const g=grid3(a,'meshz'),R=g.r+2,C=g.c+2,zm=NLMXMIN(g.Z.filter(isFinite));
  const pad=(A,isZ)=>{const o=new Array(R*C);for(let i=0;i<R;i++)for(let j=0;j<C;j++){
    const ii=Math.max(0,Math.min(g.r-1,i-1)),jj=Math.max(0,Math.min(g.c-1,j-1));
    o[i*C+j]=(isZ&&(i===0||j===0||i===R-1||j===C-1))?zm:A[ii*g.c+jj];}return o;};
  return F.mesh([M(R,C,pad(g.X)),M(R,C,pad(g.Y)),M(R,C,pad(g.Z,true))]);};

/* ---- surfnorm: unit surface normals ---- */
function normals(g){const r=g.r,c=g.c,Nx=new Array(r*c),Ny=new Array(r*c),Nz=new Array(r*c);
  const at=(A,i,j)=>A[Math.max(0,Math.min(r-1,i))*c+Math.max(0,Math.min(c-1,j))];
  for(let i=0;i<r;i++)for(let j=0;j<c;j++){
    const xu=at(g.X,i,j+1)-at(g.X,i,j-1),yu=at(g.Y,i,j+1)-at(g.Y,i,j-1),zu=at(g.Z,i,j+1)-at(g.Z,i,j-1);
    const xv=at(g.X,i+1,j)-at(g.X,i-1,j),yv=at(g.Y,i+1,j)-at(g.Y,i-1,j),zv=at(g.Z,i+1,j)-at(g.Z,i-1,j);
    let nx=yu*zv-zu*yv,ny=zu*xv-xu*zv,nz=xu*yv-yu*xv;const h=Math.hypot(nx,ny,nz)||1;
    if(nz<0){nx=-nx;ny=-ny;nz=-nz;}
    Nx[i*c+j]=nx/h;Ny[i*c+j]=ny/h;Nz[i*c+j]=nz/h;}
  return[Nx,Ny,Nz];}
FM.surfnorm=(a,n)=>{const g=grid3(a,'surfnorm'),N=normals(g);
  if(n>=1)return N.map(A=>M(g.r,g.c,A));
  F.clf([]);F.surf([M(g.r,g.c,g.X),M(g.r,g.c,g.Y),M(g.r,g.c,g.Z)]);
  const sp=Math.max(NLMXMAX(g.X)-NLMXMIN(g.X),NLMXMAX(g.Y)-NLMXMIN(g.Y))/Math.max(g.r,g.c)||1;
  F.quiver3([M(g.r,g.c,g.X),M(g.r,g.c,g.Y),M(g.r,g.c,g.Z),M(g.r,g.c,N[0].map(q=>q*sp)),M(g.r,g.c,N[1].map(q=>q*sp)),M(g.r,g.c,N[2].map(q=>q*sp))]);
  return[];};
F.surfnorm=a=>{FM.surfnorm(a,0);return null;};

if(window.nlTest){[
 ['[x,y,z]=meshgrid(1:3,1:2,1:4); disp(size(x)); disp(y(2,1,3)); disp(x(1,3,1)); disp(z(1,1,4))','2.   3.   4.'],
 ['[x,y,z]=meshgrid(1:3,1:2,1:4); disp(y(2,1,3))','2'],
 ['[x,y,z]=ndgrid(1:2,1:3,1:4); disp(size(z)); disp(z(2,3,4))','4'],
 ['[x,y,z]=ndgrid(1:2,1:3,1:4); disp(y(1,3,1))','3'],
 ['[X,Y]=meshgrid(1:3,1:2); disp(size(X))','2.   3.'],
 ['a=jetcolormap(8); disp(size(a))','8.   3.'],
 ['a=hotcolormap(4); disp(a(4,:))','1.'],
 ['a=graycolormap(5); disp(a(3,1))','0.5'],
 ['a=hsvcolormap(6); disp(a(1,:))','1.'],
 ['disp(size(coolcolormap(),1))','32.'],
 ['try, jetcolormap(0); catch, disp(lasterror()); end','positive integer'],
 ['c=[0 0 0;1 0 0;0 0 1]; clf(); surf(peaks(10)); colormap(c); f=gcf(); disp(size(f.color_map))','3.   3.'],
 ['f=gcf(); f.color_map=hotcolormap(16); disp(size(f.color_map)); disp(f.color_map(16,3))','1.'],
 ['try, colormap([1 2;3 4]); catch, disp(lasterror()); end','N-by-3'],
 ['try, colormap([0 0 0;2 0 0;0 0 -1]); catch, disp(lasterror()); end','between 0 and 1'],
 ['clf(); surf(peaks(10)); view(35,40); [az,el]=view(); disp(az); disp(el)','40'],
 ['clf(); meshz(peaks(10)); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['[X,Y]=meshgrid(-1:0.5:1); clf(); surfnorm(X,Y,X.^2+Y.^2); a=gca(); disp(size(a.children,1)>=1)','T'],
 ['[X,Y]=meshgrid(-1:1); [a,b,c]=surfnorm(X,Y,X.*0+1); disp(c(2,2))','1.'],
 ['[X,Y]=meshgrid(-1:0.5:1); [a,b,c]=surfnorm(X,Y,X+Y); disp(round(100*c(3,3)))','58'],
].forEach(r=>nlTest('3d-step179',r[0],r[1]));}
addHelp(`cat:3D graphics
meshgrid (3D)|[X,Y,Z] = meshgrid(x, y, z)|Three-dimensional grids as hypermatrices of size [length(y) length(x) length(z)].|[x,y,z]=meshgrid(1:3,1:2,1:4); size(x)
ndgrid (N-d)|[X1,X2,X3] = ndgrid(x1, x2, x3)|N-dimensional grids; Xk varies along dimension k.|[x,y,z]=ndgrid(1:2,1:3,1:4); size(z)
jetcolormap|cmap = jetcolormap(n)|Returns an n-by-3 RGB matrix (default 32). Same for hot, gray, hsv, cool, spring, summer, autumn, winter, bone, copper, pink, ocean, rainbow, white. Use colormap(cmap) or f.color_map = cmap to apply it.|clf(); surf(peaks(30)); colormap(hotcolormap(64))
colormap (matrix)|colormap(cmap)|Applies any N-by-3 colormap at full resolution (values 0-1). colormap("name") still selects a named map.|colormap(jetcolormap(16))
color_map|f = gcf(); f.color_map|Get or set the colormap of the figure as an N-by-3 matrix.|f=gcf(); f.color_map = coppercolormap(32)
view|[az, el] = view()|With output arguments, view returns the current azimuth and elevation.|clf(); surf(peaks(20)); [az,el]=view()
meshz|meshz(X, Y, Z)|Mesh with a curtain that drops to the minimum of Z.|clf(); meshz(peaks(15))
surfnorm|[Nx,Ny,Nz] = surfnorm(X,Y,Z)|Unit surface normals; without output arguments the surface and its normals are drawn.|[X,Y]=meshgrid(-2:0.5:2); surfnorm(X,Y,X.^2+Y.^2)`);
addDemo('demo_step179_colormaps.sce',`// Step 179: colormap matrices, 3D grids, meshz, surfnorm
clf();
[X,Y] = meshgrid(-3:0.25:3);
Z = peaks(X,Y);
subplot(2,2,1); surf(X,Y,Z); colormap(jetcolormap(64)); title("jet");
subplot(2,2,2); surf(X,Y,Z); colormap(hotcolormap(64)); title("hot");
subplot(2,2,3); meshz(X,Y,Z); title("meshz");
subplot(2,2,4); surf(X,Y,Z); colormap(hsvcolormap(64)); title("hsv");
[x,y,z] = meshgrid(1:3,1:2,1:4);
disp(size(x))
`);
addNews('Step 179 – 3D plan 1/20: audit & foundations','Audit of the 3D code found and fixed: [X,Y,Z]=meshgrid(x,y,z) and N-output ndgrid now work (hypermatrices); jetcolormap/hotcolormap/graycolormap/hsv/cool/spring/summer/autumn/winter/bone/copper/pink/ocean/rainbow/white return real n-by-3 matrices; colormap(M) keeps every row; f.color_map gets and sets the figure colormap; [az,el]=view(); new meshz and surfnorm. Two built-in tests were wrong or failing and are corrected. See demo_step179_colormaps.sce.');
}catch(err){console.error('step179 patch',err);}
})();


