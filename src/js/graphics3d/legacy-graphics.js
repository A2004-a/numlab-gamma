/* ===== Step 208 (3D plan VIII, step 3/20): Scilab legacy graphics – geom3d, eval3dp, champ1, fchamp, fec, xsetech ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const fnName=f=>f&&isStr(f)?f.str:(f&&f.fn&&f.name?f.name:null);
/* ---- geom3d: project 3-D points with the view of the current 3-D axes ---- */
F.geom3d=FM.geom3d=undefined;
const geo=(a,nout)=>{
  if(a.length<3||!a.slice(0,3).every(num))throw Error('geom3d: usage [x1, y1] = geom3d(x, y, z)');
  const x=a[0],y=a[1],z=a[2];if(x.d.length!==y.d.length||x.d.length!==z.d.length)throw Error('geom3d: x, y and z must have the same size.');
  const ax=AX();if(!ax.is3d||!ax.sc3||!ax.sc3.length)throw Error('geom3d: draw a 3-D plot first (plot3d, surf, plot3 ...).');
  let b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];
  const ext=(X,Y,Z)=>{for(let k=0;k<X.length;k++){if(isFinite(X[k])){b[0]=Math.min(b[0],X[k]);b[1]=Math.max(b[1],X[k]);}if(isFinite(Y[k])){b[2]=Math.min(b[2],Y[k]);b[3]=Math.max(b[3],Y[k]);}if(isFinite(Z[k])){b[4]=Math.min(b[4],Z[k]);b[5]=Math.max(b[5],Z[k]);}}};
  ax.sc3.forEach(p=>{if(p.X)ext(p.X,p.Y,p.Z);else if(p.x)ext(p.x,p.y,p.z);});
  if(ax.xl){b[0]=ax.xl[0];b[1]=ax.xl[1];}if(ax.yl){b[2]=ax.yl[0];b[3]=ax.yl[1];}if(ax.zl){b[4]=ax.zl[0];b[5]=ax.zl[1];}
  for(let i=0;i<6;i+=2)if(!isFinite(b[i])||b[i]===b[i+1]){b[i]=(isFinite(b[i])?b[i]:0)-1;b[i+1]=b[i]+2;}
  const A=(ax.az==null?-37.5:ax.az)*Math.PI/180,E=(ax.el==null?30:ax.el)*Math.PI/180,ca=Math.cos(A),sa=Math.sin(A),ce=Math.cos(E),se=Math.sin(E);
  const n=(v,i)=>(v-b[i])/(b[i+1]-b[i])*2-1,U=[],V=[];
  for(let k=0;k<x.d.length;k++){const px=n(x.d[k],0),py=n(y.d[k],2),pz=n(z.d[k],4),u=px*ca+py*sa,t=-px*sa+py*ca;U.push(u);V.push(pz*ce+t*se);}
  return[M(x.r,x.c,U),M(x.r,x.c,V)];};
FM.geom3d=(a,n)=>geo(a,n);F.geom3d=a=>geo(a,1)[0];
/* ---- eval3dp: facets of a parametric surface, [x,y,z] = f(p,q) ---- */
const ev3=a=>{
  if(a.length<3||!num(a[1])||!num(a[2]))throw Error('eval3dp: usage [xx, yy, zz] = eval3dp(fun, p1, p2)  with  [x,y,z] = fun(p, q)');
  const nm=fnName(a[0]);if(!nm||!funcs.has(nm))throw Error('eval3dp: fun must be the name of a function with three outputs, [x,y,z] = fun(p, q).');
  const p=a[1].d,q=a[2].d;if(p.length<2||q.length<2)throw Error('eval3dp: p1 and p2 need at least 2 values each.');
  const P=[];for(let i=0;i<p.length;i++){const row=[];for(let j=0;j<q.length;j++){const r=callUser(nm,[S(p[i]),S(q[j])],3);
    if(!r||r.length<3||r.some(m=>!num(m)||m.d.length!==1))throw Error('eval3dp: fun must return three numbers [x,y,z].');row.push([r[0].d[0],r[1].d[0],r[2].d[0]]);}P.push(row);}
  const nf=(p.length-1)*(q.length-1),XX=new Array(4*nf),YY=new Array(4*nf),ZZ=new Array(4*nf);let f=0;
  for(let i=0;i<p.length-1;i++)for(let j=0;j<q.length-1;j++){[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].forEach((ij,r)=>{const v=P[ij[0]][ij[1]];XX[r*nf+f]=v[0];YY[r*nf+f]=v[1];ZZ[r*nf+f]=v[2];});f++;}
  return[M(4,nf,XX),M(4,nf,YY),M(4,nf,ZZ)];};
