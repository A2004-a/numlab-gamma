/* ===== Step 180 (3D plan 2/20): volume data – isosurface (marching tetrahedra), isonormals, slice ===== */
(function(){
try{
const num=v=>!!v&&!isStr(v)&&!v.fn&&!v.ct&&!!v.d;
const ensure3=ax=>{if(!ax.is3d){ax.is3d=true;ax.sc3=[];}return ax;};
/* read a 3-D hypermatrix: dims [ny nx nz]; element (i,j,k) of column-major order lives at row i, column j+nx*k */
function vol(v,nm){if(!num(v)||!v.dims||v.dims.length!==3)throw Error(nm+': the volume data must be a 3-D array, e.g. from [X,Y,Z]=meshgrid(...).');
  const ny=v.dims[0],nx=v.dims[1],nz=v.dims[2],C=v.c;
  return{ny:ny,nx:nx,nz:nz,at:(i,j,k)=>v.d[i*C+(j+nx*k)]};}
function axesOf(n,V,nm){ /* n: numeric args before V (none or X,Y,Z) */
  if(n.length===0)return{x:Array.from({length:V.nx},(_,i)=>i+1),y:Array.from({length:V.ny},(_,i)=>i+1),z:Array.from({length:V.nz},(_,i)=>i+1)};
  const X=n[0],Y=n[1],Z=n[2];
  const gx=X.dims?vol(X,nm):null,gy=Y.dims?vol(Y,nm):null,gz=Z.dims?vol(Z,nm):null;
  const x=gx?Array.from({length:V.nx},(_,j)=>gx.at(0,j,0)):X.d.slice();
  const y=gy?Array.from({length:V.ny},(_,i)=>gy.at(i,0,0)):Y.d.slice();
  const z=gz?Array.from({length:V.nz},(_,k)=>gz.at(0,0,k)):Z.d.slice();
  if(x.length!==V.nx||y.length!==V.ny||z.length!==V.nz)throw Error(nm+': X, Y, Z do not match the size of V ('+V.ny+'-by-'+V.nx+'-by-'+V.nz+').');
  return{x:x,y:y,z:z};}
/* ---- marching tetrahedra ---- */
const CORN=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];
const TETS=[[0,5,1,6],[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],[0,4,5,6]];
function iso(V,A,level){
  const nx=V.nx,ny=V.ny,nz=V.nz,vid=new Map(),P=[],T=[];
  const node=(i,j,k)=>i+ny*(j+nx*k);
  const edge=(a,b)=>{ /* a,b: [i,j,k,f] */
    const na=node(a[0],a[1],a[2]),nb=node(b[0],b[1],b[2]),key=na<nb?na*1e7+nb:nb*1e7+na;
    let id=vid.get(key);if(id!==undefined)return id;
    const t=(level-a[3])/(b[3]-a[3]);
    id=P.length;P.push([A.x[a[1]]+t*(A.x[b[1]]-A.x[a[1]]),A.y[a[0]]+t*(A.y[b[0]]-A.y[a[0]]),A.z[a[2]]+t*(A.z[b[2]]-A.z[a[2]])]);vid.set(key,id);return id;};
  const tri=(p,q,r,g)=>{if(p===q||q===r||p===r)return;
    const u=[P[q][0]-P[p][0],P[q][1]-P[p][1],P[q][2]-P[p][2]],w=[P[r][0]-P[p][0],P[r][1]-P[p][1],P[r][2]-P[p][2]];
    const nrm=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    if(nrm[0]*g[0]+nrm[1]*g[1]+nrm[2]*g[2]<0)T.push([p,r,q]);else T.push([p,q,r]);};
  for(let k=0;k<nz-1;k++)for(let j=0;j<nx-1;j++)for(let i=0;i<ny-1;i++){
    const cv=CORN.map(c=>{const ii=i+c[1],jj=j+c[0],kk=k+c[2];return[ii,jj,kk,V.at(ii,jj,kk)];});
    if(cv.some(q=>!isFinite(q[3])))continue;
    let mn=Infinity,mx=-Infinity;cv.forEach(q=>{if(q[3]<mn)mn=q[3];if(q[3]>mx)mx=q[3];});
    if(level<mn||level>mx)continue;
    for(const tt of TETS){const v=tt.map(q=>cv[q]),inn=[],out=[];
      v.forEach((q,m)=>(q[3]>=level?inn:out).push(m));
      if(inn.length===0||inn.length===4)continue;
      const pos=v.map(q=>[A.x[q[1]],A.y[q[0]],A.z[q[2]]]),mf=(v[0][3]+v[1][3]+v[2][3]+v[3][3])/4,g=[0,0,0];
      v.forEach((q,m)=>{for(let d=0;d<3;d++)g[d]+=(q[3]-mf)*(pos[m][d]-(pos[0][d]+pos[1][d]+pos[2][d]+pos[3][d])/4);});
      if(inn.length===1){const a=v[inn[0]];tri(edge(a,v[out[0]]),edge(a,v[out[1]]),edge(a,v[out[2]]),g);}
      else if(inn.length===3){const a=v[out[0]];tri(edge(a,v[inn[0]]),edge(a,v[inn[1]]),edge(a,v[inn[2]]),g);}
      else{const a=v[inn[0]],b=v[inn[1]],c=v[out[0]],d=v[out[1]];
        const e00=edge(a,c),e01=edge(a,d),e11=edge(b,d),e10=edge(b,c);tri(e00,e01,e11,g);tri(e00,e11,e10,g);}
    }}
  return{P:P,T:T};}
function isoArgs(a,nm){const n=a.filter(num);
  if(n.length===2||n.length===1&&false){}
  let X,V,level;
  if(n.length===2){V=vol(n[0],nm);level=n[1];X=axesOf([],V,nm);}
  else if(n.length===5){V=vol(n[3],nm);level=n[4];X=axesOf(n.slice(0,3),V,nm);}
  else throw Error('usage: '+nm+'(V, isovalue) or '+nm+'(X, Y, Z, V, isovalue)');
  if(level.d.length!==1||!isFinite(level.d[0]))throw Error(nm+': the isovalue must be one finite number.');
  return{V:V,A:X,level:level.d[0]};}
FM.isosurface=(a,nout)=>{const o=isoArgs(a,'isosurface'),r=iso(o.V,o.A,o.level);
  const Fm=M(r.T.length,3,[].concat(...r.T.map(t=>t.map(q=>q+1)))),Vm=M(r.P.length,3,[].concat(...r.P));
  if(nout>=2)return[Fm,Vm];
  return[{ct:'struct',names:['faces','vertices'],items:[Fm,Vm],r:1,c:1,d:[null]}];};
F.isosurface=a=>FM.isosurface(a,1)[0];
/* patch(fv): accept the struct returned by isosurface */
const patch0=F.patch;
F.patch=a=>{if(a.length===1&&a[0]&&a[0].ct==='struct'){const s=a[0],fi=s.names.indexOf('faces'),vi=s.names.indexOf('vertices');
    if(fi<0||vi<0)throw Error('patch: the struct needs the fields faces and vertices.');return patch0([STR('Faces'),s.items[fi],STR('Vertices'),s.items[vi]]);}
  return patch0(a);};
/* trilinear sampling in (x,y,z) coordinates */
const loc=(v,t)=>{const n=v.length;if(n<2)return 0;const up=v[n-1]>=v[0];let lo=0,hi=n-1;
  if(up?(t<=v[0]):(t>=v[0]))return 0;if(up?(t>=v[n-1]):(t<=v[n-1]))return n-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(up?(v[m]<=t):(v[m]>=t))lo=m;else hi=m;}
  return lo+(t-v[lo])/(v[hi]-v[lo]);};
function sampler(V,A){return(x,y,z)=>{const fj=loc(A.x,x),fi=loc(A.y,y),fk=loc(A.z,z);
  const j=Math.min(V.nx-2,Math.floor(fj)),i=Math.min(V.ny-2,Math.floor(fi)),k=Math.min(V.nz-2,Math.floor(fk));
  const u=fj-j,v=fi-i,w=fk-k;let s=0;
  for(let c=0;c<8;c++){const dx=c&1,dy=(c>>1)&1,dz=(c>>2)&1;
    s+=V.at(i+dy,j+dx,k+dz)*(dx?u:1-u)*(dy?v:1-v)*(dz?w:1-w);}
  return s;};}
FM.isonormals=(a,nout)=>{const n=a.filter(num);let V,A,P;
  if(n.length===2){V=vol(n[0],'isonormals');A=axesOf([],V,'isonormals');P=n[1];}
  else if(n.length===5){V=vol(n[3],'isonormals');A=axesOf(n.slice(0,3),V,'isonormals');P=n[4];}
  else throw Error('usage: N = isonormals(V, vertices) or isonormals(X, Y, Z, V, vertices)');
  if(!num(P)||P.c!==3)throw Error('isonormals: vertices must be an N-by-3 matrix.');
  const f=sampler(V,A),h=[0,1,2].map(d=>{const s=d===0?A.x:d===1?A.y:A.z;return Math.abs(s[s.length-1]-s[0])/Math.max(1,s.length-1)/2||0.5;});
  const o=[];for(let r=0;r<P.r;r++){const x=P.d[r*3],y=P.d[r*3+1],z=P.d[r*3+2];
    const g=[(f(x+h[0],y,z)-f(x-h[0],y,z))/(2*h[0]),(f(x,y+h[1],z)-f(x,y-h[1],z))/(2*h[1]),(f(x,y,z+h[2])-f(x,y,z-h[2]))/(2*h[2])],l=Math.hypot(g[0],g[1],g[2])||1;
    o.push(g[0]/l,g[1]/l,g[2]/l);}
  return[M(P.r,3,o)];};
F.isonormals=a=>FM.isonormals(a,1)[0];
/* ---- slice ---- */
F.slice=a=>{const n=a.filter(num);let V,A,S3;
  if(n.length===4){V=vol(n[0],'slice');A=axesOf([],V,'slice');S3=n.slice(1);}
  else if(n.length===7){V=vol(n[3],'slice');A=axesOf(n.slice(0,3),V,'slice');S3=n.slice(4);}
  else throw Error('usage: slice(V, sx, sy, sz) or slice(X, Y, Z, V, sx, sy, sz)');
  const all=[];for(let k=0;k<V.nz;k++)for(let j=0;j<V.nx;j++)for(let i=0;i<V.ny;i++)all.push(V.at(i,j,k));
  const fin=all.filter(isFinite),lo=NLMXMIN(fin),hi=NLMXMAX(fin),sp=(hi-lo)||1,f=sampler(V,A);
  const rng=[[A.x[0],A.x[V.nx-1]],[A.y[0],A.y[V.ny-1]],[A.z[0],A.z[V.nz-1]]],nmx=['x','y','z'];
  const Xs=[],Ys=[],Zs=[],faces=[],cols=[];
  S3.forEach((sv,ax)=>{sv.d.forEach(val=>{
    const r=rng[ax],mn=Math.min(r[0],r[1]),mx=Math.max(r[0],r[1]);
    if(!(val>=mn&&val<=mx))throw Error('slice: s'+nmx[ax]+' value '+val+' is outside the '+nmx[ax]+' range ['+mn+' '+mx+'].');
    const u=ax===0?A.y:A.x,v=ax===2?A.y:A.z,nu=u.length,nv=v.length,base=Xs.length,smp=[];
    for(let q=0;q<nv;q++)for(let p=0;p<nu;p++){
      const x=ax===0?val:u[p],y=ax===0?u[p]:(ax===1?val:v[q]),z=ax===0?v[q]:(ax===1?v[q]:val);
      Xs.push(x);Ys.push(y);Zs.push(z);smp.push(f(x,y,z));}
    for(let q=0;q<nv-1;q++)for(let p=0;p<nu-1;p++){const i0=q*nu+p;
      faces.push([base+i0,base+i0+1,base+i0+nu+1,base+i0+nu]);
      const m=(smp[i0]+smp[i0+1]+smp[i0+nu]+smp[i0+nu+1])/4;cols.push(cmap((m-lo)/sp));}
  });});
  if(!faces.length)throw Error('slice: give at least one slice position in sx, sy or sz.');
  const axs=ensure3(AX());if(axs.az==null){axs.az=125;axs.el=45;}
  axs.sc3.push({t:'fac',X:Xs,Y:Ys,Z:Zs,f:faces,cols:cols,mode:'surf',sci:'slice',noedge:true});
  axs.crange=[lo,hi];Hooks.fig();return null;};
window.NLVOL={vol:vol,axesOf:axesOf,sampler:sampler,loc:loc};
if(window.nlTest){[
 ['[X,Y,Z]=meshgrid(-1:0.25:1); V=X.^2+Y.^2+Z.^2; [f,v]=isosurface(X,Y,Z,V,0.5); r=sqrt(v(:,1).^2+v(:,2).^2+v(:,3).^2); disp(abs(max(r)-sqrt(0.5))<0.06); disp(size(v,2))','T'],
 ['[X,Y,Z]=meshgrid(-1:0.25:1); V=X.^2+Y.^2+Z.^2; [f,v]=isosurface(V,30); disp(size(f,2)); disp(size(f,1)>100)','3'],
 ['[X,Y,Z]=meshgrid(-1:0.25:1); V=X.^2+Y.^2+Z.^2; fv=isosurface(X,Y,Z,V,0.5); disp(isstruct(fv))','T'],
 ['[X,Y,Z]=meshgrid(-1:0.25:1); V=X.^2+Y.^2+Z.^2; fv=isosurface(X,Y,Z,V,0.5); clf(); patch(fv); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['[X,Y,Z]=meshgrid(-1:0.25:1); V=X.^2+Y.^2+Z.^2; fv=isosurface(X,Y,Z,V,0.5); clf(); patch(fv); disp(1)','1'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X.^2+Y.^2+Z.^2; [f,v]=isosurface(X,Y,Z,V,0.5); n=isonormals(X,Y,Z,V,v); disp(size(n,2)); disp(abs(norm(n(1,:))-1)<1e-9)','T'],
 ['try, isosurface(rand(3,3),0.5); catch, disp(lasterror()); end','3-D'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X.^2+Y.^2+Z.^2; [f,v]=isosurface(X,Y,Z,V,50); disp(size(f,1)); disp(size(v,1))','0.'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; clf(); slice(X,Y,Z,V,0,0,0); a=gca(); disp(a.children(1).type)','Plot3d'],
 ['V=rand(4,4,4); clf(); slice(V,[2 3],2,[]); disp(1)','1'],
 ['[X,Y,Z]=meshgrid(-1:0.5:1); V=X+Y+Z; try, slice(X,Y,Z,V,5,0,0); catch, disp(lasterror()); end','outside the x range'],
].forEach(r=>nlTest('3d-step180',r[0],r[1]));}
addHelp(`cat:3D graphics
isosurface|[F,V] = isosurface(X,Y,Z,V,isovalue)|Triangle mesh of the surface where the 3-D data equals isovalue (marching tetrahedra, shared vertices). F is nf-by-3 (1-based), V is nv-by-3. With one output it returns a struct for patch(fv). An isovalue outside the data range gives empty F and V.|[X,Y,Z]=meshgrid(-2:0.25:2); fv=isosurface(X,Y,Z,X.^2+Y.^2+Z.^2,1.5); clf(); patch(fv)
isonormals|N = isonormals(X,Y,Z,V,vertices)|Unit vectors along the gradient of V at the given vertices.|[X,Y,Z]=meshgrid(-1:0.5:1); [f,v]=isosurface(X,Y,Z,X.^2+Y.^2+Z.^2,0.5); N=isonormals(X,Y,Z,X.^2+Y.^2+Z.^2,v)
slice|slice(X,Y,Z,V,sx,sy,sz)|Draws coloured planes through the 3-D data at x=sx, y=sy, z=sz (vectors, may be empty).|[X,Y,Z]=meshgrid(-2:0.25:2); clf(); slice(X,Y,Z,X.*exp(-X.^2-Y.^2-Z.^2),[-1 1],0,[])`);
addDemo('demo_step180_volume.sce',`// Step 180: volume data - isosurface and slice
[X,Y,Z] = meshgrid(-2:0.2:2);
V = X.^2 + Y.^2 + Z.^2;
clf();
fv = isosurface(X,Y,Z,V,1.5);
patch(fv);
xlabel("x"); ylabel("y"); zlabel("z"); title("isosurface x^2+y^2+z^2 = 1.5");
figure();
W = X.*exp(-X.^2 - Y.^2 - Z.^2);
slice(X,Y,Z,W,[-1 1],0,[-1]);
colorbar();
`);
addNews('Step 180 – 3D plan 2/20: volume data','isosurface (marching tetrahedra with shared vertices), isonormals and slice. fv=isosurface(X,Y,Z,V,level) returns a struct for patch(fv) (or [F,V]); slice(X,Y,Z,V,sx,sy,sz) draws coloured planes through 3-D data. See demo_step180_volume.sce.');
}catch(err){console.error('step180 patch',err);}
})();


