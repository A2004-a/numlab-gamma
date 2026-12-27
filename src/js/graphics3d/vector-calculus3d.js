/* ===== Step 189 (3D plan III, step 5/20): vector calculus in 3-D – [gx,gy,gz]=gradient(f,...), divergence(X,Y,Z,U,V,W), [cx,cy,cz,cav]=curl(...), MATLAB-order 2-D forms, del2 for 3-D arrays ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const sc=v=>num(v)&&v.d.length===1;
/* array geometry: [ny nx nz]; element (i,j,k) at d[i*C + j + nx*k] */
const geo=v=>{const dm=v.dims&&v.dims.length===3?v.dims:[v.r,v.c,1];return{ny:dm[0],nx:dm[1],nz:dm[2],C:v.c};};
const sameShape=(a,b)=>a.r===b.r&&a.c===b.c&&JSON.stringify(a.dims||null)===JSON.stringify(b.dims||null);
const mk=(like,d)=>{const o=M(like.r,like.c,d);if(like.dims)o.dims=like.dims.slice();return o;};
const at=(g,d,i,j,k)=>d[i*g.C+j+g.nx*k];
/* coordinates along one dimension from nothing / a scalar spacing / a vector / a meshgrid array */
function coords(arg,g,dim,nm){
  const n=dim===0?g.ny:dim===1?g.nx:g.nz;
  if(arg===undefined)return Array.from({length:n},(_,i)=>i);
  if(!num(arg))throw Error(nm+': spacing and coordinates must be numeric');
  if(arg.d.length===1)return Array.from({length:n},(_,i)=>i*arg.d[0]);
  if(arg.d.length===n&&(arg.r===1||arg.c===1))return arg.d.slice();
  const h=geo(arg);if(h.ny===g.ny&&h.nx===g.nx&&h.nz===g.nz)
    return Array.from({length:n},(_,t)=>dim===0?at(h,arg.d,t,0,0):dim===1?at(h,arg.d,0,t,0):at(h,arg.d,0,0,t));
  throw Error(nm+': a coordinate vector must have '+n+' elements (or be a meshgrid array of the data size)');}
function diff(d,g,dim,c){
  const out=new Array(d.length),n=dim===0?g.ny:dim===1?g.nx:g.nz;
  for(let i=0;i<g.ny;i++)for(let j=0;j<g.nx;j++)for(let k=0;k<g.nz;k++){
    const t=dim===0?i:dim===1?j:k;let v;
    if(n<2)v=0;else{const lo=t===0?0:t-1,hi=t===n-1?n-1:t+1;
      const f=q=>dim===0?at(g,d,q,j,k):dim===1?at(g,d,i,q,k):at(g,d,i,j,q);
      v=(f(hi)-f(lo))/(c[hi]-c[lo]);}
    out[i*g.C+j+g.nx*k]=v;}
  return out;}
const d2=(v,i,len)=>{if(len<3)return 0;if(i===0)return v[0]-2*v[1]+v[2];if(i===len-1)return v[len-1]-2*v[len-2]+v[len-3];return v[i-1]-2*v[i]+v[i+1];};

/* ---- gradient ---- */
const g0=FM.gradient;
FM.gradient=(a,nout)=>{
  const A=a[0];
  if(!num(A)||!(A.dims&&A.dims.length===3||nout>=3))return g0(a,nout);
  const g=geo(A);if(g.nz<2&&!(A.dims&&A.dims.length===3))throw Error('gradient: three outputs need a 3-D array (use 2 outputs for a matrix)');
  const rest=a.slice(1),hx=coords(rest[0],g,1,'gradient'),hy=coords(rest[1]!==undefined?rest[1]:rest[0],g,0,'gradient'),hz=coords(rest[2]!==undefined?rest[2]:rest[0],g,2,'gradient');
  const o=[mk(A,diff(A.d,g,1,hx))];if(nout>=2)o.push(mk(A,diff(A.d,g,0,hy)));if(nout>=3)o.push(mk(A,diff(A.d,g,2,hz)));return o;};
const g1=F.gradient;F.gradient=a=>{if(num(a[0])&&a[0].dims&&a[0].dims.length===3)return FM.gradient(a,1)[0];return g1(a);};

/* ---- divergence / curl: form detection ---- */
function form(a,nm){
  const n=a.length;
  if(n===6)return{d3:true,X:a[0],Y:a[1],Z:a[2],U:a[3],V:a[4],W:a[5]};
  if(n===3&&a.every(num)&&!sc(a[2]))return{d3:true,U:a[0],V:a[1],W:a[2]};
  if(n===4&&a.every(num)&&!sc(a[2])&&!sc(a[3]))return{d3:false,X:a[0],Y:a[1],U:a[2],V:a[3]};
  return null;}