FM.eval3dp=(a,n)=>ev3(a);F.eval3dp=a=>ev3(a)[0];
/* ---- champ1 (arrows coloured by length) and fchamp (arrows of a function f(t,[x;y])) ---- */
const quiv=(xs,ys,us,vs,st,extra)=>{const k=xs.length,args=[M(1,k,xs),M(1,k,ys),M(1,k,us),M(1,k,vs)];if(extra!==undefined)args.push(S(extra));if(st)args.push(STR(st));F.quiver(args);};
const field=(a,who)=>{
  if(a.length<4||!a.slice(0,4).every(num))throw Error(who+': usage '+who+'(x, y, fx, fy [, arfact])');
  const x=a[0].d,y=a[1].d,fx=a[2],fy=a[3];
  if(fx.r!==x.length||fx.c!==y.length||fy.r!==x.length||fy.c!==y.length)throw Error(who+': fx and fy must be '+x.length+'-by-'+y.length+' (length(x) by length(y)).');
  const xs=[],ys=[],us=[],vs=[];for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++){xs.push(x[i]);ys.push(y[j]);us.push(fx.d[i*fx.c+j]);vs.push(fy.d[i*fy.c+j]);}
  return{xs:xs,ys:ys,us:us,vs:vs,sc:a[4]&&num(a[4])?a[4].d[0]:undefined};};
F.champ1=a=>{const o=field(a,'champ1'),len=o.us.map((u,i)=>Math.hypot(u,o.vs[i])),mx=Math.max(...len.filter(isFinite),1e-300),cols=['b','c','g','y','m','r'],bins=cols.map(()=>[]);
  len.forEach((l,i)=>{if(isFinite(l))bins[Math.min(cols.length-1,Math.floor(l/mx*cols.length))].push(i);});
  bins.forEach((ix,c)=>{if(ix.length)quiv(ix.map(i=>o.xs[i]),ix.map(i=>o.ys[i]),ix.map(i=>o.us[i]),ix.map(i=>o.vs[i]),cols[c],o.sc);});return null;};
F.fchamp=a=>{
  if(a.length<4||!num(a[1])||!num(a[2])||!num(a[3]))throw Error('fchamp: usage fchamp(f, t, xr, yr [, arfact])  with  f(t, [x; y]) returning [fx; fy]');
  const t=a[1].d[0],xr=a[2].d,yr=a[3].d,xs=[],ys=[],us=[],vs=[];
  xr.forEach(x=>yr.forEach(y=>{const r=callFn(a[0],[S(t),M(2,1,[x,y])]);if(!num(r)||r.d.length!==2)throw Error('fchamp: f(t, [x; y]) must return a 2-element vector.');xs.push(x);ys.push(y);us.push(r.d[0]);vs.push(r.d[1]);}));
  quiv(xs,ys,us,vs,null,a[4]&&num(a[4])?a[4].d[0]:undefined);return null;};
