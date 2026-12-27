/* ===== Step 172 (plan step 5/20, 3D round): contour3d, fcontour, fcontour2d, explicit contour levels in 3D ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const isVec=m=>m.r===1||m.c===1;
const trn=m=>{const d=new Array(m.d.length);for(let i=0;i<m.r;i++)for(let j=0;j<m.c;j++)d[j*m.r+i]=m.d[i*m.c+j];return M(m.c,m.r,d);};
const lvOf=(v,lo,hi)=>{if(!v)return{n:8};if(!num(v))throw Error('contour: the level argument must be a number or a vector of levels');
  if(v.d.length===1){const n=Math.round(v.d[0]);if(!(n>=1))throw Error('contour: the number of levels must be >= 1');return{n:n};}
  return{levels:v.d.filter(l=>isFinite(l)&&l>=lo&&l<=hi).sort((a,b)=>a-b)};};
/* contour3d(x, y, z [, nz, theta, alpha, leg, flag, ebox]) – level curves drawn at their own altitude */
function c3d(nm,a){
  if(a.length<3||!num(a[0])||!num(a[1])||!num(a[2]))throw Error(nm+': usage '+nm+'(x, y, z [,nz, theta, alpha, leg, flag, ebox])');
  let x=a[0],y=a[1],z=a[2];
  if(isVec(x)&&isVec(y)){
    if(z.r===x.d.length&&z.c===y.d.length)z=trn(z);
    else if(!(z.r===y.d.length&&z.c===x.d.length))throw Error(nm+': incompatible sizes – z must be size(x,"*")-by-size(y,"*") ('+x.d.length+'x'+y.d.length+'), it is '+z.r+'x'+z.c+'.');
  }else if(!(x.r===y.r&&x.c===y.c&&x.r===z.r&&x.c===z.c))throw Error(nm+': x, y and z must have the same size when x and y are matrices.');
  if(z.r<2||z.c<2)throw Error(nm+': z must be at least 2x2.');
  const fin=z.d.filter(isFinite);if(!fin.length)throw Error(nm+': z has no finite values.');
  const lo=NLMXMIN(fin),hi=NLMXMAX(fin),lv=lvOf(num(a[3])?a[3]:null,lo,hi);
  F.contour3([x,y,z]);
  const ax=AX(),g=ax.sc3[ax.sc3.length-1];g.sci=nm;
  if(lv.levels){if(!lv.levels.length)throw Error(nm+': none of the requested levels lies inside the data range ['+lo+', '+hi+'].');g.levels=lv.levels;}else g.n=lv.n;
  if(num(a[4])&&num(a[5])){ax.az=a[4].d[0]+90;ax.el=90-a[5].d[0];}else if(ax.az==null){ax.az=125;ax.el=45;}
  if(a[6]&&isStr(a[6])){const p=a[6].str.split('@');if(p[0])ax.xlabel=p[0];if(p[1])ax.ylabel=p[1];if(p[2])ax.zlabel=p[2];}
  Hooks.fig();return null;}
F.contour3d=a=>c3d('contour3d',a);
/* fcontour(xr, yr, f, nz ...) and fcontour2d(xr, yr, f, nz): f(x,y) evaluated point by point */
function evalGrid(nm,a){
  let fi=a.findIndex(v=>v&&(v.fn||v.ct||isStr(v)));if(fi<0)fi=2;
  const f=a[fi],rest=a.filter((_,i)=>i!==fi);
  if(rest.length<2||!num(rest[0])||!num(rest[1]))throw Error(nm+': usage '+nm+'(xr, yr, f [,nz])');
  const x=rest[0],y=rest[1],nx=x.d.length,ny=y.d.length,d=new Array(nx*ny);
  if(nx<2||ny<2)throw Error(nm+': xr and yr need at least 2 points each.');
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const r=callFn(f,[S(x.d[i]),S(y.d[j])]);if(!r||!r.d||!r.d.length)throw Error(nm+': the function must return a number.');d[i*ny+j]=r.d[0];}
  return{x:x,y:y,z:M(nx,ny,d),rest:rest.slice(2)};}
