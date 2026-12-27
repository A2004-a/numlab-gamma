/* ===== Step 171 (plan step 4/20, 3D round): facet surfaces – genfac3d, nf3d, fac3d, plot3d(xx,yy,zz) with 4xN polygons, plot3d2, plot3d3 ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
const col=(m,k)=>{const o=[];for(let i=0;i<m.r;i++)o.push(m.d[i*m.c+k]);return o;};
/* facets: xx,yy,zz are nv-by-nf matrices, one polygon per column */
function addFac(nm,xx,yy,zz,cvec,mode){
  if(![xx,yy,zz].every(num))throw Error(nm+': xx, yy and zz must be real matrices.');
  if(xx.r!==yy.r||xx.r!==zz.r||xx.c!==yy.c||xx.c!==zz.c)throw Error(nm+': xx, yy and zz must have the same size (one polygon per column).');
  if(xx.r<3)throw Error(nm+': each facet needs at least 3 vertices (rows).');
  const nv=xx.r,nf=xx.c,X=[],Y=[],Z=[],f=[];
  for(let k=0;k<nf;k++){const ix=[];for(let i=0;i<nv;i++){ix.push(X.length);X.push(xx.d[i*nf+k]);Y.push(yy.d[i*nf+k]);Z.push(zz.d[i*nf+k]);}f.push(ix);}
  const ax=ensure3(AX()),g={t:'fac',X:X,Y:Y,Z:Z,f:f,mode:mode||'surf',sci:nm};
  if(cvec){if(!num(cvec)||cvec.d.length!==nf)throw Error(nm+': the colour vector must have one value per facet ('+nf+').');
    const lo=NLMXMIN(cvec.d),hi=NLMXMAX(cvec.d),sp=(hi-lo)||1;g.cols=cvec.d.map(v=>cmap((v-lo)/sp));}
  ax.sc3.push(g);const fz=Z.filter(isFinite);if(fz.length&&!ax.crange)ax.crange=[NLMXMIN(fz),NLMXMAX(fz)];
  if(ax.az==null){ax.az=35+90;ax.el=90-45;}
  Hooks.fig();return null;}
/* [xx,yy,zz] = genfac3d(x,y,Z): Z is size(x,"*")-by-size(y,"*") */
const genfac=(a,nm)=>{if(a.length<3||!num(a[0])||!num(a[1])||!num(a[2]))throw Error(nm+': usage ['+'xx,yy,zz] = '+nm+'(x, y, Z)');
  const x=a[0].d,y=a[1].d,Z=a[2];
  if(Z.r!==x.length||Z.c!==y.length)throw Error(nm+': Z must be size(x,"*")-by-size(y,"*") ('+x.length+'x'+y.length+'), it is '+Z.r+'x'+Z.c+'.');
  const nf=(x.length-1)*(y.length-1),xx=new Array(4*nf),yy=new Array(4*nf),zz=new Array(4*nf);let k=0;
  for(let j=0;j<y.length-1;j++)for(let i=0;i<x.length-1;i++){
    const v=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];v.forEach((q,r)=>{xx[r*nf+k]=x[q[0]];yy[r*nf+k]=y[q[1]];zz[r*nf+k]=Z.d[q[0]*Z.c+q[1]];});k++;}
  return[M(4,nf,xx),M(4,nf,yy),M(4,nf,zz)];};
FM.genfac3d=a=>genfac(a,'genfac3d');F.genfac3d=a=>genfac(a,'genfac3d')[0];
/* [xx,yy,zz] = nf3d(X,Y,Z): X,Y,Z are same-size grids (nx-by-ny) */
const nf=a=>{if(a.length<3||!a.slice(0,3).every(num))throw Error('nf3d: usage [xx,yy,zz] = nf3d(X, Y, Z)');
  const [X,Y,Z]=a;if(X.r!==Y.r||X.r!==Z.r||X.c!==Y.c||X.c!==Z.c)throw Error('nf3d: X, Y and Z must have the same size.');
  if(X.r<2||X.c<2)throw Error('nf3d: at least a 2x2 grid is needed.');
  const nfc=(X.r-1)*(X.c-1),o=[new Array(4*nfc),new Array(4*nfc),new Array(4*nfc)];let k=0;
  for(let j=0;j<X.c-1;j++)for(let i=0;i<X.r-1;i++){[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].forEach((q,r)=>{const s=q[0]*X.c+q[1];o[0][r*nfc+k]=X.d[s];o[1][r*nfc+k]=Y.d[s];o[2][r*nfc+k]=Z.d[s];});k++;}
  return o.map(d=>M(4,nfc,d));};