if(typeof FNARG!=='undefined'){FNARG.add('fchamp');FNARG.add('eval3dp');}
/* ---- fec: pseudo-colour plot of a function given at the nodes of a triangle mesh ---- */
F.fec=a=>{
  if(a.length<4||!a.slice(0,4).every(num))throw Error('fec: usage fec(x, y, triangles, func)  - triangles is nt-by-3 or Scilab\'s nt-by-5 [n i j k flag]');
  const x=a[0],y=a[1],T=a[2],f=a[3];if(x.d.length!==y.d.length||f.d.length!==x.d.length)throw Error('fec: x, y and func must have one value per node.');
  if(T.c!==3&&T.c!==5)throw Error('fec: triangles must have 3 or 5 columns.');
  const o=T.c===5?1:0,Td=[];for(let i=0;i<T.r;i++)for(let k=0;k<3;k++){const q=T.d[i*T.c+o+k];if(!(q>=1&&q<=x.d.length&&Math.floor(q)===q))throw Error('fec: a triangle refers to node '+q+', but there are only '+x.d.length+' nodes.');Td.push(q);}
  const n=x.d.length;F.clf&&0;
  F.trisurf([M(T.r,3,Td),M(n,1,x.d),M(n,1,y.d),M(n,1,new Array(n).fill(0)),M(n,1,f.d)]);F.view([S(2)]);F.colorbar([]);return null;};
/* ---- xsetech: Scilab sub-window rectangles that tile the window as a regular grid ---- */
F.xsetech=a=>{
  if(!a.length||!num(a[0])||a[0].d.length!==4)throw Error('xsetech: usage xsetech([x, y, w, h]) with fractions of the window, for example xsetech([0, 0, 1, 0.5]) for the upper half.');
  const [x,y,w,h]=a[0].d;if(!(w>0&&h>0&&x>=0&&y>=0&&x+w<=1+1e-9&&y+h<=1+1e-9))throw Error('xsetech: the rectangle must lie inside [0,1] x [0,1].');
  const n=Math.round(1/w),m=Math.round(1/h),c=Math.round(x/w),r=Math.round(y/h);
  if(Math.abs(n*w-1)>1e-6||Math.abs(m*h-1)>1e-6||Math.abs(c*w-x)>1e-6||Math.abs(r*h-y)>1e-6)throw Error('xsetech: only rectangles that tile the window in a regular grid are supported (for example [0,0,1,0.5], [0.5,0,0.5,0.5]).');
  F.subplot([S(m),S(n),S(r*n+c+1)]);return null;};
['geom3d','eval3dp','champ1','fchamp','fec','xsetech'].forEach(n=>{if(window.__cmdSyntax)window.__cmdSyntax.add(n);});
if(window.nlTest){[
 ['clf(); [X,Y]=meshgrid(1:3); surf(X,Y,X.*Y); [u,v]=geom3d(2,2,5); disp(abs(u)+abs(v)<1e-9)','T'],
 ['clf(); [X,Y]=meshgrid(1:3); surf(X,Y,X.*Y); [u,v]=geom3d([1 3],[1 3],[1 9]); disp(size(u))','2.'],
 ['clf(); try, geom3d(1,2,3); catch, disp(lasterror()); end','draw a 3-D plot'],
 ['function [x,y,z]=sph208(a,t)\n x=cos(a)*cos(t); y=cos(a)*sin(t); z=sin(a);\nendfunction\n[xx,yy,zz]=eval3dp(sph208,linspace(-1,1,5),linspace(0,6,4)); disp(size(xx)); disp(max(abs(zz(:)))<=sin(1)+1e-12)','T'],
 ['function [x,y,z]=sph208(a,t)\n x=cos(a)*cos(t); y=cos(a)*sin(t); z=sin(a);\nendfunction\n[xx,yy,zz]=eval3dp(sph208,linspace(-1,1,5),linspace(0,6,4)); clf(); plot3d(xx,yy,zz); disp(5)','5'],
 ['try, eval3dp(1,1:3,1:3); catch, disp(lasterror()); end','three outputs'],
 ['clf(); [x,y]=meshgrid(-1:1); champ1(-1:1,-1:1,x\',y\'); disp(7)','7'],
 ['deff(\"u=f208(t,xy)\",\"u=[xy(2);-xy(1)]\"); clf(); fchamp(f208,0,-1:1,-1:1); disp(8)','8'],
 ['clf(); fec([0 1 0 1],[0 0 1 1],[1 2 3;2 4 3],[0 1 1 2]); disp(9)','9'],
 ['clf(); fec([0 1 0 1],[0 0 1 1],[1 1 2 3 0;2 2 4 3 0],[0 1 1 2]); disp(10)','10'],
 ['try, fec([0 1 0],[0 0 1],[1 2 9],[0 1 2]); catch, disp(lasterror()); end','node 9'],
 ['clf(); xsetech([0,0,1,0.5]); plot(1:3); xsetech([0,0.5,1,0.5]); plot(3:-1:1); disp(11)','11'],
 ['try, xsetech([0.8,0,0.3,0.5]); catch, disp(lasterror()); end','inside'],
 ['try, champ1(1:2,1:2,ones(3,3),ones(3,3)); catch, disp(lasterror()); end','by'],
 ].forEach(r=>nlTest('3d-legacy',r[0],r[1]));}
