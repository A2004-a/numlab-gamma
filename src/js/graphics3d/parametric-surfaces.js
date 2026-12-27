/* ===== Step 170 (plan step 3/20, 3D round): parametric surfaces – sphere, cylinder, ellipsoid, torus, eval3d ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const lin=(a,b,n)=>Array.from({length:n},(_,i)=>a+(b-a)*i/Math.max(1,n-1));
const cnt=(a,k,def)=>{const v=a[k];if(v===undefined)return def;if(!num(v)||v.d.length!==1||!(v.d[0]>=2))throw Error('n must be a number >= 2');return Math.round(v.d[0]);};
const grid=(nm,rows,cols,fx,fy,fz)=>{const X=[],Y=[],Z=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){X.push(fx(i,j));Y.push(fy(i,j));Z.push(fz(i,j));}return[M(rows,cols,X),M(rows,cols,Y),M(rows,cols,Z)];};
const GEN={
 sphere:a=>{const n=cnt(a,0,20),th=lin(0,2*Math.PI,n+1),ph=lin(-Math.PI/2,Math.PI/2,n+1);
  return grid('sphere',n+1,n+1,(i,j)=>Math.cos(ph[i])*Math.cos(th[j]),(i,j)=>Math.cos(ph[i])*Math.sin(th[j]),(i,j)=>Math.sin(ph[i]));},
 cylinder:a=>{let r=[1,1];if(a[0]!==undefined){if(!num(a[0]))throw Error('cylinder: r must be a number or a vector of radii');r=a[0].d.length===1?[a[0].d[0],a[0].d[0]]:a[0].d.slice();}
  const n=cnt(a,1,20),th=lin(0,2*Math.PI,n+1),m=r.length;
  return grid('cylinder',m,n+1,(i,j)=>r[i]*Math.cos(th[j]),(i,j)=>r[i]*Math.sin(th[j]),(i,j)=>i/(m-1));},
 ellipsoid:a=>{const v=[0,0,0,1,1,1];for(let k=0;k<6;k++)if(a[k]!==undefined){if(!num(a[k])||a[k].d.length!==1)throw Error('ellipsoid(xc, yc, zc, xr, yr, zr [,n]): numeric scalars expected');v[k]=a[k].d[0];}
  const n=cnt(a,6,20),th=lin(0,2*Math.PI,n+1),ph=lin(-Math.PI/2,Math.PI/2,n+1);
  return grid('ellipsoid',n+1,n+1,(i,j)=>v[0]+v[3]*Math.cos(ph[i])*Math.cos(th[j]),(i,j)=>v[1]+v[4]*Math.cos(ph[i])*Math.sin(th[j]),(i,j)=>v[2]+v[5]*Math.sin(ph[i]));},
 torus:a=>{const R=a[0]!==undefined?a[0].d[0]:1,r=a[1]!==undefined?a[1].d[0]:0.3,n=cnt(a,2,30),u=lin(0,2*Math.PI,n+1);
  if(!(R>0)||!(r>0))throw Error('torus(R, r [,n]): R and r must be positive');
  return grid('torus',n+1,n+1,(i,j)=>(R+r*Math.cos(u[i]))*Math.cos(u[j]),(i,j)=>(R+r*Math.cos(u[i]))*Math.sin(u[j]),(i,j)=>r*Math.sin(u[i]));}
};
Object.keys(GEN).forEach(nm=>{
  FM[nm]=(a,n)=>{const o=GEN[nm](a);if(n>=1)return o;F.surf(o);return[];};   /* [X,Y,Z] = sphere(n) returns data */
  F[nm]=a=>{const o=GEN[nm](a);F.surf(o);return null;};                       /* sphere(n) alone draws it */
});
/* eval3d(fun, x, y): z(i,j) = fun(x(i), y(j)) – Scilab convention, size(x,"*") by size(y,"*") */
F.eval3d=a=>{if(a.length<3||!num(a[1])||!num(a[2]))throw Error('eval3d: usage z = eval3d(fun, x, y)');
  const x=a[1].d,y=a[2].d,d=new Array(x.length*y.length);
  for(let i=0;i<x.length;i++)for(let j=0;j<y.length;j++){const r=callFn(a[0],[S(x[i]),S(y[j])]);if(!r||!r.d||!r.d.length)throw Error('eval3d: the function must return a number');d[i*y.length+j]=r.d[0];}
  return M(x.length,y.length,d);};
if(typeof FNARG!=='undefined')FNARG.add('eval3d');
if(window.nlTest){[
 ['[X,Y,Z]=sphere(10); disp(size(X)); disp(round(max(X.^2+Y.^2+Z.^2)*100))','100'],
 ['[X,Y,Z]=cylinder([1 2 1],8); disp(size(Z)); disp(max(Z))','1'],
 ['[X,Y,Z]=ellipsoid(1,2,3,2,1,1,12); disp(round(max(X)))','3'],
 ['[X,Y,Z]=torus(2,0.5,16); disp(round(max(X)*10))','25'],
 ['clf(); sphere(12); torus(); disp(size(gca().children))','2'],
 ['deff("z=f(x,y)","z=x+y"); z=eval3d(f,1:3,1:2); disp(size(z)); disp(z(3,2))','5'],
].forEach(r=>nlTest('3d-param',r[0],r[1]));}
addHelp(`cat:3D graphics
sphere|[X,Y,Z] = sphere([n]) / sphere(n)|Unit sphere surface (n+1 by n+1 points). Without outputs it draws the sphere.|clf(); sphere(24); axis("equal")
cylinder|[X,Y,Z] = cylinder([r, n]) / cylinder(r, n)|Surface of revolution of the radius profile r (height 0..1). A scalar r gives a tube.|clf(); cylinder([1 2 0.5 1.5], 30)
ellipsoid|[X,Y,Z] = ellipsoid(xc,yc,zc,xr,yr,zr [,n])|Ellipsoid with centre (xc,yc,zc) and semi-axes (xr,yr,zr). Without outputs it draws it.|clf(); ellipsoid(0,0,0,3,2,1,30)
torus|[X,Y,Z] = torus([R, r, n]) / torus(R, r, n)|Torus with major radius R and tube radius r.|clf(); torus(2, 0.6, 40)
eval3d|z = eval3d(fun, x, y)|Evaluates fun(x(i), y(j)) on the grid; z is size(x,"*")-by-size(y,"*") as plot3d expects.|deff("z=f(x,y)","z=x*y"); t=-2:0.2:2; plot3d(t,t,eval3d(f,t,t))`);
addDemo('demo_step170_shapes3d.sce',String.raw`// Step 170: ready-made 3D shapes
clf();
subplot(2,2,1); sphere(24); title("sphere");
subplot(2,2,2); cylinder([1 2 0.6 1.6], 36); title("cylinder (profile)");
subplot(2,2,3); ellipsoid(0,0,0,3,2,1,30); title("ellipsoid");
subplot(2,2,4); torus(2, 0.6, 40); title("torus");
`);
addNews('Step 170 – 3D round 3/20: sphere, cylinder, ellipsoid, torus, eval3d','Ready-made 3D shapes: sphere, cylinder (surface of revolution from a radius profile), ellipsoid, torus. [X,Y,Z]=sphere(n) returns the data, sphere(n) alone draws it. eval3d(f,x,y) builds a plot3d-ready z matrix. See demo_step170_shapes3d.sce.');
}catch(err){console.error('step170 patch',err);}
})();