FM.nf3d=nf;F.nf3d=a=>nf(a)[0];
F.fac3d=a=>addFac('fac3d',a[0],a[1],a[2],a[3]);
F.fac3d_mesh=a=>addFac('fac3d_mesh',a[0],a[1],a[2],null,'mesh');
/* heuristic: xx,yy,zz are facet matrices when each column is a small polygon (few rows, compact in x and y) */
const looksFacets=(x,y,z)=>{if(![x,y,z].every(num)||x.r<3||x.r>12||x.c<2||x.r!==y.r||x.r!==z.r||x.c!==y.c||x.c!==z.c||x.r>=x.c)return false;
  const ext=(m,k)=>{const c=col(m,k);return NLMXMAX(c)-NLMXMIN(c);},all=m=>NLMXMAX(m.d)-NLMXMIN(m.d);
  const ax_=all(x),ay_=all(y);if(!(ax_>0)&&!(ay_>0))return false;
  const k=Math.floor(x.c/2);return(!(ax_>0)||ext(x,k)<=0.6*ax_)&&(!(ay_>0)||ext(y,k)<=0.6*ay_)&&(!(ax_>0)||ext(x,0)<=0.6*ax_)&&(!(ay_>0)||ext(y,0)<=0.6*ay_);};
const lab=(ax,a)=>{if(num(a[3])&&num(a[4])){ax.az=a[3].d[0]+90;ax.el=90-a[4].d[0];}
  if(a[5]&&isStr(a[5])){const p=a[5].str.split('@');if(p[0])ax.xlabel=p[0];if(p[1])ax.ylabel=p[1];if(p[2])ax.zlabel=p[2];}};
['plot3d','plot3d1'].forEach(nm=>{const old=F[nm];
  F[nm]=a=>{if(a.length>=3&&looksFacets(a[0],a[1],a[2])){addFac(nm,a[0],a[1],a[2],null,'surf');const ax=AX();lab(ax,a);if(nm==='plot3d1'){}Hooks.fig();return null;}return old(a);};
  if(F[nm]&&typeof FNARG!=='undefined'&&FNARG.has&&FNARG.has(nm))FNARG.add(nm);});
/* plot3d2(X,Y,Z): parametric surface (X,Y,Z same-size grids); plot3d3: same as a mesh. Vectors fall back to plot3d. */
const P2=(nm,mesh)=>a=>{if(a.length<3||![a[0],a[1],a[2]].every(num))throw Error(nm+': usage '+nm+'(X, Y, Z [,theta, alpha, leg, flag, ebox])');
  const x=a[0],y=a[1],z=a[2],vec=m=>m.r===1||m.c===1;
  if(vec(x)&&vec(y)){F.plot3d(a);const ax=AX(),g=ax.sc3[ax.sc3.length-1];if(mesh&&g)g.mode='mesh';Hooks.fig();return null;}
  if(!(x.r===y.r&&x.c===y.c&&x.r===z.r&&x.c===z.c))throw Error(nm+': X, Y and Z must have the same size.');
  const ax=ensure3(AX());F.surf([x,y,z]);const g=ax.sc3[ax.sc3.length-1];g.sci=nm;if(mesh)g.mode='mesh';lab(ax,a);Hooks.fig();return null;};