addHelp(`cat:3D graphics
geom3d|[x1, y1] = geom3d(x, y, z)|Projects 3-D points into the plane of the current 3-D plot (view plane coordinates of the normalised cube, using the current view angles).|clf(); [X,Y]=meshgrid(1:3); surf(X,Y,X.*Y); [u,v]=geom3d(2,2,5)
eval3dp|[xx, yy, zz] = eval3dp(fun, p1, p2)|Facets (4 rows, one polygon per column) of the parametric surface [x,y,z] = fun(p,q) on the grid p1 by p2; draw them with plot3d(xx,yy,zz).|function [x,y,z]=sph(a,t), x=cos(a)*cos(t); y=cos(a)*sin(t); z=sin(a); endfunction; [xx,yy,zz]=eval3dp(sph,linspace(-%pi/2,%pi/2,20),linspace(0,2*%pi,30)); clf(); plot3d(xx,yy,zz)
champ1|champ1(x, y, fx, fy [, arfact])|Vector field like champ, with arrows coloured by length (blue short, red long). fx and fy are length(x)-by-length(y).|[x,y]=meshgrid(-2:2); clf(); champ1(-2:2,-2:2,y',-x')
fchamp|fchamp(f, t, xr, yr [, arfact])|Vector field of f(t,[x;y]) on the grid xr by yr.|deff("u=f(t,xy)","u=[xy(2);-xy(1)]"); clf(); fchamp(f,0,-2:2,-2:2)
fec|fec(x, y, triangles, func)|Pseudo-colour plot of func given at the nodes (x,y) of a triangle mesh; triangles is nt-by-3, or Scilab's nt-by-5 [n i j k flag]. Drawn in top view with a colour bar.|clf(); fec([0 1 0 1],[0 0 1 1],[1 2 3;2 4 3],[0 1 1 2])
xsetech|xsetech([x, y, w, h])|Selects a sub-window given as fractions of the window (y counted from the top). Rectangles must tile the window in a regular grid, e.g. [0,0,1,0.5]; this is subplot underneath.|clf(); xsetech([0,0,1,0.5]); plot(1:3); xsetech([0,0.5,1,0.5]); plot(3:-1:1)
`);
addDemo('demo_step208_legacy3d.sce',String.raw`// Step 208: Scilab-style parametric facets, vector fields and fec
function [x,y,z]=torus208(a,t)
  x=(2+0.7*cos(a))*cos(t); y=(2+0.7*cos(a))*sin(t); z=0.7*sin(a);
endfunction
[xx,yy,zz] = eval3dp(torus208, linspace(0,2*%pi,24), linspace(0,2*%pi,40));
clf(); xsetech([0,0,0.5,1]); plot3d(xx,yy,zz); title("eval3dp torus");
xsetech([0.5,0,0.5,1]);
[x,y] = meshgrid(-2:0.5:2); champ1(-2:0.5:2,-2:0.5:2,y',-x'); title("champ1");
`);
addNews('Step 208 – 3D round IX 3/20: Scilab legacy graphics','New geom3d, eval3dp (parametric facets for plot3d), champ1 (coloured vector field), fchamp, fec (pseudo-colour on triangle meshes) and xsetech (grid sub-windows). See demo_step208_legacy3d.sce.');
}catch(err){console.error('step208 legacy',err);}
})();