F.fcontour=a=>{const g=evalGrid('fcontour',a);return c3d('fcontour',[g.x,g.y,g.z].concat(g.rest));};
F.fcontour2d=a=>{const g=evalGrid('fcontour2d',a);const lv=g.rest[0];
  F.contour([g.x,g.y,trn(g.z)].concat(lv&&num(lv)?[lv]:[]));return null;};
if(typeof FNARG!=='undefined')['fcontour','fcontour2d'].forEach(n=>FNARG.add(n));
/* contour3 (MATLAB name) also accepts a vector of levels */
const oc3=F.contour3;F.contour3=a=>{const r=oc3(a);const n=a.filter(v=>v&&!isStr(v)&&!v.fn&&!v.ct);
  if(n.length>3&&n[3].d.length>1){const ax=AX(),g=ax.sc3[ax.sc3.length-1];if(g&&g.t==='c3'){const f=g.Z.filter(isFinite),lo=NLMXMIN(f),hi=NLMXMAX(f);g.levels=n[3].d.filter(l=>l>=lo&&l<=hi);}}return r;};
if(window.nlTest){[
 ['t=linspace(-2,2,21); clf(); contour3d(t,t,t\'*t,6); disp(size(gca().children)); disp(gca().children(1).type)','Contour3d'],
 ['t=linspace(-2,2,21); clf(); contour3d(t,t,t\'*t,[0.5 1 2]); disp(1)','1'],
 ['t=linspace(-2,2,11); try, contour3d(t,t,ones(5,5)); catch, disp(lasterror()); end','incompatible'],
 ['deff("z=f(x,y)","z=x^2-y^2"); clf(); fcontour(-2:0.2:2,-2:0.2:2,f,5); disp(2)','2'],
 ['deff("z=f(x,y)","z=x*y"); clf(); fcontour2d(-2:0.2:2,-2:0.2:2,f,5); disp(3)','3'],
].forEach(r=>nlTest('3d-contour',r[0],r[1]));}
addHelp(`cat:3D graphics
contour3d|contour3d(x, y, z [,nz, theta, alpha, leg, flag, ebox])|Level curves of z drawn in 3D, each at its own height. nz is a number of levels or a vector of levels. z is size(x,"*")-by-size(y,"*").|t=linspace(-2,2,41); clf(); contour3d(t,t,t'*t,10)
fcontour|fcontour(xr, yr, f, nz [,theta, alpha, leg, flag, ebox])|3D level curves of z=f(x,y); f is called point by point.|deff("z=f(x,y)","z=sin(x)*cos(y)"); clf(); fcontour(-3:0.2:3,-3:0.2:3,f,8)
fcontour2d|fcontour2d(xr, yr, f, nz)|Flat level curves of z=f(x,y).|deff("z=f(x,y)","z=x*y"); clf(); fcontour2d(-2:0.1:2,-2:0.1:2,f,[-2 -1 1 2])
contour3|contour3(X, Y, Z [, n or levels])|Level curves in 3D; a vector as 4th argument selects exact levels.|[X,Y]=meshgrid(-2:0.2:2); clf(); contour3(X,Y,X.^2+Y.^2,[0.5 1 2 3])`);
addDemo('demo_step172_contour3d.sce',String.raw`// Step 172: contour3d, fcontour, fcontour2d
clf();
t = linspace(-3,3,41);
z = sin(t)'*cos(t);
subplot(2,2,1); contour3d(t, t, z, 10); title("contour3d, 10 levels");
subplot(2,2,2); contour3d(t, t, z, [-0.5 0 0.5 0.9]); title("chosen levels");
deff("v=f(x,y)","v=exp(-(x^2+y^2))*cos(2*x)");
subplot(2,2,3); fcontour(-2:0.1:2, -2:0.1:2, f, 8); title("fcontour");
subplot(2,2,4); fcontour2d(-2:0.05:2, -2:0.05:2, f, 12); title("fcontour2d");
`);
addNews('Step 172 – 3D round 5/20: contour3d, fcontour, fcontour2d','contour3d draws level curves at their altitude with a number of levels or an explicit level vector, fcontour/fcontour2d contour a function f(x,y), and contour3 accepts level vectors too. See demo_step172_contour3d.sce.');
}catch(err){console.error('step172 patch',err);}
})();