F.plot3d2=P2('plot3d2',false);F.plot3d3=P2('plot3d3',true);
if(window.nlTest){[
 ['[xx,yy,zz]=genfac3d(0:2,0:3,ones(3,4)); disp(size(xx))','6'],
 ['[X,Y]=meshgrid(1:3,1:2); [a,b,c]=nf3d(X,Y,X+Y); disp(size(a)); disp(c(3,1)+100)','104'],
 ['t=0:4; [xx,yy,zz]=genfac3d(t,t,t\'*t); clf(); plot3d(xx,yy,zz); disp(size(gca().children))','1'],
 ['clf(); fac3d([0 1 1 0]\',[0 0 1 1]\',[0 0 1 1]\'); disp(1)','1'],
 ['[X,Y]=meshgrid(-1:0.25:1); clf(); plot3d(X,Y,X.^2+Y.^2); disp(size(gca().children))','1'],
 ['u=linspace(0,2*%pi,20); v=linspace(0,%pi,12); X=cos(u\')*sin(v); Y=sin(u\')*sin(v); Z=ones(20,1)*cos(v); clf(); plot3d2(X,Y,Z); plot3d3(X+3,Y,Z); disp(size(gca().children))','2'],
].forEach(r=>nlTest('3d-facets',r[0],r[1]));}
addHelp(`cat:3D graphics
genfac3d|[xx,yy,zz] = genfac3d(x, y, Z)|Splits the surface Z(x,y) into 4-vertex facets (4 rows, one facet per column). Z is size(x,"*")-by-size(y,"*").|[xx,yy,zz]=genfac3d(0:2,0:2,rand(3,3)); size(xx)
nf3d|[xx,yy,zz] = nf3d(X, Y, Z)|Same as genfac3d but X, Y, Z are same-size grids (e.g. from meshgrid or a parametric surface).|[X,Y]=meshgrid(1:4); [a,b,c]=nf3d(X,Y,X.*Y); size(a)
fac3d|fac3d(xx, yy, zz [, colors])|Draws polygons given as columns of xx, yy, zz. colors has one value per facet and is mapped through the colormap.|fac3d([0 1 0]',[0 0 1]',[0 1 1]',5)
fac3d_mesh|fac3d_mesh(xx, yy, zz)|Like fac3d but draws only the polygon edges.|fac3d_mesh([0 1 0]',[0 0 1]',[0 1 1]')
plot3d2|plot3d2(X, Y, Z [,theta, alpha, leg, flag, ebox])|Parametric surface from same-size matrices X, Y, Z (sphere, torus, ...).|u=linspace(0,2*%pi,30); v=linspace(0,%pi,20); plot3d2(cos(u')*sin(v), sin(u')*sin(v), ones(30,1)*cos(v))
plot3d3|plot3d3(X, Y, Z [,theta, alpha, leg, flag, ebox])|Like plot3d2 but drawn as a wireframe mesh.|u=linspace(0,2*%pi,30); v=linspace(0,%pi,20); plot3d3(cos(u')*sin(v), sin(u')*sin(v), ones(30,1)*cos(v))`);
addDemo('demo_step171_facets.sce',String.raw`// Step 171: facet (polygon) surfaces
clf();
t = linspace(-2,2,12);
[xx,yy,zz] = genfac3d(t, t, t'*t);
subplot(2,2,1); plot3d(xx, yy, zz); title("plot3d with facets");
subplot(2,2,2); fac3d([0 1 0.5]', [0 0 1]', [0 0 2]', 3); title("one triangle");
u = linspace(0,2*%pi,30); v = linspace(0,%pi,20);
X = cos(u')*sin(v); Y = sin(u')*sin(v); Z = ones(30,1)*cos(v);
subplot(2,2,3); plot3d2(X, Y, Z); title("plot3d2 (parametric)");
subplot(2,2,4); plot3d3(X, Y, Z); title("plot3d3 (mesh)");
`);
addNews('Step 171 – 3D round 4/20: facet surfaces','genfac3d / nf3d build 4xN polygon matrices, plot3d(xx,yy,zz) and plot3d1 draw them, fac3d draws any polygons with per-facet colours, plot3d2/plot3d3 draw parametric surfaces (solid / mesh). The depth-buffer renderer handles all of them. See demo_step171_facets.sce.');
}catch(err){console.error('step171 patch',err);}
})();