function field(f,nm){
  const arr=[f.U,f.V,f.W,f.X,f.Y,f.Z].filter(Boolean);
  arr.forEach(v=>{if(!num(v))throw Error(nm+': all arguments must be numeric arrays');if(!sameShape(v,f.U))throw Error(nm+': X, Y, Z, U, V and W must all have the same size');});
  const g=geo(f.U);if(f.d3&&!(f.U.dims&&f.U.dims.length===3))throw Error(nm+': a 3-D field needs 3-D arrays, e.g. from meshgrid(x,y,z)');
  return{g,cx:coords(f.X,g,1,nm),cy:coords(f.Y,g,0,nm),cz:f.d3?coords(f.Z,g,2,nm):null};}
const d0div=F.divergence;
FM.divergence=(a,nout)=>{const f=form(a,'divergence');if(!f)return[d0div(a)];
  const k=field(f,'divergence'),g=k.g,Ux=diff(f.U.d,g,1,k.cx),Vy=diff(f.V.d,g,0,k.cy),Wz=f.d3?diff(f.W.d,g,2,k.cz):null;
  return[mk(f.U,Ux.map((v,i)=>v+Vy[i]+(Wz?Wz[i]:0)))];};
F.divergence=a=>FM.divergence(a,1)[0];
const c0=F.curl;
FM.curl=(a,nout)=>{const f=form(a,'curl');
  if(!f){const z=c0(a),h=M(z.r,z.c,z.d.map(v=>v/2));return nout>=2?[z,h]:[z];}
  const k=field(f,'curl'),g=k.g;
  if(!f.d3){const z=diff(f.V.d,g,1,k.cx).map((v,i)=>v-diff(f.U.d,g,0,k.cy)[i]);const Z=mk(f.U,z);return nout>=2?[Z,mk(f.U,z.map(v=>v/2))]:[Z];}
  const Wy=diff(f.W.d,g,0,k.cy),Vz=diff(f.V.d,g,2,k.cz),Uz=diff(f.U.d,g,2,k.cz),Wx=diff(f.W.d,g,1,k.cx),Vx=diff(f.V.d,g,1,k.cx),Uy=diff(f.U.d,g,0,k.cy);
  const cx=Wy.map((v,i)=>v-Vz[i]),cy=Uz.map((v,i)=>v-Wx[i]),cz=Vx.map((v,i)=>v-Uy[i]);
  const mag=cx.map((v,i)=>Math.hypot(v,cy[i],cz[i])/2);
  const o=[mk(f.U,cx)];if(nout>=2)o.push(mk(f.U,cy));if(nout>=3)o.push(mk(f.U,cz));if(nout>=4)o.push(mk(f.U,mag));return o;};
F.curl=a=>FM.curl(a,1)[0];

/* ---- del2 for 3-D arrays: Laplacian / 6 ---- */
const del0=F.del2;
F.del2=a=>{const A=a[0];if(!num(A)||!(A.dims&&A.dims.length===3))return del0(a);
  const g=geo(A),h=a.slice(1).map((v,i)=>{if(!sc(v))throw Error('del2: spacing must be numbers');return v.d[0];});
  const hx=h[0]===undefined?1:h[0],hy=h[1]===undefined?hx:h[1],hz=h[2]===undefined?hx:h[2],out=new Array(A.d.length);
  for(let i=0;i<g.ny;i++)for(let j=0;j<g.nx;j++)for(let k=0;k<g.nz;k++){
    const vx=Array.from({length:g.nx},(_,q)=>at(g,A.d,i,q,k)),vy=Array.from({length:g.ny},(_,q)=>at(g,A.d,q,j,k)),vz=Array.from({length:g.nz},(_,q)=>at(g,A.d,i,j,q));
    out[i*g.C+j+g.nx*k]=(d2(vx,j,g.nx)/(hx*hx)+d2(vy,i,g.ny)/(hy*hy)+d2(vz,k,g.nz)/(hz*hz))/6;}
  return mk(A,out);};

addHelp(`cat:Vector calculus in 3-D
gradient (3-D)|[gx,gy,gz] = gradient(f [,hx,hy,hz])|Partial derivatives of a 3-D array. gx runs along the columns (x), gy along the rows (y), gz along the pages (z). Spacing arguments are numbers, coordinate vectors or meshgrid arrays.|[x,y,z]=meshgrid(-1:.5:1); [gx,gy,gz]=gradient(x.^2+y.^2+z.^2,.5); disp(gx(3,4,3))
divergence (3-D)|d = divergence(X,Y,Z,U,V,W) / divergence(U,V,W) / divergence(X,Y,U,V)|Divergence of a vector field on a grid. The old form divergence(Fx,Fy,hx,hy) still works.|[x,y,z]=meshgrid(-1:.5:1); disp(divergence(x,y,z,x,y,z)(3,3,3))
curl (3-D)|[cx,cy,cz,cav] = curl(X,Y,Z,U,V,W) / curl(U,V,W) / [cz,cav] = curl(X,Y,U,V)|Curl and angular velocity cav (half the length of the curl) of a vector field on a grid.|[x,y,z]=meshgrid(-1:.5:1); [cx,cy,cz]=curl(x,y,z,-y,x,0*z); disp(cz(3,3,3))
del2 (3-D)|L = del2(A [,hx,hy,hz])|Discrete Laplacian of a 3-D array divided by 6.|[x,y,z]=meshgrid(-1:.5:1); L=del2(x.^2+y.^2+z.^2,.5); disp(L(3,3,3))
`);
if(window.nlTest){const P='[x,y,z]=meshgrid(-1:.5:1); f=x.^2+y.^2+z.^2; ';[
 [P+'[gx,gy,gz]=gradient(f,.5,.5,.5); disp(gx(3,4,3))','1'],
 [P+'[gx,gy,gz]=gradient(f,.5,.5,.5); disp(gy(4,3,3))','1'],
 [P+'[gx,gy,gz]=gradient(f,.5,.5,.5); disp(gz(3,3,4))','1'],
 [P+'[gx,gy,gz]=gradient(f,.5,.5,.5); disp(size(gz))','5.'],
 [P+'[gx,gy,gz]=gradient(f,.5); disp(gx(3,4,3))','1'],
 [P+'[gx,gy,gz]=gradient(f,-1:.5:1,-1:.5:1,-1:.5:1); disp(gx(3,4,3))','1'],
 [P+'[gx,gy,gz]=gradient(f,x,y,z); disp(gz(3,3,4))','1'],
 [P+'gx=gradient(f,.5); disp(gx(3,4,3))','1'],
 [P+'try, gradient(f,1:3); catch, disp(lasterror()); end','coordinate vector'],
 ['[x,y]=meshgrid(1:3); [a,b]=gradient(x.^2); disp(a(2,2))','4'],
 [P+'d=divergence(x,y,z,x,y,z); disp(d(3,3,3))','3'],
 [P+'d=divergence(x,y,z,x,y,z); disp(size(d))','5.'],
 [P+'d=divergence(x,y,z); disp(d(3,3,3))','1.5'],
 [P+'d=divergence(x.^2,y.^2,z.^2); disp(d(3,4,3))','0.5'],
 ['[x,y]=meshgrid(-1:.5:1); d=divergence(x,y,x,y); disp(d(3,3))','2'],
 ['disp(divergence([1 2 3;4 5 6],[1 2 3;4 5 6]))','4'],
 [P+'try, divergence(x,y,z,x(:,:,1:2),y,z); catch, disp(lasterror()); end','same size'],
 [P+'[cx,cy,cz,cav]=curl(x,y,z,-y,x,0*z); disp(cz(3,3,3))','2'],
 [P+'[cx,cy,cz,cav]=curl(x,y,z,-y,x,0*z); disp(cav(2,2,2))','1'],
 [P+'[cx,cy,cz,cav]=curl(x,y,z,-y,x,0*z); disp(cx(3,3,3))','0'],
 [P+'[cx,cy,cz]=curl(x,y,z,0*x,0*x,x.*y); disp(cx(3,4,3))','0.5'],
 [P+'[cx,cy,cz]=curl(x,y,z,0*x,0*x,x.*y); disp(cy(4,4,3))','-0.5'],
 [P+'cx=curl(x,y,z,0*x,0*x,x.*y); disp(size(cx))','5.'],
 ['[x,y]=meshgrid(-1:.5:1); [cz,cav]=curl(x,y,-y,x); disp(cz(3,3))','2'],
 ['[x,y]=meshgrid(-1:.5:1); [cz,cav]=curl(x,y,-y,x); disp(cav(3,3))','1'],
 ['[x,y]=meshgrid(1:3); disp(curl(-y,x))','2'],
 [P+'L=del2(f,.5); disp(L(3,3,3))','1'],
 [P+'L=del2(f,.5); disp(size(L))','5.'],
 [P+'L=del2(x.^3,.5); disp(L(3,4,3))','0.5'],
 ['disp(del2(magic(4)))','0'],
].forEach(r=>nlTest('3d-plan3-step5',r[0],r[1]));}
addDemo('demo_step189_vector3d.sce',`// Step 189: vector calculus in 3-D
[x,y,z]=meshgrid(-2:.5:2);
u=-y; v=x; w=0*z;
[cx,cy,cz,cav]=curl(x,y,z,u,v,w);
d=divergence(x,y,z,u,v,w);
disp("max |div| = "+string(max(abs(d(:)))));
disp("curl z    = "+string(cz(3,3,3)));
[gx,gy,gz]=gradient(x.^2+y.^2+z.^2,.5);
disp(max(gx(:)));
`);
addNews('Step 189 – 3D plan III 5/20: vector calculus in 3-D','[gx,gy,gz]=gradient(f,...) for 3-D arrays, divergence(X,Y,Z,U,V,W), [cx,cy,cz,cav]=curl(...), MATLAB-order 2-D forms divergence(X,Y,U,V) and [cz,cav]=curl(X,Y,U,V), and del2 for 3-D arrays. The old two-argument forms are unchanged. See demo_step189_vector3d.sce.');
}catch(err){console.error('step189 patch',err);}
})();


